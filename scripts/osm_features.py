"""Map features fetch_osm.py ground() takes beside areas, roads and paths: barriers, tree rows, bleachers and the nodes on a way
(gates, bumps, turning circles), and reading data/osm_all.json back as Overpass elements. Pure, tested in tests/test_osm_features.py."""

TYPES = {"n": "node", "w": "way", "r": "relation"}
ROAD_NODES = ("turning_circle", "turning_loop", "mini_roundabout")


def ref(e):
    return f"{e['type']}/{e['id']}"


def line(e):
    """[[lat, lon]...] of a way, without the vertices Overpass clips to null."""
    return [[p["lat"], p["lon"]] for p in e["geometry"] if p]


def number(t, key):
    """A tag in metres as a float ("1.5", "1.5 m"), or None when missing or anything else ("6'6\\"", "2;3")."""
    try:
        return float(t.get(key, "").removesuffix("m").strip())
    except ValueError:
        return None


def barrier(e):
    """Way -> {osm, barrier, type, line, tags} of a fence, wall, hedge... mapped outdoors, or None. type is fence_type."""
    t = e.get("tags", {})
    if e["type"] != "way" or "barrier" not in t or t.get("indoor") == "yes":
        return None
    return {"osm": ref(e), "barrier": t["barrier"], "type": t.get("fence_type"), "line": line(e), "tags": t}


def point(e):
    """Node -> {osm, at, tags} of something standing on a way: a barrier, traffic calming, a turning circle; or None."""
    t = e.get("tags", {})
    calm = t.get("traffic_calming", "no") != "no"
    if e["type"] != "node" or not ("barrier" in t or calm or t.get("highway") in ROAD_NODES):
        return None
    return {"osm": ref(e), "at": [e["lat"], e["lon"]], "tags": t}


def inside(p, ring):
    """Even-odd test of [lat, lon] p in a closed ring."""
    c = False
    for (a, b), (x, y) in zip(ring, ring[1:]):
        if (b > p[1]) != (y > p[1]) and p[0] < (x - a) * (p[1] - b) / (y - b) + a:
            c = not c
    return c


def element(row):
    """osm_all.py row -> the Overpass element (out center) prop() reads: type, id, tags, and lat/lon or the centre of its box."""
    parts = [row, *row.get("members", [])]
    pts = [p for r in parts for p in ([r["at"]] if "at" in r else r.get("line", [])) if p]
    e = {"type": TYPES[row["osm"][0]], "id": int(row["osm"][1:]), "tags": row["tags"]}
    if "at" in row:
        return {**e, "lat": row["at"][0], "lon": row["at"][1]}
    if not pts:
        return e
    lat, lon = zip(*pts)
    return {**e, "center": {"lat": round((min(lat) + max(lat)) / 2, 7), "lon": round((min(lon) + max(lon)) / 2, 7)}}
