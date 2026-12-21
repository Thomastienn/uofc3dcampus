#!/usr/bin/env python3
"""Offices that instructors' public work pages print -> data/instructor_offices.json, for the course card.

Usage: python3 scripts/fetch_instructor_offices.py <cache folder outside the repo> [--parse-only]

Only people the public class search already names as teaching a main campus section (data/sections). Read from UCalgary
Profiles, one page a person, and the Haskayne directory, one page. The cache folder keeps the raw pages, so a stopped run
carries on where it was; delete it to read everything again. The first refusal (401, 403, 429) writes a file "refused" there,
and no later run asks again while it is there.

A match needs the name and the work both to fit: one page only for the name, a unit that teaches the person's subjects
(instructor_units.py), and no student title. Anyone else is left out, not guessed. What is kept is the title,
the unit and the office; the page's other fields are never written.
"""
import json
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from datetime import date
from pathlib import Path

import instructor_match as im
import plan_rooms

DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "instructor_offices.json"
SITE = "https://profiles.ucalgary.ca"
HASKAYNE = "https://haskayne.ucalgary.ca/contacts/directory"
AGENT = {"User-Agent": "Mozilla/5.0 (compatible; campus-map-research)"}
PAUSE_S = 1.6


def get(url, path):
    """The page's text from the cache, or from the server after a pause; None when the page is gone."""
    if path.exists():
        return path.read_text(errors="replace")
    refused = path.parent / "refused"
    if refused.exists():
        raise SystemExit(f"an earlier run was refused, so nothing more is asked: {refused.read_text()}")
    time.sleep(PAUSE_S)
    try:
        body = urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=40).read()
    except urllib.error.HTTPError as e:
        if e.code in (404, 410):
            body = b""
        else:
            refused.write_text(f"{e.code} {url}\n")
            raise SystemExit(f"refused: {e.code} {url}")
    path.write_bytes(body)
    return body.decode(errors="replace")


def read_on(path):
    return date.fromtimestamp(path.stat().st_mtime).isoformat()


def main(cache, fetch=True):
    cache.mkdir(parents=True, exist_ok=True)
    people = im.instructors([json.loads(p.read_text()) for p in sorted((DATA / "sections").glob("*.json"))])
    slugs = im.slugs(get(f"{SITE}/sitemap.xml", cache / "sitemap.xml"))
    page = im.pages(people, slugs)
    print(f"{len(people)} main campus instructors, {len(page)} with one page of their name, {len(set(page.values()))} pages", flush=True)
    if fetch:
        for i, slug in enumerate(sorted(set(page.values()))):
            get(f"{SITE}/{slug}", cache / f"{slug}.html")
            if i % 100 == 0:
                print(i, flush=True)
    directory = im.haskayne(get(HASKAYNE, cache / "haskayne.html"))
    plans, out, why = plan_rooms.plans(), {}, Counter()
    twice = im.shared_names(people, slugs)
    for name, subjects in sorted(people.items()):
        found, no = [], "no page of the name" if name not in twice else "two pages of the name"
        if name in page and (cache / f"{page[name]}.html").exists():
            path = cache / f"{page[name]}.html"
            found, no = im.from_profile(subjects, path.read_text(errors="replace"), plans, f"{SITE}/{page[name]}", read_on(path))
        if name not in twice and no != "student" and im.fits("Haskayne", subjects):
            rows, student = im.from_haskayne(name, directory, plans, HASKAYNE, read_on(cache / "haskayne.html"))
            found, no = ([], "student") if student else (im.both(found, rows), no)
        if found:
            out[name] = found
        why["kept" if found else no] += 1
    OUT.write_text(json.dumps({
        "formatVersion": 1,
        "credits": [{"what": "Title, unit and office", "source": "UCalgary Profiles", "url": f"{SITE}/people-directory"},
                    {"what": "Title, area and office", "source": "Haskayne School of Business, directory", "url": HASKAYNE}],
        "note": "Work offices that public university pages print for people the public class search names. Matched on the name and on the unit teaching the subject. A list, because a page can print two offices and the two directories can disagree. room is the label on our plan, or the room it is part of; without one, only the building is known.",
        "instructors": out}, indent=1, ensure_ascii=False) + "\n")
    entries = [e for es in out.values() for e in es]
    print(dict(why), f"{len(entries)} offices, {sum('room' in e for e in entries)} with a room", flush=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]), "--parse-only" not in sys.argv)
