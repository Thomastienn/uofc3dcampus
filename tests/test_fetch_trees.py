import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_trees as ft  # noqa: E402


def test_survey_labels_drops_and_adds_by_nearest_top(tmp_path, monkeypatch):
    monkeypatch.setattr(ft, "DATA", tmp_path)
    trees = [[51.078, -114.13, 12.0, "b"], [51.0781, -114.13, 9.0, "b"], [51.0782, -114.13, 7.0, "b"]]
    assert ft.survey([list(t) for t in trees]) == trees  # no survey file: unchanged
    (tmp_path / "tree_survey.json").write_text(json.dumps({
        "kinds": [[51.07801, -114.13, "blue_spruce"], [51.0785, -114.13, "c"]],  # 1 m off the first; 33 m off any
        "drop": [[51.0782, -114.13001]],
        "add": [[51.079, -114.131, 6, "crabapple"]]}))
    assert ft.survey([list(t) for t in trees]) == [
        [51.078, -114.13, 12.0, "blue_spruce"], [51.0781, -114.13, 9.0, "b"], [51.079, -114.131, 6, "crabapple"]]


def test_a_pointed_top_drops_past_the_limit_and_a_dome_does_not():
    z, x = np.mgrid[0:21, 0:21] - 10
    out = np.hypot(z, x)
    spruce, ash = np.clip(12 - 1.5 * out, 0, None), np.clip(12 - 0.1 * out ** 2, 0, None)
    at = np.array([10]), np.array([10])
    assert ft.drop(spruce, *at)[0] > ft.CONIFER > ft.drop(ash, *at)[0]


def test_known_kinds_come_from_the_survey_and_the_city_records_only():
    trees = [[51.078, -114.13, 12.0, "b"], [51.0781, -114.13, 9.0, "c"], [51.0782, -114.13, 7.0, "white_spruce", "T-1"]]
    survey = {"kinds": [[51.07801, -114.13, "blue_spruce"]], "add": []}
    assert ft.known(trees, survey, [{"WAM_ID": "T-1", "GENUS": "PICEA", "SPECIES": "GLAUCA"}]) == {0: "c", 2: "c"}
