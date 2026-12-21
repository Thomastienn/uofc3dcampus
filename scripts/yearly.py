"""Shared by the fetchers of yearly numbers: polite cached downloads, and writing a record. Imported, not run."""

import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "local" / "years"
RECORDS = ROOT / "data" / "records"
_last, _shut = {}, set()


def get(url, name, wait=1.0):
    """The body of a page, kept in local/years/<name>. One request a `wait` a host; a host that refuses once is left alone for good."""
    path = CACHE / name
    if path.exists():
        return path.read_bytes()
    host = urllib.parse.urlsplit(url).netloc
    if host in _shut:
        raise SystemExit(f"{host} refused an earlier request")
    time.sleep(max(0, _last.get(host, 0) + wait - time.time()))
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; python-urllib)"})
        body = urllib.request.urlopen(req, timeout=180).read()
    except urllib.error.HTTPError as e:
        if e.code in (401, 403, 429):
            _shut.add(host)
        raise
    finally:
        _last[host] = time.time()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(body)
    return body


def record(name, doc):
    """Write data/records/<name>.json, one row a line where a value is a list, so a refetch gives a small diff."""
    def value(v):
        if isinstance(v, list) and v:
            return "[\n" + ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in v) + "\n ]"
        return json.dumps(v, ensure_ascii=False)
    RECORDS.mkdir(parents=True, exist_ok=True)
    path = RECORDS / f"{name}.json"
    path.write_text("{\n" + ",\n".join(f" {json.dumps(k)}: {value(v)}" for k, v in doc.items()) + "\n}\n")
    print(f"wrote {path.name}, {path.stat().st_size // 1000} kB", file=sys.stderr)


def load(name):
    return json.loads((RECORDS / f"{name}.json").read_text())
