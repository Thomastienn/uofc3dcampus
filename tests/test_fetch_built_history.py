import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_history import build  # noqa: E402
from fetch_built_history import area, facts  # noqa: E402

PAGE = """<div id="building-details"> <div class="col"><p><strong>Construction start: </strong>October 1959</p><p><strong>Construction end: </strong>January 1965</p>
<p><strong>Size: </strong>14,558 m&#178;</p> <p><strong>Cost: </strong></p> </div>  </div> </div><p><strong>Not: </strong>a fact</p>"""


def test_only_the_box_is_read_and_an_empty_field_is_left_out():
    assert facts(PAGE) == {"Construction start": "October 1959", "Construction end": "January 1965", "Size": "14,558 m²"}


def test_sizes_in_every_unit_the_pages_use():
    assert [area(s) for s in ("14,558 m²", "4,026 gsm", "121,800 gsf", "234,000 ft²", "17,704.82 m²", "large", None)] == [14558, 4026, 11316, 21739, 17705, None, None]


def test_two_sources_that_disagree_are_both_shown():
    history = {"pages": [{"slug": "science-a", "codes": ["SA"], "facts": facts(PAGE)}, {"slug": "gone-hall", "codes": [], "facts": {}}]}
    manual = {"areaNotes": {}, "differs": {"SA": ["completion"]}, "leed": [], "told": {"gone-hall": [{"places": ["campus"], "key": "gone", "label": "Gone", "value": "Torn down"}]}}
    out = build(history, manual, {"SA": {"completion": {"dates": ["January 1960"]}}})
    said = {f["key"]: f["value"] for f in out["SA"]}
    assert said["built"] == "October 1959 to January 1965" and said["built-facilities"] == "January 1960"
    assert out["campus"][0]["sources"] == ["bh-gone-hall"]
