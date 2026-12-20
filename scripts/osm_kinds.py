"""What an OpenStreetMap element is on our map, from its tags: the kind of an area, a line, a marker or a piece of street
furniture. fetch_osm.py ground() sorts its elements with these. Pure, tested in tests/test_osm_kinds.py."""

ROADS = {"motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link", "secondary", "secondary_link",
         "tertiary", "tertiary_link", "residential", "unclassified", "service", "living_street", "busway"}
PATHS = {"footway", "path", "cycleway", "pedestrian", "steps", "track", "bridleway"}


def area_kind(t):
    """OSM tags -> map area kind (viewer colours and legend), or None to drop."""
    if t.get("railway") == "platform" or t.get("public_transport") == "platform":
        return "platform"
    if t.get("natural") == "water" or t.get("waterway") == "riverbank" or t.get("landuse") in ("reservoir", "basin"):
        return "water"
    if t.get("natural") in ("wood", "scrub") or t.get("landuse") == "forest":
        return "wood"
    if t.get("leisure") == "pitch":
        return "pitch"
    if t.get("leisure") == "track":
        return "track"
    if t.get("area:highway") == "traffic_island":
        return "island"
    if t.get("amenity") in ("parking", "bicycle_parking") and t.get("parking") not in ("underground", "multi-storey"):
        return "parking"
    if t.get("highway") in PATHS or t.get("place") == "square":  # pedestrian plazas mapped as areas
        return "plaza"
    if t.get("leisure") in ("park", "garden", "golf_course", "playground", "dog_park") or t.get("natural") == "grassland" or \
            t.get("landuse") in ("grass", "meadow", "recreation_ground", "village_green", "cemetery"):
        return "grass"
    return None


def line_kind(t):
    """OSM way tags -> map line kind, or None. Tunnels and indoor corridors are left to the floorplans."""
    if t.get("tunnel") in ("yes", "building_passage") or t.get("area") == "yes" or t.get("indoor") == "yes":
        return None
    if t.get("railway") in ("light_rail", "rail"):
        return "rail"
    return "road" if t.get("highway") in ROADS else "path" if t.get("highway") in PATHS else None


def marker(e):
    """OSM element -> (list, item) for the map markers: bus stops, train stations and stop positions, named car parks; or None."""
    t = e.get("tags", {})
    if e["type"] == "node":
        at = [e["lat"], e["lon"]]
    else:  # way or relation: vertex mean of its geometry, good enough for a label
        pts = [p for m in e.get("members", [e]) for p in m.get("geometry", [])]
        if not pts:
            return None
        at = [round(sum(p["lat"] for p in pts) / len(pts), 7), round(sum(p["lon"] for p in pts) / len(pts), 7)]
    if t.get("highway") == "bus_stop":
        return "stops", {"at": at, "name": t.get("name"), "ref": t.get("ref"), "routes": t.get("route_ref"),
                         "shelter": t.get("shelter") == "yes", "bench": t.get("bench") == "yes"}
    if t.get("railway") == "station":
        return "stations", {"at": at, "name": t.get("name")}
    if t.get("railway") == "stop":  # where a train halts on the track; one per direction
        return "trainStops", {"at": at, "name": t.get("name")}
    if t.get("amenity") == "parking" and t.get("name"):
        return "lots", {"at": at, "name": t["name"]}
    return None


# OSM tag -> street furniture kind; the viewer draws each kind as copies of models/_props/<kind>.glb
PROP_TAGS = {("highway", "street_lamp"): "lamp", ("amenity", "bench"): "bench", ("amenity", "bicycle_parking"): "bike_rack",
             ("leisure", "picnic_table"): "picnic_table", ("barrier", "bollard"): "bollard", ("amenity", "waste_basket"): "waste_basket",
             ("emergency", "fire_hydrant"): "hydrant", ("man_made", "flagpole"): "flagpole", ("leisure", "firepit"): "firepit",
             ("amenity", "bbq"): "bbq", ("amenity", "bicycle_repair_station"): "bike_repair",
             ("amenity", "drinking_water"): "drinking_water", ("emergency", "phone"): "help_phone",
             ("amenity", "grit_bin"): "grit_box"}
INFO = {"board": "info_board", "map": "info_board", "guidepost": "guidepost"}  # tourism=information by information=*
COMPASS = {d: i * 22.5 for i, d in enumerate("N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split())}


def bearing(t):
    """direction or orientation tag -> degrees clockwise from north, or None (missing or not a single bearing)."""
    v = (t.get("direction") or t.get("orientation") or "").split(";")[0].strip().upper()
    if v in COMPASS:
        return COMPASS[v]
    try:
        return float(v) % 360
    except ValueError:
        return None


def prop(e):
    """OSM element (node, or way/relation with out center) -> street furniture {kind, at, dir}, or None.
    dir is the bearing the front faces (a sitter on a bench, a lamp arm), None to face the nearest path."""
    t = e.get("tags", {})
    if t.get("indoor") == "yes" or t.get("location") == "indoor" or "building" in t:
        return None  # indoor fountains and phones, bike sheds
    if t.get("tourism") == "information":
        kind = INFO.get(t.get("information"))
    else:
        kind = next((v for (k, val), v in PROP_TAGS.items() if t.get(k) == val), None)
    if kind == "lamp" and t.get("lamp_mount") == "bent_mast":
        kind = "road_lamp"  # tall arm over a road, not the campus post-top lamp
    if kind == "bench" and t.get("backrest") == "no":
        kind = "bench_backless"
    if kind is None:
        return None
    c = e.get("center", e)
    return {"kind": kind, "at": [c["lat"], c["lon"]], "dir": bearing(t)}
