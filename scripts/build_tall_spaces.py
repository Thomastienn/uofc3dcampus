"""Find indoor spaces open over more than one storey (atriums, theatres) -> data/interiors/tall/<CODE>.json.

Usage: (cd viewer && node bake/models.ts && node bake/roofTris.ts) && python3 scripts/build_tall_spaces.py

A floor outline has a hole, or stops short, where that storey has no slab. Over such a place a space runs up to the
next slab, or to the roof of the exterior model. Only a place two or more storeys high is kept: elsewhere the missing
slab is just a lower roof. A hole with no roof is a courtyard and is left out. A building's top floors are left out too:
real storeys differ from REAL_STOREY, and that error adds up until a plain roof passes for a tall ceiling.
A roof says little about what is under it, so a space must also look like a hall in the plan: at least 40 m2 and 4 m
wide (no stair shaft, corridor or offset between two drawings), covered by plan spaces, and made of a few of them.
Where it is spread over many small rooms the plan lacks the floors above (a one-floor drawing of a two-storey block).
Openings that no outline has, a scan's among them, come from data/plan_manual.json by drawn_voids.py.

Output, one file per building: { "<floor id>": [{ "top": y, "rings": [[[x, z], ...], ...], "cut": [...], "edges": { "<upper floor id>":
[[ax, az, bx, bz, rail, ring], ...] } }] }. Floor id: the slab the space stands on. top: metres above the ground floor, on the
nominal 4 m storeys of layout.json. rings: world metres, outline then holes. cut: the same, 2 cm inside the slab outline
(the hole for the ceiling, and none of its edges lies on the slab outline). edges: for each floor beside the space (a
slab between the floor it stands on and `top`), the rings cut into pieces: rail 1 where that floor's edge is open, 0 where
it is a wall, 2 where no slab of that floor lies beside it. GUESS: the plan has no marker for an open edge. A room outline lies 9 to 20 cm
inside the slab outline on both walls and open galleries, so only a flush outline (3 cm) or a corridor or stair beside the
edge counts as open.
Those of drawn_voids.py also have `through` (floors whose outline lacks the opening: the app cuts it), `hall` (pieces with the same number are one open
hall) and rail 3 (the next piece of the hall lies beside it: nothing stands there).
"""

import json
import math
from pathlib import Path

from shapely.geometry import Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

import drawn_voids
from fetch_satellite import LAT0, LON0, MX, MY

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STOREY = 4.0  # layout.json's nominal storey
REAL_STOREY = 4.5  # GUESS: typical of the main campus (ENG 4.6, MSC 4.45, TFDL and TI about 5.4)
MIN_AREA = 40.0  # m2: smaller ones are shafts and slivers between two drawings
HALF_WIDTH = 2.0  # m: a strip narrower than twice this is a corridor or a drawing offset
COVER = 0.5  # of the space, at least this much must lie in plan spaces
FEW = 0.6  # of that, at least this much in the three largest: a hall, not a block of small rooms
CUT_INSET = 0.02  # m: how far inside the slab outline the ceiling's hole stays
FLUSH = 0.03  # m: a space outline this close to the slab outline leaves no wall
OPEN_KINDS = {"corridor", "stair"}  # GUESS: circulation beside a void edge is open to it
SAMPLE = 0.5  # m between kind checks along an edge
MIN_RAIL = 1.0  # m: a shorter open piece is walled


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


def hall_like(p, rooms: list) -> bool:
    """rooms: polygons of the plan spaces on the floor. Few of them hold most of p."""
    held = sorted((r.intersection(p).area for r in rooms if r.intersects(p)), reverse=True)
    return sum(held) >= COVER * p.area and sum(held[:3]) >= FEW * sum(held)


def tall_spaces(slabs: list, roofs: list, rooms: dict | None = None) -> dict:
    """slabs: [(y, id, polygon)] bottom up. roofs: [(height, polygon)]. rooms: {id: [polygon]}, None skips the plan check.
    Returns {id: [(top, polygon)]}."""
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
        keep = [(top, p) for top, g in found for p in polygons(clean(g)) if rooms is None or hall_like(p, rooms.get(fid, []))]
        if keep:
            out[fid] = keep
    return out


def apart(found: list) -> list:
    """found: [(top, polygon)] of one floor. The taller first, each minus those before it, so no two spaces overlap
    (overlapping rings break the even-odd fill of a ceiling hole or a cap)."""
    taken, out = Polygon(), []
    for top, p in sorted(found, key=lambda t: -t[0]):
        out += [(top, q) for q in polygons(p.difference(taken) if p.intersection(taken).area > 0 else p)]
        taken = taken.union(p)
    return out


def is_rail(at: Point, slab, spaces: list) -> int:
    """1 where the edge of `slab` at `at` is open to the void, 0 where it is a wall, 2 where no slab lies beside it."""
    if slab.boundary.distance(at) > 0.3:
        return 2
    near = min(((poly.boundary.distance(at), kind) for kind, poly in spaces if poly.distance(at) < 0.3), default=None)
    return int(near is not None and (near[0] <= FLUSH or near[1] in OPEN_KINDS))


def edge_pieces(rings: list, slab, spaces: list) -> list:
    """The ring edges cut into runs of equal flag (see is_rail), the short rails walled: [[ax, az, bx, bz, flag, ring], ...]."""
    out = []
    for r, ring in enumerate(rings):
        for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
            n = max(1, math.ceil(math.hypot(bx - ax, bz - az) / SAMPLE))
            flags = [is_rail(Point(ax + (bx - ax) * (i + 0.5) / n, az + (bz - az) * (i + 0.5) / n), slab, spaces) for i in range(n)]
            runs, i = [], 0
            while i < n:
                j = i
                while j < n and flags[j] == flags[i]:
                    j += 1
                runs.append([i, j, flags[i]])
                i = j
            for run in runs:
                if run[2] and (run[1] - run[0]) * SAMPLE < MIN_RAIL:
                    run[2] = 0
            for k, (i, j, f) in enumerate(runs):
                if k and runs[k - 1][2] == f != 1:  # two walls side by side are one
                    out[-1][2:4] = [round(ax + (bx - ax) * j / n, 2), round(az + (bz - az) * j / n, 2)]
                else:
                    out.append([round(ax + (bx - ax) * i / n, 2), round(az + (bz - az) * i / n, 2),
                                round(ax + (bx - ax) * j / n, 2), round(az + (bz - az) * j / n, 2), f, r])
    return out


def main() -> None:
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    models = {m["code"]: m for m in json.loads((DATA / "models.json").read_text())["models"]}
    tris = json.loads((ROOT / "local" / "roof_tris.json").read_text())
    folder = DATA / "interiors" / "tall"
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.json"):
        old.unlink()
    count = size = 0
    for b in json.loads((DATA / "campus.json").read_text())["buildings"]:
        code = b["id"]
        if code not in layout or code not in models:
            continue
        slabs, spaces = [], {}
        building = json.loads((DATA / b["file"]).read_text())
        for floor in building["floors"]:
            x = layout[code]["floors"].get(floor["id"])
            if not x:
                continue
            c, s = math.cos(x.get("rot") or 0) * x["mpp"], math.sin(x.get("rot") or 0) * x["mpp"]
            to_world = lambda px, py: (x["origin"][0] + c * px - s * py, x["origin"][1] + s * px + c * py)  # noqa: E731
            slab = outline(floor, to_world)
            if slab is not None:
                slabs.append((x["y"], floor["id"], slab))
                spaces[floor["id"]] = [(sp["kind"], Polygon([to_world(*q) for q in sp["polygon"]]).buffer(0)) for sp in floor["spaces"] if len(sp["polygon"]) > 2]
        slabs.sort(key=lambda t: t[0])
        lat, lon = models[code]["centroidLatLon"]
        cx, cz = (lon - LON0) * MX, (LAT0 - lat) * MY
        roofs = [((t[1] + t[4] + t[7]) / 3, Polygon([(t[0] + cx, t[2] + cz), (t[3] + cx, t[5] + cz), (t[6] + cx, t[8] + cz)]).buffer(0))
                 for t in tris.get(code, [])]
        out = {}
        for fid, found in tall_spaces(slabs, roofs, {k: [p for _, p in v] for k, v in spaces.items()}).items():
            y, stand = next((y, slab) for y, i, slab in slabs if i == fid)
            found = apart(found)
            for top, p in found:
                q = orient(p.simplify(0.05))
                rings = [[[round(u, 2), round(v, 2)] for u, v in r.coords[:-1]] for r in (q.exterior, *q.interiors)]
                edges = {i: edge_pieces(rings, slab, spaces[i]) for gy, i, slab in slabs if y < gy < top}
                # the ceiling's hole: inside the slab outline, so a triangulation never sees a ring edge on it
                # touching spaces would give touching holes: the floor's whole cut is one union, kept on its first space
                cut = [] if fid in out else [[[round(u, 2), round(v, 2)] for u, v in r.coords[:-1]] for c in polygons(
                    (unary_union([g.simplify(0.05) for _, g in found]) if len(found) > 1 else q).intersection(stand.buffer(-CUT_INSET)))
                    for r in (c.exterior, *c.interiors)]
                out.setdefault(fid, []).append({"top": top, "rings": rings, "cut": cut, "edges": edges})
        for fid, drawn in drawn_voids.spaces(building, layout[code]["floors"], outline).items():
            out.setdefault(fid, []).extend(drawn)
        if out:
            path = folder / f"{code}.json"
            path.write_text("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v, separators=(',', ':'))}" for k, v in sorted(out.items())) + "\n}\n")
            count += sum(map(len, out.values()))
            size += path.stat().st_size
    print(f"{count} tall spaces -> {folder.relative_to(ROOT)}/<CODE>.json, {size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
