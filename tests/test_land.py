import json
import sys
from pathlib import Path

import numpy as np
import pytest
from shapely.geometry import Point, box, mapping

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_land as b  # noqa: E402
import fetch_hard_surface as h  # noqa: E402
import fetch_landsat as f  # noqa: E402
import land_area  # noqa: E402

RECORDS = land_area.DATA / "records"


def square(lon, lat, size=0.001):
    return mapping(box(lon, lat, lon + size, lat + size))


def test_the_same_surface_keeps_its_group_when_the_survey_renames_it():
    for old, new, group in [("Building Structures", "Buildings", "buildings"), ("Pavement", "Paved Areas Or Paved Parking Lots", "paving"),
                            ("Paved & Concrete Parking Pad", "Concrete Pad", "paving"), ("Roads", "Roads_Paved", "roads"),
                            ("Gravel", "Roads_Gravel or Gravel Areas", "gravel"), ("Pathways_Trails", "Pathway Steps", "paths")]:
        assert h.group(old) == h.group(new) == group
    with pytest.raises(StopIteration):
        h.group("Moon Dust")


def test_campus_is_the_parcels_with_a_building_on_them_but_not_the_research_park():
    rows = [{"roll_number": "1", "multipolygon": square(-114.130, 51.078)}, {"roll_number": "2", "multipolygon": square(-114.128, 51.078)},
            {"roll_number": "3", "multipolygon": square(-114.126, 51.078), "land_use_designation": "S-URP"}]
    on = lambda lon: land_area.metres(Point(lon, 51.0785).buffer(1e-6)).centroid  # noqa: E731
    outline = land_area.metres(box(-114.14, 51.07, -114.12, 51.09))
    assert [r["roll_number"] for r in h.campus_parcels(rows, [on(-114.1295), on(-114.1255)], outline)] == ["1"]


def test_hard_ground_is_cut_to_campus_and_overlaps_count_once():
    campus = land_area.metres(box(-114.130, 51.078, -114.129, 51.079))
    row = {"surface_type": "Pavement", "surface_desc": "Concrete Pad", "the_geom": square(-114.1295, 51.078)}
    records, totals, hard, roads = h.measure([row, row, {**row, "the_geom": square(-114.0, 51.0)}], {"campus": campus})
    assert len(records) == 2 and records[0]["surface_desc"] == "Concrete Pad" and "the_geom" not in records[0]
    assert totals["campus"]["all"] == totals["campus"]["paving"] == pytest.approx(campus.area / 2, rel=0.01)
    assert hard.area == pytest.approx(campus.area / 2, rel=0.01) and roads.is_empty


def item(day, cloud, platform="landsat-7"):
    return {"id": day, "properties": {"datetime": day, "platform": platform, "eo:cloud_cover": cloud}}


def test_clearest_pictures_are_tried_first_up_to_a_limit():
    summer = [item(f"2001-07-{d:02}", 50 - d) for d in range(1, 21)]
    kept, rejected = f.choose(summer, lambda i: 1.0)
    assert [i["id"] for i in kept] == ["2001-07-20", "2001-07-19", "2001-07-18"] and not rejected
    kept, rejected = f.choose(summer, lambda i: 0.5)
    assert not kept and len(rejected) == f.TRIES


def test_a_clouded_pixel_does_not_count():
    n = 60
    z = {"epsg": 32611, "campus_transform": [30, 0, 700000, 0, -30, 5665000], "campus_qa_pixel": np.zeros((n, n), "uint16"),
         "campus_red": np.full((n, n), 10000, "uint16"), "campus_nir08": np.full((n, n), 20000, "uint16")}
    z["campus_qa_pixel"][:, 30:] = 0b1000  # cloud
    z["campus_nir08"][:, 30:] = 10000
    from rasterio.warp import transform_geom
    from shapely.geometry import shape
    area = shape(transform_geom("EPSG:32611", "EPSG:4326", mapping(box(700000, 5665000 - 1800, 701800, 5665000))))
    pixels, clear, ndvi = f.greenness(z, "campus", area)
    assert clear == pytest.approx(0.5, abs=0.02) and ndvi == pytest.approx((0.35 - 0.075) / (0.35 + 0.075), abs=1e-3)


def test_sensors_are_brought_level_and_a_summer_without_a_picture_stays_a_gap():
    pics = [{"date": f"{y}-07-05", "sensor": s, "areas": {"campus": [10, c, v]}} for y, s, c, v in
            [(2000, "TM", 1, 0.40), (2000, "ETM", 1, 0.42), (2001, "TM", 0.5, 0.9), (2013, "ETM", 1, 0.40), (2013, "OLI", 1, 0.43)]]
    seen = b.by_sensor(pics, "campus")
    assert b.yearly(seen, b.shifts(seen)) == {2000: pytest.approx(0.45), 2013: pytest.approx(0.43)}


def test_campus_holds_the_west_buildings_and_not_the_hospital():
    centres = {k: Point(v["center"]) for k, v in json.loads((land_area.DATA / "layout.json").read_text())["buildings"].items() if v.get("center")}
    campus = land_area.metres(land_area.areas()["campus"])
    assert all(campus.contains(centres[c]) for c in ("ST", "KNA", "GS", "CDC", "PP", "MF"))
    assert not campus.intersects(land_area.metres(land_area.polygon(land_area.elements()["w4814073"])).buffer(-20))


def test_the_committed_file_is_what_the_records_give():
    green, _ = b.greenness(json.loads((RECORDS / "landsat_greenness.json").read_text()))
    hard, _ = b.hard_surface(json.loads((RECORDS / "city_impervious.json").read_text()))
    doc = json.loads((land_area.DATA / "findings" / "land.json").read_text())
    assert json.loads(json.dumps(green + hard)) == doc["places"]["campus"]
    found = {x["key"]: x for x in doc["places"]["campus"]}
    assert 2014 not in dict(found["hard-surface"]["series"][0]["points"])
    assert not {1986, 1991, 1997} & set(dict(found["summer-greenness"]["series"][0]["points"]))
