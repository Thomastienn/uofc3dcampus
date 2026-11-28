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
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# Guessed (not fitted) cameras for view-only photos; renders go to renders/view_only/.
VO_CAMERAS = {"vo_spring2023_037": (((100.0, 8.0, 1.6), (45.0, 25.0, 11.0), 24.0), (760, 456))}


# -------------------------------------------------------------------- BUILD ----
# Hunter Student Commons (DIALOG, 2022): 4-storey glass box on the old MacKimmie Block site.
# Main bar ~84 x 31 m (WSW-ENE) plus a ~31 x 22 m wing running SSE to MacKimmie Tower.
# Footprint = OSM way/990521865 as-is (no geo-registered plans; see refpack/REFS.md).
F1 = 5.2                        # ground storey, from vo photo proportions
UP = 4.7                        # storeys 2-4
Z_ROOF = F1 + 3 * UP            # 19.3
PARA = 1.2
HEIGHT = 23.0                   # top of the roof trellis frame

# Bar frame from OSM: u along the bar (ENE), v across it (SSE); extents in metres.
UAX, VAX = (0.867, 0.498), (0.498, -0.867)
BAR_U, BAR_V = (-28.0, 56.4), (-16.0, 14.8)


def bar_pt(u, v):
    return (UAX[0] * u + VAX[0] * v, UAX[1] * u + VAX[1] * v)


def bar_ring(du=0.0, dv=0.0):
    (u0, u1), (v0, v1) = BAR_U, BAR_V
    return mk.ring([bar_pt(u0 - du, v0 - dv), bar_pt(u1 + du, v0 - dv),
                    bar_pt(u1 + du, v1 + dv), bar_pt(u0 - du, v1 + dv)])


def hbox(B, ring, z0, z1, tile):
    """Closed horizontal beam/post: walls plus top and bottom."""
    mk.prism(B, ring, z0, z1, tile, top=tile)
    B.poly(ring, z0, tile, up=False)


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    beige = (0.86, 0.84, 0.79)
    for W in mk.walls(B, fp):
        W.quad(0, None, 0, F1, "panel_white", tint=tuple(c * rng.uniform(0.93, 1.0) for c in beige))
        # Glass with fritted PV panels in a loose checker: pick pale or dark grey glass per 3.5 m bay.
        n = max(1, round(W.L / 3.5))
        for i in range(n):
            u0, u1 = W.L * i / n, W.L * (i + 1) / n
            for k in range(3):
                z0 = F1 + k * UP
                tile = "curtain_grey" if rng.random() < 0.25 else "glass_pale"
                W.quad(u0, u1, z0, z0 + UP, tile, tint=mk.jitter(rng, 0.9, 1.0))
    mk.parapet(B, fp, Z_ROOF, h=PARA, t=0.3, outer="metal_light", inner="grey_mid",
               cap="metal_light", roof="roof_membrane")

    # Three tilted skylight drums ("vessels") on the bar roof, positions from the satellite view.
    for x, y in ((18.0, 1.0), (26.0, 6.4), (37.6, 12.4)):
        oct8 = [(x + 3.0 * math.cos(math.pi * j / 4 + 0.39), y + 3.0 * math.sin(math.pi * j / 4 + 0.39)) for j in range(8)]
        mk.prism(B, oct8, Z_ROOF, Z_ROOF + 2.5, "metal_light", top="glass_black")

    # Open steel roof trellis over the bar: perimeter frame, cross beams every ~10 m, corner posts.
    z0, z1 = HEIGHT - 0.6, HEIGHT
    outer, inner = bar_ring(1.2, 1.2), bar_ring(0.2, 0.2)
    mk.extrude(B, outer, [(z0, z1, "metal_light")], roof=None)
    B.ribbon(outer, inner, z1, "white", up=True)
    B.ribbon(outer, inner, z0, "grey_mid", up=False)
    (u0, u1), (v0, v1) = BAR_U, BAR_V
    nb = 8
    for i in range(1, nb):
        u = u0 + (u1 - u0) * i / nb
        beam = mk.ring([bar_pt(u - 0.2, v0), bar_pt(u + 0.2, v0), bar_pt(u + 0.2, v1), bar_pt(u - 0.2, v1)])
        hbox(B, beam, z0 + 0.2, z1, "metal_light")
    for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1)):
        post = mk.ring([bar_pt(u - 0.2, v - 0.2), bar_pt(u + 0.2, v - 0.2), bar_pt(u + 0.2, v + 0.2), bar_pt(u - 0.2, v + 0.2)])
        mk.prism(B, post, Z_ROOF + PARA, z0, "metal_light", top=None)

    # A-frame glazed entrance on the bar's SE face near the ENE end [inferred placement].
    W = max((w for w in mk.walls(B, fp) if w.n[1] < -0.8), key=lambda w: w.L)
    c, hw, dep, apex = W.L - 9.0, 4.5, 3.0, 11.0
    l0, l1, top0, top1 = W.p(c - hw, dep, 0), W.p(c + hw, dep, 0), W.p(c, dep, apex), W.p(c, 0.05, apex)
    b0, b1 = W.p(c - hw, 0.05, 0), W.p(c + hw, 0.05, 0)
    B.face([l0, l1, top0], B.uv_flat("glass_black", [0, 0, 0]), facing=(W.n[0], W.n[1], 0))
    B.face([b0, l0, top0, top1], B.uv_flat("metal_light", [0] * 4), facing=(-W.d[0], -W.d[1], 0.5))
    B.face([l1, b1, top1, top0], B.uv_flat("metal_light", [0] * 4), facing=(W.d[0], W.d[1], 0.5))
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
        mk.render(os.path.join(OUT, "renders", "overview_ne.png"), mk.overview_cam(O, HEIGHT, bearing_deg=40.0))
        for name, (cam, size) in VO_CAMERAS.items():    # view-only photo matches, never committed
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
