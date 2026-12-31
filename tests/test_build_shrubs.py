import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_shrubs import leafy, shrubs  # noqa: E402


def test_a_hedge_is_found_and_a_car_a_tree_rim_and_a_lone_cell_are_not():
    canopy, green = np.zeros((30, 30)), np.zeros((30, 30), bool)
    canopy[5, 3:12] = 1.2; green[5, 3:12] = True  # hedge
    canopy[12:14, 3:7] = 1.5  # car: not green
    canopy[20:23, 20:23] = 1.5; canopy[21, 21] = 9; green[20:23, 20:23] = True  # tree
    canopy[25, 5] = 1.0; green[25, 5] = True  # bin
    found = shrubs(canopy, green)
    assert found and all(j == 5 for j, _ in found)
    assert len(found) == 5  # one every other metre


def test_leaves_are_dark_green():
    assert leafy(np.array([[[60, 72, 40]]]) / 255).all()
    assert not leafy(np.array([[[120, 140, 80]], [[60, 60, 62]]]) / 255).any()  # mown lawn, asphalt
