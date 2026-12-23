import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import parking_expect as pe  # noqa: E402

WHEN = {"2010": "term", "2020": "closed", "2024": "summer", "2025": "weekend", "2026": "term"}


def test_expect_averages_each_kind_of_day_with_recent_photos_counting_more():
    e = pe.expect({"2010": 50, "2020": 99, "2024": 10, "2025": 0, "2026": 100}, WHEN, 100, "2026")
    assert e["summer"] == 0.1 and e["off"] == 0 and 0.75 < e["term"] < 1  # 2026 weighs 4 times 2010; the closure is left out
    assert e["exams"] == round((e["term"] + 0.1) / 2, 2)
    assert pe.expect({"2010": 0, "2024": 10, "2026": 50}, WHEN, 100, "2026") == {"term": 0.5, "summer": 0.1, "exams": 0.3}  # not built in 2010
    assert pe.expect({"2026": 0}, WHEN, 100, "2026") == {"term": 0}  # empty on the newest class day: built, just empty
    assert pe.expect({"2024": 9}, WHEN, 100, "2026") is None and pe.expect({"2026": 9}, WHEN, None, "2026") is None


def test_past_guesses_a_photo_from_older_ones_only_and_never_from_the_greyscale_one_alone():
    when = {"1995": "summer", "2015": "summer", "2016": "term", "2017": "summer", "2018": "closed"}
    asked = pe.past({"a": (100, {"1995": 0, "2015": 40, "2016": 90, "2017": 60, "2018": 1})}, when)
    assert [q[:3] for q in asked] == [("2017", "summer", "a")]
    assert asked[0][3] == pe.shares({"1995": 0, "2015": 40}, when, 100, "2017")["summer"] and asked[0][4] == 0.6
    assert pe.miss(asked) == {"summer": round(0.6 - asked[0][3], 2)}


def test_a_range_is_given_only_for_a_kind_of_day_whose_newest_photo_it_held_on():
    # weekends stay as they were; class days jump from a fifth full to full on the newest photo
    asked = [(y, "off", str(i), 0.1, i / 100) for y in ("2016", "2025") for i in range(20)]
    asked += [(y, "term", str(i), 0.5, seen) for y, seen in (("2014", 0.2), ("2026", 1)) for i in range(20)]
    assert pe.ranges({"off": 0.1, "term": 0.5, "exams": 0.3}, sorted(asked)).keys() == {"off"}


def test_spread_is_where_most_lots_with_a_like_guess_were():
    asked = [("2016", "off", str(i), 0.1, i / 100) for i in range(80)] + [("2016", "off", "far", 0.9, 1)] * 80
    low, high = pe.spread(asked, 0.1)
    assert abs(low - 0.08) < 0.01 and abs(high - 0.71) < 0.01
