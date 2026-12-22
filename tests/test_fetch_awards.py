import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_awards as fa  # noqa: E402

JOINS = [{"department": "Chemistry", "match": "chemistry", "building": "SB"}]


def test_students_and_fellows_are_left_out_of_both():
    assert fa.nserc_kept("DISCOVERY RESEARCH", "Discovery Grants Program - Individual")
    assert fa.nserc_kept("RESEARCH TRAINING AND TALENT DEVELOPMENT", "Collaborative Research and Training Experience")
    for program in ("University Undergraduate Student Research Awards", "Postdoctoral Fellowships - 1st and 2nd years", "A program not seen before"):
        assert not fa.nserc_kept("RESEARCH TRAINING AND TALENT DEVELOPMENT", program)
    assert fa.cihr_kept("Grant Program", "Project Grant") and fa.cihr_kept("Award Program", "Canada Research Chairs - CIHR Funded - Tier 1")
    assert not fa.cihr_kept("Award Program", "CIHR Fellowship")


def test_an_nserc_row_becomes_an_award_on_its_departments_building():
    head = "ApplicationID,Name-Nom,Department-Dep,Institution-Etab,AwardAmount,ProgramNameEN,GroupEN,ApplicationTitle"
    rows = ['1,"Lee, Ann",Chemistry - Chemistry,University of Calgary,1200.0,Discovery Grants,DISCOVERY RESEARCH,Salt  in water',
            '2,"Ek, Bo",Chemistry,Another University,900.0,Discovery Grants,DISCOVERY RESEARCH,Other',
            '3,"Ray, Cy",Poetry,University of Calgary,"1,000",Discovery Grants,DISCOVERY RESEARCH,']
    one, two = fa.nserc("\n".join([head, *rows]), JOINS)
    assert one == {"funder": "NSERC", "id": "1", "title": "Salt in water", "holder": "Ann Lee", "program": "Discovery Grants",
                   "department": "Chemistry", "building": "SB", "dollars": 1200}
    assert (two["department"], two["building"], two["title"], two["dollars"]) == ("Poetry", None, None, 1000)


def test_an_award_to_the_university_names_nobody():
    assert fa.holder("University Of Calgary", ".") is None
    assert fa.holder("Lee", "Ann") == "Ann Lee"
