"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# Guessed (not fitted) cameras for view-only photos; renders go to renders/view_only/.
# Least-squares fits (scipy, camera height held) on view-only photos; pixel picks at full size.
# 037 (ENE end, 1500 x 600): N corner ground/clerestory/top, E corner top/apex, A-frame leg foot; camera
# 4 m up and kept off the NW face plane (not visible in the photo). rms 10.6 px; wall top 20.5-21.5 fits best.
# vstrat (SE face, 1140 x 760): E corner top/apex, leg foot, plus wall-top, base and clerestory points
# sliding along the SE face; camera 1.7 m up. rms 8.2 px.
VO_CAMERAS = {"vo_037": ({"loc": (78.1, 62.9, 4.0), "euler": (1.7332, 0.0099, -3.7018), "lens": 18.57}, (1500, 600)),
              "vo_vstrat": ({"loc": (80.29, -21.47, 1.7), "euler": (1.7436, -0.0333, 1.0963), "lens": 31.18}, (1140, 760))}


# -------------------------------------------------------------------- BUILD ----
# Hunter Student Commons (DIALOG, 2022): 4-storey glass box on the old MacKimmie Block site.
# Main bar ~84 x 31 m (WSW-ENE) plus a ~22 x 20 m wing running SSE to MacKimmie Tower.
# Footprint = OSM way/990521865 as-is; it matches the lean-corrected Esri roof (refpack/REFS.md).
F1 = 5.6                        # ground storey: 0.29 of the wall height at the N corner (photo 037)
UP = 4.6                        # storeys 2-4
Z_ROOF = F1 + 3 * UP            # 19.4
PARA = 1.1                      # wall top 20.5 m; MT's HNSC_TOP depends on this
Z_TOP = Z_ROOF + PARA

# Bar frame from OSM: u along the bar (ENE), v across it (SSE); extents in metres.
UAX, VAX = (0.867, 0.498), (0.498, -0.867)
BAR_U, BAR_V = (-28.0, 56.4), (-16.0, 14.8)
# Roof trellis: one plane rising toward the ENE end (photos 037, vstrat, KH 142630), top of the edge beam
# 1.2 m over the wall top at the WSW end and 3.0 m at the ENE end; 2.5 m overhang at the ENE end.
TR_U, TR_V = (BAR_U[0] - 1.2, BAR_U[1] + 2.5), (BAR_V[0] - 1.2, BAR_V[1] + 1.2)
TR_Z = (Z_TOP + 1.2, Z_TOP + 3.0)
TR_D = 0.6                      # edge beam depth
HEIGHT = TR_Z[1]

# A-frame entrance: the E corner is cut by a glazed triangle from the ground 6.5 m along each face
# up to an apex on the corner edge at 10 m (photos 043, 037, vstrat).
CORNER, CUT_D, CUT_H = (56.27, 15.43), 6.5, 10.0
# The cut is an open covered porch (OSM way/1329938940, covered footway from the corner to the doors):
# vestibule doors 6.2 m in from the corner on the bisector (plan 1: door line ~6.0 m in), soffit sloping
# from the apex down to 4 m over the doors.
DOOR_D, DOOR_H = 6.2, 4.0


def bar_pt(u, v):
    return (UAX[0] * u + VAX[0] * v, UAX[1] * u + VAX[1] * v)


def uv_of(x, y):
    return (x * UAX[0] + y * UAX[1], x * VAX[0] + y * VAX[1])


def tr_z(u):
    return TR_Z[0] + (u - TR_U[0]) / (TR_U[1] - TR_U[0]) * (TR_Z[1] - TR_Z[0])


def urect(u0, u1, v0, v1):
    return mk.ring([bar_pt(u0, v0), bar_pt(u1, v0), bar_pt(u1, v1), bar_pt(u0, v1)])


def hbox(B, ring, z0, z1, tile):
    """Closed horizontal beam/post: walls plus top and bottom."""
    mk.prism(B, ring, z0, z1, tile, top=tile)
    B.poly(ring, z0, tile, up=False)


def sbox(B, ring, dz, tile):
    """Closed box whose top follows the trellis slope (z = tr_z(u)) and is dz deep."""
    top = [(*p, tr_z(uv_of(*p)[0])) for p in ring]
    bot = [(x, y, z - dz) for x, y, z in top]
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        q = [bot[i], bot[j], top[j], top[i]]
        B.face(q, B.uv_flat(tile, q))
    B.face(top, B.uv_flat(tile, top), facing=(0, 0, 1))
    B.face(bot, B.uv_flat(tile, bot), facing=(0, 0, -1))


def cut_quad(W, u0, u1, z0, z1, tile, tint):
    """W.quad minus the A-frame corner triangle (z < CUT_H * (1 - |u - uc| / CUT_D))."""
    uc = 0.0 if math.dist(W.a, CORNER) < 0.1 else (W.L if math.dist(W.p(W.L, 0, 0)[:2], CORNER) < 0.1 else None)
    ua = None if uc is None else (CUT_D if uc == 0 else W.L - CUT_D)
    if uc is None or z0 >= CUT_H or (u1 <= ua if uc > ua else u0 >= ua):    # clear of the cut
        return W.quad(u0, u1, z0, z1, tile, tint=tint)
    if u0 < ua < u1:            # split at the foot of the leg, then clip the corner side
        for a, b in ((u0, ua), (ua, u1)):
            cut_quad(W, a, b, z0, z1, tile, tint)
        return
    h = lambda u: CUT_H * (1 - abs(u - uc) / CUT_D)
    poly, pts = [(u0, z0), (u1, z0), (u1, z1), (u0, z1)], []
    for k in range(4):          # Sutherland-Hodgman against z >= h(u)
        (ua_, za), (ub, zb) = poly[k], poly[(k + 1) % 4]
        da, db = za - h(ua_), zb - h(ub)
        if da >= 0:
            pts.append((ua_, za))
        if da * db < 0:
            t = da / (da - db)
            pts.append((ua_ + t * (ub - ua_), za + t * (zb - za)))
    if len(pts) < 3:
        return
    T = mk.TRIM["tiles"][tile]
    b, t = W.B.strip(tile)
    k = math.floor(u0 / T["width_m"])
    W.B.face([W.p(u, 0, z) for u, z in pts],
             [(u / T["width_m"] - k, b + (z - z0) / (z1 - z0) * (t - b)) for u, z in pts], tint)


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    beige = (0.80, 0.78, 0.74)
    for W in mk.walls(B, fp):
        v_mid = uv_of(*W.p(W.L / 2, 0, 0)[:2])[1]
        wing = v_mid > BAR_V[1] + 0.5
        # Fritted PV panels: dense on the SE face, sparse on the ENE end, none on the glazed wing.
        pv = 0.0 if wing else 0.45 if W.n[1] < -0.8 else 0.12 if W.n[0] > 0.8 else 0.25
        if wing:
            cut_quad(W, 0, W.L, 0, F1, "storefront", (1, 1, 1))
        else:
            # Opaque panels with a dark glazed clerestory in the top 2 m (photos 037, vstrat).
            cut_quad(W, 0, W.L, 0, F1 - 2.0, "panel_white", tuple(c * rng.uniform(0.95, 1.0) for c in beige))
            cut_quad(W, 0, W.L, F1 - 2.0, F1, "curtain_grey", (0.8, 0.8, 0.8))
        n = max(1, round(W.L / 3.5))
        for i in range(n):
            u0, u1 = W.L * i / n, W.L * (i + 1) / n
            for k in range(3):
                z0 = F1 + k * UP
                tile = "curtain_grey" if rng.random() < pv else "glass_pale"
                cut_quad(W, u0, u1, z0, z0 + UP, tile, mk.jitter(rng, 0.9, 1.0))
        if wing and W.n[0] > 0.8 and W.L > 12:     # cantilevered glass box over the plaza entrance (photo 010)
            W.box(W.L / 2 - 3.0, W.L / 2 + 3.0, F1, F1 + 1.6 * UP, 0.05, 2.5, "metal_light")
    mk.parapet(B, fp, Z_ROOF, h=PARA, t=0.3, outer="metal_light", inner="grey_mid",
               cap="metal_light", roof="roof_membrane")

    # A-frame: open porch under the cut corner (soffit + glazed door wall) plus two white legs.
    Ws = [W for W in mk.walls(B, fp) if math.dist(W.a, CORNER) < 0.1 or math.dist(W.p(W.L, 0, 0)[:2], CORNER) < 0.1]
    A, Bp = [(W.p(CUT_D, 0, 0) if math.dist(W.a, CORNER) < 0.1 else W.p(W.L - CUT_D, 0, 0)) for W in Ws]
    P = (*CORNER, CUT_H)
    out = (CORNER[0] - (A[0] + Bp[0]) / 2, CORNER[1] - (A[1] + Bp[1]) / 2, 0.0)
    nrm = math.hypot(out[0], out[1])
    D0 = (CORNER[0] - out[0] / nrm * DOOR_D, CORNER[1] - out[1] / nrm * DOOR_D, 0.0)
    Dt = (D0[0], D0[1], DOOR_H)
    inside = (CORNER[0] - out[0] / nrm * 3.0, CORNER[1] - out[1] / nrm * 3.0, 1.0)   # a point in the porch
    T = mk.TRIM["tiles"]["storefront"]
    bs, bt = B.strip("storefront")
    for f in (A, Bp):
        sof = [f, P, Dt]
        c = [sum(p[i] for p in sof) / 3 for i in range(3)]
        B.face(sof, B.uv_flat("metal_light", sof), facing=tuple(inside[i] - c[i] for i in range(3)))
        s = math.dist(f[:2], D0[:2])     # door wall: storefront with its double door centred on D0
        uvs = [((3.9 + s) / T["width_m"], bs), (3.9 / T["width_m"], bs),
               (3.9 / T["width_m"], bs + DOOR_H / T["height_m"] * (bt - bs))]
        B.face([f, D0, Dt], uvs, facing=(*out[:2], 0.0))
    for W, f in zip(Ws, (A, Bp)):   # legs: 0.5 m white strips over the cut edge, 0.15 m proud, returned into the opening
        o = (W.n[0] * 0.15, W.n[1] * 0.15, 0.0)
        e = [P[i] - f[i] for i in range(3)]
        k = e[2] / sum(c * c for c in e)
        up = [-k * e[0], -k * e[1], 1 - k * e[2]]       # in the wall plane, square to the edge, away from the opening
        g = 0.5 / math.sqrt(sum(c * c for c in up))
        f2, P2 = [tuple(q[i] + up[i] * g for i in range(3)) for q in (f, P)]
        fo, Po, f2o, P2o = [tuple(q[i] + o[i] for i in range(3)) for q in (f, P, f2, P2)]
        for q, nf in (([fo, Po, P2o, f2o], o), ([f, P, Po, fo], tuple(-c for c in up))):
            B.face(q, B.uv_flat("metal_light", q), facing=nf)

    # Three tilted skylight drums ("vessels"); Esri positions corrected for the image lean.
    B.tag = "md"                # LOD: rooftop lanterns drop out of lo
    for x, y in ((9.9, 0.8), (18.5, 6.0), (29.9, 12.0)):
        oct8 = [(x + 3.0 * math.cos(math.pi * j / 4 + 0.39), y + 3.0 * math.sin(math.pi * j / 4 + 0.39)) for j in range(8)]
        mk.prism(B, oct8, Z_ROOF, Z_ROOF + 2.5, "metal_light", top="glass_black")

    # Open steel roof trellis over the whole bar (not the wing), one sloped plane: edge beams,
    # cross beams every ~8 m, two long purlins, posts down to the parapet at the corners.
    B.tag = "lo"
    (u0, u1), (v0, v1) = TR_U, TR_V
    e = 0.35
    for a, b, c, d in ((u0, u1, v0, v0 + e), (u0, u1, v1 - e, v1), (u0, u0 + e, v0, v1), (u1 - e, u1, v0, v1)):
        sbox(B, urect(a, b, c, d), TR_D, "metal_light")
    nb = 11
    for i in range(1, nb):
        u = u0 + (u1 - u0) * i / nb
        sbox(B, urect(u - 0.15, u + 0.15, v0 + e, v1 - e), TR_D - 0.15, "metal_light")
    for v in (v0 + (v1 - v0) / 3, v0 + 2 * (v1 - v0) / 3):
        sbox(B, urect(u0 + e, u1 - e, v - 0.15, v + 0.15), TR_D - 0.15, "metal_light")
    (a0, a1), (b0, b1) = BAR_U, BAR_V
    for u, v in ((a0, b0), (a1, b0), (a1, b1), (a0, b1)):
        post = urect(u - 0.2, u + 0.2, v - 0.2, v + 0.2)
        mk.prism(B, post, Z_TOP, tr_z(u) - TR_D, "metal_light", top=None)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        mk.render(os.path.join(OUT, "renders", "overview_ne.png"), mk.overview_cam(O, HEIGHT, bearing_deg=40.0))
        for name, (cam, size) in VO_CAMERAS.items():    # view-only photo matches, never committed
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
