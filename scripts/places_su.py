"""What the Students' Union (SU) does for students, for the cards of data/places.json: the "service" of a place, and the places there only for one.

Read by hand off the pages in SU_SOURCES on SU_READ. Every hour, price, room, phone and address here is a claim that fetch_page_facts.py looks up
again each week: a new value goes into the lines and hours by itself, and a claim that is gone makes the card say that its page changed.
No tutor's name or advertisement is copied. Imported by places_list.py, page_claims.py and fetch_places.py.
"""

import re

from page_facts import claim

SU = "https://su.ucalgary.ca/programs-services"
SU_READ = "2026-12-30"
WHO = "Students' Union, UCalgary"
# key -> (what, source, url), as SOURCES of places_list.py
SU_SOURCES = {
    "su-foodbank": ("Food Bank hours and hampers", f"{WHO}: Campus Food Bank", f"{SU}/student-services/food-bank/"),
    "su-support": ("Student Support Program", f"{WHO}: Student Support Program", f"{SU}/student-services/student-support-program/"),
    "su-foodbox": ("Good Food Box prices and orders", f"{WHO}: Good Food Box", f"{SU}/student-programs/good-food-box/"),
    "su-volunteer": ("Volunteer Services hours", f"{WHO}: Volunteer Services", f"{SU}/student-services/volunteer-services/"),
    "su-volunteering": ("What to volunteer for", f"{WHO}: Volunteer programs", f"{SU}/student-services/volunteer-services/volunteer-programs/"),
    "su-tutors": ("Tutor registry", f"{WHO}: Tutor Registry", f"{SU}/student-programs/tutors/"),
    "su-housing": ("Off-campus housing", f"{WHO}: Housing", f"{SU}/student-programs/housing/"),
    "su-hardship": ("Student Hardship Assistance Fund", f"{WHO}: Hardship Fund", f"{SU}/funding-awards/hardship-fund/"),
}
AT_VOLUNTEERS = ("map", "University_Services_Points", "Volunteer Services", "")
# as PLACES of places_list.py; the SU's "MSC 225" is MH 225Z on the floor plans (docs/research/places.md)
SU_PLACES = [
    ("Student Support Program", "service", "MH", "02", "225Z", AT_VOLUNTEERS, "su-support"),
    ("Good Food Box", "service", "MH", "02", "225Z", AT_VOLUNTEERS, "su-foodbox"),
]
SU_ABOUT = {"Student Support Program": {"type": "Peer support"}, "Good Food Box": {"type": "Fruit and vegetables to order"}}
# as PRINTED of places_printed.py
SU_PRINTED = {"Student Support Program": {"225Z": "SU Volunteer Services Office (MSC|225"}, "Good Food Box": {"225Z": "Volunteer Services Office in Room |225"}}

# a place's id in places.json -> hours: as its page prints them; lines: in our words, with the page's own values; links: (label, address);
# claims: source key -> what its page prints, "label|text" as page_facts.py claim() takes it. A text that is a value stands in the lines or hours.
SERVICES = {
    "campus-food-bank-mh": {
        "hours": "Monday, Tuesday, Thursday, Friday: 10:00AM to 4:00PM Wednesday: 10:00AM to 6:00PM Saturday: 10:00AM to 2:00PM",
        "lines": ["Food hampers for students and others on campus, by appointment: email or phone to ask for one. There are vegetarian ones."],
        "links": [("foodbank@ucalgary.ca", "mailto:foodbank@ucalgary.ca"), ("403-220-8599", "tel:+14032208599")],
        "claims": {"su-foodbank": ["Monday, Tuesday, Thursday, Friday: 10:00AM to 4:00PM Wednesday: 10:00AM to 6:00PM Saturday: 10:00AM to 2:00PM",
                                   "or phone to make an appointment to request a hamper", "with vegetarian options available", "foodbank@ucalgary.ca", "403-220-8599"]},
    },
    "student-support-program-mh": {
        "lines": ["One-on-one support from a trained student volunteer: feeling alone, money, room-mates, or where to find help. Confidential, for undergraduates.",
                  "By appointment, booked at least 24 hours before. It is not counselling or crisis help."],
        "links": [("Book on the program's page", SU_SOURCES["su-support"][2])],
        "claims": {"su-support": ["open to all undergraduate students", "at least |24 hours", "NOT a counselling or crisis intervention program"]},
    },
    "good-food-box-mh": {
        "lines": ["Boxes of fresh fruit and vegetables: small $35.00, medium $40.00, large $45.00.",
                  "Order and pay here, cash only, on weekdays 8:30am – 4:30pm. The program's page has the days to order and pick up."],
        "links": [("Order and pick-up days", SU_SOURCES["su-foodbox"][2])],
        "claims": {"su-foodbox": ["Small Box 15-20 lbs. of produce |$35.00", "Medium Box 25-30 lbs. of produce |$40.00", "Large Box 35-40 lbs. of produce |$45.00",
                                  "(MSC 225) between |8:30am – 4:30pm", "Cash only"]},
    },
    "volunteer-services-mh": {
        "hours": "Monday to Friday, 9:00am to 4:00pm",
        "lines": ["Its page also says 8:30am-4:30pm on weekdays.",
                  "Undergraduates can volunteer in the office, the Food Bank, the Info Centre, the Q Centre, the tax program or for refugee students. Most take two hours a week."],
        "links": [("Volunteer programs", SU_SOURCES["su-volunteering"][2])],
        "claims": {"su-volunteer": ["Main Volunteer Services office |Monday to Friday, 9:00am to 4:00pm", "office is currently open from |8:30am-4:30pm",
                                    "Volunteer Programs are open to Undergraduate Students Only"],
                   "su-volunteering": ["Administrative Volunteer Program volunteers commit to two hours per week", "Campus Food Bank volunteers must commit two hours per week",
                                       "Information Centre volunteers must commit two hours per week", "Q Centre volunteers must commit two hours per week",
                                       "The Volunteer Tax Program takes place during tax season", "Refugee Student Program volunteers must commit"]},
    },
    "students-union-office-msc": {
        "lines": ["Online, the Students' Union also has a list of tutors, who are or were students here and arrange their own pay, and rooms and homes off campus on Places4Students.",
                  "Its Student Hardship Assistance Fund is a last resort for undergraduates with a sudden money problem."],
        "links": [("Find a tutor", SU_SOURCES["su-tutors"][2]), ("Off-campus housing", SU_SOURCES["su-housing"][2]), ("Hardship fund", SU_SOURCES["su-hardship"][2])],
        "claims": {"su-tutors": ["searchable database of independent tutors", "responsible for arranging payments for your services"],
                   "su-housing": ["partnered with Places4Students"], "su-hardship": ["The SHAF is a fund of last resort", "available to all undergraduate students"]},
    },
}


def service_claims():
    """[(source key, claim)] of every SERVICES entry."""
    return [(key, claim(p)) for s in SERVICES.values() for key, printed in s["claims"].items() for p in printed]


def retold(text, new):
    """The text with each old value in it replaced by its page's new one, all in one pass, as one's new value can be another's old one."""
    return re.sub("|".join(map(re.escape, sorted(new, key=len, reverse=True))), lambda m: new[m[0]], text) if new else text


DAYS = ("Mo", "Tu", "We", "Th", "Fr", "Sa", "Su")
NAME = r"(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*"
TIME = r"(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\.?"
RULE = re.compile(rf"\s*({NAME}(?:(?:\s*(?:,|&|and|to|-|–)\s*)+{NAME})*)\s*[:,]?\s*{TIME}\s*(?:to|-|–)\s*{TIME}[\s;,.]*", re.I)


def weekly(printed):
    """Hours as a page prints them -> OpenStreetMap's way, which the app reads ("Mo-Fr 09:00-16:00; Sa 10:00-14:00"); None when any of it is not
    understood. A day the page leaves out stays out."""
    def clock(h, m, half):
        return f"{int(h) % 12 + (12 if half.lower() == 'p' else 0):02}:{m or '00'}"

    rules, at = [], 0
    while at < len(printed):
        if not (m := RULE.match(printed, at)):
            return None
        days = re.sub(NAME, lambda d: d[0][:2].capitalize(), m[1], flags=re.I)
        days = re.sub(r"\s*(?:\bto\b|-|–)\s*", "-", days)
        rules.append(f"{re.sub(r'(?:[ ,&]|and)+', ',', days)} {clock(*m.groups()[1:4])}-{clock(*m.groups()[4:7])}")
        at = m.end()
    return "; ".join(rules) or None


def service(pid, now):
    """What the card of the place with this id says, or None. now: (source key, claim) -> the value its page has now, or None."""
    if not (s := SERVICES.get(pid)):
        return None
    new = {c.text: v for key, printed in s["claims"].items() for c in map(claim, printed) if (v := now(key, c))}
    hours = retold(s["hours"], new) if "hours" in s else None
    return {**({"hours": weekly(hours) or hours} if hours else {}), "lines": [retold(x, new) for x in s["lines"]],
            "links": [{"label": label, "url": url} for label, url in s["links"]], "sources": [SU_SOURCES[k][0] for k in s["claims"]]}
