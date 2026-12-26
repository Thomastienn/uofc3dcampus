#!/usr/bin/env python3
"""Campus Security's building hours and the university's announcements as they are now -> DIR/notices.json.

Usage: python3 scripts/fetch_notices.py DIR   (.github/workflows/notices.yml: DIR is a checkout of the branch data/notices)

hours     the whole current hours list by our building id, the rows build_building_info.py writes: data/building_info.json
          holds the same list as old as its last fetch
sources   per page of PAGES the paragraphs that announce something: a notice word (closed, outage, ...) and a date, not
          over yet. title and text as printed; from and to: the first and last day the words name;
          no from when they name only an end ("we will reopen January 4th"): the page does not say since when;
          reopens: the day it says things open again, when it says one day for all
clubs     the student clubs, read once a day (fetch_clubs.py)
A notice with no date is left out: when it ends would be a guess. Emergency alerts are not read: a late copy is worse than none.
A page that fails keeps the notices DIR/notices.json had, with the day they were read, and the script exits 1 at the end.
"""
import datetime
import json
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo

import build_building_info as info
import fetch_clubs
import fetch_hours

BLOCK = "layout-blocks-ucws"  # the class of every content block on the university's own pages
# id, name, page, the class of the blocks to read, data/places.json id when the page is about that place alone
PAGES = [
    ("students", "UCalgary Current Students", "https://www.ucalgary.ca/current-students", BLOCK, None),
    ("enrolment", "UCalgary Enrolment Services", "https://www.ucalgary.ca/registrar/contact-and-support", BLOCK, None),
    ("parking", "UCalgary Parking Services", "https://www.ucalgary.ca/ancillary/parking", BLOCK, None),
    ("residence", "UCalgary Residence Services", "https://www.ucalgary.ca/ancillary/residence", BLOCK, None),
    ("food", "UCalgary Food Services", "https://www.ucalgary.ca/ancillary/food-services", BLOCK, None),
    ("facilities", "UCalgary Facilities", "https://www.ucalgary.ca/facilities", BLOCK, None),
    ("security", "UCalgary Campus Security", "https://www.ucalgary.ca/risk/campus-security", BLOCK, None),
    ("wellness", "UCalgary Wellness Services", "https://www.ucalgary.ca/wellness-services", BLOCK, None),
    ("bookstore", "UCalgary Bookstore", "https://shop.ucalgary.ca/", "alert-bar", "ucalgary-bookstore-msc"),
]
# not "closes" and "close": those are mostly deadlines ("applications close")
WORD = re.compile(r"\b(closed|closures?|closing(?! dates?)|re-?open\w*|outages?|unavailable|not (be )?available|out of service|disrupt\w*"
                  r"|interrupt\w*|shut ?downs?|detours?|maintenance work|cancell?ed|suspended|paused|postponed)\b", re.I)
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
# "Dec. 24", "January 4th 2027", "Dec. 25-26, 2026"; the number after "to" is not a day when it is a time ("Dec. 24 to 5 p.m.")
DATE = re.compile(r"\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?"
                  r"|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})(?!\d)(?:st|nd|rd|th)?"
                  r"(?:\s*(?:[-–—/&]|to|and|through|until)\s*(\d{1,2})(?!\d|:|\s*(?:[ap]\.?m|noon))(?:st|nd|rd|th)?)?(?:[,\s]+(20\d\d))?\b")

# before a notice's only date: that day is when it ends
REOPENS = re.compile(r"(?<!not )(?<!n.t )\bre-?open\w*\b[^.!?\n]*?" + DATE.pattern.replace(r"\b(Jan", r"\b(?P<month>Jan", 1), re.I)
UNTIL = re.compile(r"\b(until|till|through|re-?open\w*)\b[^.!?\n]*$", re.I)


class Blocks(HTMLParser):
    """The headings, paragraphs and list items in each <div> of a class: [[kind "h" | "p" | "li", text], ...] per div."""

    def __init__(self, css):
        super().__init__()
        self.css, self.divs, self.lists, self.open, self.blocks = css, 0, 0, False, []

    def handle_starttag(self, tag, attrs):
        if tag == "div":
            if self.divs or self.css in (dict(attrs).get("class") or ""):
                self.divs += 1
                if self.divs == 1:
                    self.blocks.append([])
        elif self.divs and tag in ("ul", "ol"):
            self.lists += 1
        elif self.divs and re.fullmatch("h[1-6]|p|li", tag):
            self.blocks[-1].append(["h" if tag[0] == "h" else "li" if self.lists else "p", ""])
            self.open = True
        elif self.open and tag == "br":
            self.blocks[-1][-1][1] += "\n"

    def handle_endtag(self, tag):
        if self.divs and tag == "div":
            self.divs -= 1
        elif self.divs and tag in ("ul", "ol"):
            self.lists -= 1
        elif re.fullmatch("h[1-6]|p|li", tag):
            self.open = False

    def handle_data(self, data):
        if self.open:
            self.blocks[-1][-1][1] += re.sub(r"\s+", " ", data)


def paragraphs(html, css):
    """Blocks' pairs with the whitespace tidied; a list goes with the paragraph it follows."""
    parser = Blocks(css)
    parser.feed(html)
    parser.close()
    out = []
    for block in parser.blocks:
        out.append([])
        for kind, text in block:
            text = "\n".join(x for x in (" ".join(line.split()) for line in text.split("\n")) if x)
            if text and kind == "li" and out[-1] and out[-1][-1][0] != "h":
                out[-1][-1][1] += "\n" + text
            elif text:
                out[-1].append([kind, text])
    return out


def dates(text, today):
    """The days a text names. One with no year is in the year that puts it nearest the first one that has it, or today."""
    named = [(MONTHS.index(m[1][:3]) + 1, int(d), m[4] and int(m[4])) for m in DATE.finditer(text) for d in (m[2], m[3]) if d]
    near = next((datetime.date(y, m, d) for m, d, y in named if y), today)
    out = set()
    for m, d, y in named:
        days = []
        for year in [y] if y else [near.year - 1, near.year, near.year + 1]:
            try:
                days.append(datetime.date(year, m, d))
            except ValueError:  # February 29
                pass
        out |= set(sorted(days, key=lambda x: abs(x - near))[:1])
    return sorted(out)


def own_title(text):
    """A title for a paragraph with no heading of its own: its first sentence up to the first date, without "Please be advised of"."""
    date = DATE.search(text)
    start = re.split(r"(?<=[.!?])\s", text[:date.start()] if date else text)[0]
    start = re.sub(r"^Please (?:be advised|note)(?: of| that)?:?(?: an?\b)?\s+", "", start)
    start = re.sub(r"(?:[\s,]+(?:from|on|at|until|between|by|the|noon|midnight|starting|\w+day))+[\s,]*$", "", start).strip(" .,:")
    return start[:1].upper() + start[1:] or text.split("\n")[0]


def notices(blocks, today, place=None):
    """The announcements among a page's paragraphs. A heading is the title of the first one under it, and of that one only:
    the Registrar's "Holiday office closure" has the PeopleSoft outage two paragraphs further down."""
    out = []
    for block in blocks:
        head = None
        for kind, text in block:
            if kind == "h":
                head = text
                continue
            words = f"{head or ''}\n{text}"
            days = dates(words, today)
            if not days or not WORD.search(words):
                continue
            title, head = head or own_title(text), None
            if days[-1] >= today:
                ends = len(days) == 1 and UNTIL.search(words[:DATE.search(words).start()])
                again = {(MONTHS.index(m["month"][:3].title()) + 1, int(m[2])) for m in REOPENS.finditer(words)}
                again = len(again) == 1 and next((d for d in days if (d.month, d.day) in again), None)
                out.append({"title": title, "text": text, **({} if ends else {"from": str(days[0])}), "to": str(days[-1]), **({"reopens": str(again)} if again else {}), **({"place": place} if place else {})})
    return out


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
        return r.read().decode()


def read_page(url, css, today, place):
    blocks = paragraphs(get(url), css)
    # the bookstore's bar is only there when it announces something
    assert blocks or css != BLOCK, "no content blocks: the page's layout changed"
    return notices(blocks, today, place)


def hours(rows, heading, day):
    ids = {b["id"] for b in json.loads((info.DATA / "campus.json").read_text())["buildings"]}
    return {"updated": info.updated(heading), "fetched": day, "buildings": info.hours_by_building(rows, ids)[0]}


def read_hours(before, today):
    rows, heading = fetch_hours.read()
    fetch_hours.note_changes(rows, [r for b in before["buildings"].values() for r in b], str(today))
    return hours(rows, heading, str(today))


def main(folder, today):
    path = Path(folder) / "notices.json"
    if path.exists():
        old = json.loads(path.read_text())
    else:
        repo = json.loads(fetch_hours.OUT.read_text())
        old = {"hours": hours(repo["rows"], repo["note"], repo["fetched"]), "sources": []}
    failed = []

    def attempt(name, read, before):
        try:
            return read()
        except Exception as e:  # whatever is wrong with one source, the others are still worth having
            print(f"FAILED {name}: {e!r}")
            failed.append(name)
            return before

    out = {"formatVersion": 1, "hours": attempt("hours", lambda: read_hours(old["hours"], today), old["hours"]), "sources": []}
    last = {s["id"]: s for s in old["sources"]}
    for id, name, url, css, place in PAGES:
        source = attempt(id, lambda: {"id": id, "name": name, "page": url, "read": str(today), "notices": read_page(url, css, today, place)}, last.get(id))
        if source:
            out["sources"].append(source)
            for n in source["notices"]:
                print(f"{id}: {n['title']} ({n.get('from', '')} to {n['to']})")
    clubs = old.get("clubs") or json.loads(fetch_clubs.OUT.read_text())
    out["clubs"] = attempt("clubs", lambda: fetch_clubs.read_clubs(clubs, today), clubs)
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(out['hours']['buildings'])} buildings with hours, {out['hours']['updated']}; {len(failed)} sources failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], datetime.datetime.now(ZoneInfo("America/Edmonton")).date()))
