#!/usr/bin/env python3
"""UCalgary class sections per term, from the public guest class search ("Class Schedule" on
ucalgary.ca, PeopleSoft) -> local/peoplesoft/sections-<term>.json (every field, kept out of git)
and data/sections/<term>.json (the same sections, credited). A term that is over adds only which courses
it had, to data/offered.json: who taught then and when is not needed, so it stays out of git.

The guest view has a Room column but leaves it empty, so these files say when each section meets,
not where. See docs/research/class-schedule.md.

Usage: python3 scripts/fetch_sections.py [term ... | --open]   (default: the two newest terms offered)
--open (scripts/refresh.ts): every offered term from the oldest one held that is not over, then the held ones that are over move to
data/offered.json, and their files in data/sections, data/enrolment and data/seats go.
Term ids match Coursedog's: 2271 = Winter 2027. One request a second; a term takes 5-15 minutes.
"""
import datetime, html, http.cookiejar, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "local" / "peoplesoft"
OUT = ROOT / "data" / "sections"
OFFERED = ROOT / "data" / "offered.json"
CATALOG = ROOT / "data" / "courses.json"
URL = "https://csprd.my.ucalgary.ca/psc/csprd/EMPLOYEE/SA/c/COMMUNITY_ACCESS.CLASS_SEARCH.GBL"
PUBLIC = "https://csprd.my.ucalgary.ca/psp/csprd/EMPLOYEE/SA/c/COMMUNITY_ACCESS.CLASS_SEARCH.GBL?public=yes"
CAREERS = {"UGRD": "Undergraduate Programs", "GRAD": "Graduate Programs", "MED": "Medicine Programs"}
TOO_MANY, NONE = "exceed the maximum limit", "search returns no results"


def text(s):
    return re.sub(r"[\s\xa0]+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def lines(s):
    return [t for t in (text(x) for x in re.split(r"<br\s*/?>|[\r\n]+", s)) if t]


class Search:
    """One guest session: load the form, then post term, search and (over 50 classes) confirm."""

    def __init__(self):
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.op.addheaders = [("User-Agent", "campusfinder (personal student project)")]
        form = self.open(URL + "?public=yes/&languageCd=ENG")
        self.form = form
        assert "id='ICSID'" in form, "the class search shows no form: down for maintenance, or changed"
        self.sid = re.search(r"name='ICSID' id='ICSID' value='([^']*)'", form).group(1)
        self.state = int(re.search(r"name='ICStateNum' id='ICStateNum' value='(\d+)'", form).group(1))

    def open(self, url, data=None):
        time.sleep(1)
        for wait in (5, 30, None):  # the odd dropped connection; retry before giving up
            try:
                return self.op.open(url, data, timeout=120).read().decode()
            except OSError:
                if wait is None:
                    raise
                time.sleep(wait)

    def post(self, action, **fields):
        d = {"ICAJAX": "1", "ICType": "Panel", "ICElementNum": "0", "ICStateNum": str(self.state),
             "ICAction": action, "ICSID": self.sid, **fields}
        self.state += 1
        return self.open(URL, urllib.parse.urlencode(d).encode())

    def run(self, term, subject, career="", number=None):
        f = {"CLASS_SRCH_WRK2_STRM$35$": term}
        self.post("CLASS_SRCH_WRK2_STRM$35$", **f)
        f.update({"SSR_CLSRCH_WRK_SUBJECT_SRCH$0": subject, "SSR_CLSRCH_WRK_ACAD_CAREER$2": career,
                  "SSR_CLSRCH_WRK_SSR_EXACT_MATCH1$1": "G" if number is None else "E",
                  "SSR_CLSRCH_WRK_CATALOG_NBR$1": "0" if number is None else number,
                  "SSR_CLSRCH_WRK_SSR_OPEN_ONLY$chk$3": "N"})
        r = self.post("CLASS_SRCH_WRK2_SSR_PB_CLASS_SRCH", **f)
        if "would you like to continue" in r:
            r = self.post("#ICSave")
        return r


def search(term, subject, career="", number=None):
    """Sections for one query, or None when the search hits the 250-section cap."""
    r = Search().run(term, subject, career, number)
    return None if TOO_MANY in r else results(r, f"{subject} {career} {number}")


def results(page, asked):
    """The sections on a results page, [] when it says there are none. A page that says neither (error, sign-in) is no answer: stop."""
    if NONE in page:
        return []
    rows = parse(page)
    assert rows, f"no sections on the answer for {asked}, and no word that there are none"
    return rows


def halves(numbers):
    """Course numbers to ask for: the catalog lists a two-term course by its B half only, a fall term has the A half."""
    return sorted({n for number in numbers for n in ([number[:-1] + "A", number] if number.endswith("B") else [number])})


def cell(chunk, field, i):
    m = re.search(rf"id='win0div{re.escape(field)}\${i}'[^>]*>(.*?)(?=<div[^>]*id='win0div|$)", chunk, re.S | re.I)
    return m.group(1) if m else ""


def clock(t):
    """'4:00PM' -> '16:00'."""
    h, m, ap = re.fullmatch(r"(\d+):(\d+)(AM|PM)", t).groups()
    return f"{int(h) % 12 + (12 if ap == 'PM' else 0):02d}:{m}"


def meeting(daytime, room, dates):
    m = {"room": room} if room else {}
    t = re.fullmatch(r"([A-Za-z]+) (\d+:\d+[AP]M) - (\d+:\d+[AP]M)", daytime)
    if t and t.group(2) == t.group(3):  # "ThFr 12:00AM - 12:00AM": the days are set, the time is not
        m.update(days=t.group(1), time="TBA")
    elif t:
        m.update(days=t.group(1), start=clock(t.group(2)), end=clock(t.group(3)))
    else:
        m["time"] = daytime  # "TBA"
    d = re.fullmatch(r"(\d{4})/(\d\d)/(\d\d) - (\d{4})/(\d\d)/(\d\d)", dates)
    if d:
        m.update(from_="-".join(d.groups()[:3]), to="-".join(d.groups()[3:]))
    return {k.rstrip("_"): v for k, v in m.items()}


def parse(page):
    """Every section on a results page, in source order, with every column the guest view shows."""
    page = html.unescape(page)
    heads = list(re.finditer(r"class='PAGROUPBOXLABELLEVEL1'[^>]*>(.*?)</td>", page, re.S))
    rows = []
    for h, nxt in zip(heads, heads[1:] + [None]):
        chunk = page[h.end():nxt.start() if nxt else len(page)]
        subject, number, title = re.fullmatch(r"(\S+)\s+(\S+)\s+-\s+(.*)", text(h.group(1)), re.S).groups()
        for i in sorted({int(x) for x in re.findall(r"id='MTG_CLASS_NBR\$(\d+)'", chunk)}):
            name = lines(cell(chunk, "MTG_CLASSNAME", i))  # ["01-LEC", "Regular"]
            section, component = name[0].split("-", 1)
            days, rooms, dates = (lines(cell(chunk, f, i)) for f in ("MTG_DAYTIME", "MTG_ROOM", "MTG_TOPIC"))
            status = re.search(r"alt=\"([^\"]+)\"", cell(chunk, "DERIVED_CLSRCH_SSR_STATUS_LONG", i))
            rows.append({
                "subject": subject, "number": number, "title": title,
                "classNbr": text(cell(chunk, "MTG_CLASS_NBR", i)), "section": section, "component": component,
                "session": name[1] if len(name) > 1 else "",
                "meetings": [meeting(d, rooms[k] if k < len(rooms) else "", dates[k] if k < len(dates) else "")
                             for k, d in enumerate(days)],
                "location": text(cell(chunk, "UCSS_E010_WRK_DESCR", i)),
                "instructors": lines(cell(chunk, "MTG_INSTR", i)),
                "sectionGroup": text(cell(chunk, "UCSS_E010_WRK_ASSOCIATED_CLASS", i)),
                "status": status.group(1) if status else "",
                "restrictions": text(cell(chunk, "UCSS_E010_WRK_HTMLAREA", i)),
            })
    return rows


def fetch_term(term, subjects, numbers):
    rows, split = [], []
    for n, subject in enumerate(subjects, 1):
        got = search(term, subject)
        if got is None:  # over the cap: split by career, then by catalog course number
            split.append(subject)
            got = []
            for career in CAREERS:
                part = search(term, subject, career)
                if part is None:
                    part = []
                    for num in halves(numbers.get((subject, CAREERS[career]), [])):
                        course = search(term, subject, career, num)
                        assert course is not None, f"{subject} {num} alone is over the 250-section cap"
                        part += course
                got += part
        rows += got
        print(f"{term} {n}/{len(subjects)} {subject}: {len(got)}", flush=True)
    seen, out = set(), []
    for r in rows:  # a course listed under two careers comes back twice
        if r["classNbr"] not in seen:
            seen.add(r["classNbr"])
            out.append(r)
    return out, split


def had(rows):
    """The courses a term had sections of, numbers by subject."""
    out = {}
    for r in rows:
        out.setdefault(r["subject"], set()).add(r["number"])
    return {k: sorted(v) for k, v in sorted(out.items())}


def add_offered(meta, rows):
    """Puts a past term in data/offered.json, in place of an earlier read of it."""
    terms = json.loads(OFFERED.read_text())["terms"] if OFFERED.exists() else {}
    terms[meta["term"]] = {"name": meta["termName"], "fetchedAt": meta["fetchedAt"], "courses": had(rows)}
    OFFERED.write_text(json.dumps({
        "formatVersion": 1,
        "fetchedAt": min(t["fetchedAt"] for t in terms.values()),
        "credits": [{"what": "Which courses past terms had",
                     "source": "University of Calgary Class Schedule (public class search)", "url": PUBLIC}],
        "terms": dict(sorted(terms.items()))}, indent=1) + "\n")


def last_day(rows):
    return max((m.get("to", "") for r in rows for m in r["meetings"]), default="")


def open_terms(offered, held, today):
    """held: {term: its last day}. A spring and its summer can come out together, so the two newest are not always all."""
    ahead = [t for t, last in held.items() if last >= today]
    return [t for t in sorted(offered) if t >= min(ahead)] if ahead else sorted(offered)[-2:]


def retire(today):
    for path in sorted(OUT.glob("*.json")):
        doc = json.loads(path.read_text())
        if "" < last_day(doc["sections"]) < today:  # "": no dates yet
            add_offered(doc, doc["sections"])
            for folder in (OUT, OUT.parent / "enrolment", OUT.parent / "seats"):
                (folder / path.name).unlink(missing_ok=True)
            print(f"{doc['term']} {doc['termName']}: over, moved to {OFFERED.name}")


def main():
    assert had([{"subject": "B", "number": "2"}, {"subject": "B", "number": "1"}, {"subject": "B", "number": "2"}]) == {"B": ["1", "2"]}
    assert clock("12:00AM") == "00:00" and clock("12:30PM") == "12:30" and clock("4:00PM") == "16:00"
    assert meeting("WeFr 4:00PM - 5:50PM", "", "2027/01/11 - 2027/04/13") == \
        {"days": "WeFr", "start": "16:00", "end": "17:50", "from": "2027-01-11", "to": "2027-04-13"}
    form = Search().form
    terms = dict(re.findall(r"<option value=\"(\d{4})\"[^>]*>\d{4} - ([^<]+)<", form))
    subjects = [s for s in re.findall(r"<option value=\"([A-Z]+)\"[^>]*>\1-", form)]
    assert len(terms) >= 2 and len(subjects) > 100, (terms, len(subjects))
    numbers = {}
    for c in json.loads(CATALOG.read_text())["courses"]:
        numbers.setdefault((c["subject"], c["career"]), set()).add(c["number"])
    numbers = {k: sorted(v) for k, v in numbers.items()}
    today = datetime.datetime.now(datetime.timezone.utc).date().isoformat()
    every = sys.argv[1:] == ["--open"]
    held = {p.stem: last_day(json.loads(p.read_text())["sections"]) for p in OUT.glob("*.json")} if every else {}
    for term in open_terms(terms, held, today) if every else sys.argv[1:] or sorted(terms)[-2:]:
        assert term in terms, f"term {term} not offered; offered: {terms}"
        fetched = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
        rows, split = fetch_term(term, subjects, numbers)
        if every and len(rows) <= 300:  # half a term would read as "not offered" for the rest; one held stays as it was, and its age tells
            print(f"{term} {terms[term]}: only {len(rows)} sections, left for a later run")
            continue
        assert len(rows) > 300, f"only {len(rows)} sections for {term}"
        RAW.mkdir(parents=True, exist_ok=True)
        OUT.mkdir(parents=True, exist_ok=True)
        meta = {"fetchedAt": fetched, "term": term, "termName": terms[term]}
        (RAW / f"sections-{term}.json").write_text(json.dumps(
            {**meta, "source": PUBLIC, "splitSubjects": split, "sections": rows}, indent=1))
        last = last_day(rows)
        if last and last < fetched[:10]:
            add_offered(meta, rows)
            print(f"{term} {terms[term]}: over, {len(rows)} sections' courses added to {OFFERED.name}")
            continue
        (OUT / f"{term}.json").write_text(json.dumps({
            "formatVersion": 1, **meta,
            "credits": [{"what": f"Class sections, {terms[term]} (days, times, dates, instructors; no rooms)",
                         "source": "University of Calgary Class Schedule (public class search)", "url": PUBLIC}],
            "note": "The public class search hides rooms, so meetings carry no room.",
            "sections": rows}, indent=1, ensure_ascii=False) + "\n")
        print(f"{term} {terms[term]}: {len(rows)} sections, split {split}")
    if every:
        retire(today)


if __name__ == "__main__":
    main()
