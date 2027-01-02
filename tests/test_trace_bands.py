import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import trace_bands as tb  # noqa: E402


def unrun(digits):
    """What slabRows of viewer/src/life/nature/ground/bands.ts reads."""
    return [i % 2 for i, d in enumerate(digits) for _ in range(int(d, 36))]


def test_runs_read_back_as_the_rows_they_were():
    for rows in ([0, 0, 1, 0], [1, 1, 1], [0] * 35 + [1], [0] * 36 + [1] * 80 + [0]):
        assert unrun(tb.runs(rows)) == rows


def test_the_seam_is_where_the_rows_change():
    rows, sun = np.arange(200) // 6 % 2, np.ones((200, 66))
    dark = np.repeat(rows[:, None], 66, 1).astype(float)
    dark[:, 33:] = 1 - dark[:, 33:]
    assert tb.seams(dark, sun) == [33]


def test_a_row_or_two_unseen_goes_on_and_more_is_a_guess():
    seen = [0.0, 0.0, 1.0, np.nan, 1.0, 0.0] + [np.nan] * 5 + [1.0]
    rows, guessed = tb.column(np.array(seen), 0)
    assert rows[:6] == [0, 0, 1, 1, 1, 0] and rows[-1] == 1 and guessed == [[6, 10]]


def test_a_dark_stretch_too_thick_for_a_band_is_no_band():
    rows, guessed = tb.column(np.array([0.0] * 3 + [1.0] * (tb.THICKEST + 1) + [0.0]), 0)
    assert guessed == [[3, 3 + tb.THICKEST]]
