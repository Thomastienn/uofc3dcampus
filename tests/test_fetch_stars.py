import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from fetch_stars import ROOT, parse  # noqa: E402

VEGA = "7001  3Alp LyrBD+38 3238 172167 67174 699I  11510  Alp Lyr  183333.1+384126183656.3+384701 67.44 19.24 0.03   0.00 -0.01 -0.0"


def test_parses_a_catalogue_line():
    s = parse(VEGA)
    assert (s["bayer"], s["con"], s["mag"], s["bv"]) == ("Alp", "Lyr", 0.03, 0.0)
    assert s["ra"] == pytest.approx(279.2346, abs=1e-3)
    assert s["dec"] == pytest.approx(38.7836, abs=1e-3)


def test_the_tracked_file_starts_with_the_brightest():
    d = json.loads((ROOT / "data" / "stars.json").read_text())
    assert d["stars"][:3] == [10129, -1672, -146]  # Sirius
    assert 500 < len(d["stars"]) / 4 < 1500
