"""BI exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BI/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: BI.blend, BI.glb (hi), BI_md.glb, BI_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/
CAMERAS = {}                     # committable photos
VIEWS = {}                       # view-only photos (renders/view_only/, only with MK_CAMS)
CREAM, GLASS, FRAME = "cf_precast_cream", "cf_glass_dark", "cf_mullion_black"
PAVERS, PH_ROOF, PH_WALL = "cf_pavement", "cf_roof_grey", "cf_ribbed_dark"
MECH, DOME = "cf_rooftop_mech", "cf_glass_skylight"
LO_MERGE = {PH_ROOF: PAVERS, PH_WALL: GLASS, FRAME: GLASS, MECH: CREAM, DOME: GLASS}

# -------------------------------------------------------------------- BUILD ----
# Biological Sciences (1972, D.S. Stevens & Partners): beige concrete lab block, 5 storeys of
# recessed strip windows between deep spandrels, full-height piers, a tall blank fascia, four
# solid stair towers on the corners and a dark ribbed-metal penthouse. See refpack/REFS.md.
#
# Plan frame (a, b): a along the long axis (29.55 deg north of east, the floor-plan wall lines),
# b across it, centred on the plan-03 rectangle, shifted (-0.53, +0.59) m onto OSM [plan].
ANG = math.radians(29.55)
SHIFT = (4.87, 0.59)             # plan rectangle centre in the plan (u, v) frame + the OSM shift
A, B, AR, BR = 37.9, 30.3, 34.3, 20.0   # half length/width; short faces step in to AR where |b| > BR [plan]

# Heights. z = 0 = floor 01 = NE grade + 0.1 (1109.89 m asl; floor_levels: NE doors at grade).
# NRCan LiDAR (datum 1106.69): S-corner grade -3.3, NE/NW grade -0.1, roof 23.4, coping edge ~23.9,
# stair towers 26.9, penthouse roof 28.1, its four stacks 30.6 [lidar].
STOREY = 4.1                     # 5 rows over the NE grade, fascia ~1.1 storeys [Street View 2026, lidar]
ZB = -3.4                        # wall base, just under the S-corner grade
ZR, ZC = 23.4, 24.0              # roof, coping top
ZPIER, ZT, ZP, ZS = 24.4, 26.9, 28.1, 30.6
ROWS = [(k * STOREY + 0.8, k * STOREY + 3.15) for k in range(5)]   # floors 01-05 strip windows
B1ROW = (-2.5, -0.6)             # B1 windows on the downhill SE/SW faces [aerial, Street View]
PW, PD = 1.6, 0.9                # pier width and projection [plan bumps, drone]
# pier centres along each face (a for the long faces, b for the short ones) [plan 03]
P_LONG = [-21.0, -9.95, 1.0, 11.95, 23.05]
P_NE = [-19.1, -8.5, -4.9, 4.2, 7.9, 19.1]
P_SW = [-19.1, -7.9, -4.3, 4.7, 8.4, 19.1]
TOWER = [(28.8, 27.8), (28.2, 30.08), (28.8, 32.36), (36.25, 32.36), (36.9, 30.08), (36.25, 27.8)]  # [plan P1]

WALL_T = (0.88, 0.85, 0.78)      # warm beige/cream concrete [seen sv Jun-Jul 2026; was slightly pink]
PH_T = (0.95, 0.93, 0.72)        # olive-brown penthouse cladding [drone]


def xy(a, b):
    """Plan (a, b) -> model frame."""
    u, v = a + SHIFT[0], b + SHIFT[1]
    return (u * math.cos(ANG) - v * math.sin(ANG), u * math.sin(ANG) + v * math.cos(ANG))


def ring_ab(pts):
    return [xy(a, b) for a, b in pts]


def bays(lo, hi, piers, margin=0.4):
    """Window spans between the wall ends lo..hi and the piers (centres) inside it."""
    edges = [lo] + [e for p in sorted(piers) if lo < p < hi for e in (p - PW / 2, p + PW / 2)] + [hi]
    return [(s + margin, e - margin) for s, e in zip(edges[::2], edges[1::2]) if e - s > 2 * margin + 0.5]


def facade(K, w, spans, rows, extra=(), u0=0.0, u1=None, z0=ZB, z1=ZC):
    """Strip windows in every span x row plus extra openings, recessed 0.35 m; mullions ~1.2 m (hi)."""
    ops = [(s, e, a, b) for a, b in rows for s, e in spans] + list(extra)
    ak.punched(K, w, z0, z1, CREAM, ops, GLASS, depth=0.35, mullion=1.2, frame=FRAME, u0=u0, u1=u1, mtag="hi")


def entrance(K, w, u0, u1, **kw):
    """Glazed double door, sidelights, recess 0.35 m in the facade's own materials."""
    ak.entrance(K, w, u0, u1, doors=2, glass=GLASS, frame=FRAME, wall=CREAM, stone=(CREAM, (0.7, 0.7, 0.7)),
                recess=0.35, **kw)


def build():
    K = ak.Kit()
    K.tint[CREAM] = WALL_T
    K.tint[PH_WALL] = PH_T
    body = ring_ab([(-AR, -B), (AR, -B), (AR, -BR), (A, -BR), (A, BR), (AR, BR), (AR, B), (-AR, B),
                    (-AR, BR), (-A, BR), (-A, -BR), (-AR, -BR)])
    w = ak.walls(body)
    tw = 28.25                                        # tower edge on the long faces (|a|)
    six = [B1ROW] + ROWS
    # long faces: SE (w0, runs a = -AR..AR) and NW (w6, a = AR..-AR); towers cover the ends.
    # SE B1 row only on the downhill SW half (grade rises 3 m to the E corner) [lidar]
    se = [(s + AR, e + AR) for s, e in bays(-tw, tw, P_LONG)]
    # SE B1 entrance [OSM node a -23.9, plan frame; level 0]: replaces the B1 window of the first bay
    # (u 6.45..12.1), floor at the local grade -2.8 [lidar, interpolated]; look [seen sv Jun 2026]: recessed dark glazed door, spandrel overhang, no step
    h0, h1, zf = se[0][0], se[0][1], -2.8
    facade(K, w[0], se, ROWS, u0=AR - tw, u1=AR + tw, z0=0.0)
    b1 = [(s, e, *B1ROW) for s, e in se[1:] if s < AR + 5]
    facade(K, w[0], [], [], b1, u0=h1, u1=AR + tw, z1=0.0)
    facade(K, w[0], [], [], u0=AR - tw, u1=h0, z1=0.0)
    facade(K, w[0], [], [], u0=h0, u1=h1, z1=zf)
    facade(K, w[0], [], [], u0=h0, u1=h1, z0=-0.6, z1=0.0)
    entrance(K, w[0], h0, h1, z=zf, at=AR - 23.9, head=-0.65, top=-0.6)
    # low concrete retaining/seat block ~0.5 m high in front of the door [seen sv Jun 2026]
    ak.prism(K, [w[0].p(u, o, 0)[:2] for u, o in ((h0 - 0.8, 1.0), (h1 + 0.8, 1.0), (h1 + 0.8, 1.5), (h0 - 0.8, 1.5))],
             zf, zf + 0.5, CREAM, CREAM)
    facade(K, w[6], [(AR - e, AR - s) for s, e in bays(-tw, tw, P_LONG)], ROWS, u0=AR - tw, u1=AR + tw)
    ak.piers(K, w[0], [p + AR for p in P_LONG], PW, ZB, ZPIER, PD, CREAM, tag="lo")
    ak.piers(K, w[6], [AR - p for p in P_LONG], PW, ZB, ZPIER, PD, CREAM, tag="lo")
    # short faces: NE (w3, b = -BR..BR) and SW (w9, b = BR..-BR)
    facade(K, w[3], [(s + BR, e + BR) for s, e in bays(-BR, BR, P_NE)], ROWS)
    facade(K, w[9], [(BR - e, BR - s) for s, e in bays(-BR, BR, P_SW)], six)
    ak.piers(K, w[3], [p + BR for p in P_NE], PW, ZB, ZPIER, PD, CREAM, tag="lo")
    ak.piers(K, w[9], [BR - p for p in P_SW], PW, ZB, ZPIER, PD, CREAM, tag="lo")
    # recessed corner bays (7.8 m visible up to the tower): one wide window per floor [Street View]
    vis = 27.8 - BR
    win, far = [(1.6, vis - 1.0)], [(B - 27.8 + 1.0, B - BR - 1.6)]
    facade(K, w[1], far, ROWS, u0=B - 27.8)
    # NE entrance [OSM node at u 2.8 on this face, level 1; glazed bay [seen sv Jul 2026, low res]; double door, transom, canopy [inferred]:
    # double door + sidelights under the transom, hole u 1.6..6.8 x 0..3.15 under the old canopy
    d0, d1 = 1.6, vis - 1.0
    facade(K, w[5], win, ROWS[1:], u1=vis, z0=3.15)
    facade(K, w[5], [], [], u0=0.0, u1=d0, z1=3.15)
    facade(K, w[5], [], [], u0=d1, u1=vis, z1=3.15)
    facade(K, w[5], [], [], u0=d0, u1=d1, z1=0.0)
    entrance(K, w[5], d0, d1, z=0.0, at=3.0, head=2.4, top=3.15,
             canopy=dict(out=1.4, z=3.6, thick=0.45, u=(0.6, vis), mat=CREAM))
    # low stepped concrete wall ~1 m high in front of the bay [seen sv Jul 2026]
    ak.prism(K, [w[5].p(u, o, 0)[:2] for u, o in ((d0, 2.2), (d1, 2.2), (d1, 2.7), (d0, 2.7))], 0.0, 1.0, CREAM, CREAM)
    facade(K, w[7], far, six, u0=B - 27.8)
    # SW corner bay: B1 narrow single dark door at the S tower foot, ~1 m wide, floor at grade -3.0 [seen sv Jul 2026]
    e0, e1, zg = vis - 2.1, vis - 0.8, -3.0
    facade(K, w[11], win, ROWS, u1=vis, z0=0.0)
    facade(K, w[11], [], [], [(win[0][0], e0 - 0.5, *B1ROW)], u1=e0, z1=0.0)
    facade(K, w[11], [], [], u0=e1, u1=vis, z1=0.0)
    facade(K, w[11], [], [], u0=e0, u1=e1, z1=zg)
    facade(K, w[11], [], [], u0=e0, u1=e1, z0=-0.6, z1=0.0)
    ak.entrance(K, w[11], e0, e1, z=zg, doors=1, leaf=0.8, at=(e0 + e1) / 2, head=-0.65, top=-0.6, glass=GLASS,
                frame=FRAME, wall=CREAM, stone=(CREAM, (0.7, 0.7, 0.7)), recess=0.35)
    for i in (2, 4, 8, 10):                           # short blank returns at the steps
        w[i].quad(K, "lo", CREAM, 0, w[i].L, ZB, ZC)
    ak.parapet(K, body, ZR, ZC - ZR, CREAM, CREAM, PAVERS, t=0.35)
    # corner stair towers: solid concrete, chamfered ends, two dome skylights each [drone, plan P1]
    for sa in (-1, 1):
        for sb in (-1, 1):
            t = [(sa * a, sb * b) for a, b in TOWER]
            ak.prism(K, ring_ab(t if sa * sb > 0 else t[::-1]), ZB, ZT, CREAM, CREAM)
            for a in (30.6, 34.4):
                c = xy(sa * a, sb * 30.08)
                ak.prism(K, ak.circle(c, 0.85, 10), ZT, ZT + 0.15, MECH, MECH, tag="hi")
                ak.dome(K, c, 0.75, ZT + 0.15, 0.5, DOME, n=10, steps=2, tag="hi")
    # penthouse (plan P1): dark olive ribbed metal, light grey roof [plan, drone, lidar]
    ph = ring_ab([(-19.9, -15.0), (11.15, -15.0), (11.15, 14.56), (-19.9, 14.56)])
    ak.prism(K, ph, ZR, ZP, PH_WALL, None)
    ak.parapet(K, ph, ZP - 0.5, 0.5, PH_WALL, MECH, PH_ROOF, t=0.25)
    # four exhaust stacks on the penthouse sides, ribbed metal [lidar centres, drone]
    for cx, cy in ((-1.5, 12.5), (15.7, 8.5), (-12.7, -7.5), (1.7, -13.0)):
        ak.prism(K, mk.rect(cx, cy, 3.0, 3.4, math.degrees(ANG)), ZR, ZS, PH_WALL, MECH, tag="hi")

    # rooftop: silver duct runs off the penthouse NE and SW walls, small units [Esri, drone]
    def duct(a0, a1, b0, b1, z=ZR + 0.3):
        ak.prism(K, ring_ab([(a0, b0), (a1, b0), (a1, b1), (a0, b1)]), z, z + 0.7, MECH, MECH, tag="hi")
    for b in (-11.0, -5.0, 3.0, 9.0):
        duct(11.0, 26.0, b - 0.35, b + 0.35)
    duct(20.0, 20.7, -14.0, 12.0, ZR + 1.05)
    duct(-27.0, -19.75, -12.35, -11.65)
    duct(-27.7, -27.0, -18.0, 12.0)
    duct(-19.9, -9.0, -21.0, -20.3)
    duct(-9.7, -9.0, -20.3, -15.2)
    for a, b, s in ((-6.0, 22.0, 2.4), (6.0, 22.0, 1.6), (-26.0, 20.0, 1.8), (28.0, -20.0, 2.0),
                    (-6.0, -6.0, 3.0), (2.0, 6.0, 2.0)):
        z0 = ZP if abs(b) < 14.5 and -19.9 < a < 11.15 else ZR
        ak.prism(K, mk.rect(*xy(a, b), s, s * 0.7, math.degrees(ANG)), z0, z0 + 1.2, MECH, MECH, tag="hi")
    return K


def _pull_in(fit, dist=1800.0):
    """Near-orthographic fit lands past clip_end: slide the camera along its axis, scale the lens."""
    loc, tgt = np.array(fit["loc"]), np.array(fit["target"])
    fwd = (tgt - loc) / np.linalg.norm(tgt - loc)
    d0 = float(-loc @ fwd)
    return {**fit, "loc": (loc + fwd * (d0 - dist)).tolist(), "target": (tgt + fwd * (d0 - dist)).tolist(),
            "lens": fit["lens"] * dist / d0}


# ref1: crop of the Commons campus aerial (high, from the SSW). Points: outer tower corners W/N/E
# at the tower tops, S at the coping, S/W/E at grade (old pixel picks, LiDAR heights).
_W, _N, _E, _S = (-45.0, 10.6), (22.4, 48.9), (52.7, -5.1), (-13.9, -42.9)
CAMERAS["ref1_qyd_aerial"] = (_pull_in(mk.fit_camera(
    [(*_W, ZT), (*_N, ZT), (*_E, ZT), (*_S, ZC), (*_S, -3.3), (*_W, -3.1), (*_E, -0.4)],
    [(55, 75), (157, 50), (238, 102), (128, 123), (133, 177), (60, 125), (230, 148)],
    (300, 200), guess=((-600, -1600, 1100), (0, 0, 0), 400))), (300, 200))
# entrance review cameras (eye level, 12 m out); ent_NE doubles as the before/after pair, ent_SE sits at B1 grade
CAMERAS["ent_NE"] = (((*xy(AR + 12.0, BR + 0.5), 1.7), (*xy(AR, BR + 3.0), 1.8), 24.0), (1024, 640))
CAMERAS["ent_SE"] = (((*xy(-26.0, -B - 12.0), -1.1), (*xy(-23.9, -B), -1.9), 24.0), (1024, 640))
# view only: Street View Jul 2026 (UC Geospatial pano on Campus Drive, NE face); ground +0.75
VIEWS["sv_ne1"] = ak.sv_cam(69.4, 35.8, 3.4, 240.4, 6, 90, (1280, 800))  # fitted: 6 pier tops + 2 rows, rms ~2 px
VIEWS["sv_seB1"] = ak.sv_cam(8.4, -53.6, -0.5, 331, 0, 35, (1280, 577))  # Street View Jun 2026, entrance 1; URL in refpack/REFS.md
VIEWS["vo_top"] = (((2.0, 0.0, 700.0), (2.0, 0.01, 0.0), 36.0 * 700 / 110.0), (768, 768))


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Biological Sciences", storeys=6,
                  notes="z 0 = floor 01 (1109.89 m asl); B1 exposed on the SE/SW faces")


if __name__ == "__main__":
    main()
