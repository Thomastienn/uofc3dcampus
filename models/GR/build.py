"""GR (Grounds Building) exterior, archkit remodel. Sources, tags ([seen] [lidar] [plan] [inferred])
and gaps: refpack/REFS.md. Single storey of cream painted block (stacked joints) under a deep brown fascia.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/GR/build.py")["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of OSM way/271935828,
z = 0 = ground at the building (main entrance). Walls follow the floor-plan outline squared
[plan]; the roof slab follows the OSM roof outline, so it overhangs the walls [osm, seen].
Entrance: the vestibule on the south face of the front wing (x 10.2-13.3): glazed front with ONE door between fixed panes and
a transom, pierced-block west side, block east side with two slot windows, flat canopy on thin posts. OSM has no entrance node
on this building (osm_doors.py lists none); position and look are [seen] from Street View 2021-04 (TCMO4oKOAY..., J4G3AGlPI7...).
Second entrances: flush single steel doors, front wing x -0.2-1.0 (light brown) and west wing u 8.0-9.2 (brown) [seen sv 2021-04, 2026-07].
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
REFS = 0                         # committable photos in refs/ (all view-only)
LO_MERGE = {"cf_mullion_bronze": "cf_glass_dark", "cf_rooftop_mech": "cf_roof_white"}

# PAINT is plain off-white: tinted it gives the painted block, the brown fascia and timber, and the white doors
PAINT, GLASS, BRONZE = "cf_trim_white", "cf_glass_dark", "cf_mullion_bronze"
ROOFM, MECH = "cf_roof_white", "cf_rooftop_mech"
T_BLOCK = (1.0, 0.98, 0.92)         # cream painted block, sun 239,234,220 [seen sv_W_face 2026-07]
T_JOINT = (0.84, 0.80, 0.71)        # block joints [seen sv_W_face 2026-07]
T_FASCIA = (0.51, 0.43, 0.38)      # fascia and beam ends, sun 146,126,113, shade about 80,62,60 [seen sv 2026-07, 2021-04]
T_STRIP = (0.64, 0.53, 0.42)        # brown strip in the wall at each beam [seen sv_W_face 2026-07]
T_CANOPY = (0.60, 0.52, 0.44)       # weathered brown entrance canopy [seen sv_entS_zoom 2021-04]
T_DOOR = (0.63, 0.53, 0.45)         # light brown flush door on the south face [seen sv_S_door_mid 2021-04]
T_ROOF = (0.77, 0.79, 0.77)         # cool pale grey 170,182,174 [seen sat 2024-08]

BASE = -0.05
SOFFIT, TOP = 3.25, 3.85            # [lidar] surface minus terrain 3.8-3.9 on the main roof
NE_SOFFIT, NE_TOP = 2.7, 3.2        # [lidar] 3.15-3.2 on the north-east block
CLERE = (2.76, 3.22)                # clerestory under the fascia [seen sv_W_face 2026-07]
DEPTH = 0.15
BLOCK_L, BLOCK_H = 0.4, 0.2         # block face, stacked joints [seen sv_W_face 2026-07]

# walls (floor-plan outline, squared) CCW from the south-west corner [plan]
WALLS = [(-29.5, -9.5), (-14.8, -9.5), (-14.8, -13.1), (18.4, -13.1), (18.4, 1.9),
         (-14.5, 1.9), (-14.5, 37.9), (-29.5, 37.9)]
# OSM roof outline without the vestibule bump and the lower north-east block [osm]
ROOF = [(-30.2, -10.6), (-15.4, -10.6), (-15.4, -13.9), (19.2, -13.9), (19.2, 2.5),
        (-13.75, 2.5), (-13.7, 38.6), (-30.2, 38.6)]
NE_WALLS = [(6.4, 1.9), (18.4, 1.9), (18.4, 10.35), (6.4, 10.35)]
NE_ROOF = [(6.3, 2.5), (18.5, 2.5), (18.5, 10.45), (6.3, 10.45)]
VEST = [(10.2, -15.7), (13.3, -15.7), (13.3, -13.1), (10.2, -13.1)]
VEST_ROOF = [(9.6, -16.1), (14.2, -16.1), (14.2, -13.05), (9.6, -13.05)]
VEST_TOP = 2.45
# ponding stains on the roof (x, y, half w, half h) [seen sat 2024-08]
STAINS = [(-23.5, 35.0, 3.4, 2.4), (-18.0, 28.2, 2.2, 1.8), (-22.0, 21.3, 2.0, 1.5), (-17.0, 21.7, 1.3, 1.6),
          (-28.9, 11.5, 0.9, 1.2), (-26.0, 7.8, 1.1, 1.7), (-21.5, 8.1, 2.1, 1.1), (-17.0, 8.0, 1.6, 1.5),
          (-28.3, 4.4, 1.9, 2.2), (-23.7, 4.6, 1.8, 2.1), (-18.0, 4.3, 1.6, 2.0), (-23.8, -1.0, 2.5, 2.3),
          (-11.6, -2.0, 3.0, 2.6), (-6.4, -1.0, 2.0, 2.2), (-1.4, -2.0, 2.0, 2.6), (4.0, -2.4, 1.4, 1.2),
          (8.7, -3.0, 2.2, 1.9), (-9.0, -8.5, 4.4, 1.9), (-1.4, -9.6, 2.5, 2.7), (3.6, -9.5, 1.9, 2.5),
          (9.0, -11.7, 1.5, 0.9), (14.4, -9.7, 2.1, 1.6)]

CAMERAS = {"ent_south": (((13.5, -26.0, 1.7), (11.75, -15.7, 1.6), 24.0), (1024, 640))}
# view-only Street View matches [seen sv 2021-04]: pano TCMO4oKOAY (x 8.5, y -34.6) h10 vfov30; pano 8q5r_7Ti6k h12 vfov30
VIEWS = {"sv_entS_zoom": ak.sv_cam(8.54, -34.64, 0.9, 10, 0, 30, (940, 393)),
         "sv_S_door_mid": ak.sv_cam(-1.16, -34.5, 0.9, 12, 0, 30, (940, 393)),
         # pano bTzUM2CZ (W face) and Zsd9FOHW (W doors), 2026-07, h90 vfov60
         "sv_W_face": ak.sv_cam(-40.77, 9.8, 2.5, 90, 0, 60, (940, 393)),
         "sv_W_north": ak.sv_cam(-43.93, 27.35, 2.5, 90, 0, 60, (940, 393)),
         "top": (((-5.5, 13.0, 1000.0), (-5.5, 13.001, 0.0), 400.0), (900, 900))}


def roof_slab(K, ring, z0, z1, side=T_FASCIA):
    """Brown fascia slab with its soffit and a grey membrane top."""
    with K.tinted(side):
        ak.prism(K, ring, z0, z1, PAINT, None)
        K.poly("lo", PAINT, ring, z0, up=False)
    with K.tinted(T_ROOF):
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
    """Brown beam ends in the clerestory, a small bracket below and the thin brown strip down the wall [seen sv_W_face 2026-07]."""
    for p in posts:
        with K.tinted(T_FASCIA):
            w.box(K, "md", PAINT, p - 0.17, p + 0.17, CLERE[0] - 0.05, SOFFIT, 0, 0.45)
            w.box(K, "hi", PAINT, p - 0.07, p + 0.07, 2.42, CLERE[0] - 0.05, 0, 0.14)
        with K.tinted(T_STRIP):
            w.box(K, "md", PAINT, p - 0.03, p + 0.03, BASE, 2.42, 0, 0.02)


def door(u0, u1, h):
    """White sectional overhead door: an opening from the ground in white metal."""
    return (u0, u1, 0.0, h, PAINT)


def door_parts(K, w, u0, u1, h):
    """Three dark lights at about half height, section joints and the brown trim [seen sv_W_north 2026-07]."""
    w.quad(K, "md", PAINT, u0, u1, 0.0, h, -DEPTH + 0.01)            # whiter than the wall
    for f in (0.13, 0.42, 0.71):
        a = u0 + f * (u1 - u0)
        w.quad(K, "md", GLASS, a, a + 0.17 * (u1 - u0), 1.39, 1.64, -DEPTH + 0.03)
    with K.tinted((0.82, 0.82, 0.82)):
        for i in range(1, 5):
            w.quad(K, "hi", PAINT, u0, u1, i * h / 5 - 0.008, i * h / 5 + 0.008, -DEPTH + 0.02)
    with K.tinted(T_STRIP):
        for a, b, z0, z1 in ((u0 - 0.08, u0, 0.0, h), (u1, u1 + 0.08, 0.0, h), (u0 - 0.08, u1 + 0.08, h, h + 0.08)):
            w.box(K, "md", PAINT, a, b, z0, z1, 0, 0.03)


def flush_door(K, w, u0, u1, leaf, frame):
    """Flush single steel door, no glazing, no transom, no canopy, no steps [seen sv 2021-04, 2026-07]."""
    ak.entrance(K, w, u0, u1, z=0.0, doors=1, leaf=0.95, head=2.1, top=2.15, recess=0.1,
                glass=leaf, frame=frame, wall=(PAINT, T_BLOCK), stone=(PAINT, T_JOINT))


def free(a, b, cuts):
    """a..b without the (c0, c1) cuts."""
    out = []
    for c0, c1 in sorted(cuts):
        if c0 > a:
            out.append((a, min(c0, b)))
        a = max(a, c1)
    return [(p, q) for p, q in out + [(a, b)] if q - p > 0.03]


def joints(K, w, u0, u1, z1, holes=()):
    """Stacked joints of the block wall: thin darker lines, close up only."""
    with K.tinted(T_JOINT):
        for i in range(1, int((u1 - u0) / BLOCK_L) + 1):
            u = u0 + i * BLOCK_L
            for a, b in free(0.0, z1, [(o[2], o[3]) for o in holes if o[0] - 0.02 < u < o[1] + 0.02]):
                w.quad(K, "hi", PAINT, u - 0.008, u + 0.008, a, b, 0.008)
        for j in range(1, int(z1 / BLOCK_H) + 1):
            z = j * BLOCK_H
            for a, b in free(u0, u1, [(o[0], o[1]) for o in holes if o[2] - 0.02 < z < o[3] + 0.02]):
                w.quad(K, "hi", PAINT, a, b, z - 0.008, z + 0.008, 0.011)


def wall(K, w, low=(), clere=(), u0=0.0, u1=None):
    """Block wall with the openings `low` in it and the clerestory row on top. One stretch per opening, so the far
    tier keeps them apart."""
    u1 = w.L if u1 is None else u1
    z1 = CLERE[0] - 0.05 if clere else SOFFIT
    low = sorted(low)
    ends = [u0] + [(a[1] + b[0]) / 2 for a, b in zip(low, low[1:])] + [u1]
    with K.tinted(T_BLOCK):
        for i, (a, b) in enumerate(zip(ends, ends[1:])):
            ak.punched(K, w, BASE, z1, PAINT, low[i:i + 1], GLASS, DEPTH, 0.0, BRONZE, BRONZE, u0=a, u1=b)
        if clere:
            ak.punched(K, w, z1, SOFFIT, PAINT, clere, GLASS, DEPTH, 1.57, BRONZE, BRONZE, u0=u0, u1=u1)
    joints(K, w, u0, u1, z1, low)


def screen(K, w, z1, nx, nz):
    """Pierced block screen [seen]."""
    du, dz = w.L / nx, (z1 - BASE) / nz
    holes = [((i + 0.2) * du, (i + 0.8) * du, BASE + (j + 0.2) * dz, BASE + (j + 0.8) * dz) for i in range(nx) for j in range(nz)]
    with K.tinted(T_BLOCK):
        ak.punched(K, w, BASE, z1, PAINT, holes, GLASS, 0.05)


def build():
    K = ak.Kit()
    south_w, notch, south, east, court_n, court_e, north, west = ak.walls(mk.ring(WALLS))

    # west face (u runs north to south): beams about every 5 m, clerestory, two overhead doors at the north end [seen sv 2026-07]
    u = lambda y: 37.9 - y  # noqa: E731
    posts = [u(y) for y in (33.4, 28.4, 22.0, 17.1, 12.0, 6.9, 1.9, -3.2, -8.3)]
    d1, d2 = door(u(32.4), u(29.25), 3.0), door(u(27.5), u(24.3), 3.0)
    wall(K, west, [d1, d2], u1=u(23.6))
    wall(K, west, [], clerestory(u(23.4), u(-9.5) - 0.02, posts[2:]), u0=u(23.6))
    for d in (d1, d2):
        door_parts(K, west, d[0], d[1], d[3])
    beam_ends(K, west, posts)
    west.box(K, "hi", PAINT, u(11.35), u(10.92), 2.0, 2.42, 0, 0.18)                          # white vent box
    with K.tinted(T_FASCIA):
        west.box(K, "hi", PAINT, u(6.02), u(5.92), BASE, SOFFIT, 0.02, 0.12)                  # downpipe

    # pierced-block screen wall closing the notch south of the west wing [seen]
    ring = mk.ring(mk.rect(-29.64, -11.3, 0.18, 3.6, 0))
    for w in ak.walls(ring):
        if w.n[0] < -0.9:
            screen(K, w, 2.55, 8, 6)
        else:
            with K.tinted(T_BLOCK):
                w.quad(K, "lo", PAINT, 0, w.L, BASE, 2.55)
    with K.tinted(T_BLOCK):
        K.poly("lo", PAINT, ring, 2.55)

    # south face of the west wing: one overhead door, clerestory west of it; east of it behind trees, plain [seen]
    d = door(3.7, 7.1, 2.65)
    bd = (8.0, 9.2)                                      # brown single door east of it [seen sv 2026-07]
    wall(K, south_w, [d, (*bd, 0.0, 2.15, PAINT)], clerestory(0.1, 3.5, [1.8]))
    flush_door(K, south_w, *bd, BRONZE, BRONZE)
    door_parts(K, south_w, d[0], d[1], d[3])
    beam_ends(K, south_w, [1.8])

    # south face of the front wing (u from x = -14.8) [seen sv 2021-04]
    u = lambda x: x + 14.8  # noqa: E731
    cps = [u(-13.1 + 4.95 * i) for i in range(7)]
    low = [(u(x - 0.23), u(x + 0.23), z0, z1) for x, z0, z1 in
           ((3.14, 0.8, 2.45), (3.97, 0.8, 2.45), (4.77, 0.8, 2.45), (8.1, 0.75, 2.2), (8.95, 0.75, 2.2), (16.0, 0.75, 2.2))]
    bd = (u(-0.24), u(0.96))
    wall(K, south, low + [(*bd, 0.0, 2.15, PAINT)], clerestory(0.2, u(11.65), cps[:5]) + clerestory(u(13.35), u(18.2), cps[6:]))
    flush_door(K, south, *bd, (PAINT, T_DOOR), (PAINT, T_STRIP))
    beam_ends(K, south, cps[:5] + cps[6:])               # the sixth one is over the vestibule roof
    for x, z0 in ((1.27, 1.75), (2.4, 2.06), (7.35, 2.0), (14.98, 2.0)):  # wall air conditioners [seen sv]
        south.box(K, "hi", PAINT, u(x - 0.3), u(x + 0.3), z0, z0 + 0.4, 0, 0.3)
        south.quad(K, "hi", GLASS, u(x), u(x + 0.26), z0 + 0.05, z0 + 0.35, 0.312)

    # east end (u from y = -13.1): tall windows; north of y = -4 trees hide the wall [seen]
    u = lambda y: y + 13.1  # noqa: E731
    wall(K, east, [(u(y - w / 2), u(y + w / 2), 0.9, 2.5) for y, w in ((-11.55, 1.0), (-7.4, 0.9), (-5.25, 0.8))])

    # courtyard faces and the north end: no panorama sees them, plain block [inferred]
    for w in (notch, court_n, court_e, north):
        with K.tinted(T_BLOCK):
            w.quad(K, "lo", PAINT, 0, w.L, BASE, SOFFIT)
        joints(K, w, 0, w.L, SOFFIT)

    roof_slab(K, mk.ring(ROOF), SOFFIT, TOP)
    for k, (x, y, a, b) in enumerate(STAINS):             # uneven round marks
        with K.tinted(tuple(0.8 * c for c in T_ROOF)):
            K.poly("hi", ROOFM, [(x + a * f * cx, y + b * f * cy) for i, (cx, cy) in enumerate(ak.circle((0, 0), 1, 16))
                                 for f in (0.92 + 0.09 * math.sin(math.pi / 4 * i + 1.7 * k) + 0.05 * math.sin(3 * math.pi / 8 * i + k),)], TOP + 0.02)
    with K.tinted(T_FASCIA):                             # brown joint between the two wings [seen sat 2024-08]
        ak.prism(K, mk.rect(-15.3, -3.9, 0.14, 12.6, 0), TOP, TOP + 0.08, PAINT, PAINT, tag="md")

    # lower north-east block: not visible from any panorama [inferred]
    for w in ak.walls(mk.ring(NE_WALLS))[1:]:
        with K.tinted(T_BLOCK):
            w.quad(K, "lo", PAINT, 0, w.L, BASE, NE_SOFFIT)
        joints(K, w, 0, w.L, NE_SOFFIT)
    roof_slab(K, mk.ring(NE_ROOF), NE_SOFFIT, NE_TOP)

    # entrance vestibule under its own canopy [seen sv_entS_zoom, sv_S_door_mid, sv_faceS_e, sv_E_end2 2021-04]: glazed
    # front with one door between fixed panes, pierced-block west side, block east side with two slot windows
    v = ak.walls(mk.ring(VEST))
    a, b = 0.16, v[0].L - 0.17
    with K.tinted(T_BLOCK):
        ak.punched(K, v[1], BASE, VEST_TOP, PAINT, [(0.55, 0.85, 0.9, 2.1), (1.35, 1.65, 0.9, 2.1)], GLASS, 0.1, 0.0, BRONZE, BRONZE)
        for p, q in ((0.0, a), (b, v[0].L)):             # ends of the two side walls
            v[0].quad(K, "lo", PAINT, p, q, BASE, VEST_TOP)
    screen(K, v[3], VEST_TOP, 8, 8)
    ak.entrance(K, v[0], a, b, z=0.0, doors=1, leaf=0.93, at=1.53, head=2.09, top=VEST_TOP, recess=0.12,
                glass=GLASS, frame=BRONZE, wall=(PAINT, T_BLOCK), stone=(PAINT, T_JOINT))
    roof_slab(K, mk.ring(VEST_ROOF), VEST_TOP, VEST_TOP + 0.27, T_CANOPY)
    with K.tinted(T_CANOPY):
        for x in (9.9, 13.65):                           # thin brown posts beside the box
            ak.prism(K, mk.rect(x, -15.85, 0.1, 0.1, 0), BASE, VEST_TOP, PAINT, None, tag="md")

    # low block wall round a bed from the vestibule to past the corner [seen sv_entS_zoom, sv_faceS_e 2021-04; closed ends inferred]
    bed = [(15.0, -14.4), (19.3, -14.4), (19.3, -12.7), (18.4, -12.7), (18.4, -13.1), (15.0, -13.1)]
    inn = [(15.2, -14.2), (19.1, -14.2), (19.1, -12.9), (18.4, -12.9), (18.4, -13.1), (15.2, -13.1)]
    for w, wi, n in zip(ak.walls(bed), ak.walls(inn), range(6)):
        if n in (3, 4):                                  # these lie on the building
            continue
        with K.tinted(T_BLOCK):
            w.quad(K, "lo", PAINT, 0, w.L, BASE, 0.64)
            K.face("lo", PAINT, [w.p(0, 0, 0.64), w.p(w.L, 0, 0.64), wi.p(wi.L, 0, 0.64), wi.p(0, 0, 0.64)], (0, 0, 1))
        joints(K, w, 0, w.L, 0.62)
    with K.tinted((0.36, 0.31, 0.26)):
        K.poly("lo", PAINT, inn, 0.55)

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
