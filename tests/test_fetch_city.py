import math
import sys
from pathlib import Path

import numpy as np
from shapely.geometry import Polygon, box

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_city_buildings as fb  # noqa: E402
import fetch_city_land as fl  # noqa: E402


def test_an_l_shape_is_cut_into_parts_that_fill_their_boxes_and_a_plain_box_is_not():
    shape = Polygon([(0, 0), (60, 0), (60, 20), (20, 20), (20, 60), (0, 60)])
    parts = fb.pieces(shape)
    assert len(parts) >= 2
    assert all(fb.boxed(p)[4] >= fb.FULL for p in parts)
    assert math.isclose(sum(p.area for p in parts), shape.area, rel_tol=0.01)
    assert len(fb.pieces(box(0, 0, 60, 20))) == 1


def building(w, d, eaves, ridge):
    """A gable roof w by d m over flat ground at 1000 m, as the City writes one: each face's edges as lines, in degrees."""
    def at(x, y, z):
        return f"{fb.LON0 + x / (fb.K * math.cos(math.radians(fb.LAT0)))} {fb.LAT0 + y / fb.K} {1000 + z}"
    halves = [[(0, 0, eaves), (w, 0, eaves), (w, d / 2, ridge), (0, d / 2, ridge)], [(0, d / 2, ridge), (w, d / 2, ridge), (w, d, eaves), (0, d, eaves)]]
    faces = ["MULTILINESTRING Z (" + ", ".join(f"({at(*a)}, {at(*b)})" for a, b in zip(h, h[1:] + h[:1])) + ")" for h in halves]
    return {"grd_elev_min_z": "1000", "polygon": f"GEOMETRYCOLLECTION Z ({', '.join(faces)})"}


def test_a_house_keeps_its_size_eaves_and_pitch_and_a_large_roof_is_flat():
    [(x, z, long, short, eaves, _, pitch)] = fb.boxes(building(14, 9, 3, 5))
    assert np.allclose([x, z, long, short, eaves, pitch], [7, -4.5, 14, 9, 3, 2], atol=0.2)
    [(*_, tall, _, pitch)] = fb.boxes(building(60, 30, 8, 10))
    assert pitch == 0 and abs(tall - 9) < 0.2


def test_a_rough_crown_is_a_tree_and_a_smooth_block_is_not(monkeypatch):
    n = fl.TILE + 2 * fl.PAD
    chm = np.zeros((n, n), "float32")
    r, c = fl.PAD + 20, fl.PAD + 30
    chm[r - 1:r + 2, c - 1:c + 2] = [[3, 6, 3], [6, 9, 6], [3, 6, 3]]
    chm[fl.PAD + 50:fl.PAD + 100, fl.PAD + 50:fl.PAD + 100] = 8  # a roof the mask missed
    monkeypatch.setattr(fl, "tile", lambda at: (None, chm))
    monkeypatch.setattr(fl, "roofs", lambda x0, z0, size: np.zeros((size, size), bool))
    got = fl.tops((0, 0))
    assert np.allclose(got[:, :3], [[fl.RECT[0] + 30.5 * fl.CELL, fl.RECT[1] + 20.5 * fl.CELL, 9]])
