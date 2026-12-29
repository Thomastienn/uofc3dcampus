#!/usr/bin/env python3
"""Course outlines outside Science's own pages (fetch_outlines.py) -> data/past_outlines.json. Links only: the outlines are never opened.

Usage: python3 scripts/fetch_past_outlines.py [--archive]   (then scripts/build_sources.py and node viewer/bake/courses.ts)

Two kinds of source:
- PAGES: the faculties that still list past terms on a page of theirs.
- HOSTS: the department sites the university closed in 2023. Their outline files answer 404 there, and the Internet Archive
  kept copies. Its index lists them, and the file's name says course, term and section ("ECON203-W2017-LEC1-outline.pdf").
  Those sites are gone, so this does not change: what OUT has of them is kept, and only --archive reads them again. Each host's list is
  then kept in local/past_outlines/. Delete one to ask for it again.
- outlines: a row per course and file. words: what the page calls it, null for an archived file. A section's newest copy only.
- unread: files whose name does not say the course and the term, and links of a page that answer 404. The app does not show them
"""
import datetime
import http.client
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path
from urllib.parse import unquote

from fetch_outlines import links, sections

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "past_outlines.json"
CACHE = ROOT / "local" / "past_outlines"
PAUSE = 4
WHAT = "Links to course outlines"
ARCHIVE = "https://web.archive.org/"
SOWK, SAPL = "University of Calgary Faculty of Social Work, Course outlines", "University of Calgary School of Architecture, Planning and Landscape, Course outline directory"
PAGES = {
    "https://socialwork.ucalgary.ca/bsw-course-outlines-calgary": SOWK,
    "https://socialwork.ucalgary.ca/msw-course-outlines": SOWK,
    "https://socialwork.ucalgary.ca/phd-course-outlines": SOWK,
    "https://socialwork.ucalgary.ca/graduate-certificates-course-outlines": SOWK,
    "https://sapl.ucalgary.ca/current-students/resources/course-outline-directory": SAPL,
}
HOSTS = ["antharky", "anth", "arky", "art", "arts", "bio", "chem", "comcul", "cpsc", "dance", "drama", "econ", "english", "ens", "fis", "geog",
         "geoscience", "grst", "hist", "llc", "math", "music", "nursing", "phas", "phil", "poli", "psyc", "psych", "psychology", "rels", "scpa", "slllc", "soci"]
SEASONS = {"F": "Fall", "W": "Winter", "P": "Spring", "S": "Summer"}  # P and S as the first pages of such files say
ARCHIVED = re.compile(r"([A-Z]{3,4})(\d{3}[A-Z]?(?:\.\d+)?[A-Z]?)-([FWPS])(?:20)?(\d\d)-(.+)-outline\.pdf", re.I)
CODE = re.compile(r"([A-Z]{4})[ _-]*(\d{3}(?:\.\d+)?)(AB|[AB])?(?![\d.])")
SECTIONS = re.compile(r"(?<![A-Z\d])([SBL]\d\d)(?!\d)")
# "_S03" is section 3, so a summer needs its whole year
TERMS = [re.compile(r"(Fall|Winter|Spring|Summer)[ _]?(20\d\d)"), re.compile(r"[_-]([FWPS])_?(20\d\d)(?!\d)"), re.compile(r"[_-]([FWP])(\d\d)(?!\d)"), re.compile(r"/(20\d\d)/(Fall|Winter|Spring|Summer)/")]


AGENT = {"User-Agent": "Mozilla/5.0 (compatible; course outline links)"}


def ask(url, method="GET"):
    """What a site answers, asked again after a dropped connection or an overload; HTTPError 404 for a file that is gone."""
    for wait in (20, 60, 120, None):  # the Archive's index is often overloaded for a minute
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT, method=method), timeout=180) as answer:
                # a HEAD that is sent on becomes a GET of the PDF itself
                return None if method == "HEAD" else answer.read().decode()
        except (OSError, http.client.HTTPException) as e:
            if wait is None or isinstance(e, urllib.error.HTTPError) and e.code < 500 and e.code != 429:
                raise
            time.sleep(wait)


def get(url):
    time.sleep(PAUSE)
    return ask(url)


def gone(url):
    """Whether a file a faculty's page still links answers 404."""
    time.sleep(0.5)
    try:
        ask(url, "HEAD")
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
        return True
    return False


def archived(host):
    """[(url, day and time of the copy)] of every outline PDF the Internet Archive kept of a site."""
    kept = CACHE / f"{host}.txt"
    if not kept.exists():
        query = [("url", f"{host}.ucalgary.ca/*"), ("filter", "original:.*[Oo]utline.*"), ("filter", "mimetype:application/pdf"),
                 ("filter", "statuscode:200"), ("collapse", "urlkey"), ("fl", "original,timestamp")]
        page = get(f"{ARCHIVE}cdx/search/cdx?{urllib.parse.urlencode(query)}")
        assert page.strip(), f"the Archive lists nothing for {host}"  # before it is cached for good
        CACHE.mkdir(parents=True, exist_ok=True)
        kept.write_text(page)
    return [tuple(line.rsplit(" ", 1)) for line in kept.read_text().splitlines()]


def read_archived(files):
    """(rows, unread) of one or more sites' files: the newest copy of each section's outline."""
    rows, unread = {}, []
    for url, at in sorted(files, key=lambda f: f[1]):
        link = f"{ARCHIVE}web/{at}/{url}"
        m = ARCHIVED.fullmatch(unquote(url).rsplit("/", 1)[1])
        if not m:
            unread.append({"words": None, "url": link})
            continue
        subject, number, season, year, part = m[1].upper(), m[2].upper(), m[3].upper(), m[4], m[5].upper()
        term = f"{SEASONS[season]} 20{year}"
        rows[subject, number, term, part] = {"subject": subject, "number": number, "sections": sections(part), "term": term, "words": None, "url": link}
    return list(rows.values()), unread


def term_of(url):
    """The term a page's link is of, from the file's name and else its folder; None when neither says."""
    path = unquote(url)
    folder, name = path.rsplit("/", 1)
    for where in (name, folder + "/"):
        for pattern in TERMS:
            found = pattern.search(where)
            if found:
                a, b = found.groups()
                season, year = (b, a) if a.isdigit() else (a, b)
                return f"{SEASONS.get(season, season)} {year if len(year) == 4 else '20' + year}"
    return None


def read_page(page, base):
    """(rows, unread) of a faculty's page, a link it repeats once, under its first words."""
    rows, unread, seen = [], [], set()
    for url, words in sorted(links(page, base), key=lambda f: not f[1]):
        if url in seen:
            continue
        seen.add(url)
        name = unquote(url).rsplit("/", 1)[1]
        code, term = CODE.search(name), term_of(url)
        if not code or not term:
            unread.append({"words": words, "url": url})
            continue
        said = " and ".join(dict.fromkeys(SECTIONS.findall(name[code.end():]))) or None
        rows.append({"subject": code[1], "number": code[2] + (code[3] or ""), "sections": said, "term": term, "words": words or None, "url": url})
    return rows, unread


def order(r):
    """By course and term, then LEC 2 before LEC 10."""
    return r["subject"], r["number"], r["term"][-4:], r["term"], re.sub(r"\d+", lambda n: n[0].zfill(3), r["sections"] or ""), r["url"]


def fetch(archive):
    """archive: whether to read the archived sites again."""
    rows, unread = [], []
    for url in PAGES:
        more, apart = read_page(get(url), url)
        assert more, f"{url}: no outline"
        dead = {r["url"] for r in more if gone(r["url"])}
        print(f"{url}: {len(more)}, {len(dead)} of them gone, {len(apart)} not read")
        rows += [r for r in more if r["url"] not in dead]
        unread += apart + [{"words": r["words"], "url": r["url"], "gone": True} for r in more if r["url"] in dead]
    if not archive:
        held = json.loads(OUT.read_text())
        old, apart = ([r for r in held[k] if r["url"].startswith(ARCHIVE)] for k in ("outlines", "unread"))
        assert old, f"{OUT} has no archived outline: run with --archive"
        return rows + old, unread + apart
    files = []
    for host in HOSTS:
        found = archived(host)
        print(f"{host}: {len(found)} archived files")
        files += found
    more, apart = read_archived(files)
    return rows + more, unread + apart


if __name__ == "__main__":
    rows, unread = fetch("--archive" in sys.argv[1:])
    rows = list({(r["subject"], r["number"], r["url"]): r for r in rows}.values())  # two pages of a faculty can link the same file
    rows.sort(key=order)
    credits = [{"what": WHAT, "source": name, "url": url} for url, name in PAGES.items()]
    credits.append({"what": WHAT, "source": "University of Calgary department sites closed in 2023, copies kept by the Internet Archive", "url": ARCHIVE})
    OUT.write_text(json.dumps({"formatVersion": 1, "fetched": datetime.date.today().isoformat(), "credits": credits, "outlines": rows, "unread": unread}, indent=0, ensure_ascii=False) + "\n")
    print(f"{len(rows)} rows of {len({(r['subject'], r['number']) for r in rows})} courses, by subject: {dict(Counter(r['subject'] for r in rows).most_common())}")
    print(f"{len(unread)} files not read")
