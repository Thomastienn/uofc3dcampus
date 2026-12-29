"""Check and write data/findings/<topic>.json, the shape in schema/findings.ts. Imported by the scripts that make one.

Usage: python3 scripts/findings.py   (checks every committed file)
"""

import json
import re
import sys
from datetime import date
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
MARKS = {"fact", "signal", "guess", "unknown"}
FIELDS = {"key", "label", "value", "unit", "mark", "sources", "asOf", "method", "note", "series"}
SPOT = {"id", "kind", "name", "building", "floor", "room", "at", "findings"}


def buildings():
    """Building codes the app has a floor plan file for."""
    return {p.stem for p in DATA.glob("*.json") if re.fullmatch(r"[A-Z]{2,5}", p.stem)}


def problems(doc, codes):
    """What is wrong with a findings file, as a list of sentences."""
    out = []
    for sid, s in doc["sources"].items():
        if set(s) - {"changed"} != {"name", "url", "licence", "read", "made"} or not s["name"] or not s["url"].startswith("http"):
            out.append(f"source {sid}: wants name, url, licence, read and made")
        else:
            date.fromisoformat(s["read"])
    for mid, m in doc["methods"].items():
        if set(m) != {"formula", "check", "wrongIf"} or not m["formula"] or not m["wrongIf"]:
            out.append(f"method {mid}: wants formula, check and wrongIf")

    def look(where, f):
        if extra := set(f) - FIELDS:
            out.append(f"{where}: no such field {sorted(extra)}")
        if not f.get("key") or not f.get("label"):
            out.append(f"{where}: a finding without key or label")
        if f.get("mark") not in MARKS:
            out.append(f"{where} {f.get('key')}: mark {f.get('mark')}")
        if (f.get("value") is None) != (f.get("mark") == "unknown"):
            out.append(f"{where} {f.get('key')}: a value is null when, and only when, it is unknown")
        if not f.get("sources") or set(f["sources"]) - set(doc["sources"]):
            out.append(f"{where} {f.get('key')}: names no source, or one not listed")
        if f.get("mark") == "guess" and "method" not in f or "method" in f and f["method"] not in doc["methods"]:
            out.append(f"{where} {f.get('key')}: a guess needs a listed method")
        for run in f.get("series", []):
            years = [y for y, _ in run["points"]]
            if not years or years != sorted(set(years)):
                out.append(f"{where} {f.get('key')}: a series wants one point a year, oldest first")

    for place, fs in doc["places"].items():
        if m := re.fullmatch(r"([A-Z]{2,5})(?: \S.*)?", place):
            if " " not in place and m[1] not in codes:
                out.append(f"{place}: no such building")
        elif place != "campus" and not place.startswith("faculty:"):
            out.append(f"{place}: not a place key")
        keys = [f.get("key") for f in fs]
        if len(keys) != len(set(keys)):
            out.append(f"{place}: the same key twice")
        for f in fs:
            look(place, f)
    ids = [s["id"] for s in doc["spots"]]
    if len(ids) != len(set(ids)):
        out.append("two spots with one id")
    for s in doc["spots"]:
        if set(s) - SPOT or not s.get("kind") or not s.get("name"):
            out.append(f"spot {s['id']}: wrong fields")
        if not s.get("building") and not s.get("at"):
            out.append(f"spot {s['id']}: is nowhere")
        if s.get("building") and s["building"] not in codes:
            out.append(f"spot {s['id']}: no such building {s['building']}")
        for f in s["findings"]:
            look(f"spot {s['id']}", f)
    return out


def write(topic, title, sources, methods, places, spots=()):
    """Write the file, places and spots in a fixed order so a refetch gives a small diff, without sources nothing uses; raises on any problem."""
    used = {s for fs in [*places.values(), *(s["findings"] for s in spots)] for f in fs for s in f["sources"]}
    sources = {k: v for k, v in sources.items() if k in used}
    doc = {"formatVersion": 1, "topic": topic, "title": title, "sources": sources, "methods": methods,
           "places": dict(sorted(places.items())), "spots": sorted(spots, key=lambda s: s["id"])}
    if bad := problems(doc, buildings()):
        raise SystemExit("\n".join(bad))
    path = DATA / "findings" / f"{topic}.json"
    path.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {path.name}: {sum(map(len, places.values()))} findings on {len(places)} places, {len(doc['spots'])} spots")


def check():
    """Problems of every committed file, each with its file's name."""
    out = []
    for p in sorted((DATA / "findings").glob("*.json")):
        doc = json.loads(p.read_text())
        out += [f"{p.name}: {x}" for x in problems(doc, buildings()) + ([] if doc["topic"] == p.stem else ["topic is not the file's name"])]
    return out


if __name__ == "__main__":
    sys.exit("\n".join(check()) or None)
