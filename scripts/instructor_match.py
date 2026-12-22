"""Which public work page belongs to an instructor the class search names, and the office it prints. No network.
Used by fetch_instructor_offices.py."""
import html
import re
import unicodedata
from collections import Counter, defaultdict

import plan_rooms
from instructor_units import fits

STUDENT = re.compile(r"\bstudent\b(?! (experience|affairs|services|success|life|fund|advis|recruit))|\bcandidate\b|\b(grad|graduate|teaching|research)\.? assist(ant)?\b|\b(MA|MSc|PhD)$", re.I)
NOBODY = {"staff", "tba", "to be announced"}


def words(name):
    """"Zoë O'Neil-Smith" -> ["zoe", "oneil", "smith"], the way the site makes its page addresses."""
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower().replace("'", "")
    return re.findall(r"[a-z0-9]+", plain)


def instructors(terms):
    """{name: subjects taught on main campus} from the data/sections files, which end some names in a comma."""
    out = defaultdict(set)
    for term in terms:
        for s in term["sections"]:
            if "Main" in s.get("location", ""):
                for name in (n.rstrip(", ") for n in s["instructors"]):
                    if name.lower() not in NOBODY and len(words(name)) > 1:
                        out[name].add(s["subject"])
    return dict(out)


def slugs(sitemap):
    """The last part of every address in the sitemap that can be a person's page."""
    found = re.findall(r"<loc>https?://[^/<]+/([^/<]+)</loc>", sitemap)
    return sorted({s for s in found if s not in ("people-directory", "business-directory")})


def same_person(a, b):
    """Middle names must not contradict: "Ann B Lee" can be "ann-lee" or "ann-beth-lee", never "ann-c-lee"."""
    short, long = sorted((a[1:-1], b[1:-1]), key=len)
    rest = iter(long)
    return all(any(x.startswith(y) or y.startswith(x) for y in rest) for x in short)


def shared_names(people, slugs):
    """Instructors whose first and last name lead to two pages or more."""
    count = Counter((w[0], w[-1]) for s in slugs if len(w := words(re.sub(r"-\d+$", "", s))) > 1)
    return {n for n in people if count[words(n)[0], words(n)[-1]] > 1}


def pages(people, slugs):
    """{instructor: slug} where first and last name lead to exactly one page and that page to one person."""
    by_name = defaultdict(list)
    for s in slugs:
        w = words(re.sub(r"-\d+$", "", s))
        if len(w) > 1:
            by_name[w[0], w[-1]].append(s)
    out = {}
    for name in people:
        w = words(name)
        hits = by_name.get((w[0], w[-1]), [])
        if len(hits) == 1 and same_person(w, words(re.sub(r"-\d+$", "", hits[0]))):
            out[name] = hits[0]
    owners = defaultdict(list)
    for name, s in out.items():
        owners[s].append(words(name))
    return {n: s for n, s in out.items() if all(same_person(words(n), o) for o in owners[s])}


def plain(fragment):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def profile(page):
    """What a UCalgary Profiles page prints of the job: [(title, unit)] and the text under Location."""
    jobs = []
    for job in re.findall(r'(?s)<div class="job">(.*?)</div>', page):
        title, unit = (re.search(rf'(?s)<p class="{c}">(.*?)</p>', job) for c in ("title", "unit-department"))
        jobs.append((plain(title[1]) if title else "", re.sub(r" ,", ",", plain(unit[1])) if unit else ""))
    where = re.search(r'(?s)<p class="title uppercase">Location</p>(.*?)</div>', page)
    return jobs, plain(where[1]) if where else ""


def offices(where):
    """The parts of a Location that are offices: "Office: BI391 Lab: BI343" is BI391."""
    parts = re.split(r"(?:^|(?<= ))([A-Za-z]{2}[A-Za-z ()-]*?) ?: ?", where)
    named = list(zip(parts[1::2], parts[2::2], strict=True)) or [("Office", where)]
    return [f"{label} {text}" if label.lower() in plan_rooms.NAMES else text for label, text in named
            if "office" in label.lower() or not re.search(r"\b(lab|labs|laborator|clinic|studio|hospital|fax|phone)", label, re.I)]


def haskayne(page):
    """{first and last name: [(name, title, area, location)]} from the Haskayne directory, whose rows read "Name, title | SH 334 |
    address" under a panel or "Accounting [ACCT]" heading. Its doctoral students get the title "student", so that they are left out."""
    out = defaultdict(list)
    area, students = "", False
    for head, sub, _, row in re.findall(r'(?s)<h3 class="panel-title">(.*?)</h3>|<strong[^>]*>([^<]*\[[A-Z]+\])[^<]*</strong>|<(p|li)>(.*?)</\3>', re.sub(r"<p>(<br>)?(?=<strong)", "", page)):
        if head or sub:
            students = "Doctoral Students" in head if head else students
            area = plain(head or sub)
            continue
        cells = [c.strip() for c in plain(row).split("|")]
        name, _, title = cells[0].partition(",")
        w = words(name)
        if 1 < len(w) < 6 and (students or len(cells) > 1):
            room = next((c for c in cells[1:] if re.match(r"(SH|MTH) ?\d", c)), "")
            out[w[0], w[-1]].append((name.strip(), "student" if students else title.strip(" ,"), area, room))
    return out


def placed(texts, plans):
    """[(building, room label on our plan or None)]; a room our plan lacks leaves the building."""
    out = []
    for text in texts:
        for code, room in plan_rooms.read_room(text, set(plans)):
            out.append((code, room and plan_rooms.on_plan(room, plans[code])))
    out = list(dict.fromkeys(out))
    return [(c, r) for c, r in out if r or not any(c == d and q for d, q in out)]


def entry(title, unit, at, url, read):
    return {"title": title, "unit": unit, "building": at[0], **({"room": at[1]} if at[1] else {}), "url": url, "read": read}


def from_profile(subjects, page, plans, url, read):
    """(entries, why none) for one instructor from their page. The first job that fits the subjects gives title and unit."""
    jobs, where = profile(page)
    if any(STUDENT.search(t) for t, _ in jobs):
        return [], "student"
    fit = next(((t, u) for t, u in jobs if fits(u, subjects)), None)
    if not fit:
        return [], "unit does not fit" if jobs else "no job on the page"
    at = placed(offices(where), plans)
    return [entry(*fit, p, url, read) for p in at], None if at else "no office we can place"


def from_haskayne(name, directory, plans, url, read):
    """(entries, whether it lists the name as a student). Someone with two jobs has two rows."""
    w = words(name)
    rows = [r for r in directory.get((w[0], w[-1]), []) if same_person(w, words(r[0]))]
    if any(STUDENT.search(title) for _, title, _, _ in rows):
        return [], True
    out = []
    for _, title, area, where in rows:
        out = both(out, [entry(title, f"Haskayne School of Business, {area}".rstrip(", "), p, url, read) for p in placed([where], plans)])
    return out, False


def one_record(entries):
    """The first office, with any other in "also": a page can print two, and the two directories can disagree."""
    return {**entries[0], **({"also": entries[1:]} if entries[1:] else {})}


def both(one, two):
    """Two directories: the second adds only what differs. A building alone adds nothing to a room in it."""
    seen = {(e["building"], e.get("room")) for e in one}
    more = [e for e in two if (e["building"], e.get("room")) not in seen and ("room" in e or not any(b == e["building"] for b, _ in seen))]
    kept = [e for e in one if "room" in e or not any(e["building"] == m["building"] for m in more)]
    return kept + more
