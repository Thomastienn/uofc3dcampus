"""One PDF page -> its primitives for parse_floorplans.py: every path, text run and image with its style, the lossless layer."""

import bisect
import hashlib

import pymupdf
from floorplan_geom import bbox_contains, col, items_to_commands, rnd, to_rgb
from floorplan_text import decode, split_runs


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
