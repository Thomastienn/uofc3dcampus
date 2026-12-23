import json
import sys
from pathlib import Path

import numpy as np
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_parking as fp  # noqa: E402
import predict  # noqa: E402

LAT, LON = 51.078, -114.13
GROUNDS = box(LON - 0.01, LAT - 0.01, LON + 0.01, LAT + 0.01)
MANUAL = {"names": {"NOR": "North Oval"},
          "kinds": [{"id": "hourly", "label": "Hourly", "detail": "Hourly public parking", "public": "always", "lots": ["Lot 9", "NOR"]},
                    {"id": "flat", "label": "Flat rate", "detail": "Flat", "public": "always", "lots": ["Lot 10", "Lot 64"]},
                    {"id": "annual", "label": "Annual permit", "detail": "Annual", "public": "no", "lots": ["Lot 4", "Lot 10", "Lot 99"]}],
          "rates": [{"kind": "hourly", "text": "$5.50 an hour"}, {"kind": "flat", "lots": ["Lot 10"], "text": "$10.50 a day"},
                    {"kind": "annual", "text": "$130"}, {"kind": "annual", "lots": ["Lot 10"], "text": "$999"}]}


def way(i, name, side, dlat=0.0, **tags):
    """A square OSM parking way `side` metres wide (about: 1e-5 degrees of latitude is 1.11 m)."""
    d = side / 111_195 / 2, side / 69_900 / 2
    ring = [(-1, -1), (-1, 1), (1, 1), (1, -1), (-1, -1)]
    return {"type": "way", "id": i, "tags": {"amenity": "parking", "name": name, **tags},
            "geometry": [{"lat": LAT + dlat + a * d[0], "lon": LON + b * d[1]} for a, b in ring],
            "bounds": {"minlat": LAT + dlat - d[0], "maxlat": LAT + dlat + d[0], "minlon": LON - d[1], "maxlon": LON + d[1]}}


def point(name, dlat=0.0):
    return {"lat": LAT + dlat, "lon": LON, "attrs": {"NAME": name, "DETAILS": None}}


def test_key_joins_the_two_sources_spellings():
    assert fp.key("University of Calgary Lot 09") == fp.key("Lot 9") == "lot 9"
    assert fp.key("University Of Calgary Lot 56") == "lot 56" and fp.key("Lot 3A") == "lot 3a" and fp.key("Lot 10") != fp.key("Lot 1")
    assert fp.key("Art Parkade") == fp.key("Arts Parkade") and fp.key("University of Calgary MacEwan Student Centre Parkade") == fp.key("MSC Parkade")


def test_area_of_ways_and_relations():
    assert abs(fp.area(way(1, "a", 100)) - 10_000) < 200
    assert fp.area({"type": "node", "id": 1, "lat": LAT, "lon": LON}) == 0
    outer, inner = way(1, "a", 100)["geometry"], way(2, "a", 50)["geometry"]
    rel = {"type": "relation", "members": [{"role": "outer", "geometry": outer[:3]}, {"role": "outer", "geometry": outer[2:]}, {"role": "inner", "geometry": inner}]}
    assert abs(fp.area(rel) - 7_500) < 200  # an outer ring in two ways, less the hole


def test_stalls_fact_before_estimate_and_none_for_parkades():
    osm = lambda area, **tags: {"tags": tags, "area": area}  # noqa: E731
    assert fp.stalls([]) is None
    assert fp.stalls([osm(900, capacity="17", **{"capacity:disabled": "2"})]) == {"n": 17, "basis": "osm", "accessible": 2}
    assert fp.stalls([osm(3000, parking="surface")]) == {"n": 100, "basis": "estimate"}
    # one outline of two has a count: the count is not the lot's, so the whole area is estimated
    assert fp.stalls([osm(150, capacity="5"), osm(2850)]) == {"n": 100, "basis": "estimate"}
    assert fp.stalls([osm(60)]) == {"n": 10, "basis": "estimate"}
    assert fp.stalls([osm(3000, parking="multi-storey")]) is None and fp.stalls([osm(0, parking="underground")]) is None
    # grass inside the outline is not parking; the cars seen are a floor
    assert fp.stalls([{"tags": {}, "area": 3000, "green": 900}]) == {"n": 70, "basis": "estimate"}
    assert fp.stalls([osm(3000)], cars=123) == {"n": 130, "basis": "estimate"}


def test_seen_only_when_every_outline_was_counted():
    seen = {"way/1": {"cars": [[0, 0]] * 3}, "way/2": {"cars": [[0, 0]] * 4}}
    assert fp.seen_of([{"id": "way/1"}, {"id": "way/2"}], seen) == {"cars": 7}
    assert fp.seen_of([{"id": "way/1"}, {"id": "way/3"}], seen) is None and fp.seen_of([], seen) is None


def test_kinds_take_the_lots_own_rate_before_the_kinds():
    ks = fp.kinds_of("Lot 10", MANUAL)
    assert [(k["id"], k["public"], k["rate"]) for k in ks] == [("flat", "always", "$10.50 a day"), ("annual", "no", "$999")]
    assert fp.kinds_of("Lot 64", MANUAL)[0]["rate"] is None  # flat rate, but the page gives no amount
    assert fp.kinds_of("Lot 4", MANUAL)[0]["rate"] == "$130" and fp.kinds_of("Lot 1", MANUAL) == []


def test_build_takes_points_then_listed_lots_osm_has_on_campus():
    elements = [way(1, "University of Calgary Lot 09", 60), way(2, "University of Calgary Lot 4", 30, 0.002),
                way(3, "University of Calgary Lot 99", 30, 0.5), way(4, "University of Calgary Lot 8", 30, 0.003)]
    lots = fp.build([point("Lot 9"), point("NOR", 0.001), point("Lot 10", 0.5), point(None)], MANUAL, elements, GROUNDS)
    assert [(l["name"], l["at"]) for l in lots] == [("Lot 4", "osm"), ("Lot 9", "ucalgary"), ("NOR", "ucalgary")]  # off-campus and unlisted lots stay out
    lot4, lot9, nor = lots
    assert lot9["osm"][0]["id"] == "way/1" and lot9["osm"][0]["tags"]["name"] == "University of Calgary Lot 09" and lot9["stalls"] == {"n": 120, "basis": "estimate"}
    assert nor["label"] == "North Oval" and nor["osm"] == [] and nor["stalls"] is None and nor["kinds"][0]["rate"] == "$5.50 an hour"
    assert lot9["seen"] is None and lot9["osm"][0]["green"] == 0
    assert lot4["attrs"] is None and abs(lot4["lat"] - (LAT + 0.002)) < 1e-9 and lot4["z"] < lot9["z"]  # north is -z


def test_build_takes_off_grass_and_counts_seen_cars():
    lot = way(1, "University of Calgary Lot 09", 60)
    greens = fp.shape(way(9, "grass", 30))
    seen = {"way/1": {"cars": [[0, 0]] * 115}}
    lot9, = fp.build([point("Lot 9")], MANUAL, [lot], GROUNDS, greens, seen)
    assert abs(lot9["osm"][0]["green"] - 900) < 20 and lot9["seen"] == {"cars": 115} and lot9["stalls"] == {"n": 120, "basis": "estimate"}


def test_green_takes_a_tree_row_as_a_strip_and_a_lone_tree_as_nothing():
    row = {"type": "way", "tags": {"natural": "tree_row"}, "geometry": [{"lat": LAT, "lon": LON}, {"lat": LAT + 100 / 111_195, "lon": LON}]}
    assert abs(fp.green(row).area - 100 * fp.TREE_ROW_M) < 5
    assert abs(fp.green(way(1, "grass", 30, natural="scrub")).area - 900) < 20
    assert fp.green({"type": "node", "tags": {"natural": "tree"}, "lat": LAT, "lon": LON}).area == 0


def test_build_keeps_each_photos_count_and_what_day_it_shows():
    def doc(year, cars):
        return {"photo": {"taken": [f"{year}-07-01"], "campus": None}, "lots": {"way/1": {"cars": [[0, 0]] * cars}}, "credits": []}
    photos = [doc("2023", 40), doc("2024", 60), doc("2026", 100)]
    lot9, = fp.build([point("Lot 9")], MANUAL, [way(1, "University of Calgary Lot 09", 60)], GROUNDS, seen=photos[-1]["lots"], photos=photos)
    assert lot9["photos"] == {"2023": 40, "2024": 60, "2026": 100}
    assert lot9["expect"] == {"summer": 0.42, "term": 0.83, "exams": 0.62} and lot9["seen"] == {"cars": 100}  # of 120 stalls
    assert [(p["year"], p["when"], p["guess"]) for p in fp.photo_list(photos)] == [("2023", "summer", True), ("2024", "summer", False), ("2026", "term", False)]


def test_no_fitted_estimate_of_stalls_beats_the_constant_on_lots_osm_has_a_count_for():
    """Each lot guessed from the others. Only lots as large as those estimated in data/parking.json (490 m2 and up)."""
    lots = {}
    for e in json.loads((fp.DATA / "osm_all.json").read_text())["elements"]:
        t = e["tags"]
        if t.get("amenity") == "parking" and t.get("capacity", "").isdigit() and t.get("parking", "surface") in ("surface", "street_side"):
            points = lambda line: [{"lat": lat, "lon": lon} for lat, lon in line]  # noqa: E731
            s = fp.shape({"type": "way" if "line" in e else "relation" if "members" in e else "node", "geometry": points(e.get("line", [])),
                          "members": [{**m, "geometry": points(m["line"])} for m in e.get("members", []) if "line" in m]})
            if s.area >= 490:
                lots[e["osm"]] = s.area, s.length, int(t["capacity"])
    area, edge, count = np.array(list(lots.values()), float).T
    half = edge / 4
    size = np.log(area)
    width = np.log(area / (half + np.sqrt(np.maximum(half ** 2 - area, 0))))  # of the rectangle with this area and outline
    per = np.log(area / count)

    def fitted(*numbers):
        x = np.stack([np.ones(len(per)), *numbers], 1)
        others = [np.arange(len(per)) != i for i in range(len(per))]
        return np.array([x[i] @ np.linalg.lstsq(x[o], per[o])[0] for i, o in enumerate(others)])
    median = np.array([np.median(np.delete(per, i)) for i in range(len(per))])
    used = abs(np.log([fp.stalls([{"tags": {}, "area": a}])["n"] for a in area]) - np.log(count))
    assert len(lots) >= 10 and used.mean() < 0.25  # off by a factor of 1.3 on average
    for name, guess in {"median": median, "power law": fitted(size), "power law and width": fitted(size, width)}.items():
        gain = predict.better(used, abs(per - guess), list(lots))
        print(f"{len(lots)} lots, {name}: {used.mean():.3f} now, {abs(per - guess).mean():.3f} fitted, gain {gain}")
        assert gain[1] <= 0, name
