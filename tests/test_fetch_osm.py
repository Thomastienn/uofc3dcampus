import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_osm as fo  # noqa: E402


def test_in_core_keeps_fields_drops_university_district():
    assert fo.in_core(51.0769, -114.1407)  # Field 6 floodlight mast, south of 51.0797
    assert not fo.in_core(51.0800, -114.1407)  # University District housing, north of it
    assert not fo.in_core(51.0769, -114.1440)
