"""Taylor Family High Density Library (HDL), Spy Hill campus, on archkit (models/_tools/REMODEL.md).
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Footprint: UCalgary wayfinding plan F02 outer ring, not OSM (OSM way/307470170, ODbL, is only the
origin). Satellite proportions match the plan (wing depth 24 m, main block depth 42.6 m); OSM is 3.5 m
short on the wing. Below the L2 slab the ring has the NE loading recess and the N entrance inset
(plan F01). Roofs step up southward in three strips (Esri shadows; NRCan HRDEM 2020 LiDAR heights).
osm_doors.py lists no OSM entrance for HDL, so there are no node ids: doors are [seen] in view-only
photos (Kasian, CANA, UCalgary news/Williams), positions [inferred] from the plan notches.
Entrances: N inset (main, glazed pair on the back wall of the inset, glazed side walls), NE dock
overhead door (service), storage N face white overhead door (service). Marks: refpack/REFS.md.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # committable reference photos in refs/

SILVER, DARKR, WHITE = "cf_metal_silver", "cf_ribbed_dark", "cf_metal_white"
GLASS, MUL, ROOF, MECH = "cf_glass_blue", "cf_mullion_black", "cf_roof_grey", "cf_rooftop_mech"
LO_MERGE = {WHITE: SILVER, MUL: DARKR, MECH: ROOF, GLASS: DARKR}      # lo tier: 3 materials

H_WING, H_MID, H_S = 12.0, 12.7, 13.5   # wing, storage block north strip, south strip [lidar]
Y_STEP = -20.8                  # mid/south strip edge, at the E notch (Esri, LiDAR rows) [seen]
L2 = 5.0                        # wing level 2 / loading recess soffit [seen, approx]
ZB = -0.3                       # walls run below z 0 to hide small grade changes [inferred]
HEIGHT = 15.7                   # top of the rooftop unit [lidar]
ORANGE = (0.95, 0.58, 0.24)     # orange horizontal cladding at the entrance [seen]
GREY_T = (0.86, 0.87, 0.89)     # storage block panels, light grey [seen]
DOOR = (WHITE, (0.95, 0.95, 0.95))

HI = [(-51.5, 2.5), (-51.33, Y_STEP), (-51.2, -39.2), (55.7, -38.4), (55.6, -20.7), (47.2, -20.8), (47.2, -19.6),
      (55.6, -19.2), (55.4, 3.4), (26.8, 3.2), (26.8, 5.7), (24.3, 5.7), (24.1, 27.3),
      (-33.6, 26.8), (-33.5, 2.7)]
LO = HI[:12] + [(24.2, 18.8), (13.8, 18.8), (13.7, 27.2), (3.5, 27.1), (3.5, 25.0), (0.6, 25.0),
                (0.6, 26.9)] + HI[13:]

# Wing N face windows, read from the CANA phase II photo (published mirrored): pixel spans of the
# 588 px wing (57.7 m), u from the NE corner. Upper row z 5.6-8.6, lower row z 0.5-3.8 [seen].
_PX_UP = [(271, 282), (290, 315), (328, 342), (358, 368), (398, 413), (423, 437), (487, 496),
          (515, 525), (556, 583), (600, 607), (619, 634), (652, 679), (695, 702), (712, 720),
          (733, 748), (768, 776), (807, 817)]
_PX_LO = [(490, 500), (545, 553), (657, 686), (714, 724), (772, 784), (797, 810)]


def _u(px):
    return (px - 243) / 588 * 57.7


def is_(w, x, y):
    return abs(w.a[0] - x) < 0.1 and abs(w.a[1] - y) < 0.1


def wing(w):
    return w.a[1] + w.t[1] * w.L / 2 > 3.6


def roof_z(w):
    y = w.a[1] + w.t[1] * w.L / 2
    return H_WING if y > 3.6 else H_S if y < Y_STEP + 0.3 else H_MID


def flat(K, w, z0, z1, mat, holes=()):
    """Blank lo wall over u 0..L, z0..z1, leaving the (u0, u1, za, zb) holes empty."""
    us = sorted({0, w.L, *(u for h in holes for u in h[:2])})
    for a, b in zip(us, us[1:]):
        hs = [h for h in holes if h[0] <= a and h[1] >= b]
        if not hs:
            w.quad(K, "lo", mat, a, b, z0, z1)
            continue
        za, zb = min(h[2] for h in hs), max(h[3] for h in hs)
        if za > z0:
            w.quad(K, "lo", mat, a, b, z0, za)
        if zb < z1:
            w.quad(K, "lo", mat, a, b, zb, z1)


def glazed_inset_side(K, w):
    flat(K, w, ZB, L2, DARKR, [(0, w.L, 0, 3.6)])
    ak.curtain(K, w, 0, 3.6, GLASS, MUL, mullion=1.05)


def build():
    K = ak.Kit()
    K.tint[SILVER] = GREY_T
    hi, lo = mk.ring(HI), mk.ring(LO)
    wh, wl = ak.walls(hi), ak.walls(lo)

    # storage block: full height from the hi ring
    for w in wh:
        if wing(w):
            continue
        z = roof_z(w)
        if is_(w, 55.4, 3.4):                    # N face east part: ground glazing + white overhead door [seen]
            flat(K, w, ZB, z, SILVER, [(0.6, 19.0, 0, 3.6), (23.5, 26.5, 0, 4.0)])
            ak.curtain(K, w, 0, 3.6, GLASS, MUL, 0.6, 19.0, mullion=1.5)
            ak.entrance(K, w, 23.5, 26.5, z=0, doors=1, leaf=2.8, head=4.0, top=4.0, recess=0.1,
                        glass=DOOR, frame=MUL)
        elif is_(w, -33.5, 2.7):                 # N face west part: small glazed bit [seen, far]
            flat(K, w, ZB, z, SILVER, [(13.0, 17.5, 0, 3.6)])
            ak.curtain(K, w, 0, 3.6, GLASS, MUL, 13.0, 17.5, mullion=1.5)
        else:
            flat(K, w, ZB, z, SILVER)
    # wing above L2: punched windows
    for w in wh:
        if not wing(w):
            continue
        ops = []
        if is_(w, 24.1, 27.3):                   # N face upper row [seen]
            ops = [(_u(a), _u(b), 5.6, 8.6) for a, b in _PX_UP]
        elif is_(w, 24.3, 5.7):                  # E face, two windows at the N end [seen]
            ops = [(13.0, 14.4, 6.0, 8.8), (16.0, 18.6, 6.6, 9.4)]
        elif is_(w, -33.6, 26.8):                # W face [inferred]
            ops = [(u, u + 1.4, 5.6, 8.6) for u in (4.0, 9.0, 14.0, 19.0)]
        ak.punched(K, w, L2, H_WING, DARKR, ops, GLASS, depth=0.15, mullion=2.0, frame=MUL, sill=SILVER)
    # wing below L2
    for w in wl:
        if not wing(w):
            continue
        if is_(w, 13.7, 27.2):                   # orange horizontal cladding [seen]
            with K.tinted(ORANGE):
                w.quad(K, "lo", WHITE, 0, w.L, ZB, 4.6)
                for z in (1.0, 1.8, 2.6, 3.4):
                    w.box(K, "md", WHITE, 0, w.L, z, z + 0.08, 0, 0.05)
            w.quad(K, "lo", DARKR, 0, w.L, 4.6, L2)
        elif is_(w, 0.6, 26.9):                  # N face west of the inset: lower window row [seen]
            ops = [(_u(a) - 23.5, _u(b) - 23.5, 0.5, 3.8) for a, b in _PX_LO]
            ops = [o for o in ops if o[0] > 0.2 and o[1] < w.L - 0.2]
            ak.punched(K, w, ZB, L2, DARKR, ops, GLASS, depth=0.15, mullion=2.0, frame=MUL, sill=SILVER)
        elif is_(w, 24.3, 5.7):                  # E face lower: one window + low dark enclosure [seen]
            ak.punched(K, w, ZB, L2, DARKR, [(8.0, 9.4, 3.0, 4.0)], GLASS, depth=0.15, frame=MUL, sill=SILVER)
            w.box(K, "md", DARKR, 1.0, 11.0, ZB, 2.6, 0.0, 2.0)
        elif is_(w, 13.8, 18.8):                 # NE recess back wall: dock overhead door [seen]
            flat(K, w, ZB, L2, DARKR, [(2.5, 6.0, 0, 3.6)])
            ak.entrance(K, w, 2.5, 6.0, z=0, doors=1, leaf=3.3, head=3.6, top=3.6, recess=0.1,
                        glass=DOOR, frame=MUL)
        elif is_(w, 3.5, 27.1) or is_(w, 0.6, 25.0):   # N inset side walls, glazed [inferred]
            glazed_inset_side(K, w)
        elif is_(w, 3.5, 25.0):                  # N inset back wall: MAIN ENTRANCE [seen, doors inferred]
            flat(K, w, ZB, L2, DARKR, [(0, w.L, 0, 3.6)])
            ak.entrance(K, w, 0.0, w.L, z=0.0, doors=2, leaf=0.95, head=2.4, top=3.6, recess=0.15,
                        glass=GLASS, frame=MUL, wall=DARKR, stone=(SILVER, (0.8, 0.8, 0.8)), opener=(2.65, 0.8))
        else:
            flat(K, w, ZB, L2, DARKR)

    # roofs (no visible parapet) and the north-facing steps between the strips
    K.poly("lo", ROOF, HI[9:], H_WING)
    K.poly("lo", ROOF, HI[:2] + HI[5:10] + HI[14:], H_MID)
    K.poly("lo", ROOF, HI[1:6], H_S)
    for a, b, z0, z1 in ((HI[9], HI[14], H_WING, H_MID), (HI[5], HI[1], H_MID, H_S)):
        w = ak.walls([a, b])[0]
        w.quad(K, "lo", SILVER, 0, w.L, z0, z1)
    # soffits over the NE recess and the N inset
    K.poly("lo", DARKR, [(24.2, 18.8), (24.1, 27.3), (13.7, 27.2), (13.8, 18.8)], L2, up=False)
    K.poly("lo", DARKR, [(3.5, 25.0), (3.5, 27.1), (0.6, 26.9), (0.6, 25.0)], L2, up=False)
    # rooftop unit on the middle strip, east end [seen, satellite]; height [lidar]
    ak.prism(K, mk.rect(41.0, -13.6, 14.0, 9.6, 0.0), H_MID, HEIGHT, MECH, ROOF, tag="hi")
    return K


# Eye-level cameras per entrance, 1.7 m high.
_in = ak.walls(mk.ring(LO))[16]                                            # inset back wall, faces N
CAMERAS = {
    "ent_N": ((_in.p(0.9, 11.0, 1.7), _in.p(1.45, 0, 1.6), 24.0), (1024, 640)),
    "ent_NE_dock": (((37.0, 23.5, 1.7), (13.8, 23.0, 1.6), 24.0), (1024, 640)),
    "ent_storage_N": (((35.0, 14.5, 1.7), (30.4, 3.3, 1.8), 24.0), (1024, 640)),
}
VIEWS = {}


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 35.0, 28.0), (800, 520)), **CAMERAS}      # from the NNE: the entrance and E faces
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Taylor Family High Density Library", storeys=2,
                  footprint="plan F02 outer ring (OSM way/307470170 is ODbL, used for the origin)",
                  notes="Spy Hill campus. No free-licence photos found; massing from view-only photos, satellite and LiDAR.")


if __name__ == "__main__":
    main()
