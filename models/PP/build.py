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
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                        # committable reference photos in refs/ (KartaView, CC BY-SA 4.0)

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
# Hand-set from the KartaView GPS fix plus the photo's wall vanishing point (dashcam pitched up).
CAMERAS = {
    "view_ne": (((70.0, 75.0, 30.0), (0.0, 8.0, 2.0), 35.0), (800, 520)),    # check view, no photo
    "ref1_n": (((40.0, 56.5, -2.0), (-8.9, 66.7, 4.05), 27.7), (768, 432)),
    "ref2_nw": (((-109.8, 31.6, 0.2), (-63.5, 50.5, 12.0), 27.7), (768, 432)),
}
GROUND_Z = {"ref1_n": -3.2, "ref2_nw": -1.2}   # render ground at the local grade of each photo


# -------------------------------------------------------------------- BUILD ----
# Footprint: plan 01 outline (refpack/plans/outlines.json) moved by SHIFT. layout.json anchors
# CDC + PP as one group (best fit on CDC), which leaves the PP plan ~1.2 m east of OSM
# way/25619408 (IoU 0.855); SHIFT keeps the earlier best-IoU placement (0.860). OSM itself cuts the south wing ~4 m short of the roof seen in imagery, so the plan
# shape is used, not the OSM ring.
# Heights (refpack/REFS.md): City of Calgary 3D Buildings (LiDAR) struct 1401353 gives roof max
# 1123.28 m at the north block's south edge, ground 1115.41 m at the wing entrance (= floor 01)
# and 1111.40 m at the north block's south-east corner. So the north block parapet tops out at
# +7.8 m and the site falls ~4 m to the north-east: B1 stands at grade on the east lot and along
# the east end of the north face (B1 windows in the KartaView north-face photos).
SHIFT = (-1.17, 0.28)
N_ROOF, S_ROOF, PAR = 7.3, 4.5, 0.5   # high-bay north block (LiDAR), office wing [inferred], parapet
B1 = -4.1                             # B1 floor / east-lot grade (LiDAR ground min 1111.4 m)
S_BASE = -0.6                         # wing south side and vestibule: grade ~= floor 01
HEIGHT = N_ROOF + PAR                 # 7.8 m; LiDAR max is at the parapet, so rooftop units stay below it
AGG = (0.76, 0.75, 0.72)              # exposed-aggregate precast, warm grey (dock and north-face photos)

NORTH = [(14.64, 42.08), (-32.26, 42.85), (-32.91, 4.15), (-1.62, 3.80), (8.03, 3.44), (13.99, 3.39)]
# connector + office wing; first/last points pushed 0.3 m into the north block (no shared wall)
SOUTH = [(-1.62, 4.12), (-1.65, 2.55), (-2.61, 2.56), (-2.72, -3.81), (-1.75, -3.83), (-1.77, -5.03),
         (-3.91, -5.00), (-3.97, -8.29), (-5.14, -8.26), (-5.29, -17.66), (-2.59, -17.71),
         (-2.65, -21.09), (5.43, -21.21), (9.82, -21.30), (40.78, -21.80), (40.84, -18.42),
         (43.54, -18.46), (43.70, -9.37), (42.52, -9.36), (42.58, -5.97), (7.89, -5.40), (8.03, 3.77)]
VEST = [(5.38, -24.53), (9.76, -24.60), (9.80, -21.08), (5.42, -20.98)]   # 100Z entrance vestibule


def sh(pts):
    return [(x + SHIFT[0], y + SHIFT[1]) for x, y in pts]


def build():
    B = mk.Builder()
    rng = random.Random(1)
    north, south, vest = (mk.ring(sh(r)) for r in (NORTH, SOUTH, VEST))
    nt, st = N_ROOF + PAR, S_ROOF + PAR

    # north block: high-bay shops/stores on floor 01 over B1; blank aggregate panels between
    # full-height pilasters, projecting fascia band at the top [seen: north and west faces]
    mk.extrude(B, north, [(B1, nt, "cream_precast", AGG)], roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, north, N_ROOF, h=PAR, t=0.3, outer=None, inner="cream_precast", cap="grey_mid")
    west = mk.Wall(B, *sh([(-32.26, 42.85), (-32.91, 4.15)]))  # u runs north -> south
    east = mk.Wall(B, *sh([(13.99, 3.39), (14.64, 42.08)]))    # u runs south -> north
    nwall = mk.Wall(B, *sh([(14.64, 42.08), (-32.26, 42.85)]))  # u runs east -> west
    swall = mk.Wall(B, *sh([(-32.91, 4.15), (-1.62, 3.80)]))   # u runs west -> east
    sel = mk.Wall(B, *sh([(8.03, 3.44), (13.99, 3.39)]))                # south wall east of the connector
    for W, L in ((nwall, 46.9), (west, 38.7), (east, 38.7), (swall, 31.3), (sel, 6.0)):
        W.box(-0.3, L + 0.3, nt - 1.0, nt, 0.0, 0.35, "cream")          # fascia band
    for u in (5.8, 11.6, 17.4, 23.2, 29.0, 34.8, 40.6):                 # north-face pilasters
        nwall.box(u - 0.25, u + 0.25, B1, nt - 1.0, 0.0, 0.3, "cream")
    for u in (25.0, 31.0):                                              # west face, south of the dock
        west.box(u - 0.25, u + 0.25, -1.2, nt - 1.0, 0.0, 0.3, "cream")
    # B1 windows where the ground falls to the north road and east lot [seen: north face; plan: rooms 065N-R, east rooms]
    nwall.quad(2.0, 38.0, -3.4, -1.4, "ribbon_window", off=0.03)
    east.quad(1.0, 37.5, -3.4, -1.4, "ribbon_window", off=0.03)
    east.quad(2.0, 36.0, 0.6, 3.6, "precast_punched_25", off=0.03, tint=AGG)   # offices 120A-K [inferred]
    # west loading dock (OSM bump / dark canopy in imagery): platform, 4 doors, canopy on struts
    west.box(5.0, 21.0, -1.2, 0.0, 0.0, 3.0, "concrete")
    for u in (6.0, 10.0, 14.0, 18.0):
        west.quad(u, u + 3.0, 0.0, 3.6, "garage_door", off=0.03, fit=True)
    west.box(4.0, 22.0, 4.2, 5.0, 0.0, 4.5, "grey_dark")
    nwall.quad(30.0, 34.0, -1.2, 3.0, "garage_door", off=0.03, fit=True)   # [inferred] shop door
    for cx, cy, w, d in ((-23.2, 20.9, 2.4, 2.0), (-22.6, 13.7, 2.0, 2.0)):
        mk.prism(B, mk.rect(cx, cy, w, d), N_ROOF, N_ROOF + 0.5, "louvre_mech", top="metal_light")

    # connector + office wing: one storey of punched windows on floor 01; on the north side the
    # ground drops to the east lot, which exposes B1 (offices 010A-N in the plan)
    mk.extrude(B, south, [(B1, 0, "cream_precast", AGG), (0, 3.8, "precast_punched_25", AGG), (3.8, st, "cream_precast", AGG)],
               roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, south, S_ROOF, h=PAR, t=0.3, outer=None, inner="cream_precast", cap="grey_mid")
    mk.Wall(B, *sh([(42.58, -5.97), (7.89, -5.40)])).quad(1.0, 33.7, -3.4, -1.0, "precast_punched_25", off=0.03, tint=AGG)
    mk.prism(B, mk.rect(0.3, -10.7, 3.3, 2.5), S_ROOF, S_ROOF + 1.5, "louvre_mech", top="metal_light")
    mk.prism(B, mk.rect(-2.5, -8.6, 2.0, 1.8), S_ROOF, S_ROOF + 1.0, "louvre_mech", top="metal_light")

    # south entrance vestibule [inferred glazing]
    mk.extrude(B, vest, [(S_BASE, 0, "concrete"), (0, 3.2, "cream_precast", AGG)], roof="roof_membrane")
    mk.Wall(B, *sh([(5.38, -24.53), (9.76, -24.60)])).quad(0, None, 0.0, 2.8, "storefront", off=0.03)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         osm_note="OSM way/25619408 (ODbL) frame; footprint = UCalgary plan 01 outline shifted (-1.17, +0.28) m",
                         heights="north block parapet 7.8 m (City of Calgary 3D Buildings LiDAR, struct 1401353); office wing 5.0 m inferred; B1 exposed to -4.1 m on the north-east")
    if render:
        ground = mk.render_setup()[0]
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            ground.location.z = GROUND_Z.get(name, 0.0)   # local grade for photo matches (B1 exposed)
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
