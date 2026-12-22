"""SB (Science B) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Facades from the 2026 Street View and the City aerial of Sep 2026; what each part rests on is in refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/SB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: SB.blend, SB.glb (hi), SB_md.glb, SB_lo.glb, meta.json, renders/.
"""

import math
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
REFS = 1                         # committable reference photos in refs/

# ref1_daderot (CC0, 2013): S plaza looking NNW at the tower's S face and the glazed lobby. Lens 31 mm
# (EXIF 35 mm equivalent); placed ~6 m behind the 2026 Street View pano vo_sv_s (-3.3, -63.6).
CAMERAS = {"ref1_daderot": (((-1.5, -69.3, 1.0), (-15.7, -22.8, 12.6), 31.0), (768, 512))}
# Street View 2026 (UC Geospatial), view only: N face from the NW lawn, W face from the W lot.
VIEWS = {"vo_sv_s": ak.sv_cam(-3.3, -63.6, 1.8, 340, 5, 60, (768, 539)),
         "vo_sv_n": ak.sv_cam(-17.0, 41.6, 3.3, 150, 0, 50, (768, 432)),
         "vo_sv_w": ak.sv_cam(-65.2, -13.1, 3.5, 95, 0, 75, (768, 432)),
         "vo_sv_lobby": ak.sv_cam(-7.3, -54.3, 1.8, 356, 0, 40, (768, 346)),   # [seen sv Jun 2026] sv_lobby_z
         "vo_sv_sw": ak.sv_cam(-41.0, -50.8, 1.8, 20, 0, 80, (768, 346)),      # [seen sv Jul 2026] sv_sw2
         "vo_sv_edoor": ak.sv_cam(18.3, -49.6, 1.8, 7, 0, 40, (768, 346)),     # [seen sv Nov 2024] sv_edoorS_z
         "vo_sv_plaza": ak.sv_cam(-7.3, -54.3, 1.95, 356, 0, 80, (768, 346)),  # [seen sv Jul 2026] sv_lobby
         "vo_sv_nw": ak.sv_cam(-20.6, 13.9, 3.3, 91, 0, 70, (768, 346)),       # [seen sv Jun 2026] sv_nw
         "vo_sv_sign": ak.sv_cam(-7.3, -54.6, 1.8, 20, 4, 20, (1024, 640)),   # [seen sv Jul 2026] the name on the E wing
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 150.0), (768, 768))}
BRICK, CREAM, GLASS, CONC = "cf_stucco", "cf_precast_cream", "cf_glass_green", "cf_concrete_grey"
METAL, ROOFG, RIBBED, STONE = "cf_mullion_silver", "cf_roof_grey", "cf_ribbed_silver", "cf_sandstone"
LO_MERGE = {ROOFG: CREAM, CONC: CREAM, METAL: CREAM, RIBBED: CREAM, STONE: CREAM}

# -------------------------------------------------------------------- BUILD ----
# Science B (1971): 6-storey cream precast lab tower on a one-storey brick podium. OSM way/539325875 is the footprint.
# Heights: NRCan HRDEM 1 m LiDAR (2020); z = 0 is 1111.2 m asl. Every pattern below is counted on the 2026 Street View
# (sv_*) and on the City aerial of Sep 2026 (local/remodel/aerial_2026/SB.jpg). See refpack/REFS.md.
ROOF, TOP, BAND = 24.8, 25.9, 23.9        # tower roof, parapet, underside of the plain cap band [lidar; seen sv_lobby]
V0, FOLD = 5.4, 1.95                      # first window sill; the precast folds once per half storey [seen sv_lobby_z]
BASE = V0 - FOLD                          # precast starts here, brick below [seen sv_nw]
RIB_W, RIB_D, BAYS = 0.2, 0.5, 42         # 43 thin ribs per long face
S_TOP, SOFFIT, RAISED = 3.45, 2.8, 4.9    # south podium roof edge, its fascia's underside, raised roof of the SW wing [lidar]
N_LOW, N_POD, N_BAR = 3.75, 4.4, 4.9      # north podium: low roof between the pods, pods, north bar [lidar]
PLINTH = -6.2                             # grade falls to the SE (lowest at the SE tip) [lidar]
DZ = -0.5                                 # viewer base (1110.7 m asl, floor 01 at the S lobby) - height datum below; build() lifts the model by it
PLAZA, N_GRADE = -0.55, 0.8               # ground at the S lobby; ground at the W end and N path [lidar]
PH, STACK_TOP = 3.65, 31.8                # penthouse over the roof, exhaust drum tops [lidar]

CREAMT, BRICKT = (0.94, 0.93, 0.92), (0.6, 0.48, 0.42)        # brick so plain that stucco is nearer than the brick texture [seen sv_edoorS_z 2024]
GLASST, GRAVELT = (0.6, 0.55, 0.62), (0.97, 0.93, 0.85)       # tower glass; podium roof gravel [seen aerial 2026]
WINGT = (1.48, 1.38, 1.2)                  # over GLASST: the SW wing's paler grey-green glass [seen sv_sw2]
PALE, BEIGE, DARK = (0.84, 0.83, 0.77), (0.86, 0.82, 0.7), (0.2, 0.18, 0.17)   # frames: SW wing, SW doors, posts and slits

# Window bays of a long face, by row parity from the top [counted on sv_sw2 and sv_lobby: symmetric about the middle]
HALF = ({0, 3, 4, 7, 10, 11, 14, 17, 18, 20}, {1, 2, 5, 8, 9, 12, 15, 16, 19})
LONG = [h | {BAYS - 1 - b for b in h} for h in HALF]
# Slot panels of a short face, out of 37 panels of 0.59 m [counted on the aerial (E) and sv_W (W)]
SHORT = [{8, 14, 18, 22, 28}, {6, 12, 16, 20, 24, 30}]
N_GROUND = [4, 5, 9, 10, 14, 15, 17, 19, 22, 24, 26, 27, 31, 32, 36, 37]       # E half [seen sv_nw], W half mirrored [inferred]

def straight(ring, tol=0.15):
    """The ring without its vertices on a straight run."""
    out = list(ring)
    i = 0
    while i < len(out):
        a, p, b = out[i - 1], out[i], out[(i + 1) % len(out)]
        w = ak.Wall(a, b)
        if abs((p[0] - a[0]) * w.n[0] + (p[1] - a[1]) * w.n[1]) < tol and 0 < (p[0] - a[0]) * w.t[0] + (p[1] - a[1]) * w.t[1] < w.L:
            out.pop(i)
        else:
            i += 1
    return out


POD = straight(mk.ring(O["osm_footprint"]))


def snap(*pts):
    """Points on the footprint take its exact vertex, so that parts meet without slits."""
    return [min(POD, key=lambda q: math.dist(p, q)) if min(math.dist(p, q) for q in POD) < 0.1 else p for p in pts]


def wall(a, b):
    return ak.Wall(*snap(a, b))


SW_ROOF = [(-50.6, -25.4), (-50.6, -40.9), (-49.6, -42.3), (-26.3, -45.7), (-19.8, -28.3), (-34.0, -24.0)]
E_ROOF = [(-2.6, -23.5), (-1.2, -28.8), (2.0, -30.6), (13.5, -30.7), (13.5, -23.0)]
SPLIT = [(27.0, -16.0), (14.2, -17.3), (9.0, -17.0), (-48.7, -15.1)]           # step between the S and the N podium roofs
PODS = [[(-4.7, 14.6), (0.2, 14.6), (9.3, 14.6), (9.3, 33.0), (0.4, 32.8), (-6.5, 32.7), (-6.5, 27.2), (-8.8, 27.1), (-8.8, 20.0), (-4.8, 20.0)],
        [(21.9, 36.9), (14.8, 37.6), (13.5, 27.2), (21.0, 25.6), (25.4, 25.6), (27.2, 35.3)],
        [(20.6, 22.2), (13.5, 22.8), (12.9, 12.4), (20.4, 11.3), (24.6, 11.6), (25.1, 21.7)],
        [(20.5, 7.9), (13.0, 7.9), (13.0, -2.2), (20.9, -3.0), (25.0, -2.1), (24.4, 7.6)],
        [(21.2, -6.5), (13.4, -7.0), (14.2, -17.3), (27.0, -16.0), (25.4, -6.4)]]
BAR = [(3.5, 46.8), (3.6, 39.3), (22.5, 39.0), (28.3, 39.0), (28.4, 44.6), (27.4, 44.6), (27.4, 46.7)]
SW_ROOF, SPLIT, BAR, PODS = snap(*SW_ROOF), snap(*SPLIT), snap(*BAR), [snap(*p) for p in PODS]
# Penthouse blocks x0, x1, y0, y1, height over the roof [lidar, outlines squared on the aerial]
HOUSES = [(-40.5, -14.5, -8.7, -3.5, PH), (-46.0, -40.5, -6.5, 1.5, PH), (-12.5, 9.0, -8.0, -4.0, PH), (-33.0, -21.0, -14.5, -8.7, 3.1),
          (-21.0, -14.5, -14.5, -8.7, PH), (-32.0, -16.0, -3.5, 6.5, 2.4), (-16.0, -2.5, -0.5, 6.3, 1.8), (-40.5, -32.0, -2.0, 0.0, 2.2),
          (-14.5, -12.5, -6.6, -5.0, 3.2)]
DRUMS = [(-29.5, -5.8), (-16.0, -5.4), (-5.0, -5.8)]

# Walls with something on them, each from its left end seen from outside.
W_FOOT, W_WING = wall((-48.8, 5.1), (-48.7, -15.1)), wall((-50.6, -25.4), (-50.6, -40.9))
W_DOORS = wall((-48.9, -15.2), (-48.9, -22.8))              # OSM (-48.8, -20.6), 3 m behind the canopy edge [seen sv_W]
SW_S, SW_END = wall((-51.2, -43.8), (-28.0, -48.3)), wall((-28.0, -48.3), (-23.9, -49.9))
SW_E = wall((-23.9, -49.9), (-17.1, -34.6))                 # OSM (-22.9, -47.6) is 2.5 m along it
LOBBY = [wall((-16.4, -32.3), (-12.47, -33.48)), wall((-12.47, -33.48), (1.2, -28.64))]   # 2.4 m behind the fascia
LOBBY_RIM = snap((-17.1, -34.6), (-12.4, -36.0), (2.0, -30.9))
E_WING = wall((2.0, -30.9), (30.4, -31.1))                  # OSM (20.5, -31.0) is 18.5 m along it
N_LINK = wall((0.2, 14.6), (0.1, 8.4))                      # OSM (0.2, 11.5)
N_TAB, E_SIDE = wall((0.1, 39.2), (0.4, 32.8)), wall((27.0, -18.1), (26.5, -16.4))     # OSM (0.3, 35.5); OSM (27.0, -18.0)


def same(w, v, tol=0.4):
    return all(abs(p - q) < tol for e in (0, 1) for p, q in zip(w.p(w.L * e, 0, 0), v.p(v.L * e, 0, 0)))


# ---------------------------------------------------------------- tower ----
def window(K, w, u0, u1, z0, z1, o, fw=0.06):
    """Slit window: dark frame, glass 3 cm behind it that runs on under the frame and the precast above, so no gap shows from the side or below."""
    with K.tinted(DARK):
        for t, a, b, c, d in (("md", u0, u0 + fw, z0, z1), ("md", u1 - fw, u1, z0, z1), ("hi", u0 + fw, u1 - fw, z0, z0 + fw), ("hi", u0 + fw, u1 - fw, z1 - fw, z1)):
            w.quad(K, t, METAL, a, b, c, d, o)
    w.quad(K, "md", GLASS, u0, u1, z0, z1 + 0.1, o - 0.03)


def rib(K, w, u):
    """Rib with a pointed tip that dies into the cap band."""
    w.box(K, "md", CREAM, u, u + RIB_W, BASE - 0.1, BAND, 0, RIB_D)
    a, b, tip = u, u + RIB_W, BAND + 1.0
    K.face("md", CREAM, [w.p(a, RIB_D, BAND), w.p(b, RIB_D, BAND), w.p(b, 0.22, tip), w.p(a, 0.22, tip)], (*w.n, 0.3))
    for u_, s in ((a, -1), (b, 1)):
        K.face("md", CREAM, [w.p(u_, RIB_D, BAND), w.p(u_, 0.22, tip), w.p(u_, 0.22, BAND)], (w.t[0] * s, w.t[1] * s, 0))


def folded(K, w, n, cols, jamb=0.0):
    """Long face: folded precast between n + 1 ribs, valley at sill and head, ridge between; `cols(row)` = window bays of the
    row (0 = top). A window takes one whole fold; jamb = precast left on each side of it."""
    pitch, rows = (w.L - RIB_W) / n, [(4 - r, cols(r)) for r in range(5)]
    has = {(b, 2 * i) for i, bays in rows for b in bays}
    for b in range(n):
        u0, u1 = b * pitch + RIB_W / 2, (b + 1) * pitch + RIB_W / 2
        for k in range(-1, 10):
            z = V0 + k * FOLD
            if (b, k) in has:
                a, ub = u0 + RIB_W / 2 + jamb, u1 - RIB_W / 2 - jamb
                window(K, w, a, ub, z, z + FOLD, 0.04)
                for c, d in ((u0, a), (ub, u1)) if jamb else ():
                    w.quad(K, "md", CREAM, c, d, z, z + FOLD, 0.06)
                w.quad(K, "lo_only", GLASS, a + 0.05, ub - 0.05, z + 0.05, z + FOLD - 0.05, 0.12)
                continue
            for za, zb, oa, ob in ((z, z + FOLD / 2, 0.02, 0.17), (z + FOLD / 2, z + FOLD, 0.17, 0.02)):
                if zb < BAND + 0.1:
                    K.face("md", CREAM, [w.p(u0, oa, za), w.p(u1, oa, za), w.p(u1, ob, zb), w.p(u0, ob, zb)], (*w.n, 0))
    for b in range(n + 1):
        rib(K, w, b * pitch)


def lapped(K, w, slots=None, stained=False):
    """Short face: half-storey rows of 0.59 m panels, every second one lapping out further at its foot; slots in whole panels."""
    n = round(w.L / 0.588)
    p = w.L / n
    for k in range(-1, 10):
        z0, z1 = V0 + k * FOLD, min(V0 + (k + 1) * FOLD, BAND)
        slot = slots[(8 - k) // 2 % 2] if slots and k % 2 == 0 and k < 9 else ()
        for j in range(n):
            a, b, o = j * p, (j + 1) * p, 0.08 if (j + k) % 2 else 0.04
            if j in slot:
                for c, d in ((a, a + 0.09), (b - 0.09, b)):
                    w.quad(K, "md", CREAM, c, d, z0, z1, 0.05)
                window(K, w, a + 0.09, b - 0.09, z0, z1, 0.03, 0.04)
                w.quad(K, "lo_only", GLASS, a + 0.09, b - 0.09, z0, z1, 0.09)
                continue
            with K.tinted((0.72, 0.76, 0.8) if stained and k % 2 and j in (14, 16, 18, 20, 22) else (1, 1, 1)):
                K.face("md", CREAM, [w.p(a, o, z0), w.p(b, o, z0), w.p(b, 0.01, z1), w.p(a, 0.01, z1)], (*w.n, 0))
            K.face("hi", CREAM, [w.p(a, -0.02, z0), w.p(b, -0.02, z0), w.p(b, o, z0), w.p(a, o, z0)], (0, 0, -1))


def tower(K, ring):
    for w in ak.walls(ak.offset_ring(ring, -0.03)):            # closed core behind windows and precast: faces are one-sided, a gap shows the sky
        with K.tinted((0.94, 0.94, 0.94) if abs(w.n[1]) > 0.7 else (1, 1, 1)):      # far tier: the shade of the ribs and folds
            w.quad(K, "lo", CREAM, 0, w.L, BASE - 0.1, BAND + 0.7)
    for w in ak.walls(ring):
        ns = abs(w.n[1]) > 0.7
        if w.L < 1.0:
            w.quad(K, "md", CREAM, 0, w.L, BASE, BAND)
        elif ns and w.L > 20:
            folded(K, w, BAYS, lambda r: LONG[r % 2])
            if w.n[1] > 0:                                     # N ground storey: brick, a square window under some bays
                pitch = (w.L - RIB_W) / BAYS
                ak.punched(K, w, PLINTH, BASE, BRICK, [(b * pitch + 0.25, (b + 1) * pitch - 0.05, 1.35, 2.35) for b in N_GROUND], GLASS, depth=0.1)
        elif ns:                                               # recessed end bays: two windows on every storey
            folded(K, w, 2, lambda r: {0, 1}, jamb=0.28)
        else:
            lapped(K, w, SHORT if w.L > 15 else None, stained=w.n[0] < 0)
        if not (ns and w.L > 20):
            w.quad(K, "lo", BRICK, 0, w.L, S_TOP - 0.3, BASE)
    band = ak.offset_ring(ring, 0.22)
    ak.prism(K, band, BAND, TOP, CREAM)
    for i in range(len(ring)):
        j = (i + 1) % len(ring)
        K.face("lo", CREAM, [(*ring[i], BAND), (*ring[j], BAND), (*band[j], BAND), (*band[i], BAND)], (0, 0, -1))
    ak.parapet(K, band, ROOF, TOP - ROOF, CREAM, CONC, ROOFG)


def roofscape(K):
    for x0, x1, y0, y1, h in HOUSES:
        ak.prism(K, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], ROOF, ROOF + h, RIBBED, ROOFG)
    for c in DRUMS:
        ak.cylinder(K, c, 0.85, ROOF + PH, STACK_TOP, METAL, CONC, n=8, tag="md")


# --------------------------------------------------------------- podium ----
def roofed(K, ring, z, zt, skip=(), h=0.2):
    """Flat gravel roof with a pale coping of height h, no coping on the walls in `skip` (a higher part stands there)."""
    with K.tinted(GRAVELT):
        K.poly("lo", ROOFG, ring, z)
    for w in ak.walls(ring):
        if any(same(w, s, 0.6) for s in skip):
            continue
        w.quad(K, "lo", CONC, 0, w.L, z, zt, -0.35, facing=-1)
        w.quad(K, "lo", CONC, 0, w.L, zt - h, zt, 0.04)
        K.face("lo", CONC, [w.p(0, -0.35, zt), w.p(w.L, -0.35, zt), w.p(w.L, 0.04, zt), w.p(0, 0.04, zt)], (0, 0, 1))


def glazing(K, w, u0, u1, z0, z1, transoms, frame=PALE, glass=WINGT, mullion=1.3, bar=(0.14, 0.12)):
    k = max(1, round((u1 - u0) / mullion))
    with K.tinted(glass):
        w.quad(K, "lo", GLASS, u0, u1, z0, z1)
    with K.tinted(frame):
        for i in range(k + 1):
            c = min(max(u0 + i * (u1 - u0) / k, u0 + bar[0] / 2), u1 - bar[0] / 2)
            w.box(K, "md", METAL, c - bar[0] / 2, c + bar[0] / 2, z0, z1, 0, bar[1])
        for z in (z0 + bar[0] / 2, z1 - bar[0] / 2, *transoms):
            w.box(K, "md", METAL, u0, u1, z - bar[0] / 2, z + bar[0] / 2, 0, bar[1] * 0.8)


def fascia(K, w, u0, u1, z0=SOFFIT, o=0.05):
    w.box(K, "lo", CONC, u0, u1, z0, S_TOP + 0.01, -0.05, o)


def deck(K, ring, z):
    """Recess under the podium roof: floor and soffit."""
    K.poly("lo", CONC, ring, z)
    K.poly("lo", CONC, ring, SOFFIT, up=False)


def brick(K, w, u0, u1, z0, z1, o=0.0):
    w.quad(K, "lo", BRICK, u0, u1, z0, z1, o)


def holed(K, w, u0, u1, zf, zt, top):
    """Brick wall PLINTH..top with the entrance hole u0..u1 x zf..zt left empty."""
    for a, b, z0, z1 in ((0, u0, PLINTH, top), (u1, w.L, PLINTH, top), (u0, u1, PLINTH, zf), (u0, u1, zt, top)):
        brick(K, w, a, b, z0, z1)


def louvred(K, w, u0, u1, z0, z1):
    """Cream louvre panel: slats over a shaded back."""
    with K.tinted((0.45, 0.45, 0.45)):
        w.quad(K, "md", CREAM, u0, u1, z0, z1, 0.02)
    n = round((z1 - z0) / 0.24)
    for i in range(n):
        z = z0 + (i + 0.5) * (z1 - z0) / n
        K.face("md", CREAM, [w.p(u0, 0.09, z - 0.07), w.p(u1, 0.09, z - 0.07), w.p(u1, 0.03, z + 0.09), w.p(u0, 0.03, z + 0.09)], (*w.n, 0.3))


def west(K):
    """W end: louvre boxes at the tower's foot, the canopy with the W doors, brick wing with small windows [seen sv_W 2026]."""
    brick(K, W_FOOT, 0, W_FOOT.L, PLINTH, N_LOW)
    for u0, u1, top in ((9.5, 13.0, 4.9), (13.3, 17.1, 4.5)):
        out = 3.6
        W_FOOT.box(K, "lo", BRICK, u0, u1, PLINTH, 2.2, 0, out)
        W_FOOT.box(K, "lo", CREAM, u0, u1, 2.2, top - 0.2, 0, out)
        W_FOOT.box(K, "md", CREAM, u0 - 0.1, u1 + 0.1, top - 0.2, top, 0, out + 0.1)
        front = ak.Wall(W_FOOT.p(u0, out, 0)[:2], W_FOOT.p(u1, out, 0)[:2])
        south = ak.Wall(W_FOOT.p(u1, out, 0)[:2], W_FOOT.p(u1, 0, 0)[:2])
        louvred(K, front, 0.35, front.L - 0.35, 2.4, 4.1)
        if u1 > 14:
            louvred(K, south, 0.35, south.L - 0.35, 2.4, 4.1)
    rim = [(-48.9, -15.15), (-52.4, -16.3), (-51.8, -20.6), (-51.7, -25.2), (-50.6, -25.4), (-50.6, -22.8), (-48.9, -22.8)]
    deck(K, rim, N_GRADE + 0.05)
    for w in ak.walls(rim)[:4]:
        fascia(K, w, 0, w.L)
        w.quad(K, "lo", CONC, 0, w.L, PLINTH, N_GRADE + 0.05)
    with K.tinted(DARK):
        for y in (-16.4, -18.1, -19.7, -21.3, -22.9, -24.6):   # thin dark posts [seen]
            ak.prism(K, mk.rect(-51.5, y, 0.12, 0.12), N_GRADE, SOFFIT, METAL, tag="md")
    w = W_DOORS
    ak.entrance(K, w, 0.75, 2.75, z=N_GRADE + 0.05, doors=2, leaf=0.9, head=N_GRADE + 2.05, top=SOFFIT, recess=0.05,
                glass=GLASS, frame=METAL, wall=CONC, stone=CONC)
    brick(K, w, 0, 0.75, N_GRADE, SOFFIT)
    glazing(K, w, 2.75, w.L, N_GRADE + 0.05, SOFFIT, [], (0.9, 0.9, 0.88), (1.1, 1.1, 1.1), 1.2, (0.08, 0.08))
    brick(K, ak.Wall((-48.9, -22.8), (-50.6, -22.8)), 0, 1.7, N_GRADE, SOFFIT)
    brick(K, ak.Wall((-50.6, -22.8), (-50.6, -25.4)), 0, 2.6, N_GRADE, SOFFIT)
    ak.punched(K, W_WING, PLINTH, RAISED, BRICK, [(2.05 + 1.3 * i, 2.55 + 1.3 * i, 1.15, 1.65) for i in range(6)], GLASS, depth=0.12)


def southwest(K):
    """SW wing: raised roof in ribbed metal, pale-framed glazing, stone end block, doors and battered pier [seen sv_sw2, sv_swS_z 2026]."""
    for w in ak.walls(SW_ROOF):
        if not same(w, W_WING, 0.6):
            a = 3.5 if w.L > 20 and w.n[1] < 0 else 0          # its W end is stone
            w.quad(K, "lo", STONE, 0, a, S_TOP - 0.3, RAISED)
            w.quad(K, "lo", RIBBED, a, w.L, S_TOP - 0.3, RAISED)
    roofed(K, SW_ROOF, RAISED - 0.2, RAISED, h=0.12)
    with K.tinted((0.42, 0.37, 0.32)):
        ak.prism(K, mk.rect(-47.6, -26.4, 2.6, 2.4), RAISED - 0.2, 6.4, METAL, METAL, tag="md")      # roof unit [seen sv_W, lidar]
    w = SW_S
    w.quad(K, "lo", STONE, 0, w.L, PLINTH, 0.95)
    w.quad(K, "lo", STONE, 0, 2.1, 0.95, 3.2)
    w.box(K, "md", CONC, 2.1, w.L, 0.83, 0.97, 0, 0.2)         # smooth sill
    glazing(K, w, 2.1, w.L, 0.95, 3.2, [2.08, 2.64])
    fascia(K, w, 0, w.L, 3.2)
    SW_END.box(K, "lo", STONE, 0, SW_END.L, PLINTH, 4.5, -1.05, 0.25, back=True)
    w = SW_E
    d0, d1, p1, e0, e1, end = 1.0, 4.4, 5.1, 12.4, 13.6, w.L
    w.quad(K, "lo", CONC, 0, w.L, PLINTH, PLAZA + 0.05)
    ak.entrance(K, w, d0, d1, z=PLAZA + 0.05, doors=4, leaf=0.77, head=1.6, top=3.2, recess=0.12, glass=GLASS, frame=(METAL, BEIGE), wall=CONC, stone=CONC)
    ak.entrance(K, w, e0, e1, z=PLAZA + 0.05, doors=1, leaf=0.95, head=1.6, top=3.2, recess=0.05, glass=GLASS, frame=(METAL, BEIGE), wall=CONC, stone=CONC)
    with K.tinted(BEIGE):                                      # solid lower half of the leaves [seen sv_swS_z]
        for a in (1.11, 1.88, 2.75, 3.52, 12.525):
            leaf, g = (0.77, -0.12) if a < 9 else (0.95, -0.05)
            w.box(K, "md", METAL, a + 0.09, a + leaf - 0.09, PLAZA + 0.2, 0.5, g, g + 0.03)
        for u in (1.88, 3.52):                                 # above each leaf its own low and tall pane [seen sv_swS_z]
            w.box(K, "md", METAL, u - 0.05, u + 0.05, 1.65, 3.14, -0.12, -0.05)
        w.box(K, "md", METAL, d0 + 0.03, d1 - 0.03, 2.13, 2.23, -0.12, -0.06)
    for a, b in ((p1, e0), (e1, end)):
        w.quad(K, "lo", STONE, a, b, PLAZA + 0.05, -0.2)
        glazing(K, w, a, b, -0.2, 3.2, [1.9, 2.55])
    fascia(K, w, 0.95, w.L, 3.2)
    foot, head = [[w.p(u, o, 0)[:2] for u, o in ((d1 - 0.02, r), (p1, r), (p1, -0.3), (d1 - 0.02, -0.3))] for r in (2.2, 1.3)]
    ak.loft(K, "lo", STONE, foot, PLAZA - 0.4, head, 4.5)
    K.poly("lo", STONE, head, 4.5)


def lobby(K):
    """S lobby: glazing 2.4 m behind one long pale fascia, brick piers, thin dark columns [seen sv_lobby_z 2026]."""
    floor = PLAZA + 0.03
    a, b = LOBBY
    q0, q1, q2 = a.p(0, 0, 0)[:2], a.p(a.L, 0, 0)[:2], b.p(b.L, 0, 0)[:2]
    deck(K, LOBBY_RIM + [q2, q1, q0], floor)
    rims = [ak.Wall(p, q) for p, q in zip(LOBBY_RIM, LOBBY_RIM[1:])]
    for w in rims:
        fascia(K, w, 0, w.L)
        w.quad(K, "lo", CONC, 0, w.L, PLINTH, floor)
    brick(K, ak.Wall(LOBBY_RIM[0], q0), 0, 2.4, floor, SOFFIT)
    brick(K, ak.Wall(q2, LOBBY_RIM[2]), 0, ak.Wall(q2, LOBBY_RIM[2]).L, floor, SOFFIT)
    pale, clear = (0.88, 0.88, 0.86), (1.0, 1.0, 1.0)
    for w, u0, u1 in ((a, 0.0, 1.0), (b, 4.65, 5.8)):
        w.box(K, "lo", BRICK, u0, u1, floor, SOFFIT, 0, 0.6)
    glazing(K, a, 1.0, a.L, floor, SOFFIT, [], pale, clear, 1.25, (0.07, 0.1))
    glazing(K, b, 0, 4.65, floor, SOFFIT, [], pale, clear, 1.25, (0.07, 0.1))
    ak.entrance(K, b, 5.8, 10.1, z=floor, doors=4, leaf=0.92, head=1.6, top=SOFFIT, recess=0.05, glass=GLASS, frame=(METAL, pale), wall=CONC, stone=CONC)
    brick(K, b, 10.1, b.L, floor, SOFFIT)
    with K.tinted(DARK):
        for w, u in [(rims[0], 1.4), (rims[0], 3.5)] + [(rims[1], 1.2 + 2.1 * i) for i in range(5)]:
            w.box(K, "md", METAL, u - 0.07, u + 0.07, floor, SOFFIT, -0.75, -0.6, back=True)
    with K.tinted((0.97, 0.98, 1.0)):                          # pale raised roof block over the E end [seen sv_lobby_z, aerial]
        ak.prism(K, E_ROOF, S_TOP - 0.3, 4.6, CONC)
    roofed(K, E_ROOF, 4.4, 4.6, h=0.12)


def east(K):
    """E wing S face: brick, the level-0 doors in a 1 m recess, then a wall set back under the roof edge [seen sv_edoorS_z 2024]."""
    w, u0, u1, u2, z = E_WING, 17.3, 20.3, 20.9, PLAZA - 0.05
    brick(K, w, 0, u0, PLINTH, S_TOP)
    # "SCIENCE B" in white letters on the brick, right of the lobby fascia [seen Street View, Jul 2026; Daderot, Sep 2013]
    letters(Pen(K, CONC), "SCIENCE B", w.p(0.35, 0.04, 2.85), 0.25, right=w.t, max_w=1.9, align="LEFT")
    ak.entrance(K, w, u0, u1, z=z, doors=2, leaf=0.95, head=1.55, top=SOFFIT, recess=1.0, glass=GLASS, frame=(METAL, (0.98, 0.98, 0.96)),
                wall=BRICK, stone=CONC, transom=(0.7, 0.7, 0.7), opener=(u0 - 0.6, 1.0))
    brick(K, w, u0, w.L, PLINTH, z)
    brick(K, w, u1, u2, z, SOFFIT)
    brick(K, w, u2, w.L, z, SOFFIT, -1.0)
    deck(K, [w.p(u, o, 0)[:2] for u, o in ((u2, 0), (w.L, 0), (w.L, -1), (u2, -1))], z)
    for u, s in ((u2, 1), (w.L, -1)):
        K.face("lo", BRICK, [w.p(u, 0, z), w.p(u, -1, z), w.p(u, -1, SOFFIT), w.p(u, 0, SOFFIT)], (w.t[0] * s, w.t[1] * s, 0))
    fascia(K, w, u0 - 0.1, w.L, SOFFIT + 0.01)
    with K.tinted(DARK):                                       # handrail left of the doors
        for o in (0.15, 1.1, 2.0):
            w.box(K, "hi", METAL, u0 - 1.35, u0 - 1.3, z, z + 0.95, o, o + 0.05, back=True)
        w.box(K, "hi", METAL, u0 - 1.35, u0 - 1.3, z + 0.9, z + 0.95, 0.2, 2.0, back=True)
    holed(K, E_SIDE, 0.3, 1.4, -1.4, 1.3, S_TOP)               # single door [OSM; look inferred]
    ak.entrance(K, E_SIDE, 0.3, 1.4, z=-1.4, doors=1, leaf=0.9, head=0.75, top=1.3, recess=0.2, glass=GLASS, frame=METAL, wall=BRICK, stone=CONC)


def north(K, ring):
    """N podium: brick pods round a lower roof, the glazed link at the end of the N path [seen sv_nw 2026, aerial 2026, lidar]."""
    tops = [(p, N_POD) for p in PODS] + [(BAR, N_BAR)]
    for w in ak.walls(ring):
        if same(w, W_FOOT):
            continue
        top = next((t for r, t in tops for v in ak.walls(r) if same(w, v)), N_LOW)
        if same(w, N_LINK):
            z = N_GRADE + 0.02
            ak.entrance(K, w, 0.2, 5.7, z=z, doors=4, leaf=0.92, head=z + 2.1, top=3.3, recess=1.5, glass=GLASS, frame=METAL, wall=BRICK, stone=CONC)
            brick(K, w, 0, w.L, PLINTH, z)
            brick(K, w, 0, w.L, 3.3, top)
            brick(K, w, 0, 0.2, z, 3.3)
        elif same(w, N_TAB):                                   # single door [OSM; look inferred]
            z = N_GRADE - 0.05
            holed(K, w, 1.6, 3.4, z, z + 2.7, top)
            ak.entrance(K, w, 1.6, 3.4, z=z, doors=1, leaf=0.95, head=z + 2.15, top=z + 2.7, recess=0.2, glass=GLASS, frame=METAL, wall=BRICK, stone=CONC)
        else:                                                  # tall narrow window strips on the W side [seen sv_nw]
            us = {5: [2.8], 7: [0.3, 5.0]}.get(round(w.L)) if w.n[0] < -0.9 and w.p(0, 0, 0)[0] < -4 else None
            ak.punched(K, w, PLINTH, top, BRICK, [(u, u + 0.75, 1.0, 4.0) for u in us], GLASS) if us else brick(K, w, 0, w.L, PLINTH, top)
    for r, top in tops:
        for w in ak.walls(r):                                  # sides that rise over the low roof
            if not any(same(w, v) for v in ak.walls(ring)):
                brick(K, w, 0, w.L, N_LOW - 0.3, top)
        roofed(K, r, top - 0.2, top, h=0.12)
    roofed(K, ring, N_LOW - 0.2, N_LOW, skip=[v for r, _ in tops for v in ak.walls(r)], h=0.12)


def podium(K, pod):
    i, j = pod.index(SPLIT[0]), pod.index(SPLIT[-1])
    turn = lambda a, b: pod[a:b + 1] if a <= b else pod[a:] + pod[:b + 1]
    south = turn(j, i) + SPLIT[1:-1]
    north(K, turn(i, j) + SPLIT[-2:0:-1])
    for w in ak.walls(south):
        mine = w.p(w.L / 2, 0, 0)
        if mine[0] > 27 or (mine[0] > 26 and mine[1] > -17 and not same(w, E_SIDE) and w.L < 1):   # E link and small jogs: plain brick [inferred]
            brick(K, w, 0, w.L, PLINTH, S_TOP)
        elif mine[0] < -49.5 and mine[1] < -41:      # SW corner of the wing
            w.quad(K, "lo", STONE, 0, w.L, PLINTH, S_TOP)
    roofed(K, south, S_TOP - 0.2, S_TOP, skip=[W_WING, ak.Wall(SPLIT[0], SPLIT[1]), ak.Wall(SPLIT[1], SPLIT[2]), ak.Wall(SPLIT[2], SPLIT[3])], h=0.06)
    west(K)
    southwest(K)
    lobby(K)
    east(K)


def eye(w, u, out, du=0.0, z=0.0):
    """Eye-level camera `out` m in front of wall w, looking at u; z = ground."""
    return ((w.p(u + du, out, z + 1.7), w.p(u, 0, z + 1.6), 24.0), (1024, 640))


def ent_cams():
    return {"ent_lobby": eye(LOBBY[1], 7.9, 12.0, 3.0, PLAZA), "ent_SW": eye(SW_E, 2.7, 9.0, 2.0, PLAZA), "ent_E": eye(E_WING, 18.8, 10.0, 3.0, PLAZA),
            "ent_N1": eye(N_LINK, 2.9, 12.0, 0.5, N_GRADE), "ent_N2": eye(N_TAB, 2.5, 8.0, 2.0, N_GRADE), "ent_EE": eye(E_SIDE, 0.85, 7.0, 1.5, -1.4),
            "ent_W": eye(W_DOORS, 1.75, 11.0, 2.0, N_GRADE)}


def build():
    K = ak.Kit()
    K.tint[CREAM], K.tint[BRICK], K.tint[GLASS] = CREAMT, BRICKT, GLASST
    K.tint[STONE], K.tint[ROOFG] = (0.9, 0.94, 1.0), (1.0, 0.99, 0.96)
    tower(K, mk.ring(O["floors"]["02"]["polygons"][0]["exterior"]))
    roofscape(K)
    podium(K, POD)
    for fs in K.parts.values():                       # z 0 = viewer base (see DZ)
        fs[:] = [[(x, y, z - DZ) for x, y, z in f] for f in fs]
    return K


def lowered(cams):
    """The review cameras in the exported model's heights."""
    return {n: (((*c[0][:2], c[0][2] - DZ), (*c[1][:2], c[1][2] - DZ), *c[2:]), size) for n, (c, size) in cams.items()}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, lowered({**CAMERAS, **ent_cams()}), render, views=lowered(VIEWS), name="Science B",
                  storeys=6, notes="z0 = 1110.7 m asl (viewer base, the S lobby floor); N and W grade +1.3, SE tip -5.5")


if __name__ == "__main__":
    main()
