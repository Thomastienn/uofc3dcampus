"""How the pages print the facts of places_list.py where our words differ from theirs: what scripts/fetch_page_facts.py looks for."""

from page_facts import claim
from places_list import ABOUT, LAUNDRY, LIVE
from places_su import SU_PRINTED
from places_tips import TIP_SOURCES

IN_YAMNUSKA = "Yamnuska Hall Domino's / Starbucks / Subway"
LAUNDRY_PRINTED = {"AU": "AU-107", "CD": "CD-021", "CR": "CR-141", "GL": "GL-207 and GL-233", "IH": "IH-233 and IH-533", "OL": "OL-137 and OL-220", "YA": "YA-015",
                   "KA": "Kananaskis Hall A laundry room is available on each floor", "RU": "Rundle Hall A laundry room is available on each floor"}

# name of a place -> {its name, its room or a part of its note, as we say it: as the page prints it}, read off the pages on 2026-12-28.
# "label|text": page_facts.py claim(). A room that is not on its page (matched some other way) goes by the place's name there.
PRINTED = {
    "Korean BBQ House": {"Korean BBQ House": "Korean BBQ"},
    "Noodle & Grill Express": {"Noodle & Grill Express": "Noodle and Grill Express"},
    "Umi Sushi Express": {"Umi Sushi Express": "Umi Sushi"},
    "Starbucks": {"176B": "Starbucks"},
    "The Black Lounge": {"The Black Lounge": "The Den & Black Lounge"},
    "Just Chicken": {"298D": "Just Chicken"},
    "The Market (Phil & Sebastian)": {"The Market (Phil & Sebastian)": "The Market (Phil and Sebastian)"},
    **{f"{name} (Yamnuska Hall)": {f"{name} (Yamnuska Hall)": IN_YAMNUSKA} for name in ("Domino's", "Starbucks", "Subway")},
    "CIBC ATM": {"CIBC ATM": "CIBC (2nd floor MSC, off food court)"},
    "Scotiabank ATM": {"Scotiabank ATM": "Scotiabank (2nd floor MSC, off food court)"},
    "TD ATM": {"TD ATM": "TD (2nd floor MSC, off food court)"},
    "Racquet Centre": {"160Z": "Racquet Centre"},
    "Bouldering Wall": {"62": "Bouldering Wall"},
    "Olympic Oval Skate Shop": {"Olympic Oval Skate Shop": "The Skate Shop"},
    "Lab NEXT (makerspace)": {"Lab NEXT (makerspace)": "Lab NEXT is located on the third floor of the TFDL"},
    "Student Success Centre": {"Student Success Centre": "Taylor Family Digital Library (TFDL) 3rd Floor"},
    "Research Services": {"Research Services": "MacKimmie Tower (MT), 6th Floor"},
    "Campus Service Centre: Unicard, parking (International House)": {
        "Campus Service Centre: Unicard, parking (International House)": "Main lobby, International House"},
    "Campus Print Shop": {"03": "EDT |003"},
    "Campus Food Hub (Crowsnest Hall)": {"Campus Food Hub (Crowsnest Hall)": "main floor of Crowsnest Hall"},
    **{name: {name: LAUNDRY_PRINTED[hall]} for name, (hall, _) in LAUNDRY.items()},
    "Treadmill desks (Hunter Student Commons)": {"Treadmill desks (Hunter Student Commons)": "expanded to Hunter Student Commons"},
    "Treadmill desks (Taylor Family Digital Library)": {
        "Treadmill desks (Taylor Family Digital Library)": "main and upper floors of the Taylor Family Digital Library"},
    "Downtown Campus Security Desk": {"Downtown Campus Security Desk": "security desk on the main floor of the Downtown Campus"},
    "Continuing Education Student Services": {"Continuing Education Student Services": "Student Services on the second floor of the Downtown Campus"},
    "Clubs East": {"130": "Clubs East Area (MSC |130"},
    "Clubs West": {"279B": "Clubs Office (MSC |279B"},
    "University of Calgary Actuarial Society (UCAS)": {"369": "Math Science |369"},
    # hours in a note
    "Science Collections Room": {"Mon to Fri 8:30 to 12:00 and 13:00 to 16:30": "Monday - Friday: 8:30am-12:00pm and 1:00pm-4:30pm"},
    "Sensory-friendly room (MSC 450)": {"8:00 to 17:00, days not stated": "8 a.m. to 5 p.m."},
    "Sensory-friendly room (MSC 171)": {"Fri 9:00 to 11:00": "Fridays, 9 to 11 a.m."},
    "Sensory-friendly room (TFDL 160G)": {"10:00 to 19:00, days not stated": "10 a.m. to 7 p.m."},
    "Sensory-friendly room (TFDL 355D)": {"Tue 9:00 to 12:00, Thu 13:00 to 16:00": "Tuesdays, 9 a.m. to 12 p.m. and Thursdays, 1 to 4 p.m."},
    "Graduate Students' Association (GSA)": {"Tue to Thu 10:00 to 15:00": "Tuesday to Thursday, from 10 am to 3 pm"},
    "CJSW Radio": {"Mon to Sat 10:00 to 17:00": " ".join(f"{day} – 10:00am to 5:00pm" for day in ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"))},
    "NUTV": {"Mon to Fri 9:00 to 16:00": " ".join(f"{day}: 9 AM – 4 PM" for day in ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday"))},
    **SU_PRINTED,
}


def place_claims(entry):
    """[(our words, the claim)] of a PLACES entry: its room, or its name where it has none, and the hours in its note."""
    name, _, b, _, number, _, source = entry
    if source in LIVE or source in TIP_SOURCES:  # tips are in our own words: page_claims.py own_words
        return []
    ours = number or name
    said = {ours: ours, **PRINTED.get(name, {})}
    return [(words, claim(printed, b if words == number else None)) for words, printed in said.items()]


def told(entry, now):
    """The entry and its ABOUT note with the values the pages have now. now: a claim -> its new value or None."""
    name, kind, b, level, number, at, source = entry
    about = dict(ABOUT.get(name, {}))
    for words, c in place_claims(entry):
        if not (new := now(c)):
            continue
        if words == number:
            number, level = new, None  # the plan says the floor of the new room
        else:
            about["note"] = about["note"].replace(words, new)
    return (name, kind, b, level, number, at, source), about
