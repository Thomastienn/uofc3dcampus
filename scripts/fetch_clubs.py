"""Every student club of the Students' Union seen lately -> data/clubs.json, and the clubs of the notices' job (fetch_notices.py).

Usage: python3 scripts/fetch_clubs.py [<Clubs Week PDF of an earlier term> <its month, 2026-01>]...

Read: the PDFs the SU's Clubs Week page links to (who has a table on which day, September and January), and who hosts the events in
the clubs' own calendar. seen: the month of the last of these that names the club. One not named for a year is gone from the list,
so it follows the clubs by itself. The SU's full list is not read: its robots.txt bars the address that gives it.
All clubs are listed, religious and political ones too: leaving some out would be taking sides (owner's decision, 2026-12-26).
"""
import datetime
import html
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path

import pymupdf

from places_clubs import CLUBS

OUT = Path(__file__).resolve().parent.parent / "data" / "clubs.json"
WEEK = "https://su.ucalgary.ca/programs-services/students-union-clubs/clubs-week/"
CALENDAR = "https://suuofc.campuslabs.ca/engage/events.ics"
MONTHS = 12  # a club not seen for this long is left out
LEAST = 60  # a week's sheets name some 160 to 290 clubs: fewer is a page that changed
SMALL = set("the of and at for in on club society association chapter student students undergraduate team fraternity ucalgary university calgary uofc uc".split())
GROUP = re.compile(r"\b(club|society|association|network|team|alliance|collective|initiative|foundation|council|union|group|program|project|chapter|calgary)\b", re.I)
CALLED = {"CJSW Radio": "cjsw", "Chacmool (archaeology club)": "chacmoolarchaeology", "Verbatim (linguistics club)": "verbatimlinguistics"}  # places_clubs.py name -> key() of the SU's
NOT_CLUBS = re.compile(r"^(table number|club name|north courtyard|south courtyard|ordered by|yellow|reserved|su\b.*(table|booth)|students' union( clubs)?$|bmo\b)", re.I)


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "campus-clubs-reader/1.0"}), timeout=60) as r:
        return r.read()


def lines(pdf):
    """The text of each line of each page, left to right, as the sheets are tables."""
    for page in pymupdf.open(stream=pdf, filetype="pdf"):
        rows = []
        for x0, y0, _, y1, word, *_ in sorted(page.get_text("words"), key=lambda w: (w[1] + w[3]) / 2):
            mid = (y0 + y1) / 2
            if not rows or mid - rows[-1][0] > (y1 - y0) / 3:
                rows.append((mid, []))
            rows[-1][1].append((x0, word))
        for _, words in rows:
            yield " ".join(w for _, w in sorted(words))


def names(pdf):
    """The clubs of a sheet: "12 Chess Club" by table, or "Chess Club 12 12" by club."""
    for line in lines(pdf):
        m = re.match(r"^\d{1,3} (\D.*)$", line) or re.match(r"^(\D.*?)(?: \d{1,3})+$", line)
        name = m and re.sub(r"(?: \d{1,3})+$", "", m[1]).strip(" *").replace("’", "'")
        if name and len(name) > 2 and not NOT_CLUBS.search(name):
            yield name


def filler(word):
    """A word that tells no two clubs apart, misspelled too: "Univeristy"."""
    return word in SMALL or (len(word) > 6 and any(SequenceMatcher(None, word, w).ratio() > 0.85 for w in SMALL if len(w) > 6))


def key(name):
    """What two spellings of one club share."""
    s = unicodedata.normalize("NFKD", re.sub(r"\([^)]*\)| in support of .*", "", name)).lower()
    words = ["to" if w == "2" else w for w in re.findall(r"[a-z0-9]+", re.sub(r"['\u0300-\u036f]", "", s).replace("u of c", "").replace("uof c", "").replace("uofc", ""))]
    return "".join(w for w in words if not filler(w)) or "".join(words)


def merge(rows):
    """[(name, month)] -> one row a club, spelled as last seen: as most sheets spell it, without a misspelled filler word."""
    clubs = {}
    for name, seen in rows:
        k = key(name)
        k = next((o for o in clubs if o == k or (len(k) > 7 and SequenceMatcher(None, o, k).ratio() > 0.9)), k)
        clubs.setdefault(k, []).append((name, seen))
    out = []
    for seen in clubs.values():
        last = max(m for _, m in seen)
        now = [n for n, m in seen if m == last]
        out.append((max(now, key=lambda n: (-sum(filler(w) and w not in SMALL for w in re.findall(r"[a-z]+", n.lower())), now.count(n), n)), last))
    return sorted(out, key=lambda x: x[0].lower())


def room_of(name):
    """The club's name in places_clubs.py, when a page gives it a room."""
    k = key(name)
    return next((p for p, *_ in CLUBS if key(p) == k or CALLED.get(p) == k), None)


def recent(seen, today):
    return (today.year - int(seen[:4])) * 12 + today.month - int(seen[5:7]) < MONTHS


def people(tabled, others):
    """The tabled names that may be a person's: two bare words, neither a club's, seen once and by no other source. A sheet has had one."""
    all_ = [key(n) for n, _ in tabled + others]
    return {n for n, _ in tabled if re.fullmatch(r"[A-Z][a-z]+ [A-Z][a-z]+", n) and not GROUP.search(n) and all_.count(key(n)) < 2}


def week(page):
    """The Clubs Week page -> (its month, its sheets' addresses)."""
    links = [urllib.parse.urljoin(WEEK, html.unescape(h)) for h in re.findall(r'href="([^"]+\.pdf)"', page)]
    links = [u for u in dict.fromkeys(links) if re.search(r"clubs?-?week", u, re.I)]
    months = {f"{m[1]}-{m[2]}" for u in links if (m := re.search(r"/uploads/(\d{4})/(\d\d)/", u))}
    if not months:
        raise ValueError("no Clubs Week sheets on the page")
    return max(months), [u for u in links if "/uploads/" + max(months).replace("-", "/") in u]


def hosts(ics, today):
    """The clubs hosting an event of the calendar from this month on."""
    text = re.sub(r"\r?\n[ \t]", "", ics)
    found = {re.sub(r"\\(.)", r"\1", h).strip().replace("’", "'") for h in re.findall(r"^X-HOSTS:(.+?)\r?$", text, re.M)}
    return [(h, f"{today:%Y-%m}") for h in found if not NOT_CLUBS.search(h)]


def read_clubs(old, today, more=()):
    """The clubs' block as it is now, from the last one; read once a day, though its job runs more often."""
    if old and old.get("read") == str(today) and not more:
        return old
    month, sheets = week(get(WEEK).decode("utf-8", "replace"))
    tabled = [(n, month) for u in sheets for n in names(get(u))]
    if len({n for n, _ in tabled}) < LEAST:
        raise ValueError(f"only {len(tabled)} clubs on the Clubs Week sheets")
    others = [(c["name"], c["seen"]) for c in (old or {}).get("clubs", [])] + list(more) + hosts(get(CALENDAR).decode("utf-8", "replace"), today)
    out = people(tabled, others)
    rows = merge([x for x in tabled if x[0] not in out] + others)
    clubs = [{"name": n, "seen": s, **({"place": p} if (p := room_of(n)) else {})} for n, s in rows if recent(s, today)]
    return {"read": str(today), "week": month, "page": WEEK, "clubs": clubs}


def main(args, today):
    more = [(n, seen) for url, seen in zip(args[::2], args[1::2]) for n in names(get(url))]
    doc = read_clubs(json.loads(OUT.read_text()) if OUT.exists() else None, today, more)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(doc['clubs'])} clubs, Clubs Week of {doc['week']}")


if __name__ == "__main__":
    main(sys.argv[1:], datetime.date.today())
