"""DC (Dining Centre, 1965) mobile exterior on the shared trim sheet. See refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/DC/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: DC.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
CAMERAS = {}  # filled after the BUILD constants (the fit needs them)


# -------------------------------------------------------------------- BUILD ----
# Roof edge: irregular octagon from the 8 straight edge lines of OSM way/25603078 (Esri
# satellite agrees; face apothems 29.6-34.5 m, so not regular). Listed from the E/NE corner,
# CCW, so index k matches drum corner k. The F01 plan sheet agrees within ~0.4 m; OSM is used.
EAVE_RING = [(35.18, -5.30), (17.98, 24.92), (-6.12, 31.39), (-27.36, 19.50),
             (-34.04, -4.75), (-17.44, -32.55), (3.09, -38.08), (30.30, -22.91)]
TH = math.radians(7.5)          # octagon orientation (corner k at 7.5 + 45k deg)
OVERHANG = 0.6                  # fascia overhang past the perimeter wall
# Central drum (holds the F02 mezzanine). Satellite: regular octagon, white parapet line.
DX, DY, RD = 0.0, 0.9, 12.7
WALL_TOP = 5.6                  # top of the perimeter glazing / underside of the fascia
EAVE = 6.4                      # fascia top = roof edge
DRUM_BASE = 8.3                 # lower roof meets the drum
DRUM_TOP = 11.35
PARAPET = 0.3
HEIGHT = DRUM_TOP + PARAPET     # 11.65 = City 3D rooftop 1118.85 m - datum ~1107.2 m (NW grade)
WING = [(27.9, -23.2), (41.7, -27.2), (44.0, -20.0), (31.1, -16.5)]   # OSM loading wing, W edge pushed 1 m in
WING_H = 4.5
# Small flat-roof annexes outside the octagon lines (OSM + City 3D outlines), inner edge pushed in.
ANNEXES = [[(34.2, -5.0), (36.5, -0.52), (35.38, 1.67), (29.6, 2.7)],      # E/NE corner
           [(-20.2, -26.2), (-22.52, -31.18), (-16.9, -32.6), (-16.5, -31.0)],  # SW/S corner
           [(2.0, 28.2), (5.8, 27.2), (7.6, 33.9), (3.8, 34.8)]]            # N vestibule (City 3D only)
ANNEX_H = 3.6
LINK = [(18.6, 24.6), (21.6, 23.9), (22.2, 26.9), (19.2, 27.6)]           # half of the N link stub


def _corner(cx, cy, r, k, z):
    return (cx + r * math.cos(TH + k * math.pi / 4), cy + r * math.sin(TH + k * math.pi / 4), z)


# ref1 (aerial, CC BY 2.5): eave corners k = 2..6 and drum corners k = 5..7 (top and base).
_W = [(*EAVE_RING[k], EAVE) for k in (2, 3, 4, 5, 6)] + \
     [_corner(DX, DY, RD, k, z) for z in (DRUM_TOP + PARAPET, DRUM_BASE) for k in (5, 6, 7)]
_PX = [(280, 78), (155, 107), (95, 190), (145, 285), (262, 296),
       (222, 216), (270, 227), (337, 212), (224, 225), (270, 239), (337, 222)]
_fit = mk.fit_camera(_W, _PX, (720, 480), ((0, -1200, 900), (0, 0, 0), 200.0))
# The fit lands ~3.5 km out (near-orthographic aerial); pull it in to 0.5x about the model
# centre and halve the lens so it stays inside mk.render's 3 km clip_end.
_fit["loc"] = tuple(0.5 * v for v in _fit["loc"])
_fit["lens"] *= 0.5
CAMERAS["ref1_aerial"] = (_fit, (720, 480))
# Straight down, 120 m wide: matches the Esri satellite crop (compared in renders/view_only/).
# NW entrance, hand-set to match the UCalgary hero photo (view-only, cmp in renders/view_only/).
CAMERAS["vo_hero"] = (((-19.9, 38.2, 1.6), (-16.15, 27.38, 2.4), 35.0), (768, 307))
CAMERAS["top"] = (((0, 0, 1500), (0, 0.01, 0), 450.0), (512, 512))


def octagon(cx, cy, r):
    return [(cx + r * math.cos(TH + k * math.pi / 4), cy + r * math.sin(TH + k * math.pi / 4)) for k in range(8)]


def slope_roof(B, outer, inner, z0, z1, tile="roof_membrane", tint=(1, 1, 1)):
    """Hipped ring roof: one planar trapezoid per edge from the eave ring up to the drum ring."""
    w = mk.TRIM["tiles"][tile]["width_m"]
    b, t = B.strip(tile)
    for i in range(len(outer)):
        j = (i + 1) % len(outer)
        a, c = outer[i], outer[j]
        L = math.dist(a, c)
        d = ((c[0] - a[0]) / L, (c[1] - a[1]) / L)
        u = lambda p: ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / w
        pts = [(*a, z0), (*c, z0), (*inner[j], z1), (*inner[i], z1)]
        uvs = [(u(a), b), (u(c), b), (u(inner[j]), t), (u(inner[i]), t)]
        B.face(pts, uvs, tint, facing=(0, 0, 1))
        # hip seam (dark line in the satellite view) from the eave corner to the drum corner
        h = 0.15 / math.dist(a, inner[i])
        n = ((inner[i][1] - a[1]) * h, (a[0] - inner[i][0]) * h)
        seam = [(a[0] - n[0], a[1] - n[1], z0 + 0.04), (a[0] + n[0], a[1] + n[1], z0 + 0.04),
                (inner[i][0] + n[0], inner[i][1] + n[1], z1 + 0.04), (inner[i][0] - n[0], inner[i][1] - n[1], z1 + 0.04)]
        B.face(seam, B.uv_flat("grey_mid", seam), facing=(0, 0, 1))


def folded_canopy(B, W, u0, u1, n, off, z_eave, z_ridge, t=0.25):
    """Folded-plate canopy (hero photo): n gables along the wall, ridges perpendicular to it."""
    g = (u1 - u0) / n
    for i in range(n):
        for ua, ub, za, zb in ((u0 + i * g, u0 + (i + 0.5) * g, z_eave, z_ridge),
                               (u0 + (i + 0.5) * g, u0 + (i + 1) * g, z_ridge, z_eave)):
            top = [W.p(ua, off, za), W.p(ub, off, zb), W.p(ub, 0, zb), W.p(ua, 0, za)]
            B.face(top, B.uv_flat("metal_light", top), facing=(0, 0, 1))
            bot = [W.p(ua, 0, za - t), W.p(ub, 0, zb - t), W.p(ub, off, zb - t), W.p(ua, off, za - t)]
            B.face(bot, B.uv_flat("white", bot), facing=(0, 0, -1))
            fas = [W.p(ua, off, za - t), W.p(ub, off, zb - t), W.p(ub, off, zb), W.p(ua, off, za)]
            B.face(fas, B.uv_flat("grey_dark", fas), facing=(W.n[0], W.n[1], 0))


def build():
    B = mk.Builder()
    rng = random.Random(1)
    eave = mk.ring(EAVE_RING)
    oc = mk.offset_ring(eave, -OVERHANG)                 # perimeter wall line
    drum = mk.ring(octagon(DX, DY, RD))

    # Perimeter: tall dark glazing between white precast piers (hero photo, view-only).
    for i, W in enumerate(mk.walls(B, oc)):
        W.quad(0, None, 0.0, WALL_TOP, "curtain_clear", tint=mk.jitter(rng, 0.5, 0.56))
        n = max(1, round(W.L / 3.35))
        for k in range(n + 1):
            u = W.L * k / n
            W.box(max(0.0, u - 0.3), min(W.L, u + 0.3), 0.0, WALL_TOP, 0.0, 0.35, "white")
    # Fascia band with soffit.
    for W in mk.walls(B, eave):
        W.quad(0, None, WALL_TOP, EAVE, "cream", tint=(0.97, 0.96, 0.93))
    B.ribbon(eave, oc, WALL_TOP, "white", up=False)
    slope_roof(B, eave, drum, EAVE, DRUM_BASE, tint=(0.7, 0.72, 0.74))   # satellite: mid-grey membrane

    # Drum: cream band (aerial), flat roof with low parapet, rooftop units (satellite positions).
    mk.extrude(B, drum, [(DRUM_BASE, DRUM_TOP, "cream_precast", (0.95, 0.94, 0.9))], roof=None)
    mk.parapet(B, drum, DRUM_TOP, h=PARAPET, t=0.25, outer="cream_precast", inner="cream_precast",
               cap="metal_light", roof="roof_membrane")
    for cx, cy, w, d in ((2.9, 7.0, 3.0, 2.0), (-8.8, 2.2, 1.6, 1.2), (-4.6, -3.3, 1.2, 3.0), (8.4, -3.7, 1.4, 1.2)):
        mk.prism(B, mk.rect(cx, cy, w, d, 7.5), DRUM_TOP, DRUM_TOP + 1.0, "louvre_mech", top="grey_mid")

    # NW entrance (hero photo): glazed vestibule under a 3-gable folded-plate canopy on black
    # posts; the canopy is the OSM bump (11 m wide, 3.7 m past the eave line).
    W = mk.walls(B, oc)[2]
    mk.prism(B, mk.ring([W.p(7.2, 0, 0)[:2], W.p(15.4, 0, 0)[:2], W.p(15.4, 3.6, 0)[:2], W.p(7.2, 3.6, 0)[:2]]),
             0.0, 2.7, "glass_pale", top="grey_mid")
    folded_canopy(B, W, 5.8, 16.8, 3, 4.3, 3.0, 3.6)
    for u in (6.0, 9.47, 13.13, 16.6):
        W.box(u - 0.1, u + 0.1, 0.0, 2.75, 3.85, 4.05, "grey_dark")

    # Loading wing on the SE (OSM; walls and doors inferred).
    wing = mk.ring(WING)
    mk.extrude(B, wing, [(0.0, WING_H, "concrete_board", (0.9, 0.88, 0.85))], roof=None)
    mk.parapet(B, wing, WING_H, h=0.4, t=0.2, outer="cream", inner="cream", cap="grey_mid", roof="roof_gravel")
    for W in mk.walls(B, wing):
        if abs(W.n[0]) > 0.9:                             # east face: dock doors
            W.quad(1.5, 5.0, 0.0, 3.6, "garage_door", off=0.02, fit=True)
    # Corner annexes and the N vestibule (OSM / City 3D outlines; walls inferred).
    for i, a in enumerate(ANNEXES):
        tile = "storefront" if i == 2 else "cream_precast"
        mk.prism(B, mk.ring(a), 0.0, 3.0 if i == 2 else ANNEX_H, tile, top="grey_mid")
    mk.prism(B, mk.ring(LINK), 0.0, 3.0, "curtain_grey", top="grey_mid")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         notes="Irregular octagon from the OSM way edge lines plus wing and annexes (IoU 0.987 "
                               "vs OSM); drum from Esri satellite; height from City of Calgary 3D "
                               "Buildings struct 1383020; F01 plan sheet within ~0.4 m of OSM, unused.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
