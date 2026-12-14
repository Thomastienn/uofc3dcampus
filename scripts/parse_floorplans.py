"""Parse floorplans/*.pdf into data/<ID>.json + data/campus.json (see schema/floorplan.ts).

Usage: python3 scripts/parse_floorplans.py [ID ...]   (no args = every PDF in manifest.json)

Lossless layer: every path/text/image with its style, coords rounded to 0.001 pt.
Semantic layer: matched by ArcGIS layer name when the PDF has layers, else by drawing style
(only 5 PDFs keep layer names; the style of each layer is identical in all of them).
"""

import bisect
import datetime
import difflib
import hashlib
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path

import pymupdf
from floorplan_geom import (  # noqa: F401
    area_centroid, bbox_contains, bbox_overlap, center, col, flatten, inside,
    items_to_commands, rnd, same, to_rgb,
)
from floorplan_text import build_glyph_table, decode, split_runs  # noqa: F401

ROOT = Path(__file__).resolve().parent.parent
PDF_DIR = ROOT / "floorplans"
OUT_DIR = ROOT / "data"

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
TITLE = re.compile(r"^(?P<name>.*?)\s*-\s*Floor\s+(?P<level>\S+)\s*$")


# ---------- page -> primitives ----------

def page_primitives(doc, page, fid, glyphs, images_out):
    prims, clips = [], []
    clip_scissor = {}
    stack = []  # (level, clipId or None)
    draw_clip = []  # (seqno, clipId) for assigning text clips
    for d in page.get_drawings(extended=True):
        lvl = d["level"]
        while stack and stack[-1][0] >= lvl:
            stack.pop()
        if d["type"] in ("clip", "group"):
            cid = None
            if d["type"] == "clip":
                cid = f"{fid}/c{len(clips)}"
                clips.append({"id": cid, "commands": items_to_commands(d["items"], d.get("closePath")),
                              "evenOdd": bool(d.get("even_odd"))})
                clip_scissor[cid] = tuple(d["scissor"])
            stack.append((lvl, cid))
            continue
        # shortcut: only the innermost clip is kept (schema has one clipId); nested clips
        # are intersected, so content may show outside an outer non-rect clip (map frame corners).
        clip = next((c for _, c in reversed(stack) if c), None)
        draw_clip.append((d["seqno"], clip))
        t = d["type"]
        r = d["rect"]
        p = {"kind": "path", "z": d["seqno"], "layer": d.get("layer") or "",
             "bbox": [rnd(r.x0), rnd(r.y0), rnd(r.x1), rnd(r.y1)],
             "commands": items_to_commands(d["items"], d.get("closePath")),
             "fill": col(d.get("fill")) if "f" in t else None,
             "stroke": col(d.get("color")) if "s" in t else None,
             "fillOpacity": rnd(d.get("fill_opacity") or 1.0),
             "strokeOpacity": rnd(d.get("stroke_opacity") or 1.0),
             "strokeWidth": rnd(d.get("width") or 0.0),
             "lineCap": int(max(d.get("lineCap") or (0,))),
             "lineJoin": int(d.get("lineJoin") or 0),
             "dashes": d.get("dashes") or "[] 0",
             "evenOdd": bool(d.get("even_odd"))}
        if clip:
            p["clipId"] = clip
        prims.append(p)

    seqs = [s for s, _ in draw_clip]
    for t in page.get_texttrace():
        if not t["chars"]:
            continue
        for run in split_runs(t["chars"], t["dir"], t["size"]):
            text = "".join(decode(c, t["font"], glyphs) for c in run)
            if not text.strip():
                continue
            b = [min(c[3][0] for c in run), min(c[3][1] for c in run),
                 max(c[3][2] for c in run), max(c[3][3] for c in run)]
            p = {"kind": "text", "z": t["seqno"], "layer": t.get("layer") or "",
                 "bbox": [rnd(v) for v in b], "text": text,
                 "origin": [rnd(run[0][2][0]), rnd(run[0][2][1])], "font": t["font"],
                 "size": rnd(t["size"]), "color": col(to_rgb(t["color"])),
                 "dir": [rnd(v, 4) for v in t["dir"]], "flags": t["flags"]}
            # text has no clip info in PyMuPDF: borrow the clip of the neighbouring drawing
            # if the text sits inside it.
            i = bisect.bisect_left(seqs, t["seqno"])
            for j in (i - 1, i):
                if 0 <= j < len(draw_clip) and draw_clip[j][1] and bbox_contains(clip_scissor[draw_clip[j][1]], b):
                    p["clipId"] = draw_clip[j][1]
                    break
            prims.append(p)

    img_z = [i for i, e in enumerate(page.get_bboxlog()) if e[0] == "fill-image"]
    rot = page.rotation_matrix  # image info is in unrotated space; raster PDFs use /Rotate 90
    for n, info in enumerate(page.get_image_info(xrefs=True)):
        src = save_image(doc, info["xref"], images_out)
        bb = pymupdf.Rect(info["bbox"]) * rot
        prims.append({"kind": "image", "z": img_z[n] if n < len(img_z) else n, "layer": "",
                      "bbox": [rnd(v) for v in bb], "src": src,
                      "width": info["width"], "height": info["height"],
                      "transform": [rnd(v, 5) for v in pymupdf.Matrix(info["transform"]) * rot]})

    prims.sort(key=lambda p: p["z"])
    for n, p in enumerate(prims):
        p["id"] = f"{fid}/p{n}"
    return prims, clips


def save_image(doc, xref, images_out):
    """Write the image (with soft mask) once per content hash, return its data-relative path."""
    info = doc.extract_image(xref)
    if info["ext"] in ("jpeg", "jpg") and not info.get("smask"):
        data, ext = info["image"], "jpg"
    else:
        pix = pymupdf.Pixmap(doc, xref)
        if pix.colorspace and pix.colorspace.n not in (1, 3):
            pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
        if info.get("smask") and not pix.alpha:
            mask = pymupdf.Pixmap(doc, info["smask"])
            if (mask.width, mask.height) != (pix.width, pix.height):
                mask = pymupdf.Pixmap(mask, pix.width, pix.height, None)
            pix = pymupdf.Pixmap(pix, mask)
        data, ext = pix.tobytes("png"), "png"
    name = f"{hashlib.sha1(data).hexdigest()[:16]}.{ext}"
    path = images_out / name
    if not path.exists():
        path.write_bytes(data)
    return f"images/{name}"


# ---------- semantics ----------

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


def find_title(texts, page, ocr):
    big = sorted((t for t in texts if t["size"] >= 15 and t["bbox"][3] < 70), key=lambda t: t["bbox"][0])
    if big:
        return " ".join(t["text"] for t in big), big[0]["id"]
    if ocr:  # raster-only pages: OCR the title strip only
        try:
            pix = page.get_pixmap(dpi=400, clip=pymupdf.Rect(0, 0, 600, 60))
            s = " ".join(pymupdf.open("pdf", pix.pdfocr_tobytes())[0].get_text().split())
            # floor codes never contain the letters I/O; OCR confuses them with 1/0
            return re.sub(r"(Floor\s+)(\S+)$", lambda m: m.group(1) + m.group(2).replace("I", "1").replace("O", "0"), s), None
        except Exception as e:  # tesseract missing or failed
            print(f"  OCR failed: {e}", file=sys.stderr)
    return None, None


def floor_order(level, fallback, top=0):
    """Vertical sort key. P is penthouse (room numbers on P floors continue above the top storey),
    so Pn = top + n where `top` is the building's highest non-penthouse order.
    shortcut: G (ground), M (mezzanine) and "A" (half level) placements are guesses from the
    codes alone; check against real buildings before routing."""
    m = re.fullmatch(r"([BPGM]?)(\d+)(A?)", level)
    if not m:
        return fallback
    p, n, half = m.group(1), int(m.group(2)), 0.25 if m.group(3) else 0
    base = {"": n, "B": -n, "P": top + n, "G": 0, "M": n + 0.5}[p]
    return base + half


def place_penthouses(floors):
    """Re-order P floors above the building's top storey (needs every floor parsed first)."""
    pent = [f for f in floors if f["level"].startswith("P")]
    # whole storeys only: a top half-level ("04A") still puts P1 on the next full storey
    top = int(max((f["order"] for f in floors if f not in pent and f["order"] < 1000), default=0) // 1)
    for f in pent:
        f["order"] = floor_order(f["level"], f["order"], top)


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


# ---------- driver ----------

def parse_building(entry, glyphs, ids_by_name, images_out, log):
    f = PDF_DIR / entry["file"]
    raw = f.read_bytes()
    doc = pymupdf.open(f)
    bid = entry["ids"][0]
    md = doc.metadata
    cd = md.get("creationDate") or ""
    mm = re.match(r"D:(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)", cd)
    created = datetime.datetime(*map(int, mm.groups())).isoformat() if mm else cd
    floors, seen = [], set()
    raster_only = all(not p.get_texttrace() and not p.get_drawings() for p in doc)
    for pno, page in enumerate(doc):
        tmp = f"{bid}/P{pno + 1}"
        prims, clips = page_primitives(doc, page, tmp, glyphs, images_out)
        texts = [p for p in prims if p["kind"] == "text"]
        title, title_id = find_title(texts, page, ocr=raster_only)
        tm = TITLE.match(title or "")
        if not tm:
            log.append(f"{bid} p{pno + 1}: skipped, title {title!r}")
            continue
        level = tm.group("level")
        fid = f"{bid}/F{level}"
        if fid in seen:
            fid = f"{fid}-p{pno + 1}"
        seen.add(fid)
        # re-key ids from the temp page id to the floor id
        s = json.dumps([prims, clips]).replace(f'"{tmp}/', f'"{fid}/')
        prims, clips = json.loads(s)
        if title_id:
            title_id = title_id.replace(f"{tmp}/", f"{fid}/")
        spaces, features, ann = semantics(fid, prims, ids_by_name, set(entry["ids"]))
        ann = {"title": {"text": title, "primitiveId": title_id}, **ann}
        mpp = ann["scaleBar"]["meters"] / ann["scaleBar"]["lengthPt"] if ann["scaleBar"] else None
        for sp in spaces:
            if mpp:
                sp["areaM2"] = rnd(area_centroid([tuple(v) for v in sp["polygon"]])[0] * mpp * mpp, 2)
        layers = list(dict.fromkeys(p["layer"] for p in prims if p["layer"]))
        floors.append({"id": fid, "level": level, "order": floor_order(level, 1000 + pno),
                       "page": pno + 1, "pageSize": [rnd(page.rect.width), rnd(page.rect.height)],
                       "scale": {"metersPerPoint": mpp and rnd(mpp, 6)}, "layers": layers,
                       "clips": clips, "primitives": prims, "spaces": spaces,
                       "features": features, "annotations": ann})
        missing = [k for k in ("scaleBar", "copyright", "mapFrame") if not ann.get(k)]
        if missing or not ann.get("northArrow"):
            log.append(f"{fid}: missing {missing + ([] if ann.get('northArrow') else ['northArrow'])}")
        if not spaces:
            log.append(f"{fid}: no spaces")
    place_penthouses(floors)
    return {"formatVersion": 1, "id": bid, "ids": entry["ids"], "names": entry["buildings"],
            "source": {"file": entry["file"], "url": entry["url"], "bytes": len(raw),
                       "creator": md.get("creator") or "", "creationDate": created,
                       "sha256": hashlib.sha256(raw).hexdigest()},
            "floors": floors}


def main(argv):
    manifest = json.loads((PDF_DIR / "manifest.json").read_text())
    todo = [e for e in manifest if not argv or e["ids"][0] in argv]
    OUT_DIR.mkdir(exist_ok=True)
    images_out = OUT_DIR / "images"
    images_out.mkdir(exist_ok=True)
    glyphs = build_glyph_table(PDF_DIR / e["file"] for e in manifest)
    ids_by_name = {}
    for e in manifest:
        for n in e["buildings"] + e["ids"]:
            ids_by_name.setdefault(norm(n), e["ids"][0])
    log = []
    for e in todo:
        b = parse_building(e, glyphs, ids_by_name, images_out, log)
        (OUT_DIR / f"{b['id']}.json").write_text(json.dumps(b, separators=(",", ":"), ensure_ascii=False))
        print(f"{b['id']}: {len(b['floors'])} floors, {sum(len(f['spaces']) for f in b['floors'])} spaces")
    # campus index always covers every building file present
    index = []
    for e in manifest:
        p = OUT_DIR / f"{e['ids'][0]}.json"
        if p.exists():
            b = json.loads(p.read_text())
            index.append({"id": b["id"], "ids": b["ids"], "names": b["names"], "file": p.name,
                          "floors": [{"id": f["id"], "level": f["level"], "order": f["order"]} for f in b["floors"]]})
    (OUT_DIR / "campus.json").write_text(json.dumps({"formatVersion": 1, "buildings": index, "legend": LEGEND}, indent=1))
    (OUT_DIR / "parse_log.txt").write_text("\n".join(log) + "\n")
    print(f"{len(log)} warnings -> data/parse_log.txt")


if __name__ == "__main__":
    main(sys.argv[1:])
