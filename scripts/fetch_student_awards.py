#!/usr/bin/env python3
"""Every undergraduate award the Registrar lists, and when to apply -> data/student_awards.json. Not data/awards.json: that is research grants.

Usage: python3 scripts/fetch_student_awards.py [--raw]   (each September and March, then scripts/build_sources.py; about 45 minutes. A
page already read today is not read again, so a run that stopped goes on. --raw: rebuild from the local copy, no fetch)
       python3 scripts/fetch_student_awards.py --offline   (only the Students' Union's own, by what its pages say now, data/page_facts.json)

The app holds the whole list, not a link to it: the university's own search is hard to use (owner's decision, 2026-12-28).
Each page's own part goes whole to local/student_awards/, kept out of git.
- awards: in the list's order. id: the end of its address. value, count: as printed ("up to $5500"). about: who it is for, line by line. donor,
  story: who gave it, and why. faculties, years, residency, majors, special, teams: left out where the page says any or nothing. apply: how, applyUrl:
  where, closes: the day it says to apply by, which can be long past
  The Students' Union's own (data/su_awards_manual.json) come last, with "pages": what each was read from and the day, changed: since when it says otherwise
- applications: the awards calendar's rows. who, group: the headings one stands under. Its days as printed: the page gives no year
"""
import datetime
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

import page_facts
from places_su import WHO, retold

ROOT = Path(__file__).resolve().parent.parent
LOCAL = ROOT / "local" / "student_awards"
OUT = ROOT / "data" / "student_awards.json"
SITE = "https://www.ucalgary.ca"
SEARCH, CALENDAR = SITE + "/registrar/finances/awards/search", SITE + "/registrar/finances/awards/calendar"
PAUSE = 1
CREDITS = [
    {"what": "Undergraduate awards", "source": "University of Calgary Registrar, Search for awards", "url": SEARCH},
    {"what": "When to apply for awards", "source": "University of Calgary Registrar, Awards calendar", "url": CALENDAR},
]
FIELDS = {"faculty": "faculties", "major": "majors", "year entering": "years", "citizenship/residency": "residency", "special criteria": "special",
          "athletic team": "teams", "type of award": "type", "internal/external/government": "from", "student type": None}
COLUMNS = {"Application Open": "open", "Application Close": "close", "Documentation Deadline": "papers", "Notification": "told", "Payment": "paid"}


def get(url):
    for wait in (5, 30, 120, None):
        time.sleep(PAUSE)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (campus map)"}), timeout=60) as r:
                return r.read().decode()
        except OSError as e:
            if wait is None or getattr(e, "code", 0) == 404:
                raise
            time.sleep(wait)


def text(s):
    s = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", s)).replace("\u200b", "").split())
    return re.sub(r"\B¿(\w+)¿", r"“\1”", s).replace(" ¿ ", " – ").replace("¿", "’")  # the site prints ¿ for each quote and dash it lost


def listed(page):
    """The (id, name, value) of each award on a page of the list. One without an address of its own is "node/<number>"."""
    return [(i, text(n), text(v)) for i, n, v in re.findall(
        r'href="/(?:registrar/awards/)?([^"]+)">\s*<span class="award-name[^>]*>(.*?)</span>\s*<span class="award-value[^>]*>(.*?)</span>', page, re.S)]


def several(s):
    """The values of a list; none where it says any."""
    said = [x.strip() for x in s.split(",") if x.strip()]
    return [] if {"any", "all", "n/a"} & {x.lower() for x in said} else said


def closes(how):
    """The last day it names to apply by: an award with several rounds is open until the last one closes. None for "Typically November 2026",
    nor where one round has no day ("/ Mid-January 2027")."""
    said = how.split("(Application Open")[0]
    if "Mid-" in said:
        return None
    return max((datetime.datetime.strptime(f"{m[:3]} {d} {y}", "%b %d %Y").date().isoformat()
                for m, d, y in re.findall(r"([A-Z][a-z]{2,8})\.? (\d{1,2})(?:st|nd|rd|th)?[,.]? +(\d{4})", said)), default=None)


def award(i, name, value, page):
    """One award from its own page. A label we do not know stops the run: the page has something new to say."""
    def block(cls):
        m = re.search(rf'<div class="{cls}">(?:\s*<h\d>.*?</h\d>)?(.*?)</div>', page, re.S)
        return m[1] if m else ""
    said = {text(k).rstrip(":").lower(): text(v) for k, v in re.findall(r"<p><strong>(.*?)</strong>(.*?)</p>", page[page.index('class="award-criteria"'):], re.S)}
    if new := said.keys() - FIELDS.keys():
        raise SystemExit(f"{i}: new labels {sorted(new)}")
    how = block("award-deadline")
    link = re.search(r'href="([^"]+)"', how)
    a = {"id": i, "name": name, "value": value, "count": text(block("award-number")),
         "about": [t for t in map(text, re.findall(r"<(?:li|p)[^>]*>(.*?)</(?:li|p)>", block("award-description"), re.S)) if t],
         "donor": text(block("donor")), "story": text(block("preamble")), "apply": text(how), "applyUrl": urllib.parse.urljoin(SITE, html.unescape(link[1])) if link else None, "closes": closes(text(how)),
         **{FIELDS[k]: v if k.startswith("internal") else several(v) for k, v in said.items() if FIELDS[k]}}
    return {k: v for k, v in a.items() if v or k in ("name", "value")}


def applications(page):
    """The calendar's tables, a row per application. A row with no days is a heading for those under it."""
    rows, who = [], None
    for tag, body in re.findall(r"<(h2|h3|h4|table)\b[^>]*>(.*?)</\1>", page, re.S):
        if tag != "table":
            who = text(body)
            continue
        head, *trs = [[text(c) for c in re.findall(r"<t[hd]\b[^>]*>(.*?)</t[hd]>", tr, re.S)] for tr in re.findall(r"<tr\b[^>]*>(.*?)</tr>", body, re.S)]
        group = None
        for name, *days in trs:
            if any(days):
                rows.append({"who": who, **({"group": group} if group else {}), "name": name.rstrip("*"), **{COLUMNS[h]: d for h, d in zip(head[1:], days) if d}})
            else:
                group = name.rstrip("*")
    return rows


def su_awards(facts):
    """The Students' Union's own awards, with the values its pages have now."""
    doc = json.loads((ROOT / "data" / "su_awards_manual.json").read_text())
    out = []
    for a in doc["awards"]:
        new = {c.text: v for url, printed in a["claims"].items() for c in map(page_facts.claim, printed) if (v := page_facts.now(facts, url, c))}
        a = {k: [retold(x, new) for x in v] if k == "about" else retold(v, new) if isinstance(v, str) else v for k, v in a.items()}
        urls = list(a.pop("claims"))
        if "closes" in a and not (day := closes(a["closes"])):
            raise SystemExit(f"{a['id']}: no day in {a['closes']}")
        out.append({**a, **({"closes": day} if "closes" in a else {}), "donor": WHO, "applyUrl": urls[0],
                    "pages": [{"url": u, **page_facts.seen(facts, u, doc["read"])} for u in urls]})
    return out


def write(out):
    """The Registrar's awards of `out` and the Students' Union's, joined."""
    listed = [a for a in out["awards"] if "pages" not in a]
    ours = su_awards(page_facts.load())
    if twice := {a["name"].lower() for a in listed} & {a["name"].lower() for a in ours}:
        print("now in the Registrar's list too, so left out of the Students' Union's:", *sorted(twice))
    out["awards"] = listed + [a for a in ours if a["name"].lower() not in twice]
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(len(out["awards"]), "awards,", len(out["applications"]), "applications")


def main():
    raw, today = "--raw" in sys.argv, datetime.date.today().isoformat()
    LOCAL.mkdir(parents=True, exist_ok=True)

    def kept(name, url):
        f = LOCAL / f"{name}.html"
        if raw or (f.exists() and datetime.date.fromtimestamp(f.stat().st_mtime).isoformat() == today):
            return f.read_text()
        page = get(url)
        page = page[page.index("<main"):page.index("</main>")]
        f.write_text(page)
        return page

    first = kept("_list0", SEARCH)
    total = int(re.search(r"Displaying 1 - \d+ of (\d+)", first)[1])
    found, n = listed(first), 1
    while len(found) < total:
        more = listed(kept(f"_list{n}", f"{SEARCH}?page={n}"))
        if not more:
            raise SystemExit(f"the list stopped at {len(found)} of {total}")
        found, n = found + more, n + 1
    found = {i: (name, value) for i, name, value in found}
    pages = {i: kept(i.replace("/", "_"), f"{SITE}/{'' if i.startswith('node/') else 'registrar/awards/'}{i}") for i in found}  # all of them before any is read
    awards = [award(i, *found[i], pages[i]) for i in found]
    read = today if not raw else datetime.date.fromtimestamp((LOCAL / "_list0.html").stat().st_mtime).isoformat()
    out = {"formatVersion": 1, "fetched": read, "credits": CREDITS, "applications": applications(kept("_calendar", CALENDAR)), "awards": awards}
    write(out)


if __name__ == "__main__":
    write(json.loads(OUT.read_text())) if "--offline" in sys.argv else main()
