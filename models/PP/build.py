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
CAMERAS = {"view_ne": (((70.0, 75.0, 30.0), (0.0, 8.0, 2.0), 35.0), (800, 520))}  # check view, no photo


# -------------------------------------------------------------------- BUILD ----
# Footprint: plan 01 outline (refpack/plans/outlines.json) moved by SHIFT. The raw plan sits
# 1.5 m west / 2 m south of OSM way/25619408 (IoU 0.777); SHIFT is the best-IoU translation
# (0.860). OSM itself cuts the south wing ~4 m short of the roof seen in imagery, so the plan
# shape is used, not the OSM ring. Heights are inferred (no storey photos): see refpack/REFS.md.
SHIFT = (1.5, 2.0)
N_ROOF, S_ROOF, PAR = 6.5, 4.5, 0.5   # high-bay north block, office wing + connector, parapet
N_BASE, S_BASE = -1.2, -0.6           # lot by the west loading dock is ~1.2 m below floor 01
HEIGHT = N_ROOF + 1.2                 # top of the rooftop units
AGG = (0.80, 0.78, 0.72)              # exposed-aggregate precast (dock photo)

NORTH = [(11.97, 40.36), (-34.93, 41.13), (-35.58, 2.43), (-4.29, 2.08), (5.36, 1.72), (11.32, 1.67)]
# connector + office wing; first/last points pushed 0.3 m into the north block (no shared wall)
SOUTH = [(-4.29, 2.4), (-4.32, 0.83), (-5.28, 0.84), (-5.39, -5.53), (-4.42, -5.55), (-4.44, -6.75),
         (-6.58, -6.72), (-6.64, -10.01), (-7.81, -9.98), (-7.96, -19.38), (-5.26, -19.43),
         (-5.32, -22.81), (2.76, -22.93), (7.15, -23.02), (38.11, -23.52), (38.17, -20.14),
         (40.87, -20.18), (41.03, -11.09), (39.85, -11.08), (39.91, -7.69), (5.22, -7.12), (5.36, 2.05)]
VEST = [(2.71, -26.25), (7.09, -26.32), (7.13, -22.8), (2.75, -22.7)]   # 100Z entrance vestibule


def sh(pts):
    return [(x + SHIFT[0], y + SHIFT[1]) for x, y in pts]


def build():
    B = mk.Builder()
    rng = random.Random(1)
    north, south, vest = (mk.ring(sh(r)) for r in (NORTH, SOUTH, VEST))
    nt, st = N_ROOF + PAR, S_ROOF + PAR

    # north block: high-bay shops/stores, plain aggregate panels, offices (120A-K) on the east wall
    mk.extrude(B, north, [(N_BASE, 0, "concrete"), (0, nt, "cream_precast", AGG)], roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, north, N_ROOF, h=PAR, t=0.3, outer=None, inner="cream_precast", cap="grey_mid")
    nw, sw = sh([(-34.93, 41.13), (-35.58, 2.43)])
    west = mk.Wall(B, nw, sw)                                   # u runs north -> south
    east = mk.Wall(B, *sh([(11.32, 1.67), (11.97, 40.36)]))     # u runs south -> north
    nwall = mk.Wall(B, *sh([(11.97, 40.36), (-34.93, 41.13)]))  # u runs east -> west
    east.quad(2.0, 36.0, 0.0, 3.8, "precast_punched_25", off=0.03, tint=AGG)
    # west loading dock (OSM bump / dark canopy in imagery): platform, 4 doors, canopy
    west.box(5.0, 21.0, N_BASE, 0.0, 0.0, 3.0, "concrete")
    for u in (6.0, 10.0, 14.0, 18.0):
        west.quad(u, u + 3.0, 0.0, 3.6, "garage_door", off=0.03, fit=True)
    west.box(4.0, 22.0, 4.6, 5.0, 0.0, 4.5, "grey_dark")
    nwall.quad(30.0, 34.0, 0.0, 4.2, "garage_door", off=0.03, fit=True)   # [inferred] shop door
    for cx, cy, w, d in ((-23.2, 20.9, 2.4, 2.0), (-22.6, 13.7, 2.0, 2.0)):
        mk.prism(B, mk.rect(cx, cy, w, d), N_ROOF, N_ROOF + 1.2, "louvre_mech", top="metal_light")

    # connector + office wing: one storey of punched windows over a basement
    mk.extrude(B, south, [(S_BASE, 0, "concrete"), (0, 3.8, "precast_punched_25", AGG), (3.8, st, "cream_precast", AGG)],
               roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, south, S_ROOF, h=PAR, t=0.3, outer=None, inner="cream_precast", cap="grey_mid")
    mk.prism(B, mk.rect(0.3, -10.7, 3.3, 2.5), S_ROOF, S_ROOF + 1.5, "louvre_mech", top="metal_light")
    mk.prism(B, mk.rect(-2.5, -8.6, 2.0, 1.8), S_ROOF, S_ROOF + 1.0, "louvre_mech", top="metal_light")

    # south entrance vestibule [inferred glazing]
    mk.extrude(B, vest, [(S_BASE, 0, "concrete"), (0, 3.2, "cream_precast", AGG)], roof="roof_membrane")
    mk.Wall(B, *sh([(2.71, -26.25), (7.09, -26.32)])).quad(0, None, 0.0, 2.8, "storefront", off=0.03)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm_note="OSM way/25619408 (ODbL) frame; footprint = UCalgary plan 01 outline shifted (+1.5, +2.0) m",
                         heights="inferred: north block 7.0 m, office wing 5.0 m (no storey photos)")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
