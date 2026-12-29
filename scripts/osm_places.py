"""Every mapped feature of the main campus in OpenStreetMap -> data/osm_pois.json, and the ones fetch_places.py lists.

Usage: python3 scripts/osm_places.py    then python3 scripts/fetch_places.py

osm_pois.json keeps each element with all its tags, the University District's too (it is inside the OSM grounds way).
osm_entries() turns the core campus ones into places by RULES, unless places_list.py already has them (same place by
name, or its OSM id) or SKIP says why not. Tags with no rule are counted and printed, so nothing is dropped unseen.
"""

import json
import math
import re
from collections import Counter
from datetime import date
from pathlib import Path

from build_layout import to_world
from fetch_amenities import CAMPUS
from fetch_osm import in_core, overpass

ROOT = Path(__file__).resolve().parent.parent
KEYS = ("amenity|shop|office|leisure|tourism|historic|healthcare|craft|club|emergency|information|man_made|indoor|room|"
        "building|barrier|sport")

# (OSM key, value or None for any) -> (place kind, what it is when the kind's label is too broad). First match wins.
RULES = [
    (("amenity", "cafe"), ("cafe", None)),
    *[(("amenity", v), ("food", None)) for v in ("fast_food", "restaurant", "pub", "bar", "food_court", "ice_cream")],
    *[(("amenity", v), ("atm", None)) for v in ("atm", "bank")],
    (("amenity", "theatre"), ("venue", None)),
    (("amenity", "post_box"), ("service", "Post box")),
    (("amenity", "library_dropoff"), ("service", "Library book return")),
    (("amenity", "parcel_locker"), ("service", "Parcel locker")),
    (("amenity", "bicycle_repair_station"), ("service", "Bike repair stand")),
    (("amenity", "motorcycle_parking"), ("service", "Motorcycle parking")),
    (("amenity", "scooter_parking"), ("service", "Scooter parking")),
    (("amenity", "smoking_area"), ("service", "Smoking area")),
    (("amenity", "recycling"), ("service", "Recycling")),
    (("vending", "parking_tickets"), ("service", "Parking pay station")),
    (("information", "map"), ("service", "Campus map board")),
    (("information", "office"), ("service", "Information desk")),
    *[(("amenity", v), ("service", None)) for v in ("library", "clinic", "dentist", "kindergarten", "childcare",
                                                   "social_centre", "community_centre")],
    (("emergency", "defibrillator"), ("emergency", "Defibrillator (AED)")),
    (("emergency", "first_aid_kit"), ("emergency", "First aid kit")),
    (("emergency", "phone"), ("emergency", "Emergency phone")),
    (("leisure", "playground"), ("outdoor", "Playground")),
    (("leisure", "outdoor_seating"), ("outdoor", "Outdoor seating")),
    (("leisure", "picnic_table"), ("outdoor", "Picnic table")),
    (("leisure", "firepit"), ("outdoor", "Fire pit")),
    (("amenity", "bbq"), ("outdoor", "Barbecue")),
    (("leisure", "pitch"), ("sport", "Sports field")),
    (("leisure", "sports_centre"), ("gym", None)),
    (("tourism", "artwork"), ("art", None)),
    (("historic", "memorial"), ("art", "Memorial")),
    (("office", None), ("service", "Office")),
    (("amenity", "pharmacy"), ("shop", None)),
    (("leisure", "garden"), ("outdoor", "Garden")),
    (("leisure", "park"), ("outdoor", "Park")),
    (("shop", None), ("shop", None)),
]

# On the core campus in OSM and matching a rule, but not listed: OSM id -> why.
SKIP = {
    # the same place under another name in places_list.py
    "n301299599": "Tim Hortons Express: one counter with Tim Hortons (2022 photospheres)",
    "n12251409155": "Campus Vision: listed as FYidoctors, the campus map's name",
    "n12251423812": "security office without a name: listed as Campus Security",
    "n4224079893": "The Nest: the room is now the Campus Food Hub (The Gauntlet, 2024-01-30)",
    "n12251409180": "Information Center: listed as Info Centre / Lost & Found",
    "w469601882": "The Atrium (AD): listed as the study area AD 109",
    "w119065140": "Childcare Centre: listed as University Child Care Centre",
    # gone, or contradicted by a newer source
    "n2755022509": "On The Go (EEEL): last edited 2015, not on the Food Services page",
    "n301299592": "Oriental Wok: not on the Food Services page or the campus map",
    "w990215865": "Bird Nest Scooter Pickup: a 2021 scooter company kiosk, no newer source",
    # drawn as a model that search already lists (models/ART_*, SPT_*)
    "n2762619626": "ART_PRAIRIE_CHICKEN", "n2762619790": "ART_GARDEN_OF_LEARNING", "n2762720949": "ART_MAGYAR_GATEWAY",
    "n2762720954": "ART_UCALGARY_ARCH", "n2762720959": "ART_L_STRADDLE", "n2762720961": "ART_CATHEDRAL_EVENING",
    "n2762720966": "ART_STRUCTURAL_STEEL", "n2762720970": "ART_SPEED_SKATER", "n2762720973": "ART_SPIRE",
    "n12247594857": "ART_GEOMATICS", "w270510065": "SPT_CASCADE_COURTS",
    **{f"w{i}": "a tennis court of SPT_CASCADE_COURTS" for i in (1123732211, 1123732212, 1123732213, 1123732214)},
    "w189431070": "SPT_FIELD_2", "w189431069": "SPT_FIELD_4", "w189431067": "SPT_FIELD_5", "w189431065": "SPT_FIELD_6",
    "w189431063": "SPT_FIELD_7",
    # left out by the content rules (docs/research/places.md)
    "n12251409149": "Graduate Labour Union: advocacy",
}
NAMED_ONLY = {"Garden", "Park"}  # unnamed ones are flower beds and lawns
UNNAMED_ART = "artwork or memorial without a name: cannot tell it from the ones left out on purpose"
SAME_M = 40  # a listed place this near with a name in common is the same one
COMMON = {"the", "of", "and", "university", "calgary", "hall", "centre", "center", "cafe", "campus", "co"}


def ref(e):
    return f"{e['type'][0]}{e['id']}"


def fetch():
    """Every campus element with one of KEYS, with all its tags -> data/osm_pois.json."""
    els = overpass(f'[out:json][timeout:120];way({CAMPUS});map_to_area->.c;nwr(area.c)[~"^({KEYS})$"~"."];out center tags;')
    pois = [{"osm": ref(e), "at": [c["lat"], c["lon"]], "tags": e["tags"]} for e in els for c in [e.get("center", e)]]
    doc = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL", "fetched": date.today().isoformat(),
           "note": "at: [lat, lon], a way's or relation's centre; tags: all of them, as given",
           "pois": sorted(pois, key=lambda p: p["osm"])}
    rows = ",\n".join(json.dumps(p, ensure_ascii=False) for p in doc.pop("pois"))
    (ROOT / "data" / "osm_pois.json").write_text(json.dumps(doc, ensure_ascii=False)[:-1] + ', "pois": [\n' + rows + "\n]}\n")
    print("wrote", len(pois), "features to data/osm_pois.json")


def rule(tags):
    """-> (place kind, type or None), or None when no rule lists it. An empty shop unit is no shop."""
    if tags.get("shop") == "vacant":
        return None
    return next((to for (k, v), to in RULES if k in tags and v in (None, tags[k])), None)


def name_words(name):
    return set(re.findall(r"[a-z0-9]+", name.lower().replace("'", "").replace("’", ""))) - COMMON


def listed(name, at, places):
    """Whether one of the places is this one: within SAME_M, with a word of its name in common."""
    words = name_words(name)
    return any(math.dist(at, (p["x"], p["z"])) <= SAME_M and words & name_words(p["name"]) for p in places)


def osm_entries(pois, places, used):
    """Campus features to list besides `places` -> ([(name, kind, type, poi)], notes). used: OSM ids places_list.py names."""
    out, notes, ignored = [], [], Counter()
    for p in pois:
        t = p["tags"]
        if not in_core(*p["at"]) or p["osm"] in used:
            continue
        to = rule(t)
        if to is None or (to[1] in NAMED_ONLY and "name" not in t):
            ignored[next(f"{k}={t[k]}" for k in KEYS.split("|") if k in t)] += 1
            continue
        kind, what = to
        name = t.get("name")
        why = SKIP.get(p["osm"]) or (UNNAMED_ART if kind == "art" and not name else None)
        if why:
            notes.append(f"OSM {p['osm']} not listed: {why}")
        elif name and listed(name, to_world([p["at"]])[0], places):
            continue  # a place already there, from a better source: osm_facts.py gives it this one's tags
        elif not name and not what:
            notes.append(f"OSM {p['osm']} not listed: no name, {kind}")
        else:
            out.append((name or what, kind, what, p))
    notes.append("OSM tags with no rule: " + ", ".join(f"{k} {n}" for k, n in ignored.most_common()))
    return out, notes


if __name__ == "__main__":
    fetch()
