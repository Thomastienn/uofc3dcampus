import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_research as br  # noqa: E402
from fetch_nserc import OTHER, department, table, ucalgary, without_singles  # noqa: E402
from fetch_research_totals import groups  # noqa: E402

JOINS = br.load("nserc_manual")["departments"]
HEAD = "ApplicationID,Name-Nom,Department-Département,Institution-Établissement,AwardAmount,{},ResearchSubjectGroupEN,ApplicationTitle\n"


def test_only_the_universitys_rows_and_never_the_name_or_title():
    for program in ("ProgramNaneEN", "ProgramNameEN"):
        rows = list(ucalgary(HEAD.format(program) + "1,Someone,Chemistry,University of Calgary,5000,Discovery,Chem,Secret\n2,X,University of Calgary,McGill University,9,D,C,T\n"))
        assert rows == [{"award": "1", "department": "Chemistry", "dollars": 5000, "program": "Discovery", "subject": "Chem"}]


def test_department_spellings_join_and_joint_ones_do_not():
    for text, dep in {"Department of Chemistry - University of Calgary": "Chemistry", "Biochemistry and Molecular Biology": "Medicine, all departments",
                      "Geology and Geophysics": "Earth, Energy, and Environment", "Veterinary Medicine, Faculty of": "Veterinary Medicine",
                      "Elec. and Comp. Eng.": "Electrical and Software Engineering", "Biomedical Engineering": "Biomedical Engineering",
                      "Schulich School of Engineering - Chemical and Petroleum Engineering - University of Calgary": "Chemical and Petroleum Engineering",
                      "Mathematics and Statistics, Computer Science": OTHER, "NA": OTHER}.items():
        assert department(text, JOINS) == dep, text


def test_no_cell_of_one_award_can_be_read_or_worked_out():
    kept, rest = without_singles({"a": [5, 500], "b": [2, 100], "c": [1, 40]})
    assert kept == {"a": [5, 500]} and rest == [3, 140]
    assert without_singles({"a": [2, 10], "b": [2, 20]}) == ({"a": [2, 10], "b": [2, 20]}, [0, 0])


def test_two_payments_of_one_award_are_one_award():
    rows = [{"award": "1", "department": "A", "dollars": 10}, {"award": "1", "department": "A", "dollars": 5}, {"award": "2", "department": "A", "dollars": 1}]
    assert table({2004: rows}, "department") == {"2004": {"cells": {"A": [2, 16]}, "merged": [0, 0]}}


def test_buildings_and_campus_add_up_to_the_total():
    nserc = {"years": {"2025": [9, 100]}, "byDepartment": {"2025": {"cells": {"Chemistry": [4, 60], "University offices": [3, 30]}, "merged": [2, 10]}}}
    parts = br.split(nserc, JOINS)
    assert parts["SB"][2025] == {"Chemistry": [4, 60]}
    assert sum(c[1] for c in parts[None][2025].values()) == 40


def test_a_year_we_lack_breaks_the_line():
    assert br.runs({2008: 1, 2009: 2, 2011: 3}) == [{"points": [[2008, 1], [2009, 2]]}, {"points": [[2011, 3]]}]


def test_a_change_in_what_is_counted_starts_a_new_line():
    assert br.runs({2009: 1, 2010: 2}, 2010) == [{"points": [[2009, 1]]}, {"label": "counted from 2010 on", "points": [[2010, 2]]}]


def test_openalex_award_groups_of_one_are_merged():
    answer = {"group_by": [{"key_display_name": "A", "count": 1}, {"key_display_name": "B", "count": 9}, {"key_display_name": "C", "count": 1}]}
    assert groups(answer, awards=True) == {"B": 9, "merged": 2}
