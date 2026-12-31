"""The pages someone once copied facts out of, read again -> data/page_facts.json (its shape: page_facts.py).

Usage: python3 scripts/fetch_page_facts.py [--cache <folder outside the repo>]   (needs pdftotext)

Each claim of page_claims.py has one of four ends:
- still there: its text is on its page. The page's day moves to today once that holds for all its claims;
- a new value: the text is gone, but the words before and after it are each there once, in order, and hold one value of its kind (hours, a price, a day, a room:
  one on our plans). That is taken as "now". A name or a sentence is never replaced: nothing tells a new name from another thing;
- gone: anything else. The old value and its day stay, with the day the page was first seen without it;
- no answer: nothing changes, so its day ages. A page drawn by a script we cannot read counts as this.
The hand-made files are never written. At most one request every 1.5 s to a host; one that refuses is not asked again in the run.
--cache keeps each page there and reads the ones it has, for development.
"""

import hashlib
import html
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

import plan_rooms
from page_claims import own_words, printed_claims
from page_facts import OUT, SHAPES, load

AGENT = {"User-Agent": "Mozilla/5.0 (compatible; campus-map-research)"}
PAUSE = 1.5
LEAST = 200  # letters of a page that says anything: an empty shell a script fills has fewer
ANCHOR = (20, 120)  # letters of the words kept beside a claim: the fewest, and the most when fewer are on the page twice
LONGEST = 200  # letters of a new value


def flat(text):
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def pdf_text(body):
    return subprocess.run(["pdftotext", "-", "-"], input=body, capture_output=True, check=True).stdout.decode()


def page_text(body):
    """What a page or PDF prints, on one line; None where a script draws it from data that is not in the page."""
    if body[:4] == b"%PDF":
        return flat(pdf_text(body))
    page = body.decode(errors="replace")
    text = flat(re.sub(r"<[^>]+>", " ", re.sub(r"(?s)<(script|style|select).*?</\1>", "", page)))
    if len(text) < LEAST:
        text = flat(re.sub(r"<[^>]+>", " ", re.sub(r"(?s)<style.*?</style>", "", page)))  # the club pages hold theirs in the script
    return text if len(text) >= LEAST else None


def own_text(body, numbers):
    """What the page says in its middle: no menus, no links (the headlines of news are), and, where we wrote down no number of it, no line with one (dates)."""
    if body[:4] == b"%PDF":
        return flat(pdf_text(body))
    page = body.decode(errors="replace")
    if m := re.search(r'(?s)<main\b.*</main>|<div[^>]* role="main".*', page):
        page = m[0]
    page = re.sub(r"(?s)<(script|style|select|nav|header|footer|form|a)\b.*?</\1>", " ", page)
    lines = [flat(re.sub(r"<[^>]+>", " ", part)) for part in re.split(r"</?(?:p|li|h\d|div|td|th|tr|br|section|article|ul|ol|dd|dt)\b[^>]*>", page)]
    text = " ".join(line for line in lines if line and (numbers or not re.search(r"\d", line)))
    return text if len(text) >= LEAST else None


def loose(text):
    """A pattern for the text whatever its case, spaces and marks: "8:30 a.m." is "8:30am"."""
    return r"[^a-z0-9]*".join(re.escape(c) for c in re.sub(r"[^a-z0-9]", "", text.lower()))


def find(c, text):
    """(start, end) of the claim in a page's text, or None. A room is best read where its building is named just before."""
    exact = re.escape(c.text) if c.shape in ("room", "money", "year") else loose(c.text) + r"(?:(?<=\.m)\.)?"
    before = r"[^a-z0-9]*\$[\d.,]+[^a-z0-9]*".join(map(loose, c.label.split("$"))) + "[^a-z0-9$]*" if c.label else ""
    after = r"(?![a-z0-9]|[-.]\d{4})" if c.shape == "room" else r"(?!\d|[.,]\d)" if c.shape == "money" else r"(?![a-z0-9])"
    hits = [m.span(1) for m in re.finditer(rf"{before}(?<!\d)(?<!\d[-.])({exact}){after}", text, re.I)]
    if c.label and len(hits) > 1:
        return None  # the label is there to tell it from the others
    if c.building:
        names = "|".join([c.building, *(n for n, code in plan_rooms.NAMES.items() if code == c.building)])
        hits.sort(key=lambda h: not re.search(rf"(?:{names})\W*(?:room\W*)?$", text[:h[0]][-60:], re.I))
    return hits[0] if hits else None


def anchor(words):
    """A pattern for the words, any number standing for any other: the prices around one often change with it."""
    return r"\d+(?:[.,:]\d+)*".join(re.escape(p) for p in re.split(r"\d+(?:[.,:]\d+)*", words))


def beside(text, start, end):
    """The shortest words before and after a claim that the page has once, or None for a side with none."""
    def once(cut):
        for n in range(ANCHOR[0], ANCHOR[1] + 1, 10):
            if (words := cut(n)).strip() and len(re.findall(anchor(words), text)) == 1:
                return words
    return {"before": once(lambda n: text[max(0, start - n):start]), "after": once(lambda n: text[end:end + n])}


def between(claim, text):
    """What now stands between the words that stood before and after a claim, or None when either is not there exactly once."""
    if not claim.get("before") or not claim.get("after"):
        return None
    before, after = (list(re.finditer(anchor(claim[k]), text)) for k in ("before", "after"))
    if len(before) != 1 or len(after) != 1 or before[0].end() > after[0].start():
        return None
    return text[before[0].end():after[0].start()].strip()


def value(c, said, plans):
    """`said` when it is one value the claim may take, else None."""
    if not said or c.shape == "text" or len(said) > LONGEST or not SHAPES[c.shape].fullmatch(said):
        return None
    return said if c.shape != "room" or plan_rooms.on_plan(said, plans.get(c.building, ())) else None


def check(c, was, text, plans, today):
    """One claim on its page's text. was: its last record, {} for a new one. -> its record, "gone" in it when the page does not say it."""
    held = was.get("now") or c.text
    spot = next(((s, t) for t in dict.fromkeys((held, c.text)) if (s := find(replace(c, text=t), text))), None)
    new = value(c, between(was, text), plans)
    same = spot and (new == spot[1] or c.shape == "hours" and re.fullmatch(rf"\W*{loose(spot[1])}\W*", new or "", re.I))
    if spot and (new is None or same):
        (start, end), said = spot
        kept = {"now": said, "since": was["since"]} if said != c.text else {}
        return {"shape": c.shape, **beside(text, start, end), **kept}
    if not spot and new:
        kept = {"now": new, "since": today} if new != c.text else {}  # only the words around it changed
        return {**{k: v for k, v in was.items() if k not in ("gone", "now", "since")}, "shape": c.shape, **kept}
    # also where the value is still elsewhere on the page, but another one stands where it was read: no telling which holds
    return {"shape": c.shape, "before": None, "after": None, **was, "gone": was.get("gone", today)}


def check_page(claims, was, start, text, plans, today):
    """One page. was: its last record or None; start: the day it was read by hand; text: None when it did not answer."""
    old = was or {"read": start, "claims": {}}
    if text is None:
        return {"read": max(start, old["read"]), "claims": {k: old["claims"][k] for k in claims if k in old["claims"]}}
    checked = {k: check(c, old["claims"].get(k, {}), text, plans, today) for k, c in claims.items()}
    return {"read": max(start, old["read"]) if any("gone" in c for c in checked.values()) else today, "claims": checked}


def check_own(was, start, text, today):
    """One page told in our own words. The text of the first run after a reading by hand is what the later ones are held against."""
    old = was if was and was["of"] == start else {"read": start, "of": start}
    if text is None:
        return old
    mark = hashlib.sha1(re.sub(r"\W", "", text.lower()).encode()).hexdigest()[:16]
    if "hash" not in old:
        return {**old, "hash": mark}
    if old["hash"] == mark:
        return {"read": today, "of": start, "hash": mark}
    return {**old, "gone": old.get("gone", today)}


def host_of(url):
    return urlsplit(url).netloc.removeprefix("www.")


def fetch(urls, cache=None):
    """{url: its bytes, or the reason there are none}; hosts side by side, each asked one page at a time."""
    def ask(url):
        path = cache and cache / hashlib.sha1(url.encode()).hexdigest()[:16]
        if path and path.exists():
            return path.read_bytes()
        time.sleep(PAUSE)
        body = urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=40).read()
        if path:
            path.write_bytes(body)
        return body

    def host(pages):
        out, refused = {}, None
        for url in pages:
            try:
                out[url] = refused or ask(url)
            except (OSError, ValueError) as e:  # URLError and timeouts are OSErrors
                out[url] = str(e)
                if not isinstance(e, urllib.error.HTTPError) or e.code not in (404, 410):
                    refused = f"not asked: its host had answered {e}"
        return out

    by_host = defaultdict(list)
    for url in urls:
        by_host[host_of(url)].append(url)
    with ThreadPoolExecutor(8) as pool:
        return {url: body for out in pool.map(host, by_host.values()) for url, body in out.items()}


def main(cache=None):
    printed, own, was, today = printed_claims(), own_words(), load(), date.today().isoformat()
    if cache:
        cache.mkdir(parents=True, exist_ok=True)
    bodies = fetch(sorted({*printed, *own}), cache)
    if not any(isinstance(b, bytes) for b in bodies.values()):
        raise SystemExit("no page answered")
    plans = plan_rooms.plans()

    def judge(urls):
        """{url: its record and text} of the pages, and of those in our own words."""
        texts = {u: page_text(bodies[u]) if isinstance(bodies[u], bytes) else None for u in urls if u in printed}
        owns = {u: own_text(bodies[u], own[u][1]) if isinstance(bodies[u], bytes) else None for u in urls if u in own}
        return ({u: (check_page(printed[u][1], was["pages"].get(u), printed[u][0], t, plans, today), t) for u, t in texts.items()},
                {u: (check_own(was["whole"].get(u), own[u][0], t, today), t) for u, t in owns.items()})

    pages, whole = judge(bodies)
    # now and then a server sends a page that differs once: what seems gone is looked at again, where no page of its host was refused
    refused = {host_of(u) for u, b in bodies.items() if isinstance(b, str)}
    doubt = {u for u, (r, _) in pages.items() if any(c.get("gone") == today for c in r["claims"].values())} | {u for u, (r, _) in whole.items() if r.get("gone") == today}
    bodies.update({u: b for u, b in fetch(sorted(u for u in doubt if host_of(u) not in refused), cache).items() if isinstance(b, bytes)})
    for old, new in zip((pages, whole), judge(doubt)):
        old.update(new)

    ends = Counter()
    for url, (record, text) in sorted(pages.items()):
        for key in printed[url][1]:
            r = record["claims"].get(key, {})
            end = "no answer" if text is None else "gone" if "gone" in r else "new value" if r.get("since") == today else "still there"
            ends[end] += 1
            if end != "still there":
                print(f"{end}: {url}: {key}{' -> ' + r['now'] if end == 'new value' else ''}")
    for url, (record, text) in sorted(whole.items()):
        end = "no answer" if text is None else "changed" if "gone" in record else "unchanged" if "hash" in was["whole"].get(url, {}) else "first reading"
        ends[f"own words, {end}"] += 1
        if end in ("no answer", "changed"):
            print(f"{end}: {url}")
    for url, body in bodies.items():
        if isinstance(body, str):
            print(f"{url}: {body}")
    pages, whole = ({u: r for u, (r, _) in sorted(x.items())} for x in (pages, whole))
    OUT.write_text(json.dumps({"formatVersion": 1, "fetched": today, "pages": pages, "whole": whole}, indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {OUT.name}: {len(pages)} pages with {sum(ends[e] for e in ('still there', 'new value', 'gone', 'no answer'))} claims, {len(whole)} told in our own words; {dict(ends)}")


if __name__ == "__main__":
    main(Path(sys.argv[2]) if sys.argv[1:2] == ["--cache"] else None)
