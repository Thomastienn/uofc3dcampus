"""Polite cached downloads for the record scripts (fetch_city_permits.py, fetch_built_history.py, ...). Imported, not run.

Files go to local/osint/ (kept out of git), and one already there is not asked for again: delete it for a fresh copy.
robots.txt comes first on every host, then one request at a time, `PACE` seconds apart or as slowly as the host asks.
A refusal (401, 403, 429) ends the run: nothing goes around it.
"""

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from datetime import date
from pathlib import Path

CACHE = Path(__file__).resolve().parent.parent / "local" / "osint"
AGENT = "Mozilla/5.0 (compatible; python-urllib)"
PACE = 1.2
_robots, _last = {}, {}


def _open(url, host, wait, word=None):
    time.sleep(max(0, _last.get(host, 0) + wait - time.monotonic()))
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=120) as r:
            return r.read() if word is None else b"".join(line for i, line in enumerate(r) if not i or word in line)
    except urllib.error.HTTPError as e:
        if e.code in (401, 403, 429):
            raise SystemExit(f"{host} refused ({e.code}): stopped, leave this host alone") from e
        raise
    finally:
        _last[host] = time.monotonic()


def _rules(scheme, host):
    if host not in _robots:
        rules = urllib.robotparser.RobotFileParser()
        try:
            rules.parse(_open(f"{scheme}://{host}/robots.txt", host, PACE).decode("utf-8", "replace").splitlines())
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            rules.parse([])
        _robots[host] = rules
    return _robots[host]


def get(url, name, word=None):
    """The body of `url` as bytes, from local/osint/<name> when it is there. word: of a big table, only the first line and those with it."""
    path = CACHE / name
    if path.exists() and path.stat().st_size:
        return path.read_bytes()
    parts = urllib.parse.urlsplit(url)
    rules = _rules(parts.scheme, parts.netloc)
    if not rules.can_fetch(AGENT, url):
        raise SystemExit(f"robots.txt of {parts.netloc} bars {url}")
    body = _open(url, parts.netloc, max(PACE, float(rules.crawl_delay(AGENT) or 0)), word)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(body)
    return body


def years_out(known, url, name):
    """[(year, body)] of a file that comes out once a year: the `known` years, and those after them that are out by now."""
    out = [(y, get(url(y), name(y))) for y in known]
    for y in range(known[-1] + 1, date.today().year + 1):
        try:
            out.append((y, get(url(y), name(y))))
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            break
    return out


def city_sets(title, known):
    """known ({year: dataset}) with the City of Calgary's newer yearly datasets "<title> <year>" -> {year: (dataset, its column of shapes)}."""
    query = urllib.parse.urlencode({"domains": "data.calgary.ca", "only": "dataset", "limit": 100, "q": title})
    found = {}
    for r in json.loads(get(f"https://data.calgary.ca/api/catalog/v1?{query}", f"catalogue/{title}.json"))["results"]:
        r = r["resource"]
        if m := re.fullmatch(re.escape(title) + r" (\d{4})", r["name"]):
            shapes = [c for c, kind in zip(r["columns_field_name"], r["columns_datatype"]) if kind.startswith("Multi")]
            if int(m[1]) in known or int(m[1]) > max(known):
                found[int(m[1])] = (r["id"], shapes[0])
    if gone := {y: d for y, d in known.items() if found.get(y, [None])[0] != d}:
        raise SystemExit(f"{title}: the City's catalogue no longer lists {gone}")
    return dict(sorted(found.items()))
