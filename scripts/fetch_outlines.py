#!/usr/bin/env python3
"""Where the Faculty of Science posts each course's outline -> data/outlines.json. Links only: the outlines are never opened.

Usage: python3 scripts/fetch_outlines.py   (a few weeks into each term; then scripts/build_sources.py and node viewer/bake/courses.ts)

Every term page its department pages link is read, about two years back, one page every PAUSE seconds.
- outlines: a row per course a link names. term: the page's, so the second half of a two-term course has the first half's file.
  sections: as the file's name says, null where it does not
- unread: links whose course is not clear, or whose file is not an outline. The app does not show them
A link a page repeats is kept once.
"""
import datetime
import html
import json
import re
import time
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path
from urllib.parse import urljoin

URL = "https://science.ucalgary.ca/courses-and-outlines"
OUT = Path(__file__).resolve().parent.parent / "data" / "outlines.json"
PAUSE = 1.5
CODES = r"([A-Z]{4}(?:[-, ]+[A-Z]{4})*)[- ]?"
NUMBER = r"\d{3}[A-Z]?(?:\.\d+)?[A-Z]?"
TITLE = re.compile(rf"{CODES}({NUMBER}(?:/{NUMBER})*)(?![\w.])")  # "BCEM, BIOL 507.01 - Directed Research"
FILE = re.compile(rf"{CODES}(\d{{3}}).*?-[FWPS](?:20)?\d\d[-_](.+)-outline\.+pdf")  # "MATH211-F2026-ALL-LEC-outline.pdf", or the odd "F26", "S2024_", "..pdf"
KINDS = {"LEC": "lectures", "LAB": "labs", "SEM": "seminars", "TUT": "tutorials"}


def links(page, base=URL):
    """[(url, words)] of every PDF a page links."""
    found = re.findall(r'<a\b[^>]*?href="([^"]+\.pdf)"[^>]*>(.*?)</a>', page, re.S | re.I)
    return [(urljoin(base, html.unescape(u)), " ".join(html.unescape(re.sub(r"<[^>]+>", "", t)).split())) for u, t in found]


def sections(name):
    """"LEC3toLEC9andLEC13" as "LEC 3 to LEC 9 and LEC 13", "ALL-LEC" as "all lectures"; None for anything else."""
    every = re.fullmatch(r"ALL[-_]([A-Z]{3})S?", name)
    if every:
        return f"all {KINDS[every[1]]}" if every[1] in KINDS else None
    if not re.fullmatch(r"[A-Z]{3}\d+(?:(?:and|to|-)[A-Z]{3}\d+)*", name):
        return None
    return re.sub(r"([A-Z]{3})(\d+)", r"\1 \2", name.replace("-", "and").replace("and", " and ").replace("to", " to "))


def courses(url, words):
    """([(subject, number)], sections) of a link; None when its words name no course, or its file is of another one or no outline."""
    title, file = TITLE.match(words), FILE.fullmatch(url.rsplit("/", 1)[1])
    if not title or not file:
        return None
    subjects, numbers = re.findall(r"[A-Z]{4}", title[1]), title[2].split("/")
    if not set(subjects) & set(re.findall(r"[A-Z]{4}", file[1])) or file[2] not in {n[:3] for n in numbers}:
        return None
    return [(s, n) for s in subjects for n in numbers], sections(file[3])


def read(page, term, department):
    """(rows, unread) of one term's page, a link it repeats once."""
    rows, unread = [], []
    found = dict.fromkeys(links(page))
    named = {url for url, words in found if words}
    for url, words in found:
        if not words and url in named:
            continue
        at = {"term": term, "department": department, "url": url}
        got = courses(url, words)
        if got:
            rows += [{"subject": s, "number": n, "sections": got[1], **at} for s, n in got[0]]
        else:
            unread.append({"words": words, **at})
    return rows, unread


def get(url):
    """A page's markup; None for a term that is not posted yet (403 or 404)."""
    time.sleep(PAUSE)
    try:
        return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "campusfinder (personal student project)"}), timeout=60).read().decode()
    except urllib.error.HTTPError as e:
        if e.code in (403, 404):
            return None
        raise


def fetch():
    rows, unread = [], []
    departments = sorted(set(re.findall(r'href="(https://science\.ucalgary\.ca/([\w-]+)/courses-and-outlines)"', get(URL) or "")))
    assert departments, f"{URL} lists no departments"
    for url, department in departments:
        terms = sorted(set(re.findall(r"/courses-and-outlines/((?:fall|winter|spring|summer)-\d{4})\"", get(url) or "")))
        assert terms, f"{url} lists no terms"
        newest = max(terms, key=lambda t: (t[-4:], ["winter", "spring", "summer", "fall"].index(t[:-5])))
        said, before = [], len(rows)
        for slug in terms:
            page = get(f"{url}/{slug}")
            if page is None:
                said.append(f"{slug} not posted")
                continue
            # some spring and summer pages list courses and no outline, and a new term's page may be up before its files
            assert links(page) or slug[:2] in ("sp", "su") or slug == newest, f"{url}/{slug} links no outline"
            assert re.search(r"[A-Z]{4} \d{3}", page), f"{url}/{slug} lists no courses"
            more, apart = read(page, slug.replace("-", " ").capitalize(), department)
            rows += more
            unread += apart
            said.append(f"{slug} {len(links(page))}")
        assert len(rows) > before, f"{url}: no outline in any term"
        print(f"{department}, PDF links by page: {', '.join(said)}")
    return rows, unread


if __name__ == "__main__":
    rows, unread = fetch()
    OUT.write_text(json.dumps({
        "formatVersion": 1, "source": URL, "fetched": datetime.date.today().isoformat(),
        "credits": [{"what": "Links to course outlines", "source": "University of Calgary Faculty of Science, Courses and outlines", "url": URL}],
        "outlines": rows, "unread": unread}, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(rows)} rows by term: {dict(Counter(r['term'] for r in rows))}")
    print(f"{sum(not r['sections'] for r in rows)} rows with no sections; {len(unread)} links not read:")
    for u in unread:
        print(f"  {u['department']}, {u['term']}: {u['words'] or '(no words)'} | {u['url'].rsplit('/', 1)[1]}")
