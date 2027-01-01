"""Find indoor spaces open over more than one storey (atriums, theatres) -> data/interiors/tall/<CODE>.json.

Usage: (cd viewer && node bake/models.ts && node bake/roofTris.ts) && python3 scripts/build_tall_spaces.py

A floor outline has a hole, or stops short, where that storey has no slab. Over such a place a space runs up to the
next slab, or to the roof of the exterior model. Only a place two or more storeys high is kept: elsewhere the missing
slab is just a lower roof. A hole in the floors above is one space with one height (the mean of the roof over it), where
one room holds most of it; each floor's share of it counts from 10 m2. A hole with no roof is a courtyard and is left out. A building's top floors are left out too:
real storeys differ from REAL_STOREY, and that error adds up until a plain roof passes for a tall ceiling.
A roof says little about what is under it, so a space must also look like a hall in the plan: at least 40 m2 and 4 m
wide (no stair shaft, corridor or offset between two drawings), covered by plan spaces, and made of a few of them.
Where it is spread over many small rooms the plan lacks the floors above (a one-floor drawing of a two-storey block).
Openings that no outline has, a scan's among them, come from data/plan_manual.json by drawn_voids.py.
Rooms whose height a drawing shows are in data/tall_manual.json: one space at that height, or none where it is one storey.

Output, one file per building: { "<floor id>": [{ "top": y, "rings": [[[x, z], ...], ...], "cut": [...], "edges": { "<upper floor id>":
[[ax, az, bx, bz, rail, ring], ...] } }] }. Floor id: the slab the space stands on. top: metres above the ground floor, on the
nominal 4 m storeys of layout.json. from: the lowest floor the same hall is open from, where that is not its own. rings: world metres, outline then holes. cut: the same, 2 cm inside the slab outline
(the hole for the ceiling, and none of its edges lies on the slab outline). edges: for each floor beside the space (a
slab between the floor it stands on and `top`), the rings cut into pieces: rail 1 where that floor's edge is open, 0 where
it is a wall, 2 where no slab of that floor lies beside it, 3 where another space open at that height does. GUESS: the plan has no marker for an open edge. A room outline lies 9 to 20 cm
inside the slab outline on both walls and open galleries, so only a flush outline (3 cm) or a corridor or stair beside the
edge counts as open, or a room drawn on across it.
Those of drawn_voids.py also have `through` (floors whose outline lacks the opening: the app cuts it) and `hall` (pieces with the same number are one
open hall).
"""

import json
import math
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon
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
ROOFED = 1 / 3  # GUESS: of a hole; the rest may be steep glass, which roofTris.ts leaves out. Less is a courtyard
MIN_SHARE = 10.0  # m2 of a hole on one floor: a gallery's strip under it is part of the hall
HEADROOM = 1.5  # GUESS, m: a roof this far above a floor beside the hole leaves room for that floor's storey
BESIDE = 0.3  # m: as far as a room outline lies from the slab edge it follows
TOUCH = 0.05  # m: spaces further apart have a beam or a wall between them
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


def polygons(g, least: float = MIN_AREA):
    return [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and p.area >= least]


def clean(g):
    return g.buffer(-HALF_WIDTH, join_style="mitre").buffer(HALF_WIDTH, join_style="mitre")


def hall_like(p, rooms: list) -> bool:
    """rooms: polygons of the plan spaces on the floor. Few of them hold most of p."""
    held = sorted((r.intersection(p).area for r in rooms if r.intersects(p)), reverse=True)
    return sum(held) >= COVER * p.area and sum(held[:3]) >= FEW * sum(held)


def hole_top(hole, y: float, above: list, roofs: list) -> float | None:
    """The one height of a hole seen from the floor at y, or None for a courtyard. above: the slabs over that floor."""
    left, volume = hole, 0.0
    for h, tri in sorted((r for r in roofs if r[1].intersects(hole)), key=lambda r: -r[0]):  # the topmost roof only
        rest = left.difference(tri)
        volume += h * (left.area - rest.area)
        left = rest
    roofed = hole.area - left.area
    if roofed < ROOFED * hole.area:
        return None
    roof = volume / roofed / REAL_STOREY * STOREY
    under = [gy + STOREY for gy, _, slab in above if gy + HEADROOM <= roof and slab.distance(hole) < BESIDE]
    return max([y + round((roof - y) / STOREY) * STOREY, *under])


def tall_spaces(slabs: list, roofs: list, rooms: dict | None = None, drawn: dict | None = None) -> dict:
    """slabs: [(y, id, polygon)] bottom up. roofs: [(height, polygon)]. rooms: {id: [polygon]}, None skips the plan check.
    drawn: {id: [(top, polygon)]}, rooms whose height a drawing shows. Returns {id: [(top, polygon)]}."""
    out = {}
    for i, (y, fid, slab) in enumerate(slabs):
        rest, found, whole = slab, [], []
        for top, room in (drawn or {}).get(fid, []):
            if top - y > STOREY:
                whole.append((top, room))
            rest = rest.difference(room)
        for top, _, above in slabs[i + 1:]:
            if top - y >= 2 * STOREY:
                found.append((top, rest.intersection(above)))
            rest = rest.difference(above)
        if y < 0 and i + 1 < len(slabs):  # a basement reaching past the building has the ground over it, not a roof
            rest = rest.intersection(unary_union([Polygon(p.exterior) for _, _, above in slabs[i + 1:] for p in polygons(above)]))
        levels = {}
        is_top = not any(top - y >= STOREY and above.area > slab.area / 2 for top, _, above in slabs[i + 1:])
        over = roofs if y <= 0 or not is_top else []
        for ring in [r for p in polygons(unary_union([above for _, _, above in slabs[i + 1:]])) for r in p.interiors] if over else []:
            hole = Polygon(ring)
            shares = polygons(rest.intersection(hole), MIN_SHARE)
            here = unary_union(shares)
            one = rooms is None or any(r.intersection(here).area >= FEW * here.area for r in rooms.get(fid, []))
            if not shares or not one or not polygons(clean(hole)):
                continue
            top = hole_top(hole, y, slabs[i + 1:], roofs)
            if top is not None and top - y >= 2 * STOREY:
                whole += [(top, p) for p in shares]
            rest = rest.difference(hole)
        for h, tri in over:
            n = min(round(h / REAL_STOREY - y / STOREY), round((slabs[-1][0] - y) / STOREY) + 2)
            if n >= 2:
                levels.setdefault(n, []).append(tri)
        for n in sorted(levels, reverse=True):
            roof = unary_union(levels[n]).buffer(0.05)
            found.append((y + n * STOREY, rest.intersection(roof)))
            rest = rest.difference(roof)
        keep = [(top, p) for top, p in whole + [(top, p) for top, g in found for p in polygons(clean(g))] if rooms is None or hall_like(p, rooms.get(fid, []))]
        if keep:
            out[fid] = keep
    return out


def apart(found: list) -> list:
    """found: [(top, polygon)] of one floor. The taller first, each minus those before it, so no two spaces overlap
    (overlapping rings break the even-odd fill of a ceiling hole or a cap)."""
    taken, out = Polygon(), []
    for top, p in sorted(found, key=lambda t: -t[0]):
        out += [(top, q) for q in (polygons(p.difference(taken)) if p.intersection(taken).area > 0 else [p])]
        taken = taken.union(p)
    return out


def is_rail(at: Point, slab, spaces: list) -> int:
    """1 where the edge of `slab` at `at` is open to the void, 0 where it is a wall, 2 where no slab lies beside it."""
    if slab.boundary.distance(at) > 0.3:
        return 2
    near = min(((poly.boundary.distance(at), kind) for kind, poly in spaces if poly.distance(at) < 0.3), default=None)
    return int(near is not None and (near[0] <= FLUSH or near[0] > BESIDE or near[1] in OPEN_KINDS))


def joined(at: Point, y: float, others: list, floors: dict) -> bool:
    """Whether nothing stands between a space on the floor at y and one of `others` at `at`, above any floor beside them.
    others: [(y of its floor, polygon)]. floors: {y: (slab, [(kind, polygon)])}."""
    for gy, p in others:
        if p.distance(at) > TOUCH:
            continue
        slab, spaces = floors[max(y, gy)]
        if is_rail(at, slab, spaces) == 1 if gy != y else any(q.contains(at) and q.boundary.distance(at) > BESIDE for _, q in spaces):
            return True
    return False


def edge_pieces(rings: list, slab, spaces: list, open_to=lambda at: False) -> list:
    """The ring edges cut into runs of equal flag (see is_rail; 3 where `open_to` holds and no slab lies beside), the short
    rails walled: [[ax, az, bx, bz, flag, ring], ...]."""
    spaces = [s for s in spaces if any(s[1].distance(LineString([*r, r[0]])) < BESIDE for r in rings)]  # only for speed
    out = []
    for r, ring in enumerate(rings):
        for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
            n = max(1, math.ceil(math.hypot(bx - ax, bz - az) / SAMPLE))
            points = [Point(ax + (bx - ax) * (i + 0.5) / n, az + (bz - az) * (i + 0.5) / n) for i in range(n)]
            flags = [3 if f == 2 and open_to(at) else f for at, f in ((at, is_rail(at, slab, spaces)) for at in points)]
            runs, i = [], 0
            while i < n:
                j = i
                while j < n and flags[j] == flags[i]:
                    j += 1
                runs.append([i, j, flags[i]])
                i = j
            for run in runs:
                if run[2] in (1, 2) and (run[1] - run[0]) * SAMPLE < MIN_RAIL:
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
    manual = json.loads((DATA / "tall_manual.json").read_text())["rooms"]
    folder = DATA / "interiors" / "tall"
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.json"):
        old.unlink()
    count = size = 0
    for b in json.loads((DATA / "campus.json").read_text())["buildings"]:
        code = b["id"]
        if code not in layout or code not in models:
            continue
        slabs, spaces, drawn = [], {}, {}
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
                drawn[floor["id"]] = [(m["top"], Polygon([to_world(*q) for q in sp["polygon"]]).buffer(0))
                                      for m in manual.get(floor["id"], []) for sp in floor["spaces"] if sp["label"] == m["room"]]
        slabs.sort(key=lambda t: t[0])
        lat, lon = models[code]["centroidLatLon"]
        cx, cz = (lon - LON0) * MX, (LAT0 - lat) * MY
        roofs = [((t[1] + t[4] + t[7]) / 3, Polygon([(t[0] + cx, t[2] + cz), (t[3] + cx, t[5] + cz), (t[6] + cx, t[8] + cz)]).buffer(0))
                 for t in tris.get(code, [])]
        out, floors = {}, {y: (slab, spaces[i]) for y, i, slab in slabs}
        tall = {fid: apart(found) for fid, found in tall_spaces(slabs, roofs, {k: [p for _, p in v] for k, v in spaces.items()}, drawn).items()}
        every = [(y, top, p) for y, i, _ in slabs for top, p in tall.get(i, [])]
        for fid, found in tall.items():
            y, stand = next((y, slab) for y, i, slab in slabs if i == fid)
            for top, p in found:
                q = orient(p.simplify(0.05))
                rings = [[[round(u, 2), round(v, 2)] for u, v in r.coords[:-1]] for r in (q.exterior, *q.interiors)]
                beside = [(gy, i, slab) for gy, i, slab in slabs if y < gy < top]
                edges = {}
                for (gy, i, slab), up in zip(beside, [gy for gy, _, _ in beside[1:]] + [top]):
                    others = [(oy, q) for oy, high, q in every if q is not p and oy < gy and high >= up]
                    edges[i] = edge_pieces(rings, slab, spaces[i], lambda at: joined(at, y, others, floors))
                # the ceiling's hole: inside the slab outline, so a triangulation never sees a ring edge on it
                # touching spaces would give touching holes: the floor's whole cut is one union, kept on its first space
                cut = [] if fid in out else [[[round(u, 2), round(v, 2)] for u, v in r.coords[:-1]] for c in polygons(
                    (unary_union([g.simplify(0.05) for _, g in found]) if len(found) > 1 else q).intersection(stand.buffer(-CUT_INSET)), MIN_SHARE)
                    for r in (c.exterior, *c.interiors)]
                # a gallery's strip of a hall that is open from further down
                low = min((oy for oy, high, q in every if oy < y and high == top and q.distance(p) < TOUCH), default=y) if any(e[4] == 3 for v in edges.values() for e in v) else y
                out.setdefault(fid, []).append({"top": top, **({"from": next(i for gy, i, _ in slabs if gy == low)} if low < y else {}), "rings": rings, "cut": cut, "edges": edges})
        for fid, voids in drawn_voids.spaces(building, layout[code]["floors"], outline).items():
            out.setdefault(fid, []).extend(voids)
        if out:
            path = folder / f"{code}.json"
            path.write_text("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v, separators=(',', ':'))}" for k, v in sorted(out.items())) + "\n}\n")
            count += sum(map(len, out.values()))
            size += path.stat().st_size
    print(f"{count} tall spaces -> {folder.relative_to(ROOT)}/<CODE>.json, {size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
