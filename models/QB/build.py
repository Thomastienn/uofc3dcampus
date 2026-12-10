"""QB (Quarantine Barn, Spy Hill) on archkit (models/_tools/REMODEL.md). Sources: refpack/REFS.md, refs/SOURCES.md.

Footprint: the OSM way/307470165 rectangle is skewed and 1.8 m off the aerial, so the main barn is the
aerial rectangle X0..X1 x Y0..Y1 [seen] (old build's choice); the lean-to is from the plan [plan, aerial].
Entrances (no OSM entrance nodes: osm_doors.py QB lists none; Overpass unavailable):
  - two overhead doors in the east gable, 4.8 x 3.9 m, 4 panes each [seen, UC Geospatial panos]
  - white side door on the east face of the south-east lean-to, small window in its upper leaf [seen sv 2026-06]
Door look [seen sv 2026-06]: white sectional leaves with 4 panel seams, dark brown jamb posts and gable corner posts,
dark wall lights above each door, white louvre vents, white wall box and 2-pane window on the lean-to.
[inferred]: west gable, south face, heights, exact light/box/window positions (no photo of those faces).
Heights: eave 4.5, ridge 6.8, scaled off the 18.4 m east gable [seen, approx]. No LiDAR run.
Run inside Blender: import runpy; runpy.run_path("/abs/models/QB/build.py")["main"]()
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
    "ent_east": (((30.0, -2.0, 1.7), (15.7, 1.5, 1.8), 24.0), (1024, 640)),
    "ent_leanto": (((24.0, -13.5, 1.7), (14.6, -9.5, 1.2), 24.0), (1024, 640)),
}
VIEWS = {   # Street View UC Geospatial Jun 2026, view-only: ak.sv_cam(x, y, 2.5, heading, tilt - 90, vfov, (1280, 800))
    "sv_east": ak.sv_cam(29.7, -4.9, 2.5, 270, 0, 80, (1280, 800)),
    "sv_leanto": ak.sv_cam(29.0, -15.1, 2.5, 300, 0, 80, (1280, 800)),
}
LO_MERGE = {"cf_trim_white": "cf_metal_white", "cf_glass_dark": "cf_ribbed_silver"}

X0, X1, Y0, Y1 = -15.9, 15.7, -8.0, 10.4    # main barn: OSM width, roof depth from the aerial [seen]
EAVE, RIDGE = 4.5, 6.8                      # scaled off the 18.4 m east gable [seen, approx]
PORCH = (7.0, 14.6, -11.0, -8.0)            # south-east lean-to [plan, aerial]
LOW, HIGH = 2.9, 3.5                        # lean-to wall heights, roof falling away from the barn [seen]
WALL, ROOF, TRIM, GL = "cf_ribbed_silver", "cf_metal_white", "cf_trim_white", "cf_glass_dark"
WALL_T = (0.97, 0.93, 0.76)                 # khaki ribbed steel [seen sv 2026-06]
BROWN = "cf_metal_dark"                     # tinted dark brown: jamb and corner posts, wall lights [seen sv 2026-06]
BROWN_T = (0.45, 0.28, 0.2)
OVERHANG = 0.35
WE = EAVE - 0.1                             # wall top, under the roof skin


def build():
    K = ak.Kit()
    K.tint[WALL] = WALL_T
    K.tint[BROWN] = BROWN_T
    s, e, n, w = ak.walls(mk.rect((X0 + X1) / 2, (Y0 + Y1) / 2, X1 - X0, Y1 - Y0))
    # roof: eaves overhang north/south, gable planes flush with the end walls
    half = (Y1 - Y0) / 2
    slope = (RIDGE - EAVE) / half
    ak.pitched(K, [(X0, Y0 - OVERHANG), (X1, Y0 - OVERHANG), (X1, Y1 + OVERHANG), (X0, Y1 + OVERHANG)],
               EAVE - slope * OVERHANG, slope * (half + OVERHANG), ROOF, end=WALL)
    s.quad(K, "lo", WALL, 0, s.L, 0, WE)
    w.quad(K, "lo", WALL, 0, w.L, 0, WE)                  # west gable: plain [inferred]
    # north face: row of 13 small high windows [seen]
    wins = [(1.3 + i * (n.L - 2.6) / 13 + 0.5, 1.3 + i * (n.L - 2.6) / 13 + 1.7, 2.9, 3.8) for i in range(13)]
    ak.punched(K, n, 0, WE, WALL, wins, GL, depth=0.1, mullion=0.0, frame=TRIM, sill=TRIM)
    # east gable: two overhead doors, four vents under the ridge [seen]
    cur = 0.0
    for a, b in ((1.3, 6.1), (12.2, 17.0)):
        e.quad(K, "lo", WALL, cur, a, 0, WE)
        e.quad(K, "lo", WALL, a, b, 3.9, WE)
        cur = b
        ak.entrance(K, e, a, b, z=0.0, doors=1, leaf=b - a - 0.3, head=3.9, top=3.9, recess=0.15, glass=ROOF,
                    frame=ROOF, wall=WALL)                # white sectional leaf [seen sv 2026-06]
        for p0, p1 in ((a - 0.22, a - 0.04), (b + 0.04, b + 0.22)):   # brown jamb posts [seen sv 2026-06]
            e.box(K, "md", BROWN, p0, p1, 0, 3.9, 0.0, 0.08)
        for zz in (0.95, 1.9, 2.85, 3.65):                  # sectional panel seams [seen sv 2026-06]
            e.box(K, "hi", ROOF, a + 0.1, b - 0.1, zz, zz + 0.05, -0.15, -0.11, back=True)
        lu = a + (2.6 if a < 6 else 2.4)                    # wall light above the door [seen sv 2026-06]
        e.box(K, "hi", BROWN, lu, lu + 0.25, 4.25, 4.55, 0.0, 0.3)
        pw = (b - a - 0.5) / 4                              # 4 panes per door
        for i in range(4):
            e.quad(K, "md", GL, a + 0.25 + i * pw + 0.17, a + 0.25 + (i + 1) * pw - 0.17, 3.2, 3.5, o=-0.12)
    e.quad(K, "lo", WALL, cur, e.L, 0, WE)
    for p0, p1 in ((0.0, 0.2), (e.L - 0.2, e.L)):           # gable corner posts [seen sv 2026-06]
        e.box(K, "md", BROWN, p0, p1, 0, WE, 0.0, 0.08)
    for i in range(4):                                      # white louvre vents, taller than wide [seen sv 2026-06]
        u = e.L / 2 - 1.55 + 0.85 * i
        e.box(K, "hi", ROOF, u, u + 0.4, 5.25, 5.95, 0.0, 0.05)
    # lean-to against the south wall, door on its east face [seen]
    x0, x1, y0, y1 = PORCH
    ls, le, ln, lw = ak.walls(mk.rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0))
    le.quad(K, "lo", WALL, 0, 0.9, 0, 2.25)
    le.quad(K, "lo", WALL, 1.9, le.L, 0, 2.25)
    for W, t0, t1, z0 in ((le, LOW, HIGH, 2.25), (lw, HIGH, LOW, 0.0)):
        K.face("lo", WALL, [W.p(u, 0, z) for u, z in ((0, z0), (W.L, z0), (W.L, t1), (0, t0))], (*W.n, 0))
    ak.entrance(K, le, 0.9, 1.9, z=0.0, doors=1, leaf=0.8, head=2.25, top=2.25, recess=0.1, glass=ROOF,
                frame=TRIM, wall=WALL)
    le.quad(K, "md", GL, 1.2, 1.5, 1.5, 1.8, o=-0.12)       # small window in the upper leaf [seen sv 2026-06]
    le.box(K, "hi", TRIM, 2.2, 2.7, 0.0, 0.55, 0.0, 0.25)   # white wall box beside the door [seen sv 2026-06]
    ak.punched(K, ls, 0, LOW, WALL, [(ls.L - 1.7, ls.L - 0.6, 1.8, 2.5)], GL, depth=0.1, mullion=0.55,
               frame=TRIM, sill=TRIM)                       # 2-pane window, position approx [seen sv_leanto, inferred u]
    K.face("lo", ROOF, [(x0 - 0.25, y0 - 0.3, LOW + 0.05), (x1 + 0.25, y0 - 0.3, LOW + 0.05),
                        (x1 + 0.25, y1, HIGH + 0.15), (x0 - 0.25, y1, HIGH + 0.15)], (0, 0, 1))
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Quarantine Barn",
                  notes="Spy Hill campus. No free-licence photo; massing from view-only panoramas and aerial. "
                        "West and south faces and all heights are approximate. The yard pens are not modelled.")


if __name__ == "__main__":
    main()
