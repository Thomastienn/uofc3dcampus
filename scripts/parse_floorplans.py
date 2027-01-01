"""Parse floorplans/*.pdf into data/<ID>.json + data/campus.json (see schema/floorplan.ts).

Usage: python3 scripts/parse_floorplans.py [ID ...]   (no args = every PDF in manifest.json)

Lossless layer (floorplan_page.py): every path/text/image with its style, coords rounded to 0.001 pt.
What a sheet leaves out and another source draws: data/plan_manual.json.
Semantic layer (floorplan_semantics.py): matched by ArcGIS layer name when the PDF has layers, else by drawing style
(only 5 PDFs keep layer names; the style of each layer is identical in all of them).
"""

import datetime
import hashlib
import json
import re
import sys
from pathlib import Path

import pymupdf
from floorplan_geom import area_centroid, flatten, inside, rnd
from floorplan_page import page_primitives
from floorplan_semantics import LEGEND, norm, semantics
from floorplan_text import build_glyph_table

ROOT = Path(__file__).resolve().parent.parent
PDF_DIR = ROOT / "floorplans"
OUT_DIR = ROOT / "data"

TITLE = re.compile(r"^(?P<name>.*?)\s*-\s*Floor\s+(?P<level>\S+)\s*$")


# ---------- title and floor order ----------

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


# ---------- what a sheet leaves out ----------

LEFT_OUT = json.loads((OUT_DIR / "plan_manual.json").read_text())["floors"]
# drawn as the sheets draw them
STAIR_LINE = {"kind": "path", "layer": "", "fill": None, "stroke": [1.0, 0.40392, 0.12157], "fillOpacity": 1.0, "strokeOpacity": 1.0,
              "strokeWidth": 1.0, "lineCap": 1, "lineJoin": 1, "dashes": "[] 0", "evenOdd": False}
STAIR_SPACE = {**STAIR_LINE, "fill": next(e["fill"] for e in LEGEND if e["kind"] == "stair"), "stroke": [0.43137, 0.43137, 0.43137], "strokeWidth": 0.7}


def add_left_out(fid, stairs, prims, spaces, features):
    """Stairs another source draws on this floor (plan_manual.json), as if the sheet had them: with no hole in the floor's outline where one starts."""
    outlines = {i for f in features if f["kind"] == "floor_outline" for i in f["shapeIds"]}
    for st in stairs:
        foot = [tuple(v) for v in st["foot"]]
        size, c = area_centroid(foot)
        for p in (p for p in prims if p["id"] in outlines):
            starts = [i for i, cmd in enumerate(p["commands"]) if cmd[0] == "M"]
            rings = [p["commands"][a:b] for a, b in zip(starts, [*starts[1:], None])]
            mids = [area_centroid(flatten(r)[0]) for r in rings]
            p["commands"] = [cmd for r, (area, mid) in zip(rings, mids) if area > 2 * size or not inside(mid, foot) for cmd in r]

        def draw(style, pts, end=()):
            xs, ys = zip(*pts)
            prims.append({**style, "id": f"{fid}/m{len(prims)}", "z": len(prims), "bbox": [min(xs), min(ys), max(xs), max(ys)],
                          "commands": [["M", *pts[0]], *(["L", *p] for p in pts[1:]), *end]})
            return prims[-1]["id"]

        spaces.append({"id": f"{fid}/s{len(spaces)}", "label": None, "kind": "stair", "kindSource": "manual", "shapeIds": [draw(STAIR_SPACE, foot, [["Z"]])],
                       "polygon": [list(p) for p in (*foot, foot[0])], "centroid": [rnd(c[0]), rnd(c[1])], **({"open": True} if st.get("open") else {})})
        lines = [draw(STAIR_LINE, [(x, r["y"][0]), (x, r["y"][1])]) for r in st["rows"]
                 for x in (rnd(r["x"][0] + (r["x"][1] - r["x"][0]) * i / (r["n"] - 1)) for i in range(r["n"]))]
        if lines:
            features.append({"id": f"{fid}/f{len(features)}", "kind": "stair_lines", "name": None, "shapeIds": lines})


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
        add_left_out(fid, LEFT_OUT.get(fid, {}).get("stairs", []), prims, spaces, features)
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
                       "features": features, "annotations": ann,
                       **{k: v for k, v in LEFT_OUT.get(fid, {}).items() if k == "credits"}})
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
    if unknown := set(argv) - {e["ids"][0] for e in manifest}:
        raise SystemExit(f"not a building id in floorplans/manifest.json: {', '.join(sorted(unknown))}")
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
    if argv:  # the tracked log is every building's
        print("\n".join(log))
    else:
        (OUT_DIR / "parse_log.txt").write_text("\n".join(log) + "\n")
        print(f"{len(log)} warnings -> data/parse_log.txt")


if __name__ == "__main__":
    main(sys.argv[1:])
