import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_dining as fd  # noqa: E402
import fetch_hours as fh  # noqa: E402


def row(regular, place="AB - Arts Building", door=None, **more):
    return {"site": "Main", "place": place, "door": door, "regular": regular, "weekend": "Sat/Sun Secured", **more}


def outlet(hours, url="u", id="a"):
    special = {"id": "s", "type": "special", "meal_periods": [{"meal_period": "", "opening_hours": "Mo-Su off"}]}
    std = {"id": id, "type": "standard", "meal_periods": [{"meal_period": "", "opening_hours": hours}]}
    return {"url": url, "location": {"aemAttributes": {"hoursOfOperation": {"schedule": [special] + ([std] if hours else [])}}}}


def test_hours_row_keeps_what_it_replaced():
    old = [row("M-F 0700-1900"), row("M-F 0700-1900", door="PF-1")]
    new = [row("M-F 0700-1900", door="PF-1"), row("M-F 0700-2000", Easter="x"), row("M-F 0700-2000", place="New")]
    assert fh.note_changes(new, old, "2026-12-11") == [new[1]]
    assert new[1]["changed"] == {"date": "2026-12-11", "was": {"regular": "M-F 0700-1900", "weekend": "Sat/Sun Secured"}}
    assert "changed" not in new[0] and "changed" not in new[2]


def test_a_mended_typo_is_no_change_of_hours():
    old = [row("Secured 24Hrs with event exception"), row("M-F 0700-2200", door="N")]
    new = [row("sSecured 24 Hrs with event exceptions"), row("M-F 0700-2300", door="N")]
    assert fh.note_changes(new, old, "2026-12-25") == [new[1]] and "changed" not in new[0]


def test_a_note_lives_on_until_the_next_change():
    first = {"date": "2026-12-11", "was": {"regular": "M-F 0700-1900", "weekend": "Sat/Sun Secured"}}
    old = [row("M-F 0700-2000", changed=first)]
    same, next_ = [row("M-F 0700-2000")], [row("M-F 0700-2100")]
    assert fh.note_changes(same, old, "2026-12-20") == [] and same[0]["changed"] == first
    fh.note_changes(next_, old, "2026-12-20")
    assert next_[0]["changed"] == {"date": "2026-12-20", "was": {"regular": "M-F 0700-2000", "weekend": "Sat/Sun Secured"}}


def test_outlet_compares_its_standard_hours_only():
    old = [outlet("Mo-Fr 08:00-17:00"), outlet("Mo-Fr 08:00-17:00", "v"), outlet(None, "w")]
    new = [outlet("Mo-Fr 08:00-18:00"), outlet("Mo-Fr 08:00-17:00", "v", id="other"), outlet("Mo-Fr 08:00-17:00", "w")]
    assert fd.note_changes(new, old, "2026-12-11") == [new[0]]
    assert new[0]["changed"] == {"date": "2026-12-11", "was": fd.standard(old[0])}
    assert "changed" not in new[1] and "changed" not in new[2]


def test_first_fetch_has_nothing_to_compare():
    new = [outlet("Mo-Fr 08:00-18:00")]
    assert fd.note_changes(new, [], "2026-12-11") == [] and "changed" not in new[0]
