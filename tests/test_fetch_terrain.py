import sys
from pathlib import Path

import numpy as np
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_terrain as ft  # noqa: E402


def test_pads_nearest_footprint_wins_and_low_ground_keeps():
    # a row of grid points every PAD / 2 m; footprint A (base 5) over x 0..2 s, B (base 1) over x 3..5 s
    s = ft.PAD / 2
    gx = np.arange(-4, 13) * s
    gz, cells = np.zeros_like(gx), np.zeros_like(gx)
    near = {"A": box(0, -1, 2 * s, 1), "B": box(3 * s, -1, 5 * s, 1)}
    out = ft.pads(cells, gx, gz, near, {"A": 5.0, "B": 1.0}, set())
    assert out.tolist() == [0, 0, 5, 5, 5, 5, 5, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0]  # A's side within B's pad: A, not B's lower base
    # B measured, the ground under it a storey down: kept, and A does not claim B's side either
    cells[gx > 2.5 * s] = -3.0
    out = ft.pads(cells, gx, gz, near, {"A": 5.0, "B": 1.0}, {"B"})
    assert out.tolist() == [0, 0, 5, 5, 5, 5, 5, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3]


def test_fill_raises_only_the_pit():
    h = np.full((200, 200), 100.0)
    h[50:60, 50:60] = 95.0  # dig
    h[70, 70] = 105.0  # higher ground stays
    old = ft.FILLS
    ft.FILLS = {"X": ((40, 40, 80, 80), -1.0)}
    try:
        out = ft.fill(h, 0, 0, 100.0)
    finally:
        ft.FILLS = old
    assert out[55, 55] == 99.0 and out[70, 70] == 105.0 and out[10, 10] == 100.0 and h[55, 55] == 95.0
