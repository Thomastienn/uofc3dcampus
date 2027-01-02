"""HNSC exterior on archkit (models/_tools/REMODEL.md). Run inside Blender:
    import runpy; meta = runpy.run_path("/abs/models/HNSC/build.py")["main"]()
Hunter Student Commons as Street View shows it in Jun-Sep 2026: glass skin in 1.5 m modules hung in front of a set-back
ground storey, solar-cell strips by the E corner, zigzag steel and blinds behind the SSE glass, six metal window pods (the wing one with a rounded hood), A-frame entrance, concrete stair tower, roof trellis.
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import Pen, letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no committable photo exists (refs/SOURCES.md)
CAMERAS = {}                     # + ent_* cameras added by build()
# Street View (view-only) cameras: pano lat/lon -> model frame, z = ground ~0 + 2.5 [pano ground inferred]
VIEWS = {"sv_wsw": ak.sv_cam(-23.0, -41.1, 2.5, 78, 0, 80, (1280, 577)),     # main entrance, Sep 2026; place and heading fitted on 3 wall corners
         "sv_wing": ak.sv_cam(30.2, -20.9, 2.5, 320, 0, 80, (1280, 577)),    # SSE face and wing corner, Jul 2026
         "sv_wing_e": ak.sv_cam(30.2, -20.9, 2.5, 250, 0, 80, (1280, 577)),  # wing ENE face, same pano (TFDL sv_E_far.png)
         "sv_aframe": ak.sv_cam(65.5, 11.7, 2.0, 291, 0, 80, (1280, 577)),   # pano moved 3.7 m to fit the frame, Jul 2026
         "sv_aframe_b": ak.sv_cam(65.5, 11.7, 2.0, 316, 0, 80, (1280, 577)),  # same pano, turned right, Jul 2026
         "sv_nw1": ak.sv_cam(27.9, 47.2, 2.5, 160, 0, 80, (1280, 577)),      # NW face, Jun 2026
         "sv_nw2": ak.sv_cam(-16.9, 24.1, 2.5, 147, 0, 80, (1280, 577)),     # NW door and pods, Jun 2026
         "sv_nw_pods": ak.sv_cam(-6.9, 51.7, 2.5, 165, 15, 90, (1280, 577)),  # whole NW face, Sep 2026
         "sv_wsw_end": ak.sv_cam(-43.1, -2.8, 2.5, 80, 12, 90, (1280, 577)),  # WSW end and its pod, Sep 2026
         "sv_wing_from_s": ak.sv_cam(-6.7, -62.9, 2.5, 356, 0, 80, (1280, 577))}   # stair tower, Sep 2026
LO_MERGE = {"cf_glass_green": "cf_glass_clear", "cf_glass_blue": "cf_glass_clear",
            "cf_mullion_silver": "cf_metal_white", "cf_roof_white": "cf_metal_white"}   # lo tier: 3 materials

# -------------------------------------------------------------------- BUILD ----
# Hunter Student Commons (DIALOG, 2022): 4-storey glass box on the old MacKimmie Block site.
# Main bar ~84 x 31 m (WSW-ENE) plus a ~22 x 20 m wing running SSE to MacKimmie Tower.
# Footprint = OSM way/990521865 without its five window pods: those are boxes one storey high (POD_*), not full-height
# bays [seen sv_nw_pods, sv_wsw_end, 2026-09]. Heights: no usable LiDAR (refpack/REFS.md); all [seen] by photo proportion.
SKIN = 4.1                      # the glass skin starts here; the ground storey stands IN metres behind it [seen sv 2026-06..09]
IN = 0.5
ROOF = 19.4
PARA = 1.1                      # wall top 20.5 m; MT's HNSC_TOP depends on this [seen, 037 fit]
Z_TOP = ROOF + PARA
# Skin rows [seen sv_nw1, sv_wsw_end, 037]: thin strip, spandrel row, three tall panes, strip under the coping.
ROWS = [SKIN, 4.7, 6.0, 10.4, 14.8, 19.1, Z_TOP - 0.25]
WINDOW = 2.7                    # clear part of a tall pane; the floor slab and services show grey above it [seen sv_nw1]
MOD = 1.5                       # module width [seen sv_wing, sv_nw1]
UAX, VAX = (0.867, 0.498), (0.498, -0.867)    # bar frame from OSM: u along the bar (ENE), v across (SSE)
BAR_U, BAR_V = (-28.0, 56.4), (-15.7, 14.7)
# Roof trellis [seen 037, sv_nw_pods, City aerial 2026-09]: one plane rising toward the ENE end, top of the edge
# beam 1.2 m over the wall top at the WSW end, 3.0 m at the ENE end; about 1 m overhang (85 x 31.5 m in the aerial).
TR_U, TR_V = (BAR_U[0] - 1.0, BAR_U[1] + 1.2), (BAR_V[0] - 0.9, BAR_V[1] + 0.9)
TR_Z = (Z_TOP + 1.2, Z_TOP + 3.0)
TR_D = 0.6                      # edge beam depth
HEIGHT = TR_Z[1]
# A-frame entrance [seen sv_aframe, sv_aframe_b 2026-07]: the skin is cut from 6.5 m along each face (at SKIN) up to an apex
# on the corner edge. A flat glazed portal stands between the two cut ends; its two straight legs meet at the same height,
# and ribbed soffits close the hood between the skin and the portal.
CORNER, CUT_D, CUT_H = (56.27, 15.43), 6.5, 11.5
ENT_CAMS = {}

M_CON, M_BLUE, M_CLEAR = "cf_concrete_grey", "cf_glass_blue", "cf_glass_clear"
M_MET, M_MUL, M_ROOF, M_GREEN = "cf_metal_white", "cf_mullion_silver", "cf_roof_white", "cf_glass_green"
# vertex tints: window, slab zone behind the glass, spandrel row, dark mullion, ground glass, ground panels, pod metal, pod splay, hood soffit, legs
WIN, SLAB, SPAN, BAR_DK = (0.60, 0.67, 0.71), (0.77, 0.80, 0.81), (0.70, 0.73, 0.74), (0.42, 0.43, 0.45)
LOBBY, PANEL, POD, SPLAY, HOOD = (0.40, 0.43, 0.43), (0.72, 0.725, 0.72), (0.70, 0.71, 0.72), (0.86, 0.87, 0.88), (0.46, 0.45, 0.42)
LEG = (0.84, 0.84, 0.81)
WIN_S, SLAB_S, SPAN_S = (0.78, 0.84, 0.87), (1, 1, 1), (0.88, 0.92, 0.91)     # the same on the sunlit SSE face, lighter and see-through [seen sv_wing]
# solar cells per face: share of the half modules near the E corner, where the pattern starts to thin out, where it ends [seen sv_aframe, 037]
SOLAR = {"sse": (0.8, 18.0, 23.5), "ene": (0.6, 11.0, 15.5)}

# OSM entrance nodes (osm_doors.py HNSC; Overpass unreachable, so no node ids): (x, y, name, hole width, doors, leaf, top, extra).
# Positions [seen osm_paths.json]; look [seen sv 2026-06..09] (refs/view_only/SHOTS.md), details per door below.
DOORS = [
    # main, wing WSW jog [seen sv 2026-09]: three 2-leaf units and a transom row in a glazed lobby, under the TFDL bridge (part of
    # models/TFDL). Steps and rails [seen sv] are not built: the model ground is flat at F1 (see REFS.md).
    (-7.6, -26.2, "wsw", 6.6, 6, 0.9, 3.9, dict(head=2.4, recess=0.3)),
    # wing ENE face [seen sv 2026-07]: door + side-opener unit, under the edge of the wing pod
    (12.8, -15.7, "wing", 2.4, 2, 0.8, 2.6, dict(head=2.3, recess=0.4)),
    # nw1, bar NW face [seen sv 2026-06]: 1 unit, 2 leaves, silver frames, flush, no transom, no canopy, level apron
    (29.5, 35.0, "nw1", 1.8, 2, 0.8, 2.5, dict(head=2.4, recess=0.1)),
    # nw2, NW face right of a pod [seen sv 2026-06]: 1 unit, 2 leaves, silver frame, small header, no canopy, level path
    (-11.3, 11.5, "nw2", 1.8, 2, 0.8, 2.6, dict(head=2.3, recess=0.1))]

# Window pods: footprint (wall point, front, front, wall point), z of the soffit at the wall and at the front, z of the top.
# Plans of the five bar pods are the OSM outline; storeys [seen sv_nw_pods, sv_nw2, sv_wsw_end]. The wing pod: OSM lacks it,
# place and size [seen sv_wing_e, sv_aframe 2026-07, City aerial 2026-09].
PODS = [([(-24.12, 4.33), (-25.30, 6.09), (-21.30, 8.39), (-20.26, 6.48)], 4.9, 5.1, 11.2),
        ([(-18.74, 7.35), (-20.35, 9.30), (-16.84, 12.30), (-14.49, 9.65)], 12.2, 12.4, 18.8),
        ([(-10.02, 12.21), (-11.52, 14.74), (-7.82, 16.91), (-6.26, 14.41)], 4.9, 5.1, 11.2),
        ([(-0.02, 18.06), (0.19, 22.21), (3.98, 22.05), (3.82, 20.30)], 8.8, 9.0, 15.4),
        ([(-24.51, -13.62), (-29.35, -12.13), (-28.19, -8.20), (-27.47, -8.45)], 10.6, 10.8, 17.6),
        ("wing", 5.1, 6.2, 12.4)]

# Two lower roof boxes under the ends of the trellis, and the tilted oval skylights between them: (u, v, half length, half width,
# turn) [seen City aerial 2026-09, moved back by its lean]; heights [inferred].
ROOF_BOXES = [(-21.0, -1.0, -9.3, 4.4), (36.0, 49.5, -8.8, 4.0)]
OVALS = [(6.5, 4.0, 5.0, 2.7, 0), (17.0, 3.7, 4.5, 3.0, 25), (30.4, 4.2, 4.6, 3.0, 50)]

# White ducts under the trellis [seen City aerial 2026-09, moved back (3.5, -0.6) m by its lean]: world (x east, z south) along the middle.
# Round ones 1.95 m thick, each down to a skylight, a dark band every 1.3 m; the square one is L-shaped. They lie on the roof [inferred].
ROUND_DUCTS, DUCT_R = [[(58.2, -3.4), (60.1, 1.5), (62.2, 3.3)], [(71.4, -11.9), (71.5, -3.7)], [(77.1, -14.2), (82.2, -9.1)]], 0.97
SQUARE_DUCT, DUCT_W = [[(50.5, 19.5), (54.5, 17.2)], [(51.2, 19.1), (53.7, 24.1)]], 1.65

# Sunken well in the notch between the wing's SSE end and MT: the 2020 LiDAR ground drops to 2.4 m under base around
# world (59, 46), a Street View shows the path dipping under the glass link there (sv_wing_from_s). The ground storey
# is carried down into it, continuing the dark glazing of the storey above [inferred, no photo of the lower part].
# Depth under the model base (m), 2 m grid, world x 50..68 east, z 40..54 south; HNSC origin is world (57.14, 4.63).
PIT_W, PIT_X0, PIT_Z0 = (57.14, 4.63), 50.0, 40.0
PIT = [[0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.6, 1.4, 1.2, 1.0, 0.4, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.8, 2.0, 2.4, 2.2, 1.6, 0.6, 0.0, 0.0],
       [0.0, 0.0, 0.4, 1.5, 2.2, 2.0, 0.9, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.0, 0.8, 1.4, 1.0, 0.4, 0.0, 0.0, 0.0],
       [0.4, 0.0, 0.0, 0.4, 0.4, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.4, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]]


def pit(x, y):
    """Ground depth under the model base at (x, y), bilinear on PIT."""
    fx, fz = (PIT_W[0] + x - PIT_X0) / 2, (PIT_W[1] - y - PIT_Z0) / 2
    if not (0 <= fx < 9 and 0 <= fz < 7):
        return 0.0
    i, j = int(fx), int(fz)
    tx, tz = fx - i, fz - j
    top = PIT[j][i] * (1 - tx) + PIT[j][i + 1] * tx
    bot = PIT[j + 1][i] * (1 - tx) + PIT[j + 1][i + 1] * tx
    return top * (1 - tz) + bot * tz


def uv_of(x, y):
    return (x * UAX[0] + y * UAX[1], x * VAX[0] + y * VAX[1])


def bar_pt(u, v):
    return (UAX[0] * u + VAX[0] * v, UAX[1] * u + VAX[1] * v)


def urect(u0, u1, v0, v1):
    return mk.ring([bar_pt(u0, v0), bar_pt(u1, v0), bar_pt(u1, v1), bar_pt(u0, v1)])


def tr_z(u):
    return TR_Z[0] + (u - TR_U[0]) / (TR_U[1] - TR_U[0]) * (TR_Z[1] - TR_Z[0])


def sbox(K, tag, mat, ring, dz, drop=0.0):
    """Closed box whose top follows the trellis slope (drop below it) and is dz deep."""
    top = [(*p, tr_z(uv_of(*p)[0]) - drop) for p in ring]
    bot = [(x, y, z - dz) for x, y, z in top]
    cx, cy = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        K.face(tag, mat, [bot[i], bot[j], top[j], top[i]],
               ((ring[i][0] + ring[j][0]) / 2 - cx, (ring[i][1] + ring[j][1]) / 2 - cy, 0))
    K.face(tag, mat, top, (0, 0, 1))
    K.face(tag, mat, bot, (0, 0, -1))


def cut_z(u, uc):
    """Lower edge of the skin beside the A-frame: the cut runs from SKIN at CUT_D up to CUT_H on the corner edge."""
    return SKIN if uc is None else max(SKIN, CUT_H - (CUT_H - SKIN) * abs(u - uc) / CUT_D)


def clip_quad(K, w, mat, u0, u1, z0, z1, uc):
    """Flat skin patch minus the A-frame cut."""
    if uc is None:
        return w.quad(K, "lo", mat, u0, u1, z0, z1)
    h = lambda u: CUT_H - (CUT_H - SKIN) * abs(u - uc) / CUT_D
    poly, pts = [(u0, z0), (u1, z0), (u1, z1), (u0, z1)], []
    for k in range(4):          # Sutherland-Hodgman against z >= h(u)
        (ua, za), (ub, zb) = poly[k], poly[(k + 1) % 4]
        da, db = za - h(ua), zb - h(ub)
        if da >= 0:
            pts.append((ua, za))
        if da * db < 0:
            t = da / (da - db)
            pts.append((ua + t * (ub - ua), za + t * (zb - za)))
    if len(pts) >= 3:
        K.face("lo", mat, [w.p(u, 0, z) for u, z in pts], (*w.n, 0))


def near(ws, x, y):
    """Nearest wall to (x, y) -> (wall, u along it)."""
    best = None
    for w in ws:
        u = min(max((x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1], 0), w.L)
        d = math.dist((x, y), w.p(u, 0, 0)[:2])
        if best is None or d < best[0]:
            best = (d, w, u)
    return best[1], best[2]


def side_of(w):
    """Which face this wall is: nw, sse, ene, wsw (bar), wing_e, wing_w, stair (concrete stair tower), back (against MT)."""
    x, y = w.p(w.L / 2, 0, 0)[:2]
    u, v = uv_of(x, y)
    nu, nv = uv_of(*w.n)
    if v < BAR_V[1] + 0.5:
        return ("ene" if nu > 0 else "wsw") if abs(nu) > 0.8 else ("nw" if nv < 0 else "sse")
    if abs(nv) < 0.1:
        return "wing_e" if nu > 0 else "wing_w"
    return "back" if nv > 0.95 else "stair"


def skin(K, w, side, rng):
    """Upper glass skin: storey rows, module mullions, and the dark solar-cell strips near the E corner."""
    uc = 0.0 if math.dist(w.a, CORNER) < 0.1 else w.L if math.dist(w.p(w.L, 0, 0)[:2], CORNER) < 0.1 else None
    win, slab, span = (WIN_S, SLAB_S, SPAN_S) if side == "sse" else (WIN, SLAB, SPAN)
    for z0, z1 in zip(ROWS, ROWS[1:]):
        if z1 - z0 > 3:
            with K.tinted(win):
                clip_quad(K, w, M_CLEAR, 0, w.L, z0, z0 + WINDOW, uc)
            far = 20.0 if side == "sse" and uc is not None else 0.0     # up to here from the corner the band is glass, beyond it a lit ceiling
            with K.tinted(slab):
                clip_quad(K, w, M_CLEAR, *(sorted((uc, abs(uc - far))) if far else (0, w.L)), z0 + WINDOW, z1, uc)
            if far:
                with K.tinted((0.80, 0.84, 0.84)):
                    w.quad(K, "lo", M_MUL, *sorted((abs(uc - far), w.L - uc)), z0 + WINDOW, z1)
        elif z0 == ROWS[1]:
            with K.tinted(span):
                clip_quad(K, w, M_CLEAR, 0, w.L, z0, z1, uc)
        else:
            with K.tinted(win):
                clip_quad(K, w, M_CLEAR, 0, w.L, z0, z1, uc)
    w.quad(K, "lo", M_MET, 0, w.L, ROWS[-1], Z_TOP)
    if side == "wing_w":                        # grey metal screen on the upper storeys [seen sv_wing_from_s]
        with K.tinted(POD):
            w.box(K, "lo", M_MET, 0, w.L, 10.4, ROWS[-1], 0, 0.2)
    tint, deep = ((1, 1, 1), 0.15) if side in ("sse", "wing_e") else (BAR_DK, 0.08)     # light fins on the plaza faces only
    n = max(1, round(w.L / MOD))
    with K.tinted(tint):
        for i in range(n + 1):
            u = min(max(w.L * i / n, 0.04), w.L - 0.04)
            z = cut_z(u, uc)
            w.box(K, "md", M_MUL, u - 0.035, u + 0.035, z + (0.3 if z > SKIN else 0), ROWS[-1], 0, deep if side != "wing_w" else 0.23)
        for z in ROWS[1:-1]:
            c = CUT_D * (CUT_H - z) / (CUT_H - SKIN) if uc is not None and z < CUT_H else 0.0
            w.box(K, "md", M_MUL, c if uc == 0 else 0, w.L - (c if uc else 0), z - 0.04, z + 0.04, 0, deep * 0.7 if side != "wing_w" else 0.22)
    if side not in ("sse", "ene") or w.L < 12:
        return
    if side == "sse":
        shades(K, w, uc, n)
    share, thin, end = SOLAR[side]
    for i in range(n):                          # solar cells [seen sv_aframe, 037]: half-module strips, half a storey high
        for j in (0, 1):
            a = w.L * (i + j / 2) / n + 0.09
            b = a + w.L / n / 2 - 0.13
            m = abs((a + b) / 2 - uc)           # distance from the E corner
            p = share * min(1, (end - m) / (end - thin))
            for z0, z1 in [(4.75, 5.95)] + [(r + 0.08 + h * 2.2, r + 2.12 + h * 2.2) for r in ROWS[2:5] for h in (0, 1)]:
                if rng.random() < p and max(cut_z(a, uc), cut_z(b, uc)) + 0.4 < z0:
                    with K.tinted((0.30, 0.31, 0.33)):
                        w.quad(K, "lo", M_CLEAR, a, b, z0, z1, 0.04)
                    with K.tinted((0.56, 0.58, 0.60)):      # cell grid
                        k = round((z1 - z0) / 0.4)
                        for q in range(1, k):
                            zc = z0 + (z1 - z0) * q / k
                            w.quad(K, "hi", M_CLEAR, a, b, zc - 0.02, zc + 0.02, 0.055)
                        w.quad(K, "hi", M_CLEAR, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, z0, z1, 0.065)


def shades(K, w, uc, n):
    """What shows through the SSE glass: steel zigzag under each floor, thin rods, shade lines, a run of white blinds [seen sv_wing 2026-07]."""
    line = lambda tag, mat, ua, za, ub, zb, t: K.face(tag, mat, [w.p(ua, 0.02, za), w.p(ub, 0.02, zb), w.p(ub, 0.02, zb + t), w.p(ua, 0.02, za + t)], (*w.n, 0))
    at = lambda m: abs(uc - m)                  # m = distance from the E corner
    step = w.L / n
    for r in ROWS[2:5]:
        zs, zt = r + WINDOW, r + (4.3 if r > ROWS[3] else 4.4)
        for i in range(n):
            m0, m1 = i * step + 0.05, (i + 1) * step - 0.05
            if cut_z(at(m0), uc) + 0.3 > r:
                continue
            with K.tinted((0.50, 0.53, 0.55)):
                za, zb = (zs + 0.1, zt - 0.25) if i % 2 else (zt - 0.25, zs + 0.1)
                line("md", M_CLEAR, at(m0), za, at(m1), zb, 0.09)
            with K.tinted((0.80, 0.82, 0.82)):
                line("hi", M_MET, at(m0 + 0.5), r + 1.3, at(m0 + 0.95), r + 1.9, 0.05)
        m = max(0.0, CUT_D * (CUT_H - r) / (CUT_H - SKIN)) + 0.1
        with K.tinted((0.72, 0.75, 0.76)):
            for z in (zs, zs + 0.45, zs + 0.9, zs + 1.35):
                w.quad(K, "hi", M_MET, *sorted((at(m), at(w.L - 0.1))), z, z + 0.07, 0.03)
    with K.tinted((0.98, 1, 0.99)):             # white blinds, seven modules at the wing, storey 2
        for i in range(n - 8, n - 1):
            w.quad(K, "lo", M_MUL, *sorted((at(i * step + 0.06), at((i + 1) * step - 0.06))), ROWS[2] + 0.2, ROWS[2] + 2.3, 0.02)


def ground(K, w, side, holes, u0, u1):
    """Ground storey 0..SKIN on the wall set back behind the skin, around the entrance holes."""
    lobby = w.L - 7.4                           # wing_e: the wall runs from MacKimmie Tower to the bar
    pos, segs = u0, []
    for a, b, top in sorted(holes):
        segs += [(pos, a, 0.0), (a, b, top)]
        pos = b
    for a, b, z in segs + [(pos, u1, 0.0)]:
        if b - a < 0.05:
            continue
        cuts = [a, b]
        if side == "wing_e":                    # glazed lobby corner, then 9 metal panels, then concrete [seen sv_wing_e]
            cuts = sorted({a, b, *(c for c in (2.2, lobby) if a < c < b)})
        for a, b in zip(cuts, cuts[1:]):
            c = (a + b) / 2
            if side == "wing_e" and c < 2.2:
                w.quad(K, "lo", M_CON, a, b, z, SKIN)
            elif side == "ene" or side == "wing_e" and c < lobby or side == "sse" and w.L < 12:
                # metal panels with light joints [seen 037, sv_aframe_b, sv_wing_e; left of the main doors sv_wsw]
                with K.tinted(PANEL):
                    w.quad(K, "lo", M_MET, a, b, z, SKIN)
                k = round((b - a) / 1.45)
                for i in range(k + 1):
                    u = min(max(a + (b - a) * i / k, a + 0.03), b - 0.03)
                    w.box(K, "md", M_MUL, u - 0.025, u + 0.025, z, SKIN, 0, 0.05)
            else:                               # full-height glazing [seen sv_wing, sv_nw1, sv_wsw_end]
                with K.tinted(SPAN if side == "wing_w" else LOBBY):
                    w.quad(K, "lo", M_CLEAR, a, b, z, SKIN)
                k = max(1, round((b - a) / MOD))
                with K.tinted((1, 1, 1) if side in ("sse", "wing_e", "wing_w") else BAR_DK):
                    for i in range(k + 1):
                        u = min(max(a + (b - a) * i / k, a + 0.035), b - 0.035)
                        w.box(K, "md", M_MUL, u - 0.035, u + 0.035, z, SKIN, 0, 0.08)


def stair(K, w):
    """Concrete stair tower at the wing's SW corner, one column of windows with white spandrels [seen sv_wing_from_s, sv_wsw]."""
    slits = [(w.L - 3.0, w.L - 0.9, z, z + 3.7) for z in (6.0, 10.4, 14.8)] if w.L > 5 else []
    ak.punched(K, w, 0, Z_TOP, M_CON, slits, M_BLUE, 0.25, mullion=1.05, frame=M_MUL, sill=None)
    for z in (2.3, 4.6, 6.9, 9.2, 11.5, 13.8, 16.1, 18.4):          # board joints
        with K.tinted((0.6, 0.6, 0.6)):
            w.box(K, "hi", M_CON, 0, slits[0][0] - 0.1 if slits else w.L, z - 0.02, z + 0.02, 0, 0.015)
    if slits:
        for z in (5.2, 9.75, 14.15, 18.55):
            w.box(K, "md", M_MET, w.L - 3.0, w.L - 0.9, z, z + 0.6, 0, 0.06)


def well(K, w, mat):
    """Wall continued down into the sunken well (PIT)."""
    k = max(1, math.ceil(w.L / 1.5))
    for i in range(k):
        pa, pb = w.L * i / k, w.L * (i + 1) / k
        d = max(pit(*w.p(t, 0, 0)[:2]) for t in (pa, (pa + pb) / 2, pb))
        if d > 0.1:
            w.quad(K, "lo", mat, pa, pb, -d, 0)


def pod(K, plan, z_wall, z_front, z_top, hood=False):
    """Metal window box: splayed frame (deep tray below) around one recessed green-tinted window [seen sv_nw2, sv_wing_e, sv_wsw_end].
    hood: the tray is a rounded polished sheet [seen sv_wing, sv_wing_e 2026-07]."""
    a, b, c, d = plan
    mid = (sum(p[0] for p in plan) / 4, sum(p[1] for p in plan) / 4)
    away = lambda p, q: ((p[0] + q[0]) / 2 - mid[0], (p[1] + q[1]) / 2 - mid[1], 0)
    with K.tinted(POD):
        for p, q, zp, zq in ((a, b, z_wall, z_front), (d, c, z_wall, z_front)):
            K.face("lo", M_MET, [(*p, zp), (*q, zq), (*q, z_top), (*p, z_top)], away(p, q))
        K.face("lo", M_MET, [(*a, z_top), (*b, z_top), (*c, z_top), (*d, z_top)], (0, 0, 1))
        K.face("lo", M_MET, [(*a, z_wall), (*b, z_front), (*c, z_front), (*d, z_wall)], (0, 0, -1))
        f = ak.Wall(b, c)
        if f.n[0] * away(b, c)[0] + f.n[1] * away(b, c)[1] < 0:
            f = ak.Wall(c, b)
        L, zs, zh, deep = f.L, z_front + (1.5 if hood else 1.15), z_top - 0.9, -1.2 if hood else -0.8
        rim = [f.p(0, 0, z_front), f.p(L, 0, z_front), f.p(L, 0, z_top), f.p(0, 0, z_top)]
        win = [f.p(0.65, deep, zs), f.p(L - 0.65, deep, zs), f.p(L - 0.65, deep, zh), f.p(0.65, deep, zh)]
    if hood:                                    # quarter ellipse from the sill out and down to the lip
        def arc(t, u):
            k = 1 - math.sin(t)                 # 1 at the sill, 0 at the lip
            return f.p(0.65 * k + u * (L - 1.3 * k), deep * k, z_front + (zs - z_front) * math.cos(t))
        ts = [math.pi / 2 * i / 6 for i in range(7)]
        for t0, t1 in zip(ts, ts[1:]):
            nz = math.sin((t0 + t1) / 2)
            out = (f.n[0] * nz, f.n[1] * nz, math.cos((t0 + t1) / 2))
            K.face("lo", M_MUL, [arc(t1, 0), arc(t1, 1), arc(t0, 1), arc(t0, 0)], out)
            with K.tinted((0.45, 0.46, 0.47)):  # sheet seams
                for u in (0.2, 0.4, 0.6, 0.8):
                    K.face("hi", M_MUL, [tuple(c + 0.012 * o for c, o in zip(arc(t, u + du), out)) for t, du in ((t1, -0.003), (t1, 0.003), (t0, 0.003), (t0, -0.003))], out)
    for i in range(hood, 4):
        with K.tinted(SPLAY if i == 0 else POD):
            K.face("lo", M_MET, [rim[i], rim[(i + 1) % 4], win[(i + 1) % 4], win[i]], (*f.n, 0))
    K.face("lo", M_GREEN, win, (*f.n, 0))
    f.box(K, "md", M_MUL, L / 2 - 0.04, L / 2 + 0.04, zs, zh, deep, deep + 0.08)
    with K.tinted((0.35, 0.36, 0.37)):          # panel joints on the cheeks
        for p, q in ((a, b), (d, c)):
            s = ak.Wall(p, q)
            if s.n[0] * away(p, q)[0] + s.n[1] * away(p, q)[1] < 0:
                s = ak.Wall(q, p)
            for z in (z_front + (z_top - z_front) * t for t in (0.25, 0.5, 0.75)):
                s.quad(K, "hi", M_MET, 0, s.L, z - 0.02, z + 0.02, 0.012)


def aframe(K, ws):
    """Glazed portal between the two cut ends of the skin, its legs, the ribbed hood and the entrance."""
    cw = [w for w in ws if math.dist(w.a, CORNER) < 0.1 or math.dist(w.p(w.L, 0, 0)[:2], CORNER) < 0.1]
    feet = [w.p(CUT_D, 0, 0) if math.dist(w.a, CORNER) < 0.1 else w.p(w.L - CUT_D, 0, 0) for w in cw]
    out = (CORNER[0] - (feet[0][0] + feet[1][0]) / 2, CORNER[1] - (feet[0][1] + feet[1][1]) / 2)
    lt = (-out[1], out[0])
    fa, fb = sorted((f[:2] for f in feet), key=lambda p: p[0] * lt[0] + p[1] * lt[1])
    dw = ak.Wall(fa, fb)
    C, H = dw.L / 2, CUT_H
    P, n, down = dw.p, (*dw.n, 0), (0, 0, -1)
    A, B = (*CORNER, H), P(C, 0, H)
    leg = 0.55                                  # width of a leg along the portal
    for s, f in ((-1, fa), (1, fb)):
        q = lambda x, o, z: P(C + s * x, o, z)  # x = distance from the portal's centre line
        x = lambda z: C * (1 - z / H)           # outer edge of the leg
        with K.tinted(HOOD):
            K.face("lo", M_MET, [(*f, SKIN), A, B], down)
            K.face("lo", M_MET, [(*f, SKIN), B, q(x(SKIN), 0, SKIN)], n)
            for t in (0.25, 0.5, 0.75):         # soffit ribs
                e = lambda z: (f[0] + (CORNER[0] - f[0]) * t, f[1] + (CORNER[1] - f[1]) * t, z)
                g = SKIN + (H - SKIN) * t
                ak.rod(K, "hi", M_MET, e(g - 0.05), (*B[:2], H - 0.08) if t == 1 else q(C * (1 - t), 0, g - 0.05), 0.04)
        with K.tinted(LOBBY):                   # glass outside the leg
            K.face("lo", M_CLEAR, [q(C, 0, 0), q(x(SKIN), 0, SKIN), q(C, 0, SKIN)], n)
        i = lambda z: x(z) - leg                # inner edge
        with K.tinted(LEG):
            top = H * (1 - leg / C)
            K.face("lo", M_MET, [q(C, 0.3, 0), q(i(0), 0.3, 0), q(0, 0.3, top), q(0, 0.3, H)], n)
            # sides of the leg: lo as well, or the sky shows between the leg and the glass behind it
            K.face("lo", M_MET, [q(C, 0, 0), q(C, 0.3, 0), q(0, 0.3, H), q(0, 0, H)], (s * dw.t[0], s * dw.t[1], 0.5))
            K.face("lo", M_MET, [q(i(0), 0, 0), q(i(0), 0.3, 0), q(0, 0.3, top), q(0, 0, top)], (-s * dw.t[0], -s * dw.t[1], -0.5))
        with K.tinted((0.5, 0.5, 0.49)):        # solid grey panel between the leg and the door recess
            K.face("lo", M_MET, [q(i(0), 0, 0), q(2.2, 0, 0), q(2.2, 0, 3.7), q(max(i(3.7), 2.2), 0, 3.7)], n)
        K.face("lo", M_CLEAR, [q(i(3.7), 0, 3.7), q(0, 0, 3.7), q(0, 0, top)], n)
        for z in (3.76, 4.7, 6.4, 7.0):         # portal glazing bars
            u = sorted((C, C + s * i(z)))
            dw.box(K, "md", M_MUL, *u, z - 0.05, z + 0.05, 0, 0.1)
        dw.box(K, "md", M_MUL, *sorted((C + s * 0.95, C + s * 1.05)), 3.8, H * (1 - 1.05 / C) - 0.75, 0, 0.12)
    for w, f in zip(cw, feet):                  # light edge of the hood on the cut skin
        o = (w.n[0] * 0.22, w.n[1] * 0.22, 0.0)
        f, e = (*f[:2], SKIN), (CORNER[0] - f[0], CORNER[1] - f[1], H - SKIN)
        r = 0.3 / math.hypot(e[0], e[1]) * math.dist((0, 0, 0), e)            # vertical height of a 0.3 m wide strip
        f2, A2 = (*f[:2], SKIN + r), (*CORNER, H + r)
        fo, Ao, f2o, A2o = [tuple(q[i] + o[i] for i in range(3)) for q in (f, A, f2, A2)]
        with K.tinted(LEG):
            K.face("lo", M_MET, [fo, Ao, A2o, f2o], o)
            K.face("lo", M_MET, [f, A, Ao, fo], down)
            K.face("md", M_MET, [f2, A2, A2o, f2o], (0, 0, 1))
    with K.tinted((0.9, 0.9, 0.9)):             # one 2-leaf door with side glass, set back 1.5 m [seen sv 2026-07]
        ak.entrance(K, dw, C - 2.2, C + 2.2, doors=2, leaf=0.95, head=2.4, top=3.7, recess=1.5, glass=M_CLEAR,
                    frame=M_MUL, wall=M_MET, opener=(C + 1.7, 1.0))    # wheelchair=yes; opener post [inferred]
    ENT_CAMS["ent_aframe"] = ((dw.p(C + 1.5, 13, 1.7), dw.p(C, 0, 3.6), 24.0), (1024, 640))


def trellis(K):
    """Open steel roof trellis over the bar (not the wing): a ladder all round, cross beams ~8 m, purlins, corner posts."""
    (u0, u1), (v0, v1) = TR_U, TR_V
    e, q = 0.35, 2.4                            # q: width of the ladder
    for a, b, c, d in ((u0, u1, v0, v0 + e), (u0, u1, v1 - e, v1), (u0, u0 + e, v0 + e, v1 - e), (u1 - e, u1, v0 + e, v1 - e)):
        sbox(K, "lo", M_MET, urect(a, b, c, d), TR_D)
    for i in range(1, 11):
        u = u0 + (u1 - u0) * i / 11
        sbox(K, "md", M_MET, urect(u - 0.15, u + 0.15, v0 + e, v1 - e), TR_D - 0.15, drop=0.06)
    for v in (v0 + q, v0 + (v1 - v0) / 3, v0 + 2 * (v1 - v0) / 3, v1 - q):
        sbox(K, "md", M_MET, urect(u0 + e, u1 - e, v - 0.12, v + 0.12), TR_D - 0.2, drop=0.12)
    for u in (u0 + q, u1 - q):
        sbox(K, "md", M_MET, urect(u - 0.12, u + 0.12, v0 + e, v1 - e), TR_D - 0.18, drop=0.09)
    n = 44                                      # rungs, one in four is a cross beam
    for i in range(1, n):
        u = u0 + (u1 - u0) * i / n
        if i % 4:
            for a, b in ((v0 + e, v0 + q - 0.12), (v1 - q + 0.12, v1 - e)):
                sbox(K, "hi", M_MET, urect(u - 0.06, u + 0.06, a, b), 0.15, drop=0.18)
    for i in range(1, 16):
        v = v0 + q + (v1 - v0 - 2 * q) * i / 16
        for a, b in ((u0 + e, u0 + q - 0.12), (u1 - q + 0.12, u1 - e)):
            sbox(K, "hi", M_MET, urect(a, b, v - 0.06, v + 0.06), 0.15, drop=0.18)
        for a, b, _, _ in ROOF_BOXES:           # closer purlins over the roof boxes
            if v0 + q + 1.5 < v < v1 - q - 5:
                sbox(K, "hi", M_MET, urect(a, b, v - 0.06, v + 0.06), 0.15, drop=0.3)
    for u, v in ((BAR_U[0], BAR_V[0]), (BAR_U[1], BAR_V[0]), (BAR_U[1], BAR_V[1]), (BAR_U[0], BAR_V[1])):
        u, v = u - math.copysign(0.4, u), v - math.copysign(0.4, v)
        ak.prism(K, urect(u - 0.2, u + 0.2, v - 0.2, v + 0.2), ROOF, tr_z(u) - TR_D, M_MET, None)


def roof(K):
    for a, b, c, d in ROOF_BOXES:
        ak.prism(K, urect(a, b, c, d), ROOF, ROOF + 1.4, M_MET, M_ROOF)
    for u, v, l, m, turn in OVALS:              # tilted oval skylights: white rim, blue glass
        rim, eye = [[(l * k * math.cos(t), m * k * math.sin(t)) for t in (2 * math.pi * i / 16 for i in range(16))] for k in (1, 0.82)]
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        x, y = bar_pt(u, v)
        put = lambda r, z: [(x + a * c - b * s, y + a * s + b * c, ROOF + z + 0.16 * b) for a, b in r]
        lo, top, gl = [(a, b, ROOF) for a, b, _ in put(rim, 0)], put(rim, 1.3), put(eye, 1.2)
        for i in range(16):
            j = (i + 1) % 16
            K.face("md", M_MET, [lo[i], lo[j], top[j], top[i]], (lo[i][0] - x, lo[i][1] - y, 0))
            K.face("md", M_MET, [top[i], top[j], gl[j], gl[i]], (0, 0, 1))
        K.face("md", M_BLUE, gl, (0, 0, 1))
    with K.tinted((0.72, 0.73, 0.74)):          # grating behind the parapet, all round the bar and along the wing [seen aerial]
        (u0, u1), (v0, v1), t = BAR_U, BAR_V, 0.45
        for r in ((u0 + t, u1 - t, v0 + t, v0 + 2.3), (u0 + t, u1 - t, v1 - 2.3, v1 - t),
                  (u0 + t, u0 + 2.3, v0 + 2.3, v1 - 2.3), (u1 - 2.3, u1 - t, v0 + 2.3, v1 - 2.3),
                  (1.2, 3.0, v1 + 0.1, 35.5), (-19.3, -17.5, v1 + 0.1, 25.5)):
            ak.prism(K, urect(*r), ROOF, ROOF + 0.7, M_MET, M_MET, tag="md")


def ducts(K):
    """The roof's ducts: 12-sided tubes and plain boxes, their bands on the hi tier."""
    at = lambda p: (p[0] - PIT_W[0], PIT_W[1] - p[1])
    def tube(tag, a, b, r, ends=()):            # ends: 0 closes it at a, 1 at b
        (ax, ay), (bx, by) = a, b
        l = math.hypot(bx - ax, by - ay)
        nx, ny = (ay - by) / l, (bx - ax) / l
        ring = lambda p: [(p[0] + nx * r * math.cos(t), p[1] + ny * r * math.cos(t), ROOF + DUCT_R + r * math.sin(t)) for t in (math.pi * (i + 0.5) / 6 for i in range(12))]
        p, q = ring(a), ring(b)
        for i in range(12):
            j, t = (i + 1) % 12, math.pi * (i + 1) / 6
            if i != 8:                          # the facet on the roof
                K.face(tag, M_MET, [p[i], q[i], q[j], p[j]], (nx * math.cos(t), ny * math.cos(t), math.sin(t)))
        for e in ends:
            K.face(tag, M_MET, q if e else p, ((bx - ax) * (e or -1), (by - ay) * (e or -1), 0))
    def bands(a, b, draw):
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        n, go = int(l / 1.3), lambda d: (a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l)
        with K.tinted((0.55, 0.57, 0.6)):
            for k in range(1, n + 1):
                draw(go(l * k / (n + 1) - 0.08), go(l * k / (n + 1) + 0.08))
    for line in ROUND_DUCTS:
        pts = [at(p) for p in line]
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            tube("md", a, b, DUCT_R, [0] * (i == 0) + [1])
            bands(a, b, lambda p, q: tube("hi", p, q, DUCT_R + 0.04))
    def box(tag, a, b, w, h):
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        nx, ny = (a[1] - b[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2
        ak.prism(K, mk.ring([(a[0] - nx, a[1] - ny), (b[0] - nx, b[1] - ny), (b[0] + nx, b[1] + ny), (a[0] + nx, a[1] + ny)]), ROOF, ROOF + h, M_MET, M_MET, tag=tag)
    for i, line in enumerate(SQUARE_DUCT):
        a, b = map(at, line)
        box("md", a, b, DUCT_W, DUCT_W - 0.02 * i)
        bands(a, b, lambda p, q: box("hi", p, q, DUCT_W + 0.08, DUCT_W + 0.04))


def build():
    K = ak.Kit()
    K.tint[M_CON] = (0.72, 0.73, 0.74)
    K.tint[M_ROOF] = (0.88, 0.88, 0.86)         # pale grey membrane [seen City aerial 2026-09]
    rng = random.Random(1)
    osm = O["osm_footprint"]
    ring = mk.ring([osm[i] for i in (0, 1, 2, 8, 9, 14, 36, 38, 42, 46)])     # OSM corners without the pods
    inner = mk.offset_ring(ring, -IN)
    ws, gs = ak.walls(ring), ak.walls(inner)
    sides = [side_of(w) for w in ws]

    holes, ent = {}, []                         # entrance holes first, filled after the facade
    for x, y, name, hw, doors, leaf, top, extra in DOORS:
        w, u = near([g for g, s in zip(gs, sides) if s not in ("stair", "back")], x, y)
        u = min(max(u, hw / 2 + 0.3), w.L - hw / 2 - 0.3)
        holes.setdefault(id(w), []).append((u - hw / 2, u + hw / 2, top))
        ent.append((name, w, u, hw, doors, leaf, top, extra))
    solid = ("stair", "back")
    for k, (w, g, side) in enumerate(zip(ws, gs, sides)):
        if side == "stair":
            stair(K, w)
            well(K, w, M_CON)
        elif side == "back":                    # against MacKimmie Tower: no photo, plain curtain wall [inferred]
            ak.curtain(K, w, 0, Z_TOP, M_BLUE, M_MUL, mullion=3.0, transoms=[SKIN, 10.4, 14.8])
            well(K, w, M_BLUE)
        else:
            skin(K, w, side, rng)
            at_a, at_b = math.dist(w.a, CORNER) < 0.1, math.dist(w.p(w.L, 0, 0)[:2], CORNER) < 0.1
            o0, o1 = CUT_D if at_a else 0.0, w.L - (CUT_D if at_b else 0.0)
            off = (g.a[0] - w.a[0]) * w.t[0] + (g.a[1] - w.a[1]) * w.t[1]
            g0, g1 = CUT_D - IN - off if at_a else 0.0, w.L - CUT_D + IN - off if at_b else g.L
            ground(K, g, side, holes.get(id(g), []), g0, g1)
            with K.tinted((0.5, 0.5, 0.5)):     # underside of the skin
                K.face("lo", M_MET, [w.p(o0, 0, SKIN), w.p(o1, 0, SKIN), g.p(g1, 0, SKIN), g.p(g0, 0, SKIN)], (0, 0, -1))
            for j, end, t in ((k - 1, 0, 1), ((k + 1) % len(ws), 1, -1)):     # step between a set-back and a flush ground storey
                if sides[j] in solid:
                    p, q = (w.p(w.L * end, 0, 0), g.p(g.L * end, 0, 0))
                    K.face("lo", M_CON, [p, q, (*q[:2], SKIN), (*p[:2], SKIN)], (t * w.t[0], t * w.t[1], 0))
    ak.parapet(K, ring, ROOF, PARA, M_MET, M_MET, M_ROOF)
    aframe(K, ws)

    wing = ws[sides.index("wing_e")]
    for plan, z_wall, z_front, z_top in PODS:
        if plan == "wing":
            plan = [wing.p(u, o, 0)[:2] for u, o in ((wing.L - 12.7, 0), (wing.L - 12.7, 3.0), (wing.L - 5.9, 3.0), (wing.L - 5.9, 0))]
            with K.tinted(LEG):                 # diagonal strut under the hood [seen sv_wing, sv_wing_e]
                u = wing.L - 9.3
                ak.rod(K, "hi", M_MET, wing.p(u, 1.2, 5.5), wing.p(u, 0.05, 4.2), 0.09)
            pod(K, plan, z_wall, z_front, z_top, hood=True)
        else:
            pod(K, plan, z_wall, z_front, z_top)

    for name, w, u, hw, doors, leaf, top, extra in ent:    # OSM entrances
        ak.entrance(K, w, u - hw / 2, u + hw / 2, doors=doors, leaf=leaf, top=top,
                    glass=M_CLEAR, frame=M_MUL, wall=M_MUL, **extra)
        ENT_CAMS[f"ent_{name}"] = ((w.p(u + 2.0, 8.0, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))
        if name == "wing":
            wing_name(K, w, u + 2.3)

    # white portal around the TFDL bridge at the main entrance [seen sv_wsw, sv_wing_from_s 2026-09; place from the City aerial]
    with K.tinted((0.88, 0.88, 0.86)):
        t, c = ak.Wall((-14.4, -31.4), (-12.0, -36.5)), 0.8        # across the bridge
        t.box(K, "md", M_MET, 0, c, 0, 11.2, -c / 2, c / 2, back=True)
        t.box(K, "md", M_MET, t.L - 0.6, t.L, 0, 11.2, -0.3, 0.3, back=True)
        for z0, z1 in ((4.2, 4.8), (10.6, 11.15)):
            t.box(K, "md", M_MET, c, t.L - 0.6, z0, z1, -0.25, 0.25, back=True)

    roof(K)
    ducts(K)
    trellis(K)
    ENT_CAMS["overview_ne"] = (ak.overview(K, bearing=70), (640, 480))
    return K


def wing_name(K, w, u):
    """Name over the wing door, two white lines with a red bar before them [seen TFDL sv_E_far, Jul 2026]."""
    for text, z in (("Hunter Student Commons", 3.56), ("& MacKimmie Tower", 2.97)):
        letters(Pen(K, M_MET), text, w.p(u - 3.9, 0.16, z), 0.42, right=w.t, max_w=6.5, align="LEFT")
    with K.tinted((0.7, 0.08, 0.08)):
        w.box(K, "md", M_MET, u - 4.35, u - 4.1, 2.95, 4.0, 0, 0.16)


def main(render=True):
    K = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, {**CAMERAS, **ENT_CAMS}, render, views=VIEWS,
                  name="Hunter Student Commons", storeys=4,
                  notes="facades rebuilt 2026-12-21 from Street View of Jun-Sep 2026; see refpack/REFS.md")


if __name__ == "__main__":
    main()
