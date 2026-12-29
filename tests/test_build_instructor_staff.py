import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_instructor_staff as bs  # noqa: E402


def person(name, unit="Department of Chemistry", url=None, **more):
    return {"name": name, "jobs": [{"title": "Professor", "unit": unit}], "url": url or name, "source": "profiles", **more}


ANN = {"name": "Ann Lee", "url": "Ann Lee"}


def test_one_person_of_the_name_whose_unit_teaches_the_subject():
    assert bs.matches({"Ann Lee": {"CHEM"}}, [person("Ann Lee"), person("Bo Ek")]) == {"CHEM": {"Ann Lee": ANN}}
    assert bs.matches({"Ann B. Lee": {"CHEM"}}, [person("Ann Lee")]) == {"CHEM": {"Ann B. Lee": ANN}}


def test_two_people_of_one_name_open_neither():
    assert bs.matches({"Ann Lee": {"CHEM"}}, [person("Ann Lee"), person("Ann Lee", "Faculty of Law", "u2")]) == {}
    assert bs.matches({"Ann Lee": {"CHEM"}}, [person("Ann Lee", namesake=True)]) == {}  # the other is a student, whom staff.json leaves out
    assert bs.matches({"Ann B Lee": {"CHEM"}, "Ann C Lee": {"CHEM"}}, [person("Ann Lee")]) == {}


def test_a_middle_name_that_differs_is_someone_else():
    assert bs.matches({"Ann B Lee": {"CHEM"}}, [person("Ann C Lee")]) == {}


def test_a_subject_the_unit_does_not_teach_is_left_out():
    # the class search has one name for both: the chemist, and someone who teaches law
    assert bs.matches({"Ann Lee": {"CHEM", "LAW"}}, [person("Ann Lee")]) == {"CHEM": {"Ann Lee": ANN}}
    assert bs.matches({"Ann Lee": {"LAW"}}, [person("Ann Lee")]) == {}


def test_nobody_of_the_name():
    assert bs.matches({"Ann Lee": {"CHEM"}}, [person("Bo Ek")]) == {}
