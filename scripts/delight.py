"""Takes the sun out of an aerial photo: a colour map for a renderer that casts its own shadows. Imported by fetch_satellite.py.

Reads data/osm_all.json for what the ground is. Flight simulators do the same to theirs ("delighting"): left in, a tower's shadow
of one June morning lies on the field at every hour, a second one beside the shadow the viewer draws.

A shadow in this photo is about ten times darker than the sunlit ground beside it and has next to no red, so turning it up gives
noise. Its colour comes from the nearest sunlit ground of the same kind (soft, paved, roof) and its grain from the photo."""

import json

import cv2
import numpy as np
from PIL import Image, ImageDraw

import build_layout

SOFT, PAVED, ROOF = 0, 1, 2
# metres across of the roads and paths that are mapped as a line
WIDTH = {"motorway": 11, "trunk": 11, "primary": 11, "secondary": 11, "tertiary": 11, "residential": 9, "unclassified": 9, "service": 6,
         "pedestrian": 5, "cycleway": 3, "footway": 2, "path": 2, "motorway_link": 7, "trunk_link": 7, "tertiary_link": 7}
DARK = (0.045, 0.085)  # linear light: all shadow below the first, none above the second
LEAF = (1.9, 3.4)  # how much greener than blue: a lawn in shade is under the first, a tree's own dark side over the second, and stays
LEAN_M = 4  # roofs lean out over the ground by this much on most buildings: that ground is nobody's example
REACH_M = (3, 8, 20, 50, 120)  # how far away sunlit ground of the same kind is looked for, nearest first
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)


def kinds(size, x_min, z_min, k):
    """What lies at each pixel, k pixels to a metre."""
    im = Image.new("L", size, SOFT)
    draw = ImageDraw.Draw(im)
    px = lambda line: [((x - x_min) * k, (z - z_min) * k) for x, z in build_layout.to_world(line)]
    els = json.loads((build_layout.DATA / "osm_all.json").read_text())["elements"]
    rings = lambda e: [p["line"] for p in [e, *e.get("members", [])] if len(p.get("line") or ()) > 2 and p.get("role") != "inner"]
    for e in els:
        t = e["tags"]
        if t.get("amenity") == "parking" or (t.get("area") == "yes" and "highway" in t):
            for ring in rings(e):
                draw.polygon(px(ring), fill=PAVED)
        elif e.get("line") and t.get("highway") in WIDTH:
            draw.line(px(e["line"]), fill=PAVED, width=max(1, round(WIDTH[t["highway"]] * k)), joint="curve")
    for e in els:
        if "building" in e["tags"]:
            for ring in rings(e):
                draw.polygon(px(ring), fill=ROOF)
    return np.asarray(im)


def shadows(lin, k):
    """0..1: how much of each pixel is in shadow."""
    light = cv2.GaussianBlur(lin, (0, 0), max(0.6, 0.5 * k))
    dark = 1 - np.clip((light @ LUMA - DARK[0]) / (DARK[1] - DARK[0]), 0, 1)
    leaf = np.clip((light[..., 1] / np.maximum(light[..., 2], 1e-4) - LEAF[0]) / (LEAF[1] - LEAF[0]), 0, 1)
    shade = (dark * (1 - leaf)).astype(np.float32)
    # no speck of its own, and its soft rim with it
    shade = cv2.morphologyEx(shade, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    rim = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(1.5 * k) + 1,) * 2)
    return cv2.GaussianBlur(cv2.dilate(shade, rim), (0, 0), max(0.5, 0.5 * k))


def delight(img, x_min, z_min, w_m):
    """img, whose west edge is w_m metres long from (x_min, z_min), with its shadows filled in."""
    k = img.width / w_m
    lin = (np.asarray(img, np.float32) / 255) ** 2.2
    kind, shade = kinds(img.size, x_min, z_min, k), shadows(lin, k)
    by_roof = cv2.dilate((kind == ROOF).astype(np.uint8), np.ones((2 * round(LEAN_M * k) + 1,) * 2, np.uint8)) > 0
    green = lin[..., 1] > 1.6 * lin[..., 2]
    out = lin.copy()
    for of in (SOFT, PAVED, ROOF):
        here = kind == of
        lit = here & (shade < 0.02)
        if of != ROOF:
            lit &= ~by_roof
        if of == SOFT:  # a crown is no lawn, nor is a white roof that leans out further
            lit &= ((lin @ LUMA) > 0.06) & ((lin @ LUMA) < 0.24)
        else:  # nor a road
            lit &= ~(green & ((lin @ LUMA) < 0.16))
        lit = lit.astype(np.float32)
        fill, got = np.zeros_like(lin), np.zeros(lit.shape, np.float32)
        for reach in REACH_M:
            s = reach * k
            # blurs this wide are made small: the same picture for a hundredth of the work
            f = max(1, int(s / 3))
            small = (max(1, img.width // f), max(1, img.height // f))
            n = cv2.GaussianBlur(cv2.resize(lit, small, interpolation=cv2.INTER_AREA), (0, 0), s / f)
            c = cv2.GaussianBlur(cv2.resize(lin * lit[..., None], small, interpolation=cv2.INTER_AREA), (0, 0), s / f) / np.maximum(n, 1e-4)[..., None]
            n, c = (cv2.resize(a, img.size, interpolation=cv2.INTER_LINEAR) for a in (n, c))
            take = (1 - got) * np.clip(n / 0.08, 0, 1)
            fill += take[..., None] * c
            got += take
        grain = lin @ LUMA
        grain = np.clip((grain + 0.01) / (cv2.GaussianBlur(grain, (0, 0), 2 * k) + 0.01), 0.88, 1.14)
        a = (shade * got * here)[..., None]
        out = out * (1 - a) + fill * grain[..., None] * a
    return Image.fromarray((np.clip(out, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8))
