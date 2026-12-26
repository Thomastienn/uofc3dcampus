import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_past_rooms as f  # noqa: E402


def test_the_copy_of_the_class_search_gives_rooms_and_no_names():
    row = lambda kind, room, place="Main UofC Campus": f"SectionData`73729`{kind}`01`wen,08:00,08:50`{room}`{place}`2177`null`Some One`209`FREN`Open"
    text = "\n".join([row("lab", "CHC 305"), row("lec", "ST 148ST 148"), row("null", "CHC 305"), row("lec", "TBA"), row("lec", "MT 1", "Downtown"), "ClassData`x"])
    assert list(f.search_rows(text)) == [("FREN", "209", "LAB", "01", "CHC 305"), ("FREN", "209", "LEC", "01", "ST 148")]


def test_a_list_is_known_by_its_department_or_its_site():
    at = lambda url: (m := f.LIST.search(url)) and (m[1] or m[2], m[3])
    assert at("http://contacts.ucalgary.ca:80/info/cpsc/courses/w23") == ("cpsc", "w23")
    assert at("https://nursing.ucalgary.ca/nursing_info/courses/f22/") == ("nursing", "f22")
    assert at("http://commfilm.ucalgary.ca:80/courses/f13") == ("commfilm", "f13")
    assert at("https://nursing.ucalgary.ca/nursing_info/courses/p18/NURS503A.44") is None
