"""ES (Earth Sciences, 844 Campus Place NW, 1972) on the archkit pipeline (models/_tools/REMODEL.md).
Cream precast 10-storey tower beside a 2-storey podium. Facade system on both: bays of 3 + 3 split windows set 0.3 m
back between tapering fins, with a sloped sill below and a proud spandrel above, bays parted by dark vertical slots and
plain pilasters. Stacked boxes with dark glass and fluted panels (ribs) at the middle of the W, N and E faces and in
front of the S core. Between tower and podium: a low joint with two skylights. Dark mechanical penthouse with a
gravel roof. B1 is exposed on the E side (Campus Place). Facts, photos and tags: refpack/REFS.md.

Entrances (OSM nodes via _tools/osm_doors.py):
  W: the glass link to ICT (x -33..-24.4, y -7.7..-1.5) has the doors, nodes (-29.9,-7.7) on its S face and
    (-30.0,-1.5) on its N face [seen sv 2026-06/07]. The link is ICT's (its OSM footprint and model); here only the
    opening from the link into ES, y -7.3..-2.0 [plan 01], look [inferred].
  W stair rib, y 18.2 [OSM node (-24.3,18.2)]: one pair of dark doors, flat path at grade (no steps), cream slab above,
    piers each side [seen sv 2026-07, sv_W4 / sv_W4_zoom].
  E vestibule (OSM footprint bump x 19.4..21.4, y -7.3..-2.0), bridge landing to MS [plan 01]; look [inferred: no photo].
Not modelled: OSM service node (26.0,21.9) access=no (NE areaway, see STR_HUT_ES); node (-17,-39.4) belongs to Science B.

Run inside Blender: import runpy; meta = runpy.run_path("/abs/models/ES/build.py")["main"]()
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
from lettering import Pen, letters  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 3                         # committable reference photos in refs/
CREAM, GLASS, DARK, TRIM = "cf_precast_cream", "cf_glass_dark", "cf_ribbed_dark", "cf_trim_dark"
FRAME, STONE, ROOFM, SKY = "cf_mullion_bronze", "cf_concrete_grey", "cf_roof_gravel", "cf_glass_skylight"
LO_MERGE = {TRIM: GLASS, DARK: GLASS, FRAME: GLASS, STONE: CREAM, SKY: GLASS}

# Plan outlines sit 0.6 m east of OSM way/539325873 (same size); shift them west onto OSM.
DX = -0.6
STOREY = 3.95                    # F02-F10
F02 = 5.05                       # F01 is taller [seen daderot153: window rows 197 px apart, then 138; link roof 5.08 in the lidar]
POD = F02 + STOREY               # podium roof 9.0 [lidar 9.0, F01 at datum + 4.36]
B1, ZB = -4.4, -4.8              # B1 floor = Campus Place ground E of the tower [lidar -4.4..-4.6]; walls stop 0.4 below
ROOF = POD + 8 * STOREY          # F03-F10; 40.6 [lidar 40.7]
PAR = 0.8                        # tower parapet
P1_H = 5.8                       # dark mechanical penthouse; roof 46.4 [lidar]
CORE_H = 6.6                     # cream stair/lift core above the roof
TFL = [0.0] + [F02 + i * STOREY for i in range(9)]
PFL = [0.0, F02]

# One storey of the facade, heights above its floor [proportions seen daderot153]: sill lip, slope, glass, spandrel
LIP0, LIP1, SILL, HEAD, SPAN = 0.2, 0.4, 0.95, 2.6, 3.6
DEEP, INSET, PROUD, FIN = 0.3, 0.12, 0.14, 0.12      # glass, slots behind the wall plane; lips and spandrels, fins in front of it

# ref1: from Campus Place (bus stop), NE corner top + base, SE corner top, E rib and N bump tops; eye 1.6 m,
# roll 0; rms ~24 px (base and far roof picks loose). ref3: 4 tower-roof points, eye 1.7 m, lens 39 mm, roll 0
# fixed (phone, portrait); rms ~7 px.
CAMERAS = {
    "ref1_daderot152": ({"loc": (50.13, 65.361, 1.6), "euler": (1.914, 0.0, -3.963), "lens": 42.0}, (512, 768)),
    "ref3_jgcab_sw": ({"loc": (-106.782, -71.655, 1.7), "euler": (1.77, 0.0, -0.877), "lens": 39.0}, (576, 768)),
    "ent_w": (((-35.0, -8.5, 1.7), (-24.4, -4.65, 1.6), 24.0), (1024, 640)),            # opening to the ICT link
    "ent_rib": (((-36.0, 12.0, 1.7), (-25.0, 19.5, 1.6), 24.0), (1024, 640)),           # W stair-rib entrance
    "ent_e": (((33.0, -14.0, 1.7), (21.4, -4.65, 1.6), 24.0), (1024, 640)),             # E vestibule
}
# Street View, UC Geospatial panos (view-only): W path (-43.7, 20.8) Jul 2026; SW path (-37.8, -61.0) Jun 2026; lawn N of MS
# (68.7, 33.8) Jul 2026. z = ground + 2.5 [inferred pano height].
VIEWS = {"sv_W4": ak.sv_cam(-43.7, 20.8, 1.8, 90, 0, 80, (768, 346)),
         "sv_W4_zoom": ak.sv_cam(-43.7, 20.8, 1.8, 88, -5, 25, (768, 346)),
         "sv_S_tower": ak.sv_cam(-37.8, -61.0, 1.8, 24, 20, 35, (1024, 462)),
         "sv_E_base": ak.sv_cam(68.7, 33.8, -1.5, 232, 2, 25, (1024, 462)),
         "vo_sv_sign": ak.sv_cam(4.3, 73.8, 1.5, 180, 12, 25, (1280, 800)),   # [seen sv Jul 2026] the name on the N rib
         "vo_top": (((-2.7, 6.0, 700.0), (-2.7, 6.001, 0.0), 300.0), (768, 768))}

TOWER = [(-23.8, -1.8), (19.5, -1.8), (19.5, 41.2), (-23.8, 41.2)]            # F01-F10 (plan 03), ribs apart
RIB, RIB_OUT = 3.8, 1.3                                                       # stair ribs W, E and N, middle of each face
PODIUM = [(-23.8, -28.0), (19.4, -28.0), (19.4, -7.3), (-23.8, -7.3)]         # F01-F02 [aerial 2026]; link S of y -28 is SB
JOINT = [(-23.8, -7.3), (19.4, -7.3), (19.4, -1.8), (-23.8, -1.8)]            # F01 between podium and tower, open above F02 at both ends
JOINT2 = [(-18.1, -7.3), (13.7, -7.3), (13.7, -1.8), (-18.1, -1.8)]           # F02 part of it (plan 02 cut-outs W and E of it)
CORE_W = [(-9.9, -4.4), (5.5, -4.4), (5.5, 1.4), (-9.9, 1.4)]                 # core, wide part (P1 south)
P1 = [(-13.8, 1.4), (0.8, 1.4), (0.8, 33.1), (-13.8, 33.1)]                   # mechanical penthouse
E_VEST = [(19.4, -7.3), (21.4, -7.3), (21.4, -2.0), (19.4, -2.0)]             # E entrance vestibule (OSM)


def R(pts):
    return mk.ring([(x + DX, y) for x, y in pts])


def slot(K, w, a, b, zb, zt):
    """Dark ribbed vertical slot between a bay and a pilaster [seen daderot152/153, sv_W4 2026]."""
    w.quad(K, "md", DARK, a, b, zb, zt, o=-INSET)
    for u, s in ((a, 1), (b, -1)):
        K.face("md", CREAM, [w.p(u, -INSET, zb), w.p(u, 0, zb), w.p(u, 0, zt), w.p(u, -INSET, zt)], (w.t[0] * s, w.t[1] * s, 0))
    w.quad(K, "lo_only", DARK, a, b, zb, zt, o=0.05)


def bay(K, w, a, b, floors, zb, zt, win, n):
    """Bay a..b, one row of n windows in win = (u0, u1) per floor: fins, sloped sill on a lip, spandrel
    [seen daderot153, sv_E_base 2026]. A bay of 6 has a narrow pane in the middle. Rest of the bay: blank panel [seen sv_S_tower 2026]."""
    P = w.p
    wa, wb = win or (a, b)
    fw, gap = (0.2, 0.28) if n == 6 else (0.12, 0.0)       # thin posts on the S face
    pane = (wb - wa - fw * (n + (2 if gap else 1)) - gap) / n
    panes, u = [], wa + fw
    for i in range(n):
        panes.append((u, u + pane))
        u += pane + fw
        if gap and i == n // 2 - 1:
            u += gap + fw
    fins = [wa] + [p[1] for p in panes] + ([panes[n // 2][0] - fw] if gap else [])
    up, down, prev = (0, 0, 1), (0, 0, -1), zb

    def shelf(tag, z, o0, o1, facing, u0=a, u1=b):
        K.face(tag, CREAM, [P(u0, o0, z), P(u1, o0, z), P(u1, o1, z), P(u0, o1, z)], facing)

    def ends(z0, z1):
        for u, s in ((a, -1), (b, 1)):
            K.face("hi", CREAM, [P(u, 0, z0), P(u, PROUD, z0), P(u, PROUD, z1), P(u, 0, z1)], (w.t[0] * s, w.t[1] * s, 0))

    for f in floors:
        if f + LIP0 < zb:
            continue
        w.quad(K, "md", CREAM, a, b, prev, f + LIP0)
        shelf("hi", f + LIP0, 0, PROUD, down)
        w.quad(K, "md", CREAM, a, b, f + LIP0, f + LIP1, o=PROUD)
        for u0, u1 in ((a, wa), (wb, b)):                       # blank panels beside the windows
            if u1 - u0 > 0.01:
                w.quad(K, "md", CREAM, u0, u1, f + LIP1, f + HEAD, o=PROUD)
        K.face("md", CREAM, [P(wa, PROUD, f + LIP1), P(wb, PROUD, f + LIP1), P(wb, -DEEP, f + SILL), P(wa, -DEEP, f + SILL)], (*w.n, 1))
        w.quad(K, "md", GLASS, wa, wb, f + SILL, f + HEAD, o=-DEEP)
        shelf("hi", f + HEAD, -DEEP, PROUD, down, wa, wb)
        w.quad(K, "md", CREAM, a, b, f + HEAD, f + SPAN, o=PROUD)
        shelf("md", f + SPAN, 0, PROUD, up)
        ends(f + LIP0, f + LIP1)
        ends(f + HEAD, f + SPAN)
        for u in fins:
            w.quad(K, "md", CREAM, u, u + fw, f + LIP1, f + HEAD, o=FIN)
            for v, s in ((u, -1), (u + fw, 1)):
                o = 0 if min(v - a, b - v) < 0.01 else -DEEP     # behind the wall plane the slot has its own cheek
                K.face("hi", CREAM, [P(v, o, f + LIP1), P(v, FIN, f + LIP1), P(v, FIN, f + HEAD), P(v, o, f + HEAD)],
                       (w.t[0] * s, w.t[1] * s, 0))
        for p, q in panes:
            w.quad(K, "hi", FRAME, (p + q) / 2 - 0.035, (p + q) / 2 + 0.035, f + SILL, f + HEAD, o=0.03 - DEEP)
            w.quad(K, "lo_only", GLASS, p + 0.1, q - 0.1, f + SILL, f + HEAD, o=0.05)      # narrower: no fins shade it
        prev = f + SPAN
    w.quad(K, "md", CREAM, a, b, prev, zt)


def facade(K, w, items, floors, z0, z1):
    """Wall made of items ("p" pilaster | "s" slot | "b" bay, u0, u1[, window range, count]) under a proud top band.
    z0: wall foot, a number or a function of u."""
    zt = floors[-1] + SPAN
    foot = z0 if callable(z0) else lambda u: z0
    for kind, a, b, *win in items:
        zb = foot(a)
        w.quad(K, "lo_only", CREAM, a, b, zb, z1)
        if kind == "p":
            w.quad(K, "md", CREAM, a, b, zb, zt)
        elif kind == "s":
            slot(K, w, a, b, zb, zt)
        else:
            bay(K, w, a, b, floors, zb, zt, *(win or (None, 6)))
    w.quad(K, "md", CREAM, -0.1, w.L + 0.1, zt, z1 - 0.1, o=0.1)
    K.face("md", CREAM, [w.p(-0.1, 0.1, zt), w.p(w.L + 0.1, 0.1, zt), w.p(w.L + 0.1, -INSET, zt), w.p(-0.1, -INSET, zt)], (0, 0, -1))


def halves(L, mid):
    """Corner pilaster, slot, bay, slot, pilaster, slot, bay, slot, mirrored about a plain middle `mid` wide
    [seen daderot152/153, sv_W4]; mid = None: one half with a corner at both ends (podium W, E)."""
    corner, s, pil = 1.4, 0.5, 1.2
    H = (L - mid) / 2 if mid is not None else L - corner
    b = (H - corner - pil - 4 * s) / 2
    out, u = [], 0.0
    for kind, d in (("p", corner), ("s", s), ("b", b), ("s", s), ("p", pil), ("s", s), ("b", b), ("s", s)):
        out.append((kind, u, u + d))
        u += d
    if mid is None:
        return out + [("p", u, L)]
    return out + [("p", u, L - u)] + [(k, L - b_, L - a) for k, a, b_ in reversed(out)]


def stack(K, w, a, b, out, segs, side=0.0):
    """Stacked precast boxes ("box") with dark-framed glass ("win") and fluted panels ("flu") set back between them
    [seen daderot153, jgcab_sw, sv_S_tower 2026]. side: depth of the cream cheeks beside the glass (ribs)."""
    i, g = 0.35, out - 0.35
    for kind, z0, z1 in segs:
        if kind == "box":
            w.box(K, "md", CREAM, a, b, z0, z1, 0, out)
            continue
        m = GLASS if kind == "win" else DARK
        w.quad(K, "md", m, a + i, b - i, z0, z1, o=g)
        w.quad(K, "lo_only", m, a + i, b - i, z0, z1, o=out + 0.05)
        for u, v, s in ((a + i, a, -1), (b - i, b, 1)):
            n = (w.t[0] * s, w.t[1] * s, 0)
            K.face("md", m, [w.p(u, 0, z0), w.p(u, g, z0), w.p(u, g, z1), w.p(u, 0, z1)], n)
            v += 0.05 * s
            K.face("lo_only", m, [w.p(v, side, z0), w.p(v, g, z0), w.p(v, g, z1), w.p(v, side, z1)], n)
        if kind == "win":
            w.box(K, "hi", TRIM, a - 0.04, b + 0.04, z0, z0 + 0.12, 0, out + 0.05)       # dark cap on the box below
            W = b - a - 2 * i
            for t in (0.03, 0.18, 0.5, 0.82, 0.97):                                    # narrow, wide, wide, narrow pane
                w.quad(K, "hi", FRAME, a + i + t * W - 0.05, a + i + t * W + 0.05, z0 + 0.12, z1, o=g + 0.03)
    z0, z1 = segs[0][1], segs[-1][2]
    w.box(K, "lo_only", CREAM, a, b, z0, z1, 0, out)
    if side:
        for u0, u1 in ((a + 0.02, a + 0.42), (b - 0.42, b - 0.02)):
            w.box(K, "md", CREAM, u0, u1, z0 + 0.01, z1 - 0.01, 0, side)


def storeys(floors, zb):
    """stack() segments with the glass in line with the window rows [seen daderot152/153]; foot at zb."""
    segs = []
    for f, nxt in zip(floors, floors[1:] + [None]):
        segs += [("box", f if segs else zb, f + 0.95), ("win", f + 0.95, f + 2.6), ("box", f + 2.6, f + 3.55)]
        if nxt is not None:
            segs.append(("flu", f + 3.55, nxt))
    return segs


def skylight(K, x0, x1, y0, y1, z0, z1):
    """Glass lean-to rising from the podium edge to the core, light glazing bars [seen aerial 2026, jgcab_sw]."""
    K.face("lo", SKY, [(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1)], (0, -1, 1))
    K.face("lo", CREAM, [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0))
    for x, s in ((x0, -1), (x1, 1)):
        K.face("lo", SKY, [(x, y0, z0), (x, y1, z0), (x, y1, z1)], (s, 0, 0))
    e, k = 0.04, max(1, round((x1 - x0) / 1.4))
    at = lambda y: z0 + (z1 - z0) * (y - y0) / (y1 - y0) + e
    for i in range(k + 1):
        x = x0 + 0.04 + i * (x1 - x0 - 0.08) / k
        K.face("hi", STONE, [(x - 0.04, y0, at(y0)), (x + 0.04, y0, at(y0)), (x + 0.04, y1, at(y1)), (x - 0.04, y1, at(y1))], (0, -1, 1))
    ym = (y0 + y1) / 2
    K.face("hi", STONE, [(x0, ym - 0.04, at(ym - 0.04)), (x1, ym - 0.04, at(ym - 0.04)), (x1, ym + 0.04, at(ym + 0.04)), (x0, ym + 0.04, at(ym + 0.04))], (0, -1, 1))


def podium(K):
    """F01-F02 S of the tower, and the lower joint with the ICT link (W) and the MS bridge (E)."""
    ring, top = R(PODIUM), POD + 0.6
    ak.parapet(K, ring, POD, 0.6, CREAM, STONE, ROOFM, lip=0.14)
    pw = ak.walls(ring)                                        # 0 S, 1 E, 2 N, 3 W
    # S: Science B is not attached here; LiDAR falls from -1 (x<-13) to -4.3 at the E end, so B1 shows from u 10 [lidar]
    facade(K, pw[0], halves(pw[0].L, 4.1), [B1] + PFL, lambda u: -1.0 if u < 9 else ZB, top)       # [inferred, W end seen jgcab_sw]
    facade(K, pw[1], halves(pw[1].L, None), [B1] + PFL, ZB, top)                                   # [2 E windows seen sv_E_base 2026]
    facade(K, pw[3], halves(pw[3].L, None), PFL, -1.0, top)                                        # [seen jgcab_sw]
    facade(K, pw[2], [("p", 0, 1.4), ("s", 1.4, 1.85), ("p", 1.85, pw[2].L - 1.85),                # N, above the joint [seen sv_W4]
                      ("s", pw[2].L - 1.85, pw[2].L - 1.4), ("p", pw[2].L - 1.4, pw[2].L)], PFL, F02, top)

    jw = ak.walls(R(JOINT))                                    # 1 E, 3 W; roof level with the ICT link roof [lidar 5.08]
    K.poly("lo", ROOFM, R(JOINT), F02)
    jw[1].quad(K, "lo", CREAM, 0, jw[1].L, ZB, 0)
    jw[1].quad(K, "lo", CREAM, 0, jw[1].L, 0, F02)
    a, b, w = 0.2, 5.5, jw[3]                                  # opening into the ICT link, y -7.3..-2.0
    for u0, u1, z0, z1 in ((0, a, -1.0, F02), (b, w.L, -1.0, F02), (a, b, -1.0, 0), (a, b, 3.6, F02)):
        w.quad(K, "lo", CREAM, u0, u1, z0, z1)
    ak.entrance(K, w, a, b, z=0.0, doors=4, leaf=1.0, head=2.4, top=3.6, recess=0.9, glass=GLASS, frame=FRAME, wall=TRIM, stone=STONE)
    ak.prism(K, R(JOINT2), F02, POD + 0.2, CREAM, ROOFM)
    skylight(K, -14.5, -5.4, -7.3, -4.42, POD + 0.25, POD + 2.2)
    skylight(K, -0.2, 8.6, -7.3, -4.42, POD + 0.25, POD + 2.2)

    # E vestibule / bridge landing [plan 01, OSM]; wall 0 S, 1 E, 2 N, 3 W (against the joint)
    vw = ak.walls(R(E_VEST))
    for i in (0, 2):
        vw[i].quad(K, "lo", CREAM, 0, vw[i].L, ZB, 3.6)
    vw[1].quad(K, "lo", CREAM, 0, vw[1].L, ZB, 0)
    ak.entrance(K, vw[1], 0.4, vw[1].L - 0.4, z=0.0, doors=2, leaf=1.0, head=2.4, top=3.6, recess=0.3, glass=GLASS,
                frame=FRAME, wall=CREAM, stone=STONE)
    vw[1].quad(K, "lo", CREAM, 0, 0.4, 0, 3.6)
    vw[1].quad(K, "lo", CREAM, vw[1].L - 0.4, vw[1].L, 0, 3.6)
    K.poly("lo", ROOFM, R(E_VEST), 3.6)


def rib_w(K, w, a, b):
    """W stair rib: windows at the half landings, about 1 m above the rows beside them, over the door [seen sv_W4 2026]."""
    fl = [F02 - 2.79 + i * STOREY for i in range(9)]
    z = fl[-1] + 3.55
    stack(K, w, a, b, RIB_OUT, storeys(fl, 2.43) + [("flu", z, z + 0.4), ("box", z + 0.4, z + 1.35), ("win", z + 1.35, z + 2.3), ("box", z + 2.3, z + 2.8)],
          side=0.6)
    for u0, u1 in ((a, a + 0.5), (b - 0.5, b)):                # piers beside the recessed doors, low blocks at their feet
        w.box(K, "lo", CREAM, u0, u1, -1.0, 2.43, 0, RIB_OUT)
        w.box(K, "hi", CREAM, u0 - 0.05, u1 + 0.05, -1.0, -0.1, RIB_OUT, RIB_OUT + 0.8)
    d = ak.Wall(w.p(a + 0.5, RIB_OUT - 0.1, 0)[:2], w.p(b - 0.5, RIB_OUT - 0.1, 0)[:2])
    # one dark glass pair under a tall dark transom, flat path at grade -0.7, no steps or rails [seen sv_W4_zoom 2026]
    ak.entrance(K, d, 0, d.L, z=-0.7, doors=2, leaf=0.95, head=1.5, top=2.43, recess=0.5, glass=GLASS,
                frame=TRIM, wall=TRIM, stone=STONE, transom=(0.3, 0.3, 0.3))


def name_bar(K, w, u, z):
    """Dark bar with the white raised name on the N stair rib, over the F02 window [seen Street View, Jul 2026;
    commons daderot153, Sep 2013]."""
    w.box(K, "md", TRIM, u - 1.5, u + 1.5, z - 0.26, z + 0.26, RIB_OUT, RIB_OUT + 0.08)
    letters(Pen(K, STONE), "EARTH SCIENCES", w.p(u, RIB_OUT + 0.1, z - 0.13), 0.26, right=w.t, max_w=2.7)


def tower(K):
    ring, top = R(TOWER), ROOF + PAR
    ak.parapet(K, ring, ROOF, PAR, CREAM, STONE, ROOFM, lip=0.14)
    s, e, n, w = ak.walls(ring)
    L = s.L
    facade(K, e, halves(e.L, RIB), [B1] + TFL, ZB, top)
    facade(K, n, halves(n.L, RIB), TFL, -1.0, top)
    facade(K, w, halves(w.L, RIB), TFL, -1.0, top)
    # S, above the joint, either side of the core at u 13.9..29.3 [seen sv_S_tower 2026, jgcab_sw]
    facade(K, s, [("p", 0, 1.2), ("s", 1.2, 1.65), ("b", 1.65, 9.3, (5.9, 9.3), 3), ("s", 9.3, 9.75), ("p", 9.75, 10.65), ("s", 10.65, 11.05),
                  ("b", 11.05, 13.9, (11.05, 13.4), 2), ("p", 13.9, 29.3), ("s", 29.3, 29.75), ("b", 29.75, L - 1.65, (29.75, 33.15), 3),
                  ("s", L - 1.65, L - 1.2), ("p", L - 1.2, L)], TFL[2:], F02, top)
    for v, fl, zb in ((e, [B1] + TFL, ZB), (n, TFL, -1.0)):
        stack(K, v, v.L / 2 - RIB / 2, v.L / 2 + RIB / 2, RIB_OUT, storeys(fl, zb), side=0.6)
    rib_w(K, w, w.L / 2 - RIB / 2, w.L / 2 + RIB / 2)
    name_bar(K, n, n.L / 2, F02 + 3.07)


def core(K):
    """S core over the roof: blank cream block with dark panels between piers at the top, window stack in front."""
    top = ROOF + CORE_H
    ak.prism(K, R(CORE_W), POD, top, CREAM, ROOFM)
    w = ak.walls(R(CORE_W))[0]
    for a, b in ((0.9, 5.0), (5.9, 8.3), (9.6, 14.0)):         # [seen jgcab_sw, sv_S_tower 2026]
        w.quad(K, "lo", DARK, a, b, top - 3.6, top - 0.35, o=0.05)
    for a, b in ((0, 0.9), (5.0, 5.9), (8.3, 9.6), (14.0, w.L)):
        w.box(K, "md", CREAM, a, b, top - 4.0, top + 0.1, 0, 0.35)
    f = TFL[-1] + STOREY
    stack(K, w, 5.2, 10.2, 4.0, storeys(TFL[2:], POD) + [("flu", f - 0.4, f), ("box", f, f + 0.95), ("flu", f + 0.95, f + 1.8), ("box", f + 1.8, f + 3.3)])


def roof(K):
    with K.tinted((0.6, 0.57, 0.53)):
        ak.prism(K, R(P1), ROOF, ROOF + P1_H, DARK, DARK)
    K.poly("lo", ROOFM, mk.offset_ring(R(P1), -0.15), ROOF + P1_H + 0.05)      # gravel like the tower roof [seen aerial 2026]
    for x, y in ((-3.5, 29.4), (-2.1, 29.4), (-3.8, 25.0), (-3.8, 16.2), (-2.5, 15.1), (-5.6, 8.2), (-4.0, 10.7), (-2.2, 11.8)):
        ak.prism(K, mk.rect(x, y, 0.5, 1.1, 0), ROOF + P1_H + 0.05, ROOF + P1_H + 0.6, STONE, STONE, tag="hi")   # vents [seen aerial 2026]
    for x0, x1, y0, y1 in ((-24.1, -14.4, 25.8, 26.0), (0.2, 18.6, 25.8, 26.0), (-24.1, -14.4, 13.2, 13.4), (0.2, 18.6, 13.2, 13.4),
                           (-15.6, -15.4, 33.1, 40.9), (0.3, 0.5, 33.1, 40.9)):                                  # roof joints [seen aerial 2026]
        K.poly("hi", TRIM, mk.ring([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), ROOF + 0.04)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.96, 0.95, 0.97)          # neutral grey-beige [seen daderot152/153, sv 2026]
    K.tint[DARK] = (0.9, 0.8, 0.7)              # brown-black slots and louvres [seen daderot153, sv_S_tower 2026]
    podium(K)
    tower(K)
    core(K)
    roof(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Earth Sciences",
                  storeys="B1, F01-F10, P1, P2", notes="F01 floor = z 0; plan outlines shifted 0.6 m W onto OSM")


if __name__ == "__main__":
    main()
