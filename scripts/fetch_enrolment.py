#!/usr/bin/env python3
"""Students enrolled in each section, from the detail pages of the public guest class search (docs/research/class-schedule.md).

Usage: python3 scripts/fetch_enrolment.py TERM [--before 2027-01-25] [SUBJECT ...]   (default: every subject with a main campus section)
  -> local/peoplesoft/enrolment/<TERM>/<SUBJECT>.json (every field, kept out of git), one per finished subject: run again to resume
  -> data/enrolment/<TERM>.json (what the How busy? panel reads), rewritten after each subject
  -> data/seats/<TERM>.json (seats, wait list and reserved seats of each section, for viewer/bake/courses.ts), likewise
Run scripts/fetch_sections.py for the term first: it lists the sections. After: node viewer/bake/courses.ts and python3 scripts/build_sources.py.
--before reads again the subjects last read before that UTC day, for fresh numbers.
Main campus sections only, two requests a section, 5 subjects at a time (fewer when the site errors or slows): about an hour for a term.
Exits 1 when a subject failed or came back with fewer sections than data/sections lists, now or on an earlier run (--before reads those again).
"""
import argparse, collections, datetime, errno, html, http.client, json, os, re, socket, statistics, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import fetch_sections as F

OUT = F.OUT.parent / "enrolment"
SEATS = F.OUT.parent / "seats"  # apart: the browser fetches all of OUT
D ="SSR_CLS_DTL_WRK_"
MAIN = "Main UofC Campus"
RAW = F.RAW / "enrolment"
# what the panel needs of a section
SLIM = ("subject", "number", "section", "component", "session", "classNbr", "location", "meetings", "enrolled", "capacity")
# field in our file -> the page's own field
NUMBERS = {"capacity": D + "ENRL_CAP", "enrolled": D + "ENRL_TOT", "waitCapacity": D + "WAIT_CAP", "waitListed": D + "WAIT_TOT", "seatsLeft": D + "AVAILABLE_SEATS"}
RESERVED = {"number": "RSRV_CAP_NBR", "from": "START_DT", "to": "END_DT", "seats": "ENRL_CAP", "description": "DESCR254A"}


def fields(page):
    """Every field with text on a detail page by its id, instructor names and labels left out."""
    out = {}
    for m in re.finditer(r"id='win0div([^']+)'[^>]*>(.*?)(?=<div[^>]*id='win0div|$)", html.unescape(page), re.S | re.I):
        key, value = m.group(1), F.text(m.group(2))
        if value and value != "]]>" and "INSTR" not in key and "lbl" not in key and "GROUP" not in key and "MTGGP" not in key and key != "PSHIDDENFIELDS":
            out[key] = value
    return out


def number(f, key):
    """A number the page states; null where it states none, never 0."""
    return int(f[key]) if re.fullmatch(r"\d+", f.get(key, "")) else None


def detail(f):
    d = {k: number(f, v) for k, v in NUMBERS.items()}
    rows = sorted({int(k.rsplit("$", 1)[1]) for k in f if k.startswith("UCSS_RSR_CAP_VW_RSRV_CAP_NBR$")})
    # the last cell of a row runs into the next row's heading
    d["reserved"] = [{k: re.sub(r" Row \d+$", "", f.get(f"UCSS_RSR_CAP_VW_{v}${i}", "")) for k, v in RESERVED.items()} for i in rows]
    d["page"] = f
    return d


def offline(e):
    """Whether a failed request is our own connection's fault (Wi-Fi dropped), not the site's."""
    e = getattr(e, "reason", e)
    if isinstance(e, socket.gaierror) or getattr(e, "errno", None) in (errno.ENETDOWN, errno.ENETUNREACH, errno.EHOSTUNREACH):
        return True
    try:
        socket.create_connection(("1.1.1.1", 443), timeout=5).close()
        return False
    except OSError:
        return True


def link_changes():
    """How often this computer's network links went up or down: a Wi-Fi hop between two access points counts too, and resets requests under way."""
    return sum(int(p.read_text()) for p in Path("/sys/class/net").glob("*/carrier_changes"))


class Pace:
    """How many requests run at once: 5, halved when the site errors or answers twice as slowly as at first, one more after each 100 good ones."""
    MOST, WINDOW = 5, 30

    def __init__(self):
        self.free, self.limit, self.busy, self.good = threading.Condition(), self.MOST, 0, 0
        self.usual, self.recent, self.off = None, collections.deque(maxlen=self.WINDOW), False

    def __enter__(self):
        with self.free:
            self.free.wait_for(lambda: self.busy < self.limit)
            self.busy += 1

    def __exit__(self, *_):
        with self.free:
            self.busy -= 1
            self.free.notify_all()

    def ok(self, seconds, timed):
        with self.free:
            if self.off:
                self.off = False
                print(f"{now()} NETWORK back", flush=True)
            self.good += 1
            if timed:
                self.recent.append(seconds)
            if timed and len(self.recent) == self.WINDOW:
                typical = statistics.median(self.recent)  # not the mean: one stall on our side must not count
                self.usual = self.usual or typical
                if typical > 2 * self.usual:
                    return self._down(f"answers take {typical:.1f} s, {self.usual:.1f} s at first")
            if self.good >= 100 and self.limit < self.MOST:
                self.limit, self.good = self.limit + 1, 0
                print(f"{now()} PACE up to {self.limit}", flush=True)
                self.free.notify_all()

    def error(self, e):
        with self.free:
            self._down(repr(e))

    def wait_for_network(self, e):
        with self.free:
            if not self.off:
                self.off = True
                print(f"{now()} NETWORK down here, waiting: {e!r}", flush=True)
        time.sleep(5)

    def _down(self, why):
        self.limit, self.good = max(1, self.limit // 2), 0
        self.recent.clear()
        print(f"{now()} PACE down to {self.limit}: {why}", flush=True)


PACE = Pace()


class Session(F.Search):
    def open(self, url, data=None):
        waits, gone = [10, 60], None
        while True:
            with PACE:
                time.sleep(1)
                start, links = time.monotonic(), link_changes()
                try:
                    page = self.op.open(url, data, timeout=120).read().decode()
                    # only section pages are alike (0.5 s, alone or 5 at once); a results list takes longer the more sections it has
                    PACE.ok(time.monotonic() - start, b"MTG_CLASS_NBR" in (data or b""))
                    return page
                except (OSError, http.client.HTTPException) as e:
                    err = e
            if not isinstance(err, F.urllib.error.HTTPError) and (link_changes() != links or offline(err)):  # an HTTP error is an answer, so we are online
                gone = gone or time.monotonic()
                if time.monotonic() - gone > 3600:
                    raise err
                PACE.wait_for_network(err)
                continue
            PACE.error(err)
            if not waits:
                raise err
            time.sleep(waits.pop(0))


def session():
    """A guest session under a generic client name: no project or owner in requests."""
    s = Session.__new__(Session)
    s.op = F.urllib.request.build_opener(F.urllib.request.HTTPCookieProcessor(F.http.cookiejar.CookieJar()))
    s.op.addheaders = [("User-Agent", "Mozilla/5.0 (compatible; python-urllib)")]
    form = s.open(F.URL + "?public=yes/&languageCd=ENG")
    s.sid = re.search(r"name='ICSID' id='ICSID' value='([^']*)'", form).group(1)
    s.state = int(re.search(r"name='ICStateNum' id='ICStateNum' value='(\d+)'", form).group(1))
    return s


def searches(subject, term):
    """(session, results page) for each search that covers the subject: whole, else by career, else by course number (the 250-section cap)."""
    s = session()
    page = s.run(term, subject)
    if F.TOO_MANY not in page:
        yield s, page
        return
    courses = json.loads(F.CATALOG.read_text())["courses"]
    for code, name in F.CAREERS.items():
        s = session()
        page = s.run(term, subject, code)
        if F.TOO_MANY not in page:
            yield s, page
            continue
        for n in F.halves(c["number"] for c in courses if c["subject"] == subject and c["career"] == name):
            s = session()
            yield s, s.run(term, subject, code, n)


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")


def fetch(subject, term):
    """Every main campus section of a subject with its numbers."""
    out, seen = [], set()
    for s, page in searches(subject, term):
        rows = F.results(page, subject)
        ids = {F.text(F.cell(html.unescape(page), "MTG_CLASS_NBR", i)): i for i in range(len(rows))}
        assert len(ids) == len(rows), (len(ids), len(rows))
        for r in rows:
            if r["classNbr"] in seen or r["location"] != MAIN:
                continue
            seen.add(r["classNbr"])
            f = fields(s.post(f"MTG_CLASS_NBR${ids[r['classNbr']]}"))
            got = f.get(D + "CLASS_NBR")
            # a number on the wrong section would be made-up data
            assert got == r["classNbr"], f"asked for {r['classNbr']}, page shows {got}"
            out.append({**{k: v for k, v in r.items() if k != "instructors"}, **detail(f)})
            s.post("CLASS_SRCH_WRK2_SSR_PB_BACK")
    return out


def own_line(x):
    """The row of a combined class (taught together) in its group's list; None for a class on its own."""
    return next((k.split("$")[1] for k, v in x["page"].items() if k.startswith("CLASS_NAME$") and f"({x['classNbr']})" in v), None)


def slim(x):
    """A section as the panel needs it. Combined classes (taught together) each show the group's total as theirs, so take its own line in the group's list; their seats are shared, so none are given."""
    own = own_line(x)
    group = {"enrolled": number(x["page"], f"DERIVED_CLS_CMB_ENRL_TOT${own}"), "capacity": None} if own else {}
    return {**{k: x[k] for k in SLIM}, **group}


def seats(x, read):
    """A section's seats and wait list for its course card. A combined class has its own count of people waiting; the seats and the wait list's size are the group's, so null."""
    own = own_line(x)
    group = {"waitListed": number(x["page"], f"DERIVED_CLS_CMB_WAIT_TOT${own}"), "waitCapacity": None, "seatsLeft": None} if own else {}
    return {**{k: x[k] for k in ("classNbr", "status", "seatsLeft", "waitListed", "waitCapacity", "reserved")}, **group, "read": read}


def public(d):
    """A finished subject without the fields that stay out of git: a row a section for the panel and one for the course card."""
    return {"subject": d["subject"], "fetchedAt": d["fetchedAt"], "enrolment": [slim(x) for x in d["sections"]], "seats": [seats(x, d["fetchedAt"]) for x in d["sections"]]}


def merge(term, want, listed):
    done = [public(json.loads(p.read_text())) for p in sorted((RAW / term).glob("*.json"))]
    if done:  # else every subject failed: main() says which
        write(term, done, want, listed)


def write(term, done, want, listed):
    """The panel's file and the course cards', from every subject of public(); `gone`: sections data/sections lists that the class search no longer shows."""
    read, subjects = {x["classNbr"] for d in done for x in d["enrolment"]}, {d["subject"] for d in done}
    gone = [" ".join(s[k] for k in ("subject", "number", "component", "section")) for s in listed
            if s["location"] == MAIN and s["subject"] in subjects and s["classNbr"] not in read]
    name = json.loads((F.OUT / f"{term}.json").read_text())["termName"]
    OUT.mkdir(exist_ok=True)
    (OUT / f"{term}.json").write_text(json.dumps({
        "formatVersion": 1, "term": term, "from": min(d["fetchedAt"] for d in done), "to": max(d["fetchedAt"] for d in done),
        "credits": [{"what": f"Students enrolled in each main campus section, {name}",
                     "source": "University of Calgary Class Schedule (public class search)", "url": F.PUBLIC}],
        "subjects": len(done), "subjectsOf": len(want), "gone": gone, "sections": [x for d in done for x in d["enrolment"]]},
        ensure_ascii=False) + "\n")
    SEATS.mkdir(exist_ok=True)
    (SEATS / f"{term}.json").write_text(json.dumps({"formatVersion": 1, "term": term, "sections": [x for d in done for x in d["seats"]]}, ensure_ascii=False) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("term")
    ap.add_argument("subjects", nargs="*")
    ap.add_argument("--before", default="")
    a = ap.parse_args()
    listed = json.loads((F.OUT / f"{a.term}.json").read_text())["sections"]
    want = collections.Counter(s["subject"] for s in listed if s["location"] == MAIN)
    (RAW / a.term).mkdir(parents=True, exist_ok=True)
    failed, fewer, writing = [], [], threading.Lock()

    def one(subject, count):
        path = RAW / a.term / f"{subject}.json"
        if path.exists() and (saved := json.loads(path.read_text()))["fetchedAt"] >= a.before:
            if len(saved["sections"]) < count:  # not read again (cancelled classes would be, on every run), but still said
                fewer.append(subject)
            return
        if len(failed) >= 5:  # blocked, or the site changed: stop asking
            failed.append(subject)
            return
        try:
            out = fetch(subject, a.term)
        except Exception as e:  # one bad page must not end a long run; run again for these
            failed.append(subject)
            print(f"{now()} {subject} FAILED: {e!r}", flush=True)
            return
        with writing:
            part = path.with_suffix(".part")  # a stop halfway must not leave a file that counts as finished
            part.write_text(json.dumps({"fetchedAt": now(), "term": a.term, "subject": subject, "sections": out}, indent=1, ensure_ascii=False) + "\n")
            os.replace(part, path)
            merge(a.term, want, listed)
            if len(out) < count:
                fewer.append(subject)
            print(f"{now()} {subject}: {len(out)} read, {count} listed before{' WARNING: fewer' if len(out) < count else ''}, {sum(r['enrolled'] is None for r in out)} give no number", flush=True)

    with ThreadPoolExecutor(Pace.MOST) as pool:  # biggest first, so a half-done file already covers most classes
        for f in [pool.submit(one, s, n) for s, n in want.most_common() if not a.subjects or s in a.subjects]:
            f.result()
    merge(a.term, want, listed)  # also when every subject was already saved
    print("failed:", failed or "none", "| fewer sections than listed:", fewer or "none", flush=True)
    sys.exit(bool(failed or fewer))


if __name__ == "__main__":
    main()
