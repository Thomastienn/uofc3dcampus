import io
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_surroundings as fs  # noqa: E402


def test_a_timed_out_answer_is_asked_again_and_not_cached(monkeypatch, tmp_path):
    answers = [{"elements": [{"id": 1}], "remark": "runtime error: Query timed out"}, {"elements": [{"id": 1}, {"id": 2}]}]
    monkeypatch.setattr(fs, "LOCAL", tmp_path)
    monkeypatch.setattr(fs.time, "sleep", lambda s: None)
    monkeypatch.setattr(fs.urllib.request, "urlopen", lambda *a, **k: io.BytesIO(json.dumps(answers.pop(0)).encode()))
    assert len(fs.fetch_osm(51.0, -114.2, 51.1, -114.1)["elements"]) == 2
    assert len(json.loads((tmp_path / "surroundings_osm.json").read_text())["elements"]) == 2
