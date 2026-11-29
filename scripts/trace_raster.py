"""Rooms + walls for raster plan pages (MT, LSIH) -> written into data/<ID>.json floors.

Usage: python3 scripts/trace_raster.py [ID ...]   (no args = every building with fitted raster plans)
Run after build_layout.py (needs each page's OSM fit), and again after parse_floorplans.py, which
rewrites the building files without these. Then bake and build_graph.py treat them like vector floors.

Only the walls of these pages are an image; their room numbers are vector text. So:
- spaces: each room number seeds a region of the free (white) floor; regions grow until they meet,
  which happens at narrow places such as doorways. Kind comes from the label suffix. These spaces
  have no shapeIds (no path draws them); centroid is where the number is printed. Open-plan
  workstation labels (no walls around them) get blob-shaped regions: fine for search and routing,
  so the viewer does not draw walls from these polygons.
- walls: long straight ink lines (walls, partitions; furniture edges are shorter), as segments.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
from parse_floorplans import ROOM_LABEL, SUFFIX_KIND, area_centroid, rnd  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"
INK = 160  # grey below this is a drawn line
OPEN_M = 0.6  # free space narrower than this (wall cavities, furniture gaps) is not floor
DOOR_M = 1.0  # doorways up to this wide close when the floor shrinks by half of it: one core per room
SNAP_M = 1.8  # a label printed on furniture or a wall moves this far at most to reach a room core
WALL_M = 1.4  # shortest straight line kept as a wall
SIMPLIFY_M = 0.2
GROW_M = 0.2  # spaces stop at the wall's inner line; grow them so neighbours meet within build_graph's WALL gap
SHAFT_M = 3.0  # stairs/elevators also cover this square on their number: wells are all tread lines, and
               # the number sits in the same spot every storey, so the floors' shafts overlap (build_graph links)
OUTLINE_GAP_M = 2.0  # entrances and gaps in the outer wall up to this wide still close the building outline


def disk(m, mpx):
    n = max(3, int(round(m / mpx)) | 1)
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def trace(img, labels, mpx):
    """img: BGR plan; labels: {text: (x, y) px}; mpx: metres per pixel.
    -> rooms {text: polygon px}, walls [(x0, y0, x1, y1) px]."""
    ink = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) < INK
    free = cv2.morphologyEx((~ink).astype(np.uint8), cv2.MORPH_OPEN, disk(OPEN_M, mpx)) > 0
    # building = biggest blob of ink, door gaps closed, holes filled
    lab, n = ndimage.label(cv2.morphologyEx(ink.astype(np.uint8), cv2.MORPH_CLOSE, disk(OUTLINE_GAP_M, mpx)) > 0)
    inside = ndimage.binary_fill_holes(lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1) if n else ~ink

    free &= inside
    cores = cv2.erode(free.astype(np.uint8), disk(DOOR_M, mpx)) > 0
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
    names = [n for ls in by_core.values() for n, _, _ in ls]
    seed = np.zeros(ink.shape, np.int32)  # core pixel -> 1-based index into names, 0 = unlabelled core
    for c, ls in by_core.items():
        ys, xs = np.nonzero(core_id == c)
        # several labels in one core (open-plan desks): split it by nearest label
        d = (xs[:, None] - [x for _, x, _ in ls]) ** 2 + (ys[:, None] - [y for _, _, y in ls]) ** 2
        seed[ys, xs] = np.array([names.index(n) + 1 for n, _, _ in ls])[np.argmin(d, axis=1)]
    # every free pixel joins the nearest core in its own connected free area (never across a wall)
    _, (iy, ix) = ndimage.distance_transform_edt(~cores, return_indices=True)
    area, _ = ndimage.label(free)
    owner = np.where(free & (area == area[iy, ix]), seed[iy, ix], 0)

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

    lines = cv2.HoughLinesP((ink & inside).astype(np.uint8) * 255, 1, np.pi / 360, 25,
                            minLineLength=WALL_M / mpx, maxLineGap=2)
    walls = [] if lines is None else [tuple(map(int, l)) for l in lines.reshape(-1, 4)]
    return rooms, walls


def trace_floor(floor, fit):
    """Writes spaces + walls into a raster floor; False when it has no image or room numbers."""
    im = next((p for p in floor["primitives"] if p["kind"] == "image"), None)
    texts = [p for p in floor["primitives"] if p["kind"] == "text" and p["layer"] == "Room Numbers"
             and ROOM_LABEL.match(p["text"].strip())]
    if not im or not texts:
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
    rooms, walls = trace(img[c0[1]:c1[1], c0[0]:c1[0]], labels, fit["mpp"] * ta / W)

    spaces = []
    for name, poly in rooms.items():
        polygon = [to_pt(x, y) for x, y in poly]
        kind = SUFFIX_KIND.get(name[-1])
        spaces.append({"id": f"{floor['id']}/s{len(spaces)}", "label": name, "kind": kind or "unknown",
                       "kindSource": "suffix" if kind else "none", "shapeIds": [], "labelId": label_ids[name][0],
                       "polygon": polygon, "centroid": label_ids[name][1],
                       "areaM2": rnd(area_centroid([tuple(v) for v in polygon])[0] * fit["mpp"] ** 2, 2)})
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
