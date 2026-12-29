"""Little-known useful things at places: the "tip" of a place in data/places.json, and the places that are only there for one.

Read by hand off the pages in TIP_SOURCES on TIPS_READ and told in our own words; docs/research/little-known.md says what was left out and why.
fetch_page_facts.py checks that each official page still says the same. It cannot read Reddit: a tip a student gave there has "heard", the
month it was written, and its card says that nobody checked it. Imported by places_list.py and fetch_places.py.
"""

from campus_places import middle

UC = "https://www.ucalgary.ca"
SU = "https://su.ucalgary.ca"
M2Z = "https://schulich.libguides.com/m2z/facilities"
TIPS_READ = "2026-12-29"

# key -> (what, source, url), as SOURCES of places_list.py
PAGE_SOURCES = {
    "tip-faq": ("Microwaves", "UCalgary Werklund School of Education: New Student FAQ 2026",
                "https://werklund.ucalgary.ca/sites/default/files/teams/16/New%20Student%20FAQ%202026_0.pdf"),
    "tip-firstyear": ("First Year Lounge", "UCalgary News, January 28, 2026: First-year lounge opens in International House",
                      "https://ucalgary.ca/news/home-base-new-students-first-year-lounge-opens-international-house"),
    "tip-lodge": ("Writing Symbols Lodge kitchen", "UCalgary News, December 17, 2021: Five things to do at the Writing Symbols Lodge",
                  "https://arts.ucalgary.ca/news/five-things-do-ucalgary-writing-symbols-lodge"),
    "tip-fruit": ("Free fruit", "UCalgary: Food security, Fresh Fruit Initiative", f"{UC}/current-students/food-security"),
    "tip-wrc": ("Rooms to nap, nurse or pump", "UCalgary Women's Resource Centre: Our space", "https://ucalgary.ca/student-services/womens-centre/about-us/our-space"),
    "tip-scs": ("Science Collaborative Space", "UCalgary Faculty of Science: Science Collaborative Space",
                "https://science.ucalgary.ca/current-students/undergraduate/student-experience/science-collaborative-space"),
    "tip-overnight": ("TFDL overnight", "UCalgary Libraries: Frequently asked questions", "https://library.ucalgary.ca/frequently-asked-questions/question/213028"),
    "tip-supplies": ("Free period products and condoms", "Students' Union, UCalgary: General resources", f"{SU}/advocacy/generalresources/"),
    "tip-napblog": ("Couches to nap on", "UCalgary student blog: The best of UCalgary", "https://discover.ucalgary.ca/portal/thebestofcalgaryUofC1_blog"),
    "tip-landmarks": ("Campus landmarks", "UCalgary student blog: Landmarks", "https://discover.ucalgary.ca/portal/landmarks"),
    "tip-shower": ("Private shower rooms", "UCalgary Active Living: Access and inclusion", "https://active-living.ucalgary.ca/about-us/access-and-inclusion"),
    "tip-oval": ("Olympic Oval for students", "UCalgary Active Living: Olympic Oval", "https://active-living.ucalgary.ca/facilities/olympic-oval"),
    "tip-active": ("Balls to borrow", "UCalgary Active Living: UCalgary students, drop-in",
                   "https://active-living.ucalgary.ca/memberships-drop/ucalgary-students"),
    "tip-games": ("Video games to borrow", "UCalgary Libraries: Video games", "https://libguides.ucalgary.ca/c.php?g=255275&p=1703080"),
    "tip-gear": ("Equipment to borrow", "UCalgary Libraries: Equipment for loan", "https://libanswers.ucalgary.ca/faq/204332"),
    "tip-avsuites": ("Edit suites and piano", "UCalgary Libraries: A/V suites", "https://libguides.ucalgary.ca/guides/avsuites"),
    "tip-hq": ("Schulich Makerspace HQ", "Schulich Makerspaces: HQ", f"{M2Z}/hq"),
    "tip-music": ("Music and sound rooms", "Schulich Makerspaces: Music & Sound", f"{M2Z}/music"),
    "tip-ddlab": ("Digital Design Lab", "Schulich Makerspaces: Digital Design Lab", f"{M2Z}/ddlab"),
    "tip-access": ("Who may use the makerspaces", "Schulich Makerspaces: General Access Training", "https://schulich.libguides.com/m2z/general-access-training"),
    "tip-nickle": ("Nickle Galleries", "Nickle Galleries: Visit", "https://nickle.ucalgary.ca/visit"),
    "tip-archives": ("Archives reading room", "UCalgary Archives and Special Collections: Visit", "https://asc.ucalgary.ca/visit"),
    "tip-collections": ("Science collections for visitors", "UCalgary Faculty of Science: Collections Room, for visitors",
                        "https://science.ucalgary.ca/about/faculty-office/collections-room"),
    "tip-concerts": ("Free noon concerts", "UCalgary School of Creative and Performing Arts: 2026-27 season",
                     "https://arts.ucalgary.ca/creative-performing-arts/news-and-events/school-events/scpa-2026-27-season"),
    "tip-doucette": ("Doucette Library collections", "UCalgary Libraries: Doucette Library guide", "https://libguides.ucalgary.ca/doucette"),
    "tip-tax": ("Free tax filing", "Students' Union, UCalgary: Volunteer Tax Program", f"{SU}/programs-services/student-programs/volunteer-tax-program/"),
    "tip-garden": ("Community garden membership", "UCalgary: Campus Community Garden", f"{UC}/commitments/get-involved/campus-community-garden"),
}
# key -> (what, thread, the month it was written)
HEARD = {
    "heard-ict": ("Microwaves in ICT", "1n6q264", "2025-09"),
    "heard-eng": ("Microwave in Engineering", "1inacin", "2025-02"),
    "heard-mth": ("Microwaves in Mathison Hall", "1w26a6o", "2026-08"),
    "heard-sh": ("Microwave in Scurfield Hall", "17fhx7s", "2023-10"),
    "heard-nappods": ("Nap pods in Engineering", "1j9sw3j", "2025-03"),
    "heard-chairs": ("Couches and chairs in Engineering", "19avtin", "2024-01"),
    "heard-window": ("Window desks in Earth Sciences", "1wqe5ly", "2026-09"),
    "heard-pool": ("Desks over the pool", "1qcj6bl", "2026-01"),
    "heard-basement": ("Desks in the Science Theatres basement", "1nwepiv", "2025-09"),
    "heard-atrium": ("Kinesiology atrium", "18aeki4", "2023-12"),
    "heard-law": ("Law library tables", "1nm9php", "2025-09"),
    "heard-books": ("Free books", "1o01v9q", "2025-10"),
    "heard-chargers": ("Chargers to borrow", "10lzulr", "2023-01"),
    "heard-powerpack": ("Power packs to borrow", "1fqvqs3", "2024-09"),
    "heard-pingpong": ("Ping-pong and pool tables", "1c9o0an", "2024-04"),
}
MONTHS = "January February March April May June July August September October November December".split()


def reddit(thread, month):
    year, m = month.split("-")
    return f"A student on Reddit (r/UCalgary), {MONTHS[int(m) - 1]} {year}", f"https://www.reddit.com/r/UCalgary/comments/{thread}/"


TIP_SOURCES = {**PAGE_SOURCES, **{k: (what, *reddit(thread, month)) for k, (what, thread, month) in HEARD.items()}}

ICT_CAFE = ("map", "Food_Services_Points", "Good Earth Coffeehouse", "ICT")
# as PLACES of places_list.py: (name, kind, building, floor, printed room, position, source key)
TIP_PLACES = [
    ("Microwaves (ICT)", "microwave", "ICT", "01", None, ICT_CAFE, "tip-faq"),
    ("Microwaves (MacEwan Student Centre)", "microwave", "MSC", None, None, None, "tip-faq"),
    ("Microwave (Engineering lounge)", "microwave", "ENG", "02", None, None, "heard-eng"),
    ("Microwave and fridge (MTH 100)", "microwave", "MTH", "1", "100", None, "heard-mth"),
    ("Microwave and fridge (MTH 447)", "microwave", "MTH", "4", "447", None, "heard-mth"),
    ("Microwave (Scurfield student lounge)", "microwave", "SH", "04", None, None, "heard-sh"),
    ("First Year Lounge (International House)", "service", None, None, None, ("ll", *middle("IH"), "tip-firstyear"), "tip-firstyear"),
    ("Writing Symbols Lodge", "service", "MSC", "03", "390", None, "tip-lodge"),
    ("Nap pods", "service", "ENG", "03", None, None, "heard-nappods"),
    ("Big chairs over the atrium", "study", "ENG", "03", None, None, "heard-chairs"),
    ("Couches outside the theatres (ENE)", "study", "ENE", "2", None, None, "heard-chairs"),
    ("Couches on the 6th floor (Arts Building)", "study", "AB", "06", None, None, "tip-napblog"),
    ("Sunny window desks", "study", "ES", "08", None, None, "heard-window"),
    ("Desks over the pool", "study", "KNA", "02", None, None, "heard-pool"),
    ("Basement desks past ST 140", "study", "ST", "B1", None, None, "heard-basement"),
    ("Free book shelf", "service", "ES", "08", None, None, "heard-books"),
    ("Makerspace HQ", "service", "ENA", "B1", "03", None, "tip-hq"),
    ("Music and Sound Makerspace", "service", "ENG", "B1", "23", None, "tip-music"),
    ("Digital Design Lab", "service", "ICT", "02", "215", None, "tip-ddlab"),
    ("A/V edit suites and piano", "service", "TFDL", "03", "340A", None, "tip-avsuites"),
    ("Camera and audio loans", "service", "TFDL", "01", None, None, "tip-gear"),
    ("Nickle Galleries", "service", "TFDL", "01", None, None, "tip-nickle"),
    ("Glenbow Western Research Centre", "service", "TFDL", "02", "220", None, "tip-archives"),
    ("Private shower rooms (KNA 107W, 108W)", "service", "KNA", "01", "107", None, "tip-shower"),
    ("Ping-pong tables (Engineering)", "service", "ENG", None, None, None, "heard-pingpong"),
    ("Leon the Frog", "art", "SS", None, None, None, "tip-landmarks"),
]
# as ABOUT there
TIP_ABOUT = {
    "First Year Lounge (International House)": {"type": "Lounge with a kitchen"}, "Writing Symbols Lodge": {"type": "Indigenous student centre"},
    "Nap pods": {"type": "Place to nap"}, "Free book shelf": {"type": "Free books"}, "Leon the Frog": {"type": "Painted staircase"},
    **{name: {"type": "Makerspace"} for name in ("Makerspace HQ", "Music and Sound Makerspace", "Digital Design Lab")},
    "A/V edit suites and piano": {"type": "Studio"}, "Camera and audio loans": {"type": "Equipment to borrow"}, "Nickle Galleries": {"type": "Gallery"},
    "Glenbow Western Research Centre": {"type": "Archives"}, "Private shower rooms (KNA 107W, 108W)": {"type": "Members' showers"},
    "Ping-pong tables (Engineering)": {"type": "Games"},
}

FRUIT = ("Free fruit for students: apples and oranges, a new bowl each week.", "tip-fruit")
MAKE = "Open to all students and staff, after an online training and a waiver signed in person."
# a place's id in places.json -> (what most people do not know about it, source key)
TIPS = {
    "microwaves-ict-ict": ("Four or five of them, by Good Earth.", "heard-ict"),
    "microwave-engineering-lounge-eng": ("In the second-floor lounge. Which room that is, no source says.", "heard-eng"),
    "microwave-and-fridge-mth-100-mth": ("A microwave and a fridge. The student who names this room names MTH 447 too.", "heard-mth"),
    "microwave-and-fridge-mth-447-mth": ("A microwave and a fridge. The student who names this room names MTH 100 too.", "heard-mth"),
    "microwave-scurfield-student-lounge-sh": ("In the student lounge, SH 462, by the staff lounge. It may be meant for business students.", "heard-sh"),
    "first-year-lounge-international-house": ("For first-year students: a small kitchen with a microwave and a fridge, across from the Campus Service Centre.", "tip-firstyear"),
    "writing-symbols-lodge-msc": ("Its Red Lodge lounge, for Indigenous students, has a fridge, microwave, toaster and kettle.", "tip-lodge"),
    **{k: FRUIT for k in ("life-design-hub-msc", "international-student-services-msc", "health-and-wellness-clinic-msc",
                          "student-accessibility-services-msc", "student-success-centre-tfdl")},
    "women-s-resource-centre-msc": ("Two private rooms to nap, nurse or pump. Everyone is welcome.", "tip-wrc"),
    "info-centre-lost-found-msc": ("Free period products and condoms at the desk.", "tip-supplies"),
    "students-union-office-msc": ("Lends power packs for a flat phone.", "heard-powerpack"),
    "nap-pods-eng": ("Around the atrium, to book at schulich.libcal.com. Pods 5 to 8 are the quieter ones.", "heard-nappods"),
    "big-chairs-over-the-atrium-eng": ("On the east side of floors 3 and 4, facing the atrium.", "heard-chairs"),
    "couches-outside-the-theatres-ene-ene": ("Long enough to stretch out on. Quiet except when classes change.", "heard-chairs"),
    "couches-on-the-6th-floor-arts-building-ab": ("A quiet floor few people pass, good for a short nap.", "tip-napblog"),
    "open-area-university-theatre-lobby-chg": ("Secluded couches, a favourite place for a nap.", "tip-napblog"),
    "sunny-window-desks-es": ("Desks and chairs right at the window, warm on a sunny afternoon.", "heard-window"),
    "desks-over-the-pool-kna": ("Big, quiet desks at the pool's viewing area, up the stairs by the washroom.", "heard-pool"),
    "basement-desks-past-st-140-st": ("Down the stairs past room 140: a quiet row of desks.", "heard-basement"),
    "atrium-knb": ("Seats in odd shapes around a giant indoor tree.", "heard-atrium"),
    "study-area-administration-atrium-ad": ("Lush plants under a glass roof, more greenhouse than hallway.", "tip-landmarks"),
    "science-collaborative-space-st": ("Open to students of every faculty, behind lecture halls 140 and 148.", "tip-scs"),
    "taylor-family-digital-library-tfdl": ("Your Unicard opens it after closing time: swipe at the east or west door.", "tip-overnight"),
    "bennett-jones-law-library-mfh": ("Anyone may use the tables, and nobody talks.", "heard-law"),
    "gallagher-library-es": ("A table of chargers to borrow, free.", "heard-chargers"),
    "free-book-shelf-es": ("In the left corridor: archaeology books, free to take, and at times geology or math.", "heard-books"),
    "bound-copied-msc": ("What is left on the table by RBC is free to take: books, at times binders and notebooks.", "heard-books"),
    # what is in each is on its own page, which the place credits
    "makerspace-hq-ena": (f"3D printers, a laser cutter and hand tools. {MAKE}", "tip-access"),
    "music-and-sound-makerspace-eng": (f"Guitars, ukuleles, an electric piano and sound booths, also in ENG 25. {MAKE} Music and sound has a second training.", "tip-access"),
    "digital-design-lab-ict": (f"Sewing and embroidery machines. {MAKE} These machines have a second training.", "tip-access"),
    "a-v-edit-suites-and-piano-tfdl": ("Sound-dampened edit suites and a piano to book, after an online quiz.", "tip-avsuites"),
    "lab-next-makerspace-tfdl": ("Console games to borrow for a week. Check them out at the first-floor desk.", "tip-games"),
    "camera-and-audio-loans-tfdl": ("The first-floor service desk lends cameras, audio gear and computer accessories. Reserve online first.", "tip-gear"),
    "nickle-galleries-tfdl": ("Free art exhibitions, open to everyone.", "tip-nickle"),
    "glenbow-western-research-centre-tfdl": ("Anyone may ask to see its archives and rare books, by appointment.", "tip-archives"),
    "science-collections-room-bi": ("Curious visitors are welcome.", "tip-collections"),
    "eckhardt-gramatte-hall-rc": ("Some noon concerts here are free.", "tip-concerts"),
    "doucette-library-edc": ("Lends puppets, games, puzzles and robotics kits.", "tip-doucette"),
    "clubs-east-mh": ("Trained students file simple tax returns for free here, for students and staff with a campus ID. Suggested income: up to $40,000 for one person.", "tip-tax"),
    "active-living-client-services-kna": ("Lends basketballs, volleyballs, soccer balls and footballs for free against your Unicard.", "tip-active"),
    "private-shower-rooms-kna-107w-108w-kna": ("Two single rooms with a shower, sink and toilet, past the Client Services desk.", "tip-shower"),
    "olympic-oval-oo": ("Public skating and the indoor running track are included for students: bring your Unicard.", "tip-oval"),
    "ping-pong-tables-engineering-eng": ("In the atrium in the middle of the complex.", "heard-pingpong"),
    "last-defence-lounge-msc": ("Has a pool table.", "heard-pingpong"),
    "leon-the-frog-ss": ("A frog painted on the walls shows more of itself with each step you climb.", "tip-landmarks"),
    "university-of-calgary-community-garden": ("Anyone can join, for free.", "tip-garden"),
}


def tip(pid, name):
    """The tip of the place with this id and name, as data/places.json has it, or None. only: the place is there for nothing else."""
    if pid not in TIPS:
        return None
    text, key = TIPS[pid]
    only = any(name == p[0] for p in TIP_PLACES)
    return {"text": text, "source": TIP_SOURCES[key][0], **({"heard": HEARD[key][2]} if key in HEARD else {}), **({"only": True} if only else {})}
