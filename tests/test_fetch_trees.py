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


def test_a_crown_the_tops_leave_bare_is_a_tree_and_its_rim_is_none():
    z, x = np.mgrid[0:60, 0:60]
    dome = lambda row, col: np.clip(10 - 0.35 * np.hypot(z - row, x - col) ** 2, 0, None)
    row = np.maximum.reduce([dome(20, c) for c in (15, 23, 31)])  # three crowns in one canopy, one top found
    crown = lambda c: (20, c, ft.CROWN["b"] * 10)
    assert ft.gaps(row, [crown(c) for c in (15, 23, 31)]) == []
    (r, c, h), = ft.gaps(row, [crown(15), crown(31)])
    assert abs(r - 20) <= 1 and abs(c - 23) <= 1 and 8 < h <= 10


def test_the_tops_of_the_file_give_its_survey_trees_and_gaps_again(tmp_path, monkeypatch):
    monkeypatch.setattr(ft, "DATA", tmp_path)
    monkeypatch.setattr(ft.fetch_city_trees, "read", lambda: [])
    monkeypatch.setattr(ft, "fill", lambda trees: [[51.08 + k / 1000, -114.13, 9.0, "b"] for k in range(len(trees))])
    (tmp_path / "tree_survey.json").write_text(json.dumps({"kinds": [[51.0783, -114.13, "b"]], "drop": [[51.0782, -114.13]], "add": [[51.079, -114.131, 6, "c"]]}))
    monkeypatch.setattr(ft, "rule", lambda trees: ["b"] * len(trees))
    (tmp_path / "tree_kinds.json").write_text(json.dumps({"c": [[51.081, -114.13], [51.078, -114.13], [51.0783, -114.13]], "b": []}))
    (tmp_path / "trees.json").write_text(json.dumps({"trees": [[51.078, -114.13, 12.0, "b"], [51.0783, -114.13, 9.0, "b"], [51.0782, -114.13, 7.0, "b"]]}))
    ft.refill()
    once = json.loads((tmp_path / "trees.json").read_text())
    assert (once["added"], once["gaps"], len(once["trees"])) == (1, 3, 6)
    assert [t[3] for t in once["trees"]] == ["c", "b", "c", "b", "c", "b"]  # a top, one the survey states, its own, the three in the gaps
    ft.refill()
    assert json.loads((tmp_path / "trees.json").read_text()) == once
