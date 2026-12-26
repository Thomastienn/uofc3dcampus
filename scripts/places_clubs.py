"""Student clubs, societies and student media that a public page gives a room: rows, sources and notes for places_list.py.

Which pages were read, which disagree and what is left out: docs/research/places.md, "Student clubs".
"""

SU = "https://su.ucalgary.ca"
CLUBHUB = "https://suuofc.campuslabs.ca/engage/organization"  # single club pages only: its robots.txt bars /engage/api/, which lists them all
CLUBS_READ = "2026-12-26"

# as places_list.py SOURCES
CLUB_SOURCES = {
    "clubsmanual": ("Clubs East and Clubs West", "Students' Union, UCalgary: Clubs Manual 2026-2027",
                    f"{SU}/wp-content/uploads/2026/08/SU-Clubs-Manual-2026-2027.v.1.2.pdf"),
    "csus": ("CSUS club room", "Computer Science Undergraduate Society", "https://csus.club/"),
    "pasa": ("PASA club room", "Physics and Astronomy Students' Association", "https://www.pasa.website/html/contact.html"),
    "ucas": ("Actuarial Society room", "SU ClubHub: University of Calgary Actuarial Society", f"{CLUBHUB}/ucas"),
    "wise": ("WISE room", "SU ClubHub: Women in Science and Engineering", f"{CLUBHUB}/women-in-science-and-engineering"),
    "fasa": ("FASA office", "Faculty of Arts Students' Association", "https://www.fasaucalgary.ca/contact"),
    "polisci": ("Political Science Association room", "SU ClubHub: Political Science Association", f"{CLUBHUB}/political-science-association"),
    "psychs": ("PSYCHS room", "SU ClubHub: Psychology Undergraduate Students' Association", f"{CLUBHUB}/psychology-undergraduate-students-association"),
    "kularing": ("Kula Ring club room", "SU ClubHub: Kula Ring", f"{CLUBHUB}/kula-ring"),
    "chacmool": ("Chacmool club office", "UCalgary Department of Anthropology and Archaeology: Student clubs",
                 "https://arts.ucalgary.ca/anthropology-archaeology/current-students/undergraduate/student-clubs"),
    "verbatim": ("Verbatim office", "UCalgary School of Languages, Linguistics, Literatures and Cultures: Student clubs",
                 "https://arts.ucalgary.ca/languages-linguistics-literatures-cultures/current-students/undergraduate/student-clubs"),
    "kss": ("KSS office", "UCalgary Faculty of Kinesiology: Kinesiology Students' Society",
            "https://kinesiology.ucalgary.ca/current-students/undergraduates/contacts-help/kinesiology-students-society"),
    "ess": ("ESS office and its hours", "Engineering Students' Society", "https://essucalgary.com/"),
    "mess": ("MESS office", "Mechanical Engineering Students' Society", "https://www.messuofc.ca/contact-us"),
    "soar": ("SOAR room", "Student Organization for Aerospace Research", "https://www.soar-rockets.ca/contact-us"),
    "solarcar": ("Solar Car Team room", "University of Calgary Solar Car Team", "https://calgarysolarcar.ca/"),
    "sseclubs": ("Engineering clubs and teams workspace", "UCalgary Schulich School of Engineering: Clubs and teams",
                 "https://schulich.ucalgary.ca/current-students/undergraduate/student-life/clubs-teams"),
    "hut": ("Haskayne Hut", "UCalgary Haskayne School of Business: Student experience",
            "https://haskayne.ucalgary.ca/current-students/career-student-experience/student-experience"),
    "gsa": ("GSA office and its hours", "Graduate Students' Association", "https://gsa.ucalgary.ca/contact/"),
    "cjsw": ("CJSW office and its hours", "CJSW Radio", "https://cjsw.com/contact/"),
    "gauntlet": ("The Gauntlet office", "The Gauntlet", "https://thegauntlet.ca/contact/"),
    "nutv": ("NUTV office and its hours", "NUTV", "https://nutv.ca/contact/"),
}

# (name, building, floor level, printed room, source key)
CLUBS = [
    ("Computer Science Undergraduate Society (CSUS)", "MS", "01", "130", "csus"),
    ("Physics and Astronomy Students' Association (PASA)", "SB", "01", "117", "pasa"),
    ("University of Calgary Actuarial Society (UCAS)", "MS", "03", "369", "ucas"),
    ("Women in Science and Engineering (WISE)", "SA", "01", "120", "wise"),
    ("Faculty of Arts Students' Association (FASA)", "SS", "10", "1002", "fasa"),
    ("Political Science Association", "SS", "07", "707", "polisci"),
    ("Psychology Undergraduate Students' Association (PSYCHS)", "EDC", "02", "291", "psychs"),
    ("Kula Ring (anthropology club)", "ES", "08", "830", "kularing"),
    ("Chacmool (archaeology club)", "ES", "08", "826", "chacmool"),
    ("Verbatim (linguistics club)", "CHC", "02", "209", "verbatim"),
    ("Kinesiology Students' Society (KSS)", "KNB", "01", "153", "kss"),
    ("Engineering Students' Society (ESS)", "ENE", "1", "134A", "ess"),
    ("Mechanical Engineering Students' Society (MESS)", "ENA", "01", "133", "mess"),
    ("Student Organization for Aerospace Research (SOAR)", "ENC", "B1", "38", "soar"),
    ("Solar Car Team", "ENC", "B1", "36", "solarcar"),
    ("Engineering clubs and teams workspace", "ENC", "B1", "25", "sseclubs"),
    ("Commerce Undergraduate Society (CUS) shop", "MTH", "1", "125A", "hut"),
    ("Graduate Students' Association (GSA)", "ES", "10", "1030", "gsa"),
    ("CJSW Radio", "MH", "03", "312", "cjsw"),
    ("The Gauntlet", "MH", "03", "319", "gauntlet"),
    ("NUTV", "MH", "03", "315", "nutv"),
]

MEDIA = "Student media"
# as places_list.py ABOUT
CLUB_ABOUT = {
    "Clubs East": {"type": "Student clubs", "note": "Boardroom, meeting and study space, club lockers; no booking needed"},
    "Clubs West": {"type": "Student clubs", "note": "Clubs Office, with the clubs lounge, boardrooms and club lockers around it"},
    "Computer Science Undergraduate Society (CSUS)": {"note": "Club room, not always open"},
    "Physics and Astronomy Students' Association (PASA)": {"note": "Club room"},
    "University of Calgary Actuarial Society (UCAS)": {"note": "Its contact address"},
    "Women in Science and Engineering (WISE)": {"note": "Its contact address"},
    "Faculty of Arts Students' Association (FASA)": {"note": "Office; the faculty's page says SS 803"},
    "Political Science Association": {"note": "Its contact address, in the department"},
    "Psychology Undergraduate Students' Association (PSYCHS)": {"note": "Its contact address; the department's page says AD 130"},
    "Kula Ring (anthropology club)": {"note": "Shared club room; the department's page says ES 610"},
    "Chacmool (archaeology club)": {"note": "Office"},
    "Verbatim (linguistics club)": {"note": "Office"},
    "Kinesiology Students' Society (KSS)": {"note": "Office"},
    "Engineering Students' Society (ESS)": {"note": "Office, weekdays 10:30 to 15:30, closed on holidays and in university breaks"},
    "Mechanical Engineering Students' Society (MESS)": {"note": "Office; its homeroom is ENA 131"},
    "Student Organization for Aerospace Research (SOAR)": {"note": "Rocketry team"},
    "Engineering clubs and teams workspace": {"type": "Student clubs", "note": "Ask Schulich Technical Services for access"},
    "Commerce Undergraduate Society (CUS) shop": {"note": "Haskayne Hut, merchandise and locker rentals"},
    "Graduate Students' Association (GSA)": {"type": "Student association", "note": "Drop-in Tue to Thu 10:00 to 15:00"},
    "CJSW Radio": {"type": MEDIA, "note": "Room 312, Mon to Sat 10:00 to 17:00"},
    "The Gauntlet": {"type": MEDIA, "note": "Student newspaper"},
    "NUTV": {"type": MEDIA, "note": "Campus television, Mon to Fri 9:00 to 16:00"},
}
