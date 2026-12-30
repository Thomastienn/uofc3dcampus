#!/usr/bin/env python3
"""The university's public staff directory -> data/staff.json, for search and the staff card.

Usage: python3 scripts/fetch_staff.py <cache folder outside the repo> [--parse-only]

Use the cache folder of fetch_instructor_offices.py: pages it has are not asked for again, and a refusal it met holds here too.
Read from UCalgary Profiles, one page a person, from its sitemap: about 5,500, so three hours the first time. Its list of people
cannot be paged through, as robots.txt bars the address that does it. The Haskayne directory, one page, adds business staff.

Kept, where printed: name, titles, units, office, university email and office phone. Never kept: photo, biography, mobile numbers,
other addresses. Anyone with a student's or other trainee's title is left out: postdocs and medical residents too.
officeSource: the directory the office came from, where it is not the person's own source.
namesake: another page has the same first and last name, one left out too, so the name alone does not say who it is.
Nothing else the app knows of a person is joined to this: no teaching times, pay or awards. A course card may open a person's card
(build_instructor_staff.py), never the other way.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

import instructor_match as im
import plan_rooms
from fetch_instructor_offices import DATA, HASKAYNE, SITE, get, read_on

OUT = DATA / "staff.json"
# Trainees besides students, spelling slips of the source included; not the people who run their programs.
TRAINEE = re.compile(r"\bpost[- ]?d(oc|co)|\bresident physician|\b(chief|medical|surgical|physics) resident\b|^resident\b(?! (services|life))"
                     r"|\bclinical (and )?(research )?fellow\b|\b(phd|doctoral|undergraduate) researcher\b|\(ABD\)|^master of\b", re.I)
RUNS_IT = re.compile(r"\b(dean|director|manager|coordinator|advisor|specialist|officer|administrator|lead|assistant)\b", re.I)
NEVER = re.compile(r"\bco-op intern\b|^alumni,", re.I)  # whatever else the title says


def trainee(title):
    return bool(im.STUDENT.search(title) or NEVER.search(title) or (TRAINEE.search(title) and not RUNS_IT.search(title)))


def name_of(heading, slug):
    """The name without the titles some headings put before it: "Professor Emerita of English Ann Lee" on ann-lee is "Ann Lee"."""
    if " of " in heading:
        return " ".join(heading.split()[-len(re.sub(r"-\d+$", "", slug).split("-")):])
    return re.sub(r"^((Dr|Prof|Professor|Mr|Mrs|Ms)\b[./ ]+)+| \(On Leave\)$", "", heading)


def contact(page):
    """(email, phone) of a person's page: only a university address, and only a university line that is not called a mobile."""
    def under(label):
        found = re.search(rf'(?s)<p class="title uppercase">{label}</p>(.*?)</div>', page)
        return im.plain(found[1]) if found else ""
    email = re.search(r"[\w.+'-]+@(?:[\w-]+\.)?ucalgary\.ca\b", under("Email"))
    text = under("Phone number")
    phone = None if re.search(r"cell|mobile|home", text, re.I) else re.search(r"403\D{0,3}(210|220)\D{0,2}(\d{4})(?!\d)", text)
    return email and email[0], phone and f"403-{phone[1]}-{phone[2]}"


def person(name, jobs, url, source):
    """None for a student or other trainee, or for someone the directory gives no job."""
    jobs = [{"title": t, **({"unit": u} if u else {})} for t, u in dict.fromkeys(jobs) if t]
    if not name or not jobs or any(trainee(j["title"]) for j in jobs) or {j["title"] for j in jobs} == {"Fellow"}:  # "Fellow" alone: may be a trainee
        return None
    return {"name": name, "jobs": jobs, "url": url, "source": source}


def with_offices(p, at):
    return {**p, **({"offices": [{"building": b, **({"room": r} if r else {})} for b, r in at]} if at else {})}


def from_page(page, url, plans):
    heading = re.search(r"(?s)<h1[^>]*>(.*?)</h1>", page)
    jobs, where = im.profile(page)
    p = person(name_of(im.plain(heading[1]), url.split("/")[-1]) if heading else "", jobs, url, "profiles")
    if not p:
        return None
    email, phone = contact(page)
    return with_offices({**p, **{k: v for k, v in (("email", email), ("phone", phone)) if v}}, im.placed(im.offices(where), plans))


def business(people, directory, plans):
    """The Haskayne directory's rooms for people already here by name, and its people who are not. A name two people share is left alone."""
    by_name = {}
    for p in people:
        w = im.words(p["name"])
        by_name.setdefault((w[0], w[-1]) if w else (), []).append(p)
    out, more = {p["url"]: p for p in people}, []
    for key, rows in directory.items():
        if any(trainee(title) for _, title, _, _ in rows) or len(by_name.get(key, [])) > 1:
            continue
        at = im.placed([where for *_, where in rows if where], plans)
        known = by_name.get(key, [None])[0]
        if known:
            if at and "offices" not in known and im.same_person(im.words(known["name"]), im.words(rows[0][0])):
                out[known["url"]] = {**with_offices(known, at), "officeSource": "haskayne"}
        elif new := person(rows[0][0], [(t, f"Haskayne School of Business, {area}".rstrip(", ")) for _, t, area, _ in rows], HASKAYNE, "haskayne"):
            more.append(with_offices(new, at))
    return [*out.values(), *more]


def namesakes(slugs):
    """The slugs whose first and last name another slug has too."""
    key = {s: (w[0], w[-1]) for s in slugs if len(w := im.words(re.sub(r"-\d+$", "", s))) > 1}
    count = Counter(key.values())
    return {s for s, k in key.items() if count[k] > 1}


def main(cache, fetch=True):
    cache.mkdir(parents=True, exist_ok=True)
    slugs = im.slugs(get(f"{SITE}/sitemap.xml", cache / "sitemap.xml"))
    if fetch:
        for i, slug in enumerate(slugs):
            get(f"{SITE}/{slug}", cache / f"{slug}.html")
            if i % 200 == 0:
                print(i, flush=True)
    plans, people, shared = plan_rooms.plans(), [], namesakes(slugs)
    pages = [cache / f"{slug}.html" for slug in slugs if (cache / f"{slug}.html").exists()]
    for path in pages:
        if p := from_page(path.read_text(errors="replace"), f"{SITE}/{path.stem}", plans):
            people.append({**p, **({"namesake": True} if path.stem in shared else {})})
    out = len(pages) - len(people)
    people = business(people, im.haskayne(get(HASKAYNE, cache / "haskayne.html")), plans)
    source = lambda name, url, when: {"name": name, "url": url, "licence": None, "read": when, "made": None}  # noqa: E731
    doc = {"formatVersion": 1,
           "sources": {"profiles": source("UCalgary Profiles, people directory", f"{SITE}/people-directory", min(map(read_on, pages))),
                       "haskayne": source("Haskayne School of Business, directory", HASKAYNE, read_on(cache / "haskayne.html"))},
           "people": sorted(people, key=lambda p: (im.words(p["name"])[-1:], p["name"], p["url"]))}
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=0) + "\n")
    print(f"{len(pages)} of {len(slugs)} pages, {out} left out as trainees or with no job; {len(people)} people, "
          f"{sum('offices' in p for p in people)} with an office, {sum(any('room' in o for o in p.get('offices', [])) for p in people)} with a room")


if __name__ == "__main__":
    main(Path(sys.argv[1]), "--parse-only" not in sys.argv)
