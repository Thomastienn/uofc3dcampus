"""OO (Olympic Oval) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Remodelled 2026-12-21 from Street View (Jun 2026), the City aerial (Sep 2026) and LiDAR (2020): roof of 124 flat
triangles traced from the aerial, sloped glazing beside the annex, overhanging annex pavilions, glazed entrance bay.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/OO/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: OO.blend, OO.glb (hi), OO_md.glb, OO_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import Pen, letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 5                         # committable reference photos in refs/
LO_MERGE = {"cf_mullion_silver": "cf_glass_blue", "cf_trim_white": "cf_metal_white", "cf_roof_grey": "cf_metal_white",
            "cf_pavement": "cf_precast_cream"}

# -------------------------------------------------------------------- BUILD ----
# Olympic Oval: 28-sided speed-skating hall (1987) under a folded lattice vault of large flat triangles in silver
# metal tiles, 28 leaning precast buttresses, and an annex of four overhanging precast pavilions round a glazed cross.
# Heights from NRCan LiDAR (refpack/REFS.md); z = 0 is the grade at the annex entrance
# (LiDAR datum 1109.7 m asl); the grade on the SW, S and W sides is ~1 m higher (berm).
# "sv" = Street View Jun 2026 (refs/view_only), "aerial" = City orthophoto Sep 2026, 0.094 m/px.
CREAM, METAL, GLASS, FRAME = "cf_precast_cream", "cf_metal_white", "cf_glass_blue", "cf_mullion_silver"
WHITE, SEAM = "cf_trim_white", "cf_roof_grey"
SILL, HEAD, FASCIA, EAVE = 3.4, 6.4, 7.8, 9.0   # clerestory, top of the cream fascia, roof edge [seen ref1, sv; lidar]
BUT_TOP, BUT_LOW, BUT_OUT, BUT_FOOT, BUT_W = 7.7, 5.6, 10.4, 7.9, 1.2   # buttress: line and reach [lidar], width [aerial]
LEAN_OUT, LEAN_Z = 4.3, 2.9                   # foot of the sloped glazing beside the annex [lidar, sv]
GREY = (0.84, 0.87, 0.88)                     # metal of the gutter band and copings [seen sv, ref1]
DOOR_BLUE, NAVY = (0.10, 0.20, 0.55), (0.06, 0.14, 0.33)   # [seen sv_hall_ne_a]
DECK = 0.3                                    # paved decks: 0.1 [lidar], raised so that the terrain does not show through

OSM = [tuple(p) for p in O["osm_footprint"]]
OVAL_IDX = list(range(0, 9)) + list(range(35, 55))


def stadium_fit(pts):
    """Axis centre C, unit axis d (towards SE), normal n (towards NE), half straight h, radius R."""
    a, b = OSM[7], OSM[36]                     # OSM NE straight
    L = math.dist(a, b)
    d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    n = (-d[1], d[0])
    cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    us = [(p[0] - cx) * d[0] + (p[1] - cy) * d[1] for p in pts]
    vs = [(p[0] - cx) * n[0] + (p[1] - cy) * n[1] for p in pts]
    R = (max(vs) - min(vs)) / 2
    vm, um = (max(vs) + min(vs)) / 2, (max(us) + min(us)) / 2
    return (cx + d[0] * um + n[0] * vm, cy + d[1] * um + n[1] * vm), d, n, (max(us) - min(us)) / 2 - R, R


C, D, N, H, R = stadium_fit([OSM[i] for i in OVAL_IDX])
BAY = H / 3                                   # 18.3 m between buttresses on the straights [aerial]
RIM = R - 0.7                                 # roof edge, inside the sloped gutter band


def W2(u, v):
    return (C[0] + D[0] * u + N[0] * v, C[1] + D[1] * u + N[1] * v)


def P3(u, v, z):
    return (*W2(u, v), z)


def rect(u0, u1, v0, v1):
    return [W2(u0, v0), W2(u1, v0), W2(u1, v1), W2(u0, v1)]


# the 28 corners, CCW: every 18.3 m on the straights, every 22.5 deg on the arcs, one buttress each [aerial]
NODES = ([(-H + BAY * k, -90.0) for k in range(6)] + [(H, -90 + 22.5 * i) for i in range(8)]
         + [(H - BAY * k, 90.0) for k in range(6)] + [(-H, 90 + 22.5 * i) for i in range(8)])


def ring(r):
    return [W2(u + r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for u, a in NODES]


def lattice():
    """Nodes and facets of one roof quarter in (|u|, |v|): traced from the aerial, heights = least-squares fit of
    these flat facets to the 1 m LiDAR DSM (residual 0.20 m). r = peaks at mid bay, x = low points between them."""
    def rim(t):
        return (H + RIM * math.sin(math.radians(t)), RIM * math.cos(math.radians(t)), EAVE)
    P = {"b": rim(22.5), "c": rim(45), "d": rim(67.5), "e": rim(90), "m": (72.3, 0, 19.3), "s": (88.2, 0, 14.6),
         "q": (80.6, 17.8, 15.3), "y": (72.3, 19.9, 15.8)}
    for k in range(4):
        P |= {f"p{k}": (BAY * k, RIM, EAVE), f"x{k}": (BAY * k, 22, 17.5), f"c{k}": (BAY * k, 0, 21.2), f"r{k}": (BAY * (k + 0.5), 22, 18.3)}
    T = []
    for k in range(3):
        j = k + 1
        T += [f"p{k} p{j} r{k}", f"p{k} x{k} r{k}", f"p{j} x{j} r{k}", f"r{k} x{k} c{k}", f"r{k} x{j} c{j}", f"r{k} c{k} c{j}"]
    T += ["p3 b r3", "p3 x3 r3", "r3 x3 c3", "r3 y m", "r3 c3 m", "b y r3", "b q y", "y q m", "b c q", "c d q", "q d s", "d e s", "q s m"]
    return P, [t.split() for t in T]


def bar(K, tag, mat, p, q, hw, h, lift=0.05):
    """Low tent-shaped strip along p -> q on a roof: joint of the vault, glazing bar of a skylight."""
    L = math.dist(p[:2], q[:2])
    f = (-(q[1] - p[1]) / L * hw, (q[0] - p[0]) / L * hw)
    for sg in (1, -1):
        a = (p[0] + sg * f[0], p[1] + sg * f[1], p[2] + lift)
        b = (q[0] + sg * f[0], q[1] + sg * f[1], q[2] + lift)
        K.face(tag, mat, [a, b, (q[0], q[1], q[2] + h), (p[0], p[1], p[2] + h)], (sg * f[0], sg * f[1], 0.3))


def lerp(p, q, t):
    return tuple(a + (b - a) * t for a, b in zip(p, q))


def roof(K):
    P, T = lattice()
    seams = {}
    for su in (1, -1):
        for sv in (1, -1):
            for t in T:
                f = [P3(su * P[k][0], sv * P[k][1], P[k][2]) for k in t]
                K.face("lo", METAL, f, (0, 0, 1))
                for p, q in zip(f, f[1:] + f[:1]):
                    seams[tuple(sorted((tuple(round(c, 3) for c in p), tuple(round(c, 3) for c in q))))] = 1
    with K.tinted((0.72, 0.75, 0.76)):                                      # dark joints ~0.3 m [aerial]
        for p, q in seams:
            bar(K, "lo", SEAM, p, q, 0.16, 0.14, -0.02)


def ribbon_bay(K, w):
    """Clerestory of 4 pane rows x 8 lights over precast base panels [seen ref1, sv_hall_ne_a]."""
    a, b = 0.9, w.L - 0.9
    ak.punched(K, w, 0, HEAD, CREAM, [(a, b, SILL, HEAD)], GLASS, depth=0.22, mullion=(b - a) / 8, frame=FRAME)
    for i in (1, 2, 3):
        z = SILL + (HEAD - SILL) * i / 4
        w.box(K, "md", FRAME, a + 0.005, b - 0.005, z - 0.03, z + 0.03, -0.22, -0.17)
    w.box(K, "md", CREAM, a - 0.3, b + 0.3, SILL - 0.25, SILL - 0.02, 0, 0.3)       # sill ledge
    with K.tinted((0.72, 0.72, 0.72)):                                              # gaps between the base panels
        for i in range(1, 8):
            u = a + (b - a) * i / 8
            w.quad(K, "hi", CREAM, u - 0.06, u + 0.06, 0, SILL - 0.27, 0.03)


def lean_to(K, w, u0, u1, door=None):
    """Glazing that slopes out over a glass and navy-panel ground storey [seen sv_hall_ne_a/b; SE side: aerial]."""
    def sl(u, f):
        return w.p(u, 0.25 + (LEAN_OUT - 0.25) * f, HEAD + (LEAN_Z - HEAD) * f)
    up = (*w.n, 1)
    K.face("lo", GLASS, [sl(u0, 0), sl(u1, 0), sl(u1, 0.64), sl(u0, 0.64)], up)
    with K.tinted((0.80, 0.84, 0.85)):                                      # translucent light panels
        K.face("lo", WHITE, [sl(u0, 0.64), sl(u1, 0.64), sl(u1, 1), sl(u0, 1)], up)
    w.box(K, "md", WHITE, u0, u1, LEAN_Z - 0.22, LEAN_Z - 0.02, LEAN_OUT - 0.3, LEAN_OUT + 0.12)
    g = LEAN_OUT - 0.15
    w.quad(K, "lo", GLASS, u0, u1, 0, LEAN_Z - 0.2, g)
    n = round((u1 - u0) / 1.4)
    us = [u0 + (u1 - u0) * i / n for i in range(n + 1)]
    for u in us[1:-1]:
        ak.rod(K, "md", FRAME, sl(u, 0), sl(u, 1), 0.035)
        w.box(K, "md", FRAME, u - 0.04, u + 0.04, 0, LEAN_Z - 0.2, g, g + 0.08)
    for f in (0.3, 0.64):
        ak.rod(K, "md", FRAME, sl(u0, f), sl(u1, f), 0.03)
    with K.tinted(NAVY):
        for i, (a, b) in enumerate(zip(us, us[1:])):
            if i % 3 and i != door:
                w.quad(K, "md", WHITE, a + 0.05, b - 0.05, DECK, LEAN_Z - 0.3, g + 0.04)
    if door:                                                                # white-framed glass door
        a, b = us[door] + 0.12, us[door + 1] - 0.12
        w.box(K, "hi", WHITE, a, b, DECK, DECK + 2.15, g, g + 0.06)
        for z0, z1 in ((0.2, 0.95), (1.1, 2.0)):
            w.quad(K, "hi", GLASS, a + 0.15, b - 0.15, DECK + z0, DECK + z1, g + 0.09)
    for u, sg in ((u0, -1), (u1, 1)):                                       # cheeks
        K.face("lo", GLASS, [w.p(u, 0, 0), w.p(u, g, 0), sl(u, 1), sl(u, 0), w.p(u, 0, HEAD)], (w.t[0] * sg, w.t[1] * sg, 0))


LINK = (-6.2, 9.9)                            # the annex link meets the hall between these u [OSM]


def hall(K):
    rs = ring(R)
    for i, w in enumerate(ak.walls(rs)):
        (ua, a0), (ub, a1) = NODES[i], NODES[(i + 1) % 28]
        mid = (ua + ub) / 2
        if a0 != 90 or a1 != 90 or abs(mid) > 2 * BAY:
            ribbon_bay(K, w)
            if a0 == a1 == 90 and mid < 0:                                  # two blue doors [seen sv_hall_ne_a]
                for u in (6.3, 16.0):
                    with K.tinted(DOOR_BLUE):
                        w.box(K, "md", WHITE, u, u + 1.05, 0, DECK + 2.1, 0, 0.06)
        elif mid > BAY:
            lean_to(K, w, 0, w.L)
        elif mid > 0:
            lean_to(K, w, 0, ua - LINK[1])
        elif mid > -BAY:
            lean_to(K, w, LINK[0] * -1, w.L)
        else:
            lean_to(K, w, 0, w.L, door=2)
    out, gut, rim = ring(R + 0.3), ring(R + 0.45), ring(RIM)
    ak.loft(K, "lo", CREAM, out, HEAD, out, FASCIA)
    with K.tinted(GREY):
        ak.loft(K, "lo", METAL, gut, FASCIA - 0.05, rim, EAVE)              # sloped metal gutter band [seen sv, ref1]
    for i in range(28):
        j = (i + 1) % 28
        for mat, a, b, z in ((CREAM, rs, out, HEAD), (METAL, out, gut, FASCIA - 0.05)):
            K.face("md", mat, [(*a[i], z), (*a[j], z), (*b[j], z), (*b[i], z)], (0, 0, -1))


def buttresses(K):
    """Leaning precast slabs from under the gutter to a foot 10 m out [seen ref1, sv; lidar]."""
    for (u, a), p0 in zip(NODES, ring(R)):
        if a == 90 and abs(u) < 1:                                          # inside the annex link
            continue
        ar = math.radians(a)
        o = (D[0] * math.cos(ar) + N[0] * math.sin(ar), D[1] * math.cos(ar) + N[1] * math.sin(ar))  # outward
        t = (-o[1], o[0])

        def q(sw, r, z):
            return (p0[0] + o[0] * r + t[0] * sw, p0[1] + o[1] * r + t[1] * sw, z)
        hw = BUT_W / 2
        zf = 0.0 if a == 90 else 0.15                                       # the lawn is higher off the NE side [lidar]
        tip = BUT_OUT * (1 - (zf + 0.3) / BUT_TOP)
        foot = BUT_FOOT * (1 - zf / BUT_LOW)
        prof = [(0, BUT_LOW), (0, BUT_TOP), (tip, zf + 0.3), (tip, zf), (foot, zf)]
        for (r0, z0), (r1, z1), f in zip(prof[1:], prof[2:], ((o[0], o[1], 1), (o[0], o[1], 0))):
            K.face("lo", CREAM, [q(hw, r0, z0), q(-hw, r0, z0), q(-hw, r1, z1), q(hw, r1, z1)], f)
        K.face("lo", CREAM, [q(hw, 0, BUT_LOW), q(-hw, 0, BUT_LOW), q(-hw, foot, zf), q(hw, foot, zf)], (-o[0], -o[1], -1))
        for sg in (1, -1):
            K.face("lo", CREAM, [q(sg * hw, r, z) for r, z in prof], (t[0] * sg, t[1] * sg, 0))


# ---- annex, in (u, v). Pavilion boxes and the slots between them [aerial, OSM]; heights [lidar, sv_ent_nw_close]
U0, U1, U2, U3 = -14.2, -1.6, 5.2, 17.2
V0, V1, V2, V3, V4 = 64.4, 77.6, 83.5, 95.0, 101.5
SET = 1.6                                     # ground storey behind the face of the boxes [seen sv, NW; other faces inferred]
SOFFIT, BOX, TOP = 2.55, 6.7, 7.3             # underside, top of the precast, top of the metal coping
SLOT, SLOT_TOP, RIDGE, SKY_HW = 7.0, 7.5, 8.45, 1.65   # roof of the glazed cross and its gabled skylight
UC, VC = 1.8, (V1 + V2) / 2                   # skylight axes
HALF_DOORS = 4.2                              # door group with its side lights, half width


def seg(ua, va, ub, vb):
    return ak.Wall(W2(ua, va), W2(ub, vb))


def base_wall(K, w):
    """Dark window band over a precast sill, under the overhang."""
    ops = [(0.7, w.L - 0.7, 0.55, 2.3)] if w.L > 3 else []
    ak.punched(K, w, 0, SOFFIT, CREAM, ops, GLASS, depth=0.12, mullion=1.7, frame=FRAME)


def end_face(K, w, wd, doors, leaf):
    """NW (and SE) end of the glazed cross: w = the wall between the pavilions, wd = the wider door storey."""
    ak.entrance(K, wd, 0, wd.L, doors=doors, leaf=leaf, head=2.1, top=2.1, recess=0.1, glass=GLASS, frame=FRAME, wall=CREAM, stone=CREAM)
    wd.box(K, "hi", FRAME, 0.05, wd.L - 0.05, 0.95, 1.03, -0.1, -0.055)     # mid rail: glass over a lower panel
    wd.quad(K, "lo", CREAM, 0, wd.L, 2.1, 2.7)
    pane = (SLOT - 2.7) / 4
    ak.curtain(K, w, 2.7, SLOT, GLASS, FRAME, mullion=w.L / 2, transoms=[2.7 + pane * i for i in (1, 2, 3)], bar=(0.08, 0.1))
    c = w.L / 2

    def g(u, z, o):
        return w.p(c + u, o, z)
    K.face("lo", GLASS, [g(-1.3, SLOT, 0.03), g(1.3, SLOT, 0.03), g(0, 7.95, 0.03)], (*w.n, 0))
    w.box(K, "md", FRAME, c - 0.04, c + 0.04, SLOT, 7.9, 0.03, 0.09)
    with K.tinted(GREY):                                                    # metal hood over the glass gable
        for s in (1, -1):
            f = [(s * 1.3, SLOT), (s * 1.85, SLOT), (0, RIDGE + 0.05), (0, 7.95)]
            K.face("lo", METAL, [g(u, z, 0.18) for u, z in f], (*w.n, 0))
            K.face("lo", METAL, [g(*f[1], 0.18), g(*f[2], 0.18), g(*f[2], -0.3), g(*f[1], -0.3)], (w.t[0] * s, w.t[1] * s, 1))
            K.face("md", METAL, [g(*f[0], 0.18), g(*f[3], 0.18), g(*f[3], 0.02), g(*f[0], 0.02)], (-w.t[0] * s, -w.t[1] * s, -1))


def name_over_doors(K, wd):
    """The bilingual name in dark raised letters on the lintel over the NW doors [seen Street View, Jun 2026]."""
    for text, du, width in (("Olympic Oval", -2.03, 2.7), ("Anneau olympique", 2.17, 3.7)):
        letters(Pen(K, METAL), text, wd.p(wd.L / 2 + du, 0.04, 2.26), 0.29, right=wd.t, tint=(0.22, 0.22, 0.22),
                max_w=width)


def skylight(K, p, q, z0, z1, hw0, hw1=None, pitch=1.2):
    """Gabled glass roof along p -> q (u, v), eaves hw0 left and hw1 right, with its white pane grid [aerial]."""
    hw1 = hw1 or hw0
    L = math.dist(p, q)
    e = ((q[0] - p[0]) / L, (q[1] - p[1]) / L)
    for sg, hw in ((1, hw0), (-1, hw1)):
        def at(s, f):
            return P3(p[0] + e[0] * s - e[1] * sg * hw * f, p[1] + e[1] * s + e[0] * sg * hw * f, z1 + (z0 - z1) * f)
        K.face("lo", GLASS, [at(0, 0), at(L, 0), at(L, 1), at(0, 1)], (0, 0, 1))
        n = round(L / pitch)
        for i in range(n + 1):
            bar(K, "md", WHITE, at(L * i / n, 0), at(L * i / n, 1), 0.05, 0.09, 0.03)
        for f in ([0.5, 1.0] if hw > 2 else [1.0]):
            bar(K, "md", WHITE, at(0, f), at(L, f), 0.06, 0.12, 0.06)
    bar(K, "lo", WHITE, P3(*p, z1), P3(*q, z1), 0.12, 0.12, 0.03)


def annex(K):
    for (a, b), (c, d) in (((U0, U1), (V0, V1)), ((U2, U3), (V0, V1)), ((U0, U1), (V2, V3)), ((U2, U3), (V2, V3))):
        box = rect(a, b, c, d)
        ak.prism(K, box, SOFFIT, BOX, CREAM)
        with K.tinted((0.8, 0.8, 0.8)):
            K.poly("md", CREAM, box, SOFFIT, up=False)
        inner = ak.offset_ring(box, -0.35)
        with K.tinted(GREY):
            ak.loft(K, "lo", METAL, box, BOX, inner, TOP)
        with K.tinted((0.92, 0.91, 0.86)):
            ak.parapet(K, inner, TOP - 0.2, 0.2, METAL, METAL, "cf_pavement", lip=0.0)     # light gravel [aerial]
        hu, hv = (a + b) / 2, (c + d) / 2
        ak.prism(K, rect(hu - 0.8, hu + 0.8, hv - 0.8, hv + 0.8), TOP - 0.2, TOP + 0.5, METAL, METAL, tag="hi")   # roof hatch [aerial]
        for w, face in zip(ak.walls(box), (c == V0, b == U3, d == V3, a == U0)):
            if not face:
                continue
            with K.tinted((0.5, 0.5, 0.5)):                                 # panel joints: 3 rows, ~4 m panels [seen sv]
                for i in (1, 2):
                    z = SOFFIT + (BOX - SOFFIT) * i / 3
                    w.quad(K, "hi", CREAM, 0, w.L, z - 0.025, z + 0.025, 0.02)
                    w.quad(K, "hi", CREAM, w.L * i / 3 - 0.025, w.L * i / 3 + 0.025, SOFFIT, BOX, 0.025)
    # ground storey
    ua, ub, va, vb = U0 + SET, U3 - SET, V0 + SET, V3 - SET
    da, db = VC - HALF_DOORS, VC + HALF_DOORS
    for w in (seg(ua, va, LK[0], va), seg(LK[1], va, ub, va), seg(ub, va, ub, da), seg(ub, db, ub, vb), seg(ub, vb, KN[1], vb),
              seg(KN[0], vb, ua, vb), seg(ua, vb, ua, db), seg(ua, da, ua, va)):
        base_wall(K, w)
    end_face(K, seg(ua, V2, ua, V1), seg(ua, db, ua, da), 6, 1.0)           # NW: 3 pairs [seen sv_ent_nw_close]
    name_over_doors(K, seg(ua, db, ua, da))
    end_face(K, seg(ub, V1, ub, V2), seg(ub, da, ub, db), 2, 0.95)          # SE [inferred: pattern of the NW end, one pair]
    # roof of the glazed cross, its skylights, and the covered link to KNB
    cross = [W2(*p) for p in ((ua, V1), (U1, V1), (U1, V0), (U2, V0), (U2, V1), (ub, V1), (ub, V2), (U2, V2), (U2, V3), (U1, V3), (U1, V2), (ua, V2))]
    with K.tinted((0.92, 0.95, 0.93)):
        ak.prism(K, cross, SLOT, SLOT_TOP, METAL, SEAM)
        ak.prism(K, rect(*KN, V3, V4), SLOT, SLOT_TOP, METAL, SEAM)
    for w in (seg(KN[1], V3 - SET, KN[1], V4), seg(KN[1], V4, KN[0], V4), seg(KN[0], V4, KN[0], V3 - SET)):
        ak.punched(K, w, 0, SLOT, CREAM, [(1.0, w.L - 1.0, 0.0, 3.0)] if w.L > 7 else [], GLASS, depth=0.15, mullion=1.5, frame=FRAME)
    skylight(K, (ua - 0.1, VC), (ub + 0.1, VC), SLOT_TOP, RIDGE, SKY_HW)
    skylight(K, (UC, V0), (UC, V4), SLOT_TOP, RIDGE, SKY_HW)


LK, KN = (-2.3, 5.4), (U1, U2)             # width (u) of the glazed link to the hall and of the link to KNB
LK_EAVE = 6.6


def link(K):
    """Glazed link from the annex to the hall; it splays out to meet the sloped glazing [aerial, lidar, sv_hall_ne_a]."""
    v1 = 53.0
    skylight(K, (UC, R), (UC, V0 + SET), LK_EAVE, RIDGE, UC - LK[0], LK[1] - UC, pitch=1.3)
    for u, uo, s in ((LK[0], LINK[0], -1), (LK[1], LINK[1], 1)):
        w = seg(u, V0 + SET, u, v1) if s < 0 else seg(u, v1, u, V0 + SET)
        ak.curtain(K, w, 0, LK_EAVE, GLASS, FRAME, mullion=1.5, transoms=(2.6, 4.6))
        A, B, E, F = P3(u, R, LK_EAVE), P3(u, v1, LK_EAVE), P3(uo, R + LEAN_OUT, LEAN_Z), P3(uo, R, HEAD)
        K.face("lo", GLASS, [A, B, E], (0, 0, 1))
        K.face("lo", GLASS, [A, E, F], (0, 0, 1))
        K.face("lo", GLASS, [P3(u, v1, 0), P3(uo, R + LEAN_OUT, 0), E, B], (s * D[0] + N[0], s * D[1] + N[1], 0))
        bar(K, "md", WHITE, A, E, 0.05, 0.1, 0.05)                          # panes on the two planes, folded along A-E
        for i in range(1, 5):
            m = lerp(A, E, i / 5)
            bar(K, "md", WHITE, m, lerp(A, B, i / 5), 0.05, 0.1, 0.05)
            bar(K, "md", WHITE, m, lerp(A, F, i / 5), 0.05, 0.1, 0.05)
        ak.rod(K, "md", WHITE, B, E, 0.12)                                  # white edge beam
        for z in (0.0, 2.6):
            ak.rod(K, "md", FRAME, P3(u, v1, z + 0.05), P3(uo, R + LEAN_OUT, z + 0.05), 0.05)
        ak.rod(K, "md", FRAME, P3(uo, R + LEAN_OUT, 0), E, 0.06)


def decks(K):
    """Paved decks both sides of the link: banded paving on the NW one [aerial]."""
    v1 = 64.0
    n = 25
    us = [-H + (U0 + H) * i / n for i in range(n + 1)]
    for i, (a, b) in enumerate(zip(us, us[1:])):
        with K.tinted((0.90, 0.89, 0.86) if i % 2 else (0.76, 0.74, 0.72)):
            K.poly("lo", "cf_pavement", rect(a, b, R, v1), DECK)
    with K.tinted((0.90, 0.90, 0.86)):
        va, ua, ub = V0 + SET, U0 + SET, U3 - SET
        for pts in (((U0, R), (LINK[0], R), (LINK[0], R + LEAN_OUT), (LK[0], 53), (LK[0], va), (ua, va), (ua, v1), (U0, v1)),
                    ((LINK[1], R), (H, R), (H, v1), (ub, v1), (ub, va), (LK[1], va), (LK[1], 53), (LINK[1], R + LEAN_OUT))):
            K.poly("lo", "cf_pavement", [W2(*p) for p in pts], DECK)
    for w in (seg(ua, v1, -H, v1), seg(-H, v1, -H, R), seg(H, R, H, v1), seg(H, v1, ub, v1),
              seg(ua, V0 + SET, ua, v1), seg(ub, v1, ub, V0 + SET)):
        w.quad(K, "lo", CREAM, 0, w.L, 0, DECK)
    for a, b in (((U0 - 0.2, v1 - 0.1), (-H + 0.1, v1 - 0.1)), ((-H + 0.1, v1 - 0.1), (-H + 0.1, 57.0))):   # 3-rail steel railing [seen sv]
        w = seg(*a, *b)
        ak.railing(K, [W2(*a), W2(*b)], DECK, FRAME, post=2.4)
        for z in (0.4, 0.72):
            w.box(K, "hi", FRAME, 0, w.L, DECK + z, DECK + z + 0.04, -0.018, 0.018, back=True)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.86, 0.87, 0.86)                       # grey-beige precast [seen ref1, sv]
    K.tint[METAL] = (0.77, 0.78, 0.78)                       # silver-grey tiles (181, 182, 180) [aerial]
    roof(K)
    hall(K)
    buttresses(K)
    annex(K)
    link(K)
    decks(K)
    return K


# ------------------------------------------------------------------ cameras ----
SV = (21.8, 54.8, 2.5)          # UC Geospatial photo sphere N of the annex, Jun 2026 (refs/view_only/sv_ne*.png)
CAMERAS = {
    "ref2_thivierr": ((W2(-H - R - 100, 0) + (2.9,), W2(0, 0) + (7.0,), 48.0), (768, 573)),   # on the axis, NW of the NW arc [seen]
    "ent_nw": (((24.2, 43.5, 1.7), (30.7, 35.7, 1.6), 24.0), (1024, 640)),
    "ent_se": (((53.4, 1.1, 1.7), (46.6, 8.8, 1.6), 24.0), (1024, 640)),
}
VIEWS = {
    "vo_annex": (((-5.0, 85.0, 30.0), (35.0, 22.0, 3.0), 30.0), (1024, 640)),
    "vo_top": (((29.5, 4.95, 700.0), (29.5, 4.951, 0.0), 87.5), (768, 768)),
    "sv_ent_nw": ak.sv_cam(25.6, 42.8, 2.5, 151, 0, 70, (1280, 577)),   # pano 1115a moved 2.6 m to match, sv_ent_nw_close.png
    "sv_name": ak.sv_cam(25.6, 42.8, 2.5, 151, 2, 30, (1280, 577)),     # zoom on the lettering
    "sv_hall_ne_a": ak.sv_cam(24.3, 45.0, 2.5, 236, 0, 80, (1280, 577)),   # pano 1115a, sv_hall_ne_a.png
    "sv_hall_ne_b": ak.sv_cam(24.3, 45.0, 2.5, 297, 0, 80, (1280, 577)),   # pano 1115a, sv_hall_ne_b.png
    "vo_link": (((9.0, 47.0, 10.0), (14.3, 7.4, 3.0), 26.0), (1024, 640)),
    "vo_ne": (((85.0, 45.0, 30.0), (38.0, 20.0, 3.0), 30.0), (1024, 640)),
    "sv_ne": ak.sv_cam(*SV, 220, 5, 90, (1280, 800)),
    "sv_ne150": ak.sv_cam(*SV, 150, 8, 80, (1280, 800)),
    "sv_ne255": ak.sv_cam(*SV, 255, 8, 80, (1280, 800)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Olympic Oval", storeys=3,
                  notes="heights from NRCan LiDAR 2020; z 0 = annex entrance grade, SW/S/W grade ~+1.3 m; "
                        "roof lattice and 28 buttresses from the City aerial of Sep 2026")


if __name__ == "__main__":
    main()
