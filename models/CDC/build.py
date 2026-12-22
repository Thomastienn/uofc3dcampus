"""CDC (Child Development Centre, 3820 24 Ave NW, 2007, Kasian) exterior on archkit (models/_tools/REMODEL.md).
Facts, sources and the seen / lidar / plan / inferred marks: refpack/REFS.md and refs/SOURCES.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CDC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CDC.blend, CDC.glb (hi), CDC_md.glb, CDC_lo.glb, meta.json, renders/.

Footprint: OSM way/26809277 (ground storey = whole ring). F02-F04 = UPPER, the plan shapes moved onto the OSM edges
(sheet P1 not used, penthouse from LiDAR and the Sep 2026 city aerial).
Faces (Google Street View, capture Jul 2026, view-only, refs/view_only/SHOTS.md; rectified to the wall planes for sizes):
  S faces   horizontal lap zinc, separate white-framed windows in 2.75 m bays, tilted PV panels over each row
            [seen sv_Edoor, sv_S3, sv_W2]; W block: ribbon in the east half [seen gab3, older, same as sv_W2]
  ends      white / light grey / grey / red panels ~1.0 x 1.4 m, windows one panel wide, read panel by panel
            [seen sv_exitE3, sv_W2; E end and handprint gab1, same as sv_E2 2026]
  courtyard N face of the SE block: blank zinc, one glass bay with the cafe door, flush grey door [seen sv_exitE2]
  ground    brown brick strip and NW wing with few tall windows; teal glass on a brick base east of the lobby
  N face of the W block: no photo, windows as on the south faces [inferred]
Entrances (OSM nodes by position; osm_paths.json / osm_doors.py):
  main  (33.3, -25.2)  S face of the strip, wheelchair=yes [OSM]: 2 white-framed leaves + sidelight + transom row, corner
        glazing on a brick base, brick above, no canopy, no steps [seen sv_S2, sv_S3, sv_Edoor]; opener post [inferred]
  main  (38.0, -22.7)  E face of the strip, wheelchair=yes [OSM]: covered passage under the brick [seen sv_E2, sv_S2];
        the leaves in the glazed lobby wall inside it are [inferred]
  exit  (29.6,  13.6)  E face of the W block [OSM]: single dark door in the checker [seen sv_exitE3]
  exit  (29.6,   1.1)  [OSM]: no door on that spot in sv_exitE3; the courtyard doors seen are the cafe door (x 42) and a flush
        grey door (x 36) on the N face of the SE block [seen sv_exitE2]
"""

import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # committable reference photos in refs/ (none exist)

ZINC, PANEL, BRICK, GLASS, PV, ROOFM, GRAVEL, DARK = (
    "cf_concrete_board", "cf_trim_white", "cf_brick_brown", "cf_glass_green", "cf_glass_blue",
    "cf_roof_white", "cf_precast_cream", "cf_trim_dark")       # zinc: the only library tile with horizontal courses
LO_MERGE = {PV: GLASS, ROOFM: PANEL, GRAVEL: PANEL, BRICK: ZINC, DARK: ZINC}   # lo tier: 3 materials
BRICK_LO = (0.86, 0.66, 0.57)    # on the zinc material in lo, reads as the brown brick
SHADE = {"W": (1, 1, 1), "L": (0.86, 0.87, 0.89), "G": (0.62, 0.63, 0.66), "R": (0.8, 0.14, 0.2)}   # panel colours
FROST = (0.36, 0.52, 0.49)       # frosted green sign glass
HAND = (0.36, 0.37, 0.4)

# -------------------------------------------------------------------- BUILD ----
STOREY = 4.2                      # window rows 6.05 / 10.25 / 14.45 [photogrammetry sv_exitE3, sv_W2, sv_Edoor]
ZW = 6.05                         # sill of the first upper window row
Z1 = 4.6                          # top of the ground storey (F01) [plan]
ZR = 17.5                         # main roof [lidar 18.1 incl. parapet - 0.2 ground]
PARA = 0.6                        # [inferred]
TOP = ZR + PARA
PH, PH_LO = 6.0, 4.6              # penthouse: tall block, lower east block [lidar 23.7 / 22.3 asl-datum, minus 0.2 ground]
ZG = 3.3                          # head of the ground-storey glass, start of the cladding on the SE block [sv_Edoor, sv_E2]
ZS = 5.3                          # brick top of the south strip [sv_Edoor]
P0, PZ = 0.5, 1.4                 # checker: bottom of the lowest panel row, row height (3 rows per storey) [sv_exitE3]

UPPER = [(-44.7, -2.4), (-4.8, -2.4), (-4.8, -20.3), (53.7, -20.3), (53.7, -1.8),
         (29.6, -1.8), (29.6, 20.9), (-44.7, 20.9)]                     # F02-F04, OSM-snapped [plan 02-04][aerial 2026]
WING = [(-53.69, 6.63), (-44.7, 6.62), (-44.7, 20.9), (-38.53, 20.9), (-38.53, 22.79), (-53.63, 22.86)]   # 1 storey [plan 01][lidar 4.7]
# roof [aerial Sep 2026, shifted -1.2 m for its lean][lidar]
P1 = mk.rect(12.9, 2.2, 18.2, 28.4)                                     # x 3.8..22
P1_LO = [(22.0, -12.6), (38.5, -12.6), (38.5, -2.2), (28.2, -2.2), (28.2, 8.5), (22.0, 8.5)]
STAIR = mk.rect(-25.7, 3.6, 2.5, 7.6)
MONITOR = mk.rect(-10.3, 3.6, 28.2, 4.4)
CAMERAS = {}                      # filled below (needs wall frames)

# Panel maps read from rectified photos, top row first; # window, D door, . drawn elsewhere.
E_END = """WGWGRWWWLRWLWGWLWR WRLWWWGWWGWLWWRWGW L#W#L#W#WW#WW#LW#W GWWRWWWLWWRWLGWLWL WWLGWLWWWWWGWWLWWG
L#WW#WW#WW#W#W#W#R GGWWLRWWWWWWWLWGWW WWLGLWGWWWW......G RW......WLR......W WWWLWGWWLWW......W GWGRWWWGWWG......G
........RLW......W ........GWW......W"""                                # E end of the SE block [seen gab1; same in sv_E2 2026]
W_EAST = """WLWLWGWWWWLRWGLWRWGWLW WGWGLWWGWWWWLWWWGWWLGW #W#WWW#LR#L#L#W#WL#W#W WGWLGWLWWGWWLWLWGWLGWG WWRWWWWGLWLWWGRWLWGWRW
#W#L#L#RL#LL#WW#WW#W#L LLGLWWGWGWLGWWLWLGWWLG GWWWRLWWLWGWWWWLWWWRWL #W#W#W#WW#WLW#W#LW#W#W GLWLWLWGLWLGRWWWWLWGWW
RWGWWGWWWGLGWLWLLGWWWW WGWRWWLGWWLWWLLWWWWWWW W#W#GW#RLW#W#WDWG#RWWW"""  # E face of the W block [seen sv_exitE3 2026, right part gab1]
SE_WEST = """GWGLWWWLWGRWGWLWWL WWGRWLGWWLWWLWWGLW L#WW#WW#GW#W#G#W#W GWLGWWLWWLGWWWLWGW WWWWLWGWWRLWWGWRWL
L#G#W#W#LW#W#WL#WG GWLWGRLWGWWGLWGWWW LRGWWWGWWLWWWWRWGW W#WL#WL#WW#W#L#W#R WLWWWLLWWWLGWWWWLW RGWWLWWWLRGWWWLWLG
LWLRWGWLWWWWGRWWWG W#L#WW#WWL#WW#W#WL"""                               # W face of the SE block [seen sv_W2 2026]
W_WEST = """WLWGWWLWWGWRWWLWWWLWGWW WWLWWRWLGWWLWWLWWRWLWWL W#W#WW#W#L#W#WWL#GW#WWW WLWWGWWWWGWWLGWLWWWWGRW RWWLWRWWWWLGWWWGWLWWWWG
#W#WW#WW#WLW#RWW#WL#W#W WWLGWWWRGWWWWLWGWWGWWLW LWWWWGWLWWWWGWWLWWWRWGW W#WWW#W#WWR#WW#WWG#WW#W WWLWWWWWWWGWWWLWWWWLGWL
..............WLGWWLWWR ..............GWWWLWLGW ..............W#WRW#W#W"""   # W end of the W block [seen sv_W2 2026, north half blurred]
# Zinc south faces, one 2.75 m bay per letter from the outer corner: S fixed window, F fixed + narrow sash, D double (2 bays), - blank
SE_SOUTH = ("FFSDSS-DSSDSFSD-", "SSDSSFDDS-DSSSD", "SSSDDSSSD-DSSDS")   # storeys 2-4 [seen sv_Edoor, sv_S3 to x 21; west of it inferred]
W_NORTH = ("FSSDS-DSSDSFSD-SFSDSS", "SSDSSFDDS-DSSFDSSDSS", "SSSDDSSSD-DSSDSDSSF")     # [inferred: pattern of the south faces]

# Handprint, traced on gab1 in panel columns / rows from the top (px of the crop, see trace())
HANDS = [
    [(358, 140), (370, 128), (390, 132), (402, 165), (407, 212), (395, 215), (385, 185), (365, 170)],
    [(480, 95), (495, 76), (518, 85), (523, 110), (515, 150), (518, 185), (500, 193), (487, 182), (486, 135)],
    [(618, 150), (635, 127), (652, 135), (652, 160), (632, 205), (616, 220), (614, 190)],
    [(700, 222), (718, 209), (729, 218), (725, 240), (690, 295), (675, 298), (675, 275)],
    [(414, 255), (425, 241), (440, 250), (447, 275), (435, 290), (420, 278)],
    [(490, 240), (505, 221), (524, 232), (526, 258), (512, 272), (495, 262)],
    [(572, 265), (585, 238), (605, 233), (609, 250), (595, 275), (578, 283)],
    [(646, 320), (658, 306), (673, 310), (670, 328), (655, 340), (647, 335)],
    [(299, 300), (320, 296), (345, 315), (353, 350), (385, 365), (401, 380), (401, 415), (388, 423), (365, 400), (340, 365), (310, 330)],
    [(441, 305), (455, 280), (480, 273), (510, 283), (550, 283), (590, 300), (610, 325), (645, 345), (658, 370), (655, 410),
     (616, 410), (614, 349), (563, 349), (563, 375), (535, 380), (518, 383), (522, 415), (535, 440), (560, 447), (590, 440),
     (612, 423), (638, 420), (638, 445), (610, 510), (580, 538), (540, 545), (510, 535), (495, 525), (480, 530), (455, 515),
     (430, 490), (410, 455), (398, 432), (403, 425), (457, 425), (465, 405), (458, 395), (458, 349), (441, 330)]]
HAND_ROWS = (20, 67, 132, 208, 275, 350, 424, 502, 564)       # px of the row joints from the top


def glaze(K, w, op, wall, d=0.14, bar=0.07, tag="md"):
    """Recessed window (u0, u1, z0, z1, splits): reveals, glass, white frame faces 5 cm in front; split = (u, bar width)."""
    a, b, z0, z1, splits = op
    P, t, r = w.p, (*w.t, 0), 0.05 - d
    w.quad(K, "lo_only", GLASS, a, b, z0, z1, 0.12)
    K.face(tag, wall, [P(a, 0, z0), P(a, -d, z0), P(a, -d, z1), P(a, 0, z1)], t)
    K.face(tag, wall, [P(b, 0, z0), P(b, -d, z0), P(b, -d, z1), P(b, 0, z1)], tuple(-c for c in t))
    K.face(tag, wall, [P(a, 0, z1), P(b, 0, z1), P(b, -d, z1), P(a, -d, z1)], (0, 0, -1))
    K.face(tag, PANEL, [P(a, 0, z0), P(b, 0, z0), P(b, -d, z0), P(a, -d, z0)], (0, 0, 1))
    w.quad(K, tag, GLASS, a, b, z0, z1, -d)
    for za, zb in ((z0, z0 + bar), (z1 - bar, z1)):
        w.quad(K, tag, PANEL, a, b, za, zb, r)
    for u, s in ((a + bar / 2, bar), *splits, (b - bar / 2, bar)):
        w.quad(K, tag, PANEL, u - s / 2, u + s / 2, z0 + bar, z1 - bar, r)


def holed(K, w, z0, z1, mat, ops=(), u0=0.0, u1=None, voids=(), laps=False):
    """Wall with windows (see glaze) and voids (u0, u1, z0, z1; filled by the caller). laps: overlapping zinc courses in hi."""
    u1 = w.L if u1 is None else u1
    cuts = sorted([o[:4] for o in ops] + list(voids))
    zs = sorted({z0, z1, *(min(max(z, z0), z1) for o in cuts for z in o[2:])})
    lo_mat, lo_tint = (ZINC, BRICK_LO) if mat == BRICK else (mat, (1, 1, 1))
    for za, zb in zip(zs, zs[1:]):
        u, free = u0, []
        for a, b, *_ in [o for o in cuts if o[2] <= za and o[3] >= zb]:
            free, u = free + [(u, a)], b
        for a, b in free + [(u, u1)]:
            if b - a < 0.01:
                continue
            w.quad(K, "md", mat, a, b, za, zb)
            for k in range(math.floor(za / 0.3), math.ceil(zb / 0.3)) if laps else ():
                c, d = max(za, 0.3 * k), min(zb, 0.3 * k + 0.3)
                if d - c > 0.06:
                    K.face("hi", mat, [w.p(a, 0.04, c), w.p(b, 0.04, c), w.p(b, 0.005, d), w.p(a, 0.005, d)], (*w.n, 0))
                    K.face("hi", mat, [w.p(a, 0, c), w.p(b, 0, c), w.p(b, 0.04, c), w.p(a, 0.04, c)], (0, 0, -1))
    u = u0                                                  # lo: flat wall, split only at the voids
    for a, b, za, zb in [*sorted(voids), (u1, u1, z0, z1)]:
        with K.tinted(lo_tint):
            w.quad(K, "lo_only", lo_mat, u, a, z0, z1)
            w.quad(K, "lo_only", lo_mat, a, b, zb, z1)
            w.quad(K, "lo_only", lo_mat, a, b, z0, za)
        u = b
    for o in ops:
        glaze(K, w, o, mat)


def checker(K, w, art, trim=(0.0, 0.0), base=P0):
    """Panel end wall: one tinted quad per run of equal panels, windows one panel wide, dark joints in hi.
    trim: zinc corner strips. Returns the column edge function."""
    rows = art.split()[::-1]
    n, h = len(rows[0]), len(rows)
    p = (w.L - sum(trim)) / n
    U, Z = (lambda c: trim[0] + p * c), (lambda k: base if k == 0 else min(P0 + PZ * k, TOP))
    at = lambda c, k: rows[k][c] if 0 <= c < n and 0 <= k < h else "."
    for a, b in ((0, trim[0]), (w.L - trim[1], w.L)):
        w.quad(K, "lo", ZINC, a, b, 0, TOP)
    for k, row in enumerate(rows):
        c = 0
        while c < n:
            e = c + 1
            while e < n and row[e] == row[c] and row[c] not in "#D":
                e += 1
            if row[c] == "#":
                a, b, z0, z1 = U(c) + 0.06, U(e) - 0.06, Z(k) + 0.07, Z(k + 1) - 0.07
                holed(K, w, Z(k), Z(k + 1), PANEL, [(a, b, z0, z1, ())], U(c), U(e))
                if k:                                       # hopper sash, not in the ground row
                    w.quad(K, "hi", PANEL, a + 0.07, b - 0.07, z0 + 0.34, z0 + 0.42, -0.085)
            elif row[c] in SHADE:
                with K.tinted(SHADE[row[c]]):
                    w.quad(K, "lo", PANEL, U(c), U(e), Z(k) + (0.15 if at(c, k - 1) == "D" else 0), Z(k + 1))
            c = e
    with K.tinted((0.6, 0.61, 0.63)):
        for k in range(1, h):                               # horizontal joints
            for m in re.finditer(r"[^.]+", rows[k]):
                w.quad(K, "hi", PANEL, U(m.start()), U(m.end()), Z(k) - 0.015, Z(k) + 0.015, 0.03)
        for c in range(1, n):
            col = "".join("x" if at(c - 1, k) not in ".D" and at(c, k) not in ".D" else "." for k in range(h))
            for m in re.finditer("x+", col):
                w.quad(K, "hi", PANEL, U(c) - 0.015, U(c) + 0.015, Z(m.start()), Z(m.end()), 0.03)
    return U


def bays(spec, end, z, pitch=2.75, height=1.55):
    """Windows of one storey from bay letters, laid out from u = end downwards."""
    ops, u = [], end
    for s in spec:
        n = 2 if s == "D" else 1
        c, u = u - n * pitch / 2, u - n * pitch
        if s in "SF":
            ops.append((c - 0.85, c + 0.85, z, z + height, ((c + 0.42, 0.09),) if s == "F" else ()))
        elif s == "D":
            ops.append((c - 1.97, c + 1.97, z, z + height, ((c - 1.6, 0.09), (c, 0.16), (c + 1.6, 0.09))))
    return ops


def pv(K, w, u0, u1, z):
    """Row of tilted PV panels over a window row: lower edge out at z, white frames, steel brackets and hangers [seen sv_Edoor, sv_E2]."""
    lower, upper = (1.1, z), (0.42, z + 0.78)
    on = lambda u, s, lift=0.0: w.p(u, lower[0] + (upper[0] - lower[0]) * s + 0.75 * lift, lower[1] + 0.78 * s + 0.66 * lift)
    up, down = (*[c * 0.7 for c in w.n], 0.7), (*[-c * 0.7 for c in w.n], -0.7)
    with K.tinted((0.8, 0.85, 1.0)):
        K.face("lo", PV, [on(u0, 0), on(u1, 0), on(u1, 1), on(u0, 1)], up)
    K.face("lo", DARK, [on(u0, 0, -0.04), on(u1, 0, -0.04), on(u1, 1, -0.04), on(u0, 1, -0.04)], down)
    w.box(K, "md", PANEL, u0, u1, z - 0.09, z, 1.03, 1.13, back=True)
    n = round((u1 - u0) / 1.5)
    for i in range(n + 1):
        u = min(max(u0 + i * (u1 - u0) / n, u0 + 0.03), u1 - 0.03)
        K.face("hi", PANEL, [on(u - 0.03, 0, 0.03), on(u + 0.03, 0, 0.03), on(u + 0.03, 1, 0.03), on(u - 0.03, 1, 0.03)], up)
    with K.tinted((0.6, 0.63, 0.63)):
        for i in range(round((u1 - u0) / 2.75) + 1):
            u = min(max(u1 - 0.3 - 2.75 * i, u0 + 0.1), u1 - 0.1)
            ak.rod(K, "hi", PANEL, w.p(u, 0, z - 0.3), w.p(u, 1.08, z - 0.05), 0.025)
            ak.rod(K, "hi", PANEL, w.p(u, 0.42, z + 0.78), w.p(u, 0, z + 1.75), 0.015)


def seams(K, w, us, spans):
    """Vertical seams of the zinc cladding between the window rows."""
    with K.tinted((0.7, 0.7, 0.7)):
        for u in us:
            for z0, z1 in spans:
                w.box(K, "hi", ZINC, u - 0.02, u + 0.02, z0, z1, 0, 0.055)


def lamp(K, w, u, z):
    """Round-arm wall lamp beside a door [seen sv_exitE, sv_S2]."""
    w.box(K, "hi", DARK, u - 0.05, u + 0.05, z - 0.35, z - 0.25, 0, 0.6)
    w.box(K, "hi", DARK, u - 0.3, u + 0.3, z, z + 0.1, 0.25, 0.85, back=True)
    w.box(K, "hi", DARK, u - 0.04, u + 0.04, z - 0.3, z, 0.5, 0.58, back=True)


def lobby(K):
    """South strip and the main entrance: brown brick, few tall windows, glazed corner lobby under the brick, a covered
    passage at the SE corner, the frosted-glass sign wall and the glass roof over the walk [seen sv_S2, sv_S3, sv_Edoor, sv_E2]."""
    w = ak.Wall((-4.8, -25.19), (38.03, -25.19))
    X = lambda x: x + 4.8
    slot = lambda x: (X(x), X(x) + 0.8, 0.9, ZG, ())
    d0, d1, g1, p1 = X(30.3), X(33.2), X(34.9), X(36.4)       # doors, right glazing, passage, pier
    side = (X(17.7), X(19.1), 0.0, ZG)
    holed(K, w, 0, ZS, BRICK, [slot(x) for x in (-2.5, 1.5, 6.0, 10.2, 14.0, 22.6, 24.4, 27.4)] +      # x < 17 [inferred]
          [(d1, g1, 0.7, ZG, ((d1 + 1.2, 0.07),))], voids=[side, (d0, d1, 0, ZG), (g1, p1, 0, ZG)])
    w.quad(K, "md", PANEL, d1, g1, 2.33, 2.41, -0.085)
    ak.entrance(K, w, *side[:2], doors=1, leaf=0.95, head=2.3, top=ZG, recess=0.15, glass=GLASS, frame=PANEL, wall=BRICK, stone=GRAVEL)
    ak.entrance(K, w, d0, d1, doors=2, leaf=0.95, at=d1 - 1.06, head=2.35, top=ZG, recess=0.15, glass=GLASS, frame=PANEL,
                wall=BRICK, stone=GRAVEL, opener=(d0 - 0.5, 1.0))                                    # opener [inferred]
    lamp(K, w, d0 + 0.5, 4.2)
    ak.Wall((-4.8, -20.3), (-4.8, -25.19)).quad(K, "md", BRICK, 0, 4.89, 0, ZS)
    with K.tinted(BRICK_LO):
        ak.Wall((-4.8, -20.3), (-4.8, -25.19)).quad(K, "lo_only", ZINC, 0, 4.89, 0, ZS)
    wE = ak.Wall((38.03, -25.19), (38.03, -20.3))            # E face: brick over the open passage
    holed(K, wE, 0, ZS, BRICK, voids=[(0.6, 4.89, 0, ZG)])
    ak.Wall((36.4, -24.59), (36.4, -25.19)).quad(K, "md", BRICK, 0, 0.6, 0, ZG)                        # pier, back sides
    ak.Wall((38.03, -24.59), (36.4, -24.59)).quad(K, "md", BRICK, 0, 1.63, 0, ZG)
    K.poly("lo", PANEL, mk.rect(36.465, -22.745, 3.13, 4.89), ZG, up=False)
    wL = ak.Wall((34.9, -25.19), (34.9, -20.3))              # glazed lobby wall in the passage, second main door [door inferred]
    ak.entrance(K, wL, 0.0, wL.L, doors=2, leaf=0.95, at=2.9, head=2.35, top=ZG, recess=0.0, glass=GLASS, frame=PANEL)
    ring = mk.ring([(-4.8, -25.19), (38.03, -25.19), (38.03, -19.95), (-4.8, -19.95)])
    ak.parapet(K, ring, 4.75, ZS - 4.75, BRICK, DARK, GRAVEL, tag="md")
    with K.tinted((0.72, 0.68, 0.58)):
        K.poly("lo_only", PANEL, ring, ZS)
    with K.tinted((0.8, 0.84, 0.84)):                         # terrace rail [seen sv_E2, glass panes left out: opaque in this kit]
        ak.railing(K, [(-4.6, -25.0), (37.85, -25.0), (37.85, -20.4)], ZS, PANEL, h=0.9, post=2.1)

    # sign wall x 38.4..48.9 (5 rows of frosted panes on posts) and the glass roof back to the building
    s, L = ak.Wall((38.4, -25.1), (48.9, -25.1)), 10.5
    with K.tinted(FROST):
        w_open = {(1, 1), (1, 3), (2, 2), (2, 0)}     # clear openings (column, row) [seen sv_Edoor]
        for r in range(5):
            for c in range(5):
                if (c, r) not in w_open:
                    s.box(K, "md", PANEL, c * 2.1 + 0.02, c * 2.1 + 2.08, 0.42 + r * 0.53, 0.93 + r * 0.53, 0, 0.03, back=True)
        s.quad(K, "lo_only", PANEL, 0, L, 0.42, 3.05)
        s.box(K, "md", PANEL, 0.1, L - 0.1, 3.16, 3.2, -4.75, -0.05)
    with K.tinted((0.62, 0.66, 0.66)):
        for c in range(6):
            u = min(max(c * 2.1, 0.06), L - 0.06)
            s.box(K, "md", PANEL, u - 0.06, u + 0.06, 0, 3.1, -0.14, -0.02, back=True)
            s.box(K, "hi", PANEL, u - 0.05, u + 0.05, 3.04, 3.15, -4.75, -0.1)
        s.box(K, "md", PANEL, -0.02, L + 0.02, 3.06, 3.24, -0.15, 0.06, back=True)
        s.box(K, "md", PANEL, L - 0.02, L + 0.1, 3.0, 3.26, -4.78, 0.05, back=True)


def ground_glass(K, w, u0, u1):
    """SE block, S face at the ground: brick base, teal panes in white frames, wide white piers [seen sv_Edoor, sv_E, sv_E2]."""
    holed(K, w, 0, 0.7, BRICK, u0=u0, u1=u1)
    end, ops = u1 - 0.6, []
    while end - 4.6 > u0 - 0.1:
        a = end - 4.6
        ops.append((a, end, 0.75, ZG - 0.06, ((a + 0.7, 0.08), (a + 2.8, 0.08), (a + 3.5, 0.08))))
        w.box(K, "hi", PANEL, a + 2.84, a + 3.46, 1.2, 1.28, -0.14, -0.08)       # hopper under the narrow pane
        end = a - 0.45
    holed(K, w, 0.7, ZG, PANEL, ops, u0, u1)


def se_block(K):
    # S face: zinc from 3.3 m, separate windows, three PV rows
    w = ak.Wall(UPPER[2], UPPER[3])
    end = w.L - 1.85
    holed(K, w, ZG, TOP, ZINC, [o for i, s in enumerate(SE_SOUTH) for o in bays(s, end, ZW + STOREY * i)], laps=True)
    ground_glass(K, w, 34.9 + 4.8, w.L)
    spans = [(ZG, ZW)] + [(ZW + 1.55 + STOREY * i, min(ZW + STOREY * (i + 1), TOP)) for i in range(3)]
    seams(K, w, [end - 2.75 * i for i in range(21)], spans)
    for i in range(3):
        pv(K, w, 0.2, w.L + 0.05, 7.8 + STOREY * i)

    # E end: checker, handprint, triple window, glass strip of the double-height cafe
    w = ak.Wall(UPPER[3], UPPER[4])
    U = checker(K, w, E_END, (0.35, 0.35), base=0.7)
    holed(K, w, 0, 0.7, BRICK, u0=0.35, u1=w.L - 0.35)
    holed(K, w, 0.7, ZG, PANEL, [(U(a), U(b), 0.75, ZG - 0.06, ()) for a, b in ((0.28, 1.85), (2.17, 3.86), (4.16, 5.86), (6.16, 7.9))],
          U(0), U(8))
    holed(K, w, P0 + 4 * PZ, P0 + 5 * PZ, PANEL,
          [(U(a), U(b), P0 + 4 * PZ + 0.07, P0 + 5 * PZ - 0.07, ()) for a, b in ((2.07, 3.86), (4.14, 5.86), (6.14, 7.9))], U(2), U(8))
    strip(K, w, U(11), U(17), 0.7, [ZG, 4.7, 6.1, 7.5], 8.9, 6)
    trace = lambda x, y: (U((x - 33) / 53.1), next(TOP - 0.8 * (y - a) / (b - a) if k == 0 else P0 + PZ * (13 - k) - PZ * (y - a) / (b - a)
                          for k, (a, b) in enumerate(zip(HAND_ROWS, HAND_ROWS[1:])) if y <= b))
    with K.tinted(HAND):
        for poly in HANDS:
            K.face("lo", PANEL, [w.p(u, 0.05, z) for u, z in (trace(*q) for q in poly)], (*w.n, 0))

    checker(K, ak.Wall(UPPER[1], UPPER[2]), SE_WEST, (0.0, 0.3))
    holed(K, ak.Wall(UPPER[1], UPPER[2]), 0, P0, BRICK, u1=17.6)

    # N face to the courtyard: blank zinc, one glass bay with the cafe door, flush grey door [seen sv_exitE2 2026]
    w = ak.Wall(UPPER[4], UPPER[5])
    b0, b1, dr, ds = 8.2, 12.0, 10.9, (16.8, 17.9)
    corner = [(22.3, 23.1, z, z + 1.4, ()) for z in (0.6, 6.1, 10.3, 14.5)]
    holed(K, w, 0, 0.5, BRICK, u1=16.8, voids=[(dr, b1, 0, 0.5)])
    holed(K, w, 0, 0.5, ZINC, u0=17.9)
    holed(K, w, 0.5, TOP, ZINC, corner, voids=[(b0, b1, 0.5, 9.9), (*ds, 0.5, 2.15)], laps=True)
    strip(K, w, b0, b1, 0.5, [1.0, 3.1, 3.65, 5.6, 7.2, 8.6], 9.9, 3, door=dr)
    w.box(K, "md", PANEL, dr - 0.07, dr - 0.005, 0.5, 3.1, -0.1, 0.005)       # jamb between bay and door
    ak.entrance(K, w, dr, b1, doors=1, leaf=0.9, head=2.15, top=3.1, recess=0.1, glass=GLASS, frame=PANEL, stone=GRAVEL)
    ak.entrance(K, w, *ds, doors=1, leaf=0.9, head=2.1, top=2.15, recess=0.1, glass=(ZINC, (0.95, 0.95, 1.0)), frame=DARK, wall=ZINC)
    lamp(K, w, 14.3, 3.3)
    seams(K, w, [12.9 + 2.75 * i for i in range(4)], [(0.5, TOP)])
    return w


def strip(K, w, u0, u1, z0, transoms, z1, n, door=None):
    """Tall glazing: glass 0.1 m back, white transoms, pale top panel, thin dark joints. door: u where the glass stops at the ground."""
    P, d = w.p, -0.1
    ub, zt = door or u1, transoms[1] if door else z0
    w.quad(K, "md", GLASS, u0, ub, z0, transoms[-1], d)
    w.quad(K, "md", GLASS, ub, u1, zt, transoms[-1], d)
    w.quad(K, "lo_only", GLASS, u0, u1, z0, transoms[-1])
    with K.tinted((0.62, 0.7, 0.7)):
        w.quad(K, "md", PANEL, u0, u1, transoms[-1], z1, d)
        w.quad(K, "lo_only", PANEL, u0, u1, transoms[-1], z1)
    for u, f in ((u0, 1), (u1, -1)):
        K.face("md", PANEL, [P(u, 0, z0), P(u, d, z0), P(u, d, z1), P(u, 0, z1)], (w.t[0] * f, w.t[1] * f, 0))
    K.face("md", PANEL, [P(u0, 0, z1), P(u1, 0, z1), P(u1, d, z1), P(u0, d, z1)], (0, 0, -1))
    K.face("md", PANEL, [P(u0, 0, z0), P(ub, 0, z0), P(ub, d, z0), P(u0, d, z0)], (0, 0, 1))
    for z in (z0 + 0.04, *transoms, z1 - 0.04):
        w.box(K, "md", PANEL, u0, ub if z < zt else u1, z - 0.04, z + 0.04, d, -0.02)
    for i in range(n + 1):
        u = min(max(u0 + i * (u1 - u0) / n, u0 + 0.03), u1 - 0.03)
        a = z0 if u < ub - 0.05 else zt
        if door:
            w.box(K, "md", PANEL, u - 0.03, u + 0.03, a, z1, d, -0.04)
        else:
            w.quad(K, "hi", DARK if 0 < i < n else PANEL, u - 0.02, u + 0.02, a, z1, d + 0.03)


def w_block(K):
    # S face: zinc to the ground, PV over every storey, separate windows then a long ribbon [seen sv_W2 2026, east half gab3]
    w = ak.Wall(UPPER[0], UPPER[1])
    one = lambda a, z, f=0: (a, a + 1.7, z, z + 1.55, ((a + 1.27, 0.09),) if f else ())
    two = lambda a, z: (a, a + 4.2, z, z + 1.55, ((a + 0.4, 0.09), (a + 2.1, 0.16), (a + 3.8, 0.09)))
    z = [ZW + STOREY * i for i in range(3)]
    ops = [one(1.3, z[0]), one(4.3, z[0], 1), one(7.3, z[0]), two(10.7, z[0]), two(1.4, z[1]), two(7.2, z[1]), one(13.0, z[1]),
           two(1.9, z[2]), one(7.3, z[2]), two(10.7, z[2])]
    for zz in z:
        ops += [(16.5, 21.2, zz, zz + 1.55, ((18.35, 0.3),)),
                (21.5, 38.6, zz - 0.4, zz + 1.55, tuple((21.5 + 2.85 * i, 0.32) for i in range(1, 6)))]
        w.quad(K, "hi", PANEL, 21.6, 38.5, zz - 0.04, zz + 0.04, -0.085)
    slim = lambda a, b=0.75, z0=0.5: (a, a + b, z0, 3.1, ())
    ops += [slim(a) for a in (2.9, 5.6, 9.0, 15.5, 18.4)]                                             # [2.9 seen, rest inferred]
    ops += [slim(a) for a in (20.9, 22.7, 26.6, 33.3, 36.2)] + [slim(a, 0.95, 0.06) for a in (12.0, 23.8, 25.2, 27.7, 34.9)]
    for a in (12.0, 23.8, 25.2, 27.7, 34.9):                 # playground doors: transom and foot rail
        w.quad(K, "hi", PANEL, a + 0.07, a + 0.88, 2.2, 2.3, -0.085)
        w.quad(K, "hi", PANEL, a + 0.07, a + 0.88, 0.13, 0.35, -0.085)
    holed(K, w, 0, TOP, ZINC, ops, laps=True)
    spans = [(z0 + 1.55, min(z0 + STOREY, TOP)) for z0 in z] + [(4.6, ZW)]
    seams(K, w, [0.9 + 2.85 * i for i in range(14)], [(a, b - (0.4 if b < TOP else 0)) for a, b in spans])
    for i in range(-1, 3):
        pv(K, w, 0.2, w.L - 0.3, 7.8 + STOREY * i)

    # E face to the courtyard: checker, dark brick base, exit door [seen sv_exitE3 2026]
    wX = ak.Wall(UPPER[5], UPPER[6])
    U = checker(K, wX, W_EAST, (0.0, 0.35))
    holed(K, wX, 0, P0, BRICK, u1=wX.L - 0.35, voids=[(U(14), U(15), 0, P0)])
    ak.entrance(K, wX, U(14), U(15), doors=1, leaf=0.82, head=2.0, top=P0 + PZ + 0.15, recess=0.1, glass=GLASS, frame=DARK, wall=PANEL)
    lamp(K, wX, U(15) + 0.3, 3.2)

    # N face: no photo; the pattern of the south faces without PV [inferred]
    w = ak.Wall(UPPER[6], UPPER[7])
    ops = [o for i, s in enumerate(W_NORTH) for o in bays(s, w.L - 0.9, z[i])]
    holed(K, w, 0, TOP, ZINC, [o for o in ops + bays("---SF-SSF-SS-FSS-SFS-SS", w.L - 0.9, 1.2)], laps=True)

    w = ak.Wall(UPPER[7], UPPER[0])
    checker(K, w, W_WEST, (0.3, 0.3))
    holed(K, w, 0, P0, BRICK, u0=14.3, u1=w.L - 0.3)
    return wX


def wing(K, W):
    """1-storey NW wing: brown brick, tall teal windows in white frames, one glazed door on the S side [seen sv_W2 2026]."""
    top, h = 4.9, 3.25
    s, m = W[2], lambda a, b: (a, b, 0.6, h, ())
    ops = [m(0.6, 1.5), m(2.25, 3.1), m(7.8, 8.55), (6.75, 7.35, 0.6, h, ())]
    holed(K, s, 0, top, BRICK, ops, voids=[(5.65, 6.75, 0, h)])
    for a, b, *_ in ops[:3]:
        s.quad(K, "hi", PANEL, a + 0.07, b - 0.07, 1.7, 1.78, -0.085)
        s.quad(K, "hi", PANEL, a + 0.07, b - 0.07, 2.1, 2.18, -0.085)
    ak.entrance(K, s, 5.65, 6.75, doors=1, leaf=0.9, head=2.2, top=h, recess=0.14, glass=GLASS, frame=PANEL, wall=BRICK, stone=GRAVEL)
    for w, us in ((W[0], (1.5, 4.5, 8.0)), (W[1], (1.6,)), (W[19], (2.0, 6.0, 10.0)), (W[18], ())):       # [inferred]
        holed(K, w, 0, top, BRICK, [m(u, u + 0.9) for u in us])
    ring = mk.ring([(-53.69, 6.63), (-44.35, 6.62), (-44.35, 20.5), (-38.53, 20.5), (-38.53, 22.79), (-53.63, 22.86)])
    ak.parapet(K, ring, 4.6, top - 4.6, BRICK, DARK, ROOFM, tag="md")
    K.poly("lo_only", ROOFM, mk.ring(WING), top)
    # B1 parkade level (floor -4, layout FB1) exposed where the LiDAR ground falls 2-3.3 m west of the wing
    # (parkade ramp side [lidar]); brick continuing the wing, one dark vehicle opening [inferred]
    zb = -3.5
    holed(K, W[0], zb, 0, BRICK, u0=4.0, voids=[(7.0, 10.5, zb, -0.9)])
    W[0].quad(K, "lo", DARK, 7.0, 10.5, zb, -0.9)
    holed(K, W[1], zb, 0, BRICK)
    holed(K, W[2], zb, 0, BRICK, u1=7.5)


def roof(K):
    ak.parapet(K, mk.ring(UPPER), ZR, PARA, ROOFM, ZINC, ROOFM)
    with K.tinted((0.93, 0.94, 0.95)):                       # pale panel penthouse [seen gab1; aerial 2026]
        for ring, h in ((P1, PH), (P1_LO, PH_LO)):
            ak.prism(K, mk.ring(ring), ZR, ZR + h, PANEL, ROOFM)
        ak.prism(K, mk.ring(MONITOR), ZR, ZR + 2.2, PANEL, PANEL)
    with K.tinted((0.72, 0.75, 0.77)):
        ak.prism(K, mk.ring(STAIR), ZR, ZR + 2.4, PANEL, PANEL)
        mw = ak.walls(mk.ring(MONITOR))[0]
        for i in range(4):                                   # louvred S side and ridges of the monitor [aerial 2026]
            mw.box(K, "hi", PANEL, 0.3, mw.L - 0.3, ZR + 0.4 + 0.45 * i, ZR + 0.55 + 0.45 * i, 0, 0.12)
            mw.box(K, "hi", PANEL, 0.3, mw.L - 0.3, ZR + 2.2, ZR + 2.38, -0.9 - 1.0 * i, -0.6 - 1.0 * i)
        for r in (mk.rect(8.7, 13.4, 1.8, 3.0), mk.rect(16.9, 11.4, 1.8, 2.4)):    # penthouse hatches [aerial 2026]
            ak.prism(K, mk.ring(r), ZR + PH, ZR + PH + 0.8, PANEL, DARK, tag="hi")
    ak.prism(K, mk.ring(mk.rect(25.2, 11.2, 5.6, 4.6)), ZR, ZR + 1.8, DARK, DARK, tag="md")                 # dark plant [aerial 2026][lidar 19.3]
    with K.tinted((1.0, 0.95, 0.85)):                        # paver walk round the penthouse [aerial 2026]
        for r in (mk.rect(20.4, -13.3, 36.0, 1.0), mk.rect(2.9, 1.6, 1.2, 28.8)):
            K.poly("hi", GRAVEL, mk.ring(r), ZR + 0.06)


def build():
    K = ak.Kit()
    K.tint[ZINC] = (0.59, 0.68, 0.70)                        # zinc #5B696A [measured sv_Edoor, sv_W2]
    K.tint[BRICK] = (0.78, 0.97, 1.0)                        # brown brick, sunlit [measured sv_W2]
    K.tint[GRAVEL] = (0.85, 0.87, 0.83)                      # tan gravel; the library gravel is too dark [measured aerial 2026]
    lobby(K)
    wN = se_block(K)
    wX = w_block(K)
    wing(K, ak.walls(mk.ring(O["osm_footprint"])))
    roof(K)
    CAMERAS.update({
        "ent_S": (((38.8, -36.2, 1.7), (33.5, -25.2, 1.9), 24.0), (1024, 640)),
        "ent_X1": ((wN.p(8.0, 9.0, 1.7), wN.p(12.5, 0, 1.9), 24.0), (1024, 640)),
        "ent_X2": ((wX.p(17.2, 9.0, 1.7), wX.p(14.6, 0, 1.9), 24.0), (1024, 640)),
        "aer_NE": (((95.0, 60.0, 70.0), (8.0, 0.0, 6.0), 38.0), (1024, 640)),
    })
    return K


# Street View twins (view-only renders); pano positions and headings in refs/view_only/SHOTS.md, solved against the footprint corners
VIEWS = {n: ak.sv_cam(x, y, z, h, 0, 80, (1280, 577)) for n, x, y, z, h in (
    ("sv_S3", 29.9, -40.4, 2.5, 20), ("sv_E2", 58.2, -26.6, 2.3, 299), ("sv_Edoor", 49.5, -33.8, 2.2, 340),
    ("sv_exitE2", 47.8, 3.8, 2.6, 235), ("sv_exitE3", 47.8, 3.8, 2.6, 300), ("sv_W2", -48.6, -14.6, 3.0, 45))}
VIEWS["gab1"] = ak.sv_cam(72.8, -6.0, 5.0, 270, 13, 59, (800, 533))          # E end, older photo gab1 (SOURCES.md)


def main(render=True):
    K = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Child Development Centre", storeys="4 + penthouse",
                  notes="No free photos; view-only refs (see refs/SOURCES.md). Plan sheets 01-04 sit on OSM; penthouse + monitor from "
                        "LiDAR and the Sep 2026 city aerial; facades from Jul 2026 Street View. N face of the W block inferred.")
