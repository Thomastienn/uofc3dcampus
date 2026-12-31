"""Rooms + walls for the plan pages that are images (MT, MTH, ENE, HNSC, LSIH, and EDC 01 and the like) -> written into data/<ID>.json floors.

Usage: python3 scripts/trace_raster.py [ID ...]   (no args = every building with such a page)
Run after build_layout.py (needs each page's scale and place), and again after parse_floorplans.py, which
rewrites the building files without these. Then bake and build_graph.py treat them like vector floors.

Mixed pages (EDC 01, EDT 03, PF 02 to 04, SA B1) are vector ones with a newer plan pasted over as an image. The rooms drawn under it
are the old ones, which nobody sees on the page: only what sticks out from under the image is kept of them (left_over).

Only the walls of the other pages are an image; their room numbers are vector text. Pages without
vector room numbers (MTH, ENE, HNSC: numbers baked into the image) get them by OCR (trace_ocr.py);
those spaces have no labelId and their centroid is where OCR read the number. What a scan does not
tell the script (a number misread, a void, a line that is no wall) is read by eye in trace_manual.json,
whose note says how. So:
- spaces: each room number seeds a region of the free (white) floor; regions grow until they meet,
  which happens at narrow places such as doorways. Kind comes from the label suffix. These spaces
  have no shapeIds (no path draws them); centroid is where the number is printed. Open-plan
  workstation labels (no walls around them) get blob-shaped regions: fine for search and routing,
  so the viewer does not draw walls from these polygons.
- walls: long straight ink lines (walls, partitions; furniture edges are shorter), as segments (trace_walls.py).
  Thick light-grey lines are glass walls (MTH). Red ones (HNSC) part the numbers of one open floor: no walls.
"""

import functools
import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
import shapely
from scipy import ndimage
from shapely.geometry import Polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_layout  # noqa: E402
import trace_walls  # noqa: E402
from floorplan_geom import area_centroid, rnd  # noqa: E402
from floorplan_semantics import ROOM_LABEL, SUFFIX_KIND, semantics  # noqa: E402
from trace_ocr import ocr_labels  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"
AREAS = json.loads((DATA / "trace_manual.json").read_text())["floors"]  # {floor id: {number, "open", "none", "stair", "corridor" or "room": [two corners or a ring, page points], "wall": [its two ends]}}
BARE = {"stair": "stair", "corridor": "corridor", "room": "unknown"}  # the kind of an area read by eye that has no number
INK = 160  # grey below this is a drawn line
FADED = {"EDT/F03": 180}  # the same where the image was made smaller for the page, so that thin walls are paler
LINE = 230  # any linework, light grey too: outlines parts of a building joined only by light lines (MTH)
GLASS_M = 0.15  # light grey this thick is a glass wall (MTH); thinner it marks a void, a row of seats or a change of floor
RED = 50  # red over green and blue: a line of the plan's own red, or that over a grey one
SWING_M = 0.4  # free space this wide and closed off but on one side is the swing of a door
LEAF_M = 0.3  # the leaf and the arc of a door are drawn thinner than this, a wall with the gaps beside it is not
OPEN_M = 0.6  # free space narrower than this (wall cavities, furniture gaps) is not floor
DOOR_M = 1.0  # doorways up to this wide close when the floor shrinks by half of it: one core per room
SNAP_M = 1.8  # a label printed on furniture or a wall moves this far at most to reach a room core
SIMPLIFY_M = 0.2
GROW_M = 0.2  # spaces stop at the wall's inner line; grow them so neighbours meet within build_graph's WALL gap
SHAFT_M = 3.0  # stairs/elevators also cover this square on their number: wells are all tread lines, and
               # the number sits in the same spot every storey, so the floors' shafts overlap (build_graph links)
HALL_M2 = 4.0  # unlabelled free floor kept as a walkable space when its core (floor shrunk by DOOR_M) is this big
SPECK_M2 = 0.05  # a core smaller than this is no floor of its own but a doorway a little wider than DOOR_M: it goes to the spaces beside it
OUTLINE_GAP_M = 2.0 # entrances and gaps in the outer wall up to this wide still close the building outline
CLIP_M = 1.5  # above ground, floor counts only this near an OSM building: light site lines (MTH plaza) enclose outdoor areas too
PASTED = 0.1  # of the page: an image larger than this is a plan, not the logo


def disk(m, mpx):
    n = max(3, int(round(m / mpx)) | 1)
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def filled(ring, shape):
    return cv2.fillPoly(np.zeros(shape, np.uint8), [np.int32(ring)], 1) > 0


def lay_by_hand(owner, names, areas, solid, mpx):
    """Lays the areas read by eye over the traced floor: owner (pixel -> 1-based index into names) and names change."""
    laid, was = np.zeros(owner.shape, bool), owner.copy()
    for name, ring in areas:
        if name == "open":
            continue
        on = filled(ring, owner.shape)
        if name != "none":
            on &= ~solid  # thin lines are treads, seats, a number OCR missed
            if name not in names:
                names.append(name)
        owner[on] = names.index(name) + 1 if name != "none" else 0
        laid |= on
    rim = np.zeros(owner.shape, bool)
    for i, name in enumerate(names, 1):  # of a floor that was laid over, what is left is its large parts, and the largest for a number
        had = (owner == i) & ~laid
        if (laid & (was == i)).any():
            part, _ = ndimage.label(cv2.morphologyEx(had.astype(np.uint8), cv2.MORPH_OPEN, disk(OPEN_M, mpx)))
            size = np.bincount(part.ravel())
            size[0] = 0
            keep = size * mpx ** 2 >= HALL_M2
            keep[np.argmax(size)] |= size.any() and not isinstance(name, int)
            rim |= had & (cv2.dilate(keep[part].astype(np.uint8), disk(OPEN_M, mpx)) == 0)  # its own corners stay
    if laid.any():  # the rest goes with the area that cut it off: a box ends at the wall, the swing of a door goes on past it. Behind a wall it is nobody's
        part, _ = ndimage.label(rim, np.ones((3, 3)))
        far, (iy, ix) = ndimage.distance_transform_edt(~laid, return_indices=True)
        owner[rim] = np.where(np.isin(part, part[far * mpx < LEAF_M]), owner[iy, ix], 0)[rim]


def trace(img, labels, mpx, allowed=None, areas=(), dark=INK, sheet=None):
    """img: BGR plan; labels: {text: (x, y) px}; mpx: metres per pixel; allowed: bool mask of where
    the building may be (None = anywhere); dark: grey below this is a drawn line; sheet: bool mask of the
    plan where it is cut out of its image (None = find it by its linework); areas: [(number or another name of trace_manual.json but "wall"; ring px)]
    read by eye. -> rooms {text: polygon px}, walls [(x0, y0, x1, y1) px]."""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    red = img[..., 2].astype(int) - img[..., :2].max(axis=2) > RED  # where two numbers of one open floor meet: no wall
    ink = (gray < dark) & ~red
    neutral = np.ptp(img, axis=2) < 12  # MT's pages are screenshots with a strip of blue toolbar in them
    solid = cv2.morphologyEx(((gray < LINE) & neutral & ~red).astype(np.uint8), cv2.MORPH_OPEN, np.ones((max(2, round(GLASS_M / mpx)),) * 2, np.uint8)) > 0
    glass = solid & (cv2.dilate(ink.astype(np.uint8), disk(OPEN_M, mpx)) == 0)  # not the soft edge of a dark line; the gap this leaves closes with OPEN_M
    joints = [ring for name, ring in areas if name == "open"]
    joint = np.any([np.zeros(ink.shape, bool)] + [filled(ring, ink.shape) for ring in joints], axis=0)
    wall = (ink | glass) & ~joint
    opened = lambda wall, m=OPEN_M: cv2.morphologyEx((~wall).astype(np.uint8), cv2.MORPH_OPEN, disk(m, mpx)) > 0  # noqa: E731
    free = opened(wall)
    if sheet is None:  # building = biggest blob of linework, door gaps closed, holes filled
        lab, n = ndimage.label(cv2.morphologyEx((gray < LINE).astype(np.uint8), cv2.MORPH_CLOSE, disk(OUTLINE_GAP_M, mpx)) > 0)
        inside = ndimage.binary_fill_holes(lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1) if n else ~ink
    else:  # a tunnel that runs off the image has no end wall to close it (SA B1 01Z)
        inside = sheet.copy()
    if allowed is not None:
        inside &= allowed

    free &= inside
    cores = cv2.erode((opened(wall | red | joint & (gray < LINE)) & inside).astype(np.uint8), disk(DOOR_M, mpx)) > 0
    core_id, _ = ndimage.label(cores)
    # label -> core under it, else the nearest one within SNAP_M
    by_core, r = {}, int(SNAP_M / mpx)
    labels = {n: (x, y) for n, (x, y) in labels.items()
              if 0 <= x < img.shape[1] and 0 <= y < img.shape[0] and inside[y, x]}
    for name, (x, y) in labels.items():
        x0, y0 = max(0, x - r), max(0, y - r)
        ys, xs = np.nonzero(cores[y0:y + r + 1, x0:x + r + 1])
        if len(xs):
            k = np.argmin((xs + x0 - x) ** 2 + (ys + y0 - y) ** 2)
            by_core.setdefault(core_id[ys[k] + y0, xs[k] + x0], []).append((name, x, y))
    # unlabelled cores (corridors, halls whose number OCR missed) stay as int keys: routes pass through them
    size = np.bincount(core_id.ravel()) * mpx ** 2
    names = [n for ls in by_core.values() for n, _, _ in ls] + [c for c in np.nonzero(size >= HALL_M2)[0].tolist() if c and c not in by_core]
    seed = np.zeros(ink.shape, np.int32)  # core pixel -> 1-based index into names
    for c, ls in by_core.items():
        ys, xs = np.nonzero(core_id == c)
        # several labels in one core (open-plan desks): split it by nearest label
        d = (xs[:, None] - [x for _, x, _ in ls]) ** 2 + (ys[:, None] - [y for _, _, y in ls]) ** 2
        seed[ys, xs] = np.array([names.index(n) + 1 for n, _, _ in ls])[np.argmin(d, axis=1)]
    lut = np.zeros(core_id.max() + 1, np.int32)
    lut[[c for c in names if isinstance(c, int)]] = [i + 1 for i, c in enumerate(names) if isinstance(c, int)]
    seed = np.where(seed > 0, seed, lut[core_id])
    cores &= (seed > 0) | (size >= SPECK_M2)[core_id]
    # every free pixel joins the nearest core in its own connected free area (never across a wall: a door's swing is its
    # room's, though the hall's core lies nearer to it, past the arc)
    area, owner = ndimage.label(free)[0], np.zeros(ink.shape, np.int32)
    for i, box in enumerate(ndimage.find_objects(area), 1):
        here = area[box] == i
        if (core := here & cores[box]).any():
            iy, ix = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
            owner[box][here] = seed[box][iy, ix][here]
    # so is a swing too small for OPEN_M: what is left beside the floor of one number only
    swing = ndimage.label((opened(wall, SWING_M) & inside & ~free))[0]
    for i, box in enumerate(ndimage.find_objects(swing), 1):
        box = tuple(slice(max(0, s.start - 1), s.stop + 1) for s in box)
        here = swing[box] == i
        beside = np.unique(owner[box][ndimage.binary_dilation(here) & ~here])
        if len(beside := beside[beside > 0]) == 1 and here.sum() * mpx ** 2 < DOOR_M ** 2:
            owner[box][here] = beside[0]
    if areas:
        lay_by_hand(owner, names, areas, solid & ~joint, mpx)

    rooms, half, by_hand = {}, int(SHAFT_M / 2 / mpx), {name for name, _ in areas}
    shafts = [n for n in labels if SUFFIX_KIND.get(n[-1]) in ("stair", "elevator")]
    for name in dict.fromkeys(names + shafts):
        m = ndimage.binary_fill_holes(owner == names.index(name) + 1) if name in names else np.zeros(ink.shape, bool)
        if name in shafts and name not in by_hand:
            x, y = labels[name]
            m[max(0, y - half):y + half, max(0, x - half):x + half] = True
        m = cv2.dilate(m.astype(np.uint8), disk(2 * GROW_M, mpx))  # furniture inside is part of the room (holes filled)
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if cs:
            poly = cv2.approxPolyDP(max(cs, key=cv2.contourArea), SIMPLIFY_M / mpx, True).reshape(-1, 2)
            if len(poly) > 2:
                rooms[name] = poly.tolist()

    walls = trace_walls.find((ink | glass) & inside, (gray < trace_walls.FAINT) & ~red & inside, np.where(inside, owner, -1), mpx)
    return rooms, trace_walls.outside(joints, walls)


@functools.cache
def footprints():
    """Every OSM building ring in world metres, merged and grown by CLIP_M (neighbours too: links run into them)."""
    rings = json.loads((DATA / "osm.json").read_text())["buildings"].values()
    return shapely.union_all([Polygon(build_layout.to_world(b["ring"])).buffer(0) for b in rings]).buffer(CLIP_M)


def pasted(floor):
    """The image with the plan on a floor's page, or None. One cut into tiles (CWPH, HRIC) is not read: no tile holds a whole plan."""
    area = floor["pageSize"][0] * floor["pageSize"][1]
    plans = [p for p in floor["primitives"] if p["kind"] == "image"
             and (p["bbox"][2] - p["bbox"][0]) * (p["bbox"][3] - p["bbox"][1]) > PASTED * area]
    return plans[0] if len(plans) == 1 else None


def left_over(floor, opaque, to_pt, mpp):
    """The spaces drawn under the image, less what it hides: [(space, the rest of its outline)]."""
    contours, _ = cv2.findContours(opaque, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    hides = shapely.union_all([Polygon([to_pt(x, y) for x, y in c.reshape(-1, 2)]).buffer(GROW_M / mpp) for c in contours if len(c) > 2])
    out = []
    for s in semantics(floor["id"], floor["primitives"], {}, set())[0]:
        rest = max(shapely.get_parts(Polygon(s["polygon"]).buffer(0).difference(hides)), key=lambda g: g.area, default=None)
        if rest is not None and rest.area * mpp ** 2 >= HALL_M2:
            out.append((s, rest))
    return out


def add_left_over(floor, rests, mpp):
    """Joins them to the traced spaces of their number, or keeps them as spaces of their own, and walls their free sides."""
    reach = 2 * GROW_M / mpp  # the image stops at a wall, the outline under it on the wall's other side
    traced = shapely.union_all([Polygon(s["polygon"]).buffer(2 * reach) for s in floor["spaces"]])
    for old, rest in rests:
        for line in shapely.get_parts(shapely.difference(rest.exterior, traced)):
            ends = shapely.get_coordinates(line.simplify(SIMPLIFY_M / mpp))
            floor["walls"] += [[[rnd(v) for v in p], [rnd(v) for v in q]] for p, q in zip(ends, ends[1:]) if math.dist(p, q) * mpp > trace_walls.WALL_M]
        same = next((s for s in floor["spaces"] if s["label"] and s["label"] == old["label"]), None)
        whole = same and shapely.union_all([Polygon(same["polygon"]).buffer(reach), rest.buffer(reach)]).buffer(-reach)
        if whole and whole.geom_type == "Polygon":
            shape, s = whole, same
        else:
            shape, s = rest, {**old, "id": f"{floor['id']}/s{len(floor['spaces'])}"}
            floor["spaces"].append(s)
        s["polygon"] = [[rnd(x), rnd(y)] for x, y in shape.simplify(SIMPLIFY_M / mpp).exterior.coords[:-1]]
        s["areaM2"] = rnd(shape.area * mpp ** 2, 2)
        if s is not same:
            s["centroid"] = [rnd(v) for v in area_centroid([tuple(v) for v in s["polygon"]])[1]]


def trace_floor(floor, fit):
    """Writes spaces + walls into a raster floor; False when it has no image or room numbers (vector or OCR)."""
    im = pasted(floor)
    if not im:
        return False
    mixed = "region" not in fit
    texts = [] if mixed else [p for p in floor["primitives"] if p["kind"] == "text" and p["layer"] == "Room Numbers"
                              and ROOM_LABEL.match(p["text"].strip())]
    img = cv2.imread(str(DATA / im["src"]), cv2.IMREAD_UNCHANGED if mixed else cv2.IMREAD_COLOR)
    H, W = img.shape[:2]
    opaque = (img[..., 3] > 0).astype(np.uint8) if img.shape[2] == 4 else np.ones((H, W), np.uint8)
    img = np.where(opaque[..., None], img[..., :3], 255).astype(np.uint8)
    ta, tb, tc, td, te, tf = im["transform"]
    # page pt <-> image px, cropped to the fitted plan region (the image is a whole screenshot, or a plan turned on the page)
    det = ta * td - tb * tc
    full = lambda x, y: (int((td * (x - te) - tc * (y - tf)) / det * W), int((ta * (y - tf) - tb * (x - te)) / det * H))  # noqa: E731
    x0, y0, x1, y1 = fit.get("region", im["bbox"])
    ends = [(0, 0), (W, H)] if mixed else [full(x0, y0), full(x1, y1)]
    c0, c1 = (max(0, ends[0][0]), max(0, ends[0][1])), (min(W, ends[1][0]), min(H, ends[1][1]))
    to_px = lambda x, y: tuple(v - o for v, o in zip(full(x, y), c0))  # noqa: E731
    to_pt = lambda x, y: [rnd(te + (x + c0[0]) / W * ta + (y + c0[1]) / H * tc), rnd(tf + (x + c0[0]) / W * tb + (y + c0[1]) / H * td)]  # noqa: E731

    labels, label_ids = {}, {}
    for t in texts:
        b, name = t["bbox"], t["text"].strip()
        if name not in labels:
            labels[name] = to_px((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
            label_ids[name] = t["id"], [rnd((b[0] + b[2]) / 2), rnd((b[1] + b[3]) / 2)]
    crop, by_hand = img[c0[1]:c1[1], c0[0]:c1[0]], AREAS.get(floor["id"], {})
    if not texts:
        labels, printed = ocr_labels(crop, again=mixed)
        crop = np.where(printed[..., None], 255, crop).astype(np.uint8)  # a number is no wall: it cuts a narrow hall in two
        label_ids = {name: (None, to_pt(x, y)) for name, (x, y) in labels.items()}
    misread = {name: said for name, said in by_hand.items() if not said or isinstance(said, str)}
    labels, label_ids = ({misread.get(name, name): at for name, at in d.items() if misread.get(name, name)} for d in (labels, label_ids))
    for name in [name for name, at in by_hand.items() if name != "wall" and at and len(at) == 1 and len(at[0]) == 1]:  # one point: the number OCR missed is printed there
        [[at]] = by_hand[name]
        labels[name], label_ids[name] = to_px(*at), (None, at)
    if not labels:
        return False
    areas = [(name, [to_px(x, y) for x, y in ([s[0], [s[1][0], s[0][1]], s[1], [s[0][0], s[1][1]]] if len(s) == 2 else s)])
             for name, shapes in by_hand.items() if name != "wall" and not isinstance(shapes, str) for s in shapes if len(s) > 1]
    allowed, sheet = None, opaque > 0 if mixed and not opaque.all() else None
    if fit["y"] >= 0 and sheet is None:  # basements may reach past the building above
        c, s, (ox, oy), m = math.cos(fit.get("rot", 0)), math.sin(fit.get("rot", 0)), fit["origin"], fit["mpp"]
        px = lambda ring: np.int32([to_px((c * (x - ox) + s * (y - oy)) / m, (c * (y - oy) - s * (x - ox)) / m) for x, y in ring.coords])
        allowed = np.zeros(crop.shape[:2], np.uint8)
        for g in shapely.get_parts(footprints()):
            cv2.fillPoly(allowed, [px(g.exterior)], 1)
            cv2.fillPoly(allowed, [px(h) for h in g.interiors], 0)
        allowed = allowed > 0
    rooms, walls = trace(crop, labels, fit["mpp"] * math.hypot(ta, tb) / W, allowed, areas, FADED.get(floor["id"], INK), sheet)

    spaces = []
    for name, poly in rooms.items():
        polygon = [to_pt(x, y) for x, y in poly]
        area, centre = area_centroid([tuple(v) for v in polygon])
        if isinstance(name, int):  # unlabelled free floor: walkable, not searchable
            spaces.append({"id": f"{floor['id']}/s{len(spaces)}", "label": None, "kind": "corridor", "kindSource": "none",
                           "shapeIds": [], "polygon": polygon, "centroid": [rnd(v) for v in centre],
                           "areaM2": rnd(area * fit["mpp"] ** 2, 2)})
            continue
        bare = BARE.get(name.split()[0])
        kind = bare or SUFFIX_KIND.get(name[-1])
        label_id, at = label_ids.get(name, (None, [rnd(v) for v in centre]))  # a number OCR missed, read by eye
        spaces.append({"id": f"{floor['id']}/s{len(spaces)}", "label": None if bare else name, "kind": kind or "unknown",
                       "kindSource": "manual" if bare else "suffix" if kind else "none", "shapeIds": [],
                       **({"labelId": label_id} if label_id else {}),
                       "polygon": polygon, "centroid": at,
                       "areaM2": rnd(area * fit["mpp"] ** 2, 2)})
    floor["spaces"] = spaces
    if mixed:  # the edge of a storey above (EDC 01) or a planter, and the treads of a stair: long lines that are no walls
        walls = trace_walls.outside([ring for name, ring in areas if name == "none" or SUFFIX_KIND.get(name[-1]) == "stair"], walls)
    floor["walls"] = [[to_pt(a, b), to_pt(c, d)] for a, b, c, d in walls] + by_hand.get("wall", [])
    if mixed:
        add_left_over(floor, left_over(floor, opaque, to_pt, fit["mpp"]), fit["mpp"])
    return True


def main(argv):
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    for bid, entry in layout.items():
        if argv and bid not in argv:
            continue
        path = DATA / f"{bid}.json"
        d = json.loads(path.read_text())
        fits = {f["id"]: x for f in d["floors"] if (x := entry["floors"].get(f["id"])) and ("region" in x or pasted(f))}
        if not fits:
            continue
        done = [f["id"] for f in d["floors"] if f["id"] in fits and trace_floor(f, fits[f["id"]])]
        if done:
            path.write_text(json.dumps(d, separators=(",", ":"), ensure_ascii=False))
        print(f"{bid}: traced {len(done)} floors, {sum(len(f['spaces']) for f in d['floors'] if f['id'] in done)} spaces")


if __name__ == "__main__":
    main(sys.argv[1:])
