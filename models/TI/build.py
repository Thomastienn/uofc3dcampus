"""TI mobile exterior on the shared trim sheet: Taylor Institute for Teaching and Learning
(Diamond Schmitt / Gibbs Gage, 2016). Spec: refpack/REFS.md. Pipeline: models/_tools/TEMPLATE.md.

Massing: a glazed spine (ground entrances at both ends, a glass box on top that cantilevers
past both blocks) between a NW and a SE block clad in grey vertical metal panels. The spine
axis runs at ~31 deg north of east; (u, n) below are metres along / across it.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/TI/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: TI.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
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

# -------------------------------------------------------------------- BUILD ----
H = 10.0                        # block parapet top; ref1 ratios zb/H 0.5, zt/H 1.29
ZB, ZT = 5.0, 12.9              # glass box soffit / top
UP = (H - 0.7, H + 1.6)         # raised SE roof (studio), seen in vo_cana, position from satellite
N0, N1 = 7.6, 17.6              # spine strip across the axis [plan F02 cantilevers]
U0, U1 = -27.8, 40.7            # glass box ends [plan F02]
A = math.radians(31.0)
AU, AN = (math.cos(A), math.sin(A)), (-math.sin(A), math.cos(A))

CLAD = (0.62, 0.63, 0.64)       # grey metal panels
WOOD = (0.72, 0.50, 0.32)       # soffit under the cantilevers, on `neutral`


def xy(u, n):
    return (u * AU[0] + n * AN[0], u * AU[1] + n * AN[1])


def un(p):
    return (p[0] * AU[0] + p[1] * AU[1], p[0] * AN[0] + p[1] * AN[1])


def clip(ring, lo, hi):
    """Sutherland-Hodgman clip of an xy ring to lo <= n <= hi; returns a CCW xy ring."""
    pts = [un(p) for p in ring]
    for lim, keep in ((lo, lambda q: q[1] >= lo), (hi, lambda q: q[1] <= hi)):
        out = []
        for i, b in enumerate(pts):
            a = pts[i - 1]
            if keep(b) != keep(a):
                t = (lim - a[1]) / (b[1] - a[1])
                out.append((a[0] + (b[0] - a[0]) * t, lim))
            if keep(b):
                out.append(b)
        pts = out
    pts = [q for i, q in enumerate(pts) if math.dist(q, pts[i - 1]) > 0.05]
    return mk.ring([xy(*q) for q in pts])


def rect_un(u0, u1, n0, n1):
    return mk.ring([xy(u0, n0), xy(u1, n0), xy(u1, n1), xy(u0, n1)])


def clad_block(B, ring, rng):
    """Grey panel walls to the parapet top, tall punched windows, parapet + roof."""
    for W in mk.walls(B, ring):
        k = rng.uniform(0.9, 1.0)
        W.quad(0, W.L, 0, H, "metal_seam", tint=tuple(c * k for c in CLAD))
        if W.L < 4:
            continue
        for z0, z1 in ((0.4, 4.4), (5.4, 9.2)):
            u = rng.uniform(0.5, 2.5)
            while u < W.L - 2.0:
                w = rng.choice((1.2, 1.8, 2.4))
                if rng.random() < 0.75 and u + w < W.L - 0.5:
                    W.quad(u, u + w, z0, z1, "curtain_grey", off=0.03, tint=mk.jitter(rng, 0.85, 1.0))
                u += w + rng.uniform(0.6, 2.4)
    mk.parapet(B, ring, H - 0.6, h=0.6, outer=None, inner="grey_mid", cap="metal_light", roof="roof_membrane")


def build():
    f01 = O["floors"]["01"]["polygons"][0]["exterior"]
    f02 = O["floors"]["02"]["polygons"][0]["exterior"]
    B = mk.Builder()
    rng = random.Random(1)
    # NW and SE blocks: F02 outline either side of the spine
    clad_block(B, clip(f02, N1, 99), rng)
    clad_block(B, clip(f02, -99, N0), rng)
    up = rect_un(-6.0, 24.0, -16.0, 3.0)                   # [inferred] extent
    mk.extrude(B, up, [(UP[0], UP[1], "metal_seam", tuple(c * 0.9 for c in CLAD))], roof="roof_membrane")
    # spine ground storey: F01 inside the strip, glazed entrances at both ends
    mk.extrude(B, clip(f01, N0, N1), [(0, ZB, "storefront")], roof=None)
    # glass box over the whole spine, cantilevered at both ends
    box = rect_un(U0, U1, N0, N1)
    mk.extrude(B, box, mk.storeys(ZB, ZT, 2, "glass_blue"), roof=None)
    mk.parapet(B, box, ZT, h=0.3, outer="metal_light", inner="metal_light", cap="metal_light", roof="roof_membrane")
    B.poly(box, ZB, "neutral", up=False, tint=WOOD)
    return mk.finish(B, CODE)


# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1 correspondences: (u, n, z) -> photo px at 768 x 469
REF1 = [((U1, N0, ZT), (435, 149)), ((U1, N0, ZB), (435, 292.5)),
        ((U1, N1, ZT), (495, 187.5)), ((U1, N1, ZB), (495, 297.5)),
        ((30.3, N0, H), (317.5, 222.5)), ((30.3, N0, 0), (320, 367.5)),
        ((30.3, N0, ZT), (320, 180))]
CAMERAS = {
    # free-lens fit on REF1 collapses to 14 mm at 8 m; LM fit of loc/target with lens fixed at 24 mm, rms 8.4 px
    "ref1_east": (((58.3, 12.0, 3.3), (26.2, 25.9, 8.7), 24.0), (768, 469)),
}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, ZT + 0.3, mk.budget(path, max_tris, max_bytes), REFS,
                         osm=O["osm"]["id"], name="Taylor Institute for Teaching and Learning")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, ZT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
