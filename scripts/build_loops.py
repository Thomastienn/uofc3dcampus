"""data/map_layers.json's wellnessRoutes -> data/loops.json, the university's named walking and running loops as one line
each, for the viewer's search, card and map line.

Usage: python3 scripts/build_loops.py

Per loop: name and km as the source gives them (RTE_NAME, RTE_LEN), path as [x, z] world metres, its last point the first.
A loop is left out, and printed, when its segments do not join into one ring of the length the source gives:
fetch_map_layers.py drops the segments off campus, so a loop that leaves campus can miss some.
"""
import json
import math
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
TOLERANCE = 0.005  # of RTE_LEN: the source rounds it to 10 m, and points are rounded to 0.1 m
SKIP = {"Walk to Village Ice Cream"}  # names a business, and CLAUDE.md bars advertising


def length(path):
    return sum(math.dist(a, b) for a, b in zip(path, path[1:]))


def join(segments):
    """Segments in any order and direction -> one ring, or None when they do not make one. No gap is bridged."""
    ring, *rest = segments
    ring, rest = list(ring), list(rest)
    while rest:
        seg = next((s for s in rest if ring[-1] in (s[0], s[-1])), None)
        if seg is None:
            return None
        rest.remove(seg)
        ring += (seg if seg[0] == ring[-1] else seg[::-1])[1:]
    return ring if ring[0] == ring[-1] else None


def build(doc):
    """map_layers.json -> (loops.json, the names left out)."""
    layer, by_name = doc["layers"]["wellnessRoutes"], {}
    for f in layer["features"]:
        by_name.setdefault(f["attrs"]["RTE_NAME"], []).append(f)
    loops, left_out = [], []
    for name, features in sorted(by_name.items()):
        km, ring = features[0]["attrs"]["RTE_LEN"], join([f["path"] for f in features])
        if name in SKIP or not ring or abs(length(ring) - km * 1000) > TOLERANCE * km * 1000:
            left_out.append(name)
        else:
            loops.append({"name": name, "km": km, "path": ring})
    credits = [{**c, "read": doc["fetched"]} for c in doc["credits"] if c["url"] == layer["source"]]
    return {"formatVersion": 1, "credits": credits, "loops": loops}, left_out


if __name__ == "__main__":
    out, left_out = build(json.loads((DATA / "map_layers.json").read_text()))
    (DATA / "loops.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{len(out['loops'])} loops: {', '.join(l['name'] for l in out['loops'])}\nleft out: {', '.join(left_out)}")
