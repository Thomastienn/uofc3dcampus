"""ST (Science Theatres) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ST/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ST.blend, ST.glb (hi), ST_md.glb, ST_lo.glb, meta.json, renders/.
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
# View-only checks (refs/view_only/, renders/view_only/): Street View photo spheres on the elevated
# walkway between MS and ST (UC Geospatial, Jul 2026), the UCalgary drone photo (2020, from the E)
# and a top view for the Esri tile. The sphere's GPS reads (-18.7, 43.9); its view only fits from
# about 8 m further N on the same walkway (deck z 0 [lidar]).
def eye(w, u, out, du=0.0, g=0.0):
    """Eye-level (1.7 m over the floor g) camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, g + 1.7), w.p(u, 0, g + 1.6), 24.0), (1024, 640))


CAMERAS |= {
    "ent_N": eye(ak.Wall((-8.67, 39.72), (-11.17, 39.16)), 1.4, 5.0, 0.0, g=-3.4),
    "ent_link": eye(ak.Wall((-11.24, 28.9), (-22.05, 28.74)), 9.5, 7.0, -2.0, g=-0.3),
    "ent_E": eye(ak.Wall((20.37, -13.2), (21.61, -12.54)), 0.6, 9.0, 1.0, g=-3.2),
    "ent_S": eye(ak.Wall((7.17, -32.04), (8.56, -31.37)), 0.7, 9.0, -1.0, g=-3.0),
}
VIEWS = {
    # main entrance = E door; Street View @51.0794072,-114.1264176,40y,302h,90t (UC Geospatial, Jun 2026)
    "vo_sv_Edoor": ak.sv_cam(36.8, -23.4, 1.7 - 3.2, 302, 0, 40, (1280, 640)),
    "vo_sv_Sdoor": ak.sv_cam(20.5, -42.1, 1.7 - 3.0, 307, 0, 50, (1280, 640)),   # SV @51.079238,-114.1266497,50y,307h
    "vo_sv_nw140": ak.sv_cam(-19.0, 52.0, 1.7, 140, 5, 60, (1280, 800)),
    "vo_sv_nw110": ak.sv_cam(-19.0, 52.0, 1.7, 110, 10, 90, (1280, 800)),
    "vo_drone": (((420.0, -5.0, 146.0), (-5.0, 11.7, 4.0), 125.0), (950, 400)),
    "vo_top": (((-15.0, 0.0, 700.0), (-15.0, 0.01, 0.0), 300.0), (768, 768)),
}
LO_MERGE = {"cf_metal_dark": "cf_glass_dark", "cf_mullion_bronze": "cf_glass_dark",
            "cf_glass_skylight": "cf_glass_dark", "cf_rooftop_mech": "cf_aggregate"}

# -------------------------------------------------------------------- BUILD ----
# Science Theatres (1970): a podium of lecture rooms with two raked theatre lobes rising out of it
# and a small raked theatre in the N wing. z = 0 = floor 01 = the elevated walkway from MS
# (1110.7 m ASL, data/terrain.json base). Heights: NRCan HRDEM LiDAR (z = height over its datum - 4.6).
# Grade is lower on the other sides (W -5.0, S -4 to -2, E -3.2), so walls run down to ZB.
ZB = -5.5                        # wall foot, under the lowest grade (W service road)
RP, PT = 4.9, 5.4                # podium roof / parapet top [lidar]
RN, NT = 3.0, 3.5                # N wing low roof / parapet top [lidar]
UP = 0.6                         # theatre roof upstand
AGG = "cf_aggregate"             # warm grey-tan bush-hammered aggregate concrete [seen SV Jun-Jul 2026]
STEEL = ("cf_metal_dark", (0.9, 0.95, 1.0))   # grey painted steel door leaves [seen sv_Sdoor Jun 2026]
BROWN = (1.5, 1.0, 0.7)          # dark brown fascia over the link [seen sv_Link Jul 2026]
ROOF = "cf_roof_gravel"


GR = 1.1                         # columns and E parapet reach grade, ~0.9 m under the door floor in front [lidar]


def lobe_z(x, y):                # both theatre lobes: one plane falling E [lidar fit, rms 0.2 m]
    return 7.83 - 0.047 * x - 0.01 * y


def nwt_z(x, y):                 # N-wing theatre roof, steep fall to the E [lidar fit, rms 0.5 m]
    return 9.21 - 0.27 * x - 0.119 * y


FP = [tuple(p) for p in O["osm_footprint"]][:-1]
IX = {p: k for k, p in enumerate(FP)}


def seg(a, b):                   # FP[a..b] inclusive
    return FP[IX[a]:IX[b] + 1]


SBOX = seg((-1.62, -20.82), (14.5, -19.12))
NWING = seg((12.6, 27.17), (-11.24, 28.9))
PODIUM = FP[:IX[(-1.62, -20.82)] + 1] + FP[IX[(14.5, -19.12)]:IX[(12.6, 27.17)] + 1] + FP[IX[(-11.24, 28.9)]:]
# theatre lobes: LiDAR z = 6 contour, kept >= 0.4 m inside the OSM walls; the E notch between the
# lobes drops to the podium roof [lidar, sat]
LOBES = [(12.8, 29.3), (7.8, 30.6), (-0.8, 30.2), (-11.7, 23.9), (-15.2, 23.9), (-18.7, 21.8),
         (-15.4, 1.2), (-12.4, -9.2), (-9.1, -17.8), (-7.2, -19.4), (-2.2, -17.9), (13.8, -18.0),
         (14.2, -15.6), (18.6, -13.7), (21.0, -12.3), (21.8, -10.4), (21.4, -8.2), (22.9, -7.0),
         (23.0, 1.8), (20.8, 4.2), (11.5, 7.3), (11.0, 8.9), (18.5, 15.8), (18.9, 18.2), (17.6, 21.8)]
# N-wing theatre: W part of the N wing, its roof rising W to the round-topped corner [seen SV, lidar]
NWT = [(-11.2, 29.2), (2.0, 29.6), (2.0, 39.6), (-6.14, 40.3), (-8.67, 39.72), (-11.17, 39.16),
       (-11.77, 38.44), (-11.89, 31.93), (-11.69, 31.34), (-11.16, 31.33)]


def slot_top():
    """Top of the N-wing theatre's door slot: 1.2 m under the sloped roof at u 1.4 on its N face."""
    return nwt_z(*ak.Wall((-8.67, 39.72), (-11.17, 39.16)).p(1.4, 0, 0)[:2]) - 1.2


def key(w):
    return (round(w.a[0], 2), round(w.a[1], 2))


def sloped(K, ring, z0, zf, coping=UP, t=0.3, tag="lo", hole=None):
    """Walls from z0 to the roof plane zf(x, y) + coping, upstand inner face, coping top, sloped roof."""
    inner = mk.offset_ring(ring, -t)
    top = lambda p: zf(*p) + coping
    for w in ak.walls(ring):
        a, b = w.a, w.p(w.L, 0, 0)[:2]
        if hole and key(w) == hole[0]:      # (wall key, u0, u1, z top of the hole): left, right, above
            _, h0, h1, hz = hole
            tp = lambda u: top(a) + (top(b) - top(a)) * u / w.L
            for u0, u1, zb in ((0, h0, z0), (h1, w.L, z0), (h0, h1, hz)):
                K.face(tag, AGG, [w.p(u0, 0, zb), w.p(u1, 0, zb), w.p(u1, 0, tp(u1)), w.p(u0, 0, tp(u0))], (*w.n, 0))
            continue
        K.face(tag, AGG, [(*a, z0), (*b, z0), (*b, top(b)), (*a, top(a))], (*w.n, 0))
    for w in ak.walls(inner):
        a, b = w.a, w.p(w.L, 0, 0)[:2]
        K.face(tag, AGG, [(*a, zf(*a)), (*b, zf(*b)), (*b, top(b)), (*a, top(a))], (-w.n[0], -w.n[1], 0))
    m = len(ring)
    for i in range(m):
        j = (i + 1) % m
        K.face(tag, AGG, [(*ring[i], top(ring[i])), (*ring[j], top(ring[j])),
                          (*inner[j], top(inner[j])), (*inner[i], top(inner[i]))], (0, 0, 1))
    K.face(tag, ROOF, [(*p, zf(*p)) for p in inner], (0, 0, 1))


def upstand(K, pts, zf, h=UP, t=0.3, tag="lo"):
    """Free-standing concrete upstand wall along a polyline on a sloped roof (lobe divider)."""
    for a, b in zip(pts, pts[1:]):
        w = ak.Wall(a, b)
        za, zb = zf(*a), zf(*b)
        for o, s in ((t / 2, 1), (-t / 2, -1)):
            K.face(tag, AGG, [w.p(0, o, za - 0.2), w.p(w.L, o, zb - 0.2), w.p(w.L, o, zb + h), w.p(0, o, za + h)],
                   (s * w.n[0], s * w.n[1], 0))
        K.face(tag, AGG, [w.p(0, -t / 2, za + h), w.p(w.L, -t / 2, zb + h), w.p(w.L, t / 2, zb + h),
                          w.p(0, t / 2, za + h)], (0, 0, 1))


def facet_door(K, w, z, top=PT):
    """1.4-1.5 m wall facet with the OSM entrance (node on the facet; position [seen], facet [inferred])."""
    L = w.L
    if z == -3.0:        # S door: grey steel pair, small vision panels, no transom or canopy, flush apron [seen sv_Sdoor Jun 2026]
        u0, u1 = 0.0, L
        w.quad(K, "lo", AGG, 0, L, ZB, z)
        w.quad(K, "lo", AGG, 0, u0, z, top)
        w.quad(K, "lo", AGG, u1, L, z, top)
        w.quad(K, "lo", AGG, u0, u1, z + 2.0, top)
        ak.entrance(K, w, u0, u1, z=z, doors=2, leaf=0.62, head=z + 2.0, top=z + 2.0, recess=0.3,
                    glass=STEEL, frame=STEEL, wall=AGG, stone=AGG)
        for c in (L / 2 - 0.31, L / 2 + 0.31):                              # vision panels [seen, size est.]
            w.quad(K, "md", "cf_glass_dark", c - 0.1, c + 0.1, z + 1.25, z + 1.55, o=-0.3 + 0.07)
        return
    # E door: deep recess under the BR_BI_ST deck between two square columns, ~1 m parapet in front,
    # dark glazed bays [seen sv_E/sv_Edoor Jun 2026]; leaf count [inferred], deck belongs to BR_BI_ST
    u0, u1 = 0.0, L
    w.quad(K, "lo", AGG, 0, L, ZB, z)
    w.quad(K, "lo", AGG, 0, u0, z, top)
    w.quad(K, "lo", AGG, u1, L, z, top)
    w.quad(K, "lo", AGG, u0, u1, z + 2.6, top)
    ak.entrance(K, w, u0, u1, z=z, doors=2, leaf=0.55, head=z + 2.2, top=z + 2.6, recess=0.9,
                glass="cf_glass_dark", frame="cf_mullion_black", wall=AGG, stone=AGG)
    for c in (-0.6, L + 0.6):                                               # pale square columns
        w.box(K, "md", AGG, c - 0.25, c + 0.25, z - GR, z + 3.0, 0.3, 0.8)
    w.box(K, "md", AGG, -0.85, L + 0.85, z - GR, z + 1.0, 1.9, 2.1)        # ~1 m concrete parapet, runs down to the lower grade


FACET_DOORS = {(20.99, -12.87): -3.2, (7.87, -31.7): -3.0}      # facet midpoint -> floor z (grade [lidar])


def door_floor(w):
    m = w.p(w.L / 2, 0, 0)
    return next((z for (x, y), z in FACET_DOORS.items() if abs(m[0] - x) < 0.1 and abs(m[1] - y) < 0.1), None)


def podium(K):
    ring = mk.ring(PODIUM)
    for w in ak.walls(ring):
        a = key(w)
        if a == (-11.24, 28.9):          # glazed link to the MS walkway [seen SV, Jul 2026]
            w.quad(K, "lo", AGG, 0, w.L, ZB, -0.3)
            w.box(K, "md", AGG, 0, w.L, -0.6, -0.3, 0, 0.3)              # walkway-level kerb
            ak.curtain(K, w, -0.3, 2.7, "cf_glass_dark", AGG, u0=0.5, u1=w.L - 2.8,
                       mullion=2.2, bar=(0.4, 0.2))      # ~2 m dark panes between pale concrete piers [seen SV Jul 2026]
            # MS-end door pair [OSM entrance node at the link's W end, 3 m N of the wall; position and
            # look inferred: door leaves not visible in sv_Linkdoor, glass reflective]
            ak.entrance(K, w, w.L - 2.8, w.L - 0.5, z=-0.3, doors=2, head=2.0, top=2.7, recess=0.3,
                        glass="cf_glass_dark", frame="cf_mullion_black", wall=AGG, stone=AGG)
            w.quad(K, "lo", AGG, 0, 0.5, -0.3, 2.7)
            w.quad(K, "lo", AGG, w.L - 0.5, w.L, -0.3, 2.7)
            with K.tinted(BROWN):
                w.box(K, "lo", "cf_metal_dark", 0, w.L, 2.7, 3.9, 0, 0.35)  # dark brown ribbed fascia [seen SV]
            w.quad(K, "lo", AGG, 0, w.L, 2.7, PT)
        elif a == (12.6, 27.17):         # above the N wing roof
            w.quad(K, "lo", AGG, 0, w.L, RN, PT)
        elif a == (-1.62, -20.82):       # inside the S box: internal
            continue
        elif door_floor(w) is not None:
            facet_door(K, w, door_floor(w))
        else:
            w.quad(K, "lo", AGG, 0, w.L, ZB, PT)
    ak.parapet(K, ring, RP, PT - RP, AGG, AGG, ROOF)
    # pyramid skylight on the W roof, square to the SW wall [sat]; roof vent [sat]
    ak.skylight(K, mk.rect(-48.5, 3.0, 4.8, 4.8, 30), RP, 0.4, "cf_glass_skylight", "cf_metal_dark",
                rise=1.4, tag="lo")
    ak.prism(K, mk.rect(-31.0, 11.0, 1.3, 1.3, 30), RP, RP + 0.8, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")


def lobes(K):
    ring = mk.ring(LOBES)
    sloped(K, ring, RN, lobe_z)              # walls start under the podium roof (N end overhangs the N wing)
    # each lobe has its own upstand; they run side by side as a gutter E of the shared W part [sat, drone]
    upstand(K, [(11.3, 7.7), (6.0, 8.4), (1.0, 8.9), (-1.5, 9.1)], lobe_z)
    upstand(K, [(11.0, 8.7), (6.0, 9.6), (1.0, 10.4), (-1.5, 10.7)], lobe_z)
    # NE corner of the N lobe: dark glazed band under the upstand [seen drone]
    for w in ak.walls(ring):
        if key(w) in ((18.9, 18.2), (17.6, 21.8)):
            w.quad(K, "md", "cf_glass_dark", 0.3, w.L - 0.3, RP + 0.3, RP + 1.5, o=0.03)
            ak.piers(K, w, [0.3 + 1.5 * i for i in range(int((w.L - 0.6) / 1.5) + 1)], 0.06, RP + 0.3, RP + 1.5,
                     0.08, "cf_mullion_bronze")
    # skylight box on the N lobe: dark clerestory under a flat metal roof [sat, drone, lidar top 10.2]
    sk = mk.rect(-5.6, 14.0, 8.4, 3.6, -64)
    ak.prism(K, sk, 7.7, 9.85, "cf_glass_dark", tag="lo")
    ak.slab(K, mk.offset_ring(sk, 0.2), 9.85, 10.15, "cf_metal_dark")
    for w in ak.walls(sk):
        ak.piers(K, w, [w.L * i / 4 for i in range(1, 4)], 0.08, 7.9, 9.85, 0.06, "cf_mullion_bronze", tag="hi")


def north_wing(K):
    ring = mk.ring(NWING)
    for w in ak.walls(ring):
        a = key(w)
        if a == (-11.24, 28.9):          # shared with the podium (higher): internal
            continue
        if a in ((-5.86, 47.05), (2.09, 46.96), (9.66, 30.6)):
            # low wing: dark window band under a concrete fascia, between piers [seen SV W face; N, E inferred]
            w.quad(K, "lo", AGG, 0, w.L, ZB, -0.2)
            ops = [(u0, u1, -0.2, 2.2) for u0, u1 in ak.spaced(w.L, 1.7, 2.1, 0.5)]
            ak.punched(K, w, -0.2, NT, AGG, ops, "cf_glass_dark", depth=0.3, frame="cf_mullion_black")
        elif a == (-8.67, 39.72):        # door slot: the hole is left to ak.entrance (below)
            w.quad(K, "lo", AGG, 0, 1.25, ZB, NT)
            w.quad(K, "lo", AGG, 1.55, w.L, ZB, NT)
            w.quad(K, "lo", AGG, 1.25, 1.55, ZB, -3.4)
        else:
            w.quad(K, "lo", AGG, 0, w.L, ZB, NT)
    ak.parapet(K, ring, RN, NT - RN, AGG, AGG, ROOF)
    # raked theatre volume on the W part; its walls stand on the low parapet
    sloped(K, mk.ring(NWT), NT, nwt_z, coping=0.3, hole=((-8.67, 39.72), 1.25, 1.55, slot_top()))
    # full-height slot, ~0.3 m wide dark slit, no door visible (foot hidden by shrubs) [seen sv_Nslot Jul 2026];
    # the OSM door node (level 0, hinged) is not modelled: door existence unconfirmed
    w = ak.Wall((-8.67, 39.72), (-11.17, 39.16))
    zt = slot_top()
    w.quad(K, "lo", "cf_glass_dark", 1.25, 1.55, -3.4, zt, o=-0.2)
    for u in (1.25, 1.55):
        K.face("md", AGG, [w.p(u, 0, -3.4), w.p(u, -0.2, -3.4), w.p(u, -0.2, zt), w.p(u, 0, zt)],
               tuple((-1 if u == 1.55 else 1) * c for c in (*w.t, 0)))


def south_box(K):
    ring = mk.ring(SBOX)
    for w in ak.walls(ring):
        if key(w) == (14.5, -19.12):
            w.quad(K, "lo", AGG, 0, w.L, PT, 5.6)                         # above the podium parapet
        elif door_floor(w) is not None:
            facet_door(K, w, door_floor(w), 5.6)
        else:
            w.quad(K, "lo", AGG, 0, w.L, ZB, 5.6)
    for i in range(len(ring)):                                          # low hip [drone, lidar 6.3-7.3]
        K.face("lo", ROOF, [(*ring[i], 5.6), (*ring[(i + 1) % len(ring)], 5.6), (10.0, -26.0, 7.2)], (0, 0, 1))


def build():
    K = ak.Kit()
    K.tint[AGG] = (0.7, 0.7, 0.67)          # warm grey-tan aggregate [seen SV]
    K.tint[ROOF] = (0.98, 0.95, 0.9)         # tan gravel [sat]
    podium(K)
    lobes(K)
    north_wing(K)
    south_box(K)
    return K


_render_setup = mk.render_setup


def render_setup(*a, **kw):
    """MK_GROUND=z lowers the render ground so the low-grade entrance cameras (z -3.5) see the door."""
    objs = _render_setup(*a, **kw)
    if os.environ.get("MK_GROUND"):
        objs[0].location.z = float(os.environ["MK_GROUND"])
    return objs


mk.render_setup = render_setup


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Science Theatres", storeys=2,
                  notes="Science Theatres (1970, McMillan Long & Associates). Heights from NRCan HRDEM LiDAR; "
                        "facades from Jul 2026 Street View photo spheres (N side only) and a 2020 UCalgary "
                        "drone photo (E side, roofs); E, S doors and N slot from Jun-Jul 2026 eye-level views. Other W, S, E walls blank "
                        "concrete [inferred]. z 0 = floor 01 at the MS walkway; grade is 3-5 m lower W, S, E.")


if __name__ == "__main__":
    main()
