"""HNSC exterior on archkit (models/_tools/REMODEL.md). Run inside Blender:
    import runpy; meta = runpy.run_path("/abs/models/HNSC/build.py")["main"]()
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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no committable photo exists (refs/SOURCES.md)
CAMERAS = {}                     # + ent_* cameras added by build()
# Street View (view-only) cameras: pano lat/lon -> model frame, z = ground ~0 + 2.5 [pano ground inferred]
VIEWS = {"sv_wsw": ak.sv_cam(-22.9, -37.5, 2.5, 62, 0, 80, (1280, 577)),     # main entrance, Sep 2026
         "sv_wing": ak.sv_cam(30.2, -20.9, 2.5, 320, 0, 80, (1280, 577)),
         "sv_aframe": ak.sv_cam(63.0, 9.0, 2.5, 316, 0, 80, (1280, 577))}
LO_MERGE = {"cf_glass_dark": "cf_glass_blue", "cf_glass_clear": "cf_glass_blue",
            "cf_mullion_silver": "cf_metal_white", "cf_roof_white": "cf_metal_white"}   # lo tier: 3 materials

# -------------------------------------------------------------------- BUILD ----
# Hunter Student Commons (DIALOG, 2022): 4-storey glass box on the old MacKimmie Block site.
# Main bar ~84 x 31 m (WSW-ENE) plus a ~22 x 20 m wing running SSE to MacKimmie Tower.
# Footprint = OSM way/990521865 as-is; it matches the lean-corrected Esri roof (refpack/REFS.md).
# Heights: no usable LiDAR (2020 DSM predates the building; see REFS.md). All [seen] by photo proportion.
F1 = 5.6                        # ground storey: 0.29 of the wall height at the N corner (photo 037) [seen]
PANEL = F1 - 2.0                # opaque panels below, dark glazed clerestory in the top 2 m [seen 037, vstrat]
UP = 4.6                        # storeys 2-4 [inferred from proportion]
ROOF = F1 + 3 * UP              # 19.4
PARA = 1.1                      # wall top 20.5 m; MT's HNSC_TOP depends on this [seen, 037 fit]
Z_TOP = ROOF + PARA
UAX, VAX = (0.867, 0.498), (0.498, -0.867)    # bar frame from OSM: u along the bar (ENE), v across (SSE)
BAR_U, BAR_V = (-28.0, 56.4), (-16.0, 14.8)
# Roof trellis [seen 037, vstrat, KH 142630, sat]: one plane rising toward the ENE end, top of the edge
# beam 1.2 m over the wall top at the WSW end, 3.0 m at the ENE end; 2.5 m overhang at the ENE end.
TR_U, TR_V = (BAR_U[0] - 1.2, BAR_U[1] + 2.5), (BAR_V[0] - 1.2, BAR_V[1] + 1.2)
TR_Z = (Z_TOP + 1.2, Z_TOP + 3.0)
TR_D = 0.6                      # edge beam depth
HEIGHT = TR_Z[1]
# A-frame entrance [seen 043, 037, vstrat]: the E corner is cut by a glazed triangle from the ground 6.5 m
# along each face up to an apex on the corner edge at 10 m; open covered porch (OSM way/1329938940), vestibule
# doors 6.2 m in on the bisector (plan 1: ~6.0 m), soffit sloping from the apex to 4 m over the doors.
CORNER, CUT_D, CUT_H = (56.27, 15.43), 6.5, 10.0
DOOR_D, DOOR_H, DOOR_W = 6.2, 4.0, 6.0
ENT_CAMS = {}

M_PAN, M_BLUE, M_DARK, M_CLEAR = "cf_precast_cream", "cf_glass_blue", "cf_glass_dark", "cf_glass_clear"
M_MET, M_MUL, M_ROOF = "cf_metal_white", "cf_mullion_silver", "cf_roof_white"

# OSM entrance nodes (osm_doors.py HNSC; Overpass unreachable, so no node ids): (x, y, name, hole width, doors, leaf, top, extra).
# Positions [seen osm_paths.json]; look [seen sv 2026-06..09] (refs/view_only/SHOTS.md), details per door below.
CANOPY = dict(out=5.0, z=5.2, thick=0.4, fascia=0.4, mat=M_MET, soffit=M_MET, cols=[0.5, 3.5])
DOORS = [
    # main, wing WSW jog [seen sv 2026-09]: deep columned canopy, glazed lobby (2-leaf units + transom row), silver frames.
    # The OSM edge is 1.9 m, so the lobby sits on the 4.0 m edge next to it (3 units do not fit: 2 units) [position inferred].
    # Steps/rails [seen sv] are not built: the model ground is flat at F1 (see REFS.md).
    (-5.4, -30.1, "wsw", 3.8, 4, 0.85, 4.0, dict(head=2.4, recess=0.3, canopy="wsw")),
    # wing ENE face [seen sv 2026-07]: door + side-opener unit recessed under a big silver overhang (flat here, sloped in the photo)
    (12.8, -15.7, "wing", 1.6, 2, 0.7, 2.6, dict(head=2.3, recess=0.4, canopy=dict(out=2.8, z=3.2, thick=0.3, fascia=0.35, mat=M_MUL, soffit=M_MUL))),
    # nw1, bar NW face [seen sv 2026-06]: 1 unit, 2 leaves, silver frames, flush, no transom, no canopy, level apron
    (29.5, 35.0, "nw1", 1.8, 2, 0.8, 2.5, dict(head=2.4, recess=0.1)),
    # nw2, NW pod [seen sv 2026-06; moved 1.5 m along the pod face onto the 3.3 m edge, the OSM 1.5 m edge is too short for a pair]: 1 unit, 2 leaves, silver frame, small header, no canopy, level path
    (-12.7, 10.6, "nw2", 1.8, 2, 0.8, 2.6, dict(head=2.3, recess=0.1))]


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


def clip_quad(K, w, mat, u0, u1, z0, z1, uc):
    """Flat facade patch minus the A-frame triangle z < CUT_H * (1 - |u - uc| / CUT_D)."""
    h = lambda u: CUT_H * (1 - abs(u - uc) / CUT_D)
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


def is_wing(w):
    return uv_of(*w.p(w.L / 2, 0, 0)[:2])[1] > BAR_V[1] + 0.5


def aframe(K, ws):
    """Legs, open porch (soffit + side glass) and the entrance in a synthetic door wall."""
    cw = [w for w in ws if math.dist(w.a, CORNER) < 0.1 or math.dist(w.p(w.L, 0, 0)[:2], CORNER) < 0.1]
    feet = [w.p(CUT_D, 0, 0) if math.dist(w.a, CORNER) < 0.1 else w.p(w.L - CUT_D, 0, 0) for w in cw]
    P = (*CORNER, CUT_H)
    out = (CORNER[0] - (feet[0][0] + feet[1][0]) / 2, CORNER[1] - (feet[0][1] + feet[1][1]) / 2)
    nrm = math.hypot(*out)
    out = (out[0] / nrm, out[1] / nrm)
    lt = (-out[1], out[0])
    D0 = (CORNER[0] - out[0] * DOOR_D, CORNER[1] - out[1] * DOOR_D)
    a0, b0 = [(D0[0] + s * lt[0] * DOOR_W / 2, D0[1] + s * lt[1] * DOOR_W / 2) for s in (-1, 1)]
    lat = lambda p: (p[0] - D0[0]) * lt[0] + (p[1] - D0[1]) * lt[1]
    fa, fb = sorted(feet, key=lat)
    for f, side, d0 in ((fa, 1, a0), (fb, -1, b0)):
        d = (*d0, DOOR_H)
        K.face("lo", M_MET, [f, P, d], (0, 0, -1))                                  # sloping soffit
        K.face("lo", M_CLEAR, [f, (*d0, 0), d], (lt[0] * side, lt[1] * side, 0))    # glazed side wall
    K.face("lo", M_MET, [P, (*a0, DOOR_H), (*b0, DOOR_H)], (0, 0, -1))
    for w, f in zip(cw, feet):  # legs: 0.5 m white strips over the cut edge, 0.15 m proud, returned into the opening
        o = (w.n[0] * 0.15, w.n[1] * 0.15, 0.0)
        e = [P[i] - f[i] for i in range(3)]
        k = e[2] / sum(c * c for c in e)
        up = [-k * e[0], -k * e[1], 1 - k * e[2]]
        g = 0.5 / math.sqrt(sum(c * c for c in up))
        f2, P2 = [tuple(q[i] + up[i] * g for i in range(3)) for q in (f, P)]
        fo, Po, f2o, P2o = [tuple(q[i] + o[i] for i in range(3)) for q in (f, P, f2, P2)]
        for q, nf in (([fo, Po, P2o, f2o], o), ([f, P, Po, fo], tuple(-c for c in up))):
            K.face("md", M_MET, q, nf)
    back = (out[0] * 0.3, out[1] * 0.3)
    dw = ak.walls([a0, b0, (b0[0] - back[0], b0[1] - back[1]), (a0[0] - back[0], a0[1] - back[1])])[0]
    # [seen sv 2026-07]: ONE 2-leaf door with sidelights inside the frame, narrower than the 6 m base; dark glass at the
    # foot of the legs; triangle infill split by 3 horizontal bars; level paving, no steps
    ua, ub = DOOR_W / 2 - 1.6, DOOR_W / 2 + 1.6
    ak.curtain(K, dw, 0, DOOR_H, M_DARK, M_MUL, 0.0, ua, mullion=2.0)
    ak.curtain(K, dw, 0, DOOR_H, M_DARK, M_MUL, ub, DOOR_W, mullion=2.0)
    ak.entrance(K, dw, ua, ub, doors=2, leaf=0.9, head=2.6, top=DOOR_H, recess=0.3, glass=M_CLEAR,
                frame=M_MUL, wall=M_MET, opener=(ub + 0.4, 1.0))    # wheelchair=yes; opener post [inferred]
    ENT_CAMS["ent_aframe"] = ((dw.p(DOOR_W / 2 + 1.5, 11, 1.7), dw.p(DOOR_W / 2, 0, 1.6), 24.0), (1024, 640))


def trellis(K):
    """Open steel roof trellis over the bar (not the wing): edge beams, cross beams ~8 m, two purlins, corner posts."""
    (u0, u1), (v0, v1) = TR_U, TR_V
    e = 0.35
    for a, b, c, d in ((u0, u1, v0, v0 + e), (u0, u1, v1 - e, v1), (u0, u0 + e, v0, v1), (u1 - e, u1, v0, v1)):
        sbox(K, "lo", M_MET, urect(a, b, c, d), TR_D)
    for i in range(1, 11):
        u = u0 + (u1 - u0) * i / 11
        sbox(K, "md", M_MET, urect(u - 0.15, u + 0.15, v0 + e, v1 - e), TR_D - 0.15, drop=0.06)
    for v in (v0 + (v1 - v0) / 3, v0 + 2 * (v1 - v0) / 3):
        sbox(K, "md", M_MET, urect(u0 + e, u1 - e, v - 0.15, v + 0.15), TR_D - 0.15, drop=0.12)
    for u, v in ((BAR_U[0], BAR_V[0]), (BAR_U[1], BAR_V[0]), (BAR_U[1], BAR_V[1]), (BAR_U[0], BAR_V[1])):
        ak.prism(K, urect(u - 0.2, u + 0.2, v - 0.2, v + 0.2), Z_TOP, tr_z(u) - TR_D, M_MET, None)


def facade(K, w, holes, rng):
    wing = is_wing(w)
    se = w.n[1] < -0.8 and not wing
    pv = 0.0 if wing else 0.45 if se else 0.12 if w.n[0] > 0.8 else 0.25   # fritted PV bays [seen]; other faces [inferred]
    s, e, uc = 0.0, w.L, None
    if math.dist(w.a, CORNER) < 0.1:
        uc, s = 0.0, CUT_D
    elif math.dist(w.p(w.L, 0, 0)[:2], CORNER) < 0.1:
        uc, e = w.L, w.L - CUT_D
    if uc is not None:          # A-frame cut: clipped flat patches
        za, zb = (0, CUT_D) if uc == 0 else (w.L - CUT_D, w.L)
        for z0, z1, mat in ((0, F1, M_DARK), (F1, ROOF, M_BLUE), (ROOF, Z_TOP, M_MET)):
            clip_quad(K, w, mat, za, zb, z0, z1, uc)
    if e - s < 0.15:
        return
    hs = sorted(holes)
    pos, segs = s, []
    for a, b, _ in hs:
        if a > pos:
            segs.append((pos, a))
        pos = b
    if e > pos:
        segs.append((pos, e))

    def panel(a, b, z0, z1):
        if se and b - a > 6 and z0 == 0:        # row of small windows on the SE face [seen vstrat]
            cols = [(c0 + a, c1 + a) for c0, c1 in ak.spaced(b - a, 1.2, 3.5, 1.5)]
            ak.punched(K, w, z0, z1, M_PAN, [(c0, c1, 1.2, 2.6) for c0, c1 in cols], M_DARK, 0.15, u0=a, u1=b)
        else:
            w.quad(K, "lo", M_PAN, a, b, z0, z1)
            if b - a > 2 and z0 == 0:           # precast panel joints
                ak.band(K, w, 1.18, 1.22, 0.03, M_PAN, a, b)
                ak.band(K, w, 2.38, 2.42, 0.03, M_PAN, a, b)

    for a, b in segs:                           # ground storey
        if not se:                              # dark tinted curtain wall, thin mullions [seen sv 2026-06/07]
            ak.curtain(K, w, 0, F1, M_DARK, M_MUL, a, b, mullion=2.0, transoms=[3.0])
        else:
            panel(a, b, 0, PANEL)
            ak.curtain(K, w, PANEL, F1, M_DARK, M_MUL, a, b, mullion=2.5)
    for a, b in segs:                           # ground storey continued down into the well
        k = max(1, math.ceil((b - a) / 1.5))
        for i in range(k):
            pa, pb = a + (b - a) * i / k, a + (b - a) * (i + 1) / k
            d = max(pit(*w.p(t, 0, 0)[:2]) for t in (pa, (pa + pb) / 2, pb))
            if d > 0.1:
                w.quad(K, "lo", M_PAN if se else M_DARK, pa, pb, -d, 0)
    for a, b, top in hs:                        # above the entrance holes
        if not se:
            ak.curtain(K, w, top, F1, M_DARK, M_MUL, a, b, mullion=2.0)
        elif top < PANEL:
            w.quad(K, "lo", M_PAN, a, b, top, PANEL)
            ak.curtain(K, w, PANEL, F1, M_DARK, M_MUL, a, b, mullion=2.5)
        else:
            ak.curtain(K, w, top, F1, M_DARK, M_MUL, a, b, mullion=2.5)
    # storeys 2-4: glass curtain wall with PV frit bays, parapet band
    ak.curtain(K, w, F1, ROOF, M_BLUE, M_MUL, s, e, mullion=3.5, transoms=[F1 + UP, F1 + 2 * UP])
    nb = max(1, round((e - s) / 3.5))
    for i in range(nb):
        a, b = s + (e - s) * i / nb, s + (e - s) * (i + 1) / nb
        for k in range(3):
            if b - a > 1.0 and rng.random() < pv:
                z0 = F1 + k * UP
                w.box(K, "md", M_DARK, a + 0.1, b - 0.1, z0 + 0.1, z0 + UP - 0.1, 0, 0.03)
    w.quad(K, "lo", M_MET, s, e, ROOF, Z_TOP)
    if wing and w.n[0] > 0.8 and w.L > 12:      # cantilevered glass box over the plaza entrance [seen 010; position inferred]
        w.box(K, "md", M_CLEAR, w.L / 2 - 3.0, w.L / 2 + 3.0, F1, F1 + 1.6 * UP, 0.05, 2.5)


def build():
    K = ak.Kit()
    K.tint[M_PAN] = (0.52, 0.53, 0.55)          # grey precast, SE face only [seen sv wsw 2026-09 wall; SE face inferred]
    rng = random.Random(1)
    ring = mk.ring(O["osm_footprint"])
    ws = ak.walls(ring)

    holes, ent = {}, []                         # entrance holes first, filled after the facade
    for x, y, name, hw, doors, leaf, top, extra in DOORS:
        w, u = near(ws, x, y)
        hw = min(hw, w.L - 0.2)
        u = min(max(u, hw / 2 + 0.1), w.L - hw / 2 - 0.1)
        holes.setdefault(id(w), []).append((u - hw / 2, u + hw / 2, top))
        ent.append((name, w, u, hw, doors, leaf, top, extra))
    for w in ws:
        facade(K, w, holes.get(id(w), []), rng)
    ak.parapet(K, ring, ROOF, PARA, M_MET, M_MET, M_ROOF)
    aframe(K, ws)

    for name, w, u, hw, doors, leaf, top, extra in ent:    # OSM entrances
        kw = dict(extra)
        if kw.get("canopy") == "wsw":
            kw["canopy"] = {**CANOPY, "cols": [u - hw / 2 + 0.3, u + hw / 2 - 0.3]}
        ak.entrance(K, w, u - hw / 2, u + hw / 2, doors=doors, leaf=leaf, top=top,
                    glass=M_CLEAR, frame=M_MUL, wall=M_MUL, **kw)
        ENT_CAMS[f"ent_{name}"] = ((w.p(u + 2.0, 8.0, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))

    # skylight drums ("vessels"), Esri positions lean-corrected [seen sat]; real ones are tilted
    for x, y in ((9.9, 0.8), (18.5, 6.0), (29.9, 12.0)):
        oct8 = [(x + 3.0 * math.cos(math.pi * j / 4 + 0.39), y + 3.0 * math.sin(math.pi * j / 4 + 0.39)) for j in range(8)]
        ak.prism(K, oct8, ROOF, ROOF + 2.5, M_MET, M_DARK, tag="md")
    trellis(K)
    return K


def main(render=True):
    K = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, {**CAMERAS, **ENT_CAMS}, render, views=VIEWS,
                  name="Hunter Student Commons", storeys=4,
                  notes="old modelkit build ported to archkit; see refpack/REFS.md")


if __name__ == "__main__":
    main()
