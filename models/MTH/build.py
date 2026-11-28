"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Mathison Hall (Haskayne School of Business, 2022). See refpack/REFS.md.
# Local frame: a = metres along the long axis (north -> south, bearing ~151 deg),
# e = metres across it (west -> east). World (x east, y north) = a * DA + e * DE.
DA = (0.4904, -0.8714)
DE = (0.8714, 0.4904)
Z = [0.0, 4.5, 8.6, 12.9, 17.2]  # storey lines [inferred: photo proportions, box ~ 1.15 x lower part]
ROOF = Z[4]
PAR = 1.0
HEIGHT = ROOF + PAR + 1.4       # atrium monitors on top

TERRA = (0.27, 0.25, 0.24)      # dark terracotta rainscreen, on metal_panel_h
TIMBER = (0.80, 0.58, 0.36)     # wood soffit, on neutral


def W(pts):
    return mk.ring([(a * DA[0] + e * DE[0], a * DA[1] + e * DE[1]) for a, e in pts])


def local(p):
    return (p[0] * DA[0] + p[1] * DA[1], p[0] * DE[0] + p[1] * DE[1])


# Lower rings (a, e). L2: F2, east face recessed to e = 18.5 (colonnade under the F3-F4 box),
# SE box overhang recessed to a = 28.6. L1: F1, also recessed 1.5 m on the west.
NORTH = [(-34.2, 18.5), (-34.18, 15.61), (-42.02, 13.78), (-41.86, -3.03), (-41.82, -7.64),
         (-38.68, -7.72), (-38.63, -10.18)]
SOUTH = [(27.95, -17.72), (32.47, -17.74), (32.68, -7.01), (28.48, -7.0), (28.6, 18.5)]
L2 = NORTH + [(-38.37, -24.61), (27.87, -24.6)] + SOUTH
L1 = NORTH + [(-38.5, -23.1), (27.9, -23.1)] + SOUTH
SOFFIT_E = [(-34.25, 22.3), (32.31, 21.84), (32.15, 16.81), (31.88, 8.13), (28.71, 8.11),
            (28.6, 18.5), (-34.2, 18.5)]
SOFFIT_W = [(-38.37, -24.61), (27.87, -24.6), (27.9, -23.1), (-38.5, -23.1)]


def face_kind(wall):
    """Classify a wall by its midpoint and outward normal in the local frame."""
    m = local(wall.p(wall.L / 2, 0, 0))
    na = wall.n[0] * DA[0] + wall.n[1] * DA[1]
    ne = wall.n[0] * DE[0] + wall.n[1] * DE[1]
    a, e = m
    if a > 28.0 and -18.0 < e < -6.5:
        return "tower"                          # SW stair/sign tower bump
    if ne > 0.7:
        return "east"
    if ne < -0.7 and a > -38.0:
        return "west"
    if na > 0.7 and e > 8.0:
        return "box_s"                          # SE overhang of the F3-F4 box
    if na > 0.7 and -7.1 < e <= 8.0:
        return "south_glass"
    if na < -0.7 or a < -38.0:
        return "north_glass" if (na < -0.7 and -3.5 < e < 14.0) else "north_dark"
    return "west"


# tile per (kind, storey index 0..3)
def tile_for(kind, i):
    if kind in ("tower", "north_dark"):
        return ("metal_panel_h", TERRA)
    if kind in ("east", "box_s"):
        return ("curtain_grey", (0.6, 0.6, 0.62)) if i >= 2 else ("glass_pale", (1, 1, 1))
    if kind == "west":
        return ("curtain_bronze", (1, 1, 1)) if i >= 1 else ("glass_pale", (0.9, 0.9, 0.9))
    return ("glass_pale", (1, 1, 1))            # south curtain wall, north glazing [inferred]


def facade(B, ring, storeys, rng):
    for wall in mk.walls(B, ring):
        kind = face_kind(wall)
        for i in storeys:
            tile, tint = tile_for(kind, i)
            k = rng.uniform(0.93, 1.0)
            wall.quad(0, None, Z[i], Z[i + 1], tile, tint=tuple(c * k for c in tint),
                      stack=tile == "metal_panel_h")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    fp = mk.ring(O["osm_footprint"])
    facade(B, W(L1), [0], rng)
    facade(B, W(L2), [1], rng)
    facade(B, fp, [2, 3], rng)
    # soffits: timber under the east/SE box, plain under the west F2 overhang
    B.poly(W(SOFFIT_E), Z[2], "neutral", up=False, tint=TIMBER)
    B.poly(W(SOFFIT_W), Z[1], "neutral", up=False, tint=TIMBER)
    # round white columns (as square posts) at the box edge
    for a in range(-30, 31, 9):
        B_post(B, a, 21.4, Z[2])
    for e in (11.5, 17.0):
        B_post(B, 31.6, e, Z[2])
    for a in range(-34, 27, 9):
        B_post(B, a, -24.1, Z[1])
    mk.parapet(B, fp, ROOF, h=PAR, t=0.3, outer="grey_dark", inner="grey_mid", cap="grey_dark",
               roof="roof_membrane")
    # atrium clerestory monitors along the roof centre (satellite, view-only)
    for k in range(5):
        a0 = -35.0 + k * 10.2
        mk.prism(B, W([(a0, -2.5), (a0 + 9.2, -2.5), (a0 + 9.2, 5.5), (a0, 5.5)]),
                 ROOF, ROOF + PAR + 1.4, "glass_pale", top="roof_membrane", tint=(0.85, 0.85, 0.85))
    return mk.finish(B, CODE)


def B_post(B, a, e, z1, r=0.3):
    ring = W([(a - r, e - r), (a + r, e - r), (a + r, e + r), (a - r, e + r)])
    for wall in mk.walls(B, ring):
        wall.quad(0, None, 0.0, z1, "white")


# View-only camera (DSAI SE dusk photo, refs/view_only/vo_se.jpg at 768 x 498). A point fit
# (9 points, rms ~25 px) needs the camera below ground because the photo uses a shift lens;
# this is that fit lifted to eye height and turned to show the east face. renders/ is gitignored.
CAMERAS["vo_se"] = (((83.5, -50.6, 1.6), (11.7, -10.6, 11.0), 30.0), (768, 498))


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes="No free photo exists; built from view-only architect photos, Esri satellite and OSM. Plans not placed in layout.json.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
