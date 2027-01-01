import json
import math
import sys
from pathlib import Path

import numpy as np
import pytest
from shapely.affinity import translate

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_layout as bl  # noqa: E402
from layout_solve import solve, stair_ties  # noqa: E402
from nav_geometry import polygon  # noqa: E402

# Synthetic campus: world centre (m) and footprint size (m) per building.
WORLD = {"A": (0.0, 0.0), "B": (120.0, -40.0), "C": (60.0, 90.0), "Z": (999.0, 999.0)}
SIZE = {"A": (80.0, 50.0), "B": (40.0, 60.0), "C": (30.0, 30.0), "Z": (20.0, 20.0)}


def bbox(b, origin, mpp, shift=(0.0, 0.0), scale=1.0):
    """Page bbox (pt) of building b on a page with this origin (m) and mpp."""
    b = b.rstrip("2")  # "B2" is an alias of "B"
    c, s = np.add(WORLD[b], shift), np.multiply(SIZE[b], scale)
    return list(np.concatenate([(c - s / 2 - origin) / mpp, (c + s / 2 - origin) / mpp]))


def floor(fid, b, origin, mpp, nbs=(), fp=True):
    return {"id": fid, "mpp": mpp, "page": [792, 612], "frame": [26, 55, 766, 586],
            "fp": bbox(b, origin, mpp) if fp else None, "outline": None,
            "nbs": [(n, bbox(n, origin, mpp, *extra)) for n, *extra in nbs]}


def campus(extra_nbs=()):
    return {
        "A": {"ids": ["A"], "floors": [floor("A/F01", "A", (-100.0, -80.0), 0.25, [("B",), ("C",)]),
                                       floor("A/F02", "A", (-60.0, -50.0), 0.15)]},
        "B": {"ids": ["B", "B2"], "floors": [floor("B/F01", "B", (50.0, -100.0), 0.2, [("A",), *extra_nbs])]},
        "C": {"ids": ["C"], "floors": [floor("C/F01", "C", (0.0, 40.0), 0.1, [("B2",)])]},
        "Z": {"ids": ["Z"], "floors": [floor("Z/F01", "Z", (900.0, 900.0), 0.3)]},
    }


def test_recovers_relative_positions_and_origins():
    cen, origin, comp, resid, nobs, ref, dropped = solve(campus())
    for b in "BC":
        assert np.allclose(cen[b] - cen["A"], np.subtract(WORLD[b], WORLD["A"]), atol=1e-6)
    # page origin is world origin relative to the same frame
    assert np.allclose(origin["B/F01"] - cen["A"], np.subtract((50.0, -100.0), WORLD["A"]), atol=1e-6)
    assert comp["A"] == comp["B"] == comp["C"] != comp["Z"]
    assert nobs["A"] == 3 and resid["A"] < 1e-6 and "Z" not in resid  # alias B2 -> B counted
    assert np.allclose(ref["A"], SIZE["A"]) and not dropped


def test_rejects_wrong_size_and_drops_gross_outlier():
    # C drawn 40% too big and 30 m off on B's page (other polygon): rejected by size up front
    cen, _, _, _, _, _, dropped = solve(campus([("C", (30.0, 0.0), 1.4)]))
    assert not dropped
    assert np.allclose(cen["C"] - cen["A"], WORLD["C"], atol=1e-6)
    # C drawn right size but 30 m off: outlier, dropped, fit stays exact
    cen, _, _, _, _, _, dropped = solve(campus([("C", (30.0, 0.0))]))
    assert [d[:2] for d in dropped] == [("B/F01", "C")]
    assert np.allclose(cen["C"] - cen["A"], WORLD["C"], atol=1e-6)


def test_floor_without_footprint_uses_outline_anchor():
    blds = campus()
    f = floor("A/F03", "A", (-10.0, -20.0), 0.05, fp=False)
    f["outline"] = bbox("A", (-10.0, -20.0), 0.05)
    blds["A"]["floors"].append(f)
    cen, origin, *_ = solve(blds)
    assert np.allclose(origin["A/F03"] - cen["A"], (-10.0, -20.0), atol=1e-3)


def test_layout_centres_main_and_moves_others_beside_it():
    blds = campus()
    blds["R"] = {"ids": ["R"], "floors": [{"id": "R/F1", "mpp": None, "page": [792, 612], "frame": None,
                                           "fp": None, "outline": None, "nbs": []}]}
    cen, origin, comp, _, _, ref, _ = solve(blds)
    w = bl.layout(blds, cen, origin, comp, ref)
    lo = np.min([w[b]["center"] - w[b]["size"] / 2 for b in "ABC"], axis=0)
    hi = np.max([w[b]["center"] + w[b]["size"] / 2 for b in "ABC"], axis=0)
    assert np.allclose((lo + hi) / 2, 0)
    for b in "ZR":
        assert w[b]["center"][0] - w[b]["size"][0] / 2 >= hi[0] + bl.GAP - 1e-6
    assert np.allclose(w["R"]["size"], np.array([792, 612]) * bl.RASTER_MPP)
    assert w["R"]["floors"] == {} and w["R"]["status"] == "unplaced"  # no scale: left out, never guessed
    assert w["A"]["status"] == "placed" and w["Z"]["status"] == "other_component"


def test_layout_moves_groups_onto_osm_footprints():
    blds = campus()
    blds["R"] = {"ids": ["R"], "floors": [{"id": "R/F1", "mpp": None, "page": [792, 612], "frame": None,
                                           "fp": None, "outline": None, "nbs": []}]}
    cen, origin, comp, _, _, ref, _ = solve(blds)
    box = lambda b, d=(0, 0): [*np.subtract(np.add(WORLD[b], d), np.divide(SIZE[b], 2)),
                               *np.add(np.add(WORLD[b], d), np.divide(SIZE[b], 2))]
    # A is 2 m off in OSM, B and C exact: the median shift ignores A's error
    osm = {"A": box("A", (2, 0)), "B": box("B"), "C": box("C"), "Z": box("Z"), "R": [500, 500, 540, 520]}
    fit = (0.1, np.array([480.0, 490.0]), 0.5, [10, 20, 400, 300])
    w = bl.layout(blds, cen, origin, comp, ref, osm, {"R/F1": fit})
    for b in "BCZ":
        assert np.allclose(w[b]["center"], WORLD[b], atol=1e-6) and w[b]["status"] == "placed"
    assert np.allclose(w["A"]["floors"]["A/F01"][1], (-100.0, -80.0), atol=1e-6)  # page origin follows
    assert np.allclose(w["R"]["center"], (520, 510)) and w["R"]["floors"]["R/F1"] is fit


def test_stairs_place_a_floor_whose_footprint_is_missing():
    """A/F02 has no footprint and a misleading outline; its stairs (201X..) match A/F01's (101X..)."""
    blds = campus()
    f1, f2 = blds["A"]["floors"]
    f2.update(fp=None, outline=bbox("A", (-60.0, -50.0), 0.15, shift=(25.0, 0.0)))
    world = {"01X": (-30.0, -10.0), "02X": (20.0, 15.0), "03Y": (0.0, 0.0)}
    for f, o, m in ((f1, (-100.0, -80.0), 0.25), (f2, (-60.0, -50.0), 0.15)):
        f["order"] = int(f["id"][-1])
        f["stairs"] = {k: list(np.subtract(w, o) / m) for k, w in world.items()}
    cen, origin, *_ = solve(blds)
    assert np.allclose(origin["A/F02"] - cen["A"], (-60.0, -50.0), atol=0.01)  # outline's 25 m pull: weak
    # stairs that disagree on the shift (renumbered: other shafts) tie nothing
    f2["stairs"]["02X"] = list(np.array(f2["stairs"]["02X"]) + 100)
    f2["stairs"]["03Y"] = list(np.array(f2["stairs"]["03Y"]) - 100)
    assert stair_ties([("A", f1), ("A", f2)]) == []


def test_floors_stand_on_the_elevators_they_share():
    """Footprints put A/F02 3 m east of where its elevators are; they are right where both agree."""
    blds = campus()
    f1, f2 = blds["A"]["floors"]
    f2["fp"] = [v + d for v, d in zip(f2["fp"], (-20, 0, -20, 0))]  # 20 pt * 0.15 m
    world = {"01X": (-30.0, -10.0, -28.0, -8.0), "02X": (20.0, 15.0, 22.0, 17.0)}
    for f, o, m in ((f1, (-100.0, -80.0), 0.25), (f2, (-60.0, -50.0), 0.15)):
        f["order"] = int(f["id"][-1])
        f["cars"] = {k: [*np.subtract(w[:2], o) / m, *np.subtract(w[2:], o) / m] for k, w in world.items()}
    gap = lambda o: o["A/F02"] - o["A/F01"]
    want = solve(campus())[1]
    assert np.allclose(gap(solve(blds)[1]), gap(want), atol=0.01)
    by_hand = {"A/F01": {"to": "A/F02", "shift": [0.0, 0.0]}}  # where the solve left A/F01 is wrong: A/F02 does not follow it
    assert np.allclose(solve(blds, manual=by_hand)[1]["A/F02"], solve(blds | {"A": {**blds["A"], "floors": [{**f1, "cars": {}}, f2]}})[1]["A/F02"])
    f2["cars"]["02X"] = [v + 10 for v in f2["cars"]["02X"]]  # the two disagree: as solved
    assert np.hypot(*(gap(solve(blds)[1]) - gap(want))) > 1


def test_ground_outline_places_a_building_with_no_footprint():
    """C has no footprint on any page; its upper floor's outline is 20 m off. Stairs tie the floors,
    so F01's outline must hold the building, not average with F02's (one vote per floor pair)."""
    blds = campus()
    f1, f2 = (floor(f"C/F0{k}", "C", o, m, fp=False) for k, o, m in ((1, (0.0, 40.0), 0.1), (2, (10.0, 30.0), 0.2)))
    f1["outline"], f2["outline"] = bbox("C", (0.0, 40.0), 0.1), bbox("C", (10.0, 30.0), 0.2, shift=(20.0, 0.0))
    world = {"01X": (50.0, 80.0), "02X": (70.0, 100.0), "03Y": (60.0, 90.0)}
    for f, o, m in ((f1, (0.0, 40.0), 0.1), (f2, (10.0, 30.0), 0.2)):
        f["order"] = int(f["id"][-1])
        f["stairs"] = {k: list(np.subtract(w, o) / m) for k, w in world.items()}
    blds["C"]["floors"] = [f1, f2]
    assert sum(t[3] for t in stair_ties([("C", f1), ("C", f2)])) == 1.0
    cen, origin, *_ = solve(blds)
    assert np.allclose(origin["C/F01"] - cen["C"], np.subtract((0.0, 40.0), WORLD["C"]), atol=0.01)
    assert np.allclose(origin["C/F02"] - cen["C"], np.subtract((10.0, 30.0), WORLD["C"]), atol=0.01)


def test_manual_tie_overrides_a_wrong_footprint():
    """A/F02's footprint is drawn 30 m off; a hand-set shift to A/F01 wins, and no other floor moves for it."""
    blds = campus()
    f2 = blds["A"]["floors"][1]
    f2["fp"] = bbox("A", (-60.0, -50.0), 0.15, shift=(30.0, 0.0))
    _, alone, *_ = solve(blds)
    _, origin, *_ = solve(blds, manual={"A/F02": {"to": "A/F01", "shift": [40.0, 30.0]}})
    assert np.allclose(origin["A/F02"] - origin["A/F01"], (40.0, 30.0), atol=1e-6)
    assert all(np.array_equal(origin[f], alone[f]) for f in alone if f != "A/F02")


def test_floor_y_counts_storeys_from_ground_and_takes_overrides(monkeypatch):
    fl = lambda *orders: [{"id": f"X/{o}", "order": o} for o in orders]
    assert bl.floor_y(fl(-1, 1, 1.5, 2)) == {"X/-1": -4.0, "X/1": 0.0, "X/1.5": 2.0, "X/2": 4.0}  # no G1: 01 is ground
    assert bl.floor_y(fl(-1, 0, 1)) == {"X/-1": -4.0, "X/0": 0.0, "X/1": 4.0}  # G1 is ground
    monkeypatch.setattr(bl, "FLOOR_Y", {"X/2": 5.5})
    assert bl.floor_y(fl(1, 2)) == {"X/1": 0.0, "X/2": 5.5}


def test_osm_anchor_ignores_a_plan_stub_missing_in_osm():
    """S's plan has a 10 m canopy stub east of the 40x20 m block; OSM has the block only. The bbox
    centre is 5 m off; the best-overlap shift must land on the block."""
    from shapely.geometry import Polygon, box
    o, mpp = np.array([80.0, 180.0]), 0.1
    block = box(100, 200, 140, 220)  # world truth
    plan = block.union(box(140, 208, 150, 212))
    page = Polygon((np.array(plan.exterior.coords) - o) / mpp)  # true page origin: o
    f = {"id": "S/F01", "mpp": mpp, "page": [792, 612], "frame": None, "fp": list(page.bounds), "outline": None,
         "nbs": [], "order": 1, "shape": page}
    blds = {"S": {"ids": ["S"], "floors": [f]}}
    cen, origin, comp, _, _, ref, _ = solve(blds)
    osm = {"S": list(block.bounds)}
    w = bl.layout(blds, cen, origin, comp, ref, osm)  # bbox centre only
    assert np.hypot(*(w["S"]["floors"]["S/F01"][1] - o)) > 4.9
    w = bl.layout(blds, cen, origin, comp, ref, osm, shapes={"S": block})
    assert np.allclose(w["S"]["floors"]["S/F01"][1], o, atol=0.1)


def test_floor_y_stops_on_a_level_the_parser_could_not_order(monkeypatch):
    floors = [{"id": "X/F01", "order": 1}, {"id": "X/FMezz", "order": 1001}]
    with pytest.raises(SystemExit, match="X/FMezz"):
        bl.floor_y(floors)
    monkeypatch.setattr(bl, "FLOOR_Y", {"X/FMezz": 2.0})  # placed by hand
    assert bl.floor_y(floors) == {"X/F01": 0.0, "X/FMezz": 2.0}


def test_no_floor_is_misplaced_beside_the_next():
    """Where no stair or elevator of a floor has the place of one of the next floor up, no one shift may lay two of them there:
    the page is misplaced, and needs a shift in data/layout_manual.json."""
    placed = json.loads((bl.DATA / "layout.json").read_text())["buildings"]

    def shafts(f, at):
        return [polygon(at, s["polygon"]).buffer(0) for s in f["spaces"] if s["kind"] in ("stair", "elevator") and len(s["polygon"]) > 3]

    def met(lo, hi, dx=0.0, dy=0.0):
        moved = [translate(a, dx, dy) for a in lo]
        return sum(any(a.intersection(b).area > 0.3 * a.union(b).area for b in hi) for a in moved)

    wrong = []
    for b in json.loads((bl.DATA / "campus.json").read_text())["buildings"]:
        at = placed.get(b["id"], {}).get("floors", {})
        floors = sorted((f for f in json.loads((bl.DATA / b["file"]).read_text())["floors"] if f["id"] in at), key=lambda f: f["order"])
        for f, g in zip(floors, floors[1:]):
            lo, hi = shafts(f, at[f["id"]]), shafts(g, at[g["id"]])
            if met(lo, hi):
                continue
            ways = [(c.centroid.x - a.centroid.x, c.centroid.y - a.centroid.y) for a in lo for c in hi]
            if any(math.hypot(*w) < 25 and met(lo, hi, *w) >= 2 for w in ways):
                wrong.append((f["id"], g["id"]))
    assert wrong == []
