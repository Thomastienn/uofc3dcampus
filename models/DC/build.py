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
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
CAMERAS = {}  # filled after the BUILD constants (the fit needs them)


# -------------------------------------------------------------------- BUILD ----
# Regular octagon fitted to OSM way/25603078 without the loading wing (IoU 0.925; satellite
# confirms a regular octagon). The F01 plan sheet sits ~3.3 m south of OSM: OSM is trusted.
CX, CY, R, TH = -0.5, -3.5, 35.0, math.radians(7.5)
# Central drum (holds the F02 mezzanine). Satellite: ~30 m across, offset NE of the centre.
DX, DY, RD = 1.7, -1.0, 15.2
WALL_TOP = 5.6                  # top of the perimeter glazing / underside of the fascia
EAVE = 6.4                      # fascia top = roof edge
DRUM_BASE = 8.0                 # lower roof meets the drum
DRUM_TOP = 10.0
PARAPET = 0.3
HEIGHT = DRUM_TOP + PARAPET
WING = [(28.8, -23.7), (41.7, -27.2), (44.0, -20.0), (32.0, -16.7)]   # OSM loading wing
WING_H = 4.5


def _corner(cx, cy, r, k, z):
    return (cx + r * math.cos(TH + k * math.pi / 4), cy + r * math.sin(TH + k * math.pi / 4), z)


# ref1 (aerial, CC BY 2.5): octagon corners k (0 = E, CCW every 45 deg), eave and drum.
RE = R + 0.6 / math.cos(math.pi / 8)
_W = [_corner(CX, CY, RE, k, EAVE) for k in (2, 3, 4, 5, 6)] + \
     [_corner(DX, DY, RD, k, z) for z in (DRUM_TOP + PARAPET, DRUM_BASE) for k in (5, 6, 7)]
_PX = [(280, 78), (155, 107), (95, 190), (145, 285), (262, 296),
       (222, 216), (270, 227), (337, 212), (224, 225), (270, 239), (337, 222)]
_fit = mk.fit_camera(_W, _PX, (720, 480), ((0, -1200, 900), (0, 0, 0), 200.0))
# The fit lands ~3.5 km out (near-orthographic aerial); pull it in to 0.5x about the model
# centre and halve the lens so it stays inside mk.render's 3 km clip_end.
_fit["loc"] = tuple(0.5 * v for v in _fit["loc"])
_fit["lens"] *= 0.5
CAMERAS["ref1_aerial"] = (_fit, (720, 480))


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


def build():
    B = mk.Builder()
    rng = random.Random(1)
    oc = mk.ring(octagon(CX, CY, R))
    eave = mk.offset_ring(oc, 0.6)                       # fascia overhang
    drum = mk.ring(octagon(DX, DY, RD))

    # Perimeter: tall dark glazing between white precast piers (hero photo, view-only).
    for i, W in enumerate(mk.walls(B, oc)):
        W.quad(0, None, 0.0, WALL_TOP, "curtain_clear", tint=mk.jitter(rng, 0.5, 0.56))
        n = round(W.L / 3.35)
        for k in range(n + 1):
            u = W.L * k / n
            W.box(max(0.0, u - 0.3), min(W.L, u + 0.3), 0.0, WALL_TOP, 0.0, 0.35, "white")
    # Fascia band with soffit.
    for W in mk.walls(B, eave):
        W.quad(0, None, WALL_TOP, EAVE, "cream", tint=(0.97, 0.96, 0.93))
    B.ribbon(eave, oc, WALL_TOP, "white", up=False)
    slope_roof(B, eave, drum, EAVE, DRUM_BASE, tint=(0.8, 0.81, 0.82))

    # Drum: cream band (aerial), flat roof with low parapet, a few rooftop units (satellite).
    mk.extrude(B, drum, [(DRUM_BASE, DRUM_TOP, "cream_precast", (0.95, 0.94, 0.9))], roof=None)
    mk.parapet(B, drum, DRUM_TOP, h=PARAPET, t=0.25, outer="cream_precast", inner="cream_precast",
               cap="metal_light", roof="roof_membrane")
    for cx, cy, w, d in ((DX + 2.5, DY + 6.0, 3.0, 1.6), (DX - 5.0, DY + 1.0, 1.6, 1.6), (DX + 4.0, DY - 4.0, 1.6, 1.6)):
        mk.prism(B, mk.rect(cx, cy, w, d, 7.5), DRUM_TOP, DRUM_TOP + 1.0, "louvre_mech", top="grey_mid")

    # NW entrance canopy (folded-plate canopy in the hero photo; OSM bump on the NW face).
    W = mk.walls(B, oc)[2]
    W.quad(6.5, 18.0, 0.0, 3.6, "storefront", off=0.37)
    W.box(6.5, 18.0, 3.0, 3.5, 0.35, 3.3, "white")
    for u in (6.8, 12.25, 17.7):
        W.box(u - 0.12, u + 0.12, 0.0, 3.0, 3.0, 3.24, "grey_dark")

    # Loading wing on the SE (OSM; walls and doors inferred).
    wing = mk.ring(WING)
    mk.extrude(B, wing, [(0.0, WING_H, "concrete_board", (0.9, 0.88, 0.85))], roof=None)
    mk.parapet(B, wing, WING_H, h=0.4, t=0.2, outer="cream", inner="cream", cap="grey_mid", roof="roof_gravel")
    for W in mk.walls(B, wing):
        if abs(W.n[0]) > 0.9:                             # east face: dock doors
            W.quad(1.5, 5.0, 0.0, 3.6, "garage_door", off=0.02, fit=True)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes="Regular octagon fitted to OSM (IoU 0.925 vs OSM main ring); "
                               "F01 plan sheet ~3.3 m south of OSM, not used for placement.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
