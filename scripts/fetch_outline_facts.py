#!/usr/bin/env python3
"""What Science's course outlines say: the PDFs that data/outlines.json links -> data/outline_facts.json, and local/outline_text.json.

Usage: python3 scripts/fetch_outline_facts.py [--again]   (after scripts/fetch_outlines.py; then scripts/build_sources.py)

Only an outline with no facts yet is asked for, one every PAUSE seconds, and kept in local/outlines (git-ignored). One can be revised at the
same address, so an outline of a term that is not over is asked for again once its facts are AGAIN days old: science.ucalgary.ca answers
"not modified", and the new site, which says nothing of the kind, sends the file. An answer that fails, is cut off or has no parts where we held
some changes nothing. --again: reads every file in local/outlines anew, after a change to the scripts that read them, and asks for none.

outline_facts.json, by the outline's address, which is that of its rows in data/outlines.json. What a part does not say has no key:
- parts: null unless their weights add up to 100%. due: as printed; date: only where that is one full day and no more, not one in a sentence.
  kind: final (an exam), exam, quiz, lab, assignment, project, presentation, paper, participation, other: a guess from the name
  time: left out where the form prints "12:00 am" for a test
- dateOff: true on a part or activity whose printed day cannot be right (scripts/outline_terms.py): never show it as a day. termOff: true on an
  outline that prints another term than the page that links it
- bonus: parts on top of the 100%. cutoffs: the least percent for each letter. textbooks: [] none needed; null not said, or only in a sentence
- people: without emails, which are in local/outline_text.json alone ("[email]" in printed words); hours only until Summer 2026, phone and office only until Fall 2024, as the later outlines leave them out. approved, read: the day it was approved, and read by us
- unread: outlines whose parts could not be read, why, and what was seen
local/outline_text.json: the rest of the words by heading, and the classes. A number in place of a paragraph is its place in `shared`: MANY print it.
  Not ours to publish, so git-ignored, and nothing needs it: where it is missing (GitHub's daily run) it holds what that run read
"""
import datetime
import json
import re
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from multiprocessing import Pool
from pathlib import Path
from urllib.parse import quote

from outline_facts import facts
from outline_page import read
from outline_terms import SPAN, mark

ROOT = Path(__file__).resolve().parent.parent
SOURCE, OUT, TEXT, CACHE = ROOT / "data/outlines.json", ROOT / "data/outline_facts.json", ROOT / "local/outline_text.json", ROOT / "local/outlines"
PAUSE, AGAIN, MANY, SAVE = 1.5, 7, 20, 50
ENDS = {term: last for term, (_, last) in SPAN.items()}
NEW = "bridgeworks"


def file_of(url):
    """The name an outline is kept under: the new site's are only a number, in a folder for the term and the department."""
    return "-".join(url.split("/")[-3:]) if NEW in url else url.rsplit("/", 1)[1]


def wanted(terms, held, today):
    """(never read, to be read again), of {url: its last term} and {url: the day its facts are from}."""
    old = (datetime.date.fromisoformat(today) - datetime.timedelta(days=AGAIN)).isoformat()
    over = lambda term: f"{term[-4:]}-{ENDS[term[:-5]]}" < today
    return [u for u in terms if u not in held], [u for u, t in terms.items() if u in held and held[u] <= old and not over(t)]


def whole(pdf):
    """The bytes of a PDF; fails on a page of words, or a file that was cut off."""
    if pdf[:5] != b"%PDF-" or b"%%EOF" not in pdf[-2048:]:
        raise ValueError(f"not a whole PDF: {pdf[:40]!r}")
    return pdf


def get(url, since=None):
    """A PDF's bytes; None when it is as it was on the day `since`."""
    time.sleep(PAUSE)
    headers = {"User-Agent": "Mozilla/5.0 (compatible; python-urllib)"}
    if since:
        headers["If-Modified-Since"] = datetime.date.fromisoformat(since).strftime("%a, %d %b %Y 00:00:00 GMT")
    try:
        return whole(urllib.request.urlopen(urllib.request.Request(quote(url, safe=":/%"), headers=headers), timeout=60).read())
    except urllib.error.HTTPError as e:
        if e.code == 304:
            return None
        raise


def share(texts, shared):
    """Puts a paragraph that MANY outlines print into `shared`, and its number where it stood. Numbers given before stay."""
    at = {p: n for n, p in enumerate(shared)}
    said = Counter(p for t in texts.values() for p in {p for ps in t["sections"].values() for p in ps if isinstance(p, str)})
    for p in sorted(p for p, n in said.items() if n >= MANY and p not in at):
        at[p] = len(shared)
        shared.append(p)
    for t in texts.values():
        t["sections"] = {h: [at.get(p, p) for p in ps] for h, ps in t["sections"].items()}


# one that was cut off or has a comma for its last dot too
EMAIL = re.compile(r"[\w.+-]+@[a-z][\w-]*(?:\.\w[\w-]*|,ca\b)*", re.I)


def unmailed(x):
    """Facts without anyone's email, as they are published."""
    if isinstance(x, dict):
        return {k: unmailed(v) for k, v in x.items() if k != "email"}
    if isinstance(x, list):
        return [unmailed(v) for v in x]
    return EMAIL.sub("[email]", x) if isinstance(x, str) else x


class Store:
    """Both files, as they are on disk: what a run that stopped halfway wrote is where the next one starts."""

    def __init__(self):
        load = lambda path, key: json.loads(path.read_text()) if path.exists() else {key: {}}
        doc, text = load(OUT, "outlines"), load(TEXT, "outlines")
        self.facts, self.unread = doc["outlines"], {u["url"]: u for u in doc.get("unread", [])}
        self.texts, self.shared = text["outlines"], text.get("shared", [])

    def days(self):
        return {u: f["read"] for u, f in (self.unread | self.facts).items()}

    def put(self, url, found, unread, day):
        """Takes in what an outline says; False when it would lose what we hold."""
        held = self.facts.get(url)
        if held and any(held[k] and not (found or {}).get(k) for k in ("parts", "cutoffs")):
            return False
        self.unread.pop(url, None)
        if unread:
            self.unread[url] = {"url": url, "read": day, "why": unread[0], "saw": unmailed(unread[1])}
        if found:
            text = {k: found.pop(k) for k in ("classes", "sections")} | {"people": found["people"]}
            self.facts[url], self.texts[url] = unmailed(found) | {"read": day}, text
        return True

    def same(self, url, day):
        """The outline is as it was."""
        for where in (self.facts, self.unread):
            if url in where:
                where[url]["read"] = day

    def save(self, today):
        mark(self.facts, json.loads(SOURCE.read_text())["outlines"])
        share(self.texts, self.shared)
        credit = {"what": "What the course outlines say", "source": "University of Calgary Faculty of Science, Course outlines (PDF)",
                  "url": "https://science.ucalgary.ca/courses-and-outlines#outlines"}
        write(OUT, {"formatVersion": 1, "fetched": today, "credits": [credit], "unread": [self.unread[u] for u in sorted(self.unread)]}, self.facts)
        write(TEXT, {"formatVersion": 1, "fetched": today, "shared": self.shared}, self.texts)


def write(path, doc, outlines):
    """An outline a line, so that a change to one shows as one."""
    line = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    head = [f'"{k}":{line(v)}' if not isinstance(v, list) or not v else f'"{k}":[\n' + ",\n".join(map(line, v)) + "\n]" for k, v in doc.items()]
    rows = ",\n".join(f"{line(u)}:{line(outlines[u])}" for u in sorted(outlines))
    new = path.with_suffix(".part")
    new.write_text("{" + ",\n".join(head) + ',\n"outlines":{\n' + rows + "\n}}\n")
    new.replace(path)


def parse(url):
    return url, facts(read((CACHE / file_of(url)).read_bytes()))


def main(again):
    today, store = datetime.date.today().isoformat(), Store()
    order = lambda r: (r["term"][-4:], ENDS[r["term"][:-5]])
    terms = {r["url"]: r["term"] for r in sorted(json.loads(SOURCE.read_text())["outlines"], key=order)}
    new, old = wanted(terms, store.days(), today)
    kept = [u for u in (terms if again else new) if (CACHE / file_of(u)).exists()]
    if again:
        new, old = [], []
        for u in kept:  # nothing we hold of them counts
            store.facts.pop(u, None)
    CACHE.mkdir(parents=True, exist_ok=True)
    with Pool(4) as pool:
        for n, (url, found) in enumerate(pool.imap_unordered(parse, kept, 4)):
            store.put(url, *found, datetime.date.fromtimestamp((CACHE / file_of(url)).stat().st_mtime).isoformat())
            if n % 500 == 499:
                store.save(today)
    asked, failed, revised, lost = [u for u in new if u not in kept] + old, [], 0, []
    for n, url in enumerate(asked):
        try:
            pdf = get(url, store.days().get(url) if url in old else None)
            found = pdf and facts(read(pdf))
        except (OSError, ValueError, RuntimeError) as e:  # RuntimeError: MuPDF's
            failed.append(f"{url}: {e}")
            assert len(failed) < 10 or n > 2 * len(failed), f"most outlines fail: {failed[-1]}"
            continue
        was = store.facts.get(url, {}).get("approved")
        if not pdf:
            store.same(url, today)
        elif store.put(url, *found, today):
            (CACHE / file_of(url)).write_bytes(pdf)
            revised += url in old and was != store.facts.get(url, {}).get("approved")
        else:
            lost.append(url)
        if n % SAVE == SAVE - 1:
            store.save(today)
    store.save(today)
    print(f"{len(store.facts)} outlines with facts, {sum(bool(f['parts']) for f in store.facts.values())} with parts; from local/outlines {len(kept)}, "
          f"asked for {len(asked)}: {len(old)} again, {revised} of them revised")
    print(f"not read: {dict(Counter(u['why'] for u in store.unread.values()))}")
    for what, urls in (("failed", failed), ("NOTE: revised, but its grades can no longer be read, so the old ones stay", lost)):
        for u in urls:
            print(f"{what}: {u}")


if __name__ == "__main__":
    main("--again" in sys.argv[1:])
