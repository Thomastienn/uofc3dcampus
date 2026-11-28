"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 5                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Olympic Oval: stadium-plan speed-skating hall under a shallow faceted precast vault,
# 28 leaning precast buttresses, low office annex on the NE side. See refpack/REFS.md.
import math  # noqa: E402

EAVE = 8.2          # top of the precast fascia [seen ref1/ref2: base 2.8 + glazing 2.8 + fascia 2.6]
RISE = 14.5         # crown above the eave [inferred from ref2 / ref3 perspective, +-3 m]
PROFILE = 0.85      # z = EAVE + RISE * (1 - (r/R)^2)^PROFILE
RING_F = (1.0, 0.93, 0.83, 0.70, 0.54, 0.36, 0.18)   # roof rings as fractions of R
BUTT_OUT = 7.5      # buttress foot distance out from the wall [seen ref1, basemap spikes]
ANNEX_TOP = 8.0     # annex roof [inferred]
HEIGHT = EAVE + RISE
ROOF_TINT = (0.66, 0.67, 0.69)

OVAL_IDX = list(range(0, 9)) + list(range(35, 55))     # OSM ring vertices on the oval
ANNEX_IDX = list(range(8, 36))                          # NE annex (closes along the oval wall)


def stadium_fit(pts):
    """Axis centre C, unit axis d (towards SE), normal n (towards NE), half straight h, radius R."""
    a, b = (-11.02, 37.02), (26.42, -26.27)             # OSM NE straight (vertices 7, 36)
    L = math.dist(a, b)
    d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    n = (-d[1], d[0])
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    us = [(p[0] - cx) * d[0] + (p[1] - cy) * d[1] for p in pts]
    vs = [(p[0] - cx) * n[0] + (p[1] - cy) * n[1] for p in pts]
    R = (max(vs) - min(vs)) / 2
    vm, um = (max(vs) + min(vs)) / 2, (max(us) + min(us)) / 2
    C = (cx + d[0] * um + n[0] * vm, cy + d[1] * um + n[1] * vm)
    return C, d, n, (max(us) - min(us)) / 2 - R, R


def stadium_params(h, n_straight=8, n_arc=18):
    """CCW samples (axis u, angle) shared by every ring, so rings join with quads.
    Runs: SW straight, SE arc, NE straight, NW arc."""
    out = [(-h + 2 * h * i / n_straight, -math.pi / 2) for i in range(n_straight)]
    out += [(h, -math.pi / 2 + math.pi * i / n_arc) for i in range(n_arc)]
    out += [(h - 2 * h * i / n_straight, math.pi / 2) for i in range(n_straight)]
    out += [(-h, math.pi / 2 + math.pi * i / n_arc) for i in range(n_arc)]
    return out


def build():
    osm = O["osm_footprint"]
    C, d, n, h, R = stadium_fit([osm[i] for i in OVAL_IDX])
    par = stadium_params(h)

    def L2W(x, y):
        return (C[0] + d[0] * x + n[0] * y, C[1] + d[1] * x + n[1] * y)

    def P(r, k):
        u, a = par[k]
        return L2W(u + r * math.cos(a), r * math.sin(a))

    def zr(f):
        return EAVE + RISE * (1 - f * f) ** PROFILE

    B = mk.Builder()
    rng = random.Random(1)
    N = len(par)
    ring = [P(R, k) for k in range(N)]

    # walls: precast base, ribbon glazing, precast fascia; blue concourse glazing on the NE straight
    for k, W in enumerate(mk.walls(B, ring)):
        ne = 26 <= k < 34
        t = mk.jitter(rng, 0.93, 1.0)
        W.quad(0, W.L, 0.0, 2.8, "cream_precast", tint=tuple(c * 0.82 for c in t))
        W.quad(0, W.L, 2.8, 5.6, "glass_blue" if ne else "glass_pale")
        W.quad(0, W.L, 5.6, EAVE, "cream_precast", tint=tuple(c * 0.78 for c in t))

    # vault: concentric stadium rings, membrane strip with seams running down the slope
    T = mk.TRIM["tiles"]["roof_membrane"]
    vb, vt = B.strip("roof_membrane")
    s = [0.0]
    for k in range(N):
        s.append(s[-1] + math.dist(ring[k], ring[(k + 1) % N]))
    nr = len(RING_F) - 1
    for i in range(nr):
        f0, f1 = RING_F[i], RING_F[i + 1]
        z0, z1 = zr(f0), zr(f1)
        V0, V1 = vb + (vt - vb) * i / nr, vb + (vt - vb) * (i + 1) / nr
        for k in range(N):
            j = (k + 1) % N
            U0, U1 = s[k] / T["width_m"] * 0.25, s[k + 1] / T["width_m"] * 0.25
            kk = math.floor(U0)
            a0, a1 = P(R * f0, k), P(R * f0, j)
            b0, b1 = P(R * f1, k), P(R * f1, j)
            B.face([(*a0, z0), (*a1, z0), (*b1, z1), (*b0, z1)],
                   [(U0 - kk, V0), (U1 - kk, V0), (U1 - kk, V1), (U0 - kk, V1)],
                   tint=ROOF_TINT, facing=(0, 0, 1))
    B.poly([P(R * RING_F[-1], k) for k in range(N)], zr(RING_F[-1]), "roof_membrane", tint=ROOF_TINT)

    # 28 leaning precast buttresses (one per perimeter beam): 9 per end arc every 20 deg
    # [plan: basemap spikes], 5 per straight every 22 m [seen ref2 on SW; NE ones fall in the annex]
    feet = [(cu, a0 + math.radians(10 + 20 * i)) for cu, a0 in ((h, -math.pi / 2), (-h, math.pi / 2)) for i in range(9)]
    feet += [(-44.0 + 22.0 * i, sg * math.pi / 2) for i in range(5) for sg in (-1, 1)]
    annex = mk.ring([osm[i] for i in ANNEX_IDX])
    for cu, a in feet:
        o, t = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))

        def q(w, r, z):
            return (*L2W(cu + o[0] * (R + r) + t[0] * w, o[1] * (R + r) + t[1] * w), z)
        if inside(q(0, BUTT_OUT, 0)[:2], annex):
            continue
        top = [q(-0.6, 0, EAVE), q(0.6, 0, EAVE), q(0.6, BUTT_OUT, 0), q(-0.6, BUTT_OUT, 0)]
        bot = [q(-0.6, 0, EAVE - 1.8), q(0.6, 0, EAVE - 1.8), q(0.6, BUTT_OUT - 1.6, 0), q(-0.6, BUTT_OUT - 1.6, 0)]
        ow = (d[0] * o[0] + n[0] * o[1], d[1] * o[0] + n[1] * o[1])
        tw = (d[0] * t[0] + n[0] * t[1], d[1] * t[0] + n[1] * t[1])
        sw = B.uv_flat("concrete", top)
        B.face(top, sw, tint=(0.95, 0.95, 0.95), facing=(ow[0], ow[1], 1))
        B.face(bot, sw, tint=(0.8, 0.8, 0.8), facing=(-ow[0], -ow[1], -1))
        for j, k, sg in ((0, 3, -1), (1, 2, 1)):
            B.face([top[j], top[k], bot[k], bot[j]], sw, tint=(0.88, 0.88, 0.88), facing=(tw[0] * sg, tw[1] * sg, 0))

    # NE annex: two storeys of light precast, gravel roof; its wall along the oval is skipped
    aw = mk.walls(B, annex)
    for W in aw:
        if W.L < 0.05 or on_oval(W, C, d, n, h, R):
            continue
        W.quad(0, W.L, 0.0, 4.0, "precast_punched_40", tint=(0.95, 0.94, 0.9))
        W.quad(0, W.L, 4.0, ANNEX_TOP - 0.6, "precast_punched_40", tint=(0.95, 0.94, 0.9))
        W.quad(0, W.L, ANNEX_TOP - 0.6, ANNEX_TOP, "white")
    B.poly(annex, ANNEX_TOP, "roof_gravel")
    return mk.finish(B, CODE)


def _cams():
    """Guess cameras (no fit: the hall has no sharp corners to pick); stadium frame."""
    C, d, n, h, R = stadium_fit([O["osm_footprint"][i] for i in OVAL_IDX])
    sw = (C[0] - n[0] * R, C[1] - n[1] * R)                 # SW straight, middle
    CAMERAS["ref2_thivierr"] = (((sw[0] - n[0] * 130, sw[1] - n[1] * 130, 3.0), (sw[0], sw[1], 9.0), 26.0), (768, 573))
    # view-only aerial (refs/view_only/vo_gec_aerial.jpg): from the NE, high
    CAMERAS["vo_gec_aerial"] = (mk.overview_cam(O, HEIGHT, bearing_deg=95.0, elev_deg=40.0)[:2] + (50.0,), (768, 512))


_cams()


def inside(pt, poly):
    x, y = pt
    c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i - 1]
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            c = not c
    return c


def on_oval(W, C, d, n, h, R):
    """Wall whose midpoint sits on or inside the oval outline (hidden by the hall)."""
    m = W.p(W.L / 2, 0, 0)
    x = (m[0] - C[0]) * d[0] + (m[1] - C[1]) * d[1]
    y = (m[0] - C[0]) * n[0] + (m[1] - C[1]) * n[1]
    return math.hypot(max(abs(x) - h, 0), y) < R + 0.5


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes="crown height inferred (+-3 m); eave 8.2 m seen; annex height inferred")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
