"""Rooms + walls for raster plan pages (MT, LSIH) -> written into data/<ID>.json floors.

Usage: python3 scripts/trace_raster.py [ID ...]   (no args = every building with fitted raster plans)
Run after build_layout.py (needs each page's OSM fit), and again after parse_floorplans.py, which
rewrites the building files without these. Then bake and build_graph.py treat them like vector floors.

Only the walls of these pages are an image; their room numbers are vector text. Pages without
vector room numbers (MTH, ENE, HNSC: numbers baked into the image) get them by OCR (tesseract CLI);
those spaces have no labelId and their centroid is where OCR read the number. What a scan does not
tell the script (a number misread, a void, a line that is no wall) is read by eye in trace_manual.json,
whose note says how. So:
- spaces: each room number seeds a region of the free (white) floor; regions grow until they meet,
  which happens at narrow places such as doorways. Kind comes from the label suffix. These spaces
  have no shapeIds (no path draws them); centroid is where the number is printed. Open-plan
  workstation labels (no walls around them) get blob-shaped regions: fine for search and routing,
  so the viewer does not draw walls from these polygons.
- walls: long straight ink lines (walls, partitions; furniture edges are shorter), as segments. Thick
  light-grey lines are glass walls (MTH). Red ones (HNSC) part the numbers of one open floor: no walls.
"""

import functools
import json
import math
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

import cv2
import numpy as np
import shapely
from scipy import ndimage
from shapely.geometry import Polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_layout  # noqa: E402
from floorplan_geom import area_centroid, rnd  # noqa: E402
from floorplan_semantics import ROOM_LABEL, SUFFIX_KIND  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"
AREAS = json.loads((DATA / "trace_manual.json").read_text())["floors"]  # {floor id: {number, "open" or "none": [two corners or a ring, page points]}}
INK = 160  # grey below this is a drawn line
LINE = 230  # any linework, light grey too: outlines parts of a building joined only by light lines (MTH)
GLASS_M = 0.15  # light grey this thick is a glass wall (MTH); thinner it marks a void, a row of seats or a change of floor
RED = 50  # red over green and blue: a line of the plan's own red, or that over a grey one
SWING_M = 0.4  # free space this wide and closed off but on one side is the swing of a door
OPEN_M = 0.6  # free space narrower than this (wall cavities, furniture gaps) is not floor
DOOR_M = 1.0  # doorways up to this wide close when the floor shrinks by half of it: one core per room
SNAP_M = 1.8  # a label printed on furniture or a wall moves this far at most to reach a room core
WALL_M = 1.4  # shortest straight line kept as a wall
COARSE = 0.07  # m per pixel, a scan coarser than this (ENE, LSIH) shows a thin wall
FAINT = 190    # as light as this. So are desks and seats there: such a line is a wall only between two spaces,
BESIDE_M = 0.5  # looked for this far to each side
SIMPLIFY_M = 0.2
GROW_M = 0.2  # spaces stop at the wall's inner line; grow them so neighbours meet within build_graph's WALL gap
SHAFT_M = 3.0  # stairs/elevators also cover this square on their number: wells are all tread lines, and
               # the number sits in the same spot every storey, so the floors' shafts overlap (build_graph links)
HALL_M2 = 4.0  # unlabelled free floor kept as a walkable space when its core (floor shrunk by DOOR_M) is this big
OUTLINE_GAP_M = 2.0  # entrances and gaps in the outer wall up to this wide still close the building outline
CLIP_M = 1.5  # above ground, floor counts only this near an OSM building: light site lines (MTH plaza) enclose outdoor areas too
OCR_WORD = re.compile(r"^(\d?)\d\d[A-Z]{0,2}$")  # "34", "124VA", "300RF"; group 1 is the storey digit


def disk(m, mpx):
    n = max(3, int(round(m / mpx)) | 1)
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def ocr_labels(img):
    """Room numbers printed in a BGR plan -> {text: (x, y) px of the number's centre}, bool mask of the print itself."""
    dark = (img.max(axis=2) < 100).astype(np.uint8)  # numbers are black; grey/red linework is lighter
    h = cv2.connectedComponentsWithStats(dark)[2][1:, 3]
    ch = int(np.bincount(h[(h >= 5) & (h <= 40)]).argmax())  # commonest blob height = character height
    line = np.ones((1, int(1.5 * ch)), np.uint8)  # cut long lines off characters that touch them
    lines = cv2.morphologyEx(dark, cv2.MORPH_OPEN, line) | cv2.morphologyEx(dark, cv2.MORPH_OPEN, line.T)
    dark &= ~lines
    _, lab, st, _ = cv2.connectedComponentsWithStats(dark)
    chars = np.r_[False, (st[1:, 3] >= 0.8 * ch) & (st[1:, 3] <= ch + 2) & (st[1:, 2] <= 1.5 * ch)][lab].astype(np.uint8)
    words = cv2.connectedComponentsWithStats(cv2.dilate(chars, np.ones((1, ch // 2 * 2 + 1), np.uint8)))[2][1:, :4]
    words = [(x, y, w, h) for x, y, w, h in words if ch <= w <= 7 * ch and h <= 1.6 * ch]
    # every word crop (other ink blanked) on its own row of one sheet: one tesseract run per page
    gray = np.where(cv2.dilate(chars, np.ones((3, 3), np.uint8)) > 0, cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), 255)
    p, row = ch // 3, 3 * ch
    sheet = np.full((row * (len(words) + 1), 9 * ch), 255, np.uint8)
    for i, (x, y, w, h) in enumerate(words):
        c = gray[max(0, y - p):y + h + p, max(0, x - p):x + w + p]
        sheet[row * i + ch // 2:row * i + ch // 2 + c.shape[0], ch:ch + c.shape[1]] = c
    big = cv2.resize(sheet, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)  # tesseract misreads small type (Z as 2)
    tsv = subprocess.run(["tesseract", "stdin", "stdout", "--psm", "6", "-c",
                          "tessedit_char_whitelist=0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", "tsv"],
                         input=cv2.imencode(".png", big)[1].tobytes(), capture_output=True, check=True).stdout.decode()
    reads = {}
    for r in tsv.splitlines()[1:]:
        f = r.split("\t")
        if len(f) == 12 and f[11].strip():
            i = (int(f[7]) + int(f[9]) // 2) // 3 // row
            reads[i] = reads.get(i, "") + f[11].strip()
    ms = [(m, words[i]) for i, t in reads.items() if i < len(words) and (m := OCR_WORD.match(t))]
    storey = Counter(m[1] for m, _ in ms).most_common(1)[0][0] if ms else None
    found = {}
    for m, (x, y, w, h) in ms:
        if m[1] == storey:  # a stray first digit is a misread (a wall read as 4, a cut-off number)
            found.setdefault(m[0], []).append((int(x + w // 2), int(y + h // 2)))
    printed = np.zeros(dark.shape, np.uint8)
    for i, t in reads.items():
        if i < len(words) and re.search(r"\d\d", t):  # a door arc or a stair tread reads as one letter
            x, y, w, h = words[i]
            printed[max(0, y - 1):y + h + 1, max(0, x - 1):x + w + 1] = 1
    printed &= cv2.dilate(chars, np.ones((3, 3), np.uint8)) & ~lines
    return {t: ps[0] for t, ps in found.items() if len(ps) == 1}, printed > 0  # read in two places: one is a misread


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
    if laid.any():  # the rest goes with the area that cut it off: a box ends at the wall, the swing of a door goes on past it
        iy, ix = ndimage.distance_transform_edt(~laid, return_distances=False, return_indices=True)
        owner[rim] = owner[iy, ix][rim]


def trace(img, labels, mpx, allowed=None, areas=()):
    """img: BGR plan; labels: {text: (x, y) px}; mpx: metres per pixel; allowed: bool mask of where
    the building may be (None = anywhere); areas: [(number, "open" or "none"; ring px)] read by eye, see
    trace_manual.json. -> rooms {text: polygon px}, walls [(x0, y0, x1, y1) px]."""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    zone = img[..., 2].astype(int) - img[..., :2].max(axis=2) > RED  # where two numbers of one open floor meet: no wall
    for _, ring in (a for a in areas if a[0] == "open"):
        zone |= filled(ring, gray.shape) & (gray < LINE)
    ink = (gray < INK) & ~zone
    neutral = np.ptp(img, axis=2) < 12  # MT's pages are screenshots with a strip of blue toolbar in them
    solid = cv2.morphologyEx(((gray < LINE) & neutral & ~zone).astype(np.uint8), cv2.MORPH_OPEN, np.ones((max(2, round(GLASS_M / mpx)),) * 2, np.uint8)) > 0
    glass = solid & (cv2.dilate(ink.astype(np.uint8), disk(OPEN_M, mpx)) == 0)  # not the soft edge of a dark line; the gap this leaves closes with OPEN_M
    opened = lambda wall, m=OPEN_M: cv2.morphologyEx((~wall).astype(np.uint8), cv2.MORPH_OPEN, disk(m, mpx)) > 0  # noqa: E731
    free = opened(ink | glass)
    # building = biggest blob of linework, door gaps closed, holes filled
    lab, n = ndimage.label(cv2.morphologyEx((gray < LINE).astype(np.uint8), cv2.MORPH_CLOSE, disk(OUTLINE_GAP_M, mpx)) > 0)
    inside = ndimage.binary_fill_holes(lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1) if n else ~ink
    if allowed is not None:
        inside &= allowed

    free &= inside
    cores = cv2.erode((opened(ink | glass | zone) & inside).astype(np.uint8), disk(DOOR_M, mpx)) > 0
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
    names = [n for ls in by_core.values() for n, _, _ in ls] + [c for c in np.nonzero(np.bincount(core_id.ravel()) * mpx ** 2 >= HALL_M2)[0].tolist()
                                                             if c and c not in by_core]
    seed = np.zeros(ink.shape, np.int32)  # core pixel -> 1-based index into names
    for c, ls in by_core.items():
        ys, xs = np.nonzero(core_id == c)
        # several labels in one core (open-plan desks): split it by nearest label
        d = (xs[:, None] - [x for _, x, _ in ls]) ** 2 + (ys[:, None] - [y for _, _, y in ls]) ** 2
        seed[ys, xs] = np.array([names.index(n) + 1 for n, _, _ in ls])[np.argmin(d, axis=1)]
    lut = np.zeros(core_id.max() + 1, np.int32)
    lut[[c for c in names if isinstance(c, int)]] = [i + 1 for i, c in enumerate(names) if isinstance(c, int)]
    seed = np.where(seed > 0, seed, lut[core_id])
    # every free pixel joins the nearest core in its own connected free area (never across a wall: a door's swing is its
    # room's, though the hall's core lies nearer to it, past the arc)
    area, owner = ndimage.label(free)[0], np.zeros(ink.shape, np.int32)
    for i, box in enumerate(ndimage.find_objects(area), 1):
        here = area[box] == i
        if (core := here & cores[box]).any():
            iy, ix = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
            owner[box][here] = seed[box][iy, ix][here]
    # so is a swing too small for OPEN_M: what is left beside the floor of one number only
    swing = ndimage.label((opened(ink | glass, SWING_M) & inside & ~free))[0]
    for i, box in enumerate(ndimage.find_objects(swing), 1):
        box = tuple(slice(max(0, s.start - 1), s.stop + 1) for s in box)
        here = swing[box] == i
        beside = np.unique(owner[box][ndimage.binary_dilation(here) & ~here])
        if len(beside := beside[beside > 0]) == 1 and here.sum() * mpx ** 2 < DOOR_M ** 2:
            owner[box][here] = beside[0]
    if areas:
        lay_by_hand(owner, names, areas, solid, mpx)

    rooms, half = {}, int(SHAFT_M / 2 / mpx)
    shafts = [n for n in labels if SUFFIX_KIND.get(n[-1]) in ("stair", "elevator")]
    for name in dict.fromkeys(names + shafts):
        m = ndimage.binary_fill_holes(owner == names.index(name) + 1) if name in names else np.zeros(ink.shape, bool)
        if name in shafts:
            x, y = labels[name]
            m[max(0, y - half):y + half, max(0, x - half):x + half] = True
        m = cv2.dilate(m.astype(np.uint8), disk(2 * GROW_M, mpx))  # furniture inside is part of the room (holes filled)
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if cs:
            poly = cv2.approxPolyDP(max(cs, key=cv2.contourArea), SIMPLIFY_M / mpx, True).reshape(-1, 2)
            if len(poly) > 2:
                rooms[name] = poly.tolist()

    walls = straight((ink | glass) & inside, mpx)
    if mpx > COARSE:
        walls += parting(straight((gray < FAINT) & ~zone & inside, mpx), walls, np.where(inside, owner, -1), mpx)
    return rooms, walls


def straight(mask, mpx):
    """The straight lines in it, WALL_M or longer: [(x0, y0, x1, y1) px]."""
    lines = cv2.HoughLinesP(mask.astype(np.uint8) * 255, 1, np.pi / 360, 25, minLineLength=WALL_M / mpx, maxLineGap=2)
    return [] if lines is None else [tuple(map(int, l)) for l in lines.reshape(-1, 4)]


def parting(lines, walls, owner, mpx):
    """Those of `lines` that part two spaces, or one from outside, and are not in `walls` yet. owner: pixel -> space, -1 outside the
    building, 0 for what is no floor (a wall, a desk)."""
    known, out = np.zeros(owner.shape, np.uint8), []
    for x0, y0, x1, y1 in walls:
        cv2.line(known, (x0, y0), (x1, y1), 1, 3)
    for l in lines:
        a, b = np.array(l[:2], float), np.array(l[2:], float)
        at, aside = a + np.linspace(0.1, 0.9, 9)[:, None] * (b - a), (b - a)[::-1] * (1, -1) / math.dist(a, b) * BESIDE_M / mpx
        on, left, right = (m[tuple(np.clip(np.rint(at + s * aside).astype(int)[:, ::-1], 0, np.array(m.shape) - 1).T)]
                           for m, s in ((known, 0), (owner, 1), (owner, -1)))
        if ((left != right) & (left * right != 0)).mean() > 0.8 and on.mean() < 0.5:
            out.append(l)
            cv2.line(known, l[:2], l[2:], 1, 3)
    return out


@functools.cache
def footprints():
    """Every OSM building ring in world metres, merged and grown by CLIP_M (neighbours too: links run into them)."""
    rings = json.loads((DATA / "osm.json").read_text())["buildings"].values()
    return shapely.union_all([Polygon(build_layout.to_world(b["ring"])).buffer(0) for b in rings]).buffer(CLIP_M)


def trace_floor(floor, fit):
    """Writes spaces + walls into a raster floor; False when it has no image or room numbers (vector or OCR)."""
    im = next((p for p in floor["primitives"] if p["kind"] == "image"), None)
    texts = [p for p in floor["primitives"] if p["kind"] == "text" and p["layer"] == "Room Numbers"
             and ROOM_LABEL.match(p["text"].strip())]
    if not im:
        return False
    img = cv2.imread(str(DATA / im["src"]))
    H, W = img.shape[:2]
    ta, _, _, td, te, tf = im["transform"]
    # page pt <-> image px, cropped to the fitted plan region (the image is a whole screenshot)
    x0, y0, x1, y1 = fit["region"]
    c0 = max(0, int((x0 - te) / ta * W)), max(0, int((y0 - tf) / td * H))
    c1 = min(W, int((x1 - te) / ta * W)), min(H, int((y1 - tf) / td * H))
    to_px = lambda x, y: (int((x - te) / ta * W) - c0[0], int((y - tf) / td * H) - c0[1])
    to_pt = lambda x, y: [rnd(te + (x + c0[0]) / W * ta), rnd(tf + (y + c0[1]) / H * td)]

    labels, label_ids = {}, {}
    for t in texts:
        b, name = t["bbox"], t["text"].strip()
        if name not in labels:
            labels[name] = to_px((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
            label_ids[name] = t["id"], [rnd((b[0] + b[2]) / 2), rnd((b[1] + b[3]) / 2)]
    crop, by_hand = img[c0[1]:c1[1], c0[0]:c1[0]], AREAS.get(floor["id"], {})
    if not texts:
        labels, printed = ocr_labels(crop)
        crop = np.where(printed[..., None], 255, crop).astype(np.uint8)  # a number is no wall: it cuts a narrow hall in two
        misread = {name: said for name, said in by_hand.items() if not said or isinstance(said, str)}
        labels = {misread.get(name, name): at for name, at in labels.items() if misread.get(name, name)}
        label_ids = {name: (None, to_pt(x, y)) for name, (x, y) in labels.items()}
    if not labels:
        return False
    areas = [(name, [to_px(x, y) for x, y in ([s[0], [s[1][0], s[0][1]], s[1], [s[0][0], s[1][1]]] if len(s) == 2 else s)])
             for name, shapes in by_hand.items() if not isinstance(shapes, str) for s in shapes]
    allowed = None
    if fit["y"] >= 0:  # basements may reach past the building above
        c, s, (ox, oy), m = math.cos(fit.get("rot", 0)), math.sin(fit.get("rot", 0)), fit["origin"], fit["mpp"]
        px = lambda ring: np.int32([to_px((c * (x - ox) + s * (y - oy)) / m, (c * (y - oy) - s * (x - ox)) / m) for x, y in ring.coords])
        allowed = np.zeros(crop.shape[:2], np.uint8)
        for g in shapely.get_parts(footprints()):
            cv2.fillPoly(allowed, [px(g.exterior)], 1)
            cv2.fillPoly(allowed, [px(h) for h in g.interiors], 0)
        allowed = allowed > 0
    rooms, walls = trace(crop, labels, fit["mpp"] * ta / W, allowed, areas)

    spaces = []
    for name, poly in rooms.items():
        polygon = [to_pt(x, y) for x, y in poly]
        area, centre = area_centroid([tuple(v) for v in polygon])
        if isinstance(name, int):  # unlabelled free floor: walkable, not searchable
            spaces.append({"id": f"{floor['id']}/s{len(spaces)}", "label": None, "kind": "corridor", "kindSource": "none",
                           "shapeIds": [], "polygon": polygon, "centroid": [rnd(v) for v in centre],
                           "areaM2": rnd(area * fit["mpp"] ** 2, 2)})
            continue
        kind = SUFFIX_KIND.get(name[-1])
        label_id, at = label_ids.get(name, (None, [rnd(v) for v in centre]))  # a number OCR missed, read by eye
        spaces.append({"id": f"{floor['id']}/s{len(spaces)}", "label": name, "kind": kind or "unknown",
                       "kindSource": "suffix" if kind else "none", "shapeIds": [],
                       **({"labelId": label_id} if label_id else {}),
                       "polygon": polygon, "centroid": at,
                       "areaM2": rnd(area * fit["mpp"] ** 2, 2)})
    floor["spaces"] = spaces
    floor["walls"] = [[to_pt(a, b), to_pt(c, d)] for a, b, c, d in walls]
    return True


def main(argv):
    layout = json.loads((DATA / "layout.json").read_text())["buildings"]
    for bid, entry in layout.items():
        fits = {f: x for f, x in entry["floors"].items() if "region" in x}
        if (argv and bid not in argv) or not fits:
            continue
        path = DATA / f"{bid}.json"
        d = json.loads(path.read_text())
        done = [f["id"] for f in d["floors"] if f["id"] in fits and trace_floor(f, fits[f["id"]])]
        if done:
            path.write_text(json.dumps(d, separators=(",", ":"), ensure_ascii=False))
        print(f"{bid}: traced {len(done)} floors, {sum(len(f['spaces']) for f in d['floors'] if f['id'] in done)} spaces")


if __name__ == "__main__":
    main(sys.argv[1:])
