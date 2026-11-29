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
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
# ref1_aerial: CC BY 2.5 oblique aerial from the SSW. Roof corners of the F04 bar + its S corner
# at grade, picked at the crop size; the far camera is seeded from a full-frame fit (lens is
# otherwise poorly constrained by 5 points), then refined a few steps.
_A_W = [(-30.7, -52.2, 17.3), (-47.4, -35.2, 17.3), (52.7, 28.4, 17.3), (36.1, 45.3, 17.3), (-30.7, -52.2, 0)]
_A_PX = [(120, 180), (80, 150), (276, 75), (245, 55), (122, 218)]
CAMERAS = {"ref1_aerial": (mk.fit_camera(_A_W, _A_PX, (400, 260), guess=(
    (-252.9, -1105.5, 826.1), (-243.5, -1066.0, 796.8), 280.0), iters=8), (400, 260))}
# View-only comparison views (renders/view_only/, never committed): hand-placed, not fitted.
VIEW_ONLY = {
    # fitted on the bar's S and W corners at the roof and at the brick/precast line (rms 0.3 px)
    "vo_hero": (mk.fit_camera([(-30.7, -52.2, 17.3), (-30.7, -52.2, 8.5), (-47.4, -35.2, 17.3),
                               (-47.4, -35.2, 8.5)], [(369.5, 2), (369.5, 146.5), (75, 50), (64.5, 164.5)],
                              (750, 300), guess=((-50, -77, 1.6), (-34, -47, 11), 20.0)), (750, 300)),
    "vo_top": (((0.0, 0.0, 400.0), (0.0, 0.01, 0.0), 75.0), (700, 700)),
    "vo_ne": (((90.0, 60.0, 45.0), (10.0, 0.0, 6.0), 35.0), (800, 500)),
}


# -------------------------------------------------------------------- BUILD ----
# PF: 2-storey parallelogram podium (OSM ring, long walls at ~29 deg), a third storey on the
# F03 outline, and a 4-storey bar (F04 rectangle, 44 deg) running corner to corner on top.
# Heights: 4 storeys seen in ref1 (CC BY aerial) and the UCalgary hero (view only); F03/F04
# pitch 4.0 m from the hero, F01/F02 split estimated.
Z1, Z2, Z3, Z4 = 4.5, 8.5, 12.5, 16.5      # top of F01..F04
PAR = 0.8                                  # parapet height
SKY = 1.6                                  # NE skylight box height
HEIGHT = Z4 + SKY                          # skylight top is the highest point
PINK = (0.93, 0.9, 1.0)                    # buff brick toward the hero's pink-beige (~204,178,165)
ROOF = (0.86, 0.86, 0.86)                  # light grey membrane [seen ref1, Esri]
PRE = (0.97, 0.96, 0.94)                   # light warm precast


def _seg_d(p, a, b):
    ax, ay, bx, by = a[0], a[1], b[0], b[1]
    L2 = (bx - ax) ** 2 + (by - ay) ** 2 or 1e-9
    t = max(0.0, min(1.0, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / L2))
    return ((p[0] - ax - t * (bx - ax)) ** 2 + (p[1] - ay - t * (by - ay)) ** 2) ** 0.5


def flush(a, b, ring, tol=0.8):
    """True if wall a->b lies on an edge of `ring` (both ends and the midpoint within tol)."""
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    return any(all(_seg_d(p, ring[i], ring[(i + 1) % len(ring)]) < tol for p in (a, b, m))
               for i in range(len(ring)))


def lean_to(B, a, b, out, z0, z1, tile):
    """Sloped skylight leaning on wall a->b (CCW ring edge): foot `out` m outside at z0,
    head on the wall at z1, plus two triangular ends. One swatch."""
    W = mk.Wall(B, a, b)
    p, uv = W.p, B.uv_flat(tile, [0] * 4)
    B.face([p(0, out, z0), p(W.L, out, z0), p(W.L, 0, z1), p(0, 0, z1)], uv, facing=(W.n[0], W.n[1], 1))
    B.face([p(0, out, z0), p(0, 0, z1), p(0, 0, z0)], uv[:3], facing=(-W.d[0], -W.d[1], 0))
    B.face([p(W.L, out, z0), p(W.L, 0, z0), p(W.L, 0, z1)], uv[:3], facing=(W.d[0], W.d[1], 0))


def build():
    fp = mk.ring(O["osm_footprint"])
    f3 = mk.ring(O["floors"]["03"]["polygons"][0]["exterior"])
    f4 = mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])
    B = mk.Builder()
    rng = random.Random(1)

    # Where an upper outline sits flush on a lower wall, the lower parapet band is dropped (it
    # would be coplanar with the upper wall and z-fight); hidden caps/roofs inside are harmless.
    def tiers(ring, upper, z0, z1, base, base_tint, top_tile):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            W, k = mk.Wall(B, a, b), rng.uniform(0.94, 1.0)
            t = tuple(c * k for c in base_tint)
            W.quad(0, None, z0, z1, base, tint=t, stack=True)
            if not (upper and flush(a, b, upper)):
                W.quad(0, None, z1, z1 + PAR, top_tile, tint=t, stack=True)

    # F01-F02 podium. Under the flush 4-storey walls (bar head, SE 29-deg wall, NE end): light
    # precast frame with punched and recessed glazing [seen hero + ref1 SW/SE; NE end inferred]. Where the
    # podium stands free with a terrace above (SE side of the NE half, NW side): salmon brick
    # with punched windows like the floors above [seen hero far right + ref1; NW inferred].
    for a, b in zip(fp, fp[1:] + fp[:1]):
        W, k = mk.Wall(B, a, b), rng.uniform(0.93, 1.0)
        if flush(a, b, f3):
            W.quad(0, None, 0, Z2, "precast_punched_40", tint=tuple(c * k for c in PRE), stack=True)
        else:
            W.quad(0, None, 0, Z2, "brick_punched_buff", tint=tuple(c * k for c in PINK), stack=True)
            W.quad(0, None, Z2, Z2 + PAR, "brick_buff", tint=tuple(c * k for c in PINK), stack=True)
    mk.parapet(B, fp, Z2, h=PAR, outer=None, inner="brick_buff", cap="cream", roof=None)
    B.poly(mk.offset_ring(fp, -0.3), Z2, "roof_membrane", tint=ROOF)
    # SW end: 2-storey recessed glazed entrance near the S corner [seen hero].
    i = min(range(len(fp)), key=lambda i: abs(fp[i][0] + 43.0) + abs(fp[i][1] + 39.3))
    mk.Wall(B, fp[i], fp[(i + 1) % len(fp)]).quad(12.0, 16.5, 0, Z2 - 1.2, "curtain_grey", off=0.03)

    # F03: salmon brick with punched windows [seen hero, ref1], parapet where it is a terrace edge.
    tiers(f3, f4, Z2, Z3, "brick_punched_buff", PINK, "brick_buff")
    mk.parapet(B, f3, Z3, h=PAR, outer=None, inner="brick_buff", cap="cream", roof=None)
    B.poly(mk.offset_ring(f3, -0.3), Z3, "roof_membrane", tint=ROOF)

    # F04 bar: brick F03-F04 [seen hero, ref1]; below Z3 the F03 walls already cover it.
    tiers(f4, None, Z3, Z4, "brick_punched_buff", PINK, "brick_buff")
    mk.parapet(B, f4, Z4, h=PAR, outer=None, inner="brick_buff", cap="cream", roof=None)
    B.poly(mk.offset_ring(f4, -0.3), Z4, "roof_membrane", tint=ROOF)

    # Skylights [seen aerial, view only]. Bar axis: SW corner S0 on the SE side, unit d, n -> NW.
    S0 = (-30.7, -52.2)
    d = (0.719, 0.695)
    nw = (-0.695, 0.719)
    P = lambda along, perp: (S0[0] + d[0] * along + nw[0] * perp, S0[1] + d[1] * along + nw[1] * perp)
    # SW: sloped glazing leaning on the bar's NW face over the F03 roof, along 19-39 m.
    lean_to(B, P(39.0, 23.7), P(19.0, 23.7), 5.0, Z3, Z4, "glass_black")
    # NE: raised glazed box on the bar roof, about 19 x 7 m.
    sk = [P(73.0, 6.0), P(92.0, 6.0), P(92.0, 13.0), P(73.0, 13.0)]
    mk.prism(B, mk.ring(sk), Z4, Z4 + SKY, "curtain_green", top="curtain_green")

    # Level-02 pedway S to the Education Classroom Block [plan F02], cladding unseen.
    ped = mk.ring([(13.3, -22.4), (22.8, -39.0), (25.8, -37.3), (16.3, -20.7)])
    mk.prism(B, ped, Z1, Z2, "curtain_grey", top="roof_membrane")

    # F01-only links: W to Murray Fraser Hall and N stub [plan F01], one storey, unseen.
    for r in ([(-54.4, -11.3), (-57.0, -6.7), (-55.9, -6.0), (-59.8, 0.5), (-65.8, -3.9),
               (-62.8, -10.0), (-59.2, -14.1), (-53.0, -12.0)],
              [(-9.1, 13.8), (-11.5, 18.3), (-3.6, 22.8), (-1.1, 18.4), (-4.4, 16.7)]):
        mk.prism(B, mk.ring(r), 0, Z1, "precast_punched_60", top="roof_membrane", tint=PRE)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VIEW_ONLY.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
