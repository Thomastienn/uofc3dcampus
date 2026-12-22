"""CC (University Child Care Centre) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Walls, windows, doors and roof heights on the W and S faces are measured from Street View of Jun 2026, roofs from
Esri 2024-08-29 and LiDAR 2020; N and E faces repeat the same pattern [inferred]. See refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/<CODE>/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.blend, <CODE>.glb (hi), <CODE>_md.glb, <CODE>_lo.glb, meta.json, renders/.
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
import math  # noqa: E402

def _ll(lat, lon):
    """lat/lon -> model frame (origin = outlines centroid)."""
    return ((lon - O["centroid_latlon"][1]) * 111320 * math.cos(math.radians(lat)), (lat - O["centroid_latlon"][0]) * 111200)


REFS = 0                         # no committable photos (see refs/SOURCES.md)
CAMERAS = {}                     # filled below
VIEWS = {
    "vo_top": (((0.0, 0.0, 400.0), (0.0, 0.001, 0.0), 205.7), (640, 640)),       # vs Esri tile, 70 m square
    "vo_corner": (((-7.0, -30.0, 2.0), (3.0, -20.5, 2.4), 32.0), (1024, 640)),         # S corner close up
    "vo_NE": (((45.0, 45.0, 28.0), (0.0, 0.0, 2.0), 45.0), (1024, 640)),             # check of the unseen faces
    "vo_entry": (((-26.2, 67.2, 1.7), (-7.25, 26.05, 3.0), 42.0), (900, 360)),   # vs UCalgary facilities photo
    # Street View (c) Google, Jun 2026 [seen sv]: pano lat/lon -> model frame, eye 2.5 m, pitch 0 (tilt 90)
    # fitted to the wall corners in the shots by ray casting (S pano, W pano, entrance pano)
    "vo_fit_h60": ak.sv_cam(-3.73, -30.57, 2.4, 60, 0, 80, (1024, 462)),
    "vo_fit_h330": ak.sv_cam(-3.73, -30.57, 2.4, 330, 0, 80, (1024, 462)),
    "vo_fit_W": ak.sv_cam(-36.0, -12.88, 1.7, 30, 0, 80, (1024, 462)),
    "vo_fit_front": ak.sv_cam(-40.6, 32.06, 1.5, 115, 0, 25, (1024, 462)),
    "vo_sv_front_zoom": ak.sv_cam(*_ll(51.0786711, -114.125196), 2.5, 115, 0, 25, (1024, 462)),   # entrance A
    "vo_sv_front_far": ak.sv_cam(*_ll(51.0786711, -114.125196), 2.5, 115, 0, 80, (1024, 462)),
    "vo_sv_S": ak.sv_cam(*_ll(51.0780705, -114.1246333), 2.5, 20, 0, 80, (1024, 462)),           # S wing, red door
    "vo_sv_W": ak.sv_cam(*_ll(51.078272, -114.1251345), 2.5, 90, 0, 80, (1024, 462)),            # W wing door
}
LO_MERGE = {"cf_trim_white": "cf_roof_white", "cf_brick_buff": "cf_stucco", "cf_mullion_silver": "cf_glass_blue"}

# -------------------------------------------------------------------- BUILD ----
# CC, University Child Care Centre (1993, Goodfellow Savill Goss; Imperial Oil Child Care Building,
# 450 Campus Place NW, UCalgary building 43). One storey: beige stucco over a pink-tan brick base, grouped white
# windows, pale standing-seam hip roof over the central playroom, arched entry gable at the NNW end, two pale
# barrel vaults. Footprint: OSM way/4976775 (ODbL; plan IoU 0.93). Not geo-registered beyond OSM.
# Positions on the W and S faces were ray-cast from the Street View shots of Jun 2026: [seen sv] below.
# Building grid axis A points SSE (bearing ~150 deg), BV points ENE. refpack/REFS.md has sources.
# z = 0: entry floor = ground (LiDAR ground by side: N/NE/E +0.2, rest 0.0 above its datum).
A = (0.497, -0.868)
BV = (0.868, 0.497)
ROOF_Z = 3.8                    # flat roof surface [lidar 3.9]
LOW_Z, HIGH_Z = 4.1, 4.5        # parapet tops: NW and SE wings, centre and S corner blocks [seen sv; lidar 4.1-4.6]
BASE_Z = 0.85                   # top of the brick base [seen sv]
BAND_Z, SET = 2.6, 0.27         # S blocks: underside of the deep stucco band; wall set back under it [seen sv]
HIP_C, HIP_HA, HIP_HB = (-4.5, 1.11), 8.6, 5.55    # hip eave rectangle, long axis A [sat 2024; lidar]
HIP_EAVE, HIP_RIDGE = 5.3, 9.3  # [lidar; eave seen sv]
GABLE_APEX, GABLE_EAVE = 7.0, 5.2                  # entry gable [lidar 7.0; slope seen sv]
GABLE_D, OV = 5.4, 0.3                             # gable roof depth along A, overhang [sat 2024, lidar]
ARCH_HALF, SPRING, SLAT_Z = 1.45, 3.1, 2.45        # entry arch: half width, spring, underside of the slats [seen sv]
VAULTS = [((-9.49, 14.97), 4.6, 7.6), ((6.82, -10.1), 4.8, 9.4)]   # centre, width, length along A [sat 2024, lidar]
VAULT_TOP = 5.55                                   # [lidar]
S, TR, GL, MU = "cf_stucco", "cf_trim_white", "cf_glass_blue", "cf_mullion_silver"
BR, RF = "cf_brick_buff", "cf_roof_white"
STUCCO, BRICK, FLAT = (1.0, 0.99, 0.90), (1.0, 0.90, 0.97), (0.80, 0.85, 0.88)
CAP, GROOVE = (0.94, 0.93, 0.87), (0.68, 0.68, 0.66)              # metal coping, near the stucco colour; joint line
METAL, SEAM, MINT, GUTTER = (0.99, 1.0, 0.93), (0.80, 0.86, 0.80), (0.83, 0.92, 0.89), (0.30, 0.45, 0.40)
DOOR_RED, BROWN = (0.62, 0.20, 0.18), (0.28, 0.17, 0.12)          # [seen sv]
SLAT = (0.80, 0.77, 0.68)
ARC = 12


def P(c, a, b, z=None):
    x, y = c[0] + A[0] * a + BV[0] * b, c[1] + A[1] * a + BV[1] * b
    return (x, y) if z is None else (x, y, z)


def footprint():
    """OSM ring without the collinear mid-porch vertex, and with the porch 5.0 m wide instead of 6.2 m:
    its WSW side moves 1.2 m in [sat 2024: gable roof 4.7 m wide; sv: arch / wall proportion]."""
    ring = [p for p in mk.ring(O["osm_footprint"]) if math.dist(p, (-14.21, 22.06)) > 0.05]
    for i in (21, 22):
        ring[i] = P(ring[i], 0, 1.2)
    return ring


RING = footprint()
W = ak.walls(RING)
FRONT, WD, WC, WG = W[20], W[35], W[25], W[27]      # entry gable, red-door wall, canopy-door wall, play-yard door wall
PORCH = (19, 20, 21)
CENTRE = range(7, 13), range(24, 31)               # edges of the higher middle part, between the two wings [sat 2024]

# Window groups per edge: (u0, u1[, z0, z1]) [seen sv Jun 2026]
WIN = {22: [(5.75, 7.0)],
       23: [(1.0, 2.3), (4.4, 6.5), (8.3, 10.0)],
       25: [(1.5, 2.5, 1.55, 2.1)],
       27: [(0.85, 2.8), (5.1, 6.35)],
       29: [(1.75, 3.1)],                          # left end hidden by a tree
       31: [(0.28, 0.88)],
       35: [(1.75, 3.85)]}
DOORS = {4: (1.3, 2.5, 2.4), 25: (3.4, 4.3, 2.15), 27: (4.15, 5.0, 2.15), 35: (0.45, 1.4, 2.15)}   # u0, u1, top
# S blocks [seen sv]: stucco stretch, window, brick stretch (full height), narrow window, pier at the front plane
BLOCKS = {36: dict(stucco=(0, 4.28), win=(2.14, 4.19), brick=(4.28, 8.75), nar=(5.73, 6.35), pier=(8.75, None)),
          44: dict(stucco=(6.0, None), win=(6.1, 8.1), brick=(1.3, 6.0), nar=(3.0, 3.6), pier=(0, 1.3))}


def top_z(i):
    return HIGH_Z if any(i in r for r in CENTRE) else LOW_Z


def glazing(K, w, z0, z1, ops, u0, u1, mat=S):
    """Punched wall with white-framed window groups: lights about 0.65 m wide under a row of small top lights."""
    ops = [(*o, 0.95, 2.15)[:4] for o in ops]
    ak.punched(K, w, z0, z1, mat, ops, GL, depth=0.12, u0=u0, u1=u1, sill=TR)
    for a, b, za, zb in ops:
        def bar(p, q, r, s):
            w.box(K, "md", TR, p, q, r, s, -0.12, -0.05)
        n = max(1, round((b - a) / 0.65))
        for k in range(n + 1):
            c = min(max(a + k * (b - a) / n, a + 0.035), b - 0.035)
            bar(c - 0.035, c + 0.035, za, zb)
        rail = [zb - 0.4] if zb - za > 0.8 else []
        for r in (za, *rail, zb - 0.07):
            for k in range(n):
                bar(a + k * (b - a) / n + 0.035 * (1 + (k == 0)), a + (k + 1) * (b - a) / n - 0.035 * (1 + (k == n - 1)), r, r + 0.07)


def joint(K, w, u0, u1, *zs, o=0.012):
    with K.tinted(GROOVE):
        for z in zs:
            w.quad(K, "hi", S, u0, u1, z, z + 0.03, o)


def facade(K, i):
    """Stucco on a brick base [seen sv: W and S faces; inferred: N and E faces, same pattern]."""
    w, zt, door = W[i], top_z(i), DOORS.get(i)
    wins = WIN.get(i)
    if wins is None:                                                 # unseen faces: one group in the middle
        ok = i not in (24, 30, 33) and w.L > 3.7 and not door
        wins = [(w.L / 2 - 1.0, w.L / 2 + 1.0)] if ok else []
    low = (SET if i == 0 else 0, w.L - (SET if i == 35 else 0))      # the set-back S walls start inside the corner
    for a, b in ((low[0], door[0]), (door[1], low[1])) if door else (low,):
        w.quad(K, "lo", BR, a, b, 0, BASE_Z)
        glazing(K, w, BASE_Z, BAND_Z, [o for o in wins if a <= o[0] and o[1] <= b], a, b)
        w.box(K, "hi", TR, a, b, BASE_Z - 0.02, BASE_Z + 0.03, 0, 0.025)
    if door:
        w.quad(K, "lo", S, door[0], door[1], door[2], BAND_Z)
    w.quad(K, "lo", S, 0, w.L, BAND_Z, zt)
    joint(K, w, 0, w.L, 3.1)
    if i in (22, 23, 33):
        joint(K, w, 0, w.L, 2.35)


def block(K, i):
    """S face of the two SE rooms [seen sv]: deep stucco band over a wall set back 0.27 m, half stucco, half brick."""
    w, d = W[i], BLOCKS[i]
    v = ak.Wall(w.p(0, -SET, 0)[:2], w.p(w.L, -SET, 0)[:2])
    end = lambda s: (s[0], w.L if s[1] is None else s[1])
    (sa, sb), (ba, bb), (pa, pb) = (end(d[k]) for k in ("stucco", "brick", "pier"))
    v.quad(K, "lo", BR, sa, sb, 0, BASE_Z)
    v.box(K, "hi", TR, sa, sb, BASE_Z - 0.02, BASE_Z + 0.03, 0, 0.025)
    glazing(K, v, BASE_Z, BAND_Z, [d["win"]], sa, sb)
    glazing(K, v, 0, BAND_Z, [d["nar"]], ba, bb, BR)
    w.box(K, "lo", BR, pa, pb, 0, BASE_Z, -SET, 0)
    w.box(K, "lo", S, pa, pb, BASE_Z, BAND_Z, -SET, 0)
    w.box(K, "lo", S, -0.02, w.L + 0.02, BAND_Z, HIGH_Z - 0.1, -0.95, 0.05, back=True)    # band, raised 0.95 m deep [seen sv; sat 2024]
    with K.tinted(CAP):
        w.box(K, "lo", TR, -0.06, w.L + 0.06, HIGH_Z - 0.1, HIGH_Z, -0.98, 0.09, back=True)
    joint(K, w, 0, w.L, 3.1, o=0.062)


def seams(K, a, b, z, run, rise, hip, pitch=0.45):
    """Standing seams up one roof slope above the eave a -> b (outer side on the right)."""
    w = ak.Wall(a, b)
    n = round(w.L / pitch)
    with K.tinted(SEAM):
        for k in range(1, n):
            u = k * w.L / n
            r = min(u, w.L - u, run) if hip else run
            q = lambda du, t, dz: w.p(u + du, -t, z + t / run * rise + dz)
            K.face("md", TR, [q(-0.03, 0, 0.05), q(0.03, 0, 0.05), q(0.03, r, 0.05), q(-0.03, r, 0.05)], (0, 0, 1))
            for s in (-1, 1):
                K.face("hi", TR, [q(s * 0.03, 0, 0), q(s * 0.03, r, 0), q(s * 0.03, r, 0.05), q(s * 0.03, 0, 0.05)], (s * w.t[0], s * w.t[1], 0))


def hip(K):
    c = HIP_C
    quad = lambda d: [P(c, s * (HIP_HA + d), t * (HIP_HB + d)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ak.prism(K, mk.ring(quad(-0.6)), ROOF_Z, HIP_EAVE, S)            # stucco drum under the eave [seen sv]
    ring4 = quad(0)
    with K.tinted(METAL):
        ak.pitched(K, ring4, HIP_EAVE, HIP_RIDGE - HIP_EAVE, TR, hip=True)
    K.poly("lo", S, ring4, HIP_EAVE - 0.15, up=False)                # soffit
    for w in ak.walls(mk.ring(ring4)):
        seams(K, w.a, w.p(w.L, 0, 0)[:2], HIP_EAVE, HIP_HB, HIP_RIDGE - HIP_EAVE, True)
        with K.tinted(GUTTER):                                       # thin green gutter [seen sv]
            w.quad(K, "lo", TR, 0, w.L, HIP_EAVE - 0.15, HIP_EAVE)


def vault(K, c, width, length):
    """Pale ribbed barrel vault on a curb, axis along A [sat 2024, lidar]."""
    ring = mk.ring([P(c, s * length / 2, t * width / 2) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    ak.prism(K, ring, ROOF_Z, ROOF_Z + 0.35, S)
    z, rise = ROOF_Z + 0.35, VAULT_TOP - ROOF_Z - 0.35
    with K.tinted(MINT):
        ak.vault(K, P(c, -length / 2, 0), P(c, length / 2, 0), width, z, rise, TR, n=10)
    n = round(length / 0.6)
    with K.tinted(tuple(m * 0.9 for m in MINT)):
        for k in range(1, n):                                        # ribs across the vault
            a = -length / 2 + k * length / n
            p = [(width / 2 * math.cos(math.pi * j / 10), z + rise * math.sin(math.pi * j / 10)) for j in range(11)]
            for (b0, z0), (b1, z1) in zip(p, p[1:]):
                K.face("hi", TR, [P(c, a - 0.03, b0 * 1.012, z0 + 0.02), P(c, a + 0.03, b0 * 1.012, z0 + 0.02),
                                  P(c, a + 0.03, b1 * 1.012, z1 + 0.02), P(c, a - 0.03, b1 * 1.012, z1 + 0.02)], (BV[0] * b0, BV[1] * b0, 1))


def arc(w, uc, o, n=ARC):
    """The entry arch on wall w around u = uc, from left to right, plane offset o."""
    return [w.p(uc - ARCH_HALF * math.cos(math.pi * i / n), o, SPRING + ARCH_HALF * math.sin(math.pi * i / n)) for i in range(n + 1)]


def porch(K):
    """Entry gable [seen sv]: plain stucco front with a semicircular portal, horizontal slats in the arch, doors behind."""
    w, uc, deep = FRONT, FRONT.L / 2, -1.2
    u0, u1 = uc - ARCH_HALF, uc + ARCH_HALF
    K.face("lo", S, [w.p(0, 0, 0), w.p(u0, 0, 0), *arc(w, uc, 0), w.p(u1, 0, 0), w.p(w.L, 0, 0), w.p(w.L, 0, GABLE_EAVE),
                     w.p(uc, 0, GABLE_APEX), w.p(0, 0, GABLE_EAVE)], (*w.n, 0))
    head = [w.p(u0, -0.5, SLAT_Z), *arc(w, uc, -0.5), w.p(u1, -0.5, SLAT_Z)]
    face = [w.p(u0, 0, SLAT_Z), *arc(w, uc, 0), w.p(u1, 0, SLAT_Z)]
    with K.tinted(SLAT):
        K.face("lo_only", S, face, (*w.n, 0))
        K.face("md", S, head, (*w.n, 0))
    with K.tinted(tuple(c * 0.6 for c in SLAT)):
        for k in range(1, 11):
            z = SLAT_Z + 0.19 * k
            c = ARCH_HALF if z < SPRING else math.sqrt(max(ARCH_HALF ** 2 - (z - SPRING) ** 2, 0))
            w.quad(K, "md", S, uc - c, uc + c, z, z + 0.05, -0.48)
    for p, q, r, s in zip(face, face[1:], head[1:], head):           # reveal
        m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)
        c = w.p(uc, 0, SPRING)
        K.face("md", S, [p, q, r, s], tuple(c[k] - m[k] for k in range(3)))
    # two leaves: count [inferred], tree in front; dark maroon doors in a deep recess [seen sv]
    ak.entrance(K, w, u0, u1, doors=2, leaf=0.9, head=2.1, top=SLAT_Z, recess=-deep, glass=(S, BROWN), frame=(MU, BROWN), wall=S)
    # sides, roof
    zs = lambda b: GABLE_APEX - (GABLE_APEX - GABLE_EAVE) * b / (w.L / 2)
    for side, i in ((0, 19), (w.L, 21)):
        n = W[i].n
        K.face("lo", S, [w.p(side, 0, 0), w.p(side, -W[i].L, 0), w.p(side, -W[i].L, GABLE_EAVE), w.p(side, 0, GABLE_EAVE)], (*n, 0))
        K.face("lo", S, [w.p(side, -W[i].L, ROOF_Z), w.p(side, -GABLE_D, ROOF_Z), w.p(side, -GABLE_D, GABLE_EAVE), w.p(side, -W[i].L, GABLE_EAVE)], (*n, 0))
        s = 1 if side else -1
        eave = lambda o: w.p(uc + s * (w.L / 2 + OV), o, zs(w.L / 2 + OV) + 0.06)
        ridge = lambda o: w.p(uc, o, GABLE_APEX + 0.06)
        pts = [eave(OV), eave(-GABLE_D), ridge(-GABLE_D), ridge(OV)]
        with K.tinted(METAL):
            K.face("lo", TR, pts, (0, 0, 1))
        K.face("md", S, [(*p[:2], p[2] - 0.05) for p in pts], (0, 0, -1))
        a, b = pts[0], pts[1]
        if s < 0:
            a, b = b, a
        seams(K, a[:2], b[:2], a[2], w.L / 2 + OV, ridge(0)[2] - a[2], False)
        with K.tinted(METAL):
            ak.rod(K, "md", TR, w.p(uc + s * (w.L / 2 + OV), OV, pts[0][2] - 0.03), w.p(uc, OV, GABLE_APEX + 0.03), 0.06)    # rake trim
    b = ak.Wall(w.p(w.L, -GABLE_D, 0)[:2], w.p(0, -GABLE_D, 0)[:2])
    K.face("lo", S, [b.p(0, 0, ROOF_Z), b.p(b.L, 0, ROOF_Z), b.p(b.L, 0, GABLE_EAVE), b.p(b.L / 2, 0, GABLE_APEX), b.p(0, 0, GABLE_EAVE)], (*b.n, 0))


def build():
    K = ak.Kit()
    K.tint.update({S: STUCCO, BR: BRICK, RF: FLAT, GL: (1.0, 0.95, 0.87)})
    for i in range(len(W)):
        if i in BLOCKS:
            block(K, i)
        elif i not in PORCH:
            facade(K, i)
    # E door: OSM entrance node (14.9, 0.6) sits on a corner; door moved onto edge 4, look [inferred] no photo
    ak.entrance(K, W[4], *DOORS[4][:2], doors=1, leaf=0.9, head=2.1, top=2.4, recess=0.15, glass=GL, frame=MU, wall=S)
    red, dark = ((S, DOOR_RED), (MU, DOOR_RED)), ((S, BROWN), (MU, BROWN))
    for w, i, (g, f), kw in ((WD, 35, red, {}), (WG, 27, dark, {}),
                             (WC, 25, dark, dict(canopy=dict(out=2.0, z=2.55, thick=0.12, u=(0.15, 3.4), cols=[0.3, 3.25], mat=(TR, CAP))))):
        u0, u1, top = DOORS[i]
        ak.entrance(K, w, u0, u1, doors=1, leaf=u1 - u0 - 0.2, head=top, top=top, recess=0.12, glass=g, frame=f, wall=S, **kw)
    # flat roofs: the middle part has the higher parapet, also across the roof towards both wings [sat 2024]
    v = RING
    for ring, zt in ((v[7:14] + v[24:32], HIGH_Z), (v[13:20] + v[22:25], LOW_Z), (v[31:] + v[:8], LOW_Z)):
        with K.tinted(CAP):
            ak.parapet(K, ring, ROOF_Z, zt - ROOF_Z, S, TR, RF, t=0.3)
    for a, b in ((v[13], v[24]), (v[31], v[7])):
        ak.Wall(a, b).quad(K, "lo", S, 0, math.dist(a, b), ROOF_Z, HIGH_Z)
    hip(K)
    porch(K)
    for c, wd, L in VAULTS:
        vault(K, c, wd, L)
    return K


def eye(w, u, du, out, z=1.7, tz=1.6, lens=24.0, size=(1024, 640)):
    return ((w.p(u + du, out, z), w.p(u, 0, tz), lens), size)


CAMERAS["ent_NNW"] = eye(FRONT, FRONT.L / 2, -2.5, 11.0, tz=2.6)
CAMERAS["ent_E"] = eye(W[4], 1.9, 1.0, 5.0, tz=1.2, lens=20.0)
CAMERAS["ent_S"] = eye(WD, 2.0, -1.0, 6.0, tz=1.6, lens=20.0)
CAMERAS["ent_W"] = eye(WC, 2.6, 1.0, 7.0, tz=1.6, lens=20.0)


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, osm="way/4976775",
                  name="Child Care Centre", storeys=1,
                  notes="OSM way/4976775 (unnamed; matched by address/footprint, confirmed with Esri roof and UCalgary photos). "
                        "Ridge 9.3 m [lidar + City of Calgary 3D Buildings struct 1382987]. No committable photos; N and E "
                        "faces are inferred, W, S and NNW follow Street View of Jun 2026.")
