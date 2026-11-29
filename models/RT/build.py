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


def closer(fit, c=(5.0, 3.0, 10.0), dist=400.0):
    """Coplanar fits leave distance and lens ambiguous: slide the camera along its ray to
    `dist` from c and scale the lens to keep the image (stays inside the render clip range)."""
    v = [a - b for a, b in zip(fit["loc"], c)]
    k = dist / sum(x * x for x in v) ** 0.5
    return dict(fit, loc=[b + x * k for b, x in zip(c, v)], target=[b + x * k - (l - t) for b, x, l, t in
                zip(c, v, fit["loc"], fit["target"])], lens=fit["lens"] * k)


CAMERAS = {
    # Qyd aerial from the S: drum roof corners only (coplanar, so a guess start; distance is loose)
    "ref1_qyd_aerial": (closer(mk.fit_camera(
        [(-5.7, 14.2, 14.4), (16.8, 18.3, 14.4), (-12.1, 2.9, 14.4), (22.8, 6.4, 14.4), (-5.1, -10.5, 14.4), (11.3, -10.4, 14.4)],
        [(280, 224), (480, 228), (232, 276), (524, 280), (284, 324), (416, 340)], (768, 480),
        guess=((-252, -693, 516), (5, 3, 8), 400))), (768, 480)),
    # UC hero photo (view-only, cmp goes to renders/view_only/): N entrance from the loop road.
    # Hand-set (point fits ran off to infinity): horizon from a 1.6 m eye, base N wall width.
    "view_only/hero_n": (((10.0, 72.0, 1.6), (15.0, 0.0, 18.4), 23.0), (1080, 723)),
}


# -------------------------------------------------------------------- BUILD ----
# Reeve Theatre (1981, Hugh McMillan Architect). One-storey brick base round a faceted
# theatre drum clad in grey ribbed metal. Heights: City of Calgary 3D Buildings struct 1557110
# (ground 1108.3-1108.8 m, rooftop 1123.3 m, so about 14.5-15 m) and the UC hero photo.
import math  # noqa: E402

Z_BASE = 3.9                    # base roof (gravel) behind a 0.4 m fascia [seen, UC photo]
Z_BRICK = 3.4                   # brick up to the dark metal fascia [seen]
Z_EAVE = 5.5                    # drum walls go vertical to here, then lean in [seen, UC photo]
Z_TOP = 14.4                    # flat drum roof [City 3D rooftop 1123.3 m]
LEAN = 2.2                      # inward lean of the drum facets, m [Esri roof]
HEIGHT = Z_TOP + 0.6            # roof hatches
BRICK = (0.62, 0.50, 0.42)
METAL = (0.44, 0.45, 0.48)

# Base: OSM way/25619429 united with the RT half of the one-storey link to Craigie Hall
# (OSM way/35961860, cut halfway between the two buildings); see refpack/REFS.md.
BASE = [(-14.71, 21.36), (14.82, 27.39), (16.01, 25.25), (21.42, 28.18), (24.77, 21.98), (19.43, 18.96),
        (26.44, 6.2), (19.06, -1.98), (19.07, -27.81), (1.0, -27.9), (1.05, -24.68), (-16.01, -24.62),
        (-15.85, -6.52), (-19.3, -4.02), (-17.48, 3.48), (-11.57, 14.4), (-13.81, 16.73)]
# Party wall with the Rozsa Centre (RC models this wall): no RT wall faces here.
PARTY = {(-14.71, 21.36), (-13.81, 16.73), (-11.57, 14.4), (-17.48, 3.48), (-19.3, -4.02)}
# Drum foot at Z_EAVE, hand-fitted inside the base; its top is this ring offset LEAN inward,
# which matches the light roof in Esri imagery (IoU 0.88).
DRUM = [(-7.1, 16.2), (18.0, 20.8), (25.4, 6.0), (18.6, -1.6), (12.6, -12.6), (-6.4, -12.7), (-14.6, 2.9)]
HATCHES = [(-1.4, 8.9, 2.4, 1.6), (12.2, 10.6, 2.4, 1.6), (4.6, -1.9, 2.4, 1.6), (16.2, 1.8, 1.2, 1.2)]  # [Esri]


def slope_face(B, pts, tile, tint, z0, z1):
    """Leaning quad: U along the bottom edge at real tile width, V stretched z0..z1."""
    w = mk.TRIM["tiles"][tile]["width_m"]
    dx, dy = pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]
    n = math.hypot(dx, dy)
    b, t = B.strip(tile)
    uvs = [(((p[0] - pts[0][0]) * dx + (p[1] - pts[0][1]) * dy) / n / w, b + (t - b) * (p[2] - z0) / (z1 - z0))
           for p in pts]
    B.face(pts, uvs, tint, facing=(dy, -dx, 0.3))


def build():
    fp = mk.ring(BASE)
    B = mk.Builder()
    rng = random.Random(1)
    # Base: brown brick, dark ribbed fascia, gravel roof [seen S; other faces inferred]
    for W in mk.walls(B, fp):
        b = (W.a[0] + W.d[0] * W.L, W.a[1] + W.d[1] * W.L)
        if W.a in PARTY and tuple(round(c, 2) for c in b) in PARTY:
            continue
        k = rng.uniform(0.92, 1.0)
        W.quad(0, None, 0, Z_BRICK, "brick_buff", tint=tuple(c * k for c in BRICK))
        W.quad(0, None, Z_BRICK, Z_BASE + 0.4, "dark_band")
    mk.parapet(B, fp, Z_BASE, h=0.4, t=0.3, outer=None, inner="grey_dark", cap="grey_dark", roof="roof_gravel")
    # Entrance: glazed lobby front under the "REEVE THEATRE" sign on the N wall, below the drum's
    # NE corner [seen]; a second glazed door bay near the NW end [seen]
    n = next(W for W in mk.walls(B, fp) if W.a == (14.82, 27.39))
    n.quad(1.0, 8.0, 0, Z_BRICK, "storefront", off=0.03, fit=True)
    n.quad(24.0, 26.5, 0, 2.8, "storefront", off=0.03, fit=True)
    # Drum: short vertical skirt, then leaning ribbed-metal facets to a flat roof [seen S, Esri]
    E = mk.ring(DRUM)
    T = mk.offset_ring(E, -LEAN)
    mk.extrude(B, E, [(Z_BASE, Z_EAVE, "ribbed_metal", METAL)], roof=None)
    for i in range(len(E)):
        j = (i + 1) % len(E)
        k = rng.uniform(0.94, 1.0)
        slope_face(B, [(*E[i], Z_EAVE), (*E[j], Z_EAVE), (*T[j], Z_TOP), (*T[i], Z_TOP)], "ribbed_metal",
                   tuple(c * k for c in METAL), Z_EAVE, Z_TOP)
    B.poly(T, Z_TOP, "roof_membrane", tint=(0.82, 0.83, 0.85))
    for x, y, w, d in HATCHES:
        mk.prism(B, mk.rect(x, y, w, d, 10.0), Z_TOP, Z_TOP + 0.6, "metal_panel_h", top="metal_light")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/25619429", name="Reeve Theatre", osm_link="way/35961860 (RT half)",
                         notes="Heights from City of Calgary 3D Buildings and one ground photo; N, E, W faces inferred")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
