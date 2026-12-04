"""Road furniture from OpenStreetMap nodes on the road centre lines: painted crosswalks, traffic signals and stop / yield
signs. fetch_osm.py ground() calls road_marks(); the viewer (viewer/src/map/ground/roads.ts) turns them into paint and poles."""

import math

# crossing:markings -> paint drawn; no, surface (coloured asphalt) and anything else -> nothing
MARKINGS = {"lines": "lines", "dots;lines": "lines", "ladder": "ladder", "ladder:skewed": "ladder", "zebra": "zebra"}
MARKED = ("marked", "uncontrolled", "traffic_signals", "zebra")  # crossing=* that implies paint when markings are not tagged
SIGNS = {"stop": "stop_sign", "give_way": "yield_sign"}


def heading(a, b):
    """Bearing in degrees clockwise from north, [lat, lon] a -> b."""
    return round(math.degrees(math.atan2((b[1] - a[1]) * math.cos(math.radians(a[0])), b[0] - a[0])) % 360, 1)


def along(w, i):
    """Bearing of way element w at its i-th node, in the way's direction."""
    g = [[p["lat"], p["lon"]] for p in w["geometry"]]
    j = min(i, len(g) - 2)
    return heading(g[j], g[j + 1])


def style(t):
    """Crossing tags -> paint style (lines, ladder, zebra) or None for no paint."""
    m = t.get("crossing:markings")
    if m in (None, "yes"):
        return "lines" if t.get("crossing") in MARKED or m == "yes" else None  # shortcut: untagged style drawn as Calgary's common two lines
    return MARKINGS.get(m)


def road_tags(t):
    """Road way tags -> the line fields the viewer sizes it by: oneway, and lanes and width (m) when tagged as plain numbers."""
    out = {"oneway": True} if t.get("oneway") == "yes" else {}
    for k, cast in (("lanes", int), ("width", float)):
        try:
            out[k] = cast(t[k])
        except (KeyError, ValueError):  # missing, or "2;3", "7 m"...
            pass
    return out


def road_marks(nodes, ways, keep, roads):
    """nodes: {id: node element} (highway=crossing|traffic_signals|stop|give_way), ways: way elements with nodes and geometry,
    keep(lat, lon): area filter, roads: car road highway classes.
    -> crossings [{at, style, signals, dir}] (dir: bearing of the walk, None = square to the road),
       signals [{at, dir}] and signs [{kind, at, dir}] (dir: bearing traffic travels as it meets them, None = both ways)."""
    on_road = {n: (w, i) for w in ways if w.get("tags", {}).get("highway") in roads for i, n in enumerate(w["nodes"])}
    crossings, seen = [], set()

    def cross(nid, t, d):
        if nid in seen:
            return
        seen.add(nid)
        w, i = on_road[nid]
        at = [w["geometry"][i]["lat"], w["geometry"][i]["lon"]]
        if (s := style(t)) and keep(*at):
            crossings.append({"at": at, "style": s, "signals": t.get("crossing") == "traffic_signals", "dir": d})

    for w in ways:  # crossing ways first: they give the walk's own direction
        if w.get("tags", {}).get("footway") == "crossing":
            for i, n in enumerate(w["nodes"]):
                if n in on_road:
                    cross(n, {**w["tags"], **nodes.get(n, {}).get("tags", {})}, along(w, i))
    signals, signs = [], []
    for nid, e in nodes.items():
        t = e.get("tags", {})
        if nid not in on_road:
            continue
        if t.get("highway") == "crossing":
            cross(nid, t, None)
        if not keep(e["lat"], e["lon"]):
            continue
        travel = along(*on_road[nid])
        sense = t.get("traffic_signals:direction") or t.get("direction")
        d = travel if sense == "forward" else round((travel + 180) % 360, 1) if sense == "backward" else None
        if t.get("highway") == "traffic_signals":
            signals.append({"at": [e["lat"], e["lon"]], "dir": d})
        elif t.get("highway") in SIGNS:
            signs.append({"kind": SIGNS[t["highway"]], "at": [e["lat"], e["lon"]], "dir": d})
    return crossings, signals, signs


if __name__ == "__main__":  # self-check, no network
    road = {"type": "way", "nodes": [1, 2, 3], "tags": {"highway": "secondary"},
            "geometry": [{"lat": 51.0, "lon": -114.0}, {"lat": 51.0, "lon": -113.999}, {"lat": 51.0, "lon": -113.998}]}
    walk = {"type": "way", "nodes": [9, 2], "tags": {"highway": "footway", "footway": "crossing", "crossing:markings": "ladder"},
            "geometry": [{"lat": 50.9999, "lon": -113.999}, {"lat": 51.0, "lon": -113.999}]}
    nodes = {2: {"lat": 51.0, "lon": -113.999, "tags": {"highway": "crossing", "crossing": "traffic_signals"}},
             3: {"lat": 51.0, "lon": -113.998, "tags": {"highway": "traffic_signals", "traffic_signals:direction": "backward"}},
             1: {"lat": 51.0, "lon": -114.0, "tags": {"highway": "stop", "direction": "forward"}}}
    c, s, g = road_marks(nodes, [road, walk], lambda la, lo: True, {"secondary"})
    assert c == [{"at": [51.0, -113.999], "style": "ladder", "signals": True, "dir": 0.0}], c
    assert s == [{"at": [51.0, -113.998], "dir": 270.0}], s
    assert g == [{"kind": "stop_sign", "at": [51.0, -114.0], "dir": 90.0}], g
    assert style({"crossing": "unmarked"}) is None and style({"crossing:markings": "surface"}) is None
    assert road_tags({"oneway": "yes", "lanes": "2", "width": "7.5"}) == {"oneway": True, "lanes": 2, "width": 7.5}
    assert road_tags({"lanes": "2;3", "width": "7 m"}) == {}
    print("ok")
