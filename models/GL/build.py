"""GL (Glacier Hall) exterior on archkit (models/_tools/REMODEL.md). Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/GL/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

3 storeys on OSM way/25619419 [osm]. As it stands in Jun-Sep 2026 [seen sv, City aerial]: wall segments with bays are
tan brick over all 3 storeys, the flat ones between are pale stucco over a tan brick ground floor. Three-sided cream bays
with one window band per storey, a wide flat window under each, a low gablet with an arch panel on top. Gabled porch
under the first bay, glazed strip under a tiled skirt roof on its left. South-east door: deep recess under a hipped
tiled canopy on one square concrete post. Tiled roof: one slope per side whose eave follows the zigzag of the walls,
cut by stepped seams, with 4 dormers and small roof windows. Not seen from the ground since 2020: N and NE faces, E side
of the E wing; their bays come from the gablets on the aerial, their windows are [inferred] from the seen faces.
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
REFS = 0                         # committable reference photos in refs/ (none; OL twin photo is in ../OL/refs)
VIEWS = {"sv_entMain_door": ak.sv_cam(-20.5, -24.0, 2.5, 0, 0, 29, (1024, 461)),     # pano URL, Jun 2026 [seen sv]
         "sv_entSvc_door": ak.sv_cam(38.9, -24.0, 2.5, 0, 0, 29, (1024, 461)),
         "sv_entMain_zoom": ak.sv_cam(-20.5, -23.8, 2.5, 0, 0, 53.8, (1024, 461)),    # Aug 2026
         "sv_faceS_E": ak.sv_cam(19.3, -25.0, 2.5, 6, 0, 53.8, (1024, 461)),          # Aug 2026
         "sv_faceW": ak.sv_cam(-58.1, -25.0, 2.5, 23.15, 1.75, 53.8, (1024, 461)),    # Aug 2026
         "sv_entSvc_zoom": ak.sv_cam(38.9, -24.0, 2.5, 3, 0, 53.8, (1024, 461)),      # Aug 2026
         "vo_top": (((5.0, -1.5, 700.0), (5.0, -1.499, 0.0), 229.0), (1089, 684)),     # City aerial, Sep 2026
         "vo_s_high": (((-5.0, -75.0, 28.0), (6.0, -2.0, 3.0), 30.0), (1024, 512)),
         "vo_ne_high": (((60.0, 75.0, 32.0), (8.0, 6.0, 3.0), 30.0), (1024, 512))}
LO_MERGE = {"cf_mullion_bronze": "cf_glass_dark", "cf_concrete_grey": "cf_stucco"}

# -------------------------------------------------------------------- BUILD ----
RIDGE_Z, SLOPE, F, OVER = 11.1, 0.265, 2.9, 0.5      # ridge [lidar]; slope to the 8.4-8.8 m eave [osm]; storey [inferred: 3 x 2.9]
RIDGE = [(-35.5, -24.0), (-35.5, 2.5), (1.62, 2.5), (31.3, 19.1), (46.4, -5.9)]    # mid between the walls of each wing; joints on the wall corners; ends [seen aerial Sep 2026]
STEPS = [[(-99, 0.36), (13.4, 0.18), (17.6, 0.0)], [(-99, 0.0)],       # per wing: (metres along the ridge, roof raised from there on)
         [(-99, 0.0), (8.0, 0.18), (18.2, 0.0), (22.2, 0.18), (32.4, 0.0)],     # places [seen aerial Sep 2026], heights [inferred]
         [(-99, 0.0), (14.0, 0.18), (18.4, 0.36)]]
BRICK, STUCCO, ROOF, GLASS, MUL, CONC = ("cf_brick_buff", "cf_stucco", "cf_roof_grey", "cf_glass_dark",
                                         "cf_mullion_bronze", "cf_concrete_grey")
CREAM, WALL, GREY, TAN = (1, 1, 0.96), (0.88, 0.84, 0.75), (0.8, 0.77, 0.71), (0.81, 0.745, 0.62)
MAIN = (-20.6, -7.1)                     # OSM entrance=yes, S face [osm_paths.json position]
SERVICE = (41.2, -7.1)                   # OSM entrance=yes access=private [osm_paths.json position]


def _simplify(ring, tol=0.15):
    """Drop vertices within tol of the line through their neighbours (OSM digitising noise)."""
    pts = list(ring)
    i = 0
    while i < len(pts) and len(pts) > 4:
        a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]
        L = math.dist(a, c)
        d = abs((c[0] - a[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (c[1] - a[1])) / L if L else 0
        fwd = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0
        if d < tol and fwd:
            pts.pop(i)
            i = max(i - 1, 0)
        else:
            i += 1
    return pts


RING = _simplify(mk.ring(O["osm_footprint"]))
W = ak.walls(RING)


def _on(p):
    """(wall, u) nearest to p."""
    best = None
    for w in W:
        a, b = w.p(0, 0, 0), w.p(w.L, 0, 0)
        t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / w.L ** 2
        q = (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))
        d = math.dist(p, q)
        if 0 <= t <= 1 and (best is None or d < best[0]):
            best = (d, w, t * w.L)
    return best[1], best[2]


WM, UM = _on(MAIN)
WS, US = _on(SERVICE)
ENT = {id(WM): (UM - 1.5, UM + 1.5, 2.4), id(WS): (US - 1.0, US + 1.0, 2.4)}   # porch door ~3 m, SE door 2 leaves [seen sv]
CAMERAS = {"ent_s": ((WM.p(UM + 3.0, 10.0, 1.7), WM.p(UM, 0, 1.6), 24.0), (1024, 640)),
           "ent_service": ((WS.p(US + 2.0, 9.0, 1.7), WS.p(US + 2, 0, 1.4), 24.0), (1024, 640))}


# ---------------------------------------------------------------- roof planes
def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1]


def _sides():
    """The 10 roof planes: ridge point P, unit t along the eave, outward normal n, clips = half-planes (P, normal) that
    bound the plane at the hips and valleys, ext = how far the end strips run on (to the valley, or an overhang)."""
    wing = []
    for a, b in zip(RIDGE, RIDGE[1:]):
        L = math.dist(a, b)
        wing.append((a, b, ((b[0] - a[0]) / L, (b[1] - a[1]) / L)))
    out = []
    for i, (a, b, t) in enumerate(wing):
        for n in ((t[1], -t[0]), (-t[1], t[0])):
            clips = [(a, n)]
            for q, near, sgn in ((a, wing[i - 1][2] if i else None, 1), (b, wing[i + 1][2] if i < 3 else None, -1)):
                clips.append((q, (sgn * (t[0] + near[0]), sgn * (t[1] + near[1]))) if near else
                             (q, (n[0] + sgn * t[0], n[1] + sgn * t[1])))
            inner = (i > 0 and _dot(wing[i - 1][2], n) < -0.1, i < 3 and _dot(wing[min(i + 1, 3)][2], n) > 0.1)
            out.append(dict(P=a, t=t, n=n, clips=clips, steps=STEPS[i], ext=[10 if v else 0.55 for v in inner]))
    for (a, b, t), q, sgn in ((wing[0], RIDGE[0], -1), (wing[3], RIDGE[-1], 1)):
        n, s = (sgn * t[0], sgn * t[1]), (-t[1], t[0])
        out.append(dict(P=q, t=s, n=n, clips=[(q, (n[0] - s[0], n[1] - s[1])), (q, (n[0] + s[0], n[1] + s[1]))],
                        steps=[(-99, 0.36)], ext=[0.55, 0.55]))
    return out


SIDES = _sides()


def _step(s, u):
    return [h for a, h in s["steps"] if a <= u][-1]


def _in(s, p, tol=0.02):
    return all(_dot((p[0] - q[0], p[1] - q[1]), n) >= -tol for q, n in s["clips"])


def _ud(s, p):
    v = (p[0] - s["P"][0], p[1] - s["P"][1])
    return _dot(v, s["t"]), _dot(v, s["n"])


def _xy(s, u, d):
    return tuple(s["P"][i] + s["t"][i] * u + s["n"][i] * d for i in (0, 1))


def roof_z(p, near=None):
    """Top of the roof over p; near: a second point that settles which step applies on a seam."""
    s = next((s for s in SIDES if _in(s, near or p)), None) or min(SIDES, key=lambda s: math.dist(p, s["P"]))
    d = _ud(s, p)[1]
    return RIDGE_Z - SLOPE * d + _step(s, _ud(s, near or p)[0])


def _clip(poly, q, n):
    out = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        da, db = (_dot((p[0] - q[0], p[1] - q[1]), n) for p in (a, b))
        if da >= 0:
            out.append(a)
        if da * db < 0:
            k = da / (da - db)
            out.append((a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])))
    return out


def roof(K, gaps):
    """One tiled slab per wall segment and roof step: top, dark fascia on the free edges, soffit.
    gaps: id(wall) -> [(u0, u1)] where a bay gablet interrupts the fascia."""
    for s in SIDES:
        own = [w for w in W if _dot(w.n, s["n"]) > 0.96 and _in(s, w.p(w.L / 2, 0, 0))]
        ends = sorted((sorted((_ud(s, w.p(0, 0, 0)), _ud(s, w.p(w.L, 0, 0)))), i) for i, w in enumerate(own))
        for j, ((a, b), i) in enumerate(ends):
            w = own[i]
            u0 = (ends[j - 1][0][1][0] + a[0]) / 2 if j else a[0] - s["ext"][0]
            u1 = (b[0] + ends[j + 1][0][0][0]) / 2 if j + 1 < len(ends) else b[0] + s["ext"][1]
            at = lambda u: a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]) + OVER
            cuts = [u0] + [c for c, _ in s["steps"] if u0 + 0.05 < c < u1 - 0.05] + [u1]
            for c0, c1 in zip(cuts, cuts[1:]):
                h = _step(s, (c0 + c1) / 2)
                poly = [_xy(s, c0, 0), _xy(s, c1, 0), _xy(s, c1, at(c1)), _xy(s, c0, at(c0))]
                for q, n in s["clips"]:
                    poly = _clip(poly, q, n)
                z = lambda p: RIDGE_Z + h - SLOPE * _ud(s, p)[1]
                K.face("lo", ROOF, [(*p, z(p)) for p in poly], (0, 0, 1))
                for p, q in zip(poly, poly[1:] + poly[:1]):
                    (up, dp), (uq, dq) = _ud(s, p), _ud(s, q)
                    if abs(uq - up) < 1e-4:                      # stepped seam or side of a projecting strip
                        sg = 1 if abs(up - c1) < 1e-4 else -1
                        K.face("lo", ROOF, [(*p, z(p)), (*q, z(q)), (*q, z(q) - 0.26), (*p, z(p) - 0.26)],
                               (sg * s["t"][0], sg * s["t"][1], 0))
                    elif min(dp, dq) > 3 and abs(dp - dq) < 0.3 * abs(uq - up):       # eave
                        org = _ud(s, w.p(0, 0, 0))[0]
                        sg = 1 if _dot(w.t, s["t"]) > 0 else -1
                        lo, hi = sorted(((up - org) * sg, (uq - org) * sg))
                        e = z(p) - 0.24
                        for x0, x1 in _less(lo, hi, gaps.get(id(w), [])):
                            w.quad(K, "lo", MUL, x0, x1, e, (z(p) + z(q)) / 2, OVER)
                        K.face("md", MUL, [w.p(lo, 0, e), w.p(hi, 0, e), w.p(hi, OVER, e), w.p(lo, OVER, e)], (0, 0, -1))
    s, w = SIDES[5], W[50]                               # corner of the diagonal wing that lies beyond the valley line
    pts = [_xy(s, _ud(s, w.p(0, 0.05, 0))[0], _ud(s, w.p(0, 0, 0))[1] + OVER), w.p(w.L, 0.05, 0)[:2], (-0.125, 9.2), (-0.985, 12.5)]
    K.face("lo", ROOF, [(*p, RIDGE_Z - SLOPE * _ud(s, p)[1]) for p in pts], (0, 0, 1))


def _less(a, b, holes):
    """[a, b] without the holes."""
    out = []
    for h0, h1 in sorted(holes):
        if h1 <= a or h0 >= b:
            continue
        if h0 > a:
            out.append((a, h0))
        a = h1
    return out + ([(a, b)] if b > a else [])


def dormer(K, p, back):
    """Wide low dormer with a dark front, cut into the slope from front centre p back to near the ridge
    [seen aerial Sep 2026; the S one sv_entMain_zoom, Aug 2026]."""
    s = next(s for s in SIDES if _in(s, p))
    u, d = _ud(s, p)
    h = _step(s, u)
    z = RIDGE_Z + h - SLOPE * d
    rise = SLOPE * (d - back)
    A, B, T, E = (*_xy(s, u - 1.8, d), z), (*_xy(s, u + 1.8, d), z), (*_xy(s, u, d), z + rise), (*_xy(s, u, back), z + rise)
    K.face("lo", ROOF, [A, T, E], (0, 0, 1))
    K.face("lo", ROOF, [T, B, E], (0, 0, 1))
    K.face("lo", MUL, [A, B, T], (*s["n"], 0))
    for q in (A, B):
        ak.rod(K, "hi", MUL, q, T, 0.08)


# ---------------------------------------------------------------- wall parts
def frame(K, tag, mat, w, u0, u1, z0, z1, t, o, posts=()):
    """Flat ring of width t inside u0..u1 x z0..z1, plus posts [u]."""
    for a, b, c, d in ((u0, u1, z0, z0 + t), (u0, u1, z1 - t, z1), (u0, u0 + t, z0 + t, z1 - t), (u1 - t, u1, z0 + t, z1 - t)):
        w.quad(K, tag, mat, a, b, c, d, o)
    for p in posts:
        w.quad(K, tag, mat, p - t / 2, p + t / 2, z0 + t, z1 - t, o)


def window(K, w, u, z0, wid=1.3, h=1.2, posts=None, surround=True):
    """Brown slider; on stucco inside a flat cream surround of 0.25 m that stands 6 cm proud [seen sv]."""
    a, b, z1 = u - wid / 2, u + wid / 2, z0 + h
    w.quad(K, "lo_only", GLASS, a, b, z0, z1, 0.1)
    w.quad(K, "md", GLASS, a, b, z0, z1, 0.03)
    frame(K, "md", MUL, w, a, b, z0, z1, 0.07, 0.05, [u] if posts is None else posts)
    if surround:
        with K.tinted(CREAM):
            w.quad(K, "lo_only", STUCCO, a - 0.25, b + 0.25, z0 - 0.25, z1 + 0.25, 0.05)
            frame(K, "md", STUCCO, w, a - 0.25, b + 0.25, z0 - 0.25, z1 + 0.25, 0.25, 0.09)
            P = w.p
            for c, d, o0, sg in ((a, b, 0.03, 1), (a - 0.25, b + 0.25, 0.0, -1)):     # reveals, outer edges
                e, f = z0 - (0.25 if sg < 0 else 0), z1 + (0.25 if sg < 0 else 0)
                for x, k in ((c, sg), (d, -sg)):
                    K.face("hi", STUCCO, [P(x, o0, e), P(x, 0.09, e), P(x, 0.09, f), P(x, o0, f)], (w.t[0] * k, w.t[1] * k, 0))
                for y, k in ((e, sg), (f, -sg)):
                    K.face("hi", STUCCO, [P(c, o0, y), P(d, o0, y), P(d, 0.09, y), P(c, 0.09, y)], (0, 0, k))
    else:
        w.box(K, "hi", MUL, a - 0.05, b + 0.05, z0 - 0.06, z0, 0, 0.09)


def bay(K, w, u, first=1, half=1.3, front=0.85, out=0.55, gable=True, posts=(), low=True):
    """Three-sided cream bay: window band and plain spandrel per storey, flat wide window under it, low gablet with an
    arch panel on top [seen sv_entMain_zoom, sv_faceS_E, sv_faceW, Aug 2026]. first=0: the bay starts at the
    ground; low=False: no window under it."""
    pts = [w.p(u + a, o, 0)[:2] for a, o in ((-half, 0), (-front, out), (front, out), (half, 0))]
    faces = [ak.Wall(a, b) for a, b in zip(pts, pts[1:])]
    eave = roof_z(w.p(u, OVER, 0), w.p(u, -1, 0))
    z = 2.45 if first else 0.0
    for i in range(first, 3):
        s0, s1 = i * F + 0.82, i * F + 2.2
        for k, f in enumerate(faces):
            with K.tinted(TAN if s0 < F else CREAM):
                f.quad(K, "lo", STUCCO, 0, f.L, z, s0)
            f.quad(K, "lo", GLASS, 0, f.L, s0, s1)
            frame(K, "md", MUL, f, 0, f.L, s0, s1, 0.08, 0.03, [f.L / 2 + p for p in posts] if k == 1 else ())
            f.box(K, "hi", MUL, 0, f.L, s0 - 0.05, s0 + 0.02, 0, 0.08)
        z = s1
    with K.tinted(CREAM):
        for f in faces:
            f.quad(K, "lo", STUCCO, 0, f.L, z, eave if gable else eave - 0.1)
    if first:
        with K.tinted((0.6, 0.57, 0.5)):
            K.poly("md", STUCCO, pts, 2.45, up=False)
        if low:
            window(K, w, u, 0.78, 2.3, 1.4, [u - 0.65, u + 0.65], surround=False)
    if not gable:
        return
    P, g, o1, rise = w.p, 1.35, 0.82, 0.74
    back = OVER - rise / SLOPE
    for sg in (-1, 1):
        K.face("lo", ROOF, [P(u + sg * g, o1, eave), P(u, o1, eave + rise), P(u, back, eave + rise)], (0, 0, 1))
        K.face("md", MUL, [P(u + sg * g, o1, eave), P(u, o1, eave + rise), P(u, o1, eave + rise - 0.17), P(u + sg * (g - 0.05), o1, eave - 0.17)],
               (*w.n, 0))
        K.face("md", MUL, [P(u + sg * g, o1, eave - 0.03), P(u, o1, eave + rise - 0.03), P(u, out, eave + rise - 0.03), P(u + sg * g, out, eave - 0.03)],
               (0, 0, -1))
        with K.tinted((0.8, 0.78, 0.7)):                 # underside of the eave beside the bay
            K.face("md", STUCCO, [P(u + sg * g, 0, eave - 0.02), P(u + sg * g, o1 - 0.26, eave - 0.02), P(u, o1 - 0.26, eave - 0.02), P(u, 0, eave - 0.02)], (0, 0, -1))
    with K.tinted(CREAM):
        K.face("lo", STUCCO, [P(u - g + 0.05, out + 0.01, eave - 0.02), P(u + g - 0.05, out + 0.01, eave - 0.02), P(u, out + 0.01, eave + rise - 0.03)], (*w.n, 0))
    with K.tinted((0.86, 0.83, 0.72)):
        K.face("hi", STUCCO, [P(u + 0.5 * math.cos(a), out + 0.03, eave - 0.1 + 0.5 * math.sin(a)) for a in [math.pi * i / 8 for i in range(9)]],
               (*w.n, 0))


# Facade of each wall, by index in W: spans (length or None = rest, style, bays [u], windows [u] or [(u, width)]).
# "b" = tan brick over all storeys, "s" = stucco over a brick ground floor, "g" = grey-tan stucco to the ground.
# [seen sv] W 65 (S half), 67; E 7, 10; S 12 (W half), 15, 17, 19, 21, 26, 28, 30, 31. Bays elsewhere: gablets on the
# aerial of Sep 2026. Windows elsewhere: [inferred], same rhythm.
FACE = {
    2: [(None, "b", [2.25], [])], 4: [(None, "s", [], [2.0, 6.4])], 5: [(None, "s", [], [1.8, 5.0, 8.2])],
    7: [(None, "b", [3.2, 7.7, 11.2], [])], 10: [(None, "s", [], [1.35, 3.75])],
    12: [(13.1, "b", [UM, UM + 3.45, 10.4], []), (None, "s", [], [14.9, 18.2, 21.5])],
    15: [(None, "b", [], [])], 17: [(None, "b", [2.4], [])], 19: [(None, "s", [], [1.4, 4.0, (5.6, 0.65)])],
    21: [(None, "b", [2.2, 5.7], [])], 23: [(None, "s", [], [1.4, 3.6])], 24: [(None, "s", [], [1.6, 4.0, (6.3, 0.65)])],
    26: [(None, "b", [2.2, 5.7], [])], 28: [(None, "s", [], [(1.5, 0.65)])], 29: [(None, "g", [], [])],
    30: [(None, "g", [], [])], 31: [(None, "g", [], [])], 32: [(None, "s", [], [1.8, 5.2, 9.0])],
    34: [(None, "b", [4.2, 7.7, 16.4], [10.8, 13.4])], 36: [(None, "s", [], [1.5])], 38: [(None, "s", [], [1.35])],
    40: [(None, "s", [], [1.8, 5.0])], 41: [(None, "s", [], [1.8])], 43: [(None, "s", [], [1.6, 4.5])],
    45: [(None, "b", [2.4, 12.6, 16.2], [6.0, 9.2])], 47: [(None, "s", [], [1.6, 4.6])], 49: [(None, "b", [2.4], [])],
    52: [(None, "s", [], [(1.2, 0.65)])], 54: [(None, "s", [], [1.6, 4.5])], 56: [(None, "b", [2.8, 7.7, 11.2], [])],
    58: [(None, "s", [], [1.7, 4.9, 8.1])], 59: [(None, "s", [], [1.9])], 60: [(None, "s", [], [1.6])],
    62: [(None, "s", [], [2.0, 5.8])], 63: [(None, "s", [], [1.7, 4.7])],
    65: [(9.2, "s", [], [1.7, 4.7, 7.6]), (None, "b", [12.3, 15.8, 20.3], [])], 67: [(None, "b", [1.6], [])],
    69: [(None, "s", [], [1.7, 4.9])]}


def cuts_of(w):
    """Wall ends plus where a roof step, hip or valley crosses the wall."""
    us = [0.0, w.L]
    side = lambda u: next((i for i, s in enumerate(SIDES) if _in(s, w.p(u, -0.05, 0), 0)), None)
    for q, n in {c for s in SIDES for c in s["clips"]}:
        a, b = (_dot((x - q[0], y - q[1]), n) for x, y, _ in (w.p(0, 0, 0), w.p(w.L, 0, 0)))
        u = a / (a - b) * w.L if a * b < 0 else -1
        if 0.15 < u < w.L - 0.15 and side(u - 0.15) != side(u + 0.15):
            us.append(u)
    for s in SIDES:
        if _dot(w.n, s["n"]) > 0.96 and _in(s, w.p(w.L / 2, 0, 0)):
            u0, u1 = _ud(s, w.p(0, 0, 0))[0], _ud(s, w.p(w.L, 0, 0))[0]
            us += [(c - u0) / (u1 - u0) * w.L for c, _ in s["steps"] if min(u0, u1) + 0.05 < c < max(u0, u1) - 0.05]
    return us


def flat(K, w, a, b, style, hole=None):
    """Plain wall a..b up to the roof, with an entrance hole (u0, u1, top)."""
    cuts = sorted({a, b, *(c for c in cuts_of(w) + list((hole or ())[:2]) if a < c < b)})
    for c0, c1 in zip(cuts, cuts[1:]):
        near = w.p((c0 + c1) / 2, -0.05, 0)
        za, zb = (roof_z(w.p(c, 0, 0), near) - 0.02 for c in (c0, c1))
        z0 = hole[2] if hole and hole[0] - 0.01 < (c0 + c1) / 2 < hole[1] + 0.01 else 0.0
        base = 0.0 if style == "g" else 2.72
        top = lambda tag, mat, zz: K.face(tag, mat, [w.p(c0, 0, zz), w.p(c1, 0, zz), w.p(c1, 0, zb), w.p(c0, 0, za)], (*w.n, 0))
        if style != "b":
            with K.tinted(GREY if style == "g" else WALL):
                top("lo", STUCCO, max(z0, base))
        if style != "g":
            with K.tinted(TAN):
                top("lo_only", STUCCO, z0) if style == "b" else w.quad(K, "lo_only", STUCCO, c0, c1, z0, base)
            top("md", BRICK, z0) if style == "b" else w.quad(K, "md", BRICK, c0, c1, z0, base)
        if z0 == 0:
            w.box(K, "md", CONC, c0, c1, -0.45, 0.16, 0, 0.03)      # pale plinth [seen sv_faceW], down to the lowest ground


def facade(K, i, w, gaps):
    hole = ENT.get(id(w))
    a = 0.0
    for size, style, bays, wins in FACE.get(i, [(None, None, [], [])]):
        b = a + size if size else w.L
        if style is None:                                 # short return: brick beside a bay wall, else stucco
            near = [FACE.get((i + k) % len(W), [(0, "s")])[0][1] for k in (-1, 1)]
            style = "b" if "b" in near else near[0]
        flat(K, w, a, b, style, hole)
        for u in bays:
            bay(K, w, u, low=not (hole and hole[0] < u < hole[1]))
            gaps.setdefault(id(w), []).append((u - 1.3, u + 1.3))
        for u0, u1 in zip(bays, bays[1:]):                # downpipe between bays [seen sv_faceW, sv_entMain_zoom]
            if u1 - u0 < 4:
                w.box(K, "hi", MUL, (u0 + u1) / 2 - 0.05, (u0 + u1) / 2 + 0.05, 0.1, 8.3, 0, 0.09)
        for u in wins:
            u, wid = u if isinstance(u, tuple) else (u, 1.3)
            for f in range(3):
                if not (i == 10 and f == 0):
                    window(K, w, u, f * F + 0.92, wid, posts=[] if wid < 1 else None, surround=style != "b" and (f > 0 or style == "g"))
        a = b


def build():
    K = ak.Kit()
    K.tint[ROOF] = (0.84, 0.8, 0.74)                    # grey-brown tiles (119, 114, 106) [seen aerial Sep 2026]
    K.tint[BRICK] = (0.96, 1.0, 1.0)                    # light tan brick, less orange [seen sv Aug 2026]
    gaps = {}
    for i, w in enumerate(W):
        facade(K, i, w, gaps)
    roof(K, gaps)
    lounge(K, W[15])
    glazed_strip(K, W[10])
    main_entrance(K, WM, ENT[id(WM)])
    service_door(K, WS, ENT[id(WS)])
    for p, back in (((-24.9, -1.9), 0.3), ((-39.9, -4.0), 0.3), ((28.4, 26.3), 2.4), ((33.6, 7.7), 0.3)):
        dormer(K, p, back)
    skylights(K)
    return K


def lounge(K, w):
    """Wide 5-light bay over all 3 storeys in the corner of the diagonal wing [seen sv_faceS_E, Aug 2026]."""
    bay(K, w, w.L / 2, first=0, half=1.75, front=1.25, out=0.4, gable=False, posts=(-0.42, 0.42))


def glazed_strip(K, w):
    """Low glazed strip of small panes under a tiled skirt roof, left of the porch [seen sv_entMain_door, Jun 2026]."""
    a, b = 0.15, w.L - 0.1
    w.quad(K, "lo", GLASS, a, b, 0.6, 2.35, 0.03)
    n = 8
    frame(K, "md", MUL, w, a, b, 0.6, 2.35, 0.09, 0.06, [a + (b - a) * i / n for i in range(1, n)])
    w.quad(K, "md", MUL, a, b, 1.1, 1.17, 0.07)
    P = w.p
    K.face("lo", ROOF, [P(0, 0.75, 2.55), P(w.L, 0.75, 2.55), P(w.L, 0, 3.05), P(0, 0, 3.05)], (0, 0, 1))
    w.quad(K, "lo", MUL, 0, w.L, 2.35, 2.55, 0.75)
    K.face("md", MUL, [P(0, 0, 2.35), P(w.L, 0, 2.35), P(w.L, 0.75, 2.35), P(0, 0.75, 2.35)], (0, 0, -1))


def main_entrance(K, w, hole):
    """Main entrance, OSM entrance=yes at (-20.6, -7.1) [osm]: dark glazed double door under a porch 4 m wide on two slim
    brown posts, cream gable with an arch panel in front of a tiled lean-to roof that runs up under the bay, level walk,
    no steps [seen sv_entMain_door, Jun 2026]. Hardware and transom [inferred]."""
    e0, e1, top = hole
    uc, half, out = (e0 + e1) / 2, 2.0, 2.8
    ak.entrance(K, w, e0, e1, z=0.0, doors=2, leaf=0.95, head=2.15, top=top, recess=0.5, glass=GLASS,
                frame=MUL, wall=STUCCO, stone=CONC,
                canopy=dict(out=out - 0.25, z=2.5, thick=0.1, fascia=0.14, u=(uc - half, uc + half), cols=[uc - 1.6, uc + 1.6], mat=MUL))
    P, z, rise = w.p, 2.5, 1.15
    K.face("lo", ROOF, [P(uc - half, out - 0.2, z), P(uc + half, out - 0.2, z), P(uc + half, 0, z + rise), P(uc - half, 0, z + rise)], (0, 0, 1))
    for sg in (-1, 1):
        K.face("lo", MUL, [P(uc + sg * half, out - 0.2, z), P(uc + sg * half, 0, z), P(uc + sg * half, 0, z + rise)], (sg * w.t[0], sg * w.t[1], 0))
        K.face("lo", ROOF, [P(uc + sg * (half + 0.1), out + 0.15, z - 0.02), P(uc, out + 0.15, z + rise + 0.03), P(uc, 0, z + rise + 0.03),
                            P(uc + sg * (half + 0.1), 0, z - 0.02)], (0, 0, 1))
        K.face("md", MUL, [P(uc + sg * (half + 0.1), out + 0.15, z - 0.02), P(uc, out + 0.15, z + rise + 0.03), P(uc, out + 0.15, z + rise - 0.17),
                           P(uc + sg * (half + 0.1), out + 0.15, z - 0.2)], (*w.n, 0))
    with K.tinted((1, 0.97, 0.8)):
        K.face("lo", STUCCO, [P(uc - half, out, z - 0.12), P(uc + half, out, z - 0.12), P(uc + half, out, z + 0.03), P(uc, out, z + rise), P(uc - half, out, z + 0.03)], (*w.n, 0))
    with K.tinted((0.84, 0.8, 0.62)):
        K.face("md", STUCCO, [P(uc + 0.55 * math.cos(a), out + 0.03, z + 0.05 + 0.55 * math.sin(a)) for a in [math.pi * i / 10 for i in range(11)]], (*w.n, 0))


def service_door(K, w, hole):
    """SE door, OSM entrance=yes access=private at (41.2, -7.1) [osm]: hipped tiled canopy 10 m long and 4.4 m deep over an
    open recess, one square concrete post at the open corner, 2 dark glazed leaves and a glazed panel beside them, level
    floor, no steps; above it one 3-light window at the top storey; narrow door in the end wall [seen sv_entSvc_zoom,
    Aug 2026]. Hardware [inferred]."""
    e0, e1, top = hole
    with K.tinted((0.86, 0.8, 0.74)):                    # brown ground floor under the canopy
        for a, b in ((0, e0), (e1, w.L)):
            w.quad(K, "lo", STUCCO, a, b, 0, 2.6, 0.02)
        w.quad(K, "lo", STUCCO, e0, e1, top, 2.6, 0.02)
    ak.entrance(K, w, e0, e1, z=0.0, doors=2, leaf=0.9, head=2.15, top=top, recess=0.6, glass=GLASS,
                frame=MUL, wall=MUL, stone=CONC)
    w.quad(K, "lo", GLASS, e1 + 0.6, e1 + 2.6, 0.3, 2.35, 0.05)
    frame(K, "md", MUL, w, e1 + 0.6, e1 + 2.6, 0.3, 2.35, 0.08, 0.07, [e1 + 1.6])
    window(K, w, 3.2, 2 * F + 0.55, 3.0, 1.75, [2.2, 4.2])
    w.quad(K, "md", MUL, 1.7, 4.7, 2 * F + 1.05, 2 * F + 1.12, 0.055)
    P, L, out, z, rise = w.p, w.L, 4.4, 2.65, 1.45
    u0, pk = -1.7, L - 4.4
    K.face("lo", ROOF, [P(u0, out, z), P(L, out, z), P(pk, 0, z + rise), P(u0, 0, z + rise)], (0, 0, 1))
    K.face("lo", ROOF, [P(L, out, z), P(L, 0, z), P(pk, 0, z + rise)], (*w.t, 0.5))
    K.face("lo", MUL, [P(u0, out, z), P(u0, 0, z), P(u0, 0, z + rise)], (-w.t[0], -w.t[1], 0))
    w.quad(K, "lo", MUL, u0, L, z - 0.25, z, out)
    K.face("lo", MUL, [P(L, 0, z - 0.25), P(L, out, z - 0.25), P(L, out, z), P(L, 0, z)], (*w.t, 0))
    K.face("lo", MUL, [P(u0, 0, z - 0.25), P(L, 0, z - 0.25), P(L, out, z - 0.25), P(u0, out, z - 0.25)], (0, 0, -1))
    with K.tinted((1, 0.98, 0.93)):
        w.box(K, "lo", CONC, L - 0.75, L - 0.4, -0.05, z - 0.24, out - 0.55, out - 0.2, back=True)
    e = W[31]
    for f in range(3):                                   # one wide slider per storey, no surround
        window(K, e, 4.7, f * F + 0.55, 2.3, 1.8, surround=False)
        e.quad(K, "md", MUL, 3.55, 5.85, f * F + 0.95, f * F + 1.02, 0.055)
    e.quad(K, "lo", MUL, 8.35, 9.25, 0.0, 2.15, 0.03)
    frame(K, "hi", STUCCO, e, 8.25, 9.35, 0.0, 2.25, 0.1, 0.05)


# Small roof windows, model frame [seen aerial Sep 2026, moved 2 m W for the lean of the picture].
LIGHTS = [(-42.5, 6.0), (-38.2, 8.7), (-30.7, 10.6), (-25.1, 9.9), (-30.3, 4.2), (-24.9, 4.2), (-30.2, 1.4), (-23.7, 2.4), (-36.3, -13.0),
          (-34.3, -13.0), (-42.9, -15.2), (-28.5, -15.2), (-36.3, -17.1), (-34.3, -17.1), (-36.6, -21.3), (-34.5, -21.3), (-35.5, -24.7),
          (-35.4, -29.1), (-28.9, -23.0), (-16.4, 4.2), (-11.7, 4.2), (-14.4, 10.2), (-6.5, 9.8), (-6.1, 4.0), (-16.2, 1.6), (-11.9, 1.6),
          (-6.0, 1.6), (6.5, 14.1), (9.7, 9.3), (4.9, 6.2), (6.2, 4.8), (14.3, 11.5), (17.7, 13.4), (21.8, 16.2), (10.7, 7.1), (15.5, 9.9),
          (18.6, 11.5), (22.8, 14.3), (31.3, 27.3), (33.8, 18.1), (31.8, 16.6), (29.6, 8.6), (38.3, 9.4), (41.0, 4.9), (39.7, 5.5),
          (42.9, 1.8), (41.0, 0.8), (43.3, -3.4), (45.4, -2.4), (37.2, -5.0), (42.7, -8.4), (50.1, 0.5), (46.8, -7.4), (39.2, 20.0)]


def skylights(K):
    for p in LIGHTS:
        s = next((s for s in SIDES if _in(s, p, 0)), None)
        if not s:
            continue
        u, d = _ud(s, p)
        h = RIDGE_Z + _step(s, u) + 0.12
        q = [(u - 0.5, d - 0.2), (u + 0.5, d - 0.2), (u + 0.5, d + 0.2), (u - 0.5, d + 0.2)]
        z = lambda c: h - SLOPE * c[1]
        with K.tinted((0.95, 0.93, 0.86)):
            K.face("hi", CONC, [(*_xy(s, *c), z(c)) for c in q], (0, 0, 1))
            for a, b in zip(q, q[1:] + q[:1]):
                m = _xy(s, (a[0] + b[0]) / 2 - u, (a[1] + b[1]) / 2 - d)
                K.face("hi", CONC, [(*_xy(s, *a), z(a)), (*_xy(s, *b), z(b)), (*_xy(s, *b), z(b) - 0.2), (*_xy(s, *a), z(a) - 0.2)],
                       (m[0] - s["P"][0], m[1] - s["P"][1], 0))


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Glacier Hall", storeys=3,
                  notes="OSM: 3 levels, 11.5 m; LiDAR ridge 11.3 m above ground. z=0 = ground floor / main "
                        "entrance, ground +0.3 m over the LiDAR datum. See refpack/REFS.md.")


if __name__ == "__main__":
    main()
