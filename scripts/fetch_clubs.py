"""Every student club of the Students' Union, with what it does in its own words -> data/clubs.json, and the clubs of the notices' job (fetch_notices.py).

Usage: python3 scripts/fetch_clubs.py

Read: the SU's list of active clubs on ClubHub, one request (the owner allows it, though its robots.txt bars the address, 2026-12-30); the
sheets on the SU's Clubs Week page, which say who has which table on which day; and the SU's calendar for the days of that week.
clubs     the whole list. about: its own summary, without addresses and people; kinds: the categories it chose; page: its page there;
          seen: the month the list had it; place: its name in places_clubs.py, when a page gives it a room;
          tables: its tables at a Clubs Week that is on or ahead, the courtyard where the sheet says it
          Also the student media: they are not on the list, but have a room and a table at every Clubs Week. seen is the month of the last one,
          and a year without one takes them out. No other group that is only on a sheet is kept: the list has who is active now.
week      the month of the last sheets
All clubs are listed, religious and political ones too: leaving some out would be taking sides (owner's decision, 2026-12-26).
"""
import datetime
import html
import json
import re
import statistics
import unicodedata
import urllib.parse
import urllib.request
from difflib import SequenceMatcher, get_close_matches
from pathlib import Path

import pymupdf

from places_clubs import CLUBS

OUT = Path(__file__).resolve().parent.parent / "data" / "clubs.json"
HUB = "https://suuofc.campuslabs.ca/engage"
LIST = HUB + "/api/discovery/search/organizations?top=1000&skip=0&orderBy%5B0%5D=UpperName%20asc"
WEEK = "https://su.ucalgary.ca/programs-services/students-union-clubs/clubs-week/"
DAYS = "https://su.ucalgary.ca/wp-json/tribe/events/v1/events?search=clubs+week&per_page=50&start_date="
MONTHS = 12  # one of the media not seen for this long is left out
CLUBS_LEAST, KEPT = 200, 0.7  # a list this short, or that lost this much since the last one, is not the whole list
LEAST = 60  # a week's sheets name some 160 to 290 clubs: fewer is a page that changed
SMALL = set("the of and at for in on club society association chapter student students undergraduate team fraternity ucalgary university calgary uofc uc".split())
CALLED = {"CJSW Radio": "cjsw", "Chacmool (archaeology club)": "chacmoolarchaeology", "Verbatim (linguistics club)": "verbatimlinguistics"}  # places_clubs.py name -> key() of the SU's
NOT_CLUBS = re.compile(r"^(reserved|su\b.*(table|booth)|students' union( clubs)?$|bmo\b)", re.I)
ADDRESS = re.compile(r"\S@\w+\.\w|https?:|www\.|\d{3}\W{1,2}\d{3}\W\d{4}", re.I)
PERSON = re.compile(r"[,.;:]?[^,.;:!?]*\b(?:Dr|Mr|Mrs|Ms|Prof|Professor)\b\.? [A-Z].*")  # and the rest, which may go on about them
DAY = re.compile(r"Mon|Tue|Wed|Thu|Fri")  # in a sheet's file name, as every one since 2022 has it


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "campus-clubs-reader/1.0"}), timeout=60) as r:
        return r.read()


def tidy(text):
    return " ".join(html.unescape(text or "").split())


def about(summary):
    """A club's summary without the sentences that give an address or a number, and cut where it names a person."""
    text = html.unescape(re.sub(r"<[^>]+>", " ", summary or ""))
    kept = tidy(" ".join(s for s in re.split(r"(?<=[.!?])\s+|[\r\n]+", text) if not ADDRESS.search(s)))
    return PERSON.sub("…", kept)


def listed(doc, before, month):
    """ClubHub's answer -> its clubs; refuses a part of the list. before: how many it had last time."""
    rows = [o for o in doc["value"] if o["Status"] == "Active" and o["Visibility"] == "Public"]
    if len(doc["value"]) < doc["@odata.count"] or len(rows) < max(CLUBS_LEAST, before * KEPT):
        raise ValueError(f"only {len(rows)} clubs on the list, {before} before")
    out = []
    for o in rows:
        name, short = tidy(o["Name"]), tidy(o["ShortName"])
        more = {"short": short if short != name else "", "about": about(o["Summary"]), "kinds": o["CategoryNames"], "place": room_of(name)}
        out.append({"name": name, "seen": month, "page": f"{HUB}/organization/{urllib.parse.quote(o['WebsiteKey'])}", **{k: v for k, v in more.items() if v}})
    return out


def lines(page):
    """The lines of a page, top to bottom: (y, [(x, word)] left to right)."""
    rows = []
    for x0, y0, _, y1, word, *_ in sorted(page.get_text("words"), key=lambda w: (w[1] + w[3]) / 2):
        mid = (y0 + y1) / 2
        if not rows or mid - rows[-1][0] > (y1 - y0) / 3:
            rows.append((mid, []))
        rows[-1][1].append((x0, word))
    return [(y, sorted(ws)) for y, ws in rows]


def tables(pdf):
    """A day's sheet -> [(table, courtyard or None, name)], from its list by table; nothing for a map of the tables.
    A sheet may have the same clubs again by name, right of that list; a long name takes the line above and the line under its number."""
    out, yard, right, column, last = [], None, None, None, 0
    for page in pymupdf.open(stream=pdf, filetype="pdf"):
        numbers, names = [], []
        for y, words in lines(page):
            line = " ".join(w for _, w in words)
            if re.match(r"Table Number\b", line):
                clubs = [x for x, w in words if w == "Club"]
                right = sum(clubs) / 2 if len(clubs) == 2 else page.rect.width
            if m := re.search(r"\b(North|South) Courtyard\b", line, re.I):
                yard = m[1].title()
                continue
            left = [(x, w) for x, w in words if x < (right or 0)]
            if left and re.fullmatch(r"\d{1,3}", left[0][1]):
                x, table = left[0][0], int(left[0][1])
                # a map after the list has the numbers again, all over the page
                if table <= last or abs(x - (column or x)) > 20:
                    continue
                column, last = column or x, table
                numbers.append((y, table, yard))
                left = left[1:]
            names.append((y, [w for _, w in left]))
        near = statistics.median([b[0] - a[0] for a, b in zip(numbers, numbers[1:])] or [20]) * 0.6
        said = {}
        for y, words in names if numbers else []:
            n = min(numbers, key=lambda n: abs(n[0] - y))
            if abs(n[0] - y) < near:
                said.setdefault(n, []).extend(words)
        for (_, table, where), words in said.items():
            name = tidy(" ".join(words)).strip(" *").replace("’", "'")
            if len(name) > 2 and not NOT_CLUBS.search(name):
                out.append((table, where, name))
    return out


def filler(word):
    """A word that tells no two clubs apart, misspelled too: "Univeristy"."""
    return word in SMALL or (len(word) > 6 and any(SequenceMatcher(None, word, w).ratio() > 0.85 for w in SMALL if len(w) > 6))


def key(name):
    """What two spellings of one club share."""
    s = unicodedata.normalize("NFKD", re.sub(r"\([^)]*\)| in support of .*", "", name)).lower()
    words = ["to" if w == "2" else w for w in re.findall(r"[a-z0-9]+", re.sub(r"['’\u0300-\u036f]", "", s).replace("u of c", "").replace("uof c", "").replace("uofc", ""))]
    return "".join(w for w in words if not filler(w)) or "".join(words)


def finder(clubs):
    """name on a sheet -> its row of clubs, or None. A sheet may have the club's whole name in brackets after its short one."""
    by = {}
    for c in clubs:
        by.setdefault(key(c["name"]), []).append(c)

    def find(name):
        for n in [name, *re.findall(r"\(([^)]*)\)", name)]:
            k = key(n)
            k = k if k in by else next(iter(get_close_matches(k, by, 1, 0.9)), "") if len(k) > 7 else ""
            if k in by:
                return max(by[k], key=lambda c: SequenceMatcher(None, c["name"].lower(), name.lower()).ratio())
        return None
    return find


def room_of(name):
    """The club's name in places_clubs.py, when a page gives it a room."""
    k = key(name)
    return next((p for p, *_ in CLUBS if key(p) == k or CALLED.get(p) == k), None)


def recent(seen, today):
    return (today.year - int(seen[:4])) * 12 + today.month - int(seen[5:7]) < MONTHS


def week(page):
    """The Clubs Week page -> (the month of its newest sheets, [(day "Mon", address)]); (None, []) while it has none."""
    links = dict.fromkeys(urllib.parse.urljoin(WEEK, html.unescape(h)) for h in re.findall(r'href="([^"]+\.pdf)"', page))
    dated = [(f"{m[1]}-{m[2]}", d[0], u) for u in links if (m := re.search(r"/uploads/(\d{4})/(\d\d)/([^/]+)$", u)) and (d := DAY.search(m[3]))]
    month = max((m for m, *_ in dated), default=None)
    return month, [(d, u) for m, d, u in dated if m == month]


def week_days(doc, month, today):
    """The days of the Clubs Week the sheets of `month` are for, {"Mon": "2027-01-18"}, while it is on or ahead: sheets come out days before."""
    days = sorted({e["start_date"][:10] for e in doc["events"] if re.search(r"clubs? week", e["title"], re.I)})
    if not days or not month or days[-1] < str(today):
        return {}
    first = datetime.date.fromisoformat(days[0])
    if month not in (f"{first:%Y-%m}", f"{first.replace(day=1) - datetime.timedelta(1):%Y-%m}"):
        return {}
    return {f"{datetime.date.fromisoformat(d):%a}": d for d in days}


def read_clubs(old, today):
    """The clubs' block as it is now, from the last one; read once a day, though its job runs more often."""
    if old["read"] == str(today) and any("page" in c for c in old["clubs"]):  # without: from before the list was read
        return old
    clubs = listed(json.loads(get(LIST)), sum("page" in c for c in old["clubs"]), f"{today:%Y-%m}")
    placed = {c.get("place") for c in clubs}
    media = [{k: c[k] for k in ("name", "seen", "place")} for c in old["clubs"] if "page" not in c and c.get("place") and c["place"] not in placed]
    clubs += media
    month, sheets = week(get(WEEK).decode("utf-8", "replace"))
    days = week_days(json.loads(get(DAYS + str(today - datetime.timedelta(6)))), month, today)
    if days:
        find, tabled = finder(clubs), [(days[d], *t) for d, u in sheets for t in tables(get(u))]
        if len({name for *_, name in tabled}) < LEAST:
            raise ValueError(f"only {len({name for *_, name in tabled})} clubs on the Clubs Week sheets")
        for day, table, yard, name in sorted(tabled, key=lambda t: t[:2]):
            if c := find(name):
                c.setdefault("tables", []).append({"day": day, "table": table, **({"courtyard": yard} if yard else {})})
        for c in media:
            c["seen"] = month if "tables" in c else c["seen"]
    clubs = [c for c in clubs if "page" in c or recent(c["seen"], today)]
    return {"read": str(today), "week": month or old["week"], "page": WEEK, "clubs": sorted(clubs, key=lambda c: c["name"].lower())}


def main(today):
    doc = read_clubs(json.loads(OUT.read_text()), today)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(doc['clubs'])} clubs, {sum('page' in c for c in doc['clubs'])} on the list, {sum('tables' in c for c in doc['clubs'])} with a table at a Clubs Week to come")


if __name__ == "__main__":
    main(datetime.date.today())
