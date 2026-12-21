import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_map_layers as ml  # noqa: E402


def test_clean_attrs_drops_editor_tracking_only():
    attrs = {"OBJECTID": 1, "Door_Type": "Push", "Creator": "a", "Editor": "b", "CreationDate": 1, "EditDate": 2,
             "CREATE_ID": "c", "CREATE_DT_UTC": 3, "MOD_ID": "d", "MOD_DT_UTC": 4, "last_user": "e",
             "Review_Date": 5, "Movability": "Fixed", "Mounting": "Ground", "Description": None}
    assert ml.clean_attrs(attrs, {"last_user"}) == {
        "OBJECTID": 1, "Door_Type": "Push", "Review_Date": 5, "Movability": "Fixed", "Mounting": "Ground", "Description": None}


def test_all_pages_follows_exceeded_transfer_limit():
    rows, asked = list(range(5)), []

    def page(offset):
        asked.append(offset)
        return {"features": rows[offset:offset + 2], "exceededTransferLimit": offset + 2 < len(rows)}

    assert ml.all_pages(page) == rows and asked == [0, 2, 4]
    assert ml.all_pages(lambda offset: {"features": []}) == []
    assert ml.all_pages(lambda offset: {"features": [], "exceededTransferLimit": True}) == []  # no endless loop


def test_parts_reads_points_paths_rings_and_empty():
    assert ml.parts({"x": -114.1, "y": 51.0}) == [[(51.0, -114.1)]]
    assert ml.parts({"paths": [[[-114.1, 51.0], [-114.2, 51.1, 0]], [[-114.3, 51.2], [-114.4, 51.3]]]}) == [
        [(51.0, -114.1), (51.1, -114.2)], [(51.2, -114.3), (51.3, -114.4)]]
    assert ml.parts({"rings": [[[-114.1, 51.0], [-114.2, 51.1], [-114.1, 51.0]]]})[0][1] == (51.1, -114.2)
    assert ml.parts(None) == [] and ml.parts({"x": "NaN", "y": "NaN"}) == [] and ml.parts({"paths": []}) == []


def test_terms_and_restriction():
    assert ml.plain("<DIV><P>a &amp;  b</P></DIV>") == "a & b" and ml.plain("") is None and ml.plain(None) is None
    assert ml.terms_of({"copyrightText": ""}, {}) is None
    assert ml.terms_of({"copyrightText": "City"}, {"licenseInfo": "<p>as is</p>"}) == "City\nas is"
    assert ml.terms_of({"copyrightText": "City"}, {"licenseInfo": "City"}) == "City"
    assert ml.RESTRICTED.search("shall not be reproduced, reused, modified, or shared without permission.")
    assert ml.RESTRICTED.search("All rights reserved. No part ...")
    assert not ml.RESTRICTED.search('The City of Calgary. The data is provided on an "as is" basis')


def test_codes_of_reads_coded_value_domains():
    fields = [{"name": "OBJECTID", "domain": None}, {"name": "Width", "domain": {"type": "range", "range": [0, 9]}},
              {"name": "Door_Type", "domain": {"type": "codedValue", "codedValues": [{"name": "Automatic Door", "code": 1}]}}]
    assert ml.codes_of({"fields": fields}) == {"Door_Type": {"1": "Automatic Door"}}


def test_a_failed_layer_leaves_the_old_files(monkeypatch, tmp_path):
    (tmp_path / "campus.json").write_text('{"buildings": []}')
    (tmp_path / "map_layers.json").write_text("old")

    def fetch_layer(url, near, shapes):
        if "/bench/" in url:
            raise RuntimeError("503")
        return {"terms": None, "features": []}, None, 0, 0

    monkeypatch.setattr(ml, "DATA", tmp_path)
    monkeypatch.setattr(ml, "footprints", lambda buildings: {})
    monkeypatch.setattr(ml, "overpass", lambda q: [{"geometry": [{"lat": 0, "lon": 0}, {"lat": 0, "lon": 1}, {"lat": 1, "lon": 1}]}])
    monkeypatch.setattr(ml, "fetch_layer", fetch_layer)
    with pytest.raises(SystemExit, match="benches"):
        ml.main()
    assert (tmp_path / "map_layers.json").read_text() == "old" and not (tmp_path / "ref").exists()
