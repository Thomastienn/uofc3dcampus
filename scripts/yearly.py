"""Shared by the fetchers of yearly numbers: their downloads (osint_web.py), and writing a record. Imported, not run."""

import json
import sys
from datetime import date
from pathlib import Path

import osint_web

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "local" / "years"
RECORDS = ROOT / "data" / "records"


def get(url, name, word=None):
    """The body of a page, kept in local/years/<name>."""
    return osint_web.get(url, CACHE / name, word)


def day(name):
    """The day local/years/<name> was read."""
    return date.fromtimestamp((CACHE / name).stat().st_mtime).isoformat()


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
