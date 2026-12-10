"""OO (Olympic Oval) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 5                         # committable reference photos in refs/
LO_MERGE = {"cf_concrete_grey": "cf_precast_cream", "cf_pavement": "cf_precast_cream",
            "cf_glass_skylight": "cf_glass_clear", "cf_mullion_silver": "cf_glass_clear",
            "cf_roof_grey": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Olympic Oval: stadium-plan speed-skating hall (1987) under a faceted precast lattice vault,
# 28 leaning precast buttresses, square-pavilion annex with glazed galleries on the NE side.
# Heights from NRCan LiDAR (refpack/REFS.md); z = 0 is the grade at the annex entrance
# (LiDAR datum 1109.7 m asl); the grade on the SW, S and W sides is ~1.3 m higher (berm).
EAVE = 8.4          # top of the precast fascia at the wall [lidar]
CROWN = 21.0        # ridge along the straight part of the hall [lidar]
PEXP = 1.6          # roof profile z = CROWN - (CROWN - EAVE) * (1 - w / R) ** PEXP, w = distance in from the wall [lidar fit]
RINGS = (0.0, 6.5, 13.5, 21.0, 29.0, 37.5)   # lattice rings (w); then the ridge line [sat: ~6 rows]
GLASS0, GLASS1 = 3.4, 6.3                     # clerestory band [seen ref1, ref2]
FASCIA_OUT = 0.35
BUT_TOP, BUT_LOW, BUT_OUT, BUT_FOOT, BUT_W = 7.6, 5.4, 6.5, 4.6, 1.2   # leaning buttress [seen ref1, sat]
ANNEX_ROOF, ANNEX_TOP = 6.8, 7.3              # annex parapet 7.3 [lidar]
GAL_RIDGE, GAL_HW = 8.5, 2.6                  # glazed galleries between the pavilions [sat, sv]
TERRACE = 0.7                                 # roof deck over the bermed rooms on the NE [lidar, plan B1]

OSM = [tuple(p) for p in O["osm_footprint"]]
OVAL_IDX = list(range(0, 9)) + list(range(35, 55))
ANNEX = OSM[9:35]                             # closes along the oval wall (34 -> 9)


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


def W2(u, v):
    return (C[0] + D[0] * u + N[0] * v, C[1] + D[1] * u + N[1] * v)


def UV(p):
    x, y = p[0] - C[0], p[1] - C[1]
    return (x * D[0] + y * D[1], x * N[0] + y * N[1])


def params():
    """CCW perimeter samples (u, angle deg, buttress?) shared by every roof ring.
    SW straight, SE arc, NE straight, NW arc; buttresses every 22 m on the straights and
    every 20 deg on the arcs (28 perimeter beams, PCI Journal 1987). The NE straight has extra
    samples at the annex ends (u 9.9, -6.2); its middle buttress falls inside the annex."""
    step = 2 * H / 10
    out = [(-H + step * k, -90.0, k % 2 == 1) for k in range(10)]
    out += [(H, -90.0 + 10 * i, i % 2 == 1) for i in range(18)]
    ne = [H, H - step, H - 2 * step, H - 3 * step, 9.9, -6.2, -H + 3 * step, -H + 2 * step, -H + step]
    out += [(u, 90.0, min(abs(abs(u) - 2 * step), abs(abs(u) - 4 * step)) < 0.1) for u in ne]
    out += [(-H, 90.0 + 10 * i, i % 2 == 1) for i in range(18)]
    return out


PAR = params()
NP = len(PAR)


def pos(r, s):
    """Perimeter sample s (fractional index) on the stadium ring of radius r."""
    k = math.floor(s) % NP
    f = s - math.floor(s)
    u0, a0, _ = PAR[k]
    u1, a1, _ = PAR[(k + 1) % NP]
    da = (a1 - a0 + 180) % 360 - 180
    u, a = u0 + (u1 - u0) * f, math.radians(a0 + da * f)
    return W2(u + r * math.cos(a), r * math.sin(a))


def zroof(w):
    return CROWN - (CROWN - EAVE) * max(0.0, 1 - w / R) ** PEXP


def seam(K, p, q, hw=0.1, h=0.12):
    """Low ridge along a facet edge: the lattice joints read as lines from above [sat]."""
    L = math.dist(p[:2], q[:2]) or 1.0
    f = (-(q[1] - p[1]) / L * hw, (q[0] - p[0]) / L * hw)
    for sg in (1, -1):
        a = (p[0] + sg * f[0], p[1] + sg * f[1], p[2] + 0.05)
        b = (q[0] + sg * f[0], q[1] + sg * f[1], q[2] + 0.05)
        K.face("md", "cf_roof_grey", [a, b, (q[0], q[1], q[2] + h), (p[0], p[1], p[2] + h)], (sg * f[0], sg * f[1], 0.3))


def roof(K):
    """Faceted lattice vault: rings staggered half a step, so the facets are triangles that
    fold at every ring (the diamond lattice in the satellite image)."""
    ws = list(RINGS) + [R]
    seams = []
    for i in range(len(ws) - 1):
        oa, ob = 0.5 * (i % 2), 0.5 * ((i + 1) % 2)
        za, zb = zroof(ws[i]), zroof(ws[i + 1])
        A = [(*pos(R - ws[i], k + oa), za) for k in range(NP)]
        B = [(*pos(R - ws[i + 1], k + ob), zb) for k in range(NP)]
        for k in range(NP):
            k1 = (k + 1) % NP
            if oa == 0:
                tris = ([A[k], A[k1], B[k]], [A[k1], B[k1], B[k]])
            else:
                tris = ([A[k], A[k1], B[k1]], [A[k], B[k1], B[k]])
            for t in tris:
                K.face("lo", "cf_roof_white", t, (0, 0, 1))
            if math.dist(A[k][:2], A[k1][:2]) > 3.0:          # no joints where the arc rings crowd round the focus
                seams += [(A[k], B[k]), (A[k1], B[k]) if oa == 0 else (A[k], B[k1])] + ([(A[k], A[k1])] if i else [])   # eave ring: under the fascia
    with K.tinted((0.92, 0.93, 0.94)):
        for p, q in seams:
            seam(K, p, q)


def oval_walls(K):
    ring = [pos(R, k) for k in range(NP)]
    for k, w in enumerate(ak.walls(ring)):
        p0, p1 = PAR[k], PAR[(k + 1) % NP]
        in_annex = p0[1] == 90.0 and p1[1] == 90.0 and -6.3 < (p0[0] + p1[0]) / 2 < 10.0
        w.quad(K, "lo", "cf_precast_cream", 0, w.L, GLASS1, EAVE)            # fascia plane (lo)
        w.box(K, "md", "cf_precast_cream", -0.04, w.L + 0.04, GLASS1, EAVE, 0, FASCIA_OUT)
        if in_annex:                                                          # hidden by the annex
            continue
        m0, m1 = (0.8 if p0[2] else 0.3), (0.8 if p1[2] else 0.3)
        ak.punched(K, w, 0, GLASS1, "cf_precast_cream", [(m0, w.L - m1, GLASS0, GLASS1)], "cf_glass_clear",
                   depth=0.22, mullion=1.6, frame="cf_mullion_silver")
        for z in (GLASS0 + (GLASS1 - GLASS0) / 3, GLASS0 + 2 * (GLASS1 - GLASS0) / 3):   # 3 pane rows [seen ref1]
            w.box(K, "md", "cf_mullion_silver", m0 + 0.005, w.L - m1 - 0.005, z - 0.03, z + 0.03, -0.22, -0.17)
        with K.tinted((0.86, 0.86, 0.85)):                                  # base panel joints [seen ref1]
            ak.piers(K, w, [(a + b) / 2 for a, b in ak.spaced(w.L, 0.05, 3.0, 1.2)], 0.05, 0, GLASS0 - 0.02, 0.02, "cf_precast_cream", tag="hi")


def buttresses(K):
    """Leaning precast slabs from the fascia down to a foot BUT_OUT out [seen ref1, ref2, sat]."""
    for k, (u, a, b) in enumerate(PAR):
        if not b:
            continue
        ar = math.radians(a)
        o = (D[0] * math.cos(ar) + N[0] * math.sin(ar), D[1] * math.cos(ar) + N[1] * math.sin(ar))  # outward
        t = (-o[1], o[0])
        p0 = pos(R, k)

        def q(sw, r, z):
            return (p0[0] + o[0] * r + t[0] * sw, p0[1] + o[1] * r + t[1] * sw, z)
        hw = BUT_W / 2
        top = [q(hw, 0, BUT_TOP), q(-hw, 0, BUT_TOP), q(-hw, BUT_OUT, 0), q(hw, BUT_OUT, 0)]
        low = [q(hw, 0, BUT_LOW), q(-hw, 0, BUT_LOW), q(-hw, BUT_FOOT, 0), q(hw, BUT_FOOT, 0)]
        K.face("lo", "cf_concrete_grey", top, (o[0], o[1], 1))
        K.face("lo", "cf_concrete_grey", low, (-o[0], -o[1], -1))
        for sg in (1, -1):
            side = [q(sg * hw, 0, BUT_LOW), q(sg * hw, 0, BUT_TOP), q(sg * hw, BUT_OUT, 0), q(sg * hw, BUT_FOOT, 0)]
            K.face("lo", "cf_concrete_grey", side, (t[0] * sg, t[1] * sg, 0))


def ccw(ring):
    a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(ring, ring[1:] + ring[:1]))
    return list(ring) if a > 0 else list(ring[::-1])


# annex: four square pavilions round a cross of glazed galleries crossing at G [sat]
G = (38.3, 22.9)
GV = UV(G)[1]


def gal_pt(s, t):
    """Annex point s m along D and t m along N from the gallery crossing."""
    return (G[0] + D[0] * s + N[0] * t, G[1] + D[1] * s + N[1] * t)


GAL_ENDS = (gal_pt(-15.2, 0), gal_pt(16.4, 0), gal_pt(0, 19.5))   # NW entrance [seen sv], SE, NE


# Entrances at the NW and SE gable ends of the glazed galleries: wall start (rounded) -> (u0, u1) of the doors.
# Positions [seen: OSM entrance=yes nodes at both gable ends, NW also seen in sv]; look NW [seen sv], SE [inferred]: a pair of
# glass doors with a transom under the gable's full-height glazing. Notes in refpack/REFS.md.
# NW [seen sv 2026-06 sv_ent_nw_close]: 6 leaves (3 pairs) in a row, light-silver frames, tall glass over a dark lower
# panel, no transom; a solid lettered fascia band above the doors (to z 3.0), the 4-tier glazed gable starts above it;
# flush with the wall, no canopy/steps/ramp; the fixed dark glazing either side is the neighbouring storefront.
# The OSM wall is only 3.4 m, so leaves are 0.47 m (real group ~5 m, leaf ~0.85 m) [inferred: width].
# SE: pair of doors with transom [inferred].
# value: (u0, u1, doors, leaf, head, top of hole, solid fascia band up to z (0 = none)).
ENT = {(32.3, 36.5): (0.05, 3.34, 6, 0.47, 2.4, 2.4, 3.0), (45.2, 8.0): (0.6, 2.7, 2, 0.95, 2.4, 3.0, 0.0)}


def annex_wall(K, w, ops):
    """ak.punched for an annex wall; entrance walls get the doors' hole left empty (glass above it)."""
    ek = ENT.get((round(w.a[0], 1), round(w.a[1], 1)))
    if not ek:
        ak.punched(K, w, 0, ANNEX_TOP, "cf_precast_cream", ops, "cf_glass_clear", depth=0.15,
                   mullion=1.5, frame="cf_mullion_silver")
        return
    e0, e1, nd, leaf, head, top, band = ek
    for a, b, z0 in ((0.0, e0, 0.0), (e1, w.L, 0.0), (e0, e1, top)):
        sub = ak.Wall(w.p(a, 0, 0)[:2], w.p(b, 0, 0)[:2])
        sops = [(max(o[0], a) - a, min(o[1], b) - a, max(o[2], z0, band if z0 == top else 0.0), o[3]) for o in ops
                if min(o[1], b) - max(o[0], a) > 0.5]
        ak.punched(K, sub, z0, ANNEX_TOP, "cf_precast_cream", sops, "cf_glass_clear", depth=0.15,
                   mullion=1.5, frame="cf_mullion_silver")
    ak.entrance(K, w, e0, e1, z=0.0, doors=nd, leaf=leaf, head=head, top=top, glass="cf_glass_clear",
                frame="cf_mullion_silver", wall="cf_precast_cream", stone="cf_concrete_grey")


def annex(K):
    ring = ccw(ANNEX)
    for w in ak.walls(ring):
        mid = w.p(w.L / 2, 0, 0)
        if abs(abs(UV(mid)[1]) - R) < 1.0 and abs(UV(mid)[0]) < H:              # against the oval wall: hidden
            continue
        ops = []
        for e in GAL_ENDS:                                                  # gallery gable ends: full-height glass
            uc = (e[0] - w.a[0]) * w.t[0] + (e[1] - w.a[1]) * w.t[1]
            off = (e[0] - w.a[0]) * w.n[0] + (e[1] - w.a[1]) * w.n[1]
            if abs(off) < 1.5 and -GAL_HW < uc < w.L + GAL_HW:
                ops.append((max(0.3, uc - GAL_HW), min(w.L - 0.3, uc + GAL_HW), 0.0, ANNEX_ROOF - 0.1))
        cuts = [0.0] + [u for o in sorted(ops) for u in (o[0] - 0.5, o[1] + 0.5)] + [w.L]
        for a, b in zip(cuts[::2], cuts[1::2]):                             # ground-floor storefront [seen sv]
            if b - a > 4.0:
                ops.append((a + 1.0, b - 1.0, 0.0, 3.0))
        annex_wall(K, w, ops)
        if w.L > 4.0:                                                       # precast panel joints [seen sv]
            for z in (4.4, 5.9):
                ak.band(K, w, z - 0.03, z + 0.03, 0.02, "cf_precast_cream", 0.0, w.L, tag="hi")
    ak.parapet(K, ring, ANNEX_ROOF, ANNEX_TOP - ANNEX_ROOF, "cf_precast_cream", "cf_concrete_grey", "cf_roof_grey")
    # glazed galleries: long arm from the oval wall to the NE face, cross arm NW-SE [sat]
    arms = [((0, R - GV - 0.3), (0, 19.5)), ((-15.2, 0), (0, 0)), ((0, 0), (16.4, 0))]
    for (s0, ta), (s1, tb) in arms:
        p0, p1 = gal_pt(s0, ta), gal_pt(s1, tb)
        L = math.dist(p0, p1)
        e = ((p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L)
        f = (-e[1], e[0])
        r4 = [(p0[0] - f[0] * GAL_HW, p0[1] - f[1] * GAL_HW), (p1[0] - f[0] * GAL_HW, p1[1] - f[1] * GAL_HW),
              (p1[0] + f[0] * GAL_HW, p1[1] + f[1] * GAL_HW), (p0[0] + f[0] * GAL_HW, p0[1] + f[1] * GAL_HW)]
        ak.pitched(K, r4, ANNEX_ROOF, GAL_RIDGE - ANNEX_ROOF, "cf_glass_skylight", end="cf_glass_skylight")
    # roof hatch on each pavilion [sat]
    ang = math.degrees(math.atan2(D[1], D[0]))
    for s, t in ((-8.8, -9.0), (-8.8, 9.0), (9.5, 9.0), (9.5, -9.0)):
        c = gal_pt(s, t)
        ak.prism(K, mk.rect(c[0], c[1], 1.6, 1.6, ang), ANNEX_ROOF, ANNEX_ROOF + 0.7,
                 "cf_concrete_grey", "cf_roof_grey", tag="hi")


def terrace(K):
    """Paved roof deck over the bermed rooms NW of the annex (plan B1 runs out here) [sat, lidar]."""
    ring = ccw([W2(-H, R), OSM[9], OSM[10], OSM[11], OSM[12], OSM[13], (-3.31, 64.03)])
    K.poly("lo", "cf_pavement", ring, TERRACE)
    for w in ak.walls(ring):
        mid = w.p(w.L / 2, 0, 0)
        if abs(UV(mid)[1] - R) < 1.0 or ak.on_ring(mid[:2], ANNEX, tol=0.3):   # against the oval / annex
            continue
        w.quad(K, "lo", "cf_concrete_grey", 0, w.L, 0, TERRACE)
        ak.railing(K, [w.p(0.2, -0.1, 0), w.p(w.L - 0.2, -0.1, 0)], TERRACE, "cf_mullion_silver")


def build():
    K = ak.Kit()
    K.tint["cf_precast_cream"] = (0.93, 0.91, 0.86)          # warm grey-beige precast [seen ref1, sv]
    K.tint["cf_roof_white"] = (0.74, 0.76, 0.79)              # light grey lattice vault [seen ref2, sat]
    roof(K)
    oval_walls(K)
    buttresses(K)
    annex(K)
    terrace(K)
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
    "sv_ent_nw": ak.sv_cam(24.3, 45.0, 2.5, 151, 0, 70, (1280, 577)),   # pano 1115a, sv_ent_nw_close.png
    "sv_ne": ak.sv_cam(*SV, 220, 5, 90, (1280, 800)),
    "sv_ne150": ak.sv_cam(*SV, 150, 8, 80, (1280, 800)),
    "sv_ne255": ak.sv_cam(*SV, 255, 8, 80, (1280, 800)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Olympic Oval", storeys=3,
                  notes="heights from NRCan LiDAR 2020; z 0 = annex entrance grade, SW/S/W grade ~+1.3 m; "
                        "buttress count from PCI Journal (28 beams); terrace deck height inferred")


if __name__ == "__main__":
    main()
