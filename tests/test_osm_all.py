"""data/osm_all.json keeps all OpenStreetMap gives (scripts/osm_all.py)."""

import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import osm_all  # noqa: E402

META = {"timestamp": "2026-08-25T01:02:03Z", "version": 3, "user": "someone", "uid": 1, "changeset": 2}


def test_row_keeps_every_tag_and_shape_but_not_the_mapper():
    tags = {"highway": "steps", "handrail": "yes", "never:seen": "x"}
    way = {"type": "way", "id": 7, "nodes": [1, 2], "geometry": [{"lat": 51.0, "lon": -114.0}, None], "bounds": {}, "tags": tags, **META}
    assert osm_all.row(way) == {"osm": "w7", "line": [[51.0, -114.0], None], "nodes": [1, 2], "tags": tags, "edited": "2026-08-25", "v": 3}
    member = {"type": "node", "ref": 1, "role": "via", "lat": 51.0, "lon": -114.0}
    rel = {"type": "relation", "id": 8, "members": [member], "tags": {"type": "restriction"}, **META}
    assert osm_all.row(rel)["members"] == [{"osm": "n1", "role": "via", "at": [51.0, -114.0]}]


def test_row_refuses_a_field_it_would_drop():
    with pytest.raises(ValueError, match="n1|node/1"):
        osm_all.row({"type": "node", "id": 1, "lat": 51.0, "lon": -114.0, "tags": {}, "new_field": 1, **META})


def test_file_has_every_feature_the_other_osm_files_have():
    """A main campus feature of a narrower file is in osm_all.json, with no tag less, but for the few edited between the two reads."""
    every = {r["osm"]: r["tags"] for r in json.loads(osm_all.FILE.read_text())["elements"]}
    pois = json.loads((ROOT / "data" / "osm_pois.json").read_text())["pois"]
    other = [p["osm"] for p in pois if not p["tags"].items() <= every.get(p["osm"], {}).items()]
    assert len(other) <= len(pois) * 0.1, other
