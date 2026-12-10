"""RAOL (Rothney Astrophysical Observatory Lab, Priddis) on the archkit pipeline (models/_tools/REMODEL.md):
the lab with its two roof domes, plus the shipping container, low enclosure, mast and 3.3 m dish beside
it. Sources and marks: refpack/REFS.md. OSM way/171846799 (ODbL); the footprint is the F01 plan outline
(OSM rectangle plus the north entrance recess of the UCalgary plan).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/RAOL/build.py")["main"]()
Entrances (no OSM entrance nodes exist for RAOL: osm_doors.py lists none; positions are [seen] on the
UCalgary panorama / [plan], see REFS.md): north red door (way edge 2, x 4.7), north recess door (plan
F01), west grey panel doors, east door [inferred].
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
REFS = 1                         # refs/ref1_rao_w.jpg (CC BY-SA, Royalbroil)
# ref1 fitted to 9 points (rms 2.8 px) with the old farkit solver, in this frame (z of the old flat build)
REF1 = {"loc": (-1134.347, 448.696, -37.380), "target": (-1087.672, 430.859, -35.550), "lens": 791.685,
        "euler": (1.60741, 0.00101, -1.93578), "roll": 0.00101, "rms_px": 2.81}
BR = "cf_brick_red"
TR = "cf_trim_dark"
ME = "cf_metal_silver"
MW = "cf_metal_white"
RB = "cf_ribbed_silver"
GL = "cf_glass_dark"
RF = "cf_roof_gravel"
MB = "cf_mullion_black"
LO_MERGE = {TR: BR, RF: BR, MW: ME, RB: ME, MB: GL}          # lo tier: 3 materials
CAMERAS = {
    "ref1_rao_w": (REF1, (768, 572)),
    "ent_north": (((5.5, 14.5, 1.7), (4.7, 5.7, 1.6), 24.0), (1024, 640)),
    "ent_recess": (((-8.2, 12.0, 1.7), (-8.2, 4.3, 1.6), 24.0), (1024, 640)),
    "ent_west": (((-24.0, 2.3, 1.7), (-14.3, 2.3, 1.6), 24.0), (1024, 640)),
    "ent_east": (((22.0, -2.2, 1.7), (12.4, -2.2, 1.6), 24.0), (1024, 640)),
    "vo_n": (((-20.0, 36.0, 4.5), (-1.0, 0.0, 4.5), 30.0), (900, 600)),
}
VIEWS = {}

# -------------------------------------------------------------------- BUILD ----
# Heights [lidar] HRDEM 2020: flat roof 5.9 m over a datum 2.8 m under the north ground (z = 0 here);
# big dome top 12.9 -> 10.1, small dome 9.28 -> 6.5. The ground falls away south/west (walk-out basement,
# [lidar] ground S +1.4, W 0.0 above datum): the model keeps one storey on a flat ground.
ROOF, PAR = 3.1, 0.45
TOP = ROOF + PAR
RING = [(-14.31, -7.84), (12.43, -7.77), (12.42, 5.69), (-7.5, 5.66), (-7.5, 4.3), (-8.9, 4.3),
        (-8.9, 5.65), (-14.31, 5.63)]
BRICK = (0.36, 0.32, 0.31)             # dark brown brick [seen]
DOOR_RED = (0.72, 0.34, 0.28)          # [seen]
BIG, BIG_R, BIG_BASE = (5.9, -1.3), 5.5, 4.7       # 1.8 m telescope dome [seen aerial], top 10.1 [lidar]
SMALL, SMALL_R, SMALL_BASE = (-10.9, -5.2), 1.95, 4.5   # top 6.5 [lidar]


def facade(K, w, openings, holes=(), z0=0.0):
    """punched() wall, split at the entrance `holes` (u0, u1, top); blank brick above each hole."""
    cuts = [0.0]
    for a, b, _ in holes:
        cuts += [a, b]
    cuts.append(w.L)
    for a, b in zip(cuts[::2], cuts[1::2]):
        if b - a > 0.01:
            ops = [o for o in openings if o[0] >= a and o[1] <= b]
            ak.punched(K, w, z0, TOP, BR, ops, GL, depth=0.12, mullion=0.0, frame=MW, sill=ME, u0=a, u1=b)
    for a, b, top in holes:
        w.quad(K, "lo", BR, a, b, top, TOP)
    ak.band(K, w, ROOF - 0.2, TOP - 0.12, 0.04, TR)          # dark fascia [seen]


def lab(K):
    K.tint[BR] = BRICK
    ring = mk.ring(RING)
    w = ak.walls(ring)
    # south: six white-framed windows [seen, count approximate]
    xs = (-4.5, -2.6, -0.7, 1.2, 3.1, 7.0)
    facade(K, w[0], [(x + 14.31 - 0.55, x + 14.31 + 0.55, 0.8, 2.2) for x in xs])
    # east: one door [inferred]
    facade(K, w[1], [], [(5.0, 6.1, 2.3)])
    ak.entrance(K, w[1], 5.0, 6.1, doors=1, leaf=0.9, head=2.2, top=2.3, recess=0.12, glass=(ME, (0.5, 0.5, 0.5)),
                frame=ME, wall=ME)
    # north: red door at x 4.7 and five tall windows [seen]
    win = [(12.42 - x - 0.4, 12.42 - x + 0.4, 0.6, 2.4) for x in (3.0, 1.4, -0.2, -2.0, -3.8)]
    facade(K, w[2], win, [(7.15, 8.25, 2.4)])
    ak.entrance(K, w[2], 7.15, 8.25, doors=1, leaf=0.9, head=2.3, top=2.4, recess=0.12, glass=(MW, DOOR_RED),
                frame=MW, wall=MW, canopy=None)
    # entrance recess of plan F01: sides plain, door in the back wall
    for i in (3, 5):
        w[i].quad(K, "lo", BR, 0, w[i].L, 0, TOP)
    facade(K, w[4], [], [(0.15, 1.25, 2.5)])
    ak.entrance(K, w[4], 0.15, 1.25, doors=1, leaf=0.9, head=2.4, top=2.5, recess=0.1, glass=GL, frame=MB, wall=MB)
    w[6].quad(K, "lo", BR, 0, w[6].L, 0, TOP)
    ak.band(K, w[6], ROOF - 0.2, TOP - 0.12, 0.04, TR)
    # west: tall grey panel doors (solid) and a window; u runs north -> south [seen door, window inferred]
    facade(K, w[7], [(8.5, 9.4, 0.8, 2.1)], [(2.0, 4.6, 2.9)])
    ak.entrance(K, w[7], 2.0, 4.6, doors=2, leaf=1.2, head=2.8, top=2.9, recess=0.12, glass=(RB, (0.72, 0.74, 0.76)),
                frame=RB, wall=RB)
    ak.parapet(K, ring, ROOF, PAR, BR, TR, RF)


def domes(K):
    for c, r, base, rise, rim in ((BIG, BIG_R, BIG_BASE, 5.4, 0.15), (SMALL, SMALL_R, SMALL_BASE, 2.0, 0.12)):
        ak.cylinder(K, c, r - 0.1, ROOF, base - rim, ME, n=24)
        ak.cylinder(K, c, r + 0.05, base - rim, base, TR, top=TR, n=24)
        ak.dome(K, c, r, base, rise, ME, n=24, steps=6)
    # shutter rails over the closed slit, from the SSW side across the zenith [seen]
    for c, r, base, rise, side, mat, bearing in ((BIG, BIG_R, BIG_BASE, 5.4, 0.75, TR, 200),
                                                 (SMALL, SMALL_R, SMALL_BASE, 2.0, 0.4, GL, 290)):
        az = math.radians(90 - bearing)
        d, s = (math.cos(az), math.sin(az)), (-math.sin(az), math.cos(az))
        for sd in (-side, side):
            pts = []
            for k in range(8):
                t = math.radians(4 + 74 * k / 7)
                h, z = (r + 0.03) * math.cos(t), base + (rise + 0.03) * math.sin(t) / math.sin(math.radians(78))
                pts.append((c[0] + d[0] * h + s[0] * sd, c[1] + d[1] * h + s[1] * sd, z))
            for p, q in zip(pts, pts[1:]):
                ak.rod(K, "hi", mat, p, q, 0.06)


def dish(K, c, r, z, bearing, elev, n=12, depth=0.35):
    """3.3 m dish on a pole: shallow double cone tilted to (bearing, elev) [position seen, tilt inferred]."""
    az, el = math.radians(90 - bearing), math.radians(elev)
    f = (math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el))
    s = (-math.sin(az), math.cos(az), 0.0)
    t = (f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0])
    o = (c[0], c[1], z)
    rim = [tuple(o[j] + r * (math.cos(a) * s[j] + math.sin(a) * t[j]) for j in range(3))
           for a in (2 * math.pi * i / n for i in range(n))]
    for apex, sign, mat in ((-depth, 1, MW), (-depth - 0.3, -1, ME)):
        tip = tuple(o[j] + apex * f[j] for j in range(3))
        for i in range(n):
            K.face("hi", mat, [rim[i], rim[(i + 1) % n], tip], tuple(sign * v for v in f))
    ak.cylinder(K, c, 0.22, 0, z - 0.2, ME, n=8, top=ME, tag="hi")


def beside(K):
    # grey shipping container and the low enclosure south-west of the lab [seen]
    with K.tinted((0.9, 0.9, 0.9)):
        ak.prism(K, mk.rect(-20.6, -2.0, 6.0, 2.6, 20.0), 0, 2.6, ME, ME)
    with K.tinted((0.65, 0.68, 0.68)):
        ak.prism(K, mk.rect(-27.2, -5.0, 6.0, 3.4, 20.0), 0, 1.5, ME, ME)
    dish(K, (19.2, -14.5), 1.65, 2.9, 180, 55)
    ak.cylinder(K, (-6.4, 4.9), 0.09, ROOF, 9.2, TR, top=TR, n=6, tag="hi")      # antenna mast [seen]
    ak.prism(K, mk.rect(-6.4, 5.05, 0.8, 0.2), 7.3, 8.1, MW, MW, tag="hi")      # small drum on it


def build():
    K = ak.Kit()
    lab(K)
    domes(K)
    beside(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Rothney Astrophysical Observatory Lab", storeys=1,
                  notes="Rothney Astrophysical Observatory, Priddis. Two roof domes, container, low enclosure, "
                        "mast and 3.3 m dish beside the lab. One storey on flat ground: the walk-out basement "
                        "windows on the south/west slope are not shown. Heights from HRDEM LiDAR. East face inferred.")


if __name__ == "__main__":
    main()
