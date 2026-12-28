#!/usr/bin/env python3
"""Every program the university offers, and what each degree says to take, year by year -> data/programs.json. From the university
calendar and its "degree maps", and links to the program guides (PDF) some faculties post.

Usage: python3 scripts/fetch_programs.py [--raw]   (each July, when the calendar changes, after scripts/fetch_courses.py; then
scripts/build_sources.py. --raw: rebuild from the local copy, no fetch)

Every field the calendar gives goes to local/coursedog/programs.json, kept out of git. It names courses by id: local/coursedog/courses.json
(fetch_courses.py) says which they are.
- programs: every one the calendar names, or gives a plan. effective: the day this version of it starts to apply. kind: see KINDS. Left out:
  engineering's shared first year, the residency program, and co-op and internship, which data/work_terms_manual.json has
- plans: only those marked for the calendar. Its web pages did not show them on 2026-12-23, and the Science guides differ from some. terms: in its order; term is null when the plan gives the year only
- items: what to take. any: the choices, one is enough. A choice is courses (all of them), a set (some of its courses) or text.
  units: how many, where it says so; most: that many or fewer. note: its words
- sets: lists of courses the plans choose from. courses is empty where the calendar gives a rule, not a list
- guides: PDFs, never opened. edition: the school year in the file's name. part: the concentration or combined degree it is for, when
  that is less than the program. visual: drawn as a chart
- unread: guides of the newest year that fit no program. The app does not show them
"""
import datetime
import html
import json
import re
import sys
import time
import urllib.request
from pathlib import Path
from urllib.parse import unquote, urljoin

from fetch_courses import CATALOG, SITE

ROOT = Path(__file__).resolve().parent.parent
LOCAL = ROOT / "local" / "coursedog"
OUT = ROOT / "data" / "programs.json"
API = "https://app.coursedog.com/api/v1/cm/ucalgary_peoplesoft/"
ACTIVE = {"condition": "and", "filters": [{"name": "status", "inputType": "select", "group": "program", "type": "is",
                                            "value": "Active", "customField": False}]}
PAGE, PAUSE = 500, 1.5
# kind -> (career, what the name has), the first that fits
KINDS = {"minor": ("", r"^Minor"), "certificate": ("", r"Certificate|Diploma"), "degree": ("Undergraduate", r"^Bachelor|^Doctor|^Juris"),
         "master": ("Graduate", r"^Master|MBA"), "doctor": ("Graduate", r"^Doctor"), "specialization": ("Graduate", r"Specialization$")}
SCIENCE = "https://science.ucalgary.ca/current-students/undergraduate/program-guides"
KINESIOLOGY = "https://kinesiology.ucalgary.ca/current-students/undergraduates/degree-requirements"
DESIGN = "https://sapl.ucalgary.ca/current-students/undergraduate/bachelor-design-city-innovation/bdci-degree-planning"
HEALTH = "https://cumming.ucalgary.ca/bhsc/future-students/"
# page -> (part of a file's name, the program it is for). None: the link's words are the program's name.
GUIDES = {
    SCIENCE: None,
    KINESIOLOGY: [("Kinesiology BKin", "KNESBKIN"), ("Kinesiology BSc", "KNESBSC"), ("(LECO) BKin", "LECOBKIN"), ("(MPAM) BKin", "MPAMBKIN"),
                  ("(MPAM) BSc", "MPAMBSC"), ("Biomechanics BSC", "BMECBSC"), ("Exercise & Health BSc", "EXHPBSC")],
    DESIGN: [("W27 General", "BDCIBDCI"), ("Program Guide F26 W27   ARCH", "ARCHBDCI"), ("Program Guide F26 W27   LAND", "LANDBDCI")],
    HEALTH + "majors/biomedical-sciences/program-outline": [("Biomedical", "BMSCBHSCH")],
    HEALTH + "majors/bioinformatics/program-outline": [("Bioinformatics", "BINFBHSCH")],
    HEALTH + "overview-bhsc-program/health-and-society/program-outline": [("Health and Society", "HSOCBHSCH")],
}
CREDITS = [
    {"what": "Degree plans, year by year", "source": "University of Calgary academic calendar (Coursedog)", "url": SITE + "/programs"},
    {"what": "Program guides of the Faculty of Science", "source": "University of Calgary, Faculty of Science", "url": SCIENCE},
    {"what": "Degree planners of the Faculty of Kinesiology", "source": "University of Calgary, Faculty of Kinesiology", "url": KINESIOLOGY},
    {"what": "Program guides of the Bachelor of Design in City Innovation", "source": "University of Calgary, School of Architecture, Planning and Landscape", "url": DESIGN},
    {"what": "Program outlines of the Bachelor of Health Sciences", "source": "University of Calgary, Cumming School of Medicine", "url": HEALTH + "majors/biomedical-sciences/program-outline"},
]


def get(url, body=None):
    time.sleep(PAUSE)
    req = urllib.request.Request(url, data=body and json.dumps(body).encode(), headers={
        "Origin": SITE, "Content-Type": "application/json", "User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=120).read().decode("utf-8", "replace")


def fetch(today):
    """The calendar's programs and course sets, and each guide page's links, as given."""
    programs, total = [], 1
    while len(programs) < total:
        d = json.loads(get(f"{API}programs/search/%24filters?catalogId={CATALOG}&skip={len(programs)}&limit={PAGE}&orderBy=code"
                           f"&formatDependents=false&effectiveDatesRange={today},{today}&ignoreEffectiveDating=false&ignoreTotalCount=false", ACTIVE))
        if not d["data"]:
            raise SystemExit(f"the calendar gave {len(programs)} of {total} programs")
        programs, total = programs + d["data"], d["listLength"]
    ids = {x["value"] for p in programs for m in p["degreeMaps"] or [] for t in m["semesters"] for r in t["requirements"]
           for x in r["requirementSelect"] if x["type"] == "courseSets"}
    sets = json.loads(get(f"{API}courseSets?ids={min(ids)}"))  # answers with every set, whichever is asked for
    return {"fetched": today, "programs": programs, "sets": list(sets.values()), "links": {u: links(get(u), u) for u in GUIDES}}


def links(page, base):
    """[(url, words)] of every PDF a page links."""
    found = re.findall(r'<a\b[^>]*?href="([^"]+\.pdf)"[^>]*>(.*?)</a>', page, re.S | re.I)
    return [(urljoin(base, html.unescape(u)), text(t)) for u, t in found]


def text(markup):
    """Its words, a line per paragraph."""
    lines = re.split(r"</(?:p|li|h\d|div)>|<br\s*/?>", markup or "")
    return "\n".join(s for s in (" ".join(html.unescape(re.sub(r"<[^>]+>|\u200b", "", x)).split()) for x in lines) if s)


def edition(url):
    """The school year a guide is for: "2026-27" from "F26-CPSC-Guide.pdf", "Planner 2025 2026.pdf" or "2026_2027-...pdf"; None when it does not say."""
    name = unquote(url.rsplit("/", 1)[-1])
    m = re.search(r"(?<![A-Za-z])F(\d\d)(?!\d)", name) or re.search(r"(?<!\d)20(\d\d)[ _-]+(?:20)?\d\d(?!\d)", name)
    return m and f"20{m[1]}-{int(m[1]) + 1:02}"


def key(name):
    """A program's name with what two pages write differently taken out."""
    return " ".join(re.sub(r"[^a-z ]", " ", re.sub(r"\bbachelor of science\b|\bconcentration( one)?\b|\bwith an?\b|\bin\b|\band\b", " ", name.lower())).split())


def guides(pages, programs):
    """{code: its newest guides}, and the links of the newest year that fit no program."""
    names, out, unread = {key(p["catalogDisplayName"] or ""): p["code"] for p in programs}, {}, []
    for page, rules in GUIDES.items():
        code = part = None
        for url, words in pages[page]:
            year, file = edition(url), re.sub(r"[-_]+", " ", unquote(url.rsplit("/", 1)[-1]))
            if not year:
                continue
            visual = "Visual" in file  # its link does not name the program: it stands right after the program's guide
            if rules:
                code = next((c for word, c in rules if word in file), None)
            elif not visual:
                # "BSc in Mathematics with a Concentration in ..." and "BSc in ... / BEd" are ways through the program named first
                code, part = names.get(key(words)), None
                if not code:
                    code, part = names.get(key(re.split(r" with a | \(| /", words)[0])), words
            row = {"edition": year, **({"visual": True} if visual else {}), **({"part": part} if part and code else {}), "url": url}
            rows = out.setdefault(code, []) if code else unread
            row = row if code else {**row, "words": words}
            if row not in rows:
                rows.append(row)
    newest = max(g["edition"] for gs in out.values() for g in gs)
    return ({c: [g for g in gs if g["edition"] == max(x["edition"] for x in gs)] for c, gs in out.items()},
            [u for u in unread if u["edition"] == newest])


def choice(x, codes, sets):
    v = x["value"]
    if x["type"] == "courses":
        return {"courses": [codes[i] for i in (v if isinstance(v, list) else [v])]}
    if x["type"] == "courseSets":
        return {"set": v} if v in sets else {"text": "A course from a list in the calendar"}
    return {"text": " ".join(str(v).split())}


def item(r, codes, sets):
    units, note = r.get("actualCredits") or {}, text(r["courseRequirementGroupFreeText"])
    n = units.get("min") or units.get("max")
    return {"any": [choice(x, codes, sets) for x in r["requirementSelect"]], **({"units": n} if n else {}),
            **({"most": True} if n and not units.get("min") else {}), **({"note": note} if note else {}),
            **({"area": r["area"]} if r["area"] else {}), **({"grade": r["minimumGrade"]} if r["minimumGrade"] else {}),
            **({"critical": True} if r.get("criticality") else {})}


def kind(p):
    name = p["catalogDisplayName"] or ""
    return next((k for k, (career, has) in KINDS.items() if p["career"].startswith(career) and re.search(has, name)), None)


def plan(m, codes, sets):
    terms = [{"year": int(t["year"].split()[-1]), "term": t.get("semester") or None,
              "items": [item(r, codes, sets) for r in t["requirements"] if r["requirementSelect"]]} for t in m["semesters"]]
    return {"name": " ".join(m["degreeMapName"].split()), "note": text(m["degreeMapNarrative"]), "terms": [t for t in terms if t["items"]]}


def build(raw, courses):
    codes = {c["courseGroupId"]: f"{c['subjectCode']} {c['courseNumber']}" for c in courses}
    sets = {s["courseSetGroupId"]: {"name": " ".join(s["name"].split()), "courses": sorted(codes[i] for i in s.get("courseList") or [] if i in codes)}
            for s in raw["sets"]}
    posted, unread = guides(raw["links"], raw["programs"])
    rows = []
    for p in raw["programs"]:
        plans = [plan(m, codes, sets) for m in p["degreeMaps"] or [] if m.get("displayedInCatalog")]
        plans = [m for m in plans if m["terms"]]
        if plans or kind(p):
            rows.append({"code": p["code"], "name": " ".join((p["catalogDisplayName"] or p["longName"]).split()), "kind": kind(p), "career": p["career"].split()[0],
                         "departments": p["departments"], "effective": p["effectiveStartDate"], "url": f"{SITE}/programs/{p['programGroupId']}",
                         "plans": plans, "guides": posted.get(p["code"], [])})
    # the calendar keeps an old code of a program beside its new one: the one with the plan is the one to show, else the newest
    best = {}
    for p in sorted(rows, key=lambda p: (bool(p["plans"]), p["effective"])):
        best[p["name"]] = p
    rows = [p for p in rows if p["plans"] or best[p["name"]] is p]
    used = {x["set"] for p in rows for m in p["plans"] for t in m["terms"] for i in t["items"] for x in i["any"] if "set" in x}
    return {"formatVersion": 1, "fetched": raw["fetched"], "credits": CREDITS, "programs": sorted(rows, key=lambda p: p["code"]),
            "sets": {i: sets[i] for i in sorted(used)}, "unread": unread}


def main():
    local = LOCAL / "programs.json"
    if "--raw" not in sys.argv:
        raw = fetch(datetime.date.today().isoformat())
        LOCAL.mkdir(parents=True, exist_ok=True)
        local.write_text(json.dumps(raw))
    d = build(json.loads(local.read_text()), json.loads((LOCAL / "courses.json").read_text())["courses"])
    OUT.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace('{"code":', '\n{"code":') + "\n")
    n = [p for p in d["programs"] if p["plans"]]
    print(f"{len(d['programs'])} programs, {len(n)} with {sum(len(p['plans']) for p in n)} plans, "
          f"{sum(not p['plans'] and bool(p['guides']) for p in d['programs'])} with a guide only, {len(d['unread'])} guide links not matched")


if __name__ == "__main__":
    main()
