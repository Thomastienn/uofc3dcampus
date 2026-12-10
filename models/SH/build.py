"""SH (Scurfield Hall) exterior on archkit (models/_tools/REMODEL.md). Frame and evidence: refpack/REFS.md.

Scurfield Hall (1985, Haskayne School of Business): 4-storey rectangular slab 77.9 x 47.6 m, long axis
29.6 deg from +X. Cream precast pilasters every 12 m, ribbon windows over cream spandrels, glazed gable
skylight over a full-length atrium, parapet. A one-storey charcoal entrance annex on the SE face (2023,
with Mathison Hall). Footprint: OSM way/4973048 (main rectangle + annex). z = 0 is floor 01 (plaza level,
= LiDAR datum + ~2.0 m); main roof 18.1 [lidar]; annex roof 5.3 [lidar 7.3-7.4 above datum, SV 2026].
Entrances (OSM nodes in the model frame, osm_doors.py; node ids not looked up on Overpass):
  main     annex front u 15.2 (17.49,-15.35) [seen SV 2026: charcoal panel, two doors, transom, black fascia]
  annex 2  annex front u 23.7 (24.82,-11.02): NO DOOR, continuous curtain glazing [seen SV 2026 sv_annex_right]
  NE end   (27.97, 37.12) u 32.9 [position OSM; double dark doors, dark canopy, no steps seen SV 2026 sv_ne]
  SW end   double door (-39.6,-1.7) u 15.1, wheelchair, level 0 [OSM; recessed bay under the level-2 link
           (BR_EDT_SH), glass doors seen SV 2026 sv_swS; leaf count inferred]
  SW stair door (-43.9, 6.0) u 6.3, level 0 [OSM; dark leaf under a small dark canopy seen SV 2026 sv_swS]
  SE exit  node (-20.3,-31.8) is 3.2 m off the wall; door put on the wall at u 1.7 [inferred]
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
REFS = 4                         # ref1-3 SE face (portal since removed), ref4 aerial ~2007
CAMERAS = {}
VIEWS = {}
LO_MERGE = {"cf_glass_spandrel": "cf_glass_blue", "cf_mullion_black": "cf_glass_blue",
            "cf_trim_dark": "cf_glass_blue", "cf_glass_skylight": "cf_glass_blue",
            "cf_concrete_grey": "cf_precast_cream", "cf_glass_dark": "cf_glass_blue"}

# -------------------------------------------------------------------- BUILD ----
CREAM, GLASS, CLEAR = "cf_precast_cream", "cf_glass_blue", "cf_glass_dark"
MUL, DARK, CONC, ROOF = "cf_mullion_black", "cf_trim_dark", "cf_concrete_grey", "cf_roof_white"
C = (-1.35, 10.05)               # OSM rectangle centre; LEN x WID along ANG [OSM]
ANG, LEN, WID = 29.6, 77.9, 47.6
AX = (math.cos(math.radians(ANG)), math.sin(math.radians(ANG)))
BX = (-AX[1], AX[0])             # across, toward NW
Z_ROOF, PAR = 18.1, 0.6          # [lidar] flat roof 20.1 above datum; floor 01 = datum + 2.0
TOP = Z_ROOF + PAR               # parapet top [seen ref1/ref4 parapet band; height inferred]
Z_GL = 3.3                       # ground glazing head [seen ref1]
Z_ANX, Z_FASCIA = 5.3, 3.8       # annex roof / fascia underside [seen SV 2026; lidar]
# Glass ribbons (sill, head): old ref1 bands (2.4 glass / 1.4 cream above 5.3) stretched x1.155 to the LiDAR roof
RIB = [(5.65, 8.07), (9.69, 12.46), (14.08, 16.85)]
RIDGE = Z_ROOF + 4.2             # skylight ridge [lidar 24.3 above datum]
ANNEX = [(-1.04, -17.07), (4.39, -23.0), (29.14, -8.19), (28.58, -7.34), (25.15, -2.14)]  # OSM annex, CCW
B_FRONT = (4.39, -23.0)


def L(u, v, z):
    """Local (u along the long axis from the centre, v toward NW) -> model xyz."""
    return (C[0] + AX[0] * u + BX[0] * v, C[1] + AX[1] * u + BX[1] * v, z)


def cut(u0, u1, holes):
    """Sub-ranges of u0..u1 outside the (a, b) holes."""
    out, a = [], u0
    for h0, h1 in sorted(holes):
        if h0 > a:
            out.append((a, min(h0, u1)))
        a = max(a, h1)
    return out + ([(a, u1)] if a < u1 else [])


def ground(K, w, glazed, holes, skip=()):
    """Ground storey z 0..Z_GL: curtain glazing over `glazed`, cream elsewhere, both cut at entrance holes."""
    for a, b in cut(0.0, w.L, list(holes) + list(skip)):
        for g0, g1 in glazed:
            if min(b, g1) > max(a, g0):
                ak.curtain(K, w, 0.0, Z_GL, GLASS, MUL, max(a, g0), min(b, g1), mullion=3.0)
        for c, d in cut(a, b, glazed):
            w.quad(K, "lo", CREAM, c, d, 0.0, Z_GL)


def round_piers(K, w, us, z0, z1, r=0.65):
    """Half-round pilasters: 10-sided columns centred on the wall plane [seen SV 2026: round, not flat]."""
    for u in us:
        ak.cylinder(K, w.p(u, 0, 0)[:2], r, z0, z1, CREAM, n=10, tag="md")


def storeys(K, w, z0, u0, u1, bands):
    """Cream spandrel wall z0..TOP with ribbon openings (a, b) x RIB."""
    op = [(a, b, s, h) for a, b in bands for s, h in RIB]
    ak.punched(K, w, z0, TOP, CREAM, op, CLEAR, depth=0.25, mullion=3.0, frame=MUL, sill=CONC, u0=u0, u1=u1)   # dark ribbon glass [seen SV 2026]


def door(K, w, u0, u1, **kw):
    """Entrance hole u0..u1 x 0..Z_GL (top at the ground glazing head)."""
    ak.entrance(K, w, u0, u1, z=0.0, head=2.3, top=Z_GL, glass=CLEAR, frame=MUL, wall=MUL, stone=CONC, transom=(0.3, 0.3, 0.35), **kw)


def long_face(K, w, holes=(), annex=None):
    """SE/NW face: glazed ground, spandrel + three ribbon bands; the annex (ua, ub) hides the foot of SE."""
    L_ = w.L
    if annex:
        ua, ub = annex
        ground(K, w, [(0.3, ua), (ub, L_ - 0.3)], holes, skip=[(ua, ub)])
        for a, b, z0 in ((0.0, ua, Z_GL), (ua, ub, Z_ANX), (ub, L_, Z_GL)):
            storeys(K, w, z0, a, b, [(max(a, 0.3), min(b, L_ - 0.3))])
    else:                                                     # NW: small dark punched ground windows, not curtain [seen SV 2026 sv_nwA]
        pil = [8.9 + 12 * k for k in range(6)]
        wins = [(c - 0.7, c + 0.7, 0.9, 2.7) for c in (1.5 + 3.0 * k for k in range(26)) if all(abs(c - p) > 1.5 for p in pil)]
        ak.punched(K, w, 0.0, Z_GL, CREAM, wins, CLEAR, depth=0.25, mullion=3.0, frame=MUL, sill=CONC, u0=0.0, u1=L_)
        storeys(K, w, Z_GL, 0.0, L_, [(0.3, L_ - 0.3)])


def short_face(K, w, holes, narrow=False, mid=None):
    """NE/SW face: solid precast; ribbons and ground glazing only in the 8 m end bays [seen aerial, vo_uc_hero].
    narrow: the u 0-8 bay has tall narrow single-pane dark windows instead of ribbons [seen SV 2026 sv_sw]."""
    L_ = w.L
    if mid:                                                   # NE: ribbons above the door bay + end-bay stack, ground window left of the door [seen sv_ne; u approx]
        ground(K, w, [(0.3, 8.0), (24.0, 26.0)], holes)
        storeys(K, w, Z_GL, 0.0, L_, [(0.3, 8.0), mid])
        return
    if not narrow:
        ground(K, w, [(0.3, 8.0), (L_ - 8.0, L_ - 0.3)], holes)
        storeys(K, w, Z_GL, 0.0, L_, [(0.3, 8.0), (L_ - 8.0, L_ - 0.3)])
        return
    ground(K, w, [(L_ - 8.0, L_ - 0.3)], holes)
    op = [(c - 0.55, c + 0.55, s, h) for c in (2.0, 5.0) for s, h in RIB] + [(L_ - 8.0, L_ - 0.3, s, h) for s, h in RIB]
    ak.punched(K, w, Z_GL, TOP, CREAM, op, CLEAR, depth=0.25, mullion=3.0, frame=MUL, sill=CONC, u0=0.0, u1=L_)


def annex(K, se):
    """One-storey charcoal entrance annex [seen SV 2026]: charcoal panel, two entrances, grey glazing, fascia."""
    ring = [p for p in ANNEX]
    ws = ak.walls(ring)[:4]                                  # the 5th wall is SE's own face
    for w in (ws[0], ws[2], ws[3]):
        w.quad(K, "lo", DARK, 0, w.L, 0.0, Z_ANX)
    f = ws[1]
    f.quad(K, "lo", DARK, 0, 13.3, 0.0, Z_FASCIA)             # charcoal panel left of the main doors
    ak.entrance(K, f, 13.3, 17.1, z=0.0, doors=2, leaf=1.0, at=15.2, head=2.4, top=Z_FASCIA, recess=0.4, glass=CLEAR,
                frame=MUL, wall=DARK, stone=CONC, transom=(0.3, 0.3, 0.35), opener=(17.6, 0.8))
    ak.curtain(K, f, 0.0, Z_FASCIA, GLASS, MUL, 17.1, 22.4, mullion=1.5, transoms=[2.4])
    ak.curtain(K, f, 0.0, Z_FASCIA, GLASS, MUL, 22.4, f.L, mullion=1.5, transoms=[2.4])   # no second door [seen sv_annex_right]
    f.quad(K, "lo", DARK, 0, f.L, Z_FASCIA, Z_ANX)           # fascia, top level with the first spandrel top
    f.box(K, "md", DARK, 0, f.L, Z_FASCIA, Z_ANX, 0.0, 0.45)   # deep overhanging fascia [seen sv_main, sv_annex_right]
    K.poly("lo", ROOF, ring, Z_ANX)
    for w in (ws[0], ws[3]):                                  # coping on the roof edge
        w.box(K, "hi", CONC, 0, w.L, Z_ANX, Z_ANX + 0.08, 0.0, 0.1)


def skylight(K):
    """Glazed gable over the atrium, full length, v -1.0..12.0, ridge at v 5.5 [lidar transect; plan holes]."""
    h = LEN / 2 - 0.3
    a0, a1, mid = -1.0, 12.0, 5.5
    zc = Z_ROOF + 0.4
    ak.prism(K, [L(-h, a0, 0)[:2], L(h, a0, 0)[:2], L(h, a1, 0)[:2], L(-h, a1, 0)[:2]], Z_ROOF, zc, DARK, None)
    K.face("lo", "cf_glass_skylight", [L(-h, a0, zc), L(h, a0, zc), L(h, mid, RIDGE), L(-h, mid, RIDGE)], (-BX[0], -BX[1], 1))
    K.face("lo", "cf_glass_skylight", [L(h, a1, zc), L(-h, a1, zc), L(-h, mid, RIDGE), L(h, mid, RIDGE)], (BX[0], BX[1], 1))
    for u, s in ((-h, -1), (h, 1)):                           # end gables [inferred metal]
        K.face("lo", DARK, [L(u, a0 if s < 0 else a1, zc), L(u, a1 if s < 0 else a0, zc), L(u, mid, RIDGE)], (AX[0] * s, AX[1] * s, 0))
    n = int(2 * h // 3.0)
    for k in range(n + 1):                                    # glazing bars up each slope [inferred pitch 3 m]
        u = -h + k * 2 * h / n
        ak.rod(K, "hi", MUL, L(u, a0, zc + 0.02), L(u, mid, RIDGE + 0.02), 0.04)
        ak.rod(K, "hi", MUL, L(u, a1, zc + 0.02), L(u, mid, RIDGE + 0.02), 0.04)
    for z0 in (RIDGE - 0.04,):
        ak.rod(K, "hi", MUL, L(-h, mid, z0 + 0.08), L(h, mid, z0 + 0.08), 0.05)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.72, 0.72, 0.69)      # warm grey-beige precast [seen SV 2026 all faces]
    R = mk.rect(C[0], C[1], LEN, WID, ANG)                    # walls: 0 SE, 1 NE, 2 NW, 3 SW
    se, ne, nw, sw = ak.walls(R)
    ua = (ANNEX[0][0] - se.a[0]) * se.t[0] + (ANNEX[0][1] - se.a[1]) * se.t[1]
    ub = (ANNEX[4][0] - se.a[0]) * se.t[0] + (ANNEX[4][1] - se.a[1]) * se.t[1]
    ua, ub = sorted((ua, ub))

    long_face(K, se, holes=[(1.0, 2.6)], annex=(ua, ub))
    long_face(K, nw)
    short_face(K, ne, [(31.7, 34.1)], mid=(28.0, 37.5))
    short_face(K, sw, [(5.4, 7.2), (13.9, 16.3)], narrow=True)
    door(K, se, 1.0, 2.6, doors=1, leaf=0.9, recess=0.12)     # SE exit [inferred]
    door(K, ne, 31.7, 34.1, doors=2, leaf=0.95, recess=0.3,   # NE end [seen SV 2026 sv_ne: dark double doors, small dark canopy]
         canopy=dict(out=1.4, z=Z_GL, thick=0.25, fascia=0.3, mat=DARK))
    # ramp handrail beside the door [seen sv_ne; geometry inferred]
    ak.rod(K, "hi", MUL, ne.p(29.4, 0.9, 0.95), ne.p(26.0, 0.9, 0.75), 0.022)
    for u, h in ((29.4, 0.95), (27.7, 0.85), (26.0, 0.75)):
        ak.rod(K, "hi", MUL, ne.p(u, 0.9, 0.0), ne.p(u, 0.9, h), 0.02)
    door(K, sw, 5.4, 7.2, doors=1, leaf=0.9, recess=0.3,      # stair door [seen SV 2026 sv_swS: dark leaf, small dark canopy]
         canopy=dict(out=1.1, z=Z_GL, thick=0.2, fascia=0.25, mat=DARK))
    door(K, sw, 13.9, 16.3, doors=2, leaf=0.95, recess=0.3, opener=(16.8, 0.8))   # wheelchair double door [seen: under link]

    bay = [8.9 + 12 * k for k in range(6)]                    # pilasters every 12 m [plan notches, seen ref1]
    round_piers(K, nw, bay, 0.0, TOP - 0.1)
    for u in bay:
        round_piers(K, se, [u], Z_ANX if ua < u < ub else 0.0, TOP - 0.1)
    for w in (ne, sw):
        round_piers(K, w, [11.9, 23.8, 35.7], 0.0, TOP - 0.1)

    ak.parapet(K, R, Z_ROOF, PAR, CREAM, CONC, ROOF, t=0.3)
    skylight(K)
    annex(K, se)
    return K


# ref4 (aerial crop, 768x468, ~2007, before the annex): roof corners S E W N at the parapet top, ground S E W.
def _corners(z):
    h, w = LEN / 2, WID / 2
    return [L(u, v, z) for u, v in ((-h, -w), (h, -w), (h, w), (-h, w))]   # S, E, N, W


_S, _E, _N, _W = _corners(TOP)
_Sg, _Eg, _Ng, _Wg = _corners(0.0)
CAMERAS["ref4_aerial"] = (mk.fit_camera(
    [_S, _Sg, _E, _Eg, _W, _N, _Wg],
    [(317, 298), (327, 362), (578, 213), (568, 260), (171, 193), (432, 102), (178, 250)], (768, 468)), (768, 468))


def _eye(w, u, du, out, lens=24.0):
    return ((w.p(u + du, out, 1.7), w.p(u, 0, 1.6), lens), (1024, 640))


_ws = ak.walls(ANNEX)
_R = ak.walls(mk.rect(C[0], C[1], LEN, WID, ANG))
CAMERAS["ent_main"] = _eye(_ws[1], 15.2, 3.0, 12.0)           # annex front, main doors
CAMERAS["ent_ne"] = _eye(_R[1], 32.9, 3.0, 11.0)
CAMERAS["ent_sw"] = _eye(_R[3], 11.0, 3.0, 12.0)              # stair door + wheelchair double door
CAMERAS["ent_exit"] = _eye(_R[0], 1.8, 3.0, 9.0)


def _sv(lat, lon, heading, vfov, z=2.5):
    """Street View (view only; Google, UC Geospatial, May 2026) pano `@lat,lon,..a,<y>y,<heading>h,90t` -> 768 x 346.
    The URL's y is NOT the shot's vertical fov here: matched by eye, vfov = ~1.4 x the URL y (45 -> 62, 60 -> 80)."""
    la, lo = O["centroid_latlon"]
    return ak.sv_cam((lon - lo) * 111320 * math.cos(math.radians(la)), (lat - la) * 110540, z, heading, 0, vfov, (768, 346))


VIEWS.update({"sv_main": _sv(51.0769888, -114.1243887, 330, 62), "sv_annex_right": _sv(51.0769888, -114.1243887, 350, 62),
              "sv_ne": _sv(51.0776822, -114.1240655, 240, 80), "sv_nwA": _sv(51.0779352, -114.1242576, 180, 80)})


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Scurfield Hall",
                  storeys=4, notes="z=0 floor 01; roof/annex heights LiDAR; see refpack/REFS.md")


if __name__ == "__main__":
    main()
