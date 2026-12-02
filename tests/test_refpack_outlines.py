import json
import math
import sys
from pathlib import Path

from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "models" / "_tools"))
import extract_plans as ep  # noqa: E402

LATLON_TOL = 1e-6  # deg
CENTROID_TOL = 0.5  # m


def floor_centroid(floor):
    """Centroid (model-frame m) of the union of a floor's outline polygons, or None if it has none."""
    u = unary_union([Polygon(p["exterior"], p["holes"]) for p in floor["polygons"]])
    return None if u.is_empty else u.centroid.coords[0]


def stale_floors(code, committed, fresh):
    """Lines describing where a committed outlines.json differs from a fresh extract; [] if it matches."""
    out = []
    (la, lo), (fla, flo) = committed["centroid_latlon"], fresh["centroid_latlon"]
    if abs(la - fla) > LATLON_TOL or abs(lo - flo) > LATLON_TOL:
        d = math.hypot((lo - flo) * 111320.0 * math.cos(math.radians(fla)), (la - fla) * ep.KY)
        out.append(f"{code}: frame centroid_latlon moved {d:.1f} m")
    old, new = set(committed["floors"]), set(fresh["floors"])
    if old != new:
        out.append(f"{code}: floors differ, only committed {sorted(old - new)}, only current {sorted(new - old)}")
    for lvl in sorted(old & new):
        a, b = floor_centroid(committed["floors"][lvl]), floor_centroid(fresh["floors"][lvl])
        if (a is None) != (b is None):
            out.append(f"{code} floor {lvl}: outline {'appeared' if a is None else 'vanished'}")
        elif a is not None and (d := math.dist(a, b)) > CENTROID_TOL:
            out.append(f"{code} floor {lvl}: outline centroid off by {d:.1f} m")
    return out


def test_compare_flags_moved_floor_and_accepts_identical():
    sq = lambda dx: [{"exterior": [[dx, 0], [dx + 10, 0], [dx + 10, 10], [dx, 10], [dx, 0]], "holes": []}]
    a = {"centroid_latlon": [51.0, -114.0], "floors": {"01": {"polygons": sq(0)}, "02": {"polygons": []}}}
    assert stale_floors("X", a, a) == []
    b = {"centroid_latlon": [51.0, -114.0], "floors": {"01": {"polygons": sq(3)}, "02": {"polygons": []}}}
    assert stale_floors("X", a, b) == ["X floor 01: outline centroid off by 3.0 m"]


def test_refpack_outlines_match_current_layout():
    """Committed refpacks (and the GLBs built from them) go stale when data/layout.json moves floors."""
    stale = []
    for path in sorted(ROOT.glob("models/*/refpack/plans/outlines.json")):
        code = path.parts[-4]
        committed = json.loads(path.read_text())
        # residences with their own OSM outlines: no plans and no data/osm.json entry, so nothing here can move them
        if not (ROOT / "data" / f"{code}.json").exists() and code not in json.loads((ROOT / "data/osm.json").read_text())["buildings"]:
            continue
        fresh, _ = ep.compute(code, committed.get("storey_guess_m", 4.0))
        stale += stale_floors(code, committed, fresh)
    assert not stale, (
        "refpack outlines.json out of date with data/layout.json / data/<CODE>.json / data/osm.json:\n  "
        + "\n  ".join(stale)
        + "\nFix per building: python3 -I models/_tools/extract_plans.py CODE, then rebuild the model"
        " (models/CODE/build.py in Blender) and re-export its GLB."
    )
