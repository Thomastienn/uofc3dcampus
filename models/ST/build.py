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
VIEWS = {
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
AGG = "cf_aggregate"             # warm khaki exposed-aggregate concrete [seen SV]
ROOF = "cf_roof_gravel"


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


def key(w):
    return (round(w.a[0], 2), round(w.a[1], 2))


def sloped(K, ring, z0, zf, coping=UP, t=0.3, tag="lo"):
    """Walls from z0 to the roof plane zf(x, y) + coping, upstand inner face, coping top, sloped roof."""
    inner = mk.offset_ring(ring, -t)
    top = lambda p: zf(*p) + coping
    for w in ak.walls(ring):
        a, b = w.a, w.p(w.L, 0, 0)[:2]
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


def podium(K):
    ring = mk.ring(PODIUM)
    for w in ak.walls(ring):
        a = key(w)
        if a == (-11.24, 28.9):          # glazed link to the MS walkway [seen SV, Jul 2026]
            w.quad(K, "lo", AGG, 0, w.L, ZB, -0.3)
            w.box(K, "md", AGG, 0, w.L, -0.6, -0.3, 0, 0.3)              # walkway-level kerb
            ak.curtain(K, w, -0.3, 2.7, "cf_glass_dark", "cf_mullion_bronze", u0=0.5, u1=w.L - 0.5,
                       mullion=1.8, transoms=[2.2])
            w.quad(K, "lo", AGG, 0, 0.5, -0.3, 2.7)
            w.quad(K, "lo", AGG, w.L - 0.5, w.L, -0.3, 2.7)
            w.box(K, "lo", "cf_metal_dark", 0, w.L, 2.7, 3.9, 0, 0.35)      # dark ribbed fascia
            w.quad(K, "lo", AGG, 0, w.L, 2.7, PT)
        elif a == (12.6, 27.17):         # above the N wing roof
            w.quad(K, "lo", AGG, 0, w.L, RN, PT)
        elif a == (-1.62, -20.82):       # inside the S box: internal
            continue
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
            ak.punched(K, w, -0.2, NT, AGG, ops, "cf_glass_dark", depth=0.3, frame="cf_mullion_bronze")
        else:
            w.quad(K, "lo", AGG, 0, w.L, ZB, NT)
    ak.parapet(K, ring, RN, NT - RN, AGG, AGG, ROOF)
    # raked theatre volume on the W part; its walls stand on the low parapet
    sloped(K, mk.ring(NWT), NT, nwt_z, coping=0.3)
    # deep full-height slot window near the NW corner of its N face [seen SV]
    w = ak.Wall((-8.67, 39.72), (-11.17, 39.16))
    u = 1.4
    zt = nwt_z(*w.p(u, 0, 0)[:2]) - 1.2
    w.quad(K, "md", "cf_glass_dark", u - 0.25, u + 0.25, -1.5, zt, o=0.02)
    for u0 in (u - 0.55, u + 0.25):
        w.box(K, "md", AGG, u0, u0 + 0.3, -1.5, zt + 0.4, 0, 0.35)
    w.box(K, "md", AGG, u - 0.25, u + 0.25, zt, zt + 0.4, 0, 0.35)


def south_box(K):
    ring = mk.ring(SBOX)
    for w in ak.walls(ring):
        if key(w) == (14.5, -19.12):
            w.quad(K, "lo", AGG, 0, w.L, PT, 5.6)                         # above the podium parapet
        else:
            w.quad(K, "lo", AGG, 0, w.L, ZB, 5.6)
    for i in range(len(ring)):                                          # low hip [drone, lidar 6.3-7.3]
        K.face("lo", ROOF, [(*ring[i], 5.6), (*ring[(i + 1) % len(ring)], 5.6), (10.0, -26.0, 7.2)], (0, 0, 1))


def build():
    K = ak.Kit()
    K.tint[AGG] = (0.98, 0.95, 0.87)          # khaki exposed aggregate [seen SV]
    K.tint[ROOF] = (0.98, 0.95, 0.9)         # tan gravel [sat]
    podium(K)
    lobes(K)
    north_wing(K)
    south_box(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Science Theatres", storeys=2,
                  notes="Science Theatres (1970, McMillan Long & Associates). Heights from NRCan HRDEM LiDAR; "
                        "facades from Jul 2026 Street View photo spheres (N side only) and a 2020 UCalgary "
                        "drone photo (E side, roofs). W, S and E walls never seen at ground level: blank "
                        "concrete [inferred]. z 0 = floor 01 at the MS walkway; grade is 3-5 m lower W, S, E.")


if __name__ == "__main__":
    main()
