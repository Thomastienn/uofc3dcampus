import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_bookable as fb  # noqa: E402


def test_a_week_with_no_opening_stops_the_run_instead_of_losing_the_hidden_groups():
    assert fb.hidden([{"itemId": 3}, {"itemId": 1}, {"itemId": 3}, {"itemId": 2}], {1: {}}, 1035) == [2, 3]
    with pytest.raises(AssertionError, match="1035"):
        fb.hidden([], {1: {}}, 1035)
