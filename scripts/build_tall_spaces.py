"""Find indoor spaces open over more than one storey (atriums, theatres) -> data/interiors/tall/spaces.json.

Usage: (cd viewer && node bake/models.ts && node bake/roofTris.ts) && python3 scripts/build_tall_spaces.py

A floor outline has a hole, or stops short, where that storey has no slab. Over such a place a space runs up to the
next slab, or to the roof of the exterior model. Only a place two or more storeys high is kept: elsewhere the missing
slab is just a lower roof. A hole with no roof is a courtyard and is left out. A building's top floors are left out too:
real storeys differ from REAL_STOREY, and that error adds up until a plain roof passes for a tall ceiling.

Output: { "<floor id>": [{ "top": y, "rings": [[[x, z], ...], ...] }] }. Floor id: the slab the space stands on. top:
metres above the ground floor, on the nominal 4 m storeys of layout.json. rings: world metres, outline then holes.
"""

import json
import math
from pathlib import Path

from shapely.geometry import Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

from fetch_satellite import LAT0, LON0, MX, MY

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STOREY = 4.0  # layout.json's nominal storey
REAL_STOREY = 4.5  # GUESS: typical of the main campus (ENG 4.6, MSC 4.45, TFDL and TI about 5.4)
MIN_AREA = 12.0  # m2: smaller ones are shafts and slivers between two drawings
HALF_WIDTH = 1.0  # m: a strip narrower than twice this is a drawing offset


def outline(floor: dict, to_world) -> Polygon | None:
    """The floor's slab. Rings are even-odd: a ring inside another is a hole."""
    ids = {i for f in floor["features"] if f["kind"] == "floor_outline" for i in f["shapeIds"]}
    slab = None
    for p in floor["primitives"]:
        if p["id"] not in ids:
            continue
        rings = []
        for c in p["commands"]:
            if c[0] == "M":
                rings.append([])
            if c[0] != "Z":
                rings[-1].append(to_world(*c[-2:]))
        for ring in rings:
            if len(ring) > 2:
                g = Polygon(ring).buffer(0)
                slab = g if slab is None else slab.symmetric_difference(g)
    return slab


def polygons(g):
    return [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and p.area >= MIN_AREA]


def clean(g):
    return g.buffer(-HALF_WIDTH, join_style="mitre").buffer(HALF_WIDTH, join_style="mitre")


def tall_spaces(slabs: list, roofs: list) -> dict:
    """slabs: [(y, id, polygon)] bottom up. roofs: [(height, polygon)]. Returns {id: [(top, polygon)]}."""
    out = {}
    for i, (y, fid, slab) in enumerate(slabs):
        rest, found = slab, []
        for top, _, above in slabs[i + 1:]:
            if top - y >= 2 * STOREY:
                found.append((top, rest.intersection(above)))
            rest = rest.difference(above)
        if y < 0 and i + 1 < len(slabs):  # a basement reaching past the building has the ground over it, not a roof
            rest = rest.intersection(unary_union([Polygon(p.exterior) for p in polygons(slabs[i + 1][2])]))
        levels = {}
        is_top = not any(top - y >= STOREY and above.area > slab.area / 2 for top, _, above in slabs[i + 1:])
        for h, tri in roofs if y <= 0 or not is_top else []:
            n = min(round(h / REAL_STOREY - y / STOREY), round((slabs[-1][0] - y) / STOREY) + 2)
            if n >= 2:
                levels.setdefault(n, []).append(tri)
        for n in sorted(levels, reverse=True):
            roof = unary_union(levels[n]).buffer(0.05)
            found.append((y + n * STOREY, rest.intersection(roof)))
            rest = rest.difference(roof)
        keep = [(top, p) for top, g in found for p in polygons(clean(g))]
        if keep:
            out[fid] = keep
    return out


def main() -> None:
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    models = {m["code"]: m for m in json.loads((DATA / "models.json").read_text())["models"]}
    tris = json.loads((ROOT / "local" / "roof_tris.json").read_text())
    out = {}
    for b in json.loads((DATA / "campus.json").read_text())["buildings"]:
        code = b["id"]
        if code not in layout or code not in models:
            continue
        slabs = []
        for floor in json.loads((DATA / b["file"]).read_text())["floors"]:
            x = layout[code]["floors"].get(floor["id"])
            if not x:
                continue
            c, s = math.cos(x.get("rot") or 0) * x["mpp"], math.sin(x.get("rot") or 0) * x["mpp"]
            slab = outline(floor, lambda px, py: (x["origin"][0] + c * px - s * py, x["origin"][1] + s * px + c * py))
            if slab is not None:
                slabs.append((x["y"], floor["id"], slab))
        slabs.sort(key=lambda t: t[0])
        lat, lon = models[code]["centroidLatLon"]
        cx, cz = (lon - LON0) * MX, (LAT0 - lat) * MY
        roofs = [((t[1] + t[4] + t[7]) / 3, Polygon([(t[0] + cx, t[2] + cz), (t[3] + cx, t[5] + cz), (t[6] + cx, t[8] + cz)]).buffer(0))
                 for t in tris.get(code, [])]
        for fid, spaces in tall_spaces(slabs, roofs).items():
            out[fid] = [{"top": top, "rings": [[[round(u, 2), round(v, 2)] for u, v in r.coords[:-1]] for r in (q.exterior, *q.interiors)]}
                        for top, p in spaces for q in [orient(p.simplify(0.05))]]
    path = DATA / "interiors" / "tall" / "spaces.json"
    path.write_text("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v, separators=(',', ':'))}" for k, v in sorted(out.items())) + "\n}\n")
    print(f"{sum(map(len, out.values()))} tall spaces on {len(out)} floors -> {path.relative_to(ROOT)}, {path.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
