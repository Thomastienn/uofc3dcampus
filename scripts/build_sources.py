"""Every outside source the app is made from -> data/sources.json, one row per source.

Usage: python3 scripts/build_sources.py   (run it after any fetch; tests/test_build_sources.py fails when it is out of date)

- name, url: who publishes it, and where
- gives: what we take from it
- script: the file of ours that reads it (a list copied out by hand: the one that holds or reads that list)
- licence: as the source or our notes on it state it, null where none is stated
- fetched: the day it was last read, "live" when the app reads it as it runs, null where the day was not recorded
- note: only where there is more to say
Rows come from the credits the data files already carry, and from OTHER for files that only name their source in a line
of text. Only committed files are read, so the result is the same on every checkout.
"""

import json
import re
from pathlib import Path

from fetch_notices import PAGES

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OSM = "https://www.openstreetmap.org/copyright"
ODBL, OGL_CANADA, OGL_CALGARY = "ODbL 1.0", "Open Government Licence - Canada", "Open Government Licence - City of Calgary"
VIEW_ONLY = "Free to view, not to redistribute"
AERIAL = ("The City of Calgary, EagleView (Pictometry)",
          "https://tiles.arcgis.com/tiles/AVP60cs0Q9PEA8rH/arcgis/rest/services/Pictometry_Calgary_Web_2026/MapServer")
HRDEM = ("Natural Resources Canada, HRDEM 1 m mosaic (LiDAR Calgary West 2020)",
         "https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b")
ESRI = ("Esri World Imagery (Esri, Maxar, Earthstar Geographics, and the GIS User Community)",
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer")
LOCAL = "The day is in {}, which is not committed."

# data files with credits -> the script that reads their sources. A url two of them credit belongs to the first, except OSM's.
CREDITED = {
    "map_layers.json": "fetch_map_layers.py",
    "amenities.json": "fetch_amenities.py",
    "lockers.json": "fetch_lockers.py",
    "printers.json": "fetch_printers.py",
    "event_rooms.json": "fetch_event_rooms.py",
    "places.json": "fetch_places.py",
    "facilities.json": "fetch_facilities.py",
    "courses.json": "fetch_courses.py",
    "programs.json": "fetch_programs.py",
    "sections/*.json": "fetch_sections.py",
    "class_buildings.json": "fetch_past_rooms.py",
    "busy/*.json":"fetch_past_rooms.py",
    "offered.json": "fetch_sections.py",
    "course_patterns.json": "fetch_sections.py",
    "city_trees.json": "fetch_city_trees.py",
    "parking_seen.json": "count_parked.py",
    "parking_seen_years/*.json": "count_parked.py",
    "parking.json": "fetch_parking.py",
    "academic_dates.json": "fetch_academic_dates.ts",
    "outlines.json": "fetch_outlines.py",
    "outline_facts.json": "fetch_outline_facts.py",
    "past_outlines.json": "fetch_past_outlines.py",
    "pass.json": "fetch_pass.py",
    "student_awards.json": "fetch_student_awards.py",
}
# topic of data/findings -> the script that reads its sources: (part of the url, script), the first that fits. A topic made only of
# sources that already have a row needs none.
FOUND = {
    "canopy": [("", "fetch_environment.py")],
    "climate-and-air": [("FactBook", "fetch_factbooks.py"), ("", "fetch_environment.py")],
    "counts": [("trafficcounts", "build_caltracs.py"), ("", "fetch_counts.py")],
    "energy": [("", "fetch_energy_plan.py")],
    "history": [("asc.ucalgary.ca", "fetch_built_history.py"), ("leed", "build_history.py")],
    "labs": [("", "fetch_page_facts.py")],
    "land": [("landsat", "fetch_landsat.py"), ("", "fetch_hard_surface.py")],
    "people-and-money": [("web.archive.org", "fetch_factbooks.py"), ("", "fetch_university_numbers.py")],
    "planned": [("6933-unw5", "fetch_city_permits.py"), ("", "fetch_capital_projects.py")],
    "power": [("", "fetch_environment.py")],
    "research": [("open.canada.ca", "fetch_nserc.py"), ("", "fetch_research_totals.py")],
    "safety": [("", "fetch_safety.py")],
    "space": [("", "fetch_factbooks.py")],
    "teaching-awards": [("", "fetch_teaching_awards.py")],
    "units": [("", "fetch_page_facts.py")],
    "wildlife": [("", "fetch_environment.py")],
    "works": [("", "fetch_city_permits.py")],
}
# start of a url -> its licence, for the rows that come from credits
LICENCES = {
    OSM: ODBL,
    "https://docs.ultralytics.com/": "AGPL-3.0",
    "https://doi.org/10.6084/m9.figshare.6007652": "CC0 1.0",
    "https://data.calgary.ca/d/tfs4-3wwa": "City of Calgary Open Data Terms of Use",
    "https://tiles.arcgis.com/tiles/AVP60cs0Q9PEA8rH/": VIEW_ONLY,
    "https://www.ucalgary.ca/facilities/buildings-grounds/buildings": "Site terms: descriptions and photos for personal use only",
}


# url -> the script that numbers read there by a person are written in, where the file that credits it is made by another
COPIED = {"https://doi.org/10.6084/m9.figshare.6007652": "busy_stay.py", "https://waitz.io/ucalgary": "busy_stay.py"}


def load(name):
    return json.loads((DATA / name).read_text())


def day(name, key="fetched"):
    """The day a data file says it was read; None when it does not say."""
    return (load(name).get(key) or "")[:10] or None


def row(name, url, gives, script, licence=None, fetched=None, note=None):
    return {"name": name, "url": url, "gives": gives, "script": script, "licence": licence, "fetched": fetched,
            **({"note": note} if note else {})}


def credited():
    """The rows of CREDITED. A url credited more than once is one row with everything it gives, as old as its oldest read."""
    rows = {}
    for pattern, script in CREDITED.items():
        for path in sorted(DATA.glob(pattern)):
            doc = json.loads(path.read_text())
            doc = doc.get("schedules", [doc])[-1]  # pass.json: the page is read for the newest only
            for c in doc["credits"]:
                url = c["url"].split(" ")[0]
                osm = url == OSM
                if path.name == "parking.json":  # the only file with a day per kind of source
                    read = doc["osmRead"] if osm else c.get("read")
                else:
                    read = c.get("read") or doc.get("fetched") or (doc.get("fetchedAt") or "")[:10] or None
                # OSM is read by many scripts on different days: a row for each
                r = rows.setdefault((url, script, read) if osm else url, row(
                    "OpenStreetMap contributors" if osm else c["source"], url, [], f"scripts/{COPIED.get(url, script)}",
                    next((v for k, v in LICENCES.items() if url.startswith(k)), None), read))
                if c["what"] not in r["gives"]:
                    r["gives"].append(c["what"])
                if read and r["fetched"]:
                    r["fetched"] = min(r["fetched"], read)
    return list(rows.values())


def found(have):
    """The sources of the findings that no other file credits. have: the urls that have a row."""
    rows = {}
    for path in sorted(DATA.glob("findings/*.json")):
        doc = json.loads(path.read_text())
        for s in doc["sources"].values():
            if s["url"] in have or s["url"].startswith("https://www.openstreetmap.org/"):
                continue
            script = next((f"scripts/{f}" for part, f in FOUND.get(doc["topic"], []) if part in s["url"]), None)
            if not script:
                raise SystemExit(f"no script in FOUND for {doc['topic']}: {s['url']}")
            r = rows.setdefault((s["name"], s["url"], script), row(s["name"], s["url"], [], script, s["licence"], s["read"]))
            r["gives"].append(doc["title"])
    return list(rows.values())


def feeds():
    """The event calendars and the pages of their offers, read off the app's own list of them."""
    text = (ROOT / "viewer/src/events/feeds.ts").read_text()
    return [row(host, page, ["Public events"], "viewer/src/events/feeds.ts", fetched="live")
            for host, page in re.findall(r'\{ id: .*? host: "(.*?)",.*? page: "(.*?)"', text)] + [
            row(name, url, ["Free seats for students"], "viewer/src/events/feeds.ts", fetched=read)
            for name, url, read in re.findall(r'offer: \{ text: ".*?", name: "(.*?)", url: "(.*?)", read: "(.*?)"', text)]


def other():
    """Sources of the files that carry no credits list."""
    hours, clubs = load("hours.json"), load("clubs.json")
    booked = re.search(r"fetched (\d{4}-\d\d-\d\d)", load("bookable.json")["note"])
    enrolment = [json.loads(p.read_text()) for p in sorted(DATA.glob("enrolment/*.json"))]
    return [
        # credited like the sections, but the same url there belongs to fetch_sections.py
        row(enrolment[0]["credits"][0]["source"], enrolment[0]["credits"][0]["url"], [d["credits"][0]["what"] for d in enrolment],
            "scripts/fetch_enrolment.py", fetched=min(d["from"] for d in enrolment)[:10]),
        row("Students' Union, ClubHub", "https://suuofc.campuslabs.ca/engage/organizations", ["Student clubs: what each does, its categories and page"], "scripts/fetch_clubs.py", fetched=clubs["read"]),
        row("Students' Union, Clubs Week", clubs["page"], ["Clubs' tables at Clubs Week"], "scripts/fetch_clubs.py", fetched=clubs["read"]),
        row("University of Calgary, floor plans (ArcGIS)", "https://ucalgary-gs.maps.arcgis.com",
            ["Floor plans: rooms, walls, doors, stairs"], "scripts/parse_floorplans.py",
            note="One PDF per building, downloaded by hand. Each building's data file has its address, checksum and creation date."),
        *(row(c["source"], c["url"], [f"{fid.replace('/F', ' floor ')}: {c['what']}"], "scripts/parse_floorplans.py", "Free to view, not to redistribute", c["date"], note="Read by eye: data/plan_manual.json.")
          for fid, f in load("plan_manual.json")["floors"].items() for c in f["credits"]),
        *(row(c["source"], c["url"], [f"{fid.replace('/F', ' floor ')}: {c['what']}"], "scripts/build_tall_spaces.py", "Free to view, not to redistribute", c["date"], note="Read by eye: data/tall_manual.json.")
          for fid, rooms in load("tall_manual.json")["rooms"].items() for c in rooms),
        row("University of Calgary Campus Security, UofC Building Hours", hours["source"],
            ["Building hours", "Buildings secured 24 hours"], "scripts/fetch_hours.py", fetched=hours["fetched"]),
        row("University of Calgary Libraries booking system (Springshare LibCal)", load("bookable.json")["source"],
            ["Bookable rooms and equipment"], "scripts/fetch_bookable.py", fetched=booked and booked[1]),
        row("University of Calgary Libraries booking system (Springshare LibCal)", "https://workrooms.ucalgary.ca/reserve/eeel",
            ["Bookable workrooms in EEEL and the number to call for a locked one"], "scripts/fetch_bookable.py", fetched=booked and booked[1]),
        row("University of Calgary Libraries booking system (Springshare LibCal)", "https://workrooms.ucalgary.ca",
            ["Free times of bookable rooms"], "viewer/src/booking/libcal.ts", fetched="live"),
        row("Schulich School of Engineering booking system (Springshare LibCal)", "https://schulich.libcal.com",
            ["Engineering's study and meeting rooms and their free times"], "viewer/src/booking/libcal.ts", fetched="live"),
        row("University of Calgary Libraries occupancy page", "https://library.ucalgary.ca/occupancy/tfdl",
            ["How full TFDL's floors and study areas are"], "viewer/src/occupancy/read.ts", fetched="live"),
        row("University of Calgary Active Living facility schedules", "https://schedules.oval.ucalgary.ca/KnesGyms.aspx",
            ["When the Kinesiology gyms and studios are booked for exams", "Drop-in times in the gyms"], "viewer/src/recreation/read.ts", fetched="live",
            note="Other groups' bookings on these pages are never shown."),
        row("University of Calgary Active Living facility schedules", "https://schedules.active-living.ucalgary.ca/KnesOpenTrackTimes.aspx",
            ["Drop-in times on the indoor running track"], "viewer/src/recreation/read.ts", fetched="live"),
        row("University of Calgary Active Living pool schedule", "https://active-living.ucalgary.ca/facilities/aquatic-centre/pool-schedule-hours",
            ["Swim times and closed days at the Aquatic Centre"], "viewer/src/recreation/pool.ts", fetched="live"),
        row("Olympic Oval, Recreational Skating", "https://schedules.oval.ucalgary.ca/RecreationalSkating.aspx",
            ["Skating times at the Olympic Oval, and who may skate"], "viewer/src/recreation/read.ts", fetched="live"),
        row("University of Calgary Active Living, UCalgary Students", "https://active-living.ucalgary.ca/memberships-drop/ucalgary-students",
            ["Who may drop in, where wristbands are given out, and which room leads to the running track"], "viewer/src/recreation/sessions.ts", fetched="2026-12-18",
            note="Read by hand."),
        row("University of Calgary Registrar, Exams", "https://www.ucalgary.ca/registrar/grades-and-exams/exams",
            ["Rooms with assigned exam seats and where the seating lists go up"], "viewer/src/recreation/exams.ts", fetched="2026-12-17",
            note="Read by hand. The lists themselves name students and are never collected."),
        row("University of Calgary Dining (Aramark MyDiningHub)", "https://ucalgary.mydininghub.ca/en/locations",
            ["Food outlet hours"], "scripts/fetch_dining.py", "Site terms: individual use only, not to be republished",
            note=LOCAL.format("data/dining.json")),
        row("University of Calgary Astra room list", "https://ca.aaiscloud.com/UCalgary/", ["Room types and capacities"],
            "scripts/astra_rooms.py", fetched="2026-12-05", note="Exported by hand while signed in; not committed."),
        row("University of Calgary Classroom Search Tool",
            "https://www.ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/classroom-search-tool",
            ["Classroom facts: desks, boards, screens"], "scripts/astra_rooms.py", note="Read from local copies; not committed."),
        row("University of Calgary Geospatial Services, Indoor Building Routes map",
            "https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/223/Indoor%20Routes%20Map%20-%20s%20-%2020251104.pdf",
            ["Indoor routes between buildings"], "scripts/fetch_indoor_routes.py", "May not be reproduced",
            note="Kept local; not committed."),
        *(row("OpenStreetMap contributors", OSM, [gives], "scripts/fetch_osm.py", ODBL, day(file)) for file, gives in (
            ("osm.json", "Building outlines"), ("osm_paths.json", "Walkways and entrances"),
            ("osm_ground.json", "Roads, ground areas, stops and street furniture"), ("osm_bus.json", "Bus routes"))),
        row("OpenStreetMap contributors", OSM, ["Campus features: shops, emergency equipment, post boxes and the like"],
            "scripts/osm_places.py", ODBL, day("osm_pois.json")),
        row("OpenStreetMap contributors", OSM, ["Everything mapped on and around campus, every tag"], "scripts/osm_all.py", ODBL, day("osm_all.json")),
        row("OpenStreetMap contributors", OSM, ["Outlines of the buildings around campus"], "scripts/fetch_surroundings.py", ODBL),
        row(*HRDEM, ["Ground heights"], "scripts/fetch_terrain.py", OGL_CANADA, day("terrain.json")),
        row(*HRDEM, ["Trees and their heights"], "scripts/fetch_trees.py", OGL_CANADA, day("trees.json")),
        row(*HRDEM, ["Shrubs and their heights"], "scripts/build_shrubs.py", OGL_CANADA, day("trees.json"),
            note="Found by a rule, not surveyed: low growth in the LiDAR that is dark green in Esri's aerial. Some are missing or wrong; their species is unknown."),
        row(*HRDEM, ["Bridge deck heights"], "scripts/osm_decks.py", OGL_CANADA, day("osm_paths.json")),
        row(*HRDEM, ["Heights and roof shapes of the buildings around campus"], "city/pipeline/s3_dem.py", OGL_CANADA),
        row(*HRDEM, ["Roof heights of campus buildings"], "models/_tools/lidar_heights.py", OGL_CANADA),
        row("City of Calgary Open Data, 3D Buildings - Citywide", "https://data.calgary.ca/d/cchr-krqg",
            ["Building heights"], None, OGL_CALGARY, note="Looked up by hand for single models (their refs/SOURCES.md)."),
        row(*AERIAL, ["Building sites as they stood in September 2026"], None, VIEW_ONLY, note="Drawn off by eye: data/worksites_manual.json."),
        row(*AERIAL, ["The pale and dark slabs of campus's squares"], "scripts/trace_bands.py", VIEW_ONLY, day("paving_bands.json", "read"),
            note="Rows of slabs under a tree or a roof are a guess."),
        row(*AERIAL, ["Which trees are conifers, where no record says"], "scripts/trace_tree_kinds.py", VIEW_ONLY, day("tree_kinds.json", "read"),
            note="A guess from the colour and shape of their crowns, on the main campus."),
        row("City of Calgary Open Data, Streetlight Poles", "https://data.calgary.ca/d/vt3t-jpfj", ["Street lights on public roads"],
            "scripts/fetch_lamps.py", OGL_CALGARY, day("lamps.json")),
        row("City of Calgary Open Data, Streetlight Poles", "https://data.calgary.ca/d/vt3t-jpfj", ["The city's street lights seen from afar at night"],
            "scripts/fetch_city_lights.py", OGL_CALGARY, "2026-12-31"),
        row("City of Calgary Open Data, 3D Buildings - Citywide", "https://data.calgary.ca/d/cchr-krqg", ["The city's buildings past campus: places, sizes, heights and roof pitches"],
            "scripts/fetch_city_buildings.py", OGL_CALGARY, "2027-01-01", "From aerial LiDAR of 2018 and 2020. The colours of their walls and their lit windows are made up."),
        row(*HRDEM, ["Hills and trees of the city past campus"], "scripts/fetch_city_land.py", OGL_CANADA, "2027-01-01", "Which of those trees are conifers is a guess from the shape of the crown, right for about three in four."),
        row(*ESRI, ["Satellite picture of the ground"], "scripts/fetch_satellite.py", "Non-commercial personal use",
            note="Its shadows are taken out. What lay in them is filled in from the sunlit ground beside them: a guess, not seen."),
        row(*ESRI, ["Street lights inside campus, marked by eye"], "scripts/lamp_crops.py", "Non-commercial personal use"),
        row("Google Maps satellite and Street View", "https://www.google.com/maps", ["Tree kinds, checked by eye"],
            "scripts/fetch_trees.py", note="Viewed only, in December 2026; no imagery stored."),
        row("Copernicus DEM GLO-90 (DLR e.V., Airbus Defence and Space, European Union, ESA)",
            "https://registry.opendata.aws/copernicus-dem/", ["The Rockies on the horizon"], "scripts/fetch_horizon.py",
            "Copernicus licence, credit required"),
        row("Poly Haven, Kloofendal 48d Partly Cloudy (Greg Zaal, Jarod Guest)", "https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky",
            ["The shapes of the clouds"], "scripts/fetch_clouds.py", "CC0", "2026-12-25"),
        row("Poly Haven, Concrete Wall 008, Gravel Concrete 02, Gravel Floor 02 (Charlotte Baglioni, Dario Barresi, Dimitrios Savva, Jenelle van Heerden)", "https://polyhaven.com/textures",
            ["The grain of concrete, pebbled and gravelled walls and roofs"], "models/_shared/scans.py", "CC0", "2027-01-02"),
        row("ambientCG, Leaking 001, 004 and 008", "https://ambientcg.com/list?q=leaking", ["Rain stains on walls"], "models/_shared/scans.py", "CC0", "2027-01-02",
            "Which stretch of a wall is stained is made up, as are the dried ponds and mended spots on flat roofs."),
        row("City of Calgary Open Data, Calgary Transit Scheduling Data", load("transit_timetable.json")["source"],
            ["When the buses and CTrains on the map run"], "scripts/fetch_transit_timetable.py", OGL_CALGARY, day("transit_timetable.json")),
        row("Bright Star Catalogue, 5th Revised Ed. (Hoffleit & Warren, 1991; CDS V/50)", "https://cdsarc.cds.unistra.fr/viz-bin/cat/V/50",
            ["The stars of the night sky"], "scripts/fetch_stars.py", fetched="2026-12-23", note="Read from the copy at tdc-www.harvard.edu. States no licence."),
        row("Environment Canada", "https://weather.gc.ca/", ["Weather warnings and air quality"], "viewer/src/warnings/read.ts", fetched="live"),
        row("City of Calgary Open Data, air quality near real time", "https://data.calgary.ca/d/g9s5-qhu5", ["Air quality near campus"],
            "viewer/src/warnings/read.ts", OGL_CALGARY, "live"),
        row("Open-Meteo", "https://open-meteo.com/", ["Weather"], "viewer/src/life/weather.ts", "CC BY 4.0", "live"),
        row("Minish Lab, potion-base-32M (distilled from BAAI bge-base-en-v1.5)", "https://huggingface.co/minishlab/potion-base-32M",
            ["What words mean, for search"], "scripts/fetch_word_vectors.py", "MIT", "2026-12-26"),
        row("wordfreq (Robyn Speer)", "https://github.com/rspeer/wordfreq", ["The most common English words, for search"],
            "scripts/fetch_word_vectors.py", "CC BY-SA 4.0", "2026-12-26"),
        *(row(name, url, ["Offices of the instructors the class search names"], "scripts/fetch_instructor_offices.py",
              fetched=min(o["read"] for o in load("instructor_offices.json").values()))
          for name, url in (("UCalgary Profiles", "https://profiles.ucalgary.ca/people-directory"),
                            ("Haskayne School of Business, directory", "https://haskayne.ucalgary.ca/contacts/directory"))),
        *(row(s["name"], s["url"], ["Staff: names, jobs, offices, work email and phone"], "scripts/fetch_staff.py", s["licence"], s["read"])
          for s in load("staff.json")["sources"].values()),
    ]


def awards():
    """The single awards' sources. NSERC's page has a second row, from found(), as another script reads its totals."""
    return [row(s["name"], s["url"], ["Single research awards"], "scripts/fetch_awards.py", s["licence"], s["read"])
            for s in load("awards.json")["sources"].values()]


def work_terms():
    """The pages the co-op and internship programs were copied out of by hand, with the day each was last seen to say the same."""
    doc, whole, rows = load("work_terms_manual.json"), load("page_facts.json")["whole"], {}
    for p in doc["programs"]:
        for s in p["sources"]:
            rows.setdefault(s["url"], row(s["source"], s["url"], ["Co-op and internship programs"], "data/work_terms_manual.json",
                                          fetched=max(doc["read"], whole.get(s["url"], {}).get("read", ""))))
    return list(rows.values())


def notices():
    """The pages read for announcements. The Registrar's has a second row, from found(), as another script reads its units."""
    return [row(name, page, ["Announcements: closures and outages"], "scripts/fetch_notices.py", fetched="live") for _, name, page, _, _ in PAGES]


def build():
    rows = credited() + other() + feeds()
    return {"formatVersion": 1, "sources": rows + found({r["url"] for r in rows}) + awards() + work_terms() + notices()}


if __name__ == "__main__":
    doc = build()
    (DATA / "sources.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    undated = sum(r["fetched"] is None for r in doc["sources"])
    print(f"wrote {len(doc['sources'])} sources to data/sources.json, {undated} with no read date")
