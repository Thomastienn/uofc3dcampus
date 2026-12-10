"""RAOIC (Rothney Astrophysical Observatory Interpretive Centre), Priddis: wedge-shaped centre with a
single-slope roof, plus the telescope dome, its two sheds and the roll-off roof shed beside it.
Sources and marks: refpack/REFS.md. Footprint OSM way/171846800 (ODbL). No OSM entrance nodes exist
(osm_doors.py lists none), so both doors are placed from photos [seen] or [inferred].

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/RAOIC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: RAOIC.blend, RAOIC.glb (hi), RAOIC_md.glb, RAOIC_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # refs/ref1_rao_w.jpg
VIEWS = {}
LO_MERGE = {"cf_metal_white": "cf_ribbed_silver", "cf_metal_silver": "cf_ribbed_silver", "cf_trim_white": "cf_ribbed_silver",
            "cf_mullion_black": "cf_roof_grey", "cf_glass_dark": "cf_roof_grey"}

# -------------------------------------------------------------------- BUILD ----
STEEL, WHITE, CEDAR, ROOF, GLASS, MUL, SILVER, TRIM = ("cf_ribbed_silver", "cf_metal_white", "cf_cedar", "cf_roof_grey",
                                                        "cf_glass_dark", "cf_mullion_black", "cf_metal_silver", "cf_trim_white")
WOOD = (0.62, 0.36, 0.25)       # red-brown wood cladding [seen S, E inferred]
# Single-slope roof, high at the north end. Old photo fit (ref1) gave 6.8 / 4.4 m; LiDAR (datum 1274.55 m,
# ground +0.9..+1.1 around the walls, z = 0 at datum + 1.0): DSM 6.8 at y=10 falling to 5.0 at y=-14 [lidar].
H_N, H_S = 6.0, 4.0
DOME = (21.1, -14.2)            # telescope dome east of the centre [seen aerial, Esri]
SHEDS = ((16.9, 20.8, -12.4, -6.2, 2.8), (20.6, 23.4, -10.9, -7.5, 2.6))   # x0, x1, y0, y1, h [seen aerial]
ROLLOFF = (-1.4, -23.7, 4.0, 3.2)                                            # centre, size [seen aerial]
YS = [p[1] for p in O["osm_footprint"]]
# ref1 camera points (world x, y, z -> photo px at 768x572), fitted rms < 5 px; z in the old 6.8 / 4.4 m heights
REF1 = [((-1.27, 12.42, 6.8), (55, 271.5)), ((-9.1, 12.45, 6.8), (102.5, 264)), ((-9.02, -14.81, 4.4), (465, 305)),
        ((33.93, -39.43, 11.5), (567.5, 232.5)), ((35.99, -34.33, 6.6), (492.5, 297.5)),
        ((31.87, -44.53, 6.6), (643.5, 297.5)), ((17.13, -43.33, 8.6), (704, 266)),
        ((17.86, -41.52, 6.8), (678, 287.5)), ((16.4, -45.14, 6.8), (729, 287.5))]
CAMERAS = {
    "overview": (((-48.0, -52.0, 34.0), (6.0, -9.0, 1.0), 35.0), (640, 480)),
    "ref1_rao_w": (mk.fit_camera([p for p, _ in REF1], [q for _, q in REF1], (768, 572),
                                 guess=((-826, 300, -11), (10, -20, 3), 589.0), iters=200), (768, 572)),
}


def roof_z(y):
    return H_S + (H_N - H_S) * (y - min(YS)) / (max(YS) - min(YS))


def sloped(K, w, mat, tint=None):
    """Wall face from the ground up to the sloped roof line (flat polygon in the wall plane)."""
    za, zb = roof_z(w.p(0, 0, 0)[1]), roof_z(w.p(w.L, 0, 0)[1])
    with K.tinted(tint or (1, 1, 1)):
        K.face("lo", mat, [w.p(0, 0, 0), w.p(w.L, 0, 0), w.p(w.L, 0, zb), w.p(0, 0, za)], (*w.n, 0))


def bands(K, w):
    """Pale horizontal bands every 0.9 m on the grey steel [seen ref1]; only where the wall is tall enough."""
    za, zb = roof_z(w.p(0, 0, 0)[1]), roof_z(w.p(w.L, 0, 0)[1])
    for k in range(7):
        z = 0.7 + 0.9 * k
        lo, hi = 0.0, w.L
        if abs(zb - za) > 1e-3:
            cut = min(max((z + 0.65 - za) / (zb - za), 0.0), 1.0) * w.L
            lo, hi = (cut, w.L) if zb > za else (0.0, cut)
        elif za < z + 0.65:
            continue
        if hi - lo > 0.2:
            w.box(K, "md", WHITE, lo, hi, z, z + 0.32, 0, 0.04)


def cap(K, w, mat, zmin, u0, u1, tint=None):
    """Sliver between a flat-topped punched wall (to zmin) and the sloped roof line."""
    zl, zr = (roof_z(w.p(u, 0, 0)[1]) for u in (u0, u1))
    with K.tinted(tint or (1, 1, 1)):
        K.face("lo", mat, [w.p(u0, 0, zmin), w.p(u1, 0, zmin), w.p(u1, 0, zr), w.p(u0, 0, zl)], (*w.n, 0))


def build():
    K = ak.Kit()
    K.tint[CEDAR] = WOOD                                           # white library cedar -> red-brown
    ring = mk.ring(O["osm_footprint"])
    for w in ak.walls(ring):
        nx, ny = w.n
        if ny < -0.7:
            south(K, w)
        elif nx > 0.7 and 8 < w.L < 12:
            east(K, w)
        elif nx > 0.7 and w.L > 1.5:                                  # other east faces: wood, blank [inferred]
            sloped(K, w, CEDAR)
        else:
            sloped(K, w, STEEL)
            if nx < -0.7:
                bands(K, w)                                           # west face [seen ref1]
        za, zb = roof_z(w.p(0, 0, 0)[1]), roof_z(w.p(w.L, 0, 0)[1])   # metal eave fascia around the roof [seen]
        with K.tinted((0.62, 0.64, 0.66)):
            K.face("md", TRIM, [w.p(0, 0.08, za - 0.28), w.p(w.L, 0.08, zb - 0.28), w.p(w.L, 0.08, zb + 0.04),
                                w.p(0, 0.08, za + 0.04)], (*w.n, 0))
            K.face("md", TRIM, [w.p(0, 0.08, za + 0.04), w.p(w.L, 0.08, zb + 0.04), w.p(w.L, 0, zb + 0.04),
                                w.p(0, 0, za + 0.04)], (0, 0, 1))
    K.face("lo", ROOF, [(x, y, roof_z(y) + 0.02) for x, y in ring], (0, 0, 1))   # standing-seam grey [seen]
    beside(K)
    return K


def south(K, w):
    """South end [seen view-only]: red-brown wood, white service door and a window; sizes approximate."""
    zt = min(roof_z(w.p(0, 0, 0)[1]), roof_z(w.p(w.L, 0, 0)[1]))
    d0, d1 = 1.95, 3.15
    for u0, u1, ops in ((0, d0, []), (d1, w.L, [(7.0, 8.6, 1.1, 2.3)])):
        ak.punched(K, w, 0, zt, CEDAR, ops, GLASS, depth=0.12, mullion=0, frame=MUL, u0=u0, u1=u1)
        cap(K, w, CEDAR, zt, u0, u1)
    ak.entrance(K, w, d0, d1, z=0.0, doors=1, leaf=0.95, head=2.35, top=2.35, recess=0.12, glass=TRIM, frame=MUL, wall=CEDAR)
    w.quad(K, "lo", CEDAR, d0, d1, 2.35, zt)
    cap(K, w, CEDAR, zt, d0, d1)
    CAMERAS["ent_S"] = ((w.p((d0 + d1) / 2 + 1.5, 9.0, 1.7), w.p((d0 + d1) / 2, 0, 1.5), 24.0), (1024, 640))


def east(K, w):
    """East face south part [inferred]: wood cladding, two windows, glazed double door under a small canopy."""
    zt = min(roof_z(w.p(0, 0, 0)[1]), roof_z(w.p(w.L, 0, 0)[1]))
    e0, e1 = w.L - 3.4, w.L - 1.2
    ak.punched(K, w, 0, zt, CEDAR, [(1.5, 2.9, 1.0, 2.4), (4.0, 5.4, 1.0, 2.4)], GLASS, depth=0.12, mullion=0, frame=MUL,
               u0=0, u1=e0)
    ak.punched(K, w, 0, zt, CEDAR, [], GLASS, u0=e1, u1=w.L)
    cap(K, w, CEDAR, zt, 0, e0)
    cap(K, w, CEDAR, zt, e1, w.L)
    ak.entrance(K, w, e0, e1, z=0.0, doors=2, leaf=0.95, head=2.2, top=2.6, recess=0.3, glass=GLASS, frame=MUL, wall=CEDAR,
                canopy=dict(out=1.2, z=2.9, thick=0.15, mat=SILVER, u=(e0 - 0.2, e1 + 0.2)))
    w.quad(K, "lo", CEDAR, e0, e1, 2.6, zt)
    cap(K, w, CEDAR, zt, e0, e1)
    CAMERAS["ent_E"] = ((w.p((e0 + e1) / 2 + 2.0, 9.0, 1.7), w.p((e0 + e1) / 2, 0, 1.5), 24.0), (1024, 640))


def beside(K):
    cx, cy = DOME
    ak.cylinder(K, DOME, 2.65, 0, 3.0, SILVER, n=20)
    with K.tinted((0.8, 0.8, 0.8)):
        ak.cylinder(K, DOME, 2.78, 2.9, 3.1, SILVER, top=SILVER, n=20)
    ak.dome(K, DOME, 2.7, 3.1, 2.7, WHITE, n=20, steps=4)
    arcs = [math.radians(a) for a in (0, 25, 50, 72)]                # open shutter slit facing north [seen]
    p = lambda sx, a: (cx + sx * 0.55, cy + 2.85 * math.cos(a), 3.1 + 2.75 * math.sin(a))
    for a0, a1 in zip(arcs, arcs[1:]):
        K.face("md", GLASS, [p(-1, a0), p(1, a0), p(1, a1), p(-1, a1)], (0, 1, 0.3))
    for x0, x1, y0, y1, h in SHEDS:
        ak.prism(K, mk.rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0), 0, h, WHITE, SILVER)
    sh = ak.walls(mk.rect(22.0, -9.2, 2.6, 3.4))[2]                  # north wall of the small shed: door [inferred]
    sh.box(K, "md", MUL, 0.8, 1.8, 0, 2.1, 0, 0.05)
    rx, ry, rw, rd = ROLLOFF                                         # white roll-off roof shed [seen]
    r4 = mk.rect(rx, ry, rw, rd)
    ak.prism(K, r4, 0, 2.5, WHITE)
    ak.pitched(K, r4, 2.5, 0.8, WHITE, end=WHITE)
    for sw in ak.walls(r4):
        if sw.n[0] < -0.7:
            sw.box(K, "md", MUL, 0.8, sw.L - 0.8, 0, 2.2, 0, 0.05)


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Rothney Astrophysical Observatory Interpretive Centre",
                  notes="Rothney Astrophysical Observatory, Priddis. Includes the neighbouring telescope dome, its sheds "
                        "and the roll-off shed. East face openings are inferred. No concrete pads or fence.")


if __name__ == "__main__":
    main()
