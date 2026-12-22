"""ST (Science Theatres) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ST/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ST.blend, ST.glb (hi), ST_md.glb, ST_lo.glb, meta.json, renders/.

2026-12-21: facades and roofs redone from the Jun-Jul 2026 Street View spheres and the 2025 / Sep 2026 city
aerials (refpack/REFS.md): finned window bands on the N wing and the E face, the S box as a raked rounded
theatre with slots and service doors, the two-storey link to SS, ribbed fascias, the porch storefront, roof
gutter, skylights and dividers.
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
REFS = 0                         # no free-licence exterior photo exists (refs/SOURCES.md)
CAMERAS = {}
# View-only checks (refs/view_only/, renders/view_only/): UC Geospatial Street View spheres (Jun-Jul 2026), the
# UCalgary drone photo (2020, from the E) and a top view for the city aerials.
def eye(w, u, out, du=0.0, g=0.0):
    """Eye-level (1.7 m over the floor g) camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, g + 1.7), w.p(u, 0, g + 1.6), 24.0), (1024, 640))


CAMERAS |= {
    "ent_N": eye(ak.Wall((-8.67, 39.72), (-11.17, 39.16)), 1.4, 5.0, 0.0, g=-3.4),
    "ent_link": eye(ak.Wall((-11.24, 28.9), (-22.05, 28.74)), 9.5, 7.0, -2.0, g=-0.3),
    "ent_E": eye(ak.Wall((20.37, -13.2), (21.61, -12.54)), 0.6, 9.0, 1.0, g=-3.2),
    "ent_S": eye(ak.Wall((7.17, -32.04), (8.56, -31.37)), 0.7, 9.0, -1.0, g=-3.95),
}
VIEWS = {
    # main entrance = E door; Street View @51.0794072,-114.1264176,40y,302h,90t (UC Geospatial, Jun 2026)
    "vo_sv_Edoor": ak.sv_cam(36.8, -23.4, 1.7 - 3.2, 302, 0, 40, (1280, 640)),
    "vo_sv_Sdoor": ak.sv_cam(20.5, -42.1, 1.7 - 3.0, 307, 0, 50, (1280, 640)),   # SV @51.079238,-114.1266497,50y,307h
    "vo_sv_nw140": ak.sv_cam(-19.0, 52.0, 1.7, 140, 5, 60, (1280, 800)),
    "vo_sv_nw110": ak.sv_cam(-19.0, 52.0, 1.7, 110, 10, 90, (1280, 800)),
    # position and heading fitted to the building corners in the picture (the spheres' GPS is 3-6 m off)
    "vo_sv_Sfac": ak.sv_cam(21.2, -46.3, -1.3, 294.9, 0, 80, (1280, 577)),
    "vo_sv_NE": ak.sv_cam(13.4, 65.5, 2.2, 189.9, 0, 50, (1280, 577)),
    "vo_sv_Eface": ak.sv_cam(37.6, -26.0, -1.0, 334.2, 3, 35, (1280, 577)),
    "vo_sv_Eporch": ak.sv_cam(37.6, -26.0, -1.0, 286.2, 3, 45, (1280, 577)),
    "vo_sv_Wwing": ak.sv_cam(-19.0, 50.0, 1.7, 140, 0, 80, (1280, 577)),
    "vo_drone": (((420.0, -5.0, 146.0), (-5.0, 11.7, 4.0), 125.0), (950, 400)),
    "vo_top": (((-15.0, 0.0, 700.0), (-15.0, 0.01, 0.0), 300.0), (768, 768)),
}
LO_MERGE = {"cf_metal_dark": "cf_glass_dark", "cf_ribbed_dark": "cf_glass_dark", "cf_mullion_black": "cf_glass_dark",
            "cf_glass_skylight": "cf_glass_dark", "cf_concrete_grey": "cf_roof_gravel"}

# -------------------------------------------------------------------- BUILD ----
# Science Theatres (1970): a podium of lecture rooms with two raked theatre lobes rising out of it, a small
# raked theatre in the N wing and another at the S entrance (the S box). z = 0 = floor 01 = the elevated
# walkway from MS (1110.7 m ASL, data/terrain.json base). Heights: NRCan HRDEM LiDAR (z = height over its
# datum - 4.6), roof plan: City of Calgary aerials 2025 and Sep 2026, facades: Street View Jun-Jul 2026.
# Floor 01 oversails floor B1 on the E and N [plan B1, seen]; grade is 3-5 m under it, so walls run down to ZB.
ZB = -5.5                        # wall foot, under the lowest grade (W service road)
RP, PT = 4.9, 5.4                # podium roof / parapet top [lidar]
RN, NT = 3.0, 3.5                # N wing low roof / parapet top [lidar]
UP = 0.6                         # theatre roof upstand
AGG = "cf_aggregate"             # warm grey-tan bush-hammered aggregate concrete [seen SV Jun-Jul 2026]
PALE = "cf_concrete_grey"        # roof membrane of the two small theatres, paver strips [seen aerial 2025-26]
ROOF = "cf_roof_gravel"
GLASS = "cf_glass_dark"
BAR = "cf_mullion_black"
RIB = "cf_ribbed_dark"
STEEL = ("cf_metal_dark", (0.9, 0.95, 1.0))   # grey painted steel door leaves [seen sv_Sdoor Jun 2026]
BROWN = (0.95, 0.8, 0.66)        # dark brown ribbed fascias of the two links [seen sv_Link, sv_Sdoor 2026]
DOOR_E, DOOR_S, PORCH_Z = -3.2, -3.95, -3.9   # door and storefront floors: lidar grade


def lobe_z(x, y):                # both theatre lobes: one plane falling E [lidar fit, rms 0.2 m]
    return 7.83 - 0.047 * x - 0.01 * y


def nwt_z(x, y):                 # N-wing theatre roof, steep fall to the E [lidar fit, rms 0.04 m]
    return 6.0 - 0.46 * x - 0.077 * y


def box_z(x, y):                 # S box roof, falls E and S [lidar, sv_Sfac: top 6.9 at the W end, 4.8 at the E end]
    return 12.9 - 0.277 * x + 0.1165 * y


FP = [tuple(p) for p in O["osm_footprint"]][:-1]
IX = {p: k for k, p in enumerate(FP)}


def seg(a, b):                   # FP[a..b] inclusive
    return FP[IX[a]:IX[b] + 1]


E_FACE = seg((21.83, -7.7), (20.88, 29.27))
PORCH = seg((14.13, -22.96), (14.77, -15.26))
# Points that are not in FP (S of the S box, in the lobes, in the N theatre) are cuts hidden inside a higher part.
PODIUM = (FP[:IX[(8.56, -31.37)] + 1] + [(8.3, -28.8), (9.0, -23.9)]
          + PORCH + [(14.0, -13.5), (20.4, -9.0)] + E_FACE + [(12.6, 27.17), (11.4, 26.5), (-3.2, 27.0), (-3.2, 34.3),
                                                           (-10.4, 32.5), (-11.16, 31.33), (-11.24, 28.9)])
NLOW = seg((9.66, 30.6), (-6.14, 40.3))                      # low N wing: three faces with the window band
NROOF = NLOW + [(-5.4, 39.0), (-5.4, 33.6), (-3.4, 33.6), (-3.4, 28.5), (8.6, 28.5)]
# S box (raked theatre at the S door): OSM outside, 2025 aerial and lidar for the W and N sides, corners rounded
SBOX = [(7.9, -23.1), (7.3, -28.6), (8.56, -31.37), (9.2, -32.4), (9.6, -32.78), (10.0, -32.92), (10.6, -32.8),
        (18.55, -28.28), (19.2, -27.85), (19.45, -27.35), (19.35, -26.85), (18.9, -26.05), (18.19, -24.73),
        (17.65, -23.72), (17.22, -23.32), (16.57, -23.15), (14.13, -22.96), (8.6, -22.6)]
# theatre lobes [aerial 2025 + lidar; exposed corners on the OSM wall]: S lobe, the deep gutter between them, N lobe
LOBES = [(-9.6, -17.6), (-3.0, -16.0), (0.5, -16.2), (7.5, -16.8), (9.8, -16.8), (12.2, -16.2)] \
    + seg((14.77, -15.26), (21.83, -7.7)) \
    + [(21.6, -5.0), (21.0, 1.6), (20.6, 2.6), (19.5, 3.6), (14.7, 4.9), (11.0, 6.2), (9.0, 6.6), (6.5, 6.3), (0.0, 4.7),
       (-0.9, 7.4), (6.0, 9.3), (8.2, 10.2), (9.6, 11.3), (15.7, 16.7), (16.9, 18.1), (16.9, 18.9), (16.6, 19.8)] \
    + seg((12.6, 27.17), (9.66, 30.6)) \
    + [(1.2, 30.5), (-0.8, 30.2), (-2.6, 29.4), (-12.6, 23.1), (-14.6, 22.5), (-18.3, 22.4), (-17.8, 17.0),
       (-17.0, 11.0), (-15.8, 5.0), (-14.4, -1.6), (-12.0, -10.0)]
# N-wing theatre: OSM outside, 2025 aerial for the E end
NWT = seg((-6.14, 40.3), (-11.16, 31.33)) + [(-1.3, 33.95), (-0.55, 34.4), (-0.4, 35.1), (-1.75, 40.35), (-2.3, 40.9), (-3.1, 41.0)]
FINS_E, FINS_N = 2.35, 2.65      # fin pitch [seen sv_Eface, sv_NE; both fitted to the picture]


def key(w):
    return (round(w.a[0], 2), round(w.a[1], 2))


def outside(edges):              # keys of the walls along a run of points (all but the last point)
    return {(round(x, 2), round(y, 2)) for x, y in edges[:-1]}


def inset(ring, run, d):
    """The points of `run` (part of `ring`) moved d metres into the building, mitred."""
    i = ring.index(run[0])
    return mk.offset_ring(ring, -d)[i:i + len(run)]


def recess(K, P, Q, z0, z1, back, sill=True, ends=(True, True), wall=AGG, tag="lo"):
    """Void between the wall line P and the line Q behind it: back wall, ceiling, sill and end cheeks."""
    for i in range(len(P) - 1):
        n = ak.Wall(P[i], P[i + 1]).n
        K.face(tag, back, [(*Q[i], z0), (*Q[i + 1], z0), (*Q[i + 1], z1), (*Q[i], z1)], (*n, 0))
        flat = [P[i], P[i + 1], Q[i + 1], Q[i]]
        K.poly(tag, wall, flat, z1, up=False)
        if sill:
            K.poly(tag, wall, flat, z0)
    for on, p, q, s in ((ends[0], P[0], Q[0], P[1]), (ends[1], P[-1], Q[-1], P[-2])):
        if on:
            K.face(tag, wall, [(*p, z0), (*q, z0), (*q, z1), (*p, z1)], (s[0] - p[0], s[1] - p[1], 0))


def fins(K, run, us, d, z0, z1, front=0.0, width=0.26, bars=True):
    """Concrete fins standing on the glass d metres behind the wall line; us = positions per wall of the run."""
    for w, u in zip([ak.Wall(a, b) for a, b in zip(run, run[1:])], us):
        for c in u:
            w.box(K, "lo", AGG, c - width / 2, c + width / 2, z0, z1, -d, -front)
        for a, b in zip(u, u[1:]) if bars else ():
            w.box(K, "md", BAR, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, z0, z1, -d, -d + 0.08)


def along(run, pitch, start):
    """Positions every `pitch` metres along a run of walls, as one list per wall."""
    out, s = [], start
    for a, b in zip(run, run[1:]):
        L, us = ak.Wall(a, b).L, []
        while s < L - 0.15:
            us.append(max(s, 0.15))
            s += pitch
        out.append(us)
        s -= L
    return out


def sloped(K, ring, zf, roof, z0, coping=UP, t=0.3, skip=()):
    """Walls from z0(wall) to the roof plane zf(x, y) + coping, upstand inner face, coping top, sloped roof."""
    inner = mk.offset_ring(ring, -t)
    top = lambda p: zf(*p) + coping
    for w, a, b in zip(ak.walls(ring), ring, ring[1:] + ring[:1]):
        if key(w) not in skip:
            z = z0(key(w))
            K.face("lo", AGG, [(*a, z), (*b, z), (*b, top(b)), (*a, top(a))], (*w.n, 0))
    for w, a, b in zip(ak.walls(inner), inner, inner[1:] + inner[:1]):
        K.face("lo", AGG, [(*a, zf(*a)), (*b, zf(*b)), (*b, top(b)), (*a, top(a))], (-w.n[0], -w.n[1], 0))
    for i in range(len(ring)):
        j = (i + 1) % len(ring)
        K.face("lo", AGG, [(*ring[i], top(ring[i])), (*ring[j], top(ring[j])),
                           (*inner[j], top(inner[j])), (*inner[i], top(inner[i]))], (0, 0, 1))
    K.face("lo", roof, [(*p, zf(*p)) for p in inner], (0, 0, 1))


def strip(K, pts, width, zf, h=0.06):
    """Pale paver strip along a polyline on a sloped roof [seen aerial 2025]."""
    for a, b in zip(pts, pts[1:]):
        w = ak.Wall(a, b)
        c = [w.p(u, o, 0)[:2] for u, o in ((0, -width / 2), (w.L, -width / 2), (w.L, width / 2), (0, width / 2))]
        K.face("md", PALE, [(*p, zf(*p) + h) for p in c], (0, 0, 1))


class Pen:
    """lettering.letters() draws into an mk.Builder; this forwards its faces to the Kit."""
    def __init__(self, K):
        self.K = K

    def uv_flat(self, *_):
        return None

    def face(self, pts, _uv, _tint, facing=None):
        self.K.face("hi", PALE, pts, facing)


def sign(K, w, u, z, h):
    """Dark bar with the raised building name, as on the N theatre and the S box [seen sv_Nslot, sv_Sdoor 2026]."""
    from lettering import letters
    L = h * 7.6
    w.box(K, "md", "cf_metal_dark", u - L / 2, u + L / 2, z - h, z + h, 0, 0.1)
    letters(Pen(K), "SCIENCES", w.p(u, 0.12, z - h / 2), h, right=w.t, max_w=L * 0.85)


def e_door(K, w):
    """1.4 m facet with the OSM entrance (node on the facet); a bridge post hides it in every photo: look [inferred]."""
    z, top = DOOR_E, PT - 0.4
    w.quad(K, "lo", AGG, 0, w.L, ZB, z)
    w.quad(K, "lo", AGG, 0, w.L, z + 2.6, top)
    ak.entrance(K, w, 0.0, w.L, z=z, doors=2, leaf=0.55, head=z + 2.2, top=z + 2.6, recess=0.9,
                glass=GLASS, frame=BAR, wall=AGG, stone=AGG)


def s_link(K, w, single):
    """Two-storey link to SS: steel doors with small lites and dark transom, concrete band, ribbon window,
    ribbed fascia [seen sv_Sdoor, sv_Sfac Jun 2026]. The link is two facets: a single door, then a pair."""
    z, L = DOOR_S, w.L
    u0, u1, n = (0.45, 1.5, 1) if single else (0.05, L - 0.05, 2)
    w.quad(K, "lo", AGG, 0, L, ZB, z)
    w.quad(K, "lo", AGG, 0, u0, z, 1.05)
    w.quad(K, "lo", AGG, u1, L, z, 1.05)
    w.quad(K, "lo", AGG, u0, u1, z + 2.85, 1.05)
    ak.entrance(K, w, u0, u1, z=z, doors=n, leaf=0.84 if single else 0.6, head=z + 2.25, top=z + 2.85, recess=0.3,
                glass=STEEL, frame=STEEL, wall=AGG, stone=AGG, transom=(0.4, 0.42, 0.45))
    for c in ((u0 + u1) / 2,) if single else (L / 2 - 0.3, L / 2 + 0.3):
        w.quad(K, "md", GLASS, c - 0.17, c + 0.17, z + 1.1, z + 1.8, o=-0.3 + 0.07)
    P = [w.p(0, 0, 0)[:2], w.p(L, 0, 0)[:2]]
    recess(K, P, [w.p(0, -0.2, 0)[:2], w.p(L, -0.2, 0)[:2]], 1.05, 3.55, GLASS, ends=(single, not single))
    for u in (0.03, L / 2, L - 0.03):
        w.box(K, "md", BAR, u - 0.03, u + 0.03, 1.05, 3.55, -0.2, -0.12)
    with K.tinted(BROWN):
        w.quad(K, "lo", RIB, 0, L, 3.55, PT)


def n_link(K, w):
    """Glazed link to the MS walkway: 2 m dark panes, thin mullions, ribbed fascia up to the roof [seen sv_Link,
    sv_Wwing Jul 2026]. The door pair at the MS end is an OSM node; its leaves are not visible [inferred]."""
    w.quad(K, "lo", AGG, 0, w.L, ZB, -0.3)
    w.box(K, "md", AGG, 0, w.L, -0.6, -0.3, 0, 0.3)                          # walkway-level kerb
    ak.curtain(K, w, -0.3, 2.8, GLASS, "cf_metal_dark", u0=0.0, u1=w.L - 2.8, mullion=2.0, bar=(0.09, 0.12))
    ak.entrance(K, w, w.L - 2.8, w.L - 0.5, z=-0.3, doors=2, head=2.0, top=2.8, recess=0.3,
                glass=GLASS, frame=BAR, wall=AGG, stone=AGG)
    w.quad(K, "lo", AGG, w.L - 0.5, w.L, -0.3, 2.8)
    with K.tinted(BROWN):
        w.box(K, "lo", RIB, 0, w.L, 2.8, PT - 0.12, 0, 0.25)
    w.quad(K, "lo", AGG, 0, w.L, 2.8, PT)


def podium(K):
    ring = PODIUM
    e_keys, porch = outside(E_FACE), outside(PORCH)
    for w in ak.walls(ring):
        a = key(w)
        if a == (-11.24, 28.9):
            n_link(K, w)
        elif a in ((5.64, -32.88), (7.17, -32.04)):
            s_link(K, w, a == (5.64, -32.88))
        elif a in e_keys:                                    # fascia over the fins
            w.quad(K, "lo", AGG, 0, w.L, 3.95, PT)
            if a == (21.83, -7.7):
                w.quad(K, "lo", AGG, 0, w.L, -0.2, 1.45)
        elif a in porch:                                     # storefront under the BI bridge [seen sv_Edoor Jun 2026]
            w.quad(K, "lo", AGG, 0, w.L, ZB, PORCH_Z)
            w.quad(K, "lo", AGG, 0, w.L, -0.7, PT)
        elif a in ((8.56, -31.37), (8.3, -28.8), (9.0, -23.9), (14.77, -15.26), (14.0, -13.5), (20.4, -9.0),
                   (12.6, 27.17), (11.4, 26.5), (-3.2, 34.3), (-10.4, 32.5)):
            continue                                         # hidden cuts
        elif a == (-3.2, 27.0):
            w.quad(K, "lo", AGG, 0, w.L, RN, PT)
        else:
            w.quad(K, "lo", AGG, 0, w.L, ZB, PT)
    ak.parapet(K, ring, RP, PT - RP, AGG, AGG, ROOF)
    # E and SE: deep fins on two tiers under a concrete fascia, all oversailing B1 [seen sv_Eface Jun 2026 as far as
    # the corner at (28.5, 10.7); carried on to the NE corner, inferred]
    q5, q9, q10 = (inset(ring, E_FACE, d) for d in (0.5, 0.95, 1.0))
    recess(K, E_FACE[:2], q10[:2], 1.45, 3.95, GLASS, ends=(True, False))
    recess(K, E_FACE[1:], q10[1:], 0.1, 3.95, GLASS, sill=False, ends=(False, True))
    for a, b, c, d in zip(q5[1:], q5[2:], q10[2:], q10[1:]):                 # slab under the lower tier: edge, sill
        ak.Wall(a, b).quad(K, "lo", AGG, 0, ak.Wall(a, b).L, -0.2, 0.1)
        K.poly("lo", AGG, [a, b, c, d], 0.1)
    p, q = E_FACE[1], q10[1]
    K.face("lo", AGG, [(*p, -0.2), (*q, -0.2), (*q, 1.45), (*p, 1.45)], (0, 1, 0))
    recess(K, E_FACE[:2], q9[:2], ZB, -0.2, AGG, sill=False, ends=(True, False))
    recess(K, q5[1:], q9[1:], ZB, -0.2, AGG, sill=False, ends=(False, True))
    fins(K, E_FACE[:2], [[0.15, 2.7, 5.4, 7.9]], 1.0, 1.45, 3.95)
    us = along(E_FACE[1:], FINS_E, 0.15)
    fins(K, E_FACE[1:], us, 1.0, 1.45, 3.95)
    fins(K, E_FACE[1:], us, 1.0, 0.1, 1.45, front=0.5, bars=False)
    # porch storefront: three wide panes and a door-width bay between concrete piers
    recess(K, PORCH, inset(ring, PORCH, 0.45), PORCH_Z, -0.7, GLASS)
    fins(K, PORCH, [[0.2, 1.4], [0.15], [0.15], [0.15, 0.95]], 0.45, PORCH_Z, -0.7, width=0.3, bars=False)
    for a, us in (((14.29, -21.44), (1.2,)), ((14.5, -19.12), (1.05, 1.95))):
        w = ak.Wall(a, FP[IX[a] + 1])
        for u in us:
            w.box(K, "md", BAR, u - 0.04, u + 0.04, PORCH_Z, -0.7, -0.45, -0.37)
    # low concrete walls: porch terrace, E exit ramp [plan B1, aerial 2025; heights sv_Edoor / inferred]
    for a, b, t, z in (((19.9, -13.6), (23.7, -19.8), 0.25, -2.3), ((23.7, -19.8), (21.7, -21.1), 0.25, -2.3),
                       ((27.4, 10.1), (31.8, 10.5), 0.25, -2.6), ((26.3, 12.8), (30.7, 14.8), 0.25, -2.6)):
        w = ak.Wall(a, b)
        w.box(K, "md", AGG, 0, w.L, ZB, z, -t / 2, t / 2, back=True)
    # roof: two truncated-pyramid skylights, a vent box and thin dividers [seen aerial Sep 2026; heights lidar]
    for base, top, rise in (([(-54.85, 5.84), (-49.55, -0.72), (-45.6, 2.8), (-47.3, 7.3), (-50.65, 7.44)],
                             [(-50.2, 4.2), (-49.4, 2.2), (-47.0, 2.4), (-46.8, 4.3), (-49.0, 5.1)], 1.9),
                            ([(-34.6, -32.0), (-27.3, -33.6), (-27.4, -25.9), (-33.1, -26.1)],
                             [(-33.3, -30.6), (-29.3, -30.6), (-29.2, -28.0), (-33.2, -28.0)], 2.3)):
        with K.tinted((0.85, 0.78, 0.68)):
            ak.loft(K, "lo", "cf_metal_dark", base, RP, top, RP + rise)
        K.poly("lo", "cf_glass_skylight", top, RP + rise)
    ak.prism(K, mk.rect(-32.4, 11.2, 2.0, 2.5, 5), RP, RP + 0.8, "cf_metal_dark", "cf_metal_dark", tag="md")
    for line in ([(-67.2, 3.4), (-34.9, 12.6)], [(-49.0, -16.6), (-30.8, -5.8), (-14.0, 4.0)],
                 [(-18.4, 22.6), (-33.2, 21.5), (-35.2, 20.3), (-35.0, 13.0), (-33.6, 4.0), (-32.0, -2.0), (-30.0, -9.0),
                  (-24.2, -23.6), (-9.8, -17.4)], [(-32.5, 25.1), (-33.2, 21.5)]):
        for a, b in zip(line, line[1:]):
            w = ak.Wall(a, b)
            w.box(K, "md", "cf_metal_dark", 0, w.L, RP - 0.05, RP + 0.2, -0.09, 0.09, back=True)


def lobes(K):
    ground = outside(seg((14.77, -15.26), (21.83, -7.7))) | outside(seg((12.6, 27.17), (9.66, 30.6)))
    low = {(9.66, 30.6), (1.2, 30.5), (-0.8, 30.2), (-2.6, 29.4)}           # over the N wing roof
    door = (20.37, -13.2)
    sloped(K, LOBES, lobe_z, ROOF, lambda a: PT - 0.4 if a == door else ZB if a in ground else RN if a in low else RP - 0.05)
    e_door(K, ak.Wall(door, (21.61, -12.54)))
    # paver strips [aerial 2025]
    strip(K, [(9.6, 29.6), (15.0, 17.6)], 1.2, lobe_z)
    strip(K, [(20.4, 1.4), (20.7, -9.0)], 1.2, lobe_z)
    for line in ([(-1.9, 8.8), (14.6, 16.3)], [(-3.9, 11.6), (-1.9, 8.8), (-1.3, 3.0), (-0.1, -15.6)], [(-0.8, -4.6), (19.6, -3.0)]):
        strip(K, line, 0.5, lobe_z)
    # lean-to skylight on the N lobe: glass rising E to a dark clerestory wall [aerial 2025; ridge lidar 10.2]
    foot = [(-11.0, 16.7), (-8.3, 10.2), (-6.5, 9.6), (-4.1, 10.6), (-4.1, 11.4), (-7.5, 19.9), (-9.5, 18.7)]
    rim = [(x, y, 8.6 + (10.1 - 8.6) * max(0.0, ((x + 11.0) * 0.93 + (y - 16.7) * 0.37) / 4.6)) for x, y in foot]
    strip(K, [(-11.4, 16.9), (-8.6, 9.7), (-6.4, 9.0), (-3.6, 10.4)], 0.5, lobe_z)
    for i in range(len(foot)):
        a, b = rim[i], rim[(i + 1) % len(rim)]
        n = ak.Wall(a[:2], b[:2]).n
        K.face("lo", GLASS, [(*a[:2], lobe_z(*a[:2])), (*b[:2], lobe_z(*b[:2])), b, a], (*n, 0))
    K.face("lo", "cf_glass_skylight", rim, (0, 0, 1))
    for k in range(1, 9):                                                  # glazing bars, falling W
        s = k / 9
        a, b = (-4.1 - 3.2 * s, 11.2 + 8.3 * s), (-8.2 - 2.7 * s, 10.0 + 6.6 * s)
        zr = lambda p: 8.6 + 1.5 * max(0.0, ((p[0] + 11.0) * 0.93 + (p[1] - 16.7) * 0.37) / 4.6)
        ak.rod(K, "hi", "cf_metal_dark", (*a, zr(a) + 0.03), (*b, zr(b) + 0.03), 0.04)


def north_wing(K):
    ring = NROOF
    for w in ak.walls(ring):                                               # fascia, sill band
        if key(w) in outside(NLOW):
            w.quad(K, "lo", AGG, 0, w.L, 1.5, NT)
            w.quad(K, "lo", AGG, 0, w.L, -2.0, -0.9)
    ak.parapet(K, ring, RN, NT - RN, AGG, AGG, ROOF)
    # one deep window band split by concrete fins, B1 set back under it [seen sv_NE, sv_Wwing Jul 2026; W pitch inferred]
    recess(K, NLOW, inset(ring, NLOW, 0.75), -0.9, 1.5, GLASS)
    recess(K, NLOW, inset(ring, NLOW, 0.95), ZB, -2.0, AGG, sill=False)
    L = ak.Wall(*NLOW[:2]).L
    fins(K, NLOW, [[L - 2.47 - FINS_N * k for k in range(5, -1, -1)], [1.55, 4.35, 7.1], [1.3, 3.9, 6.4]], 0.75, -0.9, 1.5)
    # raked theatre; its N face has the slot
    slot = (-8.67, 39.72)
    ground = outside(seg((-6.14, 40.3), (-11.16, 31.33)))
    sloped(K, NWT, nwt_z, PALE, lambda a: ZB if a in ground else RN, coping=0.4, skip={slot})
    slot_wall(K, ak.Wall(slot, (-11.17, 39.16)), lambda p: nwt_z(*p) + 0.4)
    sign(K, ak.Wall((-6.14, 40.3), slot), 1.45, 5.2, 0.24)
    # glazed roof strip between the theatre and the N lobe [seen aerial 2025; height inferred]
    ak.prism(K, [(-3.3, 29.0), (-0.3, 30.0), (-0.3, 34.6), (-3.3, 33.8)], RN, 4.2, GLASS, "cf_glass_skylight")


def slot_wall(K, w, top):
    """N face corner of the N theatre: a narrow dark slot in a splayed reveal with a rounded head
    [seen sv_Nslot Jul 2026]. The OSM door node here (level 0, hinged) is not modelled: no door is visible."""
    zb, zt = -3.4, top(w.p(1.5, 0, 0)[:2]) - 1.5
    tp = lambda u: top(w.p(u, 0, 0)[:2])
    out = [(0.95, zb), (0.95, zt - 0.4), (1.08, zt - 0.12), (1.35, zt), (1.65, zt), (1.92, zt - 0.12), (2.05, zt - 0.4), (2.05, zb)]
    slit = [(1.35, zb), (1.35, zt - 0.7), (1.38, zt - 0.6), (1.44, zt - 0.55), (1.56, zt - 0.55), (1.62, zt - 0.6), (1.65, zt - 0.7), (1.65, zb)]
    f = lambda pts: K.face("lo", AGG, pts, (*w.n, 0))
    f([w.p(0, 0, ZB), w.p(0.95, 0, ZB), w.p(0.95, 0, tp(0.95)), w.p(0, 0, tp(0))])
    f([w.p(2.05, 0, ZB), w.p(w.L, 0, ZB), w.p(w.L, 0, tp(w.L)), w.p(2.05, 0, tp(2.05))])
    f([w.p(0.95, 0, ZB), w.p(2.05, 0, ZB), w.p(2.05, 0, zb), w.p(0.95, 0, zb)])
    for (a, za), (b, z2) in zip(out[1:-1], out[2:-1]):
        f([w.p(a, 0, za), w.p(b, 0, z2), w.p(b, 0, tp(b)), w.p(a, 0, tp(a))])
    for i in range(len(out) - 1):
        a, b, c, d = out[i], out[i + 1], slit[i + 1], slit[i]
        f([w.p(a[0], 0, a[1]), w.p(b[0], 0, b[1]), w.p(c[0], -0.55, c[1]), w.p(d[0], -0.55, d[1])])
    K.face("lo", GLASS, [w.p(u, -0.55, z) for u, z in slit], (*w.n, 0))


def south_box(K):
    """Raked theatre at the S door: rounded concrete box, window slots at both ends of the curve, service doors and
    ramp walls at its foot [seen sv_Sfac, sv_Sdoor Jun 2026; plan aerial 2025]."""
    slots = {(8.56, -31.37): (1.05, 5.1, 0.6), (18.9, -26.05): (-1.3, 3.4, 0.7)}     # wall -> slot foot, head, depth
    inside = {(7.9, -23.1), (7.3, -28.6), (14.13, -22.96), (8.6, -22.6)}             # stand on the podium roof
    sloped(K, SBOX, box_z, PALE, lambda a: RP - 0.05 if a in inside else ZB, coping=0.5, skip=set(slots))
    for i, a in enumerate(SBOX):
        if a in slots:
            z0, z1, d = slots[a]
            b = SBOX[i + 1]
            w = ak.Wall(a, b)
            top = lambda p: box_z(*p) + 0.5
            w.quad(K, "lo", AGG, 0, w.L, ZB, z0)
            K.face("lo", AGG, [(*a, z1), (*b, z1), (*b, top(b)), (*a, top(a))], (*w.n, 0))
            Q = [w.p(0.15, -d, 0)[:2], w.p(w.L - 0.15, -d, 0)[:2]]
            recess(K, [a, b], Q, z0, z1, GLASS)
            w.box(K, "md", BAR, 0.15, w.L - 0.15, (z0 + z1) / 2 - 0.04, (z0 + z1) / 2 + 0.04, -d, -d + 0.05)
    w = ak.Wall((10.6, -32.8), (18.55, -28.28))
    for u0, u1, n in ((4.75, 6.6, 2), (6.95, 7.9, 1)):                               # tan flush steel service doors
        w.quad(K, "md", BAR, u0 - 0.05, u1 + 0.05, -4.6, -2.2, o=0.02)
        with K.tinted((1.0, 0.96, 0.76)):
            for k in range(n):
                s = (u1 - u0) / n
                w.box(K, "md", PALE, u0 + k * s + 0.02, u0 + (k + 1) * s - 0.02, -4.6, -2.25, 0.02, 0.05)
    sign(K, w, 5.0, 3.2, 0.27)
    for a, b, t, z in (((15.0, -30.45), (17.2, -34.4), 0.25, -2.9), ((18.35, -28.5), (20.4, -32.7), 0.3, -1.5)):   # ramp walls
        r = ak.Wall(a, b)
        r.box(K, "md", AGG, 0, r.L, ZB, z, -t / 2, t / 2, back=True)


def build():
    K = ak.Kit()
    K.tint[AGG] = (0.95, 0.98, 0.95)          # pale grey-tan aggregate, sunlit 193,193,162 [seen sv_Sfac Jun 2026]
    K.tint[ROOF] = (1.0, 0.98, 0.96)         # neutral grey-tan gravel [seen aerial 2025-26]
    K.tint[PALE] = (0.97, 0.95, 0.86)        # cream-grey membrane [seen sv_NE Jul 2026]
    K.tint["cf_glass_skylight"] = (0.62, 0.7, 0.68)   # grey-green glass [seen aerial 2025]
    podium(K)
    lobes(K)
    north_wing(K)
    south_box(K)
    return K


def main(render=True):
    K = build()
    CAMERAS["overview"] = (ak.overview(K, 115, 28), (640, 480))      # from the ESE: the fins, the porch and both lobes
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Science Theatres", storeys=2,
                  notes="Science Theatres (1970, McMillan Long & Associates). Heights from NRCan HRDEM LiDAR; roofs from the "
                        "City of Calgary aerials of 2025 and Sep 2026; N, NE, E, SE and S faces from Jun-Jul 2026 Street View. "
                        "W and SW faces blank, fins N of (28.5, 10.7) on the E face [inferred]. z 0 = floor 01 at the MS "
                        "walkway; grade is 3-5 m lower on the other sides.")


if __name__ == "__main__":
    main()
