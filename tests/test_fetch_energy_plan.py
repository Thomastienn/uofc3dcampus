import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_energy import against, build, medians  # noqa: E402
from fetch_energy_plan import intensities, totals  # noqa: E402

D = """ Craigie Hall                      Classrooms                296
Life Science Research Station     Laboratory               1400
MacKimmie Library Tower           Offices                     0
Child Care Centre                 Other Athletic/Student Services     396
"""
E = """Health Sciences
Centre                 56,052,239      9%     5,044,702       39.0%      21,860,373    DR, FDD, OI
MacKimmie Library
Block                   6,586,926                             100.0%       6,586,926    To be demolished
Olympic Volunteer
Centre                  1,781,967      2%        35,639           0          35,639    OI
 MacKimmie Library
 Tower             No current data
 Total             64,421,132       6.4%
"""


def test_kinds_and_intensities_with_no_data_as_unknown():
    assert intensities(D) == [("Craigie Hall", "Classrooms", 296), ("Life Science Research Station", "Laboratory", 1400),
                              ("MacKimmie Library Tower", "Offices", None), ("Child Care Centre", "Other Athletic/Student Services", 396)]


def test_totals_read_across_wrapped_names_and_keep_a_missing_share_missing():
    rows, printed = totals(E)
    assert rows == [(56052239, 9, 39.0), (6586926, None, 100.0), (1781967, 2, None)]
    assert sum(r[0] for r in rows) == printed


def plan(*rows):
    return {"year": "2018/19", "buildings": [{"name": n, "kind": k, "kwhPerM2": v, "kwh": 1000} for n, k, v in rows]}


def test_the_median_is_of_the_same_kind_on_the_main_campus_only():
    p = plan(("A", "Offices", 100), ("B", "Offices", 300), ("Far", "Offices", 9000), ("L", "Laboratory", 700))
    manual = {"buildings": [{"name": n, "codes": [n], "main": n != "Far"} for n in ("A", "B", "Far", "L")], "solar": []}
    assert medians(p, manual) == {"Offices": (200, 2), "Laboratory": (700, 1)}
    assert "energy-vs-kind" not in [f["key"] for f in build(p, manual)["Far"]]


def test_wording_of_the_comparison():
    assert against(300, 200, "Offices") == "50% more than the middle office building"
    assert against(204, 200, "Offices") == "About the same as the middle office building"
