"""DTC (Downtown Campus, 906 8 Ave SW) on archkit (models/_tools/REMODEL.md). Sources: refpack/REFS.md, refs/SOURCES.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/DTC/build.py")["main"]()

Footprint: OSM way/213878577 (ODbL), split into the plan's three parts (east zinc block, south-west
glass wing, two-storey north part). Not geo-registered beyond OSM; z = 0 is the street-level floor.
Heights [lidar] NRCan HRDEM 2020 (roofs), [seen] fitted street photo (storefront, fascia, floors).
Entrances (OSM entrance nodes; ids unavailable offline, positions from data/osm_paths.json,
look [inferred] unless noted; Street View/Mapillary 2016-18 show only distant views, no door is visible):
  main  (9.6, -11.2)  entrance=main, door=hinged, wheelchair=limited, level 0: back wall of the
        8 Ave recess; two glass door pairs in the storefront. The glazed canopy over the recess is
        [seen aerial] and [seen mly 2018-08-01] (sloped glass, thin dark frame).
  shop  (31.5, -8.5)  entrance=shop, 731 8 Street SW, door=hinged, access=customers, wheelchair=limited
  shop  (31.7, -2.8)  entrance=shop, 727 8 Street SW, door=hinged, wheelchair=limited
  Other shop nodes (709/705 8 St, y 34..47) lie north of the footprint: not modelled.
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
REFS = 1                         # refs/ref1_dtc_se.jpg (KartaView, CC BY-SA 4.0)

METAL, CREAM, DARK, CLEAR, MUL = "cf_metal_dark", "cf_precast_cream", "cf_glass_dark", "cf_glass_clear", "cf_mullion_black"
GREY, ROOF = "cf_concrete_grey", "cf_roof_grey"
LO_MERGE = {DARK: CLEAR, MUL: METAL, GREY: CREAM, ROOF: METAL}   # lo tier: 3 materials

# heights from the fitted street photo [seen, approx]; roofs from NRCan HRDEM 2020 LiDAR
SHOP, BAND, F3 = 3.8, 5.0, 8.3      # storefront head, top of the white fascia, bottom of the zinc
E_ROOF, E_TOP = 23.0, 23.6          # east block roof and parapet [LiDAR 23.0]
W_GLASS = 23.6                      # top of the wing's curtain wall, level with the east block [seen]
W_ROOF, W_TOP = 27.6, 28.2          # wing roof over its louvred top storey [LiDAR 27.6, 99th pct 28.2]
LOW = 8.5                           # two-storey north part (plan F02 vs F03, aerial)
ROWS = (10.9, 14.5, 18.2, 21.7)     # window centres of floors 3-6

ZINC = (0.9, 0.9, 0.92)             # dark zinc shingles [seen]
FLAT = (0.8, 0.8, 0.82)             # alley / rear panels, darker [inferred]
GLASS_T = (0.7, 0.75, 0.8)          # grey curtain glass [seen]


def _west_edge(y):
    """x of the east block's west face (the line (11.4, -15.7) to (13, 22.4))."""
    return 11.4 + (y + 15.7) / 38.1 * 1.6


A, B_ = (_west_edge(-11.2), -11.2), (_west_edge(4.8), 4.8)
# OSM outline split into the plan's three parts
EAST = [(11.4, -15.7), (11.92, -16.07), (16.73, -15.21), (21.11, -15.34), (29.0, -16.53), (30.09, -16.67),
        (31.2, -16.24), (32.61, 21.5), (13.0, 22.4), B_, A]
WING = [(-44.31, -12.46), (-0.6, -13.9), (-0.6, -11.2), A, B_, (2.0, 5.1), (-31.1, 7.1), (-31.0, 9.7),
        (-37.9, 9.9), (-38.0, 7.4), (-43.7, 7.6)]
NORTH = [(-43.7, 7.6), (-38.0, 7.4), (-37.9, 9.9), (-31.0, 9.7), (-31.1, 7.1), (2.0, 5.1), B_, (13.0, 22.4),
         (-25.47, 24.08), (-25.66, 19.6), (-30.77, 19.84), (-30.63, 23.57), (-34.17, 23.71),
         (-34.31, 19.99), (-42.82, 20.34)]

# entrance holes u0..u1, floor to SHOP. East face from OSM nodes (31.5,-8.5), (31.7,-2.8) -> u 7.7, 13.4
EAST_DOORS = [(6.6, 8.8), (12.3, 14.5)]
MAIN_DOOR = (8.7, 11.7)             # wing wall 2, node (9.6, -11.2) -> u 10.2

WING_W = ak.walls(mk.ring(WING))
EAST_W = ak.walls(mk.ring(EAST))
_m, _e = WING_W[2], EAST_W[6]
CAMERAS = {
    "ref1_dtc_se": None,        # set in main() from the fitted photo
    "ent_south": ((_m.p(11.5, 12.0, 1.7), _m.p(10.2, 0, 1.6), 24.0), (1024, 640)),
    "ent_east": ((_e.p(10.5, 11.0, 1.7), _e.p(10.5, 0, 1.6), 24.0), (1024, 640)),
}
SV_SE = (75.1, -9.9, 2.5)           # Street View photosphere "Century Gardens" (David Zip, Jun 2016), @51.0462315,-114.080774
# headings 284 / 302 fitted so the building lines up; the URL says 245 / 270 (screenshot yaw differs from the URL h)
VIEWS = {   # view-only: no Street View exists on 8 Ave, so the main recess is only checked from the far SE shot
    "sv_east_se": ak.sv_cam(*SV_SE, 284, 0, 60, (1280, 577)),
    "sv_east_far": ak.sv_cam(*SV_SE, 302, 0, 80, (1280, 577)),
}


def shared(W, ring):
    """Both ends of wall W are corners of the neighbouring part."""
    return all(any(math.dist(p, q) < 0.05 for q in ring) for p in (W.a, W.p(W.L, 0, 0)[:2]))


def windows(us, rows, w=1.2, h=1.75):
    return [(u - w / 2, u + w / 2, z - h / 2, z + h / 2) for u in us for z in rows]


def wpoly(K, w, mat, pts, tag="lo"):
    """Flat facade polygon from (u, z) points."""
    K.face(tag, mat, [w.p(u, 0, z) for u, z in pts], (*w.n, 0))


def shopfront(K, w, u1, holes=()):
    """Glazed storefront 0..SHOP with white piers, except over entrance holes."""
    cuts = [0.0] + [x for h in holes for x in h] + [u1]
    for a, b in zip(cuts[0::2], cuts[1::2]):
        ak.curtain(K, w, 0, SHOP, CLEAR, MUL, a, b, mullion=1.8)
    n = max(1, round(u1 / 4.6))
    us = [min(max(u1 * i / n, 0.3), u1 - 0.3) for i in range(n + 1)]
    ak.piers(K, w, [u for u in us if not any(a - 0.4 < u < b + 0.4 for a, b in holes)], 0.56, 0, SHOP, 0.18, CREAM)


def fascia(K, w, u1=None):
    u1 = w.L if u1 is None else u1
    w.quad(K, "lo", CREAM, 0, u1, SHOP, BAND)
    ak.band(K, w, SHOP, BAND, 0.07, CREAM, 0, u1)


def zinc(K, w, z0, z1, ops=(), u0=0.0, u1=None):
    with K.tinted(ZINC):
        ak.punched(K, w, z0, z1, METAL, ops, DARK, depth=0.18, u0=u0, u1=u1, sill=CREAM)


def street_south(K, w):
    """South face of the zinc block: storefront, fascia, a glazed second floor, zinc above."""
    shopfront(K, w, w.L)
    fascia(K, w)
    with K.tinted(GLASS_T):
        ak.curtain(K, w, BAND, F3, CLEAR, MUL, mullion=1.8)
    n = max(1, int(w.L // 3.6))
    ops = windows([w.L * (i + 0.5) / n for i in range(n)], ROWS) if w.L > 2.5 else []
    zinc(K, w, F3, E_TOP, ops)


def street_east(K, w):
    """8 St face, u from the south-east corner: the zinc edge slopes down toward the north [seen]."""
    flat, foot, end = 21.7, 31.7, w.L
    drop = 4.2                                  # zinc underside north of the slope
    shopfront(K, w, foot, EAST_DOORS)
    for a, b in EAST_DOORS:
        ak.entrance(K, w, a, b, z=0.0, doors=2, leaf=1.0, head=2.4, top=SHOP, recess=0.3, glass=CLEAR,
                    frame=MUL, wall=MUL, stone=(CREAM, (0.8, 0.8, 0.8)), transom=(0.7, 0.75, 0.8))
    w.quad(K, "lo", CREAM, foot, end, 0, drop)
    wpoly(K, w, CREAM, [(0, SHOP), (foot, SHOP), (foot, drop), (29.0, BAND), (0, BAND)])
    with K.tinted(GLASS_T):
        wpoly(K, w, CLEAR, [(0, BAND), (29.0, BAND), (flat, F3), (0, F3)])
    with K.tinted(ZINC):
        wpoly(K, w, METAL, [(29.0, BAND), (foot, drop), (end, drop), (end, F3), (flat, F3)])
    for i in range(1, 11):                      # mullions of the sloped glazing
        u = flat * i / 11
        w.box(K, "md", MUL, u - 0.06, u + 0.06, BAND + 0.05, F3 - 0.05, 0, 0.1)
    # 17 per row, near-square 1.3 x 1.5 [seen sv 2016-06 east + SE shots: ~17 counted, windows wider than tall]
    us = [1.5 + i * (end - 3.0) / 16 for i in range(17)]
    zinc(K, w, F3, E_TOP, windows(us, ROWS, 1.3, 1.5))
    # flat mid-grey canopy by the SE corner over the corner shopfront [seen sv 2016-06 SE shot], width approx
    w.box(K, "md", GREY, 0.0, 6.0, SHOP, SHOP + 0.2, 0, 1.6)
    for u in us:                                # second-floor row where the zinc comes down
        if u > 28.9:
            w.box(K, "md", DARK, u - 0.6, u + 0.6, 6.2, 7.8, 0.01, 0.06)


def east_block(K):
    ring = mk.ring(EAST)
    for w in EAST_W:
        ay, by = w.a[1], w.p(w.L, 0, 0)[1]
        if w.n[1] < -0.8:
            street_south(K, w)
        elif w.n[0] > 0.9:
            street_east(K, w)
        elif w.n[1] > 0.8:                      # alley face: dark panels, a few windows [seen]
            with K.tinted(FLAT):
                ak.punched(K, w, 0, E_TOP, METAL, windows([2.0 + i * 3.6 for i in range(5)], ROWS, 1.0, 1.5), DARK,
                           depth=0.15)
        elif max(ay, by) <= -11.1:              # inside the entrance recess
            ak.curtain(K, w, 0, E_TOP, CLEAR, MUL, mullion=1.8)
        elif max(ay, by) <= 4.9:                # shared with the wing: only the step shows
            with K.tinted(ZINC):
                w.quad(K, "lo", METAL, 0, w.L, W_ROOF, E_TOP)
        else:                                   # above the low roof [inferred]
            zinc(K, w, LOW - 0.1, E_TOP, windows([2.5 + i * 4.0 for i in range(4)], ROWS))
    ak.parapet(K, ring, E_ROOF, E_TOP - E_ROOF, METAL, MUL, ROOF)


def wing(K):
    ring = mk.ring(WING)
    tops = [LOW - 0.1 + (W_GLASS - LOW + 0.1) * i / 4 for i in range(5)]
    for w in WING_W:
        mid = w.p(w.L / 2, 0, 0)
        if shared(w, EAST):                     # the seam: only the part above the east block shows
            with K.tinted(FLAT):
                w.quad(K, "lo", METAL, 0, w.L, E_ROOF, W_TOP)
            continue
        with K.tinted(FLAT):                    # louvred top storey [seen, SV 2014]
            w.quad(K, "lo", METAL, 0, w.L, W_GLASS, W_TOP)
            for z in (24.6, 25.6, 26.6, 27.6):
                ak.band(K, w, z, z + 0.12, 0.06, METAL)
        if mid[1] < -10.5 and w.n[1] < -0.8:    # 8 Ave curtain wall and the back of the entrance recess [seen]
            holes = [MAIN_DOOR] if w is WING_W[2] else []
            shopfront(K, w, w.L, holes)
            fascia(K, w)
            with K.tinted(GLASS_T):
                ak.curtain(K, w, BAND, W_GLASS, CLEAR, MUL, mullion=1.8,
                           transoms=[BAND + (W_GLASS - BAND) * i / 5 for i in range(1, 5)])
            if holes:
                ak.entrance(K, w, *MAIN_DOOR, z=0.0, doors=2, leaf=1.0, at=10.2, head=2.4, top=SHOP, recess=0.3,
                            glass=CLEAR, frame=MUL, wall=MUL, stone=(CREAM, (0.8, 0.8, 0.8)),
                            transom=(0.7, 0.75, 0.8), opener=(11.6, 0.8))
        elif w.n[0] > 0.8:                      # recess side wall
            with K.tinted(GLASS_T):
                ak.curtain(K, w, 0, W_GLASS, CLEAR, MUL, mullion=1.8)
        elif w.n[1] > 0.7 or mid[1] > 6.0:      # above the low roof [inferred]
            ak.ribbon(K, w, LOW - 0.1, W_GLASS, GREY, [(tops[i] + 0.7, tops[i + 1] - 0.5) for i in range(4)], DARK,
                      margin=0.6, mullion=1.8)
        else:                                   # west end, against the parkade [inferred]
            w.quad(K, "lo", GREY, 0, w.L, 0, W_GLASS)
    ak.parapet(K, ring, W_ROOF, W_TOP - W_ROOF, METAL, MUL, ROOF)
    # glazed canopy over the entrance recess [seen aerial]
    ak.prism(K, mk.rect(5.3, -12.45, 11.2, 2.6), BAND - 0.3, BAND, MUL, DARK, tag="hi")
    for x, y, w_, d, h in ((-14.0, -1.0, 2.2, 2.2, 1.0), (-30.0, -3.0, 5.0, 3.0, 1.5)):  # roof boxes [aerial]
        ak.prism(K, mk.rect(x, y, w_, d), W_ROOF, W_ROOF + h, METAL, METAL, tag="hi")


def north_low(K):
    ring = mk.ring(NORTH)
    for w in ak.walls(ring):
        if shared(w, WING) or shared(w, EAST):
            continue                            # seams with the taller parts
        with K.tinted(FLAT):
            ak.ribbon(K, w, 0, LOW, GREY, [(BAND + 0.8, LOW - 0.7)], DARK, margin=0.6, mullion=1.8)
    ak.parapet(K, ring, LOW - 0.5, 0.5, GREY, MUL, ROOF)


def build():
    K = ak.Kit()
    east_block(K)
    wing(K)
    north_low(K)
    return K


def ref_camera():
    """Camera of refs/ref1_dtc_se.jpg (8 St, south of 8 Ave). The points on the east face are nearly
    coplanar, so mk.fit_camera drifts underground (z -1): placed by hand instead [seen]: dashcam 2 m up,
    heading north, pitched up 10 degrees, the horizon at row 320, 28 mm."""
    return (47.0, -33.0, 2.0), (47.0, 67.0, 19.6), 28.0


def main(render=True):
    CAMERAS["ref1_dtc_se"] = (ref_camera(), (768, 432))
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Downtown Campus",
                  notes="Downtown Campus, 906 8 Ave SW. East face from a free street photo, south face and roof from "
                        "view-only imagery; north, west and the faces above the low roof are approximate or inferred. "
                        "The parkade next door and its artwork are separate and not modelled. No lettering.")


if __name__ == "__main__":
    main()
