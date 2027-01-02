import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from trace_tree_kinds import look, told  # noqa: E402


def test_a_look_tells_the_light_and_how_the_canopy_falls_away():
    photo = np.full((13, 13, 3), (40, 80, 40), np.float32)
    photo[:, 7:] *= 2  # its sunny side
    z, x = np.mgrid[0:21, 0:21] - 10
    spruce, ash = (np.clip(12 - k * np.hypot(z, x), 0, None) for k in (1.5, 0.1))
    (a, b) = (look(photo, c, 10, 10, 12, 6) for c in (spruce, ash))
    assert len(a) == len(b) and np.isfinite(a + b).all()
    assert a[:12] == b[:12] and a[2] == pytest.approx(0.5, abs=0.01)  # one photo: half of its light is green
    assert all(p > q for p, q in zip(a[12:], b[12:]))  # a spruce falls away faster


def test_only_a_sure_look_that_the_rule_does_not_share_counts():
    sure, rule = [0.9, 0.9, 0.6, 0.1, 0.1], [False, True, False, True, False]
    assert told(sure, rule, [True] * 5) == [True, None, None, False, None]
    assert told([0.9, 0.75, 0.1], [False] * 3, [False] * 3) == [True, None, None]  # between the tops: surer, and conifers alone
