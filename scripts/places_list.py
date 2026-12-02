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
    "gymnastics": ("Gymnastics centre", "UCalgary Active Living: Facilities", "https://active-living.ucalgary.ca/facilities"),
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
    "bookstore": ("Bookstore", "UCalgary Bookstore", "https://shop.ucalgary.ca/store-info/contact-us"),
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
    food("Tim Hortons", "Tim Horton's", "", "MH", "02", "cafe"),
    room("Tim Hortons Express", "cafe", "MH", "02", None, "food", ("osm", "n301299599")),
    food("Umi Sushi Express", "Umi Sushi Express", "", "MSC", "02"),
    food("Jugo Juice", "Jugo Juice", "", "MH", "01"),
    food("OPA! of Greece", "OPA! of Greece", "", "MH", "01"),
    food("Subway", "Subway", "MH", "MH", "01"),
    food("Starbucks", "Starbucks", "MSC", "MSC", "01", "cafe"),
    food("The Den", "The Den", "", "MH", "01"),
    room("The Black Lounge", "food", "MH", "02", None, "food", ("osm", "n196626183")),
    food("Last Defence Lounge", "Last Defence Lounge (LDL)", "", "MSC", "03"),
    room("Chaiiwala of London", "cafe", "MSC", None, None, "food"),
    # food and coffee elsewhere
    food("Good Earth Coffeehouse", "Good Earth Coffeehouse", "TFDL", "TFDL", "01", "cafe"),
    food("Good Earth Coffeehouse", "Good Earth Coffeehouse", "ICT", "ICT", "01", "cafe"),
    room("Good Earth Coffeehouse", "cafe", "EDC", None, None, "food"),
    food("Konz Pizza", "Konz Pizza", "", "ICT", "01"),
    food("The Market (Phil & Sebastian)", "The Market (Phil & Sebastian Coffee)", "", "MTH", "2", "cafe"),
    food("The Exchange (D.O.P.)", "The Exchange (D.O.P.)", "", "MTH", "2"),
    food("The Hot Seat", "The Hot Seat", "", "MTH", "2"),
    food("Quick Eats", "Quick Eats", "", "MTH", "2"),
    food("Brew & Blendz", "Brew & Blendz", "", "MFH", "01", "cafe"),
    food("Cinnzeo", "Cinnzeo Bakery Cafe", "", "SS", "01", "cafe"),
    food("The Landing", "The Landing", "", "DC", None),
    food("Domino's (Yamnuska Hall)", "Domino's Pizza", "", None, None),
    food("Starbucks (Yamnuska Hall)", "Starbucks Coffee", "Yamnuska", None, None, "cafe"),
    food("Subway (Yamnuska Hall)", "Subway", "Yamnuska", None, None),
    # vending
    ("Pizza Forno", "vending", None, None, None, ("ll", 51.080312, -114.132548, "forno"), "food"),
    room("Vicky Vending", "vending", "DC", None, None, "food"),
    # shops
    room("UCalgary Bookstore", "shop", "MSC", "01", "155", "bookstore",
         ("map", "University_Services_Points", "Bookstore", "")),
    retail("Bound & Copied", "Bound & Copied", "MSC", "01"),
    retail("Dopamine Dreams", "Dopamine Dreams", "MH", "01"),
    retail("Tri Hub Swimwear & Multisport", "Tri Hub Swimwear & Multisport", "MSC", "01"),
    retail("Stör", "The Stor", "MSC", "02"),
    retail("I.D.A. Varsity Drugstore", "IDA Varsity Drugstore", "MSC", "02"),
    # banks and ATMs
    service("RBC Royal Bank (branch)", "Royal Bank of Canada", level="01", kind="atm"),
    service("BMO ATM", "Bank of Montreal", level="01", kind="atm"),  # two points on the map
    *[room(f"{bank} ATM", "atm", "MH", "02", None, "tenants", ("osm", node))
      for bank, node in (("RBC", "n12251409187"), ("CIBC", "n12251409195"), ("Scotiabank", "n12251423805"),
                         ("TD", "n12251423825"))],
    # gym and recreation
    room("Fitness Centre", "gym", "KNB", "01", "155", "living", ("osm", "n3835030368")),
    room("Gold Fitness Alcove", "gym", "KNA", "01", "109A", "living"),
    room("Racquet Centre", "gym", "KNA", "01", "169", "living", ("osm", "n3836767672")),
    room("Aquatic Centre", "gym", "KNA", None, None, "living", ("osm", "n3836767673")),
    room("Climbing Wall", "gym", "KNB", "B1", "80", "climb"),
    room("Bouldering Wall", "gym", "KNA", "B1", None, "living"),
    room("Outdoor Centre", "gym", "KNB", "01", "185", "living",
         ("map", "University_Services_Points", "Outdoor Centre", "")),
    room("Gymnastics Centre", "gym", "KNB", None, None, "gymnastics"),
    room("Red Gym", "gym", "KNA", "01", None, "living", ("osm", "w749349006")),
    room("Gold Gym", "gym", "KNA", "01", None, "living", ("osm", "w749349007")),
    poi("Jack Simpson Gym", "Jack Simpson Gym"),
    poi("Olympic Oval", "Olympic Oval", "OO"),
    room("Active Living Client Services", "service", "KNA", "01", "104", "clients"),
    # libraries
    ("Taylor Family Digital Library", "service", "TFDL", None, None,
     ("map", "Library_Points", "Taylor Family Digital Library", ""), "map"),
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
    service("Students' Union Office", "Students' Union Office", b="MSC", level="02", room="251"),
    service("Info Centre / Lost & Found", "Info Centre / Lost & Found", b="MSC", level="02", room="281"),
    service("SU Health and Dental Plan Office", "SU Health and Dental Office", b="MSC", level="03", room="352"),
    service("Dental Choice", "Dental Choice", b="MSC", level="03", room="360"),
    service("FYidoctors (optometrist)", "FYidoctors", level="01"),
    service("Q Centre", "Q Centre", b="MH", level="02", room="210A"),
    service("Volunteer Services", "Volunteer Services", b="MH", level="02", room="225Z"),
    service("Campus Food Bank", "Campus Food Bank", b="MH", level="02", room="225Z"),
    ("Campus Food Hub (Crowsnest Hall)", "service", None, None, None,
     ("map", "Food_Services_Points", "Campus Food Hub", ""), "foodhub"),
    service("Campus Service Centre: Unicard, parking (International House)", "Parking & Transportation Services",
            source="unicard"),
    service("IT Support Centre", "IT Support Centre"),
    service("Sport Medicine Centre", "Sport Medicine Centre"),
    service("University Child Care Centre", "University Child Care Centre"),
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
]
