"""Curated places for fetch_places.py: facts read from the pages in SOURCES on 2026-12-02. The main campus is the focus;
other UCalgary campuses are listed where a source makes it cheap.

Sources that disagree or look out of date are listed in docs/research/places.md; religious and political places and
the University District are left out.

A place is (name, kind, building or None, floor level or None, printed room or None, position or None, source key).
Position, used when no room matches the floor plans:
  ("map", layer, point name, text its DETAILS must contain)  UCalgary interactive map, fetched live
  ("osm", "n123" or "w123")                                   OpenStreetMap element, fetched live
  ("ll", lat, lon, source key)                                coordinates a page prints
The source key is the page that states the building, floor or room.
"""

UC = "https://www.ucalgary.ca"
SU = "https://su.ucalgary.ca"
ARCGIS = "https://ucalgary-gs.maps.arcgis.com/apps/webappviewer/index.html?id=2e1817b41cb64815a50f617593aabf4e"
CSM = "https://cumming.ucalgary.ca"
DTC = f"{UC}/downtown-campus"
CLUBHUB = "https://suuofc.campuslabs.ca/engage/organization"  # single club pages only: its robots.txt bars /engage/api/, which lists them all

PAGES_READ = "2026-12-02"
READ_LATER = {**{k: "2026-12-03" for k in ("gmaps", "printshop", "skate", "commitments")},  # pages added after the first reading
              **{k: "2026-12-18" for k in ("collections", "sensory", "kinstudy", "treadmills")},
              **{k: "2026-12-26" for k in ("clubsmanual", "csus", "pasa", "ucas", "wise", "fasa", "polisci", "psychs", "kularing", "chacmool",
                                           "verbatim", "kss", "ess", "mess", "soar", "solarcar", "sseclubs", "hut", "gsa", "cjsw", "gauntlet", "nutv")}}
LIVE = ("map", "osm", "study")  # read again on each run of fetch_places.py
# key -> (what, source, url). A place's "source" is the "what" of its credit.
SOURCES = {
    "map": ("Campus map points", "University of Calgary Interactive Map (ArcGIS)", ARCGIS),
    "osm": ("OpenStreetMap points", "© OpenStreetMap contributors, ODbL", "https://www.openstreetmap.org/copyright"),
    "food": ("Food outlets", "University of Calgary Food Services", f"{UC}/ancillary/food-services"),
    "tenants": ("MacEwan Student Centre tenants", "Students' Union, UCalgary",
                f"{SU}/about/who-we-are/macewan-student-centre/tenants/"),
    "forno": ("Pizza Forno position", "PizzaForno location page",
              "https://pizzaforno.com/locations/pizzaforno-calgary-ab-university-of-calgary"),
    "living": ("Recreation facility rooms", "UCalgary Active Living: UCalgary students",
               "https://active-living.ucalgary.ca/memberships-drop/ucalgary-students"),
    "clients": ("Active Living Client Services", "UCalgary Active Living: Client Services",
                "https://active-living.ucalgary.ca/facilities/client-services"),
    "climb": ("Climbing wall", "UCalgary Outdoor Centre", "https://outdoor-centre.ucalgary.ca/climbingbouldering-wall"),
    "almap": ("Recreation floor maps", "UCalgary Active Living and Kinesiology floor maps (main and lower floor)",
              "https://active-living.ucalgary.ca/sites/default/files/teams/1/Active%20Living%20Basement%20Floor.pdf"),
    "welcome": ("Student service rooms", "UCalgary Welcome Centre: resources",
                f"{UC}/student-services/welcome-centre/resources"),
    "study": ("Study spots: seats and type", "UCalgary Interactive Map: Study Spaces layer",
              "https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/Study_Spaces/FeatureServer"),
    "hours": ("Library service desk floor", "UCalgary Libraries: Hours", "https://library.ucalgary.ca/hours/"),
    "glossary": ("Dining Centre floor", "UCalgary News: The ABCs of UCalgary", "https://news.ucalgary.ca/news/abcs-ucalgary"),
    "goodearth": ("Good Earth in Kinesiology", "Good Earth Coffeehouse location page",
                  "https://goodearthcoffeehouse.com/location/uofc-kinesiology/"),
    "gmaps": ("Google Maps place pins", "Google Maps", "https://www.google.com/maps"),
    "law": ("Bennett Jones Law Library", "UCalgary Libraries", "https://library.ucalgary.ca/law"),
    "business": ("Business Library", "UCalgary Libraries", "https://library.ucalgary.ca/business"),
    "doucette": ("Doucette Library", "UCalgary Libraries", "https://library.ucalgary.ca/doucette"),
    "gallagher": ("Gallagher Library", "UCalgary Libraries", "https://library.ucalgary.ca/gallagher"),
    "success": ("Student Success Centre", "UCalgary Student Success Centre",
                f"{UC}/student-services/student-success/contact-us"),
    "registrar": ("Enrolment Services", "UCalgary Office of the Registrar", f"{UC}/registrar/contact-us"),
    "wellness": ("Health and Wellness Clinic", "UCalgary Student Wellness Services", f"{UC}/wellness-services"),
    "access": ("Student Accessibility Services", "UCalgary Student Accessibility Services",
               f"{UC}/student-services/access/current-students/academic-accommodations"),
    "iss": ("International Student Services", "UCalgary International Student Services",
            f"{UC}/student-services/iss/contact-us"),
    "career": ("Career and personal development", "UCalgary Centre for Career and Personal Development",
               f"{UC}/career-personal-development/contact-us"),
    "unicard": ("Campus Security and Unicard", "UCalgary Unicard", f"{UC}/ancillary/unicard/get-card/get-your-card"),
    "foodhub": ("Campus Food Hub", "UCalgary Campus Food Hub",
                f"{UC}/career-personal-development/programs/student-life/campus-food-hub"),
    "hsl": ("Health Sciences Library", "UCalgary Libraries", "https://library.ucalgary.ca/hsl/"),
    "foothills-fitness": ("Foothills fitness centres", "UCalgary Active Living: Foothills Campus Fitness Centres",
                          "https://active-living.ucalgary.ca/facilities/fitness-centres/foothills-campus-fitness-centres"),
    "sawh": ("Student Affairs and Wellness Hub", "UCalgary Cumming School of Medicine", f"{CSM}/student-advocacy-wellness-hub"),
    "pantry": ("Foothills community pantry", "UCalgary Cumming School of Medicine", f"{CSM}/community-pantry"),
    "foothills-floor": ("Health Sciences Centre ground floor map", "UCalgary Cumming School of Medicine: Foothills washroom map, 2024",
                        f"{CSM}/sites/default/files/teams/7/Foothills%20Campus%20Washroom%20Map.pdf"),
    "dtc-about": ("Downtown Campus cafe", "UCalgary Downtown Campus: About", f"{DTC}/about"),
    "dtc-students": ("Downtown Campus student spaces and desks", "UCalgary Downtown Campus: Student resources",
                     f"{DTC}/student-resources"),
    "printshop": ("Campus Print Shop room", "UCalgary Campus Print Shop: \"EDT 003\", basement", f"{UC}/printshop"),
    "skate": ("Olympic Oval Skate Shop", "UCalgary Olympic Oval: Skate Shop", "https://oval.ucalgary.ca/skate-shop"),
    "commitments": ("Office of Institutional Commitments room", "UCalgary Office of Institutional Commitments: \"MT 116\"",
                    f"{UC}/commitments"),
    "collections": ("Science Collections Room and its hours", "UCalgary Faculty of Science: Collections Room",
                    "https://science.ucalgary.ca/about/faculty-office/collections-room"),
    "sensory": ("Sensory-friendly rooms and their hours", "UCalgary Residence Services: Sensory-Friendly Spaces on Campus",
                f"{UC}/ancillary/residence/current-residents/services/sensory-friendly-spaces-campus"),
    "kinstudy": ("Treadmill desks in Kinesiology", "UCalgary Active Living: Kinesiology Study Spaces",
                 "https://active-living.ucalgary.ca/about-us/study-spaces"),
    "treadmills": ("Treadmill desks across campus", "UCalgary News, October 1, 2026: Treadmill desks bring movement to study spaces",
                   "https://news.ucalgary.ca/news/treadmill-desks-bring-movement-study-spaces"),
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


def food(name, layer_name, details, b, level, kind="food"):
    """A food outlet with its point on the campus map's food layer."""
    return (name, kind, b, level, None, ("map", "Food_Services_Points", layer_name, details), "food")


def retail(name, layer_name, b, level):
    return (name, "shop", b, level, None, ("map", "Retail_Services", layer_name, ""), "map")


def service(name, layer_name, details="", b=None, level=None, room=None, source="map", kind="service"):
    return (name, kind, b, level, room, ("map", "University_Services_Points", layer_name, details), source)


def poi(name, layer_name, b=None, kind="gym"):
    return (name, kind, b, None, None, ("map", "Points_of_Interest", layer_name, ""), "map")


def room(name, kind, b, level, number, source, at=None):
    return (name, kind, b, level, number, at, source)


PLACES = [
    # MacEwan Hall / MacEwan Student Centre
    food("A&W", "A&W", "", "MSC", "02"),
    food("Bake Chef Co.", "Bake Chef", "", "MSC", "02"),
    food("Canadian Pizza Unlimited", "Canadian Pizza Unlimited Express", "", "MSC", "02"),
    food("Carl's Jr.", "Carl's Jr.", "", "MSC", "02"),
    food("Coffee Company", "Coffee Company of Alberta", "", "MSC", "02", "cafe"),
    food("Dairy Queen / Orange Julius", "Dairy Queen / Orange Julius", "", "MSC", "02"),
    food("Freshco Poke", "Freshco Poke", "", "MSC", "02"),
    food("Kobe Beef", "Kobe Beef", "", "MSC", "02"),
    food("Korean BBQ House", "Korean BBQ House", "", "MSC", "02"),
    food("La Fe Dim Sum", "La Fe Dim Sum", "", "MSC", "02"),
    food("Mr. Pretzels", "Mr. Pretzels", "", "MH", "02"),
    food("Noodle & Grill Express", "Noodle & Grill Express", "", "MSC", "02"),
    food("True Eats", "True Eats", "", "MH", "02"),
    food("Tim Hortons", "Tim Horton's", "", "MH", "02", "cafe"),  # one counter (2022 photospheres); OSM's "Express" was a duplicate
    food("Umi Sushi Express", "Umi Sushi Express", "", "MSC", "02"),
    food("Jugo Juice", "Jugo Juice", "", "MH", "01"),
    food("OPA! of Greece", "OPA! of Greece", "", "MH", "01"),
    food("Subway", "Subway", "MH", "MH", "01"),
    # the glass-box cafe on the 176 rooms (Study Spaces: 176A/176Z its seating, 180Z "near Starbucks")
    room("Starbucks", "cafe", "MSC", "01", "176B", "food", ("map", "Food_Services_Points", "Starbucks", "MSC")),
    food("The Den", "The Den", "", "MH", "01"),
    room("The Black Lounge", "food", "MH", "02", None, "food", ("osm", "n196626183")),
    food("Last Defence Lounge", "Last Defence Lounge (LDL)", "", "MSC", "03"),
    room("Just Chicken", "food", "MH", "02", "298D", "food", ("map", "Food_Services_Points", "Just Chicken", "")),
    # food and coffee elsewhere
    food("Good Earth Coffeehouse", "Good Earth Coffeehouse", "TFDL", "TFDL", "01", "cafe"),
    food("Good Earth Coffeehouse", "Good Earth Coffeehouse", "ICT", "ICT", "01", "cafe"),
    room("Good Earth Coffeehouse", "cafe", "EDC", None, None, "food"),
    food("The Market (Phil & Sebastian)", "The Market (Phil & Sebastian Coffee)", "", "MTH", "2", "cafe"),
    food("The Exchange (D.O.P.)", "The Exchange (D.O.P.)", "", "MTH", "2"),
    food("The Hot Seat", "The Hot Seat", "", "MTH", "2"),
    food("Quick Eats", "Quick Eats", "", "MTH", "2"),
    food("Brew & Blendz", "Brew & Blendz", "", "MFH", "01", "cafe"),
    food("Cinnzeo", "Cinnzeo Bakery Cafe", "", "SS", "01", "cafe"),
    room("The Landing", "food", "DC", "01", None, "glossary", ("map", "Food_Services_Points", "The Landing", "")),
    room("Good Earth Coffeehouse", "cafe", "KNA", "01", None, "goodearth", ("ll", 51.077398, -114.132762, "gmaps")),
    food("Domino's (Yamnuska Hall)", "Domino's Pizza", "", None, None),
    food("Starbucks (Yamnuska Hall)", "Starbucks Coffee", "Yamnuska", None, None, "cafe"),
    food("Subway (Yamnuska Hall)", "Subway", "Yamnuska", None, None),
    # vending
    ("Pizza Forno", "vending", None, None, None, ("ll", 51.080312, -114.132548, "forno"), "food"),
    room("Vicky Vending", "vending", "DC", None, None, "food"),
    room("Food Lockers", "vending", "DC", None, None, "food"),
    # shops
    room("UCalgary Bookstore", "shop", "MSC", "01", "170", "welcome",
         ("map", "University_Services_Points", "Bookstore", "")),
    retail("Bound & Copied", "Bound & Copied", "MSC", "01"),
    room("Dopamine Dreams", "shop", "MH", "01", "134", "map", ("map", "Retail_Services", "Dopamine Dreams", "")),  # unit #134
    retail("Tri Hub Swimwear & Multisport", "Tri Hub Swimwear & Multisport", "MSC", "01"),
    room("Stör", "shop", "MSC", "02", "278", "welcome", ("map", "Retail_Services", "The Stor", "")),
    room("I.D.A. Varsity Pharmacy", "shop", "MSC", "02", "291", "welcome",
         ("map", "Retail_Services", "IDA Varsity Drugstore", "")),
    # banks and ATMs
    service("RBC On Campus", "Royal Bank of Canada", b="MSC", level="01", room="197", kind="atm"),  # advice space, ATM inside
    service("BMO ATM", "Bank of Montreal", level="01", kind="atm"),  # two points on the map
    *[room(f"{bank} ATM", "atm", "MH", "02", None, "tenants", ("osm", node))
      for bank, node in (("RBC", "n12251409187"), ("CIBC", "n12251409195"), ("Scotiabank", "n12251423805"),
                         ("TD", "n12251423825"))],
    room("connectFirst Credit Union ATM", "atm", "MH", "02", None, "osm", ("osm", "n12251409182")),
    # gym and recreation
    room("Fitness Centre", "gym", "KNB", "01", "155", "living", ("osm", "n3835030368")),
    room("Gold Fitness Alcove", "gym", "KNA", "01", "109A", "living"),
    room("Racquet Centre", "gym", "KNB", "01", "160Z", "almap"),  # the corridor between the courts (2026 racquet map)
    room("Aquatic Centre", "gym", "KNA", "01", None, "almap", ("osm", "n3836767673")),
    room("Climbing Wall", "gym", "KNB", "B1", "80", "climb"),
    room("Bouldering Wall", "gym", "KNA", "B1", "62", "almap"),  # number matched by shape, see the research note
    room("Outdoor Centre", "gym", "KNB", "01", "185", "living",
         ("map", "University_Services_Points", "Outdoor Centre", "")),
    room("Gymnastics Centre", "gym", "KNB", "B1", "92", "almap"),
    room("Red Gym", "gym", "KNA", "01", "110", "almap", ("osm", "w749349006")),
    room("Gold Gym", "gym", "KNA", "01", "109", "almap", ("osm", "w749349007")),
    room("Jack Simpson Gym", "gym", "KNB", "B1", "60", "almap", ("map", "Points_of_Interest", "Jack Simpson Gym", "")),
    *[room(name, "gym", b, level, number, "almap") for name, b, level, number in (
        ("Fitness Studio", "KNA", "01", "170"), ("Multipurpose Studio", "KNA", "01", "162"),
        ("Dance Studio", "KNA", "01", "163"), ("Auxiliary Studio", "KNA", "01", "117"),
        ("Thrive Studio", "KNB", "01", "186"), ("Movement Studio", "KNB", "B1", "70"),
        ("High Performance Studio", "KNA", "B1", "17"), ("Wrestling Room", "KNA", "B1", "13"))],
    poi("Olympic Oval", "Olympic Oval", "OO"),
    room("Olympic Oval Skate Shop", "shop", "OO", None, None, "skate"),  # inside the Oval; its room is not published
    room("Active Living Client Services", "service", "KNA", "01", "104", "clients"),
    # libraries
    ("Taylor Family Digital Library", "service", "TFDL", "01", None,
     ("map", "Library_Points", "Taylor Family Digital Library", ""), "hours"),
    room("Bennett Jones Law Library", "service", "MFH", "02", "2340", "law"),
    room("Business Library", "service", "SH", "03", "301", "business"),
    room("Doucette Library", "service", "EDC", "03", "370", "doucette"),
    room("Gallagher Library", "service", "ES", "01", "170", "gallagher",
         ("map", "Library_Points", "Gallagher Library", "")),
    # student services
    room("Student Success Centre", "service", "TFDL", "03", None, "success"),
    room("Enrolment Services", "service", "HNSC", "2", "220", "registrar"),
    room("Health and Wellness Clinic", "service", "MSC", "03", "370", "wellness"),
    room("Student Accessibility Services", "service", "MSC", "04", "452", "access"),
    room("International Student Services", "service", "MSC", "02", "275", "iss"),
    room("Centre for Career and Personal Development", "service", "MSC", "01", "188", "career"),
    room("Life Design Hub", "service", "MSC", "01", "171", "career"),
    room("Campus Security", "service", "MSC", "02", "260", "unicard"),
    room("Campus Print Shop", "service", "EDT", "B1", "03", "printshop"),  # the plans print basement rooms with two digits
    service("Students' Union Office", "Students' Union Office", b="MSC", level="02", room="251"),
    service("Info Centre / Lost & Found", "Info Centre / Lost & Found", b="MSC", level="02", room="281"),
    service("SU Health and Dental Plan Office", "SU Health and Dental Office", b="MSC", level="03", room="352"),
    service("Dental Choice", "Dental Choice", b="MSC", level="03", room="360"),
    service("FYidoctors (optometrist)", "FYidoctors", level="01"),
    service("Clubs East", "Clubs East", b="MH", level="01", room="130", source="clubsmanual"),
    service("Clubs West", "Clubs West", b="MSC", level="02", room="279", source="clubsmanual"),
    service("Q Centre", "Q Centre", b="MH", level="02", room="210A"),
    service("Volunteer Services", "Volunteer Services", b="MH", level="02", room="225Z"),
    service("Campus Food Bank", "Campus Food Bank", b="MH", level="02", room="225Z"),
    ("Campus Food Hub (Crowsnest Hall)", "service", None, None, None,
     ("map", "Food_Services_Points", "Campus Food Hub", ""), "foodhub"),
    service("Campus Service Centre: Unicard, parking (International House)", "Parking & Transportation Services",
            source="unicard"),
    service("IT Support Centre", "IT Support Centre", b="MS", level="07", room="773", source="welcome"),
    service("Sport Medicine Centre", "Sport Medicine Centre", b="KNB", level="01", source="almap"),
    service("University Child Care Centre", "University Child Care Centre"),
    room("Office of the Student Ombuds", "service", "MSC", "02", "274", "welcome"),
    room("Student Legal Assistance", "service", "MFH", "03", "3390", "welcome"),
    # name labels only, no furniture (placeProps.ts)
    room("Women's Resource Centre", "service", "MSC", "04", "482", "welcome"),
    room("Sexual and Gender-Based Violence Support", "service", "MSC", "04", "488", "welcome"),
    # the equity office (ucalgary.ca/equity-diversity-inclusion) is now this office; Welcome Centre still says AD 116
    room("Office of Institutional Commitments", "service", "MT", "01", "116", "commitments"),
    # quiet, unusual and free: ABOUT has their hours
    room("Science Collections Room", "service", "BI", "05", "540", "collections"),
    *[room(f"Sensory-friendly room ({b} {number})", "service", b, level, number, "sensory") for b, level, number in (
        ("MSC", "04", "450"), ("MSC", "01", "171"), ("TFDL", "01", "160G"), ("TFDL", "03", "355D"))],
    # the page says "Kinesiology Atrium - Second Floor"; the block is inferred from the Study Spaces row "Atrium", KNB 146C
    room("Treadmill desks (Kinesiology Atrium)", "study", "KNB", "02", None, "kinstudy"),
    room("Treadmill desks (Kinesiology east entrance)", "study", "KNA", None, None, "kinstudy"),
    room("Treadmill desks (Hunter Student Commons)", "study", "HNSC", None, None, "treadmills"),
    room("Treadmill desks (Taylor Family Digital Library)", "study", "TFDL", None, None, "treadmills"),
    # bikes and parcels
    room("The Bike Root (bike co-op)", "service", None, None, None, "osm", ("osm", "n3835080337")),
    *[room("Bike repair stand", "service", None, None, None, "osm", ("osm", node))
      for node in ("n9712638480", "n9712638482", "n12525229600")],
    room("Amazon Locker (Gitta)", "service", None, None, None, "osm", ("osm", "n12236035748")),
    # Foothills campus
    food("Good Earth Coffeehouse", "Good Earth Coffeehouse", "HRIC", "HRIC", "G1", "cafe"),
    ("Medical Bookstore", "shop", "HSC", "G1", None, ("map", "University_Services_Points", "Medical Bookstore", ""), "map"),
    room("Health Sciences Library", "service", "HSC", "01", "1450", "hsl",
         ("map", "Library_Points", "Health Sciences Library", "")),
    room("Foothills Campus Main Fitness Centre", "gym", "CWPH", "01", "1D01", "foothills-fitness"),
    room("Health Sciences Centre Fitness Centre", "gym", "HSC", "B1", "B821", "foothills-fitness"),
    room("Student Affairs and Wellness Hub", "service", "HSC", "G1", "G740", "sawh"),
    room("Foothills Campus Community Pantry", "service", "HSC", "G1", None, "pantry"),
    room("ATM", "atm", "HSC", "G1", None, "foothills-floor"),
    room("Information Desk", "service", "HSC", "G1", None, "foothills-floor"),
    room("Security Office", "service", "HSC", "G1", None, "foothills-floor"),
    # Downtown campus
    room("Waves Coffee", "cafe", "DTC", "01", None, "dtc-about", ("osm", "n13319974202")),
    room("Downtown Campus Security Desk", "service", "DTC", "01", None, "dtc-students"),
    room("Continuing Education Student Services", "service", "DTC", "02", None, "dtc-students"),
    room("Downtown Campus Student Study Centre", "service", "DTC", "04", "428", "dtc-students"),
    # student clubs that a public page gives a room; last, so the ids of the others stay
    *[room(name, "club", b, level, number, source) for name, b, level, number, source in (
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
        ("NUTV", "MH", "03", "315", "nutv"))],
]

CALM = "Calm, quiet space"
MEDIA = "Student media"
# PLACES name -> what its card adds. "type": what it is, in the words people search; "note": its hours or whereabouts, as its source states them.
ABOUT = {
    "Science Collections Room": {"type": "Fossils, minerals, plants and animals", "note": "Mon to Fri 8:30 to 12:00 and 13:00 to 16:30"},
    "Sensory-friendly room (MSC 450)": {"type": CALM, "note": "8:00 to 17:00, days not stated"},
    "Sensory-friendly room (MSC 171)": {"type": CALM, "note": "Fri 9:00 to 11:00, in the Life Design Hub"},
    "Sensory-friendly room (TFDL 160G)": {"type": CALM, "note": "10:00 to 19:00, days not stated"},
    "Sensory-friendly room (TFDL 355D)": {"type": CALM, "note": "Tue 9:00 to 12:00, Thu 13:00 to 16:00"},
    "Treadmill desks (Kinesiology Atrium)": {"note": "Open to everyone, second floor of the atrium (block B by the campus map)"},
    "Treadmill desks (Kinesiology east entrance)": {"note": "Open to everyone, next to the Rex east entrance"},
    "Treadmill desks (Taylor Family Digital Library)": {"note": "On the main and upper floors"},
    "Clubs East": {"type": "Student clubs", "note": "Boardroom, meeting and study space, club lockers; no booking needed"},
    "Clubs West": {"type": "Student clubs", "note": "Clubs Office (MSC 279B), clubs lounge, boardrooms and club lockers"},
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
    "Engineering Students' Society (ESS)": {"note": "Office, weekdays 10:30 to 15:30, closed in university breaks"},
    "Mechanical Engineering Students' Society (MESS)": {"note": "Office; its homeroom is ENA 131"},
    "Student Organization for Aerospace Research (SOAR)": {"note": "Rocketry team"},
    "Engineering clubs and teams workspace": {"type": "Student clubs", "note": "Ask Schulich Technical Services for access"},
    "Commerce Undergraduate Society (CUS) shop": {"note": "Haskayne Hut, merchandise and locker rentals"},
    "Graduate Students' Association (GSA)": {"type": "Student association", "note": "Drop-in Tue to Thu 10:00 to 15:00"},
    "CJSW Radio": {"type": MEDIA, "note": "Room 312, Mon to Sat 10:00 to 17:00"},
    "The Gauntlet": {"type": MEDIA, "note": "Student newspaper"},
    "NUTV": {"type": MEDIA, "note": "Campus television, Mon to Fri 9:00 to 16:00"},
}

STUDY = "Study_Spaces"  # the map layer of SOURCES["study"]
# Rows of the layer picked by hand (2026-12-02) before the whole layer was listed: they keep their names, and so their ids
# (data/interiors hangs props on them). Every other row is named by its type, as the layer's NOTES give it.
STUDY_NAMES = {
    "SS 103": "Arts Student Lounge",
    "ENE 134": "Engineering Students' Association Lounge",
    "MS 626": "Computer Science Reading Room",
    "AD 109": "Study area (Administration atrium)",
    "ENG 122": "Study area (ENG 122)",
    "SH 216": "Study area (SH 216)",
    "SH 361": "Study area (SH 361)",
    "ST 138": "Study area (ST 138)",
    "TFDL 260": "Study area (TFDL 260)",
    "EDT 202": "Student work area (EDT 202)",
    "MH 215": "Food court seating (MH 215)",
    "MSC 249": "Food court seating (MSC 249)",
    "MSC 294C": "Food court seating (MSC 294C)",
    "MSC 249C": "Food court seating (MSC 249C)",
    "MSC 289": "Food court seating (MSC 289)",
    "MSC 258": "Food court seating (MSC 258)",
    "MH 201A": "Food court seating (MH 201A)",
    "MH 201B": "Food court seating (MH 201B)",
    "MH 201C": "Food court seating (MH 201C)",
    "MH 115B": "Food court seating (MH 115B)",
    "MH 115D": "Food court seating (MH 115D)",
    "ICT 136C": "Eating area (ICT 136C)",
    "EEEL 112": "Eating area (EEEL 112)",
    "MFH 154": "Eating area (MFH 154)",
    "KNA 102D": "Eating area (KNA 102D)",
}
LEVELS = {"Lower Level": "B1"}  # a guess, used only where the room number is not on the plans


def study_places(features, known):
    """Study Spaces features open to all students -> [(place entry, the row's attributes)], kind "study".
    known: our building ids. AVAILABILITY must be exactly "All Students": the rest are limited to a faculty, some days
    or a swipe card. STATUS (O, U, C) is not documented, so it is kept in the attributes and not used."""
    out = []
    for f in features:
        a = f["attributes"]
        if a["AVAILABILITY"] != "All Students":
            continue
        room = (a["ROOM"] or "").strip()
        code, _, number = room.partition(" ")
        b = code if code in known else None
        floor = (a["LOCATION"] or "").strip()
        level = LEVELS.get(floor) or "".join(c for c in floor if c.isdigit()) or None
        name = STUDY_NAMES.get(room) or (a["NOTES"] or "Study space").strip()
        at = ("ll", f["geometry"]["y"], f["geometry"]["x"], "study")
        out.append(((name, "study", b, level, (number or None) if b else None, at, "study"), a))
    return out
