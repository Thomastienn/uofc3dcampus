"""KA: Kananaskis Hall mobile exterior on the shared trim sheet. References in refpack/REFS.md.
RU/build.py runs this file and calls hall() with its own footprint; AU and IH reuse frame() and run().

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/KA/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex mean of the OSM ring (refpack/osm.json),
projected like the viewer (viewer/src/campus/model.ts). z = 0 is the viewer's ground at the origin
(these halls have no base in data/terrain.json, so viewer/src/stage.ts baseY stands them there).
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.dirname(HERE)
ROOT = os.path.dirname(MODELS)
sys.path.insert(0, os.path.join(MODELS, "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

# ------------------------------------------------------------- frame ----
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R      # viewer projection (model.ts LAT0/LON0)
TER = json.load(open(os.path.join(ROOT, "data", "terrain.json")))


def world(lat, lon):
    """[lat, lon] -> viewer world (x east, y north) metres."""
    return (lon + 114.13) * KX, (lat - 51.078) * KY


def ground(x, yn):
    """Viewer terrain height at world (x, y north): viewer/src/map/ground/terrain.ts y(), same cell split."""
    st, nx, nz, H = TER["step"], TER["nx"], TER["nz"], TER["heights"]
    a = min(max((x - TER["x0"] - st / 2) / st, 0), nx - 1)
    b = min(max((-yn - TER["z0"] - st / 2) / st, 0), nz - 1)
    i, j = min(int(a), nx - 2), min(int(b), nz - 2)
    fu, fv = a - i, b - j
    h = lambda i, j: H[j * nx + i] / 10
    if fu >= fv:
        return h(i, j) + fu * (h(i + 1, j) - h(i, j)) + fv * (h(i + 1, j + 1) - h(i + 1, j))
    return h(i, j) + fv * (h(i, j + 1) - h(i, j)) + fu * (h(i + 1, j + 1) - h(i, j + 1))


def frame(folder, way):
    """(O, pts, skirt_z): outlines dict, OSM ring vertices in the model frame (OSM order, not closed),
    and a wall-foot height 0.3 m under the lowest viewer ground along the ring."""
    els = json.load(open(os.path.join(folder, "refpack", "osm.json")))["elements"]
    g = next(e for e in els if e["id"] == way)["geometry"][:-1]
    lat, lon = sum(p["lat"] for p in g) / len(g), sum(p["lon"] for p in g) / len(g)
    ox, oy = world(lat, lon)
    pts = [(x - ox, y - oy) for x, y in (world(p["lat"], p["lon"]) for p in g)]
    low = min(ground(ox + a[0] + (b[0] - a[0]) * t / 20, oy + a[1] + (b[1] - a[1]) * t / 20)
              for a, b in zip(pts, pts[1:] + pts[:1]) for t in range(20)) - ground(ox, oy)
    O = {"centroid_latlon": [round(lat, 7), round(lon, 7)], "osm": {"id": f"way/{way}"},
         "osm_footprint": [list(p) for p in pts]}
    return O, pts, round(min(low, 0.0) - 0.3, 2)


def run(code, out, O, build, height, refs, cameras, render, **extra):
    """Standard pipeline: build, export hi/md/lo and <CODE>.blend (models/_tools/mktiers.py), meta, render."""
    import bpy
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, out, code, 10000, 250_000)
    meta = mk.write_meta(out, code, O, height, bud, refs, lods=lods, **extra)
    if render:
        mk.render_setup()
        mk.render(os.path.join(out, "renders", "overview.png"), mk.overview_cam(O, height), (960, 720))
        for name, (cam, size) in cameras.items():
            mk.render(os.path.join(out, "renders", f"{name}.png"), cam, size)
        bpy.context.scene.camera = None
    return meta


def keep_blend(out):
    """Save the built scene (mesh and material only) as work.blend, textures by relative path."""
    import bpy
    path = os.path.join(out, "work.blend")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)


# ------------------------------------------------- 1965 Y-plan hall ----
# Heights in metres above z = 0 [DSM: NRCan HRDEM 1 m]; storey split from photos.
BASE = 1.65                     # half-sunk basement with low windows [seen ref1]
STOREY = 2.75                   # 7 storeys above it [seen ref1: 7 window rows; osm: 7 levels]
ROOF = BASE + 7 * STOREY        # 20.9 wing roof [DSM 21]
WING_TOP = ROOF + 0.3
CORE_TOP = 25.0                 # hexagonal centre [DSM 25]
PENT_TOP = 26.8                 # set-back penthouse on it [DSM 26.5-26.8]
WALL = (0.93, 0.90, 0.84)       # tan precast spandrels [seen vo_ucal_ka_exterior]
PIER = "cream"
RED, TEAL, DARK = (0.78, 0.16, 0.16), (0.55, 0.80, 0.74), (0.20, 0.23, 0.25)
PANELS = [(RED, RED), (DARK, TEAL), (TEAL, DARK), (RED, DARK), (TEAL, RED), (DARK, RED), (RED, TEAL)]


def window(W, u0, u1, z0, z1):
    W.quad(u0, u1, z0, z1, "curtain_grey", off=0.03, fit=True)


def sill_rows():
    return [(BASE + k * STOREY + 0.85, BASE + k * STOREY + 2.25) for k in range(7)]


def wall_base(W, skirt, top, tint=WALL):
    W.quad(0, None, skirt, BASE, "neutral", tint=(0.62, 0.60, 0.56))
    W.quad(0, None, BASE, top, "cream_precast", tint=tint)


def pier(W, u, z0, z1, w=0.45, d=0.25):
    with mt.tier(W.B, "md"):
        W.box(max(u - w / 2, 0), min(u + w / 2, W.L), z0, z1, 0, d, PIER)


def long_face(W, skirt):
    """Pier-and-spandrel frame: one wide window per bay and storey [seen ref1]."""
    wall_base(W, skirt, WING_TOP)
    n = max(1, round(W.L / 3.75))
    bay = W.L / n
    for i in range(n):
        u0, u1 = i * bay + 0.38, (i + 1) * bay - 0.38
        with mt.tier(W.B, "md"):
            W.quad(u0, u1, 0.2, 0.95, "glass_black", off=0.03)
        for z0, z1 in sill_rows():
            window(W, u0, u1, z0, z1)
    for i in range(n + 1):
        pier(W, min(max(i * bay, 0.23), W.L - 0.23), skirt, WING_TOP)


def panel_strip(W, u0, u1, z0=BASE):
    """Red / dark / teal infill panels of the stair glazing [seen vo_ucal_ka_exterior]."""
    mid = (u0 + u1) / 2
    with mt.tier(W.B, "md"):
        for k in range(14):
            za, zb = z0 + (ROOF - z0) * k / 14, z0 + (ROOF - z0) * (k + 1) / 14
            for (a, b), c in zip(((u0, mid), (mid, u1)), PANELS[k % len(PANELS)]):
                W.quad(a + 0.05, b - 0.05, za + 0.07, zb - 0.07, "neutral" if c == RED else "glass_pale",
                       off=0.05, tint=c, fit=True)
    W.quad(u0, u1, z0, ROOF, "grey_dark", off=0.025)


def end_face(W, skirt):
    wall_base(W, skirt, WING_TOP)
    c = W.L / 2
    panel_strip(W, c - 1.6, c + 1.6)
    for u in (c - 1.8, c + 1.8):
        pier(W, u, skirt, WING_TOP, w=0.4)


def short_face(W, skirt):
    wall_base(W, skirt, WING_TOP)
    if W.L >= 2.8:
        c, h = W.L / 2, min(0.8, W.L / 2 - 0.6)
        for z0, z1 in sill_rows():
            window(W, c - h, c + h, z0, z1)


def louvres(W, z0, z1, n=3):
    gap = (W.L - 1.2) / n
    for i in range(n):
        with mt.tier(W.B, "hi"):
            W.quad(0.6 + i * gap + 0.25, 0.6 + (i + 1) * gap - 0.25, z0, z1, "louvre_mech", off=0.03,
                   tint=(0.7, 0.7, 0.7), fit=True)


def junction_face(W, skirt, door):
    """Chamfer between two wings: window, panel strip, window; runs up into the hex core [seen]."""
    wall_base(W, skirt, CORE_TOP)
    c = W.L / 2
    for u in (1.65, W.L - 1.65):
        W.quad(u - 0.95, u + 0.95, 0.2, 0.95, "glass_black", off=0.03)
        for z0, z1 in sill_rows():
            window(W, u - 0.95, u + 0.95, z0, z1)
    panel_strip(W, c - 1.0, c + 1.0)
    for u in (0.23, 3.15, W.L - 3.15, W.L - 0.23):
        pier(W, u, skirt + 0.05, ROOF)       # foot raised: not coplanar with the wing piers at the corner
    if door:                    # glazed entry and flat canopy [seen ref1]
        W.quad(c - 1.4, c + 1.4, 0.0, 2.4, "storefront", off=0.06)
        W.box(c - 2.4, c + 2.4, 2.55, 2.9, 0, 1.6, "concrete")
    else:
        W.quad(c - 1.0, c + 1.0, 0.0, BASE, "neutral", off=0.05, tint=RED)
    louvres(W, 23.3, 24.3)


def hall(B, pts, skirt, core, wings, ends, long, doors, plant, pent_top=PENT_TOP):
    """Y-plan hall. core: 6 OSM vertex ids of the hexagon, CCW, the three junction faces starting at
    even positions; wings: three CCW vertex id runs, each closing on a core edge. long / ends / doors:
    edges (id, id) that get the window frame, the end panel strip, or the entry (junctions only)."""
    P = lambda ids: [pts[i] for i in ids]
    junctions = {(core[k], core[k + 1]) for k in (0, 2, 4)}
    for run_ids in wings:
        ring = P(run_ids)
        assert mk.area(ring) > 0, "wing ring must be CCW"
        for k in range(len(ring) - 1):                      # the closing edge lies on the core
            e = (run_ids[k], run_ids[k + 1])
            W = mk.Wall(B, ring[k], ring[k + 1])
            if e in long:
                long_face(W, skirt)
            elif e in ends:
                end_face(W, skirt)
            else:
                short_face(W, skirt)
        mk.parapet(B, ring, ROOF, h=0.3, t=0.3, outer=None, inner="concrete", cap="cream",
                   roof="roof_membrane")
    hexa = P(core)
    assert mk.area(hexa) > 0, "core ring must be CCW"
    for k in range(6):
        e = (core[k], core[(k + 1) % 6])
        W = mk.Wall(B, hexa[k], hexa[(k + 1) % 6])
        if e in junctions:
            junction_face(W, skirt, e in doors)
        else:                                               # wing root: only the part above the wing roof
            W.quad(0, None, ROOF, CORE_TOP, "cream_precast", tint=WALL)
            louvres(W, 23.3, 24.3)
    mk.parapet(B, hexa, CORE_TOP - 0.2, h=0.2, t=0.3, outer=None, inner="concrete", cap="cream",
               roof="roof_gravel")
    cx, cy = sum(p[0] for p in hexa) / 6, sum(p[1] for p in hexa) / 6
    pent = [(cx + (x - cx) * 0.68, cy + (y - cy) * 0.68) for x, y in hexa]
    mk.extrude(B, pent, [(CORE_TOP - 0.2, pent_top, "cream_precast", WALL)], roof="roof_gravel")
    for x, y, w, d, a, top in plant:
        with mt.tier(B, "md"):
            mk.prism(B, mk.rect(x, y, w, d, a), pent_top, top, "louvre_mech", "grey_mid")


# ------------------------------------------------------------- BUILD ----
CODE = "KA"
NAME = "Kananaskis Hall"
CORE = [7, 13, 24, 26, 35, 38]
WINGS = [[38, 0, 1, 2, 3, 5, 6, 7], [13, 15, 16, 18, 19, 23, 24], [26, 27, 28, 29, 30, 32, 34, 35]]
LONG = {(38, 0), (6, 7), (13, 15), (23, 24), (26, 27), (34, 35)}
ENDS = {(2, 3), (18, 19), (29, 30)}
DOORS = {(24, 26)}              # east junction, toward the courtyard [inferred which junction ref1 shows]
PLANT = [(-0.4, 4.2, 6.0, 3.2, 60, 28.6), (4.2, 0.4, 3.5, 2.2, 0, 28.2)]   # roof plant [DSM, Esri]
HEIGHT = 28.6

O, PTS, SKIRT = frame(HERE, 25619423)
# ref1 camera: least-squares fit on 6 ref1 points with eye height fixed at 1.6 m, rms 6.9 px (refpack/REFS.md)
CAMERAS = {"ref1_grizzwald": ({"loc": [100.24, -19.85, 1.6], "euler": [1.6921, -0.0079, 1.4028], "lens": 46.75},
                              (768, 576))}


def build():
    B = mk.Builder()
    hall(B, PTS, SKIRT, CORE, WINGS, ENDS, LONG, DOORS, PLANT)
    return mk.finish(B, CODE)


def main(render=True):
    return run(CODE, HERE, O, build, HEIGHT, 2, CAMERAS, render, name=NAME,
               levels={"roof_z": ROOF, "core_z": CORE_TOP, "skirt_z": SKIRT})


if __name__ == "__main__":
    main()
