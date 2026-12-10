"""GR (Grounds Building) exterior, archkit remodel. Sources, tags ([seen] [lidar] [plan] [inferred])
and gaps: refpack/REFS.md. Single storey of cream concrete block under a deep brown fascia.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/GR/build.py")["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of OSM way/271935828,
z = 0 = ground at the building (main entrance). Walls follow the floor-plan outline squared
[plan]; the roof slab follows the OSM roof outline, so it overhangs the walls [osm, seen].
Entrance: the glazed vestibule on the south face of the front wing (x 10.2-13.3). OSM has no
entrance node on this building (osm_doors.py lists none); position and look are [seen] from
Street View 2021-04 (TCMO4oKOAY..., J4G3AGlPI7...): double door [leaf count inferred], transom bar, brown frames.
Second entrances: flush brown single steel doors, front wing x 1.4-2.6 and west wing u 8.0-9.2 [seen sv 2021-04, 2026-07].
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
REFS = 0                         # committable photos in refs/ (all view-only)
LO_MERGE = {"cf_metal_white": "cf_precast_cream", "cf_mullion_bronze": "cf_glass_dark",
            "cf_rooftop_mech": "cf_roof_grey"}

BLOCK, GLASS, BRONZE, WHITE = "cf_precast_cream", "cf_glass_dark", "cf_mullion_bronze", "cf_metal_white"
ROOFM, MECH = "cf_roof_grey", "cf_rooftop_mech"
T_BLOCK = (0.83, 0.80, 0.74)        # cream concrete block (212,205,188) [seen]
T_EAST = (0.89, 0.88, 0.84)         # east end reads whiter [seen]
T_PIER = (0.77, 0.75, 0.71)         # piers a shade darker [seen]

BASE = -0.05
SOFFIT, TOP = 3.25, 3.85            # [lidar] surface minus terrain 3.8-3.9 on the main roof
NE_SOFFIT, NE_TOP = 2.7, 3.2        # [lidar] 3.15-3.2 on the north-east block
CLERE = (2.6, 3.2)                  # clerestory under the fascia [seen, ~0.3 m]
DEPTH = 0.15

# walls (floor-plan outline, squared) CCW from the south-west corner [plan]
WALLS = [(-29.5, -9.5), (-14.8, -9.5), (-14.8, -13.1), (18.4, -13.1), (18.4, 1.9),
         (-14.5, 1.9), (-14.5, 37.9), (-29.5, 37.9)]
# OSM roof outline without the vestibule bump and the lower north-east block [osm]
ROOF = [(-30.2, -10.6), (-15.4, -10.6), (-15.4, -13.9), (19.2, -13.9), (19.2, 2.5),
        (-13.75, 2.5), (-13.7, 38.6), (-30.2, 38.6)]
NE_WALLS = [(6.4, 1.9), (18.4, 1.9), (18.4, 10.35), (6.4, 10.35)]
NE_ROOF = [(6.3, 2.5), (18.5, 2.5), (18.5, 10.45), (6.3, 10.45)]
VEST = [(10.2, -15.7), (13.3, -15.7), (13.3, -13.1), (10.2, -13.1)]
VEST_ROOF = [(9.5, -16.1), (14.3, -16.1), (14.3, -13.0), (9.5, -13.0)]

CAMERAS = {"ent_south": (((13.5, -26.0, 1.7), (11.75, -15.7, 1.6), 24.0), (1024, 640))}
# view-only Street View matches [seen sv 2021-04]: pano TCMO4oKOAY (x 8.5, y -34.6) h10 vfov30; pano 8q5r_7Ti6k h12 vfov30
VIEWS = {"sv_entS_zoom": ak.sv_cam(8.54, -34.64, 2.5, 10, 0, 30, (940, 393)),
         "sv_S_door_mid": ak.sv_cam(-1.16, -34.5, 2.5, 12, 0, 30, (940, 393))}


def roof_slab(K, ring, z0, z1, tint=None):
    """Brown fascia slab with its soffit and a grey membrane top."""
    ak.prism(K, ring, z0, z1, BRONZE, None)
    K.poly("lo", BRONZE, ring, z0, up=False)
    with K.tinted(tint or (1, 1, 1)):
        K.poly("lo", ROOFM, ring, z1)


def clerestory(u0, u1, posts):
    """Openings under the fascia, cut by the brown roof-beam ends at `posts` (u)."""
    ops, a = [], u0
    for p in sorted(posts) + [None]:
        b = u1 if p is None else p - 0.17
        if b - a > 0.1:
            ops.append((a, b, *CLERE))
        if p is not None:
            a = p + 0.17
    return ops


def beam_ends(K, w, posts):
    for p in posts:
        w.box(K, "md", BRONZE, p - 0.17, p + 0.17, 2.5, SOFFIT, 0, 0.35)


def door(u0, u1, h):
    """White sectional overhead door: an opening from the ground in white metal."""
    return (u0, u1, 0.0, h, WHITE)


def lights(K, w, u0, u1):
    """Row of four small lights in the door."""
    step = (u1 - u0) / 4
    for i in range(4):
        w.quad(K, "hi", GLASS, u0 + i * step + 0.2, u0 + (i + 1) * step - 0.2, 1.75, 2.0, -DEPTH + 0.01)


def brown_door(K, w, u0, u1):
    """Flush single brown steel door, no glazing, no transom, no canopy, no steps [seen sv 2021-04, 2026-07]."""
    ak.entrance(K, w, u0, u1, z=0.0, doors=1, leaf=0.95, head=2.1, top=2.15, recess=0.1,
                glass=BRONZE, frame=BRONZE, wall=BLOCK, stone=BLOCK)


def wall(K, w, ops, tint=T_BLOCK, sill=None):
    with K.tinted(tint):
        ak.punched(K, w, BASE, SOFFIT, BLOCK, ops, GLASS, DEPTH, 0.0, BRONZE, sill)


def build():
    K = ak.Kit()
    south_w, notch, south, east, court_n, court_e, north, west = ak.walls(mk.ring(WALLS))

    # west face (u runs north to south): block piers ~5 m, beam ends, clerestory, two north overhead doors [seen]
    u = lambda y: 37.9 - y  # noqa: E731
    posts = [-8.3, -3.2, 1.9, 7.0, 12.1, 17.2]
    d1, d2 = (u(32.4), u(29.2)), (u(27.5), u(23.7))
    wall(K, west, clerestory(u(23.0), u(-9.5) - 0.02, [u(y) for y in posts]) + [door(*d1, 3.0), door(*d2, 3.0)])
    lights(K, west, *d1)
    lights(K, west, *d2)
    with K.tinted(T_PIER):
        ak.piers(K, west, [u(y) for y in posts + [23.1, 28.2, 33.1]], 0.18, BASE, 2.5, 0.1, BLOCK)
        ak.piers(K, west, [u(y) for y in (23.1, 28.2, 33.1)], 0.18, 2.5, SOFFIT - 0.01, 0.1, BLOCK)
    beam_ends(K, west, [u(y) for y in posts])

    # pierced-block screen wall closing the notch south of the west wing [seen]
    ring = mk.ring(mk.rect(-29.64, -11.3, 0.18, 3.6, 0))
    scr = ak.walls(ring)
    sw = [w for w in scr if w.n[0] < -0.9][0]
    holes = [(0.14 + i * 0.43, 0.38 + i * 0.43, 0.22 + j * 0.46, 0.48 + j * 0.46) for i in range(8) for j in range(5)]
    ak.punched(K, sw, BASE, 2.55, BLOCK, holes, GLASS, 0.05)
    for w in scr:
        if w is not sw:
            w.quad(K, "lo", BLOCK, 0, w.L, BASE, 2.55)
    K.poly("lo", BLOCK, ring, 2.55)

    # south face of the west wing: one overhead door, clerestory west of it; east of it behind trees, plain [seen]
    d = (3.7, 7.1)
    bd = (8.0, 9.2)                                      # brown single door east of it [seen sv 2026-07]
    wall(K, south_w, clerestory(0.1, 3.5, [1.8]) + [door(*d, 2.8), (*bd, 0.0, 2.15, BLOCK)])
    brown_door(K, south_w, *bd)
    lights(K, south_w, *d)
    beam_ends(K, south_w, [1.8])

    # south face of the front wing (u from x = -14.8) [seen]
    u = lambda x: x + 14.8  # noqa: E731
    cps = [u(x) for x in (-10.0, -5.0, 0.0, 5.0)]
    ops = clerestory(0.2, u(9.4), cps) + clerestory(u(14.4), u(18.2), [])
    for x, wd in ((-0.8, 0.8), (3.2, 0.45), (4.15, 0.45), (5.1, 0.45), (8.1, 0.45), (8.95, 0.45), (16.0, 0.45)):
        ops.append((u(x - wd / 2), u(x + wd / 2), 1.0, 2.4))
    ops.append((u(1.4), u(2.6), 0.0, 2.15, BLOCK))        # hole for the single brown steel door [seen sv 2021-04]
    wall(K, south, ops, sill=BRONZE)
    brown_door(K, south, u(1.4), u(2.6))
    beam_ends(K, south, cps)
    for x, z0 in ((2.0, 2.2), (7.3, 2.0), (14.9, 2.0)):  # wall air conditioners (first one above the door) [seen sv]
        south.box(K, "hi", WHITE, u(x - 0.3), u(x + 0.3), z0, z0 + 0.4, 0, 0.3)

    # east end (u from y = -13.1): tall windows; north of y = -4 trees hide the wall [seen]
    u = lambda y: y + 13.1  # noqa: E731
    wall(K, east, [(u(y - w / 2), u(y + w / 2), 0.9, 2.5) for y, w in ((-11.55, 1.0), (-7.4, 0.9), (-5.25, 0.8))],
         T_EAST, BRONZE)

    # courtyard faces and the north end: no panorama sees them, plain [inferred]
    for w in (notch, court_n, court_e, north):
        w.quad(K, "lo", BLOCK, 0, w.L, BASE, SOFFIT)

    roof_slab(K, mk.ring(ROOF), SOFFIT, TOP)

    # lower north-east block: not visible from any panorama [inferred]
    for w in ak.walls(mk.ring(NE_WALLS))[1:]:
        w.quad(K, "lo", BLOCK, 0, w.L, BASE, NE_SOFFIT)
    roof_slab(K, mk.ring(NE_ROOF), NE_SOFFIT, NE_TOP, (0.72, 0.72, 0.74))

    # entrance vestibule: glazed box, bronze frames, double door under its own flat roof [seen]
    v = ak.walls(mk.ring(VEST))
    for w in (v[1], v[3]):
        ak.curtain(K, w, BASE, 2.75, GLASS, BRONZE, mullion=0.87, bar=(0.1, 0.06))
    ak.entrance(K, v[0], 0.0, v[0].L, z=0.0, doors=2, leaf=0.9, head=2.15, top=2.75, recess=0.2,
                glass=GLASS, frame=BRONZE, wall=BRONZE, stone=BLOCK)
    roof_slab(K, mk.ring(VEST_ROOF), 2.75, 3.2)
    for x in (9.7, 14.1):                                # thin square brown posts at the canopy corners [seen sv, partly hidden]
        ak.prism(K, mk.rect(x, -15.95, 0.12, 0.12, 0), BASE, 2.75, BRONZE, None)

    # roof units (aerial positions, [lidar] heights 0.45-0.7 m)
    for x, y, w, d, h in ((-16.5, -2.2, 0.9, 0.9, 0.7), (-10.0, -2.8, 0.7, 0.7, 0.45), (0.6, -3.0, 1.0, 0.8, 0.55),
                          (9.0, -2.6, 1.1, 0.9, 0.6), (9.8, -8.9, 1.4, 0.9, 0.6), (-27.0, 7.4, 0.9, 0.9, 0.6),
                          (-27.6, 21.0, 0.7, 0.7, 0.4), (-22.7, 26.0, 0.5, 0.5, 0.4)):
        ak.prism(K, mk.rect(x, y, w, d, 0), TOP, TOP + h, MECH, MECH, tag="hi")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Grounds Building", storeys=1,
                  notes="entrance node not in OSM; vestibule position [seen]")


if __name__ == "__main__":
    main()
