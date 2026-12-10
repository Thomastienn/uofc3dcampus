"""GA (Spy Hill garage) exterior on archkit (models/_tools/REMODEL.md). Sources: refpack/REFS.md.

Small gable garage, ridge east-west, two overhead doors in the west gable. No OSM entrance node
(osm_doors.py lists none, Overpass blocked), no free photo. Not geo-registered beyond OSM way/307470167.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/GA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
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
REFS = 0
CAMERAS = {
    "ent_W": (((-14.0, 0.5, 1.7), (-4.5, 0.0, 1.5), 24.0), (1024, 640)),     # west gable, both doors
}
VIEWS = {}
LO_MERGE = {}                       # lo uses wall, roof, door panel: 3 already

# -------------------------------------------------------------------- BUILD ----
EAVE, RIDGE = 3.0, 4.0              # [lidar] roof peak 4.0 m, slope mean 3.5 m above ground; old build 3.4/4.9 [seen, scaled]
OVER = 0.45                         # eave overhang [seen]
DOOR_W, DOOR_H = 2.7, 2.5           # overhead doors [seen, scaled to the LiDAR eave]
DOORS_U = (1.33, 4.73)              # west gable u (south to north) of the door starts [seen]
SIDING, ROOF = (0.90, 0.85, 0.69), (0.60, 0.56, 0.50)


def build():
    K = ak.Kit()
    K.tint["cf_stucco"] = SIDING                       # tan siding [seen]
    K.tint["cf_roof_grey"] = ROOF                      # grey-brown shingles [seen]
    ring = mk.ring(O["osm_footprint"])
    w = ak.walls(ring)
    for i in (0, 1, 2):                                # N eave, E gable, S eave: plain [inferred]
        w[i].quad(K, "lo", "cf_stucco", 0, w[i].L, 0, EAVE)
    g = w[3]
    ends = [0.0] + [x for u in DOORS_U for x in (u, u + DOOR_W)] + [g.L]
    for a, b in ((ends[0], ends[1]), (ends[2], ends[3]), (ends[4], ends[5])):
        g.quad(K, "lo", "cf_stucco", a, b, 0, EAVE)
    for u in DOORS_U:
        g.quad(K, "lo", "cf_stucco", u, u + DOOR_W, DOOR_H, EAVE)
        ak.entrance(K, g, u, u + DOOR_W, z=0.0, doors=1, leaf=DOOR_W - 0.2, head=DOOR_H, top=DOOR_H, recess=0.08,
                    glass="cf_metal_white", frame="cf_metal_white", wall="cf_metal_white", stone="cf_metal_white")
        for i in range(1, 5):                           # sectional panel seams
            z = DOOR_H * i / 5
            g.box(K, "hi", "cf_trim_dark", u, u + DOOR_W, z - 0.015, z + 0.015, -0.08, -0.05)
        a = u + DOOR_W / 2 - 0.275                      # one small window per door [seen]
        g.box(K, "hi", "cf_glass_dark", a, a + 0.55, DOOR_H * 0.63, DOOR_H * 0.77, -0.08, -0.04)
    g.box(K, "hi", "cf_ribbed_silver", g.L / 2 - 0.22, g.L / 2 + 0.22, 3.2, 3.6, 0.0, 0.06)   # gable vent [seen]
    a, b, c, d = ring[3], ring[2], ring[1], ring[0]    # SW, SE, NE, NW: ridge runs west to east
    nx, ny = w[0].n
    push = lambda p, s: (p[0] + nx * s, p[1] + ny * s)
    ak.pitched(K, [push(a, -OVER), push(b, -OVER), push(c, OVER), push(d, OVER)], EAVE, RIDGE - EAVE,
               "cf_roof_grey", end="cf_stucco")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, name="Spy Hill Garage",
                  storeys=1,
                  notes="Spy Hill campus, not geo-registered. No free-licence photo; massing from view-only panoramas, "
                        "aerial and LiDAR. North, east and south faces are plain [inferred]. No OSM entrance node.")


if __name__ == "__main__":
    main()
