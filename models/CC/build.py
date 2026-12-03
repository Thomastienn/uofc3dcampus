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
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    "vo_top": (((0.0, 0.0, 400.0), (0.0, 0.001, 0.0), 205.7), (640, 640)),       # vs Esri, 70 m square
    "vo_entry": (((-26.2, 67.2, 1.7), (-7.25, 26.05, 3.0), 42.0), (900, 360)),     # vs facilities page photo
}


# -------------------------------------------------------------------- BUILD ----
# CC, University Child Care Centre (1993, Goodfellow Savill Goss): one storey, beige EIFS with
# teal trim, hipped metal roof over the central playroom, arched entry gable at the NNW end,
# two barrel-vault skylights on the flat roofs. Footprint: OSM way/4976775 (plan IoU 0.93).
# Building grid axis A points SSE (bearing ~150 deg), BV points ENE. refpack/REFS.md has sources.
import math  # noqa: E402

A = (0.497, -0.868)
BV = (0.868, 0.497)
ROOF_Z = 3.8                    # flat roof surface
PAR_Z = 4.1                     # top of teal parapet band
HIP_C, HIP_HA, HIP_HB = (-4.88, 1.96), 8.2, 5.45   # hip roof eave rectangle (Esri roof)
HIP_EAVE, HIP_RIDGE = 5.0, 9.3  # ridge = City 3D Buildings rooftop - ground (1115.79 - 1106.5)
GABLE_APEX = 8.0                # entry gable apex (photo proportions vs 6.2 m porch width)
HEIGHT = HIP_RIDGE

BEIGE = (0.96, 0.87, 0.72)
TEAL = (0.30, 0.58, 0.55)
ROOF_GREY = (0.62, 0.64, 0.66)
SKY = (0.72, 0.86, 0.82)

F1, F2 = (-11.47, 23.59), (-16.92, 20.56)   # OSM entry-porch front wall (faces NNW)
PORCH_D = 4.6                                 # gable depth along A
VAULTS = [((-9.77, 14.35), 4.2, 8.4), ((5.3, -9.85), 4.8, 9.0)]   # centre, width, length along A


def P(c, a, b, z=None):
    x, y = c[0] + A[0] * a + BV[0] * b, c[1] + A[1] * a + BV[1] * b
    return (x, y) if z is None else (x, y, z)


def slope(B, pts, tile, tint, eave_dir):
    """Sloped roof face; U runs along eave_dir in metres, V spans the strip (stretch tiles only)."""
    w = mk.TRIM["tiles"][tile]["width_m"]
    b, t = B.strip(tile)
    us = [(p[0] * eave_dir[0] + p[1] * eave_dir[1]) / w for p in pts]
    zs = [p[2] for p in pts]
    z0, z1 = min(zs), max(zs)
    k = math.floor(min(us))
    uvs = [(u - k, b + (z - z0) / (z1 - z0 or 1) * (t - b)) for u, z in zip(us, zs)]
    B.face(pts, uvs, tint, facing=(0, 0, 1))


def tri_wall(B, a, b, z0, apex, tint):
    """Vertical gable triangle a->b (outward normal on the right)."""
    W = mk.Wall(B, a, b)
    pts = [W.p(0, 0, z0), W.p(W.L, 0, z0), W.p(W.L / 2, 0, apex)]
    w = mk.TRIM["tiles"]["stucco"]["width_m"]
    bb, t = B.strip("stucco")
    B.face(pts, [(0, bb), (W.L / w, bb), (W.L / 2 / w, t)], tint, facing=(W.n[0], W.n[1], 0))


def hip_roof(B):
    c = HIP_C
    blk = [P(c, s * (HIP_HA - 0.5), t * (HIP_HB - 0.5)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    blk = mk.ring(blk)
    mk.extrude(B, blk, [(ROOF_Z, HIP_EAVE, "stucco", BEIGE)], roof=None)      # clerestory drum [inferred]
    e = {k: P(c, s * HIP_HA, t * HIP_HB, HIP_EAVE) for k, s, t in
         (("nw", -1, -1), ("ne", -1, 1), ("se", 1, 1), ("sw", 1, -1))}
    r0, r1 = P(c, -(HIP_HA - HIP_HB), 0, HIP_RIDGE), P(c, HIP_HA - HIP_HB, 0, HIP_RIDGE)
    slope(B, [e["ne"], e["se"], r1, r0], "metal_seam", ROOF_GREY, A)              # ENE slope
    slope(B, [e["sw"], e["nw"], r0, r1], "metal_seam", ROOF_GREY, A)              # WSW slope
    slope(B, [e["nw"], e["ne"], r0], "metal_seam", ROOF_GREY, BV)                 # NNW hip
    slope(B, [e["se"], e["sw"], r1], "metal_seam", ROOF_GREY, BV)                 # SSE hip
    B.poly([e["nw"][:2], e["sw"][:2], e["se"][:2], e["ne"][:2]], HIP_EAVE, "grey_mid", up=False)


def entry_gable(B, front):
    """Arched entry pavilion: gable roof, gable ends, arched portal on the NNW face."""
    m = ((F1[0] + F2[0]) / 2, (F1[1] + F2[1]) / 2)
    hw, ov = math.dist(F1, F2) / 2, 0.3
    rise = GABLE_APEX - PAR_Z
    z_ov = PAR_Z - rise / hw * ov
    fr, bk = -ov, PORCH_D                       # along A from the front wall
    L = [P(m, fr, -hw - ov, z_ov), P(m, bk, -hw - ov, z_ov)]
    R = [P(m, fr, hw + ov, z_ov), P(m, bk, hw + ov, z_ov)]
    rg = [P(m, fr, 0, GABLE_APEX), P(m, bk, 0, GABLE_APEX)]
    slope(B, [L[0], L[1], rg[1], rg[0]], "metal_seam", ROOF_GREY, A)
    slope(B, [R[1], R[0], rg[0], rg[1]], "metal_seam", ROOF_GREY, A)
    tri_wall(B, F1, F2, PAR_Z, GABLE_APEX, BEIGE)                                  # front gable [seen]
    tri_wall(B, P(m, bk, -hw), P(m, bk, hw), PAR_Z, GABLE_APEX, BEIGE)             # back gable [inferred]
    # arched portal: red-brown brick surround, dark recess, door [seen]
    u0 = front.u_of(m)
    for half, top, off, sw in ((1.75, 5.6, 0.03, "brick"), (1.45, 5.3, 0.06, "grey_dark")):
        spring = top - half
        pts = [front.p(u0 - half, off, 0.0), front.p(u0 + half, off, 0.0)] + \
              [front.p(u0 + half * math.cos(math.pi * i / 8), off, spring + half * math.sin(math.pi * i / 8))
               for i in range(9)]
        B.face(pts, B.uv_flat(sw, pts), facing=(front.n[0], front.n[1], 0))
    front.quad(u0 - 0.9, u0 + 0.9, 0.0, 2.6, "storefront", off=0.09, fit=True)


def vault(B, c, w, length, base=ROOF_Z, curb=0.3, n=6):
    """Barrel-vault skylight on a low curb, axis along A [seen from above]."""
    r = w / 2
    ring = mk.ring([P(c, s * length / 2, t * r) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    mk.extrude(B, ring, [(base, base + curb, "neutral", (0.55, 0.56, 0.57))], roof=None)
    z0 = base + curb
    arc = [(-r * math.cos(math.pi * i / n), z0 + r * 0.75 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for (b0, za), (b1, zb) in zip(arc, arc[1:]):
        pts = [P(c, length / 2, b0, za), P(c, length / 2, b1, zb), P(c, -length / 2, b1, zb), P(c, -length / 2, b0, za)]
        slope(B, pts, "metal_seam", SKY, A)
    for s in (-1, 1):   # end walls
        pts = [P(c, s * length / 2, b, z) for b, z in arc]
        B.face(pts, B.uv_flat("white", pts), SKY, facing=(A[0] * s, A[1] * s, 0))


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    W = mk.walls(B, fp)
    front = next(w for w in W if math.dist(w.a, F1) < 0.05)
    porch = {id(front)} | {id(w) for w in W if math.dist(w.a, F2) < 0.05 or math.dist(w.p(w.L, 0, 0)[:2], F1) < 0.05}
    for w in W:
        k = rng.uniform(0.95, 1.0)
        tint = tuple(c * k for c in BEIGE)
        if w.L >= 5.0 and id(w) not in porch:
            w.quad(0, None, 0.0, ROOF_Z, "ribbon_window", tint=tint)                 # strip windows [inferred]
        else:
            w.quad(0, None, 0.0, ROOF_Z, "stucco", tint=tint)
        w.quad(0, None, ROOF_Z, PAR_Z, "neutral", tint=TEAL)                         # teal coping band [seen]
    mk.parapet(B, fp, ROOF_Z, h=PAR_Z - ROOF_Z, t=0.25, outer=None, inner="stucco",
               cap="concrete", roof="roof_membrane")
    hip_roof(B)
    entry_gable(B, front)
    for c, w, L in VAULTS:
        vault(B, c, w, L)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         notes="OSM way/4976775 (unnamed; matched by address/footprint, confirmed with Esri roof and "
                               "UCalgary photos). Ridge 9.3 m from City of Calgary 3D Buildings struct 1382987. "
                               "No committable photos; faces other than the NNW entry are inferred.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
