import io
import json
import re
import sys
import types
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_osm as fo  # noqa: E402


def test_in_core_keeps_fields_drops_university_district():
    assert fo.in_core(51.0769, -114.1407)  # Field 6 floodlight mast, south of 51.0797
    assert not fo.in_core(51.0800, -114.1407)  # University District housing, north of it
    assert not fo.in_core(51.0769, -114.1440)


@pytest.mark.parametrize("answer", [{"elements": [], "remark": "runtime error: Query timed out in \"query\" at line 1 after 61 seconds."},
                                    {"elements": [{"type": "node", "id": 1}], "remark": "runtime error: Query run out of memory"}, {"elements": []}])
def test_overpass_raises_on_remark_or_nothing(monkeypatch, answer):
    monkeypatch.setattr(fo.urllib.request, "urlopen", lambda *a, **k: io.BytesIO(json.dumps(answer).encode()))
    with pytest.raises(RuntimeError, match=re.escape(answer.get("remark", "no elements"))):
        fo.overpass("node(1);")


def test_overpass_asks_again_when_the_network_drops(monkeypatch):
    answers = [fo.urllib.error.URLError("Network is unreachable"), ConnectionResetError(), io.BytesIO(b'{"elements": [{"id": 1}]}')]

    def urlopen(*a, **k):
        answer = answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        return answer

    monkeypatch.setattr(fo.urllib.request, "urlopen", urlopen)
    monkeypatch.setattr(fo.time, "sleep", lambda s: None)
    assert fo.overpass("node(1);") == [{"id": 1}]


def test_paths_keeps_every_tag(monkeypatch, tmp_path):
    (tmp_path / "data").mkdir()
    (tmp_path / "data/osm.json").write_text('{"buildings": {"A": {"ring": [[51.0, -114.0], [51.0, -114.1]]}}}')
    tags = {"highway": "steps", "indoor": "no", "surface": "concrete", "step_count": "12", "handrail": "yes"}
    way = {"type": "way", "id": 7, "nodes": [1, 2], "tags": tags, "geometry": [{"lat": 51.0, "lon": -114.0}, {"lat": 51.1, "lon": -114.1}]}
    monkeypatch.setattr(fo, "ROOT", tmp_path)
    monkeypatch.setattr(fo, "overpass", lambda q: [way])
    monkeypatch.setitem(sys.modules, "osm_decks", types.SimpleNamespace(deck=lambda ways: None))
    fo.paths()
    assert json.loads((tmp_path / "data/osm_paths.json").read_text())["ways"] == [
        {"id": 7, "highway": "steps", "indoor": "no", "nodes": [1, 2], "ring": [[51.0, -114.0], [51.1, -114.1]], "tags": tags}]


def test_stitch_joins_ways_by_their_ends_and_drops_an_open_one():
    a, b, c, d = [0, 0], [0, 1], [1, 1], [1, 0]
    ring, = fo.stitch([[a, b, c], [a, d, c]])  # the second way runs the other way round
    assert ring[0] == ring[-1] and sorted(ring[:-1]) == [a, b, d, c]
    assert fo.stitch([[a, b, c, a]]) == [[a, b, c, a]]
    assert fo.stitch([[a, b], [b, c]]) == []
