"""ENF exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

As the building stands in 2026 (sources and dates: refpack/REFS.md): S and N faces of folded precast with
one-storey piers shifted half a bay per floor (folded), smooth E and W ends with two dark glazed slots, a
two-step top band and the school name with its gear (blank, glazed_slot, sign), P1 boxes on the roof.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ENF/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ENF.blend, ENF.glb (hi), ENF_md.glb, ENF_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 4                         # committable reference photos in refs/

# ref1-3: KartaView frames (768 x 432) from the road S/SE (joint fit of the first model, see
# refpack/REFS.md). The road is ~2.1 m below the S lawn (LiDAR), so the dashcam sits at z ~-0.8,
# under the z 0 render ground: cameras lifted to z 0.1, the building shows ~1 m low in the cmps.
CAMERAS = {"ref1_kv_se": (((49.7, -55.6, 0.10), (-0.7, 29.6, 14.2), 30.9), (768, 432)),
           "ref2_kv_se": (((41.1, -50.0, 0.10), (-43.0, 2.9, 11.7), 31.8), (768, 432)),
           "ref3_kv_s": (((50.7, -61.0, 0.10), (42.3, 38.5, 6.2), 23.0), (768, 432))}
# ref4_kv_w: KartaView 105702077 (CC BY-SA, = ENE's ref1) from the W parking lot at its GPS fix,
# yaw and lens set by eye, lifted from the lot (z -2.6) over the z 0 render ground: B1 is cut off.
CAMERAS["ref4_kv_w"] = (((-88.5, 25.9, 0.1), (11.5, 27.6, 17.7), 27.0), (768, 576))
# vo_top: straight down over refs/view_only/vo_esri_top.jpg cropped to px (350..1110, 410..810).
VIEWS = {"vo_top": (((2.0, -1.0, 1000.0), (2.0, -0.99, 0.0), 473.7), (760, 400))}
LO_MERGE = {"cf_metal_dark": "cf_glass_dark", "cf_metal_white": "cf_precast_cream",
            "cf_mullion_bronze": "cf_glass_dark", "cf_rooftop_mech": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Engineering Block F (1982), the unrenovated civil wing (re-clad still a proposal, Oct 2026).
# Heights below are drawn from the S/E lawn (LiDAR datum + 4.2) as z 0, then the whole model is
# moved by DZ: floor 01 (the model's z 0) is 1115.5 m asl (data/floor_levels.json 6.2, flush with
# ENE F1), 1.15 m above that lawn [lidar DTM -1.1..-1.2 along the S and E faces]. Ground falls to
# -3.4 (drawn) at the W face (loading yard) and -4.2 along the W half of the N face: B1 is exposed
# there, and along the W 6 m of the S face, where the lawn drops to the yard.
DZ = -1.15
CAMERAS = {n: (((l[0], l[1], l[2] + DZ), (t[0], t[1], t[2] + DZ), f), wh)    # the cameras move with it
           for n, ((l, t, f), wh) in CAMERAS.items()}
Z_W, Z_NW = -3.4, -4.2           # grade at the W face / NW face (LiDAR)
# Entrance cameras, eye level (drawn z + DZ). The W yard is under the z 0 render ground: render the
# ent_W* ones with MK_GROUND=-4.55 (see render_setup).
# Main entrance (E stair door) Street View: pano @51.079383,-114.1320465,1118a,80y,270h,90t (view-only)
VIEWS["sv_Eclose2"] = ak.sv_cam(40.3, -6.8, 2.5 + DZ, 270, 0, 80, (768, 346))
# S face and E face, Street View photospheres of Jun / Jul 2026 (sv_S2 fitted on 34 pier and roof points, 1 px)
VIEWS["sv_S2"] = ak.sv_cam(13.1, -36.9, 1.9 + DZ, 342.4, -2.3, 80.8, (1280, 577))
VIEWS["sv_E"] = ak.sv_cam(51.0, -4.6, 1.2 + DZ, 283, 0, 90, (1280, 577))
CAMERAS |= {n: (((x, y, z + 1.7 + DZ), (tx, ty, z + 1.5 + DZ), 24.0), (1024, 640)) for n, (x, y, z, tx, ty) in {
    "ent_Wload": (-36.0, -3.0, Z_W, -25.1, -7.4), "ent_Wman": (-33.0, -9.0, Z_W, -25.1, -3.0),
    "ent_Wstair": (-37.0, -4.0, Z_W, -26.85, 0.2), "ent_Estair": (41.0, -5.0, 0.0, 30.8, 0.1)}.items()}
ROOF = 14.5                      # LiDAR main roof 18.7 - 4.2
TOP = 15.1                       # parapet top
PH_E, PH_W = 20.2, 18.4          # P1 east box / west strip roofs (LiDAR 24.4, 22.6)
# Folded precast of the S and N faces, measured on sv_S2 (Jun 2026) rectified with the fitted camera
LEDGES = [0.9, 5.45, 9.87, 14.1] # undersides of floors 01, 02, 03 and of the top band
NOSE = 0.78                      # above this line under each ledge the wall leans back to the valley plane
BAY, PIER, FOLD = 3.03, 0.3, 0.42  # pier pitch and width; the fold crest and the pier front stand FOLD out
SILL, HEAD = 0.92, 3.0           # window above the ledge of its floor
WIN = (0.34, 1.2)                # window from the valley, along the fold
# floor 03 of the S face, half bays W to E, # = window [seen sv_S2, ref1, ref2]; x 16..18, 21..25 behind trees [inferred]
F03_S = ".##..######..##.###.##..######..##.."
CAP = 14.0                       # top band of the plain E and W walls
SLOT = 1.2                       # dark glazed slot on both sides of each stair bump
SLOT_WIN = [(1.9, 4.0), (6.4, 8.5), (10.75, 12.85)]    # its windows; dark panels between
CREAM_T = (0.98, 0.95, 0.91)     # smooth precast [seen sv_E, Jul 2026: sunlit (207, 196, 168)]
AGG = (0.8, 0.79, 0.75)          # rough aggregate panels, 0.87 of the smooth piers in the light [seen sv_S2]
GREY_ROOF = (0.8, 0.82, 0.84)    # main roof and east box: mid-grey membrane (City aerial, Sep 2026)
CREAM, GLASS, FRAME, DARK = "cf_precast_cream", "cf_glass_dark", "cf_mullion_bronze", "cf_metal_dark"
DOOR = dict(doors=1, leaf=0.9, recess=0.15, glass=GLASS, frame=FRAME)   # single glazed steel door [inferred]

# OSM way/270493220 without its collinear mid-edge nodes; the N edge between the nodes shared with
# ENE's south block (x -5.6..21.5) is pulled 5 cm S and gets no facade (ENE stands against it).
RING = mk.ring([(-25.1, 9.8), (-5.6, 10.05), (21.5, 10.35), (29.3, 10.4), (29.3, 2.5), (30.8, 2.5),
                (30.8, -1.4), (29.4, -1.4), (29.5, -12.2), (-25.1, -12.5), (-25.1, -1.7),
                (-26.9, -1.7), (-26.8, 2.2), (-25.0, 2.2)])
# P1 plan (refpack/plans/P1.png), checked on the Esri roof and the LiDAR grid
RING_PH_E = [(-1.8, -6.9), (17.1, -6.9), (17.1, 9.55), (-1.8, 9.55)]
# It stops E of the W stair, whose tower ends at the main roof [seen ref4] [lidar 14.6-15.2 at x -26..-24]
RING_PH_W = [(-21.15, -6.85), (-1.85, -6.85), (-1.85, 0.85), (-21.15, 0.85)]


def side(w):
    """Facade class of a wall: S, NW/NE (exposed N), shared (against ENE), E, W, short (bump sides)."""
    mx = w.p(w.L / 2, 0, 0)[0]
    if w.n[1] > 0.9:
        return "short" if w.L < 3 else "shared" if -5 < mx < 21 else "NW" if mx < 0 else "NE"
    if w.n[1] < -0.9:
        return "S" if w.L > 20 else "short"
    return "W" if mx < 0 else "E"


def u_at(w, x, y):
    """u of the point on wall w nearest to (x, y)."""
    return (x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1]


def tri(K, tag, mat, *pts, facing):
    K.face(tag, mat, pts, facing)


def folded(K, w, zb, wins):
    """S and N faces: every floor is a zigzag in plan, one-storey piers stand in its valleys, and each floor
    is shifted half a bay, so its ledge shows dark triangles beside the piers below [seen sv_S2, Jun 2026].
    wins: floor index (1 = floor 01) -> string of half bays, # = window."""
    n = 2 * max(1, round((w.L - PIER) / BAY))
    x = [PIER / 2 + i * (w.L - PIER) / n for i in range(n + 1)]
    lo_piers = []
    with K.tinted(AGG):
        w.quad(K, "lo", CREAM, 0, w.L, zb, LEDGES[0])                          # plinth in the valley plane
    for k in range(5):                                       # 0 plinth, 1-3 floors, 4 top band
        z0, z1 = (LEDGES[k - 1] if k else zb), (LEDGES[k] if k < 4 else TOP)
        valley = 1 if k in (1, 3) else 0                     # parity of the nodes that carry a pier
        o = [0.0 if i % 2 == valley else FOLD for i in range(n + 1)]
        zs = z1 - NOSE if k < 4 else z1
        row = wins.get(k, "")
        for i in range(n + 1):
            if i % 2 == valley:                              # pier: from the crest below up to the next ledge
                foot = zb if k <= 1 else z0 - NOSE
                a, b, F = x[i] - PIER / 2, x[i] + PIER / 2, FOLD
                w.quad(K, "md", CREAM, a, b, foot, z1, F)
                for u, s in ((a, -1), (b, 1)):
                    K.face("md", CREAM, [w.p(u, 0, foot), w.p(u, F, foot), w.p(u, F, z1), w.p(u, 0, z1)],
                           (w.t[0] * s, w.t[1] * s, 0))
                lo_piers.append((a, b, foot, z1))
        if k:
            pts = [(0.0, o[0]), *zip(x, o), (w.L, o[-1])]
            for i, ((u0, o0), (u1, o1)) in enumerate(zip(pts, pts[1:])):
                A, B = w.p(u0, o0, 0), w.p(u1, o1, 0)
                f = ak.Wall(A, B)
                P = [w.p(u0, o0, z0), w.p(u1, o1, z0), w.p(u1, 0, z0), w.p(u0, 0, z0)]
                K.face("md", CREAM, [p for j, p in enumerate(P) if j < 2 or (o0, o1)[3 - j]], (0, 0, -1))      # ledge soffit
                with K.tinted(AGG):
                    if row and 0 < i <= n and row[i - 1] == "#":
                        a, b = WIN if o0 == 0 else (f.L - WIN[1], f.L - WIN[0])
                        hole(K, f, z0, zs, (a, b, z0 + SILL, z0 + HEAD))
                    else:
                        f.quad(K, "md", CREAM, 0, f.L, z0, zs)
                    if k < 4:                                # the nose leans back to the valley plane
                        V0, C0, C1, V1 = w.p(u0, o0, zs), w.p(u1, o1, zs), w.p(u1, 0, z1), w.p(u0, 0, z1)
                        lean = (w.n[0], w.n[1], 0.3)
                        if o0 <= o1:
                            tri(K, "md", CREAM, V0, C0, V1, facing=lean), tri(K, "md", CREAM, C0, C1, V1, facing=lean)
                        else:
                            tri(K, "md", CREAM, V0, C0, C1, facing=lean), tri(K, "md", CREAM, V0, C1, V1, facing=lean)
                if k == 4:                                   # dark coping over the band [seen sv_S2]
                    K.face("md", DARK, [w.p(u, d, TOP + 0.02) for u, d in
                                        ((u0, -0.05), (u1, -0.05), (u1, o1 + 0.03), (u0, o0 + 0.03))], (0, 0, 1))
                    f.quad(K, "hi", DARK, 0, f.L, TOP - 0.08, TOP + 0.02, 0.03)
            for u, d, s in ((0.0, o[0], -1), (w.L, o[-1], 1)):                 # section of the fold at the wall ends
                if d:
                    with K.tinted(AGG):
                        K.face("md", CREAM, [w.p(u, 0, z0), w.p(u, d, z0), w.p(u, d, zs), w.p(u, 0, z1)],
                               (w.t[0] * s, w.t[1] * s, 0))
            lo_floor(K, w, x, z0, z1, row, k)
    for a, b, za, zc in lo_piers:
        w.quad(K, "lo_only", CREAM, a, b, za, zc, 0.25)


def hole(K, f, z0, z1, op):
    """One window in a slanted panel: reveals, dark frame, pane [seen sv_S2: single dark pane, thin dark frame]."""
    a, b, s, h = op
    n = len(K.parts[("lo_only", CREAM)]), len(K.parts[("lo_only", GLASS)])
    ak.punched(K, f, z0, z1, CREAM, [(a, b, s, h, FRAME)], GLASS, depth=0.14)
    for tag, mat in (("lo_only", CREAM), ("lo_only", FRAME)):                  # lo_floor draws the lo tier
        m = n[0] if mat == CREAM else 0
        del K.parts[(tag, mat)][m:], K.cols[(tag, mat)][m:]
    f.quad(K, "md", GLASS, a + 0.05, b - 0.05, s + 0.05, h - 0.05, -0.11)


def lo_floor(K, w, x, z0, z1, row, k):
    """The same floor flat for the lo tier: window row, and a dark strip for the shaded ledge."""
    with K.tinted(AGG):
        s, h = (z0 + SILL, z0 + HEAD) if "#" in row else (z0, z0)
        dark = z1 - 0.4 if k < 4 else z1
        w.quad(K, "lo_only", CREAM, 0, w.L, z0, s)
        w.quad(K, "lo_only", CREAM, 0, w.L, h, dark)
        with K.tinted((0.6, 0.6, 0.6)):
            w.quad(K, "lo_only", CREAM, 0, w.L, dark, z1)
        u = 0.0
        for i, c in enumerate(row):
            if c == "#":
                a, b = WIN if i % 2 == (1 if k in (1, 3) else 0) else (x[1] - x[0] - WIN[1], x[1] - x[0] - WIN[0])
                w.quad(K, "lo_only", CREAM, u, x[i] + a, s, h)
                w.quad(K, "lo_only", GLASS, x[i] + a, x[i] + b, s, h)
                u = x[i] + b
        w.quad(K, "lo_only", CREAM, u, w.L, s, h)


class Lettering:
    """lettering.letters() draws into an mk.Builder; this forwards its faces to the Kit as one material."""

    def __init__(self, K, mat, tag="hi"):
        self.K, self.mat, self.tag = K, mat, tag

    def uv_flat(self, sw, q):
        return None                                   # archkit sets the UVs itself

    def face(self, q, uv, tint, facing):
        with self.K.tinted(tint):
            self.K.face(self.tag, self.mat, q, facing)


def blank(K, w, zb, doors=(), slot=None):
    """Smooth precast wall (E and W ends, bumps): panel joints on the floor lines of the folded faces, short
    panels between ledge and nose, two-step top band [seen sv_E, Jul 2026; ref4, Aug 2017].
    slot: (u0, u1) of the dark glazed slot. doors: (u0, u1, z, top, ak.entrance kwargs or None = overhead door)."""
    a, b = 0.0, w.L
    if slot:
        glazed_slot(K, w, zb, *slot)
        a, b = (slot[1], b) if slot[0] == 0 else (a, slot[0])
    u = a
    for u0, u1, z, top, kw in doors:
        w.quad(K, "lo", CREAM, u, u0, zb, TOP)
        w.quad(K, "lo", CREAM, u0, u1, zb, z)
        w.quad(K, "lo", CREAM, u0, u1, top, TOP)
        if kw:
            ak.entrance(K, w, u0, u1, z=z, top=top, wall=CREAM, stone=CREAM, **kw)
        else:
            overhead_door(K, w, u0, u1, z, top)
        u = u1
    w.quad(K, "lo", CREAM, u, b, zb, TOP)
    e = 0.28 if w.L < 5 and abs(w.n[0]) > 0.5 else 0.0       # the band turns the corners of the bump
    for z0, z1, d in ((CAP, 14.55, 0.28), (14.55, TOP - 0.03, 0.16)):
        ak.band(K, w, z0, z1, d, CREAM, a - e, b + e)
    if b - a < 2:
        return
    lines = sorted([zb, *(z for l in LEDGES[:3] for z in (l - NOSE, l)), LEDGES[3] - NOSE, CAP])
    lines = [z for z in lines if z >= zb]
    n = round((b - a) / 1.4)
    clear = lambda u, z: not any(d[0] - 0.1 < u < d[1] + 0.1 and z < d[3] + 0.1 for d in doors)
    with K.tinted((0.72, 0.7, 0.68)):
        for z in lines[1:-1]:
            if all(z > d[3] for d in doors):
                w.quad(K, "md", CREAM, a, b, z - 0.02, z + 0.02, 0.02)
        for z0, z1 in zip(lines, lines[1:]):
            half = 0.5 if z1 - z0 < 1 else 0.0               # the short panels are laid half a panel off
            for i in range(1, n + (half > 0)):
                u = a + (i - half) * (b - a) / n
                if clear(u, z0):
                    w.quad(K, "hi", CREAM, u - 0.015, u + 0.015, z0, z1, 0.02)


def glazed_slot(K, w, zb, u0, u1):
    """Dark slot from the ground to the roof: windows at the floor levels, dark panels between them."""
    d, top = -0.22, TOP - 0.1
    w.quad(K, "lo_only", GLASS, u0, u1, zb, TOP)
    z = zb
    for s, h in SLOT_WIN:
        w.quad(K, "md", DARK, u0, u1, z, s, d)
        w.quad(K, "md", GLASS, u0, u1, s, h, d)
        for zz in (s, h):
            w.box(K, "hi", FRAME, u0, u1, zz - 0.03, zz + 0.03, d, d + 0.05)
        z = h
    w.quad(K, "md", DARK, u0, u1, z, top, d)
    w.quad(K, "md", DARK, u0, u1, top, TOP)
    K.face("md", DARK, [w.p(u0, 0, top), w.p(u1, 0, top), w.p(u1, d, top), w.p(u0, d, top)], (0, 0, -1))
    for u, s in ((u0, 1), (u1, -1)):
        K.face("md", CREAM, [w.p(u, 0, zb), w.p(u, d, zb), w.p(u, d, top), w.p(u, 0, top)], (w.t[0] * s, w.t[1] * s, 0))


def overhead_door(K, w, u0, u1, z, top):
    """Pale overhead loading door, recessed [seen ref4, Aug 2017]."""
    d = -0.25
    w.quad(K, "lo_only", "cf_metal_white", u0, u1, z, top)
    w.quad(K, "md", "cf_metal_white", u0, u1, z, top, d)
    for u, s in ((u0, 1), (u1, -1)):
        K.face("md", CREAM, [w.p(u, 0, z), w.p(u, d, z), w.p(u, d, top), w.p(u, 0, top)], (w.t[0] * s, w.t[1] * s, 0))
    K.face("md", CREAM, [w.p(u0, 0, top), w.p(u1, 0, top), w.p(u1, d, top), w.p(u0, d, top)], (0, 0, -1))
    with K.tinted((0.6, 0.6, 0.6)):
        for i in range(1, 7):
            zz = z + i * (top - z) / 7
            w.quad(K, "hi", "cf_metal_white", u0, u1, zz - 0.015, zz + 0.015, d + 0.02)


def sign(K, w, u0, u1, z, h, gear):
    """School name (two lines, u0..u1) and the round gear, open to the left, right of it [seen sv_E, ref4]."""
    for text, zz, hh in (("SCHULICH", z, h), ("School of Engineering", z - 0.65 * h, 0.4 * h)):
        letters(Lettering(K, "cf_metal_white", "md"), text, w.p((u0 + u1) / 2, 0.04, zz), hh, right=w.t,
                tint=(0.4, 0.37, 0.32), max_w=u1 - u0)
    cu, cz, r = gear
    n, ring = 60, []
    for i in range(n + 1):
        a = math.radians(-162 + 324 * i / n)
        ro = r if i % 4 < 2 else 0.87 * r
        c, s = math.cos(a), math.sin(a)
        cx = -0.2 * r                                        # inner circle off centre: a crescent
        ring.append(((cu + ro * c, cz + ro * s), (cu + cx + 0.68 * r * c, cz + 0.68 * r * s)))
    for i, ((p, q), (p1, q1)) in enumerate(zip(ring, ring[1:])):
        t = 0.62 + 0.22 * math.sin(math.radians(-162 + 324 * i / n))           # brushed metal: pale top, darker foot
        with K.tinted((t, t, t * 1.03)):
            K.face("md", "cf_metal_white", [w.p(*p1[:1], 0.05, p1[1]), w.p(p[0], 0.05, p[1]), w.p(q[0], 0.05, q[1]),
                                            w.p(q1[0], 0.05, q1[1])], (*w.n, 0))
    with K.tinted((0.8, 0.62, 0.25)):                        # small gold crest in its middle
        K.face("md", "cf_metal_white", [w.p(cu + a * r, 0.05, cz + b * r) for a, b in
                                        ((-0.35, -0.05), (-0.2, -0.22), (-0.05, -0.05), (-0.05, 0.22), (-0.35, 0.22))], (*w.n, 0))


def build():
    K = ak.Kit()
    K.tint[CREAM] = CREAM_T
    K.tint[DARK] = (1, 0.95, 0.86)                        # the slot panels are a warm dark grey [seen sv_E]
    K.tint["cf_roof_white"] = (0.8, 0.8, 0.78)            # west strip: pale membrane (City aerial, Sep 2026)
    for w in ak.walls(RING):
        s, mx = side(w), w.p(w.L / 2, 0, 0)[0]
        if s == "S":
            folded(K, w, Z_W - 0.6, {2: "#" * 36, 3: F03_S})  # F01: top of the double-height B1 lab, blank
        elif s in ("NW", "NE"):      # the plans draw the same folds on the N edge; windows [inferred], F03 from
            #                          the photos of rooms 304 and 334 (one pair of windows in 6 m)
            m = 2 * round((w.L - PIER) / BAY)
            folded(K, w, Z_NW - 0.2 if s == "NW" else -0.3, {1: "#" * m, 2: "#" * m, 3: F03_S[:m][::-1]})
        elif s == "shared":
            w.quad(K, "lo", CREAM, 0, w.L, Z_NW - 0.2, TOP)   # closes the box; ENE's S block hides it
        elif s == "short":
            blank(K, w, Z_W - 0.6 if mx < 0 else -0.3)
        elif w.L < 5:                                     # bump ends
            if s == "W":                                  # stair exit [OSM node (-26.8, 0.2)]
                v = u_at(w, -26.85, 0.2)
                blank(K, w, Z_W - 0.6, [(v - 0.6, v + 0.6, Z_W, Z_W + 2.3, DOOR | dict(head=Z_W + 2.2))])
            else:                                         # stair exit [OSM node (30.8, 0.1)]
                v = u_at(w, 30.8, 0.1)
                # [seen sv Jul 2026 sv_Eclose2] single ~0.9 m leaf, solid grey, one narrow lite, grey frame, no transom/canopy/steps
                blank(K, w, -0.3, [(v - 0.6, v + 0.6, 0.0, 2.3, dict(doors=1, leaf=0.9, recess=0.15, glass=("cf_metal_white", (0.45, 0.5, 0.55)),
                                                                   frame=("cf_metal_white", (0.5, 0.52, 0.55)), head=2.2))])
                w.box(K, "hi", GLASS, v - 0.09, v + 0.09, 0.7, 1.9, -0.16, -0.14)       # narrow lite [seen sv Jul 2026]
        else:                                             # big end walls, the slot beside the bump
            slot = (0.0, SLOT) if abs(w.a[1]) < 3 else (w.L - SLOT, w.L)
            doors = []
            if s == "W" and slot[0] == 0:                 # loading yard: overhead door
                v = u_at(w, -25.1, -7.4)
                doors = [(v - 1.75, v + 1.75, Z_W, Z_W + 4.4, None)]
                sign(K, w, 2.75, 6.1, 12.0, 0.68, (7.45, 11.6, 1.5))           # [seen ref4]
            elif s == "E" and slot[0] > 0:
                sign(K, w, 2.4, 4.75, 11.65, 0.52, (5.9, 11.5, 1.12))           # [seen sv_E, Jul 2026]
            blank(K, w, Z_W - 0.6 if s == "W" else -0.3, doors, slot)
            if doors:                                     # man door at the foot of the slot [inferred, dark in ref4]
                g = ak.Wall(w.p(0, 0, 0), w.p(SLOT, 0, 0))
                ak.entrance(K, g, 0.05, SLOT - 0.05, z=Z_W, top=Z_W + 2.3, wall=DARK, stone=CREAM, **DOOR | dict(head=Z_W + 2.2))
    with K.tinted(GREY_ROOF):
        ak.parapet(K, RING, ROOF, TOP - ROOF, CREAM, DARK, "cf_roof_white")
    # P1 penthouses: plain precast boxes with their own low parapet, tall panels [seen ref1, sv_S2]
    for ring, z, roof in ((mk.ring(RING_PH_E), PH_E, GREY_ROOF), (mk.ring(RING_PH_W), PH_W, (1, 1, 1))):
        ak.prism(K, ring, ROOF, z + 0.4, CREAM)
        with K.tinted(roof):
            ak.parapet(K, ring, z, 0.4, CREAM, DARK, "cf_roof_white")
        for w in ak.walls(ring):
            n = int(w.L / 1.5)
            with K.tinted((0.8, 0.8, 0.8)):
                for i in range(1, n):
                    w.quad(K, "hi", CREAM, i * w.L / n - 0.015, i * w.L / n + 0.015, ROOF, z + 0.3, 0.02)
            if w.n[0] > 0.9 and w.p(0, 0, 0)[0] > 0:      # dark louvre under the box's E roof edge [seen ref1]; N end [lidar: edge set back to y ~2]
                w.box(K, "md", DARK, 0.7, 9.0, ROOF, z - 1.0, 0, 0.05)
            if w.n[0] < -0.9 and w.p(0, 0, 0)[0] < -10:   # dark louvre beside the W stair roof [seen ref4]
                w.box(K, "md", DARK, w.L - 5.0, w.L - 2.4, ROOF, 16.9, 0, 0.05)
    build_roof(K)
    for faces in K.parts.values():
        faces[:] = [[(x, y, z + DZ) for x, y, z in f] for f in faces]
    return K


def build_roof(K):
    """Sloped metal roof of the W stair, rooftop units (~10 small fans on the N half of the east box, two rows
    of vents on the west strip; LiDAR peaks ~1 m over the east box), guardrail on the W half of the S edge."""
    # rises E from the tower to the strip [seen ref4] [lidar 14.9 at x -24.5 .. 17.5 at x -20]
    y0, y1, x0, x1, x2, z = -1.7, 2.2, -24.4, -20.6, -19.6, 17.5
    slope = "cf_rooftop_mech"
    with K.tinted((0.62, 0.66, 0.66)):
        K.face("lo", slope, [(x0, y0, ROOF), (x1, y0, z), (x1, y1, z), (x0, y1, ROOF)], (-1, 0, 1))
        K.face("lo", slope, [(x1, y0, z), (x2, y0, z), (x2, y1, z), (x1, y1, z)], (0, 0, 1))
        for y, s in ((y0, -1), (y1, 1)):
            K.face("lo", slope, [(x0, y, ROOF), (x2, y, ROOF), (x2, y, z), (x1, y, z)], (0, s, 0))
        K.face("lo", slope, [(x2, y0, ROOF), (x2, y1, ROOF), (x2, y1, z), (x2, y0, z)], (1, 0, 0))
    for i in range(5):
        for j in range(2):
            ak.prism(K, mk.rect(1.5 + 2.4 * i, 6.6 - 2.0 * j, 1.3, 0.8), PH_E, PH_E + 0.9,
                     "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    for i in range(3):
        ak.prism(K, mk.rect(1.5 + 2.4 * i, 2.6, 1.3, 0.8), PH_E, PH_E + 0.9, "cf_rooftop_mech", "cf_rooftop_mech",
                 tag="hi")
    for i in range(6):
        for y in (-2.6, -5.0):
            ak.prism(K, mk.rect(-17.5 + 2.6 * i, y, 0.9, 0.5), PH_W, PH_W + 0.5, "cf_rooftop_mech",
                     "cf_rooftop_mech", tag="hi")
    ak.railing(K, [(-24.6, -12.1), (-24.6, -10.9), (-6.8, -10.9), (-6.8, -12.1)], ROOF, DARK, h=1.1, post=2.0)   # [seen aerial Sep 2026, ref4]
    exhibit(K)


def exhibit(K):
    """Mesh cage with a painted panel on the lawn by the S wall, x 11..15, 2.3 m high [seen sv_S2, Jun 2026];
    distance from the wall and depth [inferred]."""
    w = ak.Wall((11.1, -12.4), (15.0, -12.4))
    with K.tinted((0.8, 0.85, 0.85)):
        for u in (0.0, w.L - 0.08):
            for o in (0.9, 2.1):
                w.box(K, "hi", DARK, u, u + 0.08, 0, 2.35, o, o + 0.08, back=True)
        w.box(K, "md", DARK, 0.08, w.L - 0.08, 0.95, 2.2, 1.0, 2.05, back=True)
        w.box(K, "hi", CREAM, -0.1, w.L + 0.1, -0.2, 0.08, 0.8, 2.3, back=True)


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so it meets the lowest grade
    (NW, -5.45), else the exposed B1 bakes black (as ENE). Feet on higher grade get no contact shadow."""
    obj.location.z += 5.45
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= 5.45


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = float(os.environ.get("MK_GROUND", DZ))                       # render ground at the S/E lawn, as before the move
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Engineering Block F", storeys=3,
                  notes="B1 exposed on the W face and W half of the N face; heights from NRCan HRDEM LiDAR")


if __name__ == "__main__":
    main()
