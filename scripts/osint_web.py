"""Polite cached downloads for the record scripts (fetch_city_permits.py, fetch_built_history.py, ...). Imported, not run.

Files go to local/osint/ (kept out of git), and one already there is not asked for again: delete it for a fresh copy.
robots.txt comes first on every host, then one request at a time, `PACE` seconds apart or as slowly as the host asks.
A refusal (401, 403, 429) ends the run: nothing goes around it.
"""

import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from pathlib import Path

CACHE = Path(__file__).resolve().parent.parent / "local" / "osint"
AGENT = "Mozilla/5.0 (compatible; python-urllib)"
PACE = 1.2
_robots, _last = {}, {}


def _open(url, host, wait):
    time.sleep(max(0, _last.get(host, 0) + wait - time.monotonic()))
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=120) as r:
            return r.read()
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


def get(url, name):
    """The body of `url` as bytes, from local/osint/<name> when it is there."""
    path = CACHE / name
    if path.exists() and path.stat().st_size:
        return path.read_bytes()
    parts = urllib.parse.urlsplit(url)
    rules = _rules(parts.scheme, parts.netloc)
    if not rules.can_fetch(AGENT, url):
        raise SystemExit(f"robots.txt of {parts.netloc} bars {url}")
    body = _open(url, parts.netloc, max(PACE, float(rules.crawl_delay(AGENT) or 0)))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(body)
    return body
