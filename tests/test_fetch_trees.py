import json
import sys
from pathlib import Path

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
