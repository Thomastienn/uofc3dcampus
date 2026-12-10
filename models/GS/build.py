"""GS (General Services Building) exterior on archkit (models/_tools/REMODEL.md). Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/GS/build.py")["main"]()
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no committable reference photos in refs/

# Footprint: the floor-plan outline (30.7 x 45.5 m), not the OSM way (31.4 x 49.7 m, includes the
# south doorstep strip; IoU 0.90); the aerial roof sits about 2 m west of the OSM way [sat].
# Plan centre is (1.6, -4.9) in the OSM-centroid frame: the OSM vertex mean sits 4.9 m north of it
# because the north side has an extra node. Placement is not geo-registered (approximate).
EAVE, RIDGE = 4.4, 5.5           # eave [lidar 4.3-4.5 m; panoramas 4.3 +-0.5], ridge [lidar 5.4; panoramas 5.5]
SIDING, DARK, ROOF, DOORW, TRIM = "cf_ribbed_silver", "cf_ribbed_dark", "cf_metal_silver", "cf_metal_white", "cf_trim_dark"
MECH = "cf_rooftop_mech"
LO_MERGE = {DOORW: SIDING, TRIM: DARK, MECH: ROOF}
TAN = (0.86, 0.76, 0.58)         # tan ribbed siding [seen sv Jun 2024]
# North wall (walls[1]) runs east to west; u from the NE corner, x = 16.92 - u in the plan frame.
BAY = (9.87, 19.07)              # charcoal bay [seen sv Jun 2024; x -3.75..5.45 from the old build's plan centre]
GARAGE = (15.67, 18.67)          # white overhead door, 3.0 x 3.2 m [seen sv Jun 2024]
MAN = ((13.95, 14.95), (21.53, 22.53))   # two man doors, 0.85 leaf in a 1.0 m hole, 2.15 m high [seen sv Jun 2024: west door]; east door hidden by a truck in the photo
LAMP = (14.4, 14.95)             # lamp over the east man door [seen]

RING = mk.ring(O["floors"]["01"]["polygons"][0]["exterior"][:-1])   # CCW: E wall, N, W, S
WN = ak.walls(RING)[1]


def roof_z(x):
    return EAVE + (RIDGE - EAVE) * (1 - abs(x - 1.64) / 15.35)


def seg(K, w, u0, u1, z0, z1):
    if u1 > u0:
        w.quad(K, "lo", DARK if BAY[0] <= u0 and u1 <= BAY[1] else SIDING, u0, u1, z0, z1)


def ent_cam(u, du=0.0, out=11.0):
    return ((WN.p(u + du, out, 1.7), WN.p(u, 0, 1.6), 24.0), (1024, 640))


CAMERAS = {
    "ent_north": ent_cam(17.0, 2.5),          # main entrance: bay, overhead door, east man door
    "ent_north_w": ent_cam(22.0, 1.5, 9.0),   # west man door
}
_c = WN.p(14.5, 0, 0)            # [seen sv Jun 2024] bay centre; pano A9sjjczHvqE7KHnRdNqIoQ (McCaig St, Jun 2024) looks h215 at it from ~220 m (110 m guess rendered 2.3x too large; ~220 m fits)
_k = 220 / (math.sin(math.radians(35)) ** 2 + math.cos(math.radians(35)) ** 2) ** 0.5
VIEWS = {   # poses of the viewed (not committed) street panoramas
    "nw": (((-45.9, 85.4, 3.6), (-17.2, 44.4, 3.6), 67.2), (1000, 600)),   # centroid frame [old build]
    # pano position estimated from heading + distance (no lat/lon read); vfov 15 deg
    "sv_ent": ak.sv_cam(_c[0] + _k * math.sin(math.radians(35)), _c[1] + _k * math.cos(math.radians(35)), 1.8, 215, 0, 15, (1463, 674)),
}


def build():
    K = ak.Kit()
    K.tint[SIDING] = TAN
    K.tint[ROOF] = (0.62, 0.68, 0.74)   # mid blue-grey: dark slate in sv Jun 2024 at low angle, light in aerial [sat]; compromise
    w = ak.walls(RING)
    ak.pitched(K, RING, EAVE, RIDGE - EAVE, ROOF, end=SIDING)   # ridge along a -> b = east wall, N-S [seen sv Jun 2024]
    for i in (0, 2, 3):                                         # E, W, S: plain [inferred; trees and works block the view]
        w[i].quad(K, "lo", SIDING, 0, w[i].L, 0, EAVE)
    x = 0.0
    for a, b, h in sorted([(*GARAGE, 3.2)] + [(a, b, 2.15) for a, b in MAN]):
        seg(K, WN, x, a, 0, EAVE)
        seg(K, WN, a, b, h, EAVE)                               # wall above the door hole
        x = b
    seg(K, WN, x, WN.L, 0, EAVE)
    ak.band(K, WN, EAVE - 0.3, EAVE, 0.06, TRIM, 0, WN.L)       # dark eave trim [seen]
    WN.box(K, "hi", ROOF, LAMP[0], LAMP[1], 3.75, 4.0, 0, 0.4)  # lamp [seen]
    # OSM has no entrance node on GS; doors are [seen] in street panoramas (view-only)
    ak.entrance(K, WN, *GARAGE, z=0.0, doors=1, leaf=2.8, head=3.2, top=3.2, recess=0.1,
                glass=DOORW, frame=DOORW, wall=DARK, stone=DARK)
    for a, b in MAN:
        ak.entrance(K, WN, a, b, z=0.0, doors=1, leaf=0.82, head=2.15, top=2.15, recess=0.1,
                    glass=(ROOF, (0.18, 0.18, 0.2)), frame=TRIM, wall=DARK, stone=DARK)
    # two ridge units [sat] and a round roof vent near the south-east [sat]
    ak.prism(K, mk.rect(1.6, 0.9, 0.7, 2.2), roof_z(1.25) - 0.05, RIDGE + 0.35, MECH, MECH, tag="hi")
    ak.cylinder(K, (5.8, -25.8), 0.45, roof_z(5.35) - 0.05, roof_z(5.8) + 0.9, MECH, top=MECH, n=8, tag="hi")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="General Services Building", storeys=1,
                  notes="Gable metal shed; plan outline 30.7 x 45.5 m, not geo-registered. "
                  "East, south and west walls are plain (hardly visible in imagery).")


if __name__ == "__main__":
    main()
