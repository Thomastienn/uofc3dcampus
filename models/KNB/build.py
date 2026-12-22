"""KNB (Kinesiology Block B) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/KNB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: KNB.blend, KNB.glb (hi), KNB_md.glb, KNB_lo.glb, meta.json, renders/.

The plan is laid out on the building grid (u, v): u runs 29.7 deg CCW from east (towards the NE),
v towards the NW; `P` rotates it into the model frame. Rings are CCW in (u, v), so edge i of a
ring faces out on its right. Heights are NRCan LiDAR roof levels (refs/view_only/lidar_heights.txt);
refpack/REFS.md lists every source.
Facades and roof follow the newest photos: Street View Jun 2024 (N wing NW front), UC Geospatial spheres Jul 2026
(hall NW face, court, NE end) and the City aerial of Sep 2026 (skylights, roof colours); the SE section only has a 2014 photo.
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
REFS = 2                         # committable reference photos in refs/ (both predate 2016, see REFS.md)
CAMERAS = {
    # guessed by hand: N wing from the N during the 2015 vertical expansion
    "ref1_badger_n": (((-60.0, 140.0, 1.6), (-5.0, 45.0, 8.0), 26.0), (768, 576)),
    # guessed: crop of a high oblique aerial from the SSE (pre-2015)
    "ref2_qyd_aerial_crop": (((484.0, -1196.0, 860.0), (54.0, -41.0, 5.0), 200.0), (840, 520)),
}
VIEWS = {                        # view-only Street View screenshots (refs/view_only/), ak.sv_cam from the pano URLs
    # heading 0 = N; the car pano is fitted to the storey lines and the wall ends of the photo, the spheres to the towers / block corners
    "sv_nwing_nw": ak.sv_cam(-16.94, 71.27, 3.95, 150, 0, 80, (1024, 428)),    # Google car, Jun 2024
    "sv_nwing_door": ak.sv_cam(-16.94, 71.27, 3.95, 168, -12, 30, (1024, 428)),
    "sv_hall_nw": ak.sv_cam(-39.56, 39.75, 2.6, 189, 0, 50, (1024, 428)),      # UC Geospatial sphere, Jul 2026
    "sv_hall_sw": ak.sv_cam(-89.2, -60.2, 2.6, 60, 0, 80, (1024, 576)),        # UC Geospatial sphere, Jun 2026
    "sv_ne_wing": ak.sv_cam(59.97, 28.71, 2.9, 295, 0, 80, (1024, 428)),       # UC Geospatial sphere, Jul 2026
    "sv_ne_wing_sw": ak.sv_cam(59.97, 28.71, 2.9, 225, 0, 80, (1024, 428)),
    "sv_se": ak.sv_cam(76.11, -11.68, 2.4, 270, 0, 80, (1024, 428)),           # Google trekker, May 2014
    "vo_top": (((-5.0, -12.5, 700.0), (-5.0, -12.49, 0.0), 132.0), (768, 768)),   # vs refs/view_only/sat_z20.jpg
}
LO_MERGE = {"cf_mullion_black": "cf_glass_dark", "cf_mullion_bronze": "cf_glass_dark",
            "cf_metal_white": "cf_precast_cream", "cf_metal_dark": "cf_glass_dark"}

CREAM, GLASS, MULL, ROOF = "cf_precast_cream", "cf_glass_dark", "cf_mullion_black", "cf_roof_white"
RIB, METAL, BRONZE = "cf_metal_dark", "cf_metal_white", "cf_mullion_bronze"
WALL = (0.92, 0.91, 0.9)         # precast panels; the smooth strip over each ribbon stays lighter [seen sv 2024/2026]
HALL_TINT = (0.84, 0.88, 0.92)   # the gym hall's precast is a cool grey next to the N wing's cream [seen sv_hall_nw 2026]
PAVERS = (0.72, 0.70, 0.64)      # grey-beige paver roofs [aerial Sep 2026]; only the N wing is white membrane
WHITE = (1.0, 1.0, 1.0)
BLUE = (0.36, 0.48, 0.78)        # round steel columns of the N wing front, tower hood frames [seen sv 2024/2026]
UNIT = (0.7, 0.72, 0.74)         # rooftop units
CLAD = (0.86, 0.92, 0.88)        # hall NW boards, dark grey-green [seen sv_hall_nw 2026]
BROWN = (0.86, 0.74, 0.7)        # N wing penthouse, dark brown ribbed metal [seen sv_nwing_nw 2024]

# -------------------------------------------------------------------- BUILD ----
AXIS = 29.7
F1, F2, F3, F4 = (0.9, 2.28), (5.2, 6.55), (9.73, 11.12), (14.25, 15.6)     # N wing ribbons [measured in sv_nwing_nw 2024]
N_BANDS = [F1, F2, F3, F4]
TWO_BANDS = [(0.9, 2.5), (5.4, 6.9)]                             # 2-storey blocks [seen 2014]
SET = 3.0                        # N wing front: F1-F2 set back behind the F3 band [measured, sv 2024]
Z_CAN = 2.9                      # underside of the F2 spandrel band


def P(p):
    return ak.rotate([p], AXIS)[0]


def ccw(xy):
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(xy, xy[1:] + xy[:1]))
    return xy if area > 0 else xy[::-1]


def R(pts):
    """uv ring -> CCW model-frame ring."""
    return ccw(ak.rotate(pts, AXIS))


def W(a, b):
    return ak.Wall(P(a), P(b))


def back(w, d):
    """The wall d metres behind w."""
    return ak.Wall(w.p(0, -d, 0)[:2], w.p(w.L, -d, 0)[:2])


# Entrances [osm]: the two "376 Collegiate Blvd" nodes are the SE-section door 376 (uv 59,-30.3) and the E-block
# court door (uv 58.6,-21.1) [seen sv 2014 / sv 2026]; the N wing NW front door is [seen sv 2024], the E-block NE door
# [seen sv 2026]. The hall NW face has NO doors [seen sv 2026]: blank grey precast. Door = (u0, u1, doors, leaf, head, top).
DARK = (MULL, (1.0, 1.0, 1.0))
D_NWING = (25.0, 26.9, 2, 0.82, 2.15, 2.5)              # N wing front, s along edge 12, in the set-back wall [seen sv 2024]
D_NEEND = (4.0, 5.4, 1, 0.95, 2.2, 2.5)                 # E-block NE face, edge 3 of the 1-storey ring [seen sv 2026]
D_COURT = (2.5, 5.5, 2, 1.0, 2.4, 2.9)                  # E-block court, edge 1 of the 1-storey ring [seen sv 2026]
D_376 = (26.2, 28.4, 2, 1.0, 2.3, 2.55)                 # SE section NE face, edge 1 [seen sv 2014]
_ENTS = {"nwing": (((38.7, 53.5), (-4.8, 53.5)), D_NWING), "ne_end": (((55.3, 7.6), (55.3, 27.9)), D_NEEND),
         "court": (((49, -21), (49, 7.6)), D_COURT), "d376": (((52.2, -57.6), (52.2, -21)), D_376)}
for _n, (_e, _d) in _ENTS.items():
    _w = W(*_e)
    _c = (_d[0] + _d[1]) / 2
    CAMERAS[f"ent_{_n}"] = ((_w.p(_c + 3.0, 11.0, 1.7), _w.p(_c, 0, 1.6), 24.0), (1024, 640))


def lights(K, a, b, c, d, nu, nv, tag="hi", bar=0.12):
    """Glazed plane a b c d (a -> b its foot, d -> c its head; c == d for a triangle) under a white pane grid."""
    K.face(tag, GLASS, [a, b, c, d] if c != d else [a, b, c])
    n = _normal(a, b, c)
    k = 0.04 / sum(x * x for x in n) ** 0.5
    at = lambda s, t: tuple((p + (q - p) * s) * (1 - t) + (e + (f - e) * s) * t + m * k
                            for p, q, e, f, m in zip(a, b, d, c, n))
    wide = sum((q - p) ** 2 for p, q in zip(a, b)) ** 0.5
    high = sum(((e + f - p - q) / 2) ** 2 for p, q, e, f in zip(a, b, d, c)) ** 0.5
    for i in range(nu + 1):
        s0, s1 = max(0, i / nu - bar / wide / 2), min(1, i / nu + bar / wide / 2)
        K.face("hi", METAL, [at(s0, 0), at(s1, 0), at(s1, 1), at(s0, 1)], n)
    for j in range(nv + (c != d)):
        t0, t1 = max(0, j / nv - bar / high / 2), min(1, j / nv + bar / high / 2)
        K.face("hi", METAL, [at(0, t0), at(1, t0), at(1, t1), at(0, t1)], n)


def _normal(a, b, c):
    p, q = [y - x for x, y in zip(a, b)], [y - x for x, y in zip(a, c)]
    return (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])


def gable_light(K, u0, u1, v0, v1, z, rise, nu, nv):
    """Gable skylight, ridge along u, glazed ends [aerial Sep 2026, lidar]."""
    ak.prism(K, rect(u0, v0, u1, v1), z, z + 0.4, METAL, None, tag="hi")
    zb, vm = z + 0.4, (v0 + v1) / 2
    A, B, C, D = ((*P(q), zb) for q in ((u0, v0), (u1, v0), (u1, v1), (u0, v1)))
    R0, R1 = (*P((u0, vm)), zb + rise), (*P((u1, vm)), zb + rise)
    lights(K, A, B, R1, R0, nu, nv)
    lights(K, C, D, R0, R1, nu, nv)
    lights(K, B, C, R1, R1, 4, 1)
    lights(K, D, A, R0, R0, 4, 1)


def pyramid_light(K, u, v, half, z, rise, n):
    ak.prism(K, rect(u - half, v - half, u + half, v + half), z, z + 0.3, METAL, None, tag="hi")
    c = [(*P((u + a * half, v + b * half)), z + 0.3) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    top = (*P((u, v)), z + 0.3 + rise)
    for a, b in zip(c, c[1:] + c[:1]):
        lights(K, a, b, top, top, n, 2, bar=0.1)


def joints(K, w, us, z0, z1):
    """Dark vertical panel joints."""
    with K.tinted((0.45, 0.44, 0.43)):
        for u in us:
            w.quad(K, "hi", CREAM, u - 0.025, u + 0.025, z0, z1, o=0.012)


def ribbons(K, w, ua, ub, z0, z1, bands, margin=0.8, strip=0.0):
    """Precast wall with recessed strip windows (only the bands that fit between z0 and z1); strip: height of
    the lighter smooth band over each ribbon."""
    bands = [(a, b) for a, b in bands if a > z0 + 0.3 and b < z1 - 0.3]
    with K.tinted(WALL):
        ak.punched(K, w, z0, z1, CREAM, [(ua + margin, ub - margin, a, b) for a, b in bands], GLASS, depth=0.15,
                   mullion=1.5, frame=MULL, u0=ua, u1=ub)
    for _, b in bands if strip else ():
        w.quad(K, "md", CREAM, ua, ub, b, b + strip, o=0.015)
        w.quad(K, "lo_only", CREAM, ua, ub, b, b + strip, o=0.03)


def under(K, w, ua, ub, zs, d, wins=(), door=None, cols=(), a_in=0.0, ends=(True, True)):
    """Covered way: precast wall d behind the wall plane, under a soffit at zs, with ribbon windows `wins`
    (u0, u1, z0, z1), `door` and square precast columns [seen sv_ne_wing_door/_sw 2026]."""
    g, a, t = back(w, d), ua + a_in, (*w.t, 0)
    K.face("lo", CREAM, [w.p(ua, 0, zs), w.p(ub, 0, zs), w.p(ub, -d, zs), w.p(ua, -d, zs)], (0, 0, -1))
    with K.tinted(WALL):
        for u, s, on in ((a, 1, ends[0]), (ub, -1, ends[1])):
            if on:
                K.face("lo", CREAM, [w.p(u, 0, 0), w.p(u, -d, 0), w.p(u, -d, zs), w.p(u, 0, zs)], tuple(c * s for c in t))
        for x0, x1 in ((a, door[0]), (door[1], ub)) if door else ((a, ub),):
            ak.punched(K, g, 0, zs, CREAM, [o for o in wins if x0 <= o[0] and o[1] <= x1], GLASS, depth=0.1, mullion=1.5,
                       frame=MULL, u0=x0, u1=x1)
        if door and door[5] < zs:
            g.quad(K, "lo", CREAM, door[0], door[1], door[5], zs)
    if door:
        ak.entrance(K, g, door[0], door[1], doors=door[2], leaf=door[3], head=door[4], top=door[5], recess=0.12,
                    glass=GLASS, frame=DARK, wall=CREAM, stone=CREAM,
                    opener=(door[1] + 0.35, 0.9) if door[2] == 2 else None)
    for u in cols:
        w.box(K, "md", CREAM, u - 0.25, u + 0.25, 0, zs, -0.55, -0.05, back=True)


class Curved(Pen):
    """Pen that wraps flat lettering (x along the wall, z up) onto the polyline `pts` (xy), 6 cm proud."""

    def __init__(self, K, mat, pts):
        super().__init__(K, mat)
        self.pts = pts

    def face(self, q, _uv, tint, facing=None):
        out, n = [], (0, -1, 0)
        for x, _, z in q:
            d = x
            for (ax, ay), (bx, by) in zip(self.pts, self.pts[1:]):
                seg = math.hypot(bx - ax, by - ay)
                if d <= seg or (bx, by) == self.pts[-1]:
                    break
                d -= seg
            ex, ey = (bx - ax) / seg, (by - ay) / seg
            n = (ey, -ex, 0)
            out.append((ax + ex * d + n[0] * 0.06, ay + ey * d + n[1] * 0.06, z))
        super().face(out, None, tint, n)


def crest(K, w, s, z):
    """University of Calgary arms, centre (s, z), 2.2 x 2.3 m, the ribbon left without its motto."""
    def poly(pts, rgb, o):
        with K.tinted(rgb):
            K.face("md", METAL, [w.p(s + a, o, z + b) for a, b in pts], (*w.n, 0))
    red, gold, dark, white = (0.66, 0.07, 0.05), (0.98, 0.66, 0.08), (0.08, 0.08, 0.1), (0.95, 0.95, 0.92)
    poly([(-0.8, 1.15), (-0.8, -0.1), (-0.55, -0.6), (0, -0.95), (0.55, -0.6), (0.8, -0.1), (0.8, 1.15)], red, 0.04)
    poly([(-0.72, 0.6), (-0.72, -0.08), (-0.5, -0.53), (0, -0.85), (0.5, -0.53), (0.72, -0.08), (0.72, 0.6)], gold, 0.045)
    for a in (-0.5, 0.5):                                                       # the two books in the chief
        poly([(a - 0.2, 0.73), (a + 0.2, 0.73), (a + 0.2, 1.03), (a - 0.2, 1.03)], white, 0.05)
    poly([(0.17 * math.cos(math.tau * i / 8), 0.88 + 0.17 * math.sin(math.tau * i / 8)) for i in range(8)], white, 0.05)
    for sg in (1, -1):                                                          # red flanks of the V, horns
        poly([(sg * 0.66, 0.35), (sg * 0.1, -0.7), (sg * 0.45, -0.45), (sg * 0.68, 0.0)][::sg], red, 0.05)
        poly([(sg * 0.14, 0.3), (sg * 0.5, 0.52), (sg * 0.36, 0.2)][::sg], dark, 0.055)
    poly([(-0.26, 0.32), (-0.13, -0.2), (0, -0.32), (0.13, -0.2), (0.26, 0.32)], dark, 0.06)     # bull's head
    for sg in (1, -1):
        poly([(0, -0.92), (sg * 0.6, -0.74), (sg * 1.1, -0.2), (sg * 0.93, -0.12), (sg * 0.52, -0.55), (0, -0.7)][::sg],
             white, 0.065)


def front(K, w):
    """N wing NW front, s from the stair block (0) to the SW corner (43.5) [measured in sv_nwing_nw, Jun 2024]:
    F1-F2 set back 3 m behind blue columns up to s 24.1, flush after it; the F2 band runs on as a box over the entrance."""
    s1, s2, box = 24.1, 30.8, 16.6                                  # flush block, end of the curved wall, canopy box
    L, zs, t, g = w.L, F2[1], (*w.t, 0), back(w, SET)
    ribbons(K, w, 0, L, zs, 13.9, [F3], 0.12, 0.6)
    joints(K, w, (2.0, 9.6, 17.1, 24.7, 31.7, 38.8), zs, F3[0])
    joints(K, w, (2.0, 9.6, 17.1, 24.7, 31.7, 38.8), F3[1], 13.9)
    K.face("lo", CREAM, [w.p(0, 0, zs), w.p(s1, 0, zs), w.p(s1, -SET, zs), w.p(0, -SET, zs)], (0, 0, -1))
    K.face("lo", CREAM, [w.p(s1, 0, Z_CAN), w.p(s2, 0, Z_CAN), w.p(s2, -SET, Z_CAN), w.p(s1, -SET, Z_CAN)], (0, 0, -1))
    d = D_NWING
    with K.tinted(WALL):
        for q, a, b, z0, z1, op in ((w, s1, L, Z_CAN, zs, (s1 + 0.1, L - 0.12, *F2)), (w, s2, L, 0, Z_CAN, (s2 + 0.1, L - 0.12, *F1)),
                                    (g, 0, s1, Z_CAN, zs, (0.4, s1 - 0.05, *F2)), (g, 0, s1 + 0.5, 0, Z_CAN, (0.4, s1 + 0.2, *F1))):
            ak.punched(K, q, z0, z1, CREAM, [op], GLASS, depth=0.12, mullion=1.5, frame=MULL, u0=a, u1=b)
        w.box(K, "lo", CREAM, box, s1, Z_CAN, 5.35, -SET, 0)
        for a, b, z0 in ((s1 + 0.5, d[0], 0), (d[1], s2 - 3.5, 0), (d[0], d[1], d[5])):
            g.quad(K, "lo", CREAM, a, b, z0, Z_CAN)
        joints(K, w, (31.7, 38.8), Z_CAN, F2[0])
        joints(K, g, (2.4, 9.9), Z_CAN, F2[0])
    K.face("lo", GLASS, [w.p(s1, 0, 5.35), w.p(s1, -SET, 5.35), w.p(s1, -SET, zs), w.p(s1, 0, zs)], tuple(-c for c in t))
    for a, b, q in ((s2, L, w), (0, s1 + 0.5, g)):                  # lighter strip over the ground ribbon
        q.quad(K, "md", CREAM, a, b, F1[1], Z_CAN, o=0.015)
    ak.entrance(K, g, d[0], d[1], doors=d[2], leaf=d[3], head=d[4], top=d[5], recess=0.12, glass=GLASS, frame=DARK,
                wall=CREAM, stone=CREAM)
    arc = [(s2 - 3.5 * math.cos(k * math.pi / 16), -SET + SET * math.sin(k * math.pi / 16)) for k in range(9)]
    for (sa, oa), (sb, ob) in zip(arc, arc[1:]):                    # curved precast wall beside the door
        n = (w.p(sa, ob, 0)[0] - w.p(sb, oa, 0)[0], w.p(sa, ob, 0)[1] - w.p(sb, oa, 0)[1], 0)
        for z0, z1, c in ((0, F1[1], WALL), (F1[1], Z_CAN, WHITE)):
            with K.tinted(c):
                K.face("lo", CREAM, [w.p(sa, oa, z0), w.p(sb, ob, z0), w.p(sb, ob, z1), w.p(sa, oa, z1)], n)
    with K.tinted(BLUE):
        for s, z0, z1 in ((2.0, 0, zs), (9.5, 0, zs), (17.1, 0, Z_CAN), (17.1, 5.35, zs), (24.65, 0, Z_CAN)):
            ak.prism(K, ccw(ak.circle(w.p(s, -0.8, 0)[:2], 0.27, 10)), z0, z1, METAL, None, tag="md")
    ak.railing(K, [w.p(s, 1.6, 0)[:2] for s in (-2.0, 1.5, 5.0, 8.5, 12.0)], 0.1, BRONZE)
    # names and arms fixed to the precast [seen sv_nwing_nw, sv_nwing_door, Jun 2024]
    ink = (0.13, 0.13, 0.17)
    crest(K, w, 3.45, 8.15)
    letters(Pen(K, METAL), "Roger Jackson Centre for Health and Wellness Research", w.p(21.4, 0.04, 7.7), 1.04,
            right=w.t, tint=ink, max_w=33.4)
    letters(Pen(K, METAL), "Sport Medicine Centre", w.p(28.5, 0.04, 3.9), 0.34, right=w.t, tint=ink, max_w=4.7)
    wrap = Curved(K, METAL, [w.p(sa, oa, 0)[:2] for sa, oa in arc])
    mid = sum(math.dist(w.p(*a, 0), w.p(*b, 0)) for a, b in zip(arc, arc[1:])) * 0.55
    for text, z, width in (("Sport Medicine", 1.73, 3.4), ("Centre", 1.23, 1.6)):
        letters(wrap, text, (mid, 0, z), 0.34, tint=ink, max_w=width)


def hallwall(K, w, ua, ub, z0, z1):
    """Blank grey precast [seen sv_hall_nw 2026: no doors] with panel joints every 7 m."""
    with K.tinted(HALL_TINT):
        w.quad(K, "lo", CREAM, ua, ub, z0, z1)
        joints(K, w, [ua + 3.5 + 7.0 * i for i in range(max(0, int((ub - ua - 3.6) // 7.0) + 1))], z0, z1 - 0.05)


def face(K, a, b, spans, top):
    """Facade on the uv edge a -> b: spans (u0, u1, z0, kind[, door]), u in metres along the edge."""
    w = W(a, b)
    for ua, ub, z0, kind, *dr in spans:
        door = dr[0] if dr else None
        ub = w.L if ub is None else ub
        if kind == "plain":
            with K.tinted(WALL):
                w.quad(K, "lo", CREAM, ua, ub, z0, top)
        elif kind == "hall":
            hallwall(K, w, ua, ub, z0, top)
        elif kind == "hallsw":                  # panel rows over a low strip of pale framed panes [seen sv_hall_sw 2026]
            hallwall(K, w, ua, ub, z0, top)
            with K.tinted((0.45, 0.45, 0.45)):
                for z in (2.7, 5.7, 8.7):
                    w.quad(K, "hi", CREAM, ua, ub, z - 0.025, z + 0.025, o=0.015)
            w.box(K, "md", MULL, 2.0, w.L - 2.0, 0.72, 2.18, 0, 0.04)
            with K.tinted((0.78, 0.82, 0.82)):
                for u0, u1 in ak.spaced(w.L - 4.0, 1.42, 1.5, 0.05):
                    w.quad(K, "md", METAL, 2.0 + u0, 2.0 + u1, 0.8, 2.1, o=0.055)
        elif kind == "n":                       # N wing: ribbon storeys to the corners
            ribbons(K, w, ua, ub, z0, top, N_BANDS, 0.12, 0.6)
        elif kind == "front":
            front(K, w)
        elif kind == "d376":                    # recessed bronze glazed pair, flush threshold, no canopy
            ribbons(K, w, ua, ub, 2.55, top, TWO_BANDS)
            ak.entrance(K, w, ua, ub, doors=door[2], leaf=door[3], head=door[4], top=door[5], recess=0.3,
                        glass=GLASS, frame=BRONZE, wall=CREAM, stone=CREAM)
        elif kind == "two":
            ribbons(K, w, ua, ub, z0, top, TWO_BANDS, strip=0.5)
            if z0 == 0:
                with K.tinted((0.75, 0.74, 0.72)):          # exposed-aggregate plinth [seen 2014]
                    ak.band(K, w, 0.0, 0.75, 0.04, CREAM, ua, ub)
        else:                                   # 1-storey blocks: deep precast fascia
            with K.tinted(WALL):
                w.quad(K, "lo", CREAM, 0, w.L, Z_CAN, top)
            if kind == "low":                   # over a covered way with a ribbon window
                under(K, w, 0, w.L, Z_CAN, 1.5, [(0.3, w.L - 0.3, *F1)], cols=[c for c in (3.5, 10.5) if c < w.L - 1])
            elif kind == "lowflush":
                ribbons(K, w, 0, w.L, 0, Z_CAN, [F1], 0.3)
            elif kind == "court":               # covered entrance, then a flush ribbon wall [seen sv_ne_wing_sw 2026]
                under(K, w, 0, 10, Z_CAN, 2.0, [(0.3, 2.2, 0.3, 2.5), (5.8, 9.7, 0.3, 2.5)], door, (1.0, 6.5, 9.6))
                ribbons(K, w, 10, w.L, 0, Z_CAN, [F1], 0.3)
            elif kind == "ne_s":                # turns the open corner at its far end
                under(K, w, 0, w.L - 1.6, Z_CAN, 1.6, [(0.4, 4.4, *F1)], ends=(True, False))
            elif kind == "ne":                  # corner column, window, door, smooth panel, covered way [seen sv_ne_wing_door 2026]
                under(K, w, 0, 6.1, Z_CAN, 1.6, [(1.8, 3.7, *F1)], door, (0.35,), a_in=1.6, ends=(False, True))
                with K.tinted(WALL):
                    w.quad(K, "lo", CREAM, 6.1, 10.6, 0, Z_CAN)
                with K.tinted((0.72, 0.73, 0.7)):
                    w.quad(K, "md", CREAM, 7.1, 10.3, 0.25, 2.6, o=0.02)
                under(K, w, 10.6, w.L, Z_CAN, 1.6, [(11, w.L - 0.4, 0.5, 2.5)], cols=(14.3,))


def mass(K, ring, roof_z, par, edges, roof_tint=PAVERS):
    """Facades (edges: {edge index: spans}), parapet and roof on a uv ring."""
    for i, spans in edges.items():
        face(K, ring[i], ring[(i + 1) % len(ring)], spans, roof_z + par)
    with K.tinted(roof_tint):
        ak.parapet(K, R(ring), roof_z, par, CREAM, CREAM, ROOF, t=0.3)


V0, Z0 = 22.9, 3.6               # hall NW: foot of the cladding [lidar, plan F01]
ARC = [(19.9 + 3.0 * math.cos(k * math.pi / 12), Z0 + 5.6 * math.sin(k * math.pi / 12)) for k in range(7)]   # (v, z)


def slope(K, u0, u1, k0, k1):
    """Gym hall NW face [seen sv_hall_nw 2026, lidar]: quarter-round lapped boards from the grey base wall up to 9.2 m,
    then a plain dark set-back wall leaning to the roof. k0, k1: draw an end cap."""
    prof = ARC + [(18.0, 11.7)]
    with K.tinted(CLAD):
        for i, ((va, za), (vb, zb)) in enumerate(zip(prof, prof[1:])):
            facing = (*P((0, zb - za)), va - vb)
            up = i >= len(ARC) - 1
            with K.tinted((0.8, 0.8, 0.8) if up else WHITE):
                K.face("lo", RIB, [(*P((u1, va)), za), (*P((u0, va)), za), (*P((u0, vb)), zb), (*P((u1, vb)), zb)], facing)
            if up:
                continue
            L = math.hypot(vb - va, zb - za)
            nv, nz = (zb - za) / L, (va - vb) / L
            n = max(1, round(L / 0.36))
            for j in range(n):                                   # laps: each board's lower edge stands 6 cm out
                v, z = va + (vb - va) * j / n, za + (zb - za) * j / n
                K.face("hi", RIB, [(*P((u0, v)), z), (*P((u1, v)), z), (*P((u1, v + nv * .06)), z + nz * .06),
                                   (*P((u0, v + nv * .06)), z + nz * .06)], (*P((0, va - vb)), za - zb))
            with K.tinted((0.45, 0.45, 0.45)):                   # vertical joints
                for u in us_of(u0, u1):
                    q = [(*P((u + du, v + nv * .08)), z + nz * .08) for du, v, z in
                         ((.07, va, za), (-.07, va, za), (-.07, vb, zb), (.07, vb, zb))]
                    K.face("hi", RIB, q, facing)
    with K.tinted(HALL_TINT):
        for u, s, on in ((u0, -1, k0), (u1, 1, k1)):
            if on:
                K.face("lo", CREAM, [(*P((u, v)), z) for v, z in [(18.0, 0.0), (V0, 0.0)] + prof], (*P((s, 0)), 0))
    w = W((u1, V0), (u0, V0))
    hallwall(K, w, 0, w.L, 0, Z0)
    with K.tinted((0.66, 0.7, 0.72)):                            # darker inset panels
        for u in us_of(u0, u1):
            w.quad(K, "md", CREAM, u1 - u - 3.2, u1 - u - 0.3, 0.3, Z0 - 0.5, o=0.02)
    with K.tinted(CLAD):
        ak.band(K, w, Z0 - 0.12, Z0 + 0.05, 0.1, RIB, 0, w.L)


def us_of(u0, u1):
    n = max(1, round((u1 - u0) / 7.0))
    return [u0 + (i + 0.5) * (u1 - u0) / n for i in range(n)]


def tower(K, uc):
    """Precast tower at the NW end of a roof monitor, with a pale panel over a rounded glass hood [seen sv_hall_nw 2026]."""
    vf = 24.6                                                    # [lidar]
    ring = [(uc - 3.4, 17.5), (uc + 3.4, 17.5), (uc + 3.4, vf), (uc - 3.4, vf)]
    with K.tinted(HALL_TINT):
        mass(K, ring, 15.6, 0.4, {0: [(0, None, 11.7, "plain")], 1: [(0, None, 0, "plain")],
                                  2: [(0, None, 0, "plain")], 3: [(0, None, 0, "plain")]})
        w = W((uc + 3.4, vf), (uc - 3.4, vf))
        with K.tinted((0.45, 0.45, 0.45)):
            for z in (3.6, 9.3, 12.6):
                w.quad(K, "hi", CREAM, 0, w.L, z - 0.03, z + 0.03, o=0.03)
    w.quad(K, "md", CREAM, 1.0, 5.8, 3.7, 9.2, o=0.02)
    pyramid_light(K, uc, 20.9, 2.4, 15.6, 0.6, 3)
    prof = [(2.35, 0.0), (2.35, 1.2), (2.1, 2.2), (1.4, 3.0), (0.3, 3.4)]          # (radius, z)
    at = lambda r, k, z: (*P((uc + r * math.cos(k * math.pi / 8), vf + r * math.sin(k * math.pi / 8))), z)
    for i, ((ra, za), (rb, zb)) in enumerate(zip(prof, prof[1:])):
        for k in range(8):
            m = (k + 0.5) * math.pi / 8
            with K.tinted(HALL_TINT if i == 0 else WHITE):
                K.face("lo", CREAM if i == 0 else GLASS, [at(ra, k, za), at(ra, k + 1, za), at(rb, k + 1, zb), at(rb, k, zb)],
                       (*P((math.cos(m), math.sin(m))), 0.3))
            if i:
                with K.tinted((0.42, 0.5, 0.66)):
                    ak.rod(K, "hi", METAL, at(ra, k, za), at(ra, k + 1, za), 0.05)
                    if k:
                        ak.rod(K, "hi", METAL, at(ra, k, za), at(rb, k, zb), 0.05)


def monitor(K, uc):
    """Roof monitor across the gym hall (LiDAR 14.9 m), a wider box with a pyramid skylight at its SE end."""
    ring = [(uc - 3.0, -33.0), (uc + 3.0, -33.0), (uc + 3.0, 17.5), (uc - 3.0, 17.5)]
    end = [(uc - 3.4, -40.5), (uc + 3.4, -40.5), (uc + 3.4, -33.0), (uc - 3.4, -33.0)]
    with K.tinted(HALL_TINT):
        mass(K, ring, 14.6, 0.3, {1: [(0, None, 11.7, "plain")], 3: [(0, None, 11.7, "plain")]}, roof_tint=(0.84, 0.8, 0.7))
        mass(K, end, 15.4, 0.4, {i: [(0, None, 11.7, "plain")] for i in range(4)}, roof_tint=(0.84, 0.8, 0.7))
    pyramid_light(K, uc, -36.75, 2.4, 15.4, 0.6, 3)


def penthouse(K):
    """N wing 4th storey clad in dark brown horizontal ribbed metal, louvres to the NW [seen sv_nwing_nw 2024, lidar]."""
    ring = [(29.1, 30.0), (38.7, 30.0), (38.7, 49.8), (29.1, 49.8)]
    with K.tinted(BROWN):
        for i, z0 in ((0, 13.3), (1, 16.9), (2, 13.3), (3, 13.3)):
            w = W(ring[i], ring[(i + 1) % 4])
            w.quad(K, "lo", RIB, 0, 15.5 if i == 1 else w.L, z0, 18.25)
            for k in range(12 if i > 1 else 0):
                w.box(K, "hi", RIB, 0, w.L, 13.95 + 0.36 * k, 14.1 + 0.36 * k, 0, 0.05)
    ak.parapet(K, R(ring), 17.7, 0.55, RIB, RIB, ROOF, t=0.3)
    w = W(ring[2], ring[3])
    for a, b in ((0.5, 1.1), (5.0, 6.35), (6.4, 7.75), (7.8, 9.2)):
        w.quad(K, "md", GLASS, a, b, 14.2, 17.3, o=0.07)


def rect(u0, v0, u1, v1):
    return R([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])


def hall_light(K):
    """Two glazed lean-tos of unequal length against one ridge: the stepped hall skylight [aerial Sep 2026, lidar]."""
    zb, zt, um = 12.3, 14.1, 0.3
    for ue, v0, v1, n in ((-3.2, -16.3, 1.8, 5), (3.7, -12.6, -1.9, 3)):
        ak.prism(K, rect(min(ue, um), v0, max(ue, um), v1), 11.7, zb, METAL, None, tag="hi")
        a, b = ((v1, v0) if ue < um else (v0, v1))
        A, B = (*P((ue, a)), zb), (*P((ue, b)), zb)
        T0, T1 = (*P((um, a)), zt), (*P((um, b)), zt)
        F0, F1_ = (*P((um, a)), zb), (*P((um, b)), zb)
        lights(K, A, B, T1, T0, n * 2, 2)
        K.face("hi", GLASS, [A, F0, T0], (*P((0, a - b)), 0))
        K.face("hi", GLASS, [B, F1_, T1], (*P((0, b - a)), 0))
    for v0, v1 in ((-16.3, -12.6), (-1.9, 1.8)):                 # the longer half's back wall
        K.face("hi", GLASS, [(*P((um, v0)), zb), (*P((um, v1)), zb), (*P((um, v1)), zt), (*P((um, v0)), zt)], (*P((1, 0)), 0))


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.97, 0.97, 0.98)

    # gym hall: blank precast SW/SE, curved boarded NW face; roof 11.7 [lidar]
    hall = [(-85, -42), (13.2, -42), (13.2, 19.5), (-1, 19.5), (-1, 18), (-85, 18)]
    mass(K, hall, 11.7, 0.4, {0: [(0, 13, 0, "hall"), (13, 78, 7.9, "hall"), (78, None, 4.7, "hall")],
                              1: [(0, 21, 8.8, "hall"), (21, 50.9, 4.7, "hall")],
                              2: [(0, None, 9.0, "plain")], 3: [(0, None, 9.0, "plain")],
                              4: [(0, 69.7, 11.7, "hall"), (69.7, None, 0, "hall")], 5: [(0, None, 0, "hallsw")]})
    for u0, u1 in ((-70.7, -56.9), (-50.1, -21.4), (-14.6, -1.0)):                    # between the towers
        slope(K, u0, u1, u0 == -70.7, False)
    for uc in (-53.5, -18.0):
        tower(K, uc)
        monitor(K, uc)
    hall_light(K)
    with K.tinted(UNIT):
        for u, v in ((10.8, -35), (5.3, -37), (7.6, -35), (3.6, -41), (-0.5, -39), (-30, -39), (-33, -40), (-68, -38), (-72, -39)):
            ak.prism(K, rect(u, v, u + 1.6, v + 1.6), 11.7, 12.6, METAL, METAL, tag="hi")     # small units [aerial, lidar]

    # link strip between the hall and the N wing (9.0) and the 1-storey court block (4.8)
    mass(K, [(-1, 19.5), (13.2, 19.5), (13.2, 24.4), (-1, 24.4)], 9.0, 0.4,
         {2: [(0, None, 4.8, "two")], 3: [(0, None, 0, "plain")]})
    mass(K, [(-1, 24.4), (13.2, 24.4), (13.2, 38.8), (-4.8, 38.8), (-4.8, 33.2), (-1, 33.2)], 4.8, 0.4,
         {3: [(0, None, 0, "low")], 4: [(0, None, 0, "lowflush")], 5: [(0, None, 0, "low")]})

    # N wing: 3 storeys (13.3); stair block, brown penthouse and corridor strip above it, 4-storey E part (17.7) [lidar]
    nw = [(13.2, 27.9), (51.7, 27.9), (51.7, 38.2), (49.5, 38.2), (49.5, 43.5), (48.9, 45.1), (47.7, 46.3), (46.2, 47.0),
          (44.5, 47.1), (44.5, 45.5), (38.7, 45.5), (38.7, 51.75), (38.7, 53.5), (-4.8, 53.5), (-4.8, 38.8), (13.2, 38.8)]
    mass(K, nw, 13.3, 0.6, {1: [(0, None, 0, "n")], 2: [(0, None, 0, "plain")], 3: [(0, None, 0, "n")],
                            **{i: [(0, None, 0, "plain")] for i in (4, 5, 6, 7)}, 11: [(0, None, F2[1], "plain")],
                            12: [(0, None, 0, "front")], 13: [(0, None, 0, "n")],
                            14: [(0, None, 4.8, "n")], 15: [(0, None, 4.8, "n")]}, roof_tint=WHITE)
    stair = [(38.7, 45.5), (44.5, 45.5), (44.5, 51.75), (38.7, 51.75)]
    mass(K, stair, 17.7, 0.6, {0: [(0, None, 13.3, "plain")], 1: [(0, None, 0, "plain")], 2: [(0, None, 0, "plain")],
                               3: [(0, None, 0, "plain")]}, roof_tint=WHITE)
    w = W(stair[2], stair[3])
    with K.tinted((0.45, 0.44, 0.43)):                                               # panel joints [seen sv_nwing_nw 2024]
        for z in (2.9, 6.0, 8.5, 11.6, 15.0):
            w.quad(K, "hi", CREAM, 0, w.L, z - 0.025, z + 0.025, o=0.012)
    penthouse(K)
    mass(K, [(38.7, 27.9), (43.5, 27.9), (43.5, 45.5), (38.7, 45.5)], 16.9, 0.3, {1: [(0, None, 13.3, "plain")]}, roof_tint=WHITE)
    e = [(13.2, 8.9), (51.7, 8.9), (51.7, 27.9), (13.2, 27.9)]
    mass(K, e, 17.7, 0.6, {0: [(0, None, 4.7, "n")], 1: [(0, None, 4.7, "n")], 2: [(0, None, 13.3, "n")],
                           3: [(0, 3.5, 4.8, "n"), (3.5, 8.4, 9.0, "n"), (8.4, None, 11.7, "n")]},
         roof_tint=WHITE)
    pyramid_light(K, 10, 47.5, 1.5, 13.3, 0.8, 2)
    pyramid_light(K, 0, 45.5, 1.5, 13.3, 0.8, 2)
    gable_light(K, 28.7, 45.3, 12.3, 19.8, 17.7, 1.8, 12, 2)
    with K.tinted(UNIT):                                                             # rooftop units [aerial, lidar]
        for u0, v0, u1, v1, z0, z1 in ((33.3, 31, 37.2, 34.8, 17.7, 18.6), (33.4, 41, 36, 43.3, 17.7, 19.2),
                                       (20.5, 38.4, 22.6, 42.2, 13.3, 16.4), (24.5, 39, 28.4, 42, 13.3, 14.4)):
            ak.prism(K, rect(u0, v0, u1, v1), z0, z1, METAL, METAL, tag="hi")

    # 1-storey block E of the hall (4.7) and the 2-storey SE section (8.8) with its gable skylight
    low = [(13.2, -21), (49, -21), (49, 7.6), (55.3, 7.6), (55.3, 27.9), (51.7, 27.9), (51.7, 8.9), (13.2, 8.9)]
    mass(K, low, 4.7, 0.5, {1: [(0, None, 0, "court", D_COURT)], 2: [(0, None, 0, "ne_s")], 3: [(0, None, 0, "ne", D_NEEND)],
                            4: [(0, None, 0, "plain")]})
    se = [(13.2, -57.6), (52.2, -57.6), (52.2, -21), (13.2, -21)]
    with K.tinted((0.93, 0.89, 0.85)):          # SE section reads grey-brown [seen sv_se 2014]
        mass(K, se, 8.8, 0.5, {0: [(0, 16.9, 0, "plain"), (16.9, None, 0, "two")],
                               1: [(0, D_376[0], 0, "two"), (D_376[0], D_376[1], 0, "d376", D_376), (D_376[1], None, 0, "two")],
                               2: [(0, 3.2, 0, "two"), (3.2, None, 4.7, "two")], 3: [(21, None, 4.7, "two")]},
             roof_tint=(0.77, 0.78, 0.75))
    gable_light(K, 21.6, 38.1, -47.6, -33.4, 8.8, 3.5, 11, 4)

    # S strip (4.7) and S lobe (7.9) against KNA; its 11.6 m stair/plant box [lidar]
    mass(K, [(-7, -57.6), (13.2, -57.6), (13.2, -42), (-7, -42)], 4.7, 0.4, {0: [(0, None, 0, "plain")]})
    lobe = [(-72, -71.7), (-7, -71.7), (-7, -42), (-72, -42)]
    mass(K, lobe, 7.9, 0.5, {0: [(0, None, 0, "plain")], 1: [(0, 14.1, 0, "plain"), (14.1, None, 4.7, "two")],
                             3: [(0, None, 0, "two")]})
    mass(K, [(-58, -62), (-50, -62), (-50, -42), (-58, -42)], 11.6, 0.4,
         {0: [(0, None, 7.9, "plain")], 1: [(0, None, 7.9, "plain")], 3: [(0, None, 7.9, "plain")]})
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, bearing=300.0), (640, 480)), **CAMERAS}     # the NW side carries the character
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Kinesiology Block B", storeys=4,
                  notes="Gym hall with two roof monitors and a curved ribbed NW face; N wing 3 storeys "
                        "plus 2016 4th-storey blocks. Shares its SE walls with KNA.")


if __name__ == "__main__":
    main()
