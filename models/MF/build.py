"""MF (Materials Handling) gable metal shed with roof plant, remodelled on archkit. Sources: refpack/REFS.md.

Frame: z = 0 floor; x/y origin = centre of the OSM way/652311075 ring (not geo-registered: floor-plan placement).
Shell 23.1 x 22.6 m [plan, agrees with the aerial roof], shifted CX east of the OSM centre because
the aerial roof / LiDAR plant sit about 2 m east of the way [sat, lidar]. Eave 4.1, ridge 5.2-5.3 m
[seen +-0.5, lidar 4.0-4.7 / 5.3]. Ridge north-south, so gables face N and S.
Entrance: one single steel door on the north wall beside the wall lamp. No OSM entrance node
(osm_doors.py lists none); position and look are [inferred] (no photo of a door). Overpass not queried.
Run: runpy.run_path('/abs/models/MF/build.py')['main']()
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no committable photos
CAMERAS = {
    "ent_north": (((0.7, 21.0, 1.7), (-0.4, 11.3, 1.6), 24.0), (1024, 640)),
    "ent_cmp": (((0.7, 21.5, 1.7), (0.7, 11.3, 1.6), 24.0), (1024, 640)),   # same camera as the old-model render
}
VIEWS = {"sv_gpu_n": ak.sv_cam(21.2, 109.5, 2.5, 191, 0, 20, (1463, 674)),   # pano A9sjjczHvqE7KHnRdNqIoQ, Jun 2024 (view-only)
         "n": (((27.6, 87.4, 4.8), (3.8, 9.6, 4.8), 113.7), (1000, 600))}   # old Street View check (view-only)
LO_MERGE = {"cf_metal_dark": "cf_ribbed_silver", "cf_trim_dark": "cf_ribbed_silver"}

# -------------------------------------------------------------------- BUILD ----
W, D, CX = 23.1, 22.6, 2.4
EAVE, RIDGE = 4.1, 5.25
SIDING, ROOF, DARK, TRIM, UNIT = "cf_ribbed_silver", "cf_ribbed_silver", "cf_metal_dark", "cf_trim_dark", "cf_rooftop_mech"
TAN = (0.92, 0.86, 0.66)         # khaki-olive ribbed siding [seen sv 2024-06, was peach 0.93,0.82,0.62]
# rooftop stacks (r, x, y) relative to the shell centre [seen, +-1 m]; top 8.0 m
STACKS = ((2.4, 5.2, 0.10), (0.7, -1.6, 0.22), (0.7, -4.5, 0.22), (0.5, -7.8, 0.22))


def roof_z(x):                   # roof height at x relative to the shell centre
    return RIDGE - (RIDGE - EAVE) * abs(x) / (W / 2)


def unit(K, x0, x1, y0, y1, top):
    ring = [(CX + x0, y0), (CX + x1, y0), (CX + x1, y1), (CX + x0, y1)]
    ak.prism(K, ring, min(roof_z(x0), roof_z(x1)) - 0.1, top, UNIT, UNIT)


def build():
    K = ak.Kit()
    K.tint[SIDING] = TAN
    x0, x1, y0, y1 = CX - W / 2, CX + W / 2, -D / 2, D / 2
    w = ak.walls([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])      # S, E, N (runs east to west), W
    for i in (0, 1, 3):
        w[i].quad(K, "lo", SIDING, 0, w[i].L, 0, EAVE)
        ak.piers(K, w[i], [0.1, w[i].L - 0.1], 0.2, 0.0, EAVE, 0.04, TRIM)    # corner trim
    n = w[2]
    u = lambda x: W / 2 - x                                     # north wall u from a shell-relative x
    d0, d1 = u(-1.1), u(-2.3)                                   # door hole, 1.2 m [inferred]
    n.quad(K, "lo", SIDING, 0, d0, 0, EAVE)
    n.quad(K, "lo", SIDING, d1, n.L, 0, EAVE)
    n.quad(K, "lo", SIDING, d0, d1, 2.3, EAVE)
    ak.entrance(K, n, d0, d1, z=0.0, doors=1, leaf=1.0, head=2.2, top=2.3, recess=0.12, glass=DARK,
                frame=TRIM, wall=SIDING, stone="cf_concrete_grey")
    ak.piers(K, n, [0.1, n.L - 0.1], 0.2, 0.0, EAVE, 0.04, TRIM)
    n.box(K, "hi", DARK, u(-0.35), u(-0.05), 3.5, 3.75, 0.0, 0.35)          # wall lamp [seen]
    n.box(K, "hi", DARK, u(1.55), u(0.45), 1.0, 1.6, 0.0, 0.05)             # low vent [seen]
    for z in (1.2, 1.4):
        n.box(K, "hi", TRIM, u(1.5), u(0.5), z, z + 0.03, 0.05, 0.09)       # its slats
    for x in (-4.1, -3.6):                                                  # roof ladder [seen]
        n.box(K, "hi", DARK, u(x) - 0.04, u(x) + 0.04, 0.4, 4.7, 0.14, 0.22)
    for k in range(12):
        n.box(K, "hi", DARK, u(-3.6), u(-4.1), 0.6 + 0.38 * k, 0.66 + 0.38 * k, 0.15, 0.21)
    ak.pitched(K, [(x1, y0), (x1, y1), (x0, y1), (x0, y0)], EAVE, RIDGE - EAVE, ROOF, SIDING)
    unit(K, -2.85, 0.15, -2.4, 4.6, 6.9)                                    # air handler [seen]
    unit(K, -3.4, -1.2, 6.4, 10.2, 6.4)                                     # second unit [seen]
    hw = ak.walls([(CX - 2.85, -2.4), (CX + 0.15, -2.4), (CX + 0.15, 4.6), (CX - 2.85, 4.6)])[2]
    for a, b in ((-2.55, -1.45), (-1.25, -0.15)):                           # its dark intakes, north face
        hw.box(K, "hi", DARK, 0.15 - b, 0.15 - a, 5.65, 6.7, 0.0, 0.04)
    for r, x, y in STACKS:
        ak.cylinder(K, (CX + x, y), r, roof_z(x) - 0.1, 8.0, "cf_metal_silver", n=8, tag="hi")
    ak.cylinder(K, (CX + 8.4, 8.2), 0.08, roof_z(8.4) - 0.1, roof_z(8.4) + 0.8, "cf_metal_silver", n=6, tag="hi")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Materials Handling", storeys=1,
                  notes="Gable metal shed with roof plant; shell 23.1 x 22.6 m from the floor plan, "
                  "~2.4 m east of the OSM way centre (aerial roof, LiDAR plant). Single north door [inferred]. "
                  "East, south and west walls are plain (not visible in imagery).")


if __name__ == "__main__":
    main()
