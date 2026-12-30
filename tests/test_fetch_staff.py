import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_staff as fs  # noqa: E402

PLANS = {"SH": {"350", "222"}, "BI": {"391"}}


def page(title="Professor", unit="Department of Chemistry", email="ann.lee@ucalgary.ca", phone="Office: +1 (403) 220-1234", where="Office: BI391"):
    row = lambda label, text: f'<div><p class="title uppercase">{label}</p><p>{text}</p></div>'  # noqa: E731
    return (f'<h1>Dr. Ann Lee</h1><div class="job"> <p class="title">{title}</p> <p class="unit-department">{unit}</p> </div>'
            + row("Email", email) + row("Phone number", phone) + row("Location", where) + "<section>Biography: born in Exampletown</section>")


def test_only_the_job_and_how_to_reach_it_are_kept():
    assert fs.from_page(page(), "u", PLANS) == {
        "name": "Ann Lee", "jobs": [{"title": "Professor", "unit": "Department of Chemistry"}], "url": "u", "source": "profiles",
        "email": "ann.lee@ucalgary.ca", "phone": "403-220-1234", "offices": [{"building": "BI", "room": "391"}]}


def test_private_addresses_and_mobiles_are_not_kept():
    p = fs.from_page(page(email="ann@example.com", phone="Cell: 403-220-1234", where=""), "u", PLANS)
    assert not {"email", "phone", "offices"} & set(p)
    assert "phone" not in fs.from_page(page(phone="Office: 403-555-1234"), "u", PLANS)


def test_students_and_pages_with_no_job_are_left_out():
    assert fs.from_page(page(title="PhD Student"), "u", PLANS) is None
    assert fs.from_page("<h1>System help</h1>", "u", PLANS) is None


def test_postdocs_and_residents_are_left_out_and_those_who_run_their_programs_are_not():
    for title in ("Postdoctoral Associate", "Post-Doctoral Fellow", "Postdoc", "Postdcotoral Scholar", "Resident Physician", "Chief Resident", "Resident",
                  "Medical Physics Resident", "Clinical and Research Fellow", "PhD Researcher", "PhD (ABD)", "Master of Science (Biology)", "Co-op Intern, Events Coordinator"):
        assert fs.trainee(title), title
    assert fs.from_page(page(title="Fellow"), "u", PLANS) is None
    for title in ("Research Fellow", "Resident Program Administrator", "Assistant Director, Master of Physician Assistant Studies Program","Associate Dean (Graduate and Postdoctoral Scholars)", "Postdoctoral Program Coordinator", "President", "Resident Services Manager", "Professor"):
        assert not fs.trainee(title), title


def test_titles_before_a_name_are_not_part_of_it():
    for heading in ("Dr. Ann Lee", "Professor/Dr. Ann Lee", "Ms Ann Lee", "Professor Emerita of English Ann Lee", "Ann Lee (On Leave)"):
        assert fs.name_of(heading, "ann-lee-0") == "Ann Lee", heading
    assert fs.name_of("Drew Msimang", "drew-msimang") == "Drew Msimang"


def test_pages_that_share_a_first_and_last_name_are_known():
    assert fs.namesakes(["ann-lee", "ann-beth-lee", "bo-ek", "bo-ek-1", "cy-ray", "help"]) == {"ann-lee", "ann-beth-lee", "bo-ek", "bo-ek-1"}


def test_the_business_directory_adds_rooms_and_people_but_no_students():
    ann = {"name": "Ann Lee", "jobs": [{"title": "Professor"}], "url": "a", "source": "profiles"}
    twins = [{**ann, "name": "Bo Ek", "url": u} for u in "bc"]
    directory = {("ann", "lee"): [("Ann Lee", "Professor", "Finance", "SH 350-8")], ("bo", "ek"): [("Bo Ek", "Dean", "", "SH 222")],
                 ("cy", "ray"): [("Cy Ray", "Advisor", "Finance", "SH 222")], ("dee", "dow"): [("Dee Dow", "student", "Finance", "SH 222")]}
    out = {p["name"]: p for p in fs.business([ann, *twins], directory, PLANS)}
    assert out["Ann Lee"]["offices"] == [{"building": "SH", "room": "350"}] and (out["Ann Lee"]["url"], out["Ann Lee"]["officeSource"]) == ("a", "haskayne")
    assert "offices" not in out["Bo Ek"]  # two people of the name
    assert out["Cy Ray"]["jobs"] == [{"title": "Advisor", "unit": "Haskayne School of Business, Finance"}]
    assert "Dee Dow" not in out
