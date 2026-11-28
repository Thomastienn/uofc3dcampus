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
REFS = 0                        # committable reference photos in refs/ (none found)

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# View-only comparison views (renders/view_only/, never committed): hand-placed, not fitted.
VIEW_ONLY = {
    "vo_hero": (((-50.0, -77.0, 1.6), (-34.0, -47.0, 11.0), 20.0), (750, 300)),
    "vo_top": (((0.0, 0.0, 400.0), (0.0, 0.01, 0.0), 75.0), (700, 700)),
    "vo_ne": (((90.0, 60.0, 45.0), (10.0, 0.0, 6.0), 35.0), (800, 500)),
}


# -------------------------------------------------------------------- BUILD ----
# PF: 2-storey parallelogram podium (OSM ring, long walls at ~29 deg), a third storey on the
# F03 outline, and a 4-storey bar (F04 rectangle, 44 deg) running corner to corner on top.
# Heights: 4 storeys seen in the UCalgary hero photo (view only); storey heights estimated.
Z1, Z2, Z3, Z4 = 4.5, 8.5, 12.5, 16.5      # top of F01..F04
PAR = 0.8                                  # parapet height
SKY = 1.6                                  # NE skylight box height
HEIGHT = Z4 + SKY                          # skylight top is the highest point
PINK = (1.0, 0.95, 1.0)                    # buff brick nudged toward the photo's salmon-beige
PRE = (0.97, 0.96, 0.94)                   # light warm precast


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

    # F01-F02 podium: light precast frame with large recessed glazing [seen hero], all faces.
    mk.extrude(B, fp, [(0, Z1, "precast_punched_40", PRE), (Z1, Z2, "precast_punched_40", PRE),
                       (Z2, Z2 + PAR, "cream_precast", PRE)], roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, fp, Z2, h=PAR, outer=None, inner="cream_precast", cap="cream", roof="roof_membrane")

    # F03: pink-buff brick with punched windows [seen hero], parapet.
    mk.extrude(B, f3, [(Z2, Z3, "brick_punched_buff", PINK), (Z3, Z3 + PAR, "brick_buff", PINK)],
               roof=None, rng=rng, jit=(0.94, 1.0))
    mk.parapet(B, f3, Z3, h=PAR, outer=None, inner="brick_buff", cap="cream", roof="roof_membrane")

    # F04 bar: the SW end face is precast for F01-F02 and brick above [seen hero]; the
    # podium walls already give the precast base, so the bar starts at Z2.
    mk.extrude(B, f4, [(Z2, Z3, "brick_punched_buff", PINK), (Z3, Z4, "brick_punched_buff", PINK),
                       (Z4, Z4 + PAR, "brick_buff", PINK)], roof=None, rng=rng, jit=(0.94, 1.0))
    mk.parapet(B, f4, Z4, h=PAR, outer=None, inner="brick_buff", cap="cream", roof="roof_membrane")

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
