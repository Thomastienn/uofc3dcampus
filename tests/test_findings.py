import copy
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from findings import check, problems  # noqa: E402

GOOD = {
    "sources": {"s": {"name": "S", "url": "https://example.org", "licence": None, "read": "2026-12-21", "made": "2018/19"}},
    "methods": {"m": {"formula": "a / b", "check": None, "wrongIf": "b is out of date"}},
    "places": {"ST": [{"key": "k", "label": "K", "value": 3, "mark": "guess", "method": "m", "sources": ["s"]}], "ST 140": [], "campus": []},
    "spots": [{"id": "a", "kind": "aed", "name": "AED", "building": "ST", "findings": []}],
}


def broken(change):
    doc = copy.deepcopy(GOOD)
    change(doc)
    return problems(doc, {"ST"})


def test_a_good_file_passes():
    assert broken(lambda d: None) == []


def test_every_value_has_a_source_a_mark_and_for_a_guess_a_method():
    f = lambda d: d["places"]["ST"][0]  # noqa: E731
    assert broken(lambda d: f(d).update(sources=[]))
    assert broken(lambda d: f(d).update(sources=["gone"]))
    assert broken(lambda d: f(d).update(mark="maybe"))
    assert broken(lambda d: f(d).pop("method"))
    assert broken(lambda d: f(d).update(value=None))
    assert broken(lambda d: f(d).update(mark="unknown"))
    assert broken(lambda d: f(d).update(series=[{"points": [[2001, 1], [2000, 2]]}]))


def test_places_and_spots_exist():
    assert broken(lambda d: d["places"].update(ZZ=[]))
    assert broken(lambda d: d["places"].update({"somewhere": []}))
    assert broken(lambda d: d["spots"][0].pop("building"))
    assert broken(lambda d: d["spots"].append(d["spots"][0]))


def test_committed_files_are_sound():
    assert check() == []
