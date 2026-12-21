import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import factbook  # noqa: E402

PAD = "\f" * 12  # the first pages are a summary and are skipped


def test_cells_with_each_way_of_marking_thousands():
    assert [v for _, v in factbook.cells("Medicine          46 369      (1 244)        -")[1]] == [46369, -1244, 0]
    assert [v for _, v in factbook.cells("Salaries          410,475 449,962 479,030")[1]] == [410475, 449962, 479030]
    assert [v for _, v in factbook.cells("Lecturers         28.6 30.1  1 048.1")[1]] == [28.6, 30.1, 1048.1]


def space(total):
    return PAD + f"""SPACE BY BUILDING (a)
(Net Square Metres)
                                 2005-06    2006-07
Campus Buildings
Science A                         16 000     16 100
Science B Trailer                             1 083
Total Non-Residential Buildings   16 000     {total}
(a) A note of 2006 that is not a row   1 000   2 000
"""


def test_a_blank_cell_stays_blank_under_its_own_year():
    t = factbook.read("space-by-building", "2006-07", space("17 183"))
    assert t["columns"] == ["2005-06", "2006-07"] and t["unit"] == "Net Square Metres"
    assert ["Science B Trailer", None, 1083] in t["rows"]
    assert len(t["rows"]) == 4 and t["notes"]


def test_a_total_its_rows_do_not_make_is_reported_and_left_as_printed():
    assert factbook.check(factbook.read("space-by-building", "2006-07", space("17 183"))) == (1, [])
    t = factbook.read("space-by-building", "2006-07", space("17 184"))
    tried, off = factbook.check(t)
    assert tried == 1 and len(off) == 1
    assert t["rows"][-1][2] == 17184


def test_totals_of_totals_and_a_faculty_without_one():
    table = {"kind": "students", "rounded": False, "columns": ["1996", "1997"], "rows": [
        ["BA", 1, 2], ["BSc", 3, 4], ["TOTAL ARTS", 4, 6], ["FOOTHILLS HOSPITAL", 9, 0], ["LAW"], ["LLB", 5, 5], ["TOTAL LAW", 5, 5],
        ["TOTAL UNDERGRADUATE", 18, 11]]}
    assert factbook.check(table) == (3, [])


def test_a_total_named_on_two_lines():
    assert factbook.rows("TOTAL HASKAYNE\nSCHOOL OF BUSINESS     1 070     1 074", [("1993", None), ("1994", None)]) == [["TOTAL HASKAYNE SCHOOL OF BUSINESS", 1070, 1074]]
