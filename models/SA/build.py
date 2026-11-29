"""SA (Science A) mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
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
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
REF1_SIZE = (614, 768)
# ref1 (614x768): from an upper floor of Earth Sciences, ~110 m NNW, looking SSE at the NW face.
# Points: 3rd-storey block top corners, NW parapet line and lower window sills at bays 0, 4, 8, 11
# (bay centres u = 2.38, 21.39, 40.40, 54.67 m from the NE corner).
REF1_PTS = [((14.96, 41.11, 13.0), (98.2, 628.9)), ((2.25, 33.75, 13.0), (230.2, 628.9)),
            ((17.49, 44.09, 9.0), (76.7, 663.2)), ((0.96, 34.70, 9.0), (246.8, 663.2)),
            ((-15.57, 25.32, 9.0), (431.0, 663.2)), ((-27.98, 18.28, 9.0), (577.1, 663.2)),
            ((17.49, 44.09, 0.8), (76.7, 745.5)), ((-27.98, 18.28, 0.8), (577.1, 745.5)),
            ((0.96, 34.70, 0.8), (246.8, 745.5))]
# View-only SE cameras (cmps go to renders/view_only/): hand-set to the UCalgary restoration
# rendering (1920x768, from the S lawn) and the 2014 entrance photo.
VO_CAMERAS = {"vo_se_rendering": (((-24.0, -80.0, 1.6), (-8.0, -26.0, 4.0), 20.0), (960, 384))}
CAMERAS = {"ref1_jgcab_ms": (mk.fit_camera([w for w, _ in REF1_PTS], [p for _, p in REF1_PTS], REF1_SIZE,
                                           guess=((-62.0, 114.0, 28.0), (-7.5, 30.1, 35.3), 56.0)), REF1_SIZE)}


# -------------------------------------------------------------------- BUILD ----
# Science A (1960). Two storeys over a basement on the OSM footprint under a thin projecting
# roof slab, plus on the roof: an opaque precast 3rd-storey block at the NE end and two parallel
# gabled greenhouse ranges (rooms 310A-D along the NW edge, and the F03 "SW arm" behind it),
# seen in ref1 and the Esri satellite. The strip between the ranges is main roof with units.
STOREY = 4.2                    # lab floor-to-floor; 2 storeys seen in ref1, vo photos, rendering
N = 2
Z_WALL = 8.6                    # top of the facade under the roof slab
Z_ROOF = 9.0                    # top of the roof slab (ref1 fit: roof line 9.0)
EAVE = 1.0                      # slab overhang [seen rendering, vo entrance photo]
Z3 = 12.6                       # 3rd storey block roof; parapet top 13.0 (ref1 fit)
GH_EAVE, GH_RIDGE = 11.4, 12.9  # NW greenhouse range [ref1]
G2_EAVE, G2_RIDGE = 10.9, 12.2  # 2nd range [ref1: top 0.7 m above the NW range ridge line]
Z_TIER = 14.0                   # raised rear tier of the block, louvred NW face [seen ref1]
HEIGHT = 16.4                   # penthouse top [ref1 ~16.5]; City LiDAR max 1123.33 m ASL puts
                                # storey 01 at ~1106.9 m ASL (ST next door: 1106.5 m)
PIER = (0.93, 0.92, 0.88)       # light precast piers (ref1 beige in low sun, vo white-grey)
SPANDREL = (0.62, 0.68, 0.72)   # blue-grey spandrel panel under each window [seen vo, rendering]
BAY = 4.75                      # bay pitch on the long faces, from ref1 (16 bays on the NW face)

# F03 sheet is misplaced in data/layout.json: its elevator and stair cores (319X, 332X, 343Y)
# sit at world (-8.7, +12.45) from the same cores on 01/02/B1 (141X, 132V, 143Y), same scale and
# rotation. Shifted by model (+8.71, +12.38) m; the rings below come from that outline.
F03_SHIFT = (8.71, 12.38)
GH = [(2.25, 33.75), (5.96, 27.18), (-27.97, 7.99), (-31.68, 14.55)]   # 310A-D, NW range
D = (0.8703, 0.4926)            # long axis (ENE); NWN = (-0.4926, 0.8703) across
A2 = (-23.54, -9.69)            # SE-SW corner of the F03 "SW arm" = 2nd greenhouse range
G2_LEN, LINK_LEN, G2_W = 36.0, 7.9, 9.7   # glass length [satellite], opaque link to the block
BLOCK = [(14.96, 41.11), (2.14, 33.86), (19.61, 3.22), (32.43, 10.47)]  # NE 3rd storey block
NW = (-0.4926, 0.8696)          # outward normal of the NW long face


def along(t, s):
    """Point t m along the 2nd range axis from A2 and s m across it (towards NW)."""
    return (A2[0] + D[0] * t - D[1] * s, A2[1] + D[1] * t + D[0] * s)


def gable(B, ring, z_eave, z_ridge, tile, end):
    """Glass gable roof on a rectangle ring whose first edge is a short end (CCW)."""
    p = [(x, y, z_eave) for x, y in ring]
    m0 = ((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, z_ridge)
    m1 = ((p[2][0] + p[3][0]) / 2, (p[2][1] + p[3][1]) / 2, z_ridge)
    b, t = B.strip(tile)
    L = ((p[2][0] - p[1][0]) ** 2 + (p[2][1] - p[1][1]) ** 2) ** 0.5 / mk.TRIM["tiles"][tile]["width_m"]
    B.face([p[1], p[2], m1, m0], [(0, b), (L, b), (L, t), (0, t)], facing=(0, 0, 1))
    B.face([p[3], p[0], m0, m1], [(0, b), (L, b), (L, t), (0, t)], facing=(0, 0, 1))
    for tri in ([p[0], p[1], m0], [p[2], p[3], m1]):
        B.face(tri, B.uv_flat(end, tri))


def bays(W, tile):
    """Bays half the pitch wide: blue-grey spandrel under a window, each storey."""
    n = round(W.L / BAY)
    if n < 2:
        return
    p = W.L / n
    for i in range(n):
        c = (i + 0.5) * p
        for k in range(N):
            z = k * STOREY
            W.quad(c - p * 0.25, c + p * 0.25, z, z + 1.2, "neutral", off=0.04, tint=SPANDREL)
            W.quad(c - p * 0.25, c + p * 0.25, z + 1.2, z + STOREY - 0.15, tile, off=0.04)


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    # main block: precast piers with glazed bays, thin roof slab overhanging all round
    mk.extrude(B, fp, [(0, Z_WALL, "cream_precast", PIER)], roof=None, rng=rng, jit=(0.95, 1.0))
    # plinth: grade falls to ~1.8 m below storey 01 at the W corner (City LiDAR 1105.1 m) [inferred]
    mk.extrude(B, fp, [(-2.0, 0, "neutral", (0.62, 0.62, 0.6))], roof=None)
    eave = mk.offset_ring(fp, EAVE)
    mk.extrude(B, eave, [(Z_WALL, Z_ROOF, "neutral", (0.55, 0.56, 0.58))], roof="roof_membrane")
    B.ribbon(eave, fp, Z_WALL, "white", up=False)
    walls = mk.walls(B, fp)
    se = max(walls, key=lambda w: w.L if w.n[1] < -0.5 else 0)                  # SE long face
    # SE main entrance in the 3rd bay from the S corner [seen vo, rendering; plan notch]: the OSM
    # vertex there leaves a 4.25 m wall, which gets storefront and canopy under a coloured glass
    # mosaic over the upper storey (neutral tile tinted per pane)
    ent = min(walls, key=lambda w: (w.p(w.L / 2, 0, 0)[0] + 30.55) ** 2 + (w.p(w.L / 2, 0, 0)[1] + 35.55) ** 2)
    for W in walls:
        if W is not ent:
            bays(W, "curtain_grey")
    u0, u1 = ent.L / 2 - 1.35, ent.L / 2 + 1.35
    ent.quad(u0, u1, 0, 3.4, "storefront", off=0.04, fit=True)
    ent.box(u0 - 0.8, u1 + 0.8, 3.4, 3.75, 0.0, 2.6, "white")
    cols = [(0.85, 0.22, 0.16), (0.95, 0.8, 0.25), (0.3, 0.62, 0.36), (0.26, 0.45, 0.8), (0.95, 0.95, 0.95)]
    nu, nz = 4, 6
    for a in range(nu):
        for b in range(nz):
            za = 3.9 + b * (8.3 - 3.9) / nz
            ua = u0 + a * (u1 - u0) / nu
            ent.quad(ua, ua + (u1 - u0) / nu, za, za + (8.3 - 3.9) / nz, "neutral", off=0.05,
                    tint=cols[rng.randrange(len(cols))])
    # 2nd entrance [plan notch]: SE face near the E end
    se.quad(se.L - 14.0, se.L - 9.5, 0, 3.0, "storefront", off=0.07)
    # 3rd storey NE block: blank precast on the NW face [seen ref1], punched elsewhere [inferred]
    blk = mk.ring(BLOCK)
    link = mk.ring([along(G2_LEN, 0), along(G2_LEN + LINK_LEN, 0), along(G2_LEN + LINK_LEN, G2_W),
                    along(G2_LEN, G2_W)])
    for r in (blk, link):
        for W in mk.walls(B, r):
            blank = W.n[0] * NW[0] + W.n[1] * NW[1] > 0.95 or r is link
            W.quad(0, None, Z_ROOF, Z3, "cream_precast" if blank else "precast_punched_25", tint=PIER,
                   stack=blank)
        mk.parapet(B, r, Z3, h=0.4, t=0.25, outer="cream_precast", inner="cream_precast",
                   cap="grey_mid", roof="roof_membrane")
    # raised rear tier, 3 m back from the block's NW face, louvres on its NW face [seen ref1]
    tier = mk.offset_ring(mk.ring([(16.44, 38.5), (3.62, 31.25), (19.61, 3.22), (32.43, 10.47)]), -0.3)
    for W in mk.walls(B, tier):
        nw = W.n[0] * NW[0] + W.n[1] * NW[1] > 0.95
        W.quad(0, None, Z3, Z_TIER, "louvre_mech" if nw else "cream_precast", tint=(1, 1, 1) if nw else PIER)
    B.poly(tier, Z_TIER, "roof_membrane")
    # penthouse on the tier [seen ref1, place from the satellite]
    mk.prism(B, mk.ring(mk.rect(13.0, 26.0, 6.0, 5.0, 29.6)), Z_TIER, HEIGHT, "cream_precast", top="grey_mid",
             tint=PIER)
    # greenhouse ranges [seen ref1, satellite]: glass walls, gabled glass roofs
    gh = mk.ring(GH)
    g2 = mk.ring([along(0, 0), along(G2_LEN, 0), along(G2_LEN, G2_W), along(0, G2_W)])
    for r, ze, zr in ((gh, GH_EAVE, GH_RIDGE), (g2, G2_EAVE, G2_RIDGE)):
        mk.extrude(B, r, [(Z_ROOF, ze, "curtain_clear")], roof=None)
        e = [(r[i - 1], r[i]) for i in range(4)]
        k = min(range(4), key=lambda i: (e[i][0][0] - e[i][1][0]) ** 2 + (e[i][0][1] - e[i][1][1]) ** 2)
        gable(B, r[k - 1:] + r[:k - 1], ze, zr, "glass_pale", "white")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes=f"F03 plan shifted by {F03_SHIFT} m (misplaced sheet, matched on cores); "
                               "storey 01 ~1106.9 m ASL from City LiDAR max 1123.33 m = penthouse top")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VO_CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
