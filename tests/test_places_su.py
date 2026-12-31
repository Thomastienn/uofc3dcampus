"""What the Students' Union does for students (scripts/places_su.py) and its awards: the hours read, and a page's new values taken over."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import page_facts  # noqa: E402
from fetch_page_facts import check, check_page  # noqa: E402
from fetch_student_awards import su_awards  # noqa: E402
from page_claims import award_claims, manual, printed_claims  # noqa: E402
from page_facts import claim  # noqa: E402
from places_su import SERVICES, SU_SOURCES, service, weekly  # noqa: E402

FOOD = SU_SOURCES["su-foodbank"][2]
BOX = SU_SOURCES["su-foodbox"][2]
CLUBS = "https://su.ucalgary.ca/programs-services/students-union-clubs/"
# cut from the pages, 2026-12-30
FOOD_PAGE = """FALL/WINTER HOURS REGULAR HOURS: Monday, Tuesday, Thursday, Friday: 10:00AM to 4:00PM Wednesday: 10:00AM to 6:00PM Saturday: 10:00AM to 2:00PM
Please contact us by email at foodbank@ucalgary.ca with any questions. Please email or phone to make an appointment to request a hamper. FOOD HAMPERS We try our best to
provide nutritionally-balanced hampers, with vegetarian options available for both adults and children. For more information, contact the SU Campus Food Bank at 403-220-8599.""".replace("\n", " ")
BOX_PAGE = """Order a box Small Box 15-20 lbs. of produce $35.00 Medium Box 25-30 lbs. of produce $40.00 Large Box 35-40 lbs. of produce $45.00 Apples Bananas Come to the Volunteer
Services Office in Room 225, MacEwan Student Centre (MSC 225) between 8:30am – 4:30pm weekdays and we will help you fill out a form. Payment is required at the time of order.
Cash only .""".replace("\n", " ")
CLUBS_PAGE = """The deadline to apply is January 24, 2027. For information about Club Awards, check the Clubs Manual. Clubs Awards are designed to award excellence in team leadership,
sustainable practices, advocacy, and innovation. Fifteen awards, each valued at $250.00, will be awarded this year.""".replace("\n", " ")


def read_twice(url, first, then):
    """The records of a page after it said `first` one week and `then` the next."""
    start, claims = printed_claims()[url]
    was = check_page(claims, None, start, first, {"MH": ["225Z"]}, "2026-12-31")
    assert not [k for k, c in was["claims"].items() if "gone" in c or "now" in c]
    return {"pages": {url: check_page(claims, was, start, then, {"MH": ["225Z"]}, "2027-01-07")}, "whole": {}}


def told(pid, facts):
    return service(pid, lambda key, c: page_facts.now(facts, SU_SOURCES[key][2], c))


def test_weekly():
    assert weekly(SERVICES["campus-food-bank-mh"]["hours"]) == "Mo,Tu,Th,Fr 10:00-16:00; We 10:00-18:00; Sa 10:00-14:00"
    assert weekly("Monday to Friday, 9:00am to 4:00pm") == "Mo-Fr 09:00-16:00"
    assert weekly("Mon and Wed 12 p.m. – 1:30 p.m.") == "Mo,We 12:00-13:30"
    assert weekly("Monday to Friday, 9:00am to 4:00pm, closed on holidays") is None
    assert weekly("") is None


def test_new_hours_are_taken_over():
    facts = read_twice(FOOD, FOOD_PAGE, FOOD_PAGE.replace("Wednesday: 10:00AM to 6:00PM", "Wednesday: 11:00AM to 7:00PM"))
    assert told("campus-food-bank-mh", facts)["hours"] == "Mo,Tu,Th,Fr 10:00-16:00; We 11:00-19:00; Sa 10:00-14:00"


def test_a_phone_that_is_gone_is_flagged():
    assert page_facts.seen(read_twice(FOOD, FOOD_PAGE, FOOD_PAGE.replace("403-220-8599", "403-555-0100")), FOOD, "2026-12-30")["changed"] == "2027-01-07"


def test_new_prices_do_not_run_into_each_other():
    page = BOX_PAGE.replace("$45.00", "$50.00").replace("$40.00", "$45.00").replace("$35.00", "$40.00")
    assert "small $40.00, medium $45.00, large $50.00" in told("good-food-box-mh", read_twice(BOX, BOX_PAGE, page))["lines"][0]


def test_a_new_day_and_value_of_an_award():
    a = next(a for a in su_awards(read_twice(CLUBS, CLUBS_PAGE, CLUBS_PAGE.replace("January 24, 2027", "January 23, 2028").replace("$250.00", "$300.00"))) if a["id"] == "su-club-awards")
    assert (a["closes"], a["value"], a["pages"][0]["read"]) == ("2028-01-23", "$300.00", "2027-01-07")


def test_each_value_is_in_our_words():
    """A claim with a shape is one that a new value can replace, so its text must stand in what the card says."""
    for s in SERVICES.values():
        ours = " ".join([s.get("hours", ""), *s["lines"]])
        for c in (claim(p) for printed in s["claims"].values() for p in printed):
            assert c.shape == "text" or c.text in ours, c
    for a in manual("su_awards_manual.json")["awards"]:
        ours = " ".join([a["value"], a.get("closes", ""), a["apply"], *a["about"]])
        for _, c in award_claims({"awards": [a]}):
            assert c.shape == "text" or c.text in ours, c


def test_a_room_whose_label_went_is_the_same_room():
    c = claim("EDT |003", "EDT")
    was = {"shape": "room", "before": "Come and see us at the shop, ", "after": " in the basement of the tower"}
    assert "now" not in check(c, was, "Come and see us at the shop, 003 in the basement of the tower", {"EDT": ["003"]}, "2027-01-07")
