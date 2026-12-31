"""What the primitives of a page mean, for parse_floorplans.py: spaces, features and annotations, the semantic layer.

Matched by ArcGIS layer name when the PDF has layers, else by drawing style (only 5 PDFs keep layer names; the style of
each layer is identical in all of them).
"""

import difflib
import math
import re

from shapely.geometry import Point, Polygon, box

from floorplan_geom import area_centroid, bbox_contains, bbox_overlap, center, flatten, inside, rnd, same

ROOM_LAYER = "AFM_Building_Rooms_EditUpdates_3TM"
ROOM_STROKE = (0.43137, 0.43137, 0.43137)
RED = (0.83922, 0.0, 0.10980)
WHITE = (1.0, 1.0, 1.0)

# Fill -> kind. Inferred from looking at the maps + room-number suffix statistics
# (Z 154/168 cream, Y 115/118 orange, W 69/75 blue, X 43/43 red). The PDFs have no legend.
LEGEND = [
    {"fill": [0.96078, 0.96078, 0.96078], "layer": ROOM_LAYER, "kind": "room", "verified": False},
    {"fill": [1.0, 0.98824, 0.94118], "layer": ROOM_LAYER, "kind": "corridor", "verified": True},
    {"fill": [1.0, 0.63922, 0.0], "layer": ROOM_LAYER, "kind": "stair", "verified": True},
    {"fill": [0.25490, 0.56078, 0.87059], "layer": ROOM_LAYER, "kind": "washroom", "verified": True},
    {"fill": list(RED), "layer": ROOM_LAYER, "kind": "elevator", "verified": False},
    {"fill": [0.69804, 0.69804, 0.69804], "layer": "AFM_Building_Floors_EditUpdates_3TM_1", "kind": "floor_outline", "verified": True},
    {"fill": [0.78039, 0.78431, 0.79216], "layer": "UC_Building_Footprints_NAD83CSRS3TM114_Updated_20190626", "kind": "neighbour_building", "verified": True},
    {"fill": [0.90196, 0.90196, 0.90196], "layer": "Sidewalks", "kind": "sidewalk", "verified": True},
    {"fill": [0.79608, 0.84314, 0.73725], "layer": "Stylized Property Boundaries", "kind": "property_boundary", "verified": True},
    {"fill": list(WHITE), "layer": "Roads", "kind": "road", "verified": True},
    {"fill": list(WHITE), "layer": "Parking", "kind": "parking", "verified": True},
]
# Other layer names ("Layer 1", "Room Numbers" from Illustrator/Word) say nothing: use style.
ARCGIS_LAYERS = {e["layer"] for e in LEGEND} | {"Lines_Stairs_3TM"}
SUFFIX_KIND = {"Z": "corridor", "Y": "stair", "W": "washroom", "X": "elevator"}
ROOM_LABEL = re.compile(r"^(?=.*\d)[A-Z0-9][A-Z0-9.\-]*$")  # "100A", "1W-110", "8E06V"


def legend_kind(p):
    """Kind of a filled path via layer name (if present) or style."""
    layer, fill, stroke = p["layer"], p["fill"], p["stroke"]
    if fill is None:
        return None
    if layer in ARCGIS_LAYERS:
        if layer == ROOM_LAYER:
            return "space"
        hits = [e["kind"] for e in LEGEND if e["layer"] == layer]
        return hits[0] if hits else None
    if stroke is None or same(stroke, ROOM_STROKE):
        if same(stroke, ROOM_STROKE) and p["strokeWidth"] == 0.7:
            return "space"  # any fill, incl. custom ones (gyms in KNA)
        if any(same(fill, e["fill"]) for e in LEGEND[:5]):
            return "space"  # red scale bar / north arrow are claimed before this runs
    for e in LEGEND[5:]:
        if same(fill, e["fill"]):
            return e["kind"]
    return None


def is_halo(p):
    if p["layer"] in ARCGIS_LAYERS or p["layer"].endswith(" - Class 1"):
        return p["layer"].endswith(" - Class 1") and p["kind"] == "path"
    return same(p["fill"], WHITE) and same(p["stroke"], WHITE) and p["strokeWidth"] >= 1.5


def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


def match_building(name, ids_by_name):
    """Map a printed name ("Art Building and Parkade", "AD") to a manifest id, tolerating typos."""
    hit = difflib.get_close_matches(norm(name), ids_by_name, n=1, cutoff=0.85)
    return ids_by_name[hit[0]] if hit else None


def cluster_lines(texts):
    """Group text lines into labels (a multi-line name is one label); returns label strings."""
    groups = []
    for t in sorted(texts, key=lambda t: (t["bbox"][1], t["bbox"][0])):
        g = next((g for g in groups if any(bbox_overlap(t["bbox"], o["bbox"], 0.6 * t["size"]) for o in g)), None)
        if g is None:
            groups.append([t])
        else:
            g.append(t)
    return [" ".join(t["text"] for t in g) for g in groups]


BESIDE = 4  # pt from a room to the number printed beside it; a digit is 7 high


def number_beside(spaces, texts):
    """A space too thin for its number has it printed over its edge, with the middle in the space next door, or just beside it.
    Numbers no space holds go to the nearest unnumbered space of their kind, the nearest pair first. A space that held its
    neighbour's number that way takes its own when the neighbour gets that one back."""
    free = [(s, Polygon(s["polygon"]).buffer(0)) for s in spaces if s["label"] is None and len(s["polygon"]) > 2]
    fits = lambda t, s: SUFFIX_KIND.get(t["text"][-1], "room") == s["kind"]  # noqa: E731
    pairs = sorted(((gap, g.distance(Point(center(t["bbox"]))), i, t["id"], t) for t in texts
                    for i, (s, g) in enumerate(free) if fits(t, s) and (gap := g.distance(box(*t["bbox"]))) <= BESIDE), key=lambda p: p[:4])
    for gap, _, i, _, t in pairs:
        s, holder = free[i][0], next((h for h in spaces if h.get("labelId") == t["id"]), None)
        if s["label"] is not None:
            continue
        if holder and gap:  # it stands in the holder's room, away from this one
            continue
        if holder:
            held = {h.get("labelId") for h in spaces}
            own = [o for o in texts if o["id"] not in held and fits(o, holder)
                   and inside(center(o["bbox"]), [tuple(v) for v in holder["polygon"]])]
            if not own:
                continue
            near = min(own, key=lambda o: math.dist(center(o["bbox"]), holder["centroid"]))
            holder["label"], holder["labelId"] = near["text"], near["id"]
        s["label"], s["labelId"] = t["text"], t["id"]


def semantics(fid, prims, ids_by_name, own_ids):
    texts = [p for p in prims if p["kind"] == "text"]
    paths = [p for p in prims if p["kind"] == "path"]
    used = set()

    # scale bar: "10" "m" / "5.5m" text + red bar above it
    ann = {}
    sb_txt = [t for t in texts if t["font"].startswith("Calibri") and t["bbox"][1] > 450]
    joined = "".join(t["text"] for t in sorted(sb_txt, key=lambda t: t["bbox"][0])).replace(" ", "")
    m = re.fullmatch(r"(\d+(?:\.\d+)?)m", joined)
    scale = None
    if m:
        tb = [min(t["bbox"][0] for t in sb_txt), min(t["bbox"][1] for t in sb_txt),
              max(t["bbox"][2] for t in sb_txt), max(t["bbox"][3] for t in sb_txt)]
        cx = (tb[0] + tb[2]) / 2
        bars = [p for p in paths if same(p["fill"], RED) and p["bbox"][3] - p["bbox"][1] < 4
                and abs(center(p["bbox"])[0] - cx) < 25 and 0 <= tb[1] - p["bbox"][3] < 15]
        if bars:
            bar = bars[0]
            length = bar["bbox"][2] - bar["bbox"][0]
            scale = {"meters": float(m.group(1)), "lengthPt": rnd(length),
                     "primitiveIds": [bar["id"]] + [t["id"] for t in sb_txt]}
            used.update(scale["primitiveIds"])
            # north arrow: red shape(s) just right of the scale bar
            arrow = [p for p in paths if same(p["fill"], RED) and p is not bar
                     and p["bbox"][0] > bar["bbox"][2] and abs(center(p["bbox"])[1] - center(bar["bbox"])[1]) < 30]
            if arrow:
                # shortcut: rotation fixed at 0. All ArcGIS layouts are north-up (checked on
                # rendered samples); measure the arrow shape if a rotated layout ever appears.
                ann["northArrow"] = {"rotationDeg": 0, "primitiveIds": [p["id"] for p in arrow]}
                used.update(p["id"] for p in arrow)
    ann["scaleBar"] = scale

    cr = next((t for t in texts if t["text"].startswith("©")), None)
    ann["copyright"] = cr and {"text": cr["text"], "primitiveId": cr["id"]}
    logo = next((p for p in prims if p["kind"] == "image" and p["bbox"][3] < 60 and p["bbox"][0] > 550), None)
    if logo:
        ann["logo"] = {"primitiveId": logo["id"]}
    frame = max((p for p in paths if p["fill"] is None and p["stroke"] and p["strokeWidth"] == 1.0
                 and same(p["stroke"], (0.42745, 0.43137, 0.44314))),
                key=lambda p: (p["bbox"][2] - p["bbox"][0]) * (p["bbox"][3] - p["bbox"][1]), default=None)
    ann["mapFrame"] = frame and {"bbox": frame["bbox"], "primitiveIds": [frame["id"]]}
    used.update(x["primitiveId"] for x in (ann["copyright"], ann.get("logo")) if x)

    # spaces + features
    spaces, features, stair_ids = [], [], []
    halos = [p for p in paths if is_halo(p)]
    for p in paths:
        if p["id"] in used or is_halo(p):
            continue
        if p["fill"] is None and same(p["stroke"], (1.0, 0.40392, 0.12157)):
            stair_ids.append(p["id"])
            continue
        kind = legend_kind(p)
        if kind is None:
            continue
        rings = flatten(p["commands"])
        if not rings:
            continue
        # shortcut: multi-ring paths keep only the largest ring as the polygon.
        poly = max(rings, key=lambda r: area_centroid(r)[0])
        a, c = area_centroid(poly)
        if kind == "space":
            k = next((e["kind"] for e in LEGEND[:5] if same(p["fill"], e["fill"])), None)
            spaces.append({"id": f"{fid}/s{len(spaces)}", "label": None, "kind": k or "unknown",
                           "kindSource": "color" if k else "none", "shapeIds": [p["id"]],
                           "polygon": [[rnd(x), rnd(y)] for x, y in poly],
                           "centroid": [rnd(c[0]), rnd(c[1])], "_area": a, "_bbox": p["bbox"]})
        else:
            features.append({"id": f"{fid}/f{len(features)}", "kind": kind, "name": None,
                             "shapeIds": [p["id"]], "_poly": poly, "_bbox": p["bbox"], "_area": a})
    if stair_ids:
        features.append({"id": f"{fid}/f{len(features)}", "kind": "stair_lines", "name": None,
                         "shapeIds": stair_ids, "_poly": [], "_bbox": [0, 0, 0, 0], "_area": 0})

    # room labels -> smallest space containing the label centre
    for t in texts:
        if t["id"] in used or not ROOM_LABEL.match(t["text"]) or len(t["text"]) > 10:
            continue
        pt = center(t["bbox"])
        hits = [s for s in spaces if bbox_contains(s["_bbox"], [*pt, *pt], 0)
                and inside(pt, [tuple(v) for v in s["polygon"]])]
        if not hits:
            continue
        s = min(hits, key=lambda s: s["_area"])
        if s["label"] is not None:
            # two numbers in one polygon: keep the one nearer the centroid
            old = next(x for x in texts if x["id"] == s["labelId"])
            if math.dist(center(old["bbox"]), s["centroid"]) <= math.dist(pt, s["centroid"]):
                continue
        s["label"], s["labelId"] = t["text"], t["id"]
    number_beside(spaces, [t for t in texts if t["id"] not in used and ROOM_LABEL.match(t["text"]) and len(t["text"]) <= 10])
    for s in spaces:
        if s["label"] is None:
            continue
        lb = next(x for x in texts if x["id"] == s["labelId"])["bbox"]
        hs = [h["id"] for h in halos if bbox_overlap(h["bbox"], lb, 0.5)]
        if hs:
            s["haloIds"] = hs
        if s["kind"] == "unknown" and s["label"][-1] in SUFFIX_KIND:
            s["kind"], s["kindSource"] = SUFFIX_KIND[s["label"][-1]], "suffix"
        used.add(s["labelId"])

    # feature names: other text inside footprints / parking
    for f in features:
        if f["kind"] not in ("neighbour_building", "parking", "road"):
            continue
        # context labels are ~10 pt Book (room numbers 7 pt, title 20 pt, room names like "RED GYM" Medium)
        inner = [t for t in texts if t["id"] not in used and 8.5 <= t["size"] <= 11.5 and "Medium" not in t["font"]
                 and bbox_contains(f["_bbox"], t["bbox"], 0) and inside(center(t["bbox"]), f["_poly"])]
        if f["kind"] == "road":
            inner = [t for t in inner if re.match(r"(Lot|Parking|Parkade)\b", t["text"])]
            if inner:
                f["kind"] = "parking"
        if not inner:
            continue
        labels = cluster_lines(inner)
        f["name"] = " / ".join(labels)
        f["labelId"] = inner[0]["id"]
        used.update(t["id"] for t in inner)
        if f["kind"] == "neighbour_building" and len(labels) == 1:
            ref = match_building(labels[0], ids_by_name)
            if ref in own_ids:
                f["kind"] = "building_footprint"
            if ref:
                f["refBuildingId"] = ref

    for s in spaces:
        del s["_area"], s["_bbox"]
    for f in features:
        del f["_poly"], f["_bbox"], f["_area"]
    return spaces, features, ann
