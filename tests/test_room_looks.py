import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from room_looks import check, wrong  # noqa: E402

ROOM = {"walls": {"all": {"kind": "paint", "color": "#e6e6e2"}}, "photos": ["MS_205_3.jpg"], "sure": "high"}


def test_every_room_read_off_photos_is_sound_and_on_the_plans():
    assert check([]) == []


def test_a_mistake_in_a_room_is_named():
    assert wrong("MS 205", ROOM) == []
    assert "MS 205: names no photo" in wrong("MS 205", {**ROOM, "photos": []})
    assert any("kind 'tiles'" in w for w in wrong("MS 205", {**ROOM, "walls": {"all": {"kind": "tiles", "color": "#ffffff"}}}))
    assert any("no `all`" in w for w in wrong("MS 205", {**ROOM, "walls": {"left": ROOM["walls"]["all"]}}))
    assert any("not #rrggbb" in w for w in wrong("MS 205", {**ROOM, "chair": "red"}))
    assert any("list of sides" in w for w in wrong("MS 205", {**ROOM, "doors": ["north"]}))
