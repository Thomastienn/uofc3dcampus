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
# View-only photos (refs/view_only/): cmps go to renders/view_only/, never committed.
VO_CAMERAS = {"vo_drone_ne": (((363.0, 75.0, 97.0), (-19.0, -6.0, 16.0), 135.0), (768, 400))}
CAMERAS = {"ref1_daderot": (((-22.6, 46.2, 1.6), (-12.2, 7.6, 13.5), 24.0), (768, 512))}


# -------------------------------------------------------------------- BUILD ----
# Science B (1971): 6-storey cream ribbed-precast lab tower (plans F02-F06) on a one-storey
# podium (OSM way/539325875; plan F01 IoU 0.844, so OSM is the footprint) with an east wing
# of raised lecture "pods". See refpack/REFS.md for what is seen / planned / inferred.
GROUND = 4.8                    # podium / tower ground storey (recessed glazing under the tower)
STOREY = 3.9                    # tower storeys 02-06
N = 5                           # 5 window rows above the podium on N [ref1] and S [drone]
ROOF = GROUND + N * STOREY      # 24.3, tower roof
PARA = 1.2                      # deep precast cap band above the top windows [drone]
PH = 4.0                        # penthouse (P1) height, about one storey [drone]
STACK = 1.2                     # exhaust stacks above the penthouse [drone]
HEIGHT = ROOF + PH + STACK      # 29.5 = City LiDAR max 1139.48 m ASL with storey 01 ~1110.0
PLINTH = -3.0                   # grade falls to 1105.05 m ASL at the SE tip [City LiDAR]
CREAM = (0.93, 0.88, 0.78)      # tan-cream precast on the light precast tiles
GREY = (0.78, 0.79, 0.80)       # light grey penthouse cladding on `neutral` [drone]
ROOFGREY = (0.75, 0.76, 0.78)   # grey tower / penthouse membrane [drone]
P1_SHIFT = (-12.7, -1.4)        # P1 sheet sits 12.7 m E / 1.4 m N of F06 (elevators 712X/724X vs 612X/624X)
PODS = [(-16.0, -6.4), (-2.1, 7.6), (11.6, 21.7), (25.6, 35.3)]   # east-wing pods, y ranges (OSM bumps)
STACKS = [(-43.4, -2.5), (-26.0, -3.5), (-22.5, -3.5)]             # stack centres [drone count, positions inferred]
E_SLOTS = [3.5, 7.0, 10.0, 12.8, 15.8, 18.8]                      # E end-bay slot windows, u in metres [drone]


def wall_near(B, ring, x, y):
    """The wall of ring whose midpoint is nearest (x, y)."""
    return min(mk.walls(B, ring), key=lambda W: (W.p(W.L / 2, 0, 0)[0] - x) ** 2 + (W.p(W.L / 2, 0, 0)[1] - y) ** 2)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    pod = mk.ring(O["osm_footprint"])
    tower = mk.ring(O["floors"]["02"]["polygons"][0]["exterior"])

    # podium: brick, one storey above the N plaza, plinth down to the lower SE grade; gravel roof
    mk.extrude(B, pod, [(PLINTH, GROUND, "brick_red")], roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, pod, GROUND, h=0.5, t=0.3, outer="brick_red", inner="brick_red", cap="concrete", roof="roof_gravel")
    # north face under the tower: recessed glazed ground storey + canopy [seen ref1]
    W = wall_near(B, pod, -22.0, 8.4)
    u0, u1 = W.u_of((-3.0, 8.4)), W.u_of((-18.0, 8.4))    # lobby x -18..-3: canopy ends at the brick + sign [ref1]
    W.quad(u0, u1, 0.0, 3.6, "storefront", off=0.03)
    W.box(u0 - 1.0, u1 + 1.0, 3.6, 4.1, 0.0, 2.0, "grey_dark")
    # square block N of the tower's east half: full-height glazing under a grey fascia [seen ref1, left]
    for x, y in ((-8.8, 23.6), (-4.7, 17.3), (-6.5, 30.0)):
        W = wall_near(B, pod, x, y)
        W.quad(0.2, W.L - 0.2, 0.0, 3.4, "storefront", off=0.03)
        W.quad(0.2, W.L - 0.2, 3.4, GROUND, "concrete", off=0.03)
    # SW podium: grey stone + glazing [seen ref1, left]
    for x, y in ((-50.7, -32.0), (-38.0, -46.0)):
        W = wall_near(B, pod, x, y)
        W.quad(0.3, W.L - 0.3, 0.6, 3.8, "ribbon_window", off=0.03, tint=(0.8, 0.8, 0.8))

    # east-wing lecture pods: red-brown brick, chamfered east corners [seen Esri, drone; height inferred]
    for y0, y1 in PODS:
        r = mk.ring([(14.0, y0), (22.0, y0), (25.0, y0 + 3.0), (25.0, y1 - 3.0), (22.0, y1), (14.0, y1)])
        mk.prism(B, r, GROUND, GROUND + 2.0, "brick_red", top="roof_gravel")

    # tower: ground storey is the podium. N: ribbed precast, paired windows [ref1]; S the same [inferred].
    # E: staggered precast panels with sparse slot windows [drone]; W assumed the same as E
    for W in mk.walls(B, tower):
        tint = tuple(c * rng.uniform(0.95, 1.0) for c in CREAM)
        if abs(W.n[0]) < 0.7:
            for i in range(N):
                W.quad(0, None, GROUND + i * STOREY, GROUND + (i + 1) * STOREY, "precast_punched_25", tint=tint)
            W.quad(0, None, ROOF, ROOF + PARA, "cream_precast", tint=tint)
            continue
        W.quad(0, None, GROUND, ROOF + PARA, "cream_precast", tint=tint, stack=True)
        bay = W.L > 15                              # 22 m end bay vs 3.8 m recessed corner
        slots = [u * W.L / 22.0 for u in E_SLOTS] if bay else [1.1, 2.6]
        for i in range(N):
            z = GROUND + i * STOREY + 1.0
            for u in slots:
                if bay and rng.random() < 0.12:
                    continue                        # the real grid is irregular
                u += rng.uniform(-0.6, 0.6) if bay else 0.0
                W.quad(u - 0.3, u + 0.3, z, z + 1.6, "glass_black", off=0.03)
    inr = mk.parapet(B, tower, ROOF, h=PARA, t=0.3, outer=None, inner="cream_precast", cap="cream", roof=None)
    B.poly(inr, ROOF, "roof_membrane", tint=ROOFGREY)      # grey membrane [drone]

    # P1 mechanical penthouse (light grey cladding), shifted onto the tower, plus exhaust stacks
    for i, poly in enumerate(O["floors"]["P1"]["polygons"]):
        r = mk.ring([(x + P1_SHIFT[0], y + P1_SHIFT[1]) for x, y in poly["exterior"]])
        h = PH if i == 2 else 2.5   # main penthouse vs duct/fan housings
        mk.prism(B, r, ROOF, ROOF + h, "neutral", top=None, tint=GREY)
        B.poly(r, ROOF + h, "roof_membrane", tint=ROOFGREY)
    for x, y in STACKS:
        mk.prism(B, mk.rect(x, y, 1.2, 1.2, 0), ROOF + PH, HEIGHT, "neutral", top="grey_dark", tint=(0.92, 0.92, 0.92))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/539325875", name="Science B")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VO_CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
