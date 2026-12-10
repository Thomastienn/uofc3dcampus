"""SA (Science A) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Matches the 2025-26 envelope restoration (Street View, June-July 2026): white restored precast
panels, recessed bay columns of light grey spandrel panels and new windows, thin dark eave.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/SA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: SA.blend, SA.glb (hi), SA_md.glb, SA_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/

# ref1 (614x768, pre-restoration but same massing): from an upper floor of Earth Sciences, NNW.
# Points: 3rd-storey block top corners, NW roof line and lower sills at bays 0, 4, 8, 11.
REF1_SIZE = (614, 768)
REF1_PTS = [((14.96, 41.11, 13.0), (98.2, 628.9)), ((2.25, 33.75, 13.0), (230.2, 628.9)),
            ((17.49, 44.09, 9.0), (76.7, 663.2)), ((0.96, 34.70, 9.0), (246.8, 663.2)),
            ((-15.57, 25.32, 9.0), (431.0, 663.2)), ((-27.98, 18.28, 9.0), (577.1, 663.2)),
            ((17.49, 44.09, 0.8), (76.7, 745.5)), ((-27.98, 18.28, 0.8), (577.1, 745.5)),
            ((0.96, 34.70, 0.8), (246.8, 745.5))]
CAMERAS = {"ref1_jgcab_ms": (mk.fit_camera([w for w, _ in REF1_PTS], [p for _, p in REF1_PTS], REF1_SIZE,
                                           guess=((-62.0, 114.0, 28.0), (-7.5, 30.1, 35.3), 56.0)), REF1_SIZE)}
# Street View (UC Geospatial panos, Jun-Jul 2026), 1280x800 screenshots; z = ground + 2.5 m
VIEWS = {"vo_sv_se": ak.sv_cam(10.5, -41.3, 2.5, 318, 8, 55, (1280, 800)),
         "vo_sv_ne": ak.sv_cam(10.5, -41.3, 2.5, 20, 8, 60, (1280, 800)),
         "vo_sv_ent": ak.sv_cam(-18.6, -53.2, 2.5, 330, 10, 70, (1280, 800)),
         "vo_sv_main": ak.sv_cam(-25.8, -50.0, 2.5, 331, 0, 80, (1280, 800)),   # @51.0786577,-114.1284471,80y,331h
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 210.0), (768, 768))}   # vs Esri z20, 120 m
LO_MERGE = {"cf_metal_silver": "cf_metal_white", "cf_mullion_silver": "cf_metal_white",
            "cf_trim_dark": "cf_roof_white", "cf_rooftop_mech": "cf_roof_white",
            "cf_glass_skylight": "cf_glass_dark"}

# -------------------------------------------------------------------- BUILD ----
# z = 0: storey 01 floor = SE grade at the main entrance (NRCan LiDAR datum + 3.6 m). The NW
# side (parking) lies ~3.6-4.0 m lower, so the basement storey is exposed there [lidar].
ZB = -4.1                        # NW grade = bottom of the walls; lidar NW ground -3.6..-3.97 (FB1 floor -4.0 in layout.json)
ZW = 8.5                         # top of the facade under the eave soffit
Z_ROOF = 8.9                     # eave top / main roof [lidar 8.8-8.9]
EAVE = 0.9                       # eave overhang [seen sv Jun 2026]
BAY, COL = 4.75, 2.3             # bay pitch; recessed column width [SV: column ~ pier width]
DEPTH = 0.15                     # column recess behind the white panels
ROWS = [(0.9, 3.4), (5.4, 7.6)]  # window sill/head per storey [SV]
B1_ROW = (-2.8, -0.7)            # basement windows, NW face only [inferred from lidar grade]
WHITE, GREY, GLASS, FRAME = "cf_metal_white", "cf_metal_silver", "cf_glass_dark", "cf_mullion_silver"
MECH, ROOF, TRIM, SKY = "cf_rooftop_mech", "cf_roof_white", "cf_trim_dark", "cf_glass_skylight"
NWN = (-0.4955, 0.8686)          # outward normal of the NW face

# building frame: u from the S corner along the long axis (NE), v across (NW)
S, A = (-40.62, -41.27), math.radians(29.7)
D, N = (math.cos(A), math.sin(A)), (-math.sin(A), math.cos(A))


def uv(u, v):
    return (S[0] + D[0] * u + N[0] * v, S[1] + D[1] * u + N[1] * v)


def box(u0, u1, v0, v1):
    """CCW ring of a building-aligned rectangle."""
    return [uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)]


def window(K, w, a, b, za, zb, o):
    """Two-light window with a low transom: glass (md, lo_only stand-in on the face), bars."""
    w.quad(K, "md", GLASS, a, b, za, zb, o)
    w.quad(K, "lo_only", GLASS, a, b, za, zb, 0.04)
    m, t = (a + b) / 2, za + 0.28 * (zb - za)
    FRAME = WHITE                                       # white window frames [seen sv Jun 2026]
    w.box(K, "md", FRAME, m - 0.04, m + 0.04, za, zb, o, o + 0.06)
    w.box(K, "md", FRAME, a, m - 0.04, t - 0.03, t + 0.03, o, o + 0.05)
    w.box(K, "md", FRAME, m + 0.04, b, t - 0.03, t + 0.03, o, o + 0.05)
    for u0, u1, z0, z1 in ((a, a + 0.06, za, zb), (b - 0.06, b, za, zb), (a + 0.06, b - 0.06, za, za + 0.06),
                           (a + 0.06, b - 0.06, zb - 0.06, zb)):
        w.box(K, "hi", FRAME, u0, u1, z0, z1, o, o + 0.04)


def facade(K, w, cols, rows):
    """White panel wall ZB..ZW with recessed grey columns (u0, u1, z_bottom) holding windows."""
    w.quad(K, "lo_only", WHITE, 0, w.L, ZB, ZW)
    u, P, t, d = 0, w.p, (*w.t, 0), -DEPTH
    for a, b, zb in cols:
        w.quad(K, "md", WHITE, u, a, ZB, ZW)
        w.quad(K, "md", WHITE, a, b, ZB, zb)
        w.quad(K, "lo_only", GREY, a, b, zb, ZW, 0.02)
        K.face("md", WHITE, [P(a, 0, zb), P(a, d, zb), P(a, d, ZW), P(a, 0, ZW)], t)
        K.face("md", WHITE, [P(b, 0, zb), P(b, d, zb), P(b, d, ZW), P(b, 0, ZW)], tuple(-c for c in t))
        K.face("md", WHITE, [P(a, 0, zb), P(b, 0, zb), P(b, d, zb), P(a, d, zb)], (0, 0, 1))
        w.quad(K, "md", GREY, a, b, zb, ZW, d)
        for za, zz in rows:
            if za >= zb:
                window(K, w, a + 0.1, b - 0.1, za, zz, d + 0.03)
        u = b
    w.quad(K, "md", WHITE, u, w.L, ZB, ZW)


def bays(L):
    n = max(1, round(L / BAY))
    return [((i + 0.5) * L / n - COL / 2, (i + 0.5) * L / n + COL / 2) for i in range(n)]


def entrance(K, w):
    """Main entrance, OSM node (-28.7, -34.5) entrance=yes door=double [osm]; 3rd bay from the S corner.
    Glass pair with sidelights and transom, dark frames, white canopy [seen sv Jun 2026; leaf count
    [inferred], front edge soft-curved but modelled flat], coloured mosaic above [seen sv Jun 2026]."""
    a, b = 0.6, w.L - 0.6
    w.quad(K, "lo", WHITE, 0, a, ZB, ZW)
    w.quad(K, "lo", WHITE, b, w.L, ZB, ZW)
    w.quad(K, "lo", WHITE, a, b, ZB, 0.0)
    w.quad(K, "lo", WHITE, a, b, 3.2, ZW)
    ak.entrance(K, w, a, b, doors=2, head=2.4, top=3.2, recess=0.2, glass=GLASS, frame=TRIM, wall=WHITE,
                stone=WHITE, canopy=dict(out=2.2, z=3.5, thick=0.25, u=(a - 0.5, b + 0.5), mat=WHITE))
    # mosaic [seen sv Jun 2026]: lower 2 rows of 4 red/yellow/pink/orange squares, upper rows 8 narrow clear
    # strips with sparse coloured cells; the canopy front edge is soft-curved there, modelled flat
    pal = [(0.85, 0.18, 0.14), (0.97, 0.78, 0.15), (0.92, 0.45, 0.62), (0.95, 0.5, 0.15)]
    zs = [3.9, 5.0, 6.1, 6.9, 7.6, 8.2]
    for j in range(5):
        nu = 4 if j < 2 else 8
        for i in range(nu):
            lo = j < 2 or (i * 3 + j) % 5 == 0
            with K.tinted(pal[(i * 3 + j * 2) % 4] if lo else (1.0, 1.0, 1.0)):
                w.quad(K, "lo", WHITE if lo else GLASS, a + i * (b - a) / nu, a + (i + 1) * (b - a) / nu,
                       zs[j], zs[j + 1], 0.03)
    for i in range(1, 8):                              # mosaic frame bars
        uc = a + i * (b - a) / 8
        w.box(K, "hi", FRAME, uc - 0.025, uc + 0.025, 3.9, 8.2, 0.03, 0.08)


def strip(K, w, a, b):
    """Tall 2-column glazed strip beside the main door, ground to eave, ~6 panes high [seen sv Jun 2026]."""
    w.quad(K, "md", GLASS, a, b, 0.1, ZW - 0.1, 0.05)
    w.quad(K, "lo_only", GLASS, a, b, 0.1, ZW - 0.1, 0.06)
    for u0, u1 in ((a, a + 0.08), ((a + b) / 2 - 0.03, (a + b) / 2 + 0.03), (b - 0.08, b)):
        w.box(K, "md", WHITE, u0, u1, 0.1, ZW - 0.1, 0.05, 0.11)
    for k in range(7):
        z = 0.1 + k * (ZW - 0.2) / 6
        w.box(K, "hi", WHITE, a, b, z - 0.03, z + 0.03, 0.05, 0.1)


def second(K, w):
    """SE face 2nd entrance (OSM node (30.6, -1.4), level 0): glass pair, small white canopy [look inferred: SE2 door not visible in any photo, shaded bay at the NE end of the
    SE face in sv_se2b only; position [osm]]. Not modelled, no photo: OSM nodes (51.3, 8.6), (-66.2, 8.2), (-59.7, 21.1)."""
    a, b = 0.6, w.L - 0.6
    w.quad(K, "lo", WHITE, 0, a, ZB, ZW)
    w.quad(K, "lo", WHITE, b, w.L, ZB, ZW)
    w.quad(K, "lo", WHITE, a, b, ZB, 0.0)
    w.quad(K, "lo", WHITE, a, b, 2.8, ZW)
    ak.entrance(K, w, a, b, doors=2, head=2.4, top=2.8, recess=0.2, glass=GLASS, frame=FRAME, wall=WHITE,
                stone=WHITE, canopy=dict(out=1.4, z=3.3, thick=0.2, u=(a - 0.3, b + 0.3), mat=WHITE))


def greenhouse(K, ring4, eave, rise):
    """Glass range: glazed walls with bars (curtain), gable glass roof with ridge along a -> b."""
    for w in ak.walls(ring4):
        ak.curtain(K, w, Z_ROOF, eave, SKY, FRAME, mullion=1.5, bar=(0.06, 0.08))
    ak.pitched(K, ring4, eave, rise, SKY, end=SKY)
    a, b, c, d = ring4
    ridge = ak.Wall(((a[0] + d[0]) / 2, (a[1] + d[1]) / 2), ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2))
    ridge.box(K, "hi", FRAME, 0, ridge.L, eave + rise, eave + rise + 0.12, -0.08, 0.08, back=True)


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


def ent_cams():
    ws = ak.walls(mk.ring(O["osm_footprint"]))
    m = next(w for w in ws if abs(w.L - 4.2) < 0.05)
    s = next(w for w in ws if abs(w.L - 4.046) < 0.01)
    return {"ent_main": eye(m, 2.1, 10.0, 2.5), "ent_SE2": eye(s, 2.0, 9.0, 2.5)}


def build():
    K = ak.Kit()
    K.tint[GREY] = (0.92, 0.93, 0.94)
    K.tint[ROOF] = (0.68, 0.71, 0.74)                       # light grey membrane [sat]
    ring = mk.ring(O["osm_footprint"])
    for w in ak.walls(ring):
        nw = w.n[0] * NWN[0] + w.n[1] * NWN[1] > 0.95
        if abs(w.L - 4.2) < 0.05 and w.n[1] < -0.5:      # main entrance bay (OSM wall 12)
            entrance(K, w)
        elif abs(w.L - 4.046) < 0.01:                     # 2nd entrance, OSM node (30.6, -1.4) entrance=yes door=double
            second(K, w)                                  # [osm; the door sits at the node, its look inferred]
        elif w.L > 40 and w.n[0] * D[0] + w.n[1] * D[1] < -0.95:   # SW end: blank near the S corner,
            cs = [c if math.dist(w.a, S) < 1 else w.L - c for c in (18.5, 25.5, 32.5, 39.5)]  # wide bays [seen SV]
            facade(K, w, sorted((c - 1.8, c + 1.8, 0.0) for c in cs), ROWS)
        elif abs(w.L - 26.3) < 0.05 and w.n[1] < -0.5:    # strip right of the main door (OSM wall 8)
            strip(K, w, 0.7, 2.6)
            facade(K, w, [(a + 3.4, b + 3.4, 0.0) for a, b in bays(w.L - 3.4)], ROWS)
        elif w.L >= 4.5:
            zb = ZB if nw else 0.0
            facade(K, w, [(a, b, zb) for a, b in bays(w.L)], ROWS + ([B1_ROW] if nw else []))
        else:
            w.quad(K, "lo", WHITE, 0, w.L, ZB, ZW)
    # eave: thin dark fascia, white soffit, grey membrane roof
    eave = mk.offset_ring(ring, EAVE)
    ak.prism(K, eave, ZW, Z_ROOF, TRIM, ROOF)
    K.poly("lo", WHITE, eave, ZW, up=False)

    # NE 3rd-storey block (F03 rooms 301-317) [plan, lidar 12.5, parapet 13.0]
    blk = box(74.4, 89.1, 8.8, 44.0)
    for w in ak.walls(blk):
        if w.n[0] * NWN[0] + w.n[1] * NWN[1] > 0.95:     # blank NW face [seen ref1]
            w.quad(K, "lo", WHITE, 0, w.L, Z_ROOF, 13.0)
        else:                                             # punched windows [inferred]
            win = ak.grid(ak.spaced(w.L, 1.6, 3.2, 1.0), [(9.9, 11.9)])
            ak.punched(K, w, Z_ROOF, 13.0, WHITE, win, GLASS, depth=0.15, mullion=0.8, frame=FRAME)
    ak.parapet(K, blk, 12.5, 0.5, WHITE, TRIM, ROOF, t=0.25)
    # raised mechanical tier with louvres [seen ref1, lidar 14.6], penthouse [lidar 15.5]
    ak.prism(K, box(75.0, 88.6, 21.0, 33.5), 12.5, 14.6, MECH, ROOF)
    ak.prism(K, box(82.0, 88.2, 23.0, 29.0), 14.6, 15.5, MECH, ROOF)
    # NE mechanical box beside the block [sat pale box, lidar 13.9], louvre bands [inferred]
    mb = box(89.2, 97.0, 6.0, 24.5)
    ak.prism(K, mb, Z_ROOF, 13.9, MECH, ROOF)
    for c in (3.0, 7.0, 11.0, 15.0):
        ak.band(K, ak.walls(mb)[1], 10.0, 13.2, 0.05, TRIM, c - 1.4, c + 1.4, tag="hi")

    # greenhouse ranges [seen ref1, sat; lidar ridges 13.3 and 13.8]
    greenhouse(K, box(35.4, 74.3, 35.5, 43.8), 11.4, 1.9)
    with K.tinted((0.7, 0.72, 0.75)):                     # shade panels on the 2nd range [seen ref1, sat]
        greenhouse(K, box(30.5, 67.0, 18.5, 28.5), 11.2, 2.6)
    ak.prism(K, box(67.05, 74.3, 18.5, 28.5), Z_ROOF, 12.2, WHITE, ROOF)   # opaque link
    # long sloped skylight across the SW wing [sat, lidar top ~10.5]
    sky = [uv(18.3, 10.4), uv(18.3, 33.7), uv(15.9, 33.7), uv(15.9, 10.4)]
    ak.prism(K, sky, Z_ROOF, 9.5, TRIM)
    ak.pitched(K, sky, 9.5, 1.0, SKY, end=TRIM)
    # rooftop units [sat]
    for u, v, a, b, h in ((40, 31.5, 2.0, 1.6, 1.4), (46, 32, 1.6, 1.6, 1.2), (52, 31.5, 2.4, 1.8, 1.5),
                          (58, 32, 1.6, 1.4, 1.2), (64, 31.5, 2.0, 1.6, 1.4), (70, 31, 1.8, 1.8, 1.6),
                          (26, 36, 2.2, 1.6, 1.3), (8, 38, 1.6, 1.6, 1.1), (10, 20, 1.4, 1.4, 1.0),
                          (30, 8, 1.6, 1.4, 1.1), (48, 12, 1.6, 1.4, 1.1), (60, 10, 2.0, 1.6, 1.2),
                          (5, 8, 1.4, 1.4, 1.0), (93, 34, 2.4, 1.8, 1.4)):
        ak.prism(K, box(u - a / 2, u + a / 2, v - b / 2, v + b / 2), Z_ROOF, Z_ROOF + h, MECH, MECH, tag="hi")
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, bearing=190, elev=28), (640, 480)), **CAMERAS, **ent_cams()}   # main SE face
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Science A", storeys=3,
                  notes="2 storeys + basement exposed on the NW (parking) side, 3rd-storey NE block; "
                        "2025-26 envelope restoration per Street View Jun-Jul 2026; heights NRCan LiDAR")


if __name__ == "__main__":
    main()
