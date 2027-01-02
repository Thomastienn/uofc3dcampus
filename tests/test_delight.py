import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import delight  # noqa: E402

LAWN, SHADE, CROWN, ROAD = (120, 118, 88), (25, 46, 38), (40, 62, 27), (130, 133, 118)


def test_a_shadow_takes_the_colour_of_the_sunlit_ground_of_its_kind(monkeypatch):
    """A tower's shadow over a lawn and a road, and a tree, 1 px a metre."""
    photo = np.zeros((200, 200, 3), np.uint8) + np.array(LAWN, np.uint8)
    kind = np.full((200, 200), delight.SOFT, np.uint8)
    photo[:, 120:], kind[:, 120:] = ROAD, delight.PAVED
    photo[60:110, 80:160] = SHADE
    photo[150:170, 30:50] = CROWN
    monkeypatch.setattr(delight, "kinds", lambda *a: kind)
    out = np.asarray(delight.delight(Image.fromarray(photo), 0, 0, 200), int)
    near = lambda at, colour: np.abs(out[at] - colour).max() < 12
    assert near((85, 100), LAWN) and near((85, 140), ROAD)
    assert near((160, 40), CROWN) and near((20, 20), LAWN) and near((20, 180), ROAD)


def test_kinds_knows_a_building_over_a_car_park_a_road_and_grass(tmp_path, monkeypatch):
    import json

    def ring(x0, z0, x1, z1):
        return [[float(delight.build_layout.LAT0 - np.degrees(z / delight.build_layout.EARTH_R)),
                 float(delight.build_layout.LON0 + np.degrees(x / (delight.build_layout.EARTH_R * np.cos(np.radians(delight.build_layout.LAT0)))))]
                for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, z0))]
    els = [{"tags": {"building": "yes"}, "line": ring(20, 20, 40, 40)}, {"tags": {"amenity": "parking"}, "line": ring(10, 10, 60, 60)},
           {"tags": {"highway": "residential"}, "line": ring(0, 80, 99, 80)[:2]}]
    (tmp_path / "osm_all.json").write_text(json.dumps({"elements": els}))
    monkeypatch.setattr(delight.build_layout, "DATA", tmp_path)
    k = delight.kinds((100, 100), 0, 0, 1.0)
    assert k[30, 30] == delight.ROOF and k[50, 50] == delight.PAVED and k[80, 50] == delight.PAVED and k[95, 95] == delight.SOFT
