"""What build_analysis.py and its parts share: the files they read, the terms, the main campus's rooms and classrooms, and the sources they name."""
import json
import math
from collections import Counter
from datetime import date
from pathlib import Path
from typing import NamedTuple

DATA = Path(__file__).resolve().parent.parent / "data"
MAIN = "Main UofC Campus"
MAIN_M = 1250  # metres from the map's origin: the other sites lie kilometres away
SEARCH = "https://csprd.my.ucalgary.ca/psp/csprd/EMPLOYEE/SA/c/COMMUNITY_ACCESS.CLASS_SEARCH.GBL?public=yes"
TOOL = "https://www.ucalgary.ca/student-services/calendar-scheduling/general-assignment-rooms/classroom-search-tool"


def read(name):
    return json.loads((DATA / name).read_text())


class Term(NamedTuple):
    id: str
    name: str
    first: str
    last: str
    fetched: str
    sections: list


def span(sections):
    """The first and last day most classes have; some run a week, or start late."""
    return Counter((m["from"], m["to"]) for s in sections for m in s["meetings"] if m.get("start")).most_common(1)[0][0]


def terms():
    """The terms in data/sections, oldest first."""
    held = [json.loads(f.read_text()) for f in sorted((DATA / "sections").glob("*.json"))]
    return [Term(t["term"], t["termName"], *span(t["sections"]), t["fetchedAt"], t["sections"]) for t in held]


def current(today=None):
    """The term to describe: the one on now, else the next to start, else the last. A term is held back until fetch_enrolment.py has read it."""
    held = [t for t in terms() if (DATA / f"enrolment/{t.id}.json").exists()]
    return next((t for t in held if t.last >= (today or date.today().isoformat())), held[-1])


def source(name, url, read_on, made=None, licence=None):
    return {"name": name, "url": url, "licence": licence, "read": read_on[:10], "made": made}


def sources():
    """Every source of the analyses; a file takes the ones it names (build_analysis.used)."""
    info, past = read("building_info.json"), read("class_buildings.json")
    return {
        # the plans and the tool's pages carry no read date: the day the plans were committed, and the day the pages were copied
        "plans": source("University of Calgary, floor plans (ArcGIS)", "https://ucalgary-gs.maps.arcgis.com", "2026-11-28", "2020 to 2025"),
        "classrooms": source("University of Calgary Classroom Search Tool", TOOL, "2026-12-05"),
        "osm": source("OpenStreetMap contributors", "https://www.openstreetmap.org/copyright", read("osm_ground.json")["fetched"], licence="ODbL 1.0"),
        "buildings": source("University of Calgary Facilities, building pages", "https://www.ucalgary.ca/facilities/buildings-grounds/buildings", info["fetched"]),
        "hours": source("University of Calgary Campus Security, UofC Building Hours",
                        "https://www.ucalgary.ca/risk/sites/default/files/teams/8/UofC-Building-Hours.pdf", info["hoursFetched"], info["hoursUpdated"]),
        "study": source("UCalgary Interactive Map: Study Spaces layer",
                        "https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/Study_Spaces/FeatureServer", "2026-12-18"),
        "calendar": source("University of Calgary Calendar (Coursedog)", "https://calendar.ucalgary.ca/courses", read("courses.json")["fetchedAt"]),
        "search": source("University of Calgary Class Schedule (public class search)", SEARCH, current().fetched),
        "past-rooms": source(past["credits"][0]["source"], past["credits"][0]["url"], past["fetched"], "Winter 2015 to winter 2024"),
    }


def main_campus():
    """Codes of the main-campus buildings with floor plans."""
    return {b for b, v in read("layout.json")["buildings"].items() if v.get("center") and math.hypot(*v["center"]) < MAIN_M}


def spaces(codes):
    """Every space the plans draw in these buildings."""
    return [{"building": b["id"], "floor": f["id"], "id": s["id"], "kind": s["kind"], "label": (s.get("label") or "").strip(), "area": s.get("areaM2") or 0}
            for b in read("campus.json")["buildings"] if b["id"] in codes for f in read(b["file"])["floors"] for s in f["spaces"]]


def classrooms(rooms):
    """The rooms the Classroom Search Tool lists, with their seats and what it says of step-free access. room_facts.json also holds
    a room list exported while signed in, which is not a public source, so only the tool's own part is read."""
    path = DATA / "room_facts.json"
    if not path.exists():
        raise SystemExit("no data/room_facts.json, where the classrooms' seats are: run npm run bake in viewer/")
    facts = {k: v["classroom"] for k, v in json.loads(path.read_text())["rooms"].items() if "classroom" in v}
    out = {}
    for r in rooms:
        key = f"{r['building']} {r['label']}".upper()
        # a label the plans print twice is the larger room
        if key in facts and (key not in out or r["area"] > out[key]["area"]):
            out[key] = {**r, "key": key, "seats": facts[key]["capacity"], "access": facts[key]["other"]}
    return [out[k] for k in sorted(out)]


def minute(text):
    """"0830" or "08:30" -> minutes after midnight."""
    return int(text[:2]) * 60 + int(text[-2:])


def finding(key, label, value, mark, sources, **more):
    return {"key": key, "label": label, "value": value, "mark": mark, "sources": sources, **more}
