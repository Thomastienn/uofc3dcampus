"""CHF (Craigie Hall Block F) mobile exterior on the shared trim sheet, from models/_tools/build_template.py:
BUILD section is CHF-specific; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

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
REFS = 2                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
import math  # noqa: E402


def _kv(x, y, heading, pitch, lens, h=1.5):
    """Camera from a KartaView GPS position and heading (model frame), pitched up."""
    hd, pt = math.radians(heading), math.radians(pitch)
    tgt = (x + 30 * math.sin(hd) * math.cos(pt), y + 30 * math.cos(hd) * math.cos(pt), h + 30 * math.sin(pt))
    return ((x, y, h), tgt, lens)


CAMERAS = {
    "ref1_kv_131271777": (_kv(-25.0, -25.8, 84.0, 7.0, 30.0), (768, 576)),
    "ref2_kv_225111615": (_kv(-13.5, -6.0, 322.0, 8.0, 26.0), (768, 432)),
}
# View-only top-down cmp against Esri World Imagery (refs/view_only/vo_esri.jpg, 77 x 90 m).
VIEW_ONLY = {"vo_esri": (((-1.5, 0.0, 400.0), (-1.5, 0.001, 0.0), 163.0), (616, 720))}


# -------------------------------------------------------------------- BUILD ----
# Craigie Hall Block F (1966): two storeys over a basement, exposed-aggregate beige precast
# between light pilasters. NW part: office wing, windows on floor 02 (west face [seen]).
# SE part: room 101 under the raked hall 202, blank ribbed walls [seen KartaView 131271777].
# Footprint: plan floor 01 outline (data/layout.json placement; 96.7 % inside OSM
# way/4973053 "Craigie Hall"), simplified 0.3 m, cut 5 cm short of the CHE and CHG plan
# outlines (floors 01/02). Split NW/SE at the wall line of room 101 (through (-6.41, -7.74)).
FP = [
    (7.5, -31.53), (-6.41, -7.74), (-6.98, -6.24), (-6.35, -5.88), (-8.45, -2.2), (-8.71, -1.76),
    (-9.33, -2.12), (-10.35, -0.86), (-23.78, 23.08), (-10.35, 30.66), (0.43, 12.35), (1.95, 9.57),
    (1.8, 9.48), (6.39, 1.46), (9.48, -4.18), (9.86, -4.11), (14.02, -12.06), (15.13, -13.33),
    (15.52, -14.69), (15.88, -14.63), (16.68, -16.03), (17.04, -17.32), (17.39, -17.26), (18.54, -19.95),
    (18.89, -19.89), (19.7, -21.29), (19.46, -21.57), (20.44, -22.62), (20.56, -23.31), (18.09, -24.69),
    (18.22, -24.92), (17.97, -25.06), (18.26, -25.57),
]
AX, NRM, P0 = (0.4887, -0.8724), (0.8724, 0.4887), (-6.41, -7.74)   # NW->SE axis, ENE normal
# Party walls (5 cm from CHG link / CHE): no facade dressing there.
PARTY = {(1.95, 9.57), (1.8, 9.48), (6.39, 1.46), (18.09, -24.69), (18.22, -24.92), (17.97, -25.06)}

Z_GRADE = -0.3      # small plinth; west ground flat along the walk [seen]
Z_F2 = 4.2          # floor 02 [inferred: 2 storeys in the wall height]
Z_ROOF = 8.4        # roof deck
Z_TOP = 9.0         # parapet top, ~9 m above the walk (KartaView camera check)
HEIGHT = Z_TOP
BEIGE = (0.86, 0.82, 0.74)      # exposed-aggregate precast
PIL = (0.97, 0.96, 0.93)        # pilasters, lighter


def build():
    fp = mk.ring(FP)
    B = mk.Builder()
    rng = random.Random(6)
    for W in mk.walls(B, fp):
        a = tuple(round(v, 2) for v in W.a)
        mx, my = W.a[0] + W.d[0] * W.L / 2, W.a[1] + W.d[1] * W.L / 2
        hall = (mx - P0[0]) * AX[0] + (my - P0[1]) * AX[1] > 0
        west = W.n[0] * NRM[0] + W.n[1] * NRM[1] < -0.7
        k = rng.uniform(0.94, 1.0)
        tint = tuple(c * k for c in BEIGE)
        W.quad(0, None, Z_GRADE, 0.0, "cream_precast", tint=tuple(c * 0.85 for c in tint))
        if hall or a in PARTY or W.L < 3.0 or west:
            W.quad(0, None, 0.0, Z_F2, "cream_precast", tint=tint, stack=True)
        else:
            W.quad(0, None, 0.0, Z_F2, "precast_punched_25", tint=tint)       # [inferred]
        if hall or a in PARTY or W.L < 3.0:
            W.quad(0, None, Z_F2, Z_TOP, "cream_precast", tint=tint, stack=True)
        else:
            W.quad(0, None, Z_F2, Z_F2 + 3.8, "precast_punched_25", tint=tint)  # [seen] west
            W.quad(0, None, Z_F2 + 3.8, Z_TOP, "cream_precast", tint=tint)
        if a in PARTY or W.L < 6.0:
            continue
        # pilasters: 2.4 m rhythm on the blank hall walls [seen], 3 m bays on the wing [seen]
        step = 2.4 if hall else 3.0
        n = int(W.L // step)
        u0 = (W.L - n * step) / 2
        for i in range(n + 1):
            u = u0 + i * step
            hw = 0.25 if hall else 0.15
            W.box(max(0.0, u - hw), min(W.L, u + hw), Z_GRADE, Z_TOP, 0.0, 0.3, "white")
    mk.parapet(B, fp, Z_ROOF, h=Z_TOP - Z_ROOF, t=0.3, outer=None, inner="concrete",
               cap="cream", roof="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         name="Craigie Hall Block F", osm_context="way/4973053 (Craigie Hall, all blocks; cross-check)",
                         footprint="plan floor 01 outline (layout.json), cut 5 cm short of CHE and CHG",
                         notes="West face from KartaView photos; NW end and E face inferred; height ~9 m from a camera check")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VIEW_ONLY.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
