import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_city_trees as fc  # noqa: E402


def rec(genus, species=None, cultivar=None, sub="D", lat=51.078, lon=-114.13, wam="T-1", typ="TREE"):
    return {"GENUS": genus, "SPECIES": species, "CULTIVAR": cultivar, "ASSET_SUBTYPE": sub, "ASSET_TYPE": typ,
            "lat": lat, "lon": lon, "WAM_ID": wam}


def test_kind_maps_species_to_models_and_the_rest_to_their_group():
    assert fc.kind(rec("PICEA", "PUNGENS", "GLAUCA", "E")) == "blue_spruce"
    assert fc.kind(rec("FRAXINUS", "PENNSYLVANICA", "RUGBY")) == "green_ash"
    assert fc.kind(rec("POPULUS")) == "balsam_poplar"  # "POPLAR SPECIES": the genus-wide model
    assert fc.kind(rec("POPULUS", "TREMULA", "ERECTA")) == "columnar_aspen"
    assert fc.kind(rec("POPULUS", "TREMULA")) == "b"  # no model for plain European aspen, not a poplar either
    assert fc.kind(rec("PRUNUS", "VIRGINIANA")) == "b"  # only the purple Schubert has a model
    assert fc.kind(rec("PINUS", "MUGO", sub="E")) == "c"
    assert fc.kind(rec(None, sub=None)) is None
    models = {v["kind"] for v in json.loads((fc.ROOT / "models/_trees/variants.json").read_text())}
    assert {k for _, k in fc.KINDS if k} <= models and fc.CONIFERS <= models


def test_apply_labels_the_nearest_top_within_snap_and_marks_it():
    trees = [[51.078, -114.13, 12.0, "c"], [51.0781, -114.13, 9.0, "b"], [51.0783, -114.13, 7.0, "scots_pine"],
             [51.079, -114.13, 8.0, "b"]]
    city = [rec("FRAXINUS", "PENNSYLVANICA", lat=51.07802, wam="T-far"),  # 2.2 m off the first top
            rec("ULMUS", "AMERICANA", lat=51.07801, wam="T-near"),  # 1.1 m off it: nearer, wins the top
            rec("ULMUS", "PUMILA", lat=51.07811, wam="T-group"),  # no model: the record's group
            rec("PICEA", "GLAUCA", sub="E", lat=51.0783, wam="T-survey"),  # the survey named this top: left alone
            rec("PICEA", "GLAUCA", sub="E", lat=51.07895, wam="T-off"),  # 5.6 m off the last top
            rec("MALUS", lat=51.079, wam="T-stump", typ="STUMP")]
    out = fc.apply(trees, city)
    assert out == [[51.078, -114.13, 12.0, "american_elm", "T-near"], [51.0781, -114.13, 9.0, "b", "T-group"],
                   [51.0783, -114.13, 7.0, "scots_pine"], [51.079, -114.13, 8.0, "b"]]
    assert trees[0] == [51.078, -114.13, 12.0, "c"]  # input untouched
    assert fc.apply(out, city) == out  # a re-run gives the same rows
    assert fc.apply(out, []) == [[51.078, -114.13, 12.0, "b"], [51.0781, -114.13, 9.0, "b"], *trees[2:]]  # labels go with the records
