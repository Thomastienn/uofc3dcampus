"""ENE (Engineering Block E, 1964) on archkit (models/_tools/REMODEL.md). Run inside Blender:
    import runpy; meta = runpy.run_path("/abs/models/ENE/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

OSM way/270493221 only: data/ENE.json has no plan geometry and no layout placement. Three parts
(see refpack/REFS.md):
  north wing  y > -14.9: sawtooth W face, 3 window rows, roof 9.7 [lidar], 3.6 m under END's roof
  south part  y < -14.9: 3 window rows over z 0, roof 13.3 [lidar]
  upper box   over the S half of the south part, set back ~4 m from W and ~3 m from E: roof 19.1
              [lidar]; hidden from the S by ENF's P1 box
The cream "SCHULICH" end wall with the loading door seen from the W parking lot is ENF's W end,
not ENE (KartaView 105702079/81, renders/view_only/ctx_*).
NRCan HRDEM 2020 DSM: flat 1125.24 m asl over 797 m2 = 9.7 above z 0 (viewer base 1115.5) [lidar]

Entrances (OSM nodes via models/_tools/osm_doors.py; node ids not kept in data/osm_paths.json;
positions [seen] in OSM, look [inferred]: no eye-level ref shows them):
  main    (-5.9, 3.1) wheelchair=yes, in the sawtooth notch on the W face, W lane grade -2.1
  north   (-5.8, 37.0) entrance=yes, 1.0 m edge in the N sawtooth notch, grade -2.9
  service (-7.5, -53.2) entrance=service, S part W face on the W lot, grade -5.5 (lowest ground)
Not ENE's: (15.7, -11.6) level 1 = ENG link; (15.5, -1.0) level 0 = ENG side; (-19, 47) and the
staircase / service nodes at y < -68 stand in the yard.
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
REFS = 1                         # committable reference photos in refs/
PRE, GLS, ROOF, COP, SIL, MUL, CLR, MECH = ("cf_precast_cream", "cf_glass_dark", "cf_roof_grey", "cf_trim_dark",
                                              "cf_concrete_grey", "cf_mullion_silver", "cf_glass_clear", "cf_rooftop_mech")
LO_MERGE = {COP: ROOF, MUL: GLS, CLR: GLS, MECH: PRE, SIL: PRE}   # lo tier: at most 3 materials

# Heights: NRCan HRDEM 2020 DSM [lidar], above z 0 (= 1115.5 m asl, viewer base).
N_ROOF = 9.7                     # DSM flat 1125.24 m asl over 797 m2
S_ROOF = 13.3                    # south part, DSM flat 1128.84 m asl over 441 m2
BOX_TOP = 19.1                   # upper box, DSM flat 1134.64 m asl over 228 m2
PARA = 0.6
BEIGE = (0.86, 0.82, 0.75)       # beige-grey precast with vertical piers
CREAM = (0.88, 0.83, 0.76)       # smooth cream-beige panels (upper box)
PIER = (0.9, 0.88, 0.85)         # piers a shade darker than the panels
CUT = -14.9                      # N edge of the south part (Esri roof step, ENG link lands on it)

SRC = [tuple(p) for p in O["osm_footprint"][:-1]]
i = SRC.index((4.23, -14.86))
# OSM nodes shared with ENG (its link and W edge), moved 8-12 cm into ENE to keep >= 5 cm off ENG's glb
MOVE = {(8.86, -11.51): (8.78, -11.43), (4.23, -12.59): (4.23, -12.51)}
NORTH_RING = [MOVE.get(p, p) for p in SRC[:i + 1]]      # (-7.74, -14.93) .. (4.23, -14.86), closed along CUT
SOUTH_RING = [SRC[0]] + [(x, y - 0.12) for x, y in SRC[i:i + 3]] + SRC[i + 3:]   # N edge E of x 4.2 under the ENG link


def ys(x):                       # y of the S wall (-7.73, -58.84)..(19.35, -58.47), 0.35 m inside it
    return -58.84 + (x + 7.73) * 0.37 / 27.08 + 0.35


BOX_RING = [(-3.7, ys(-3.7)), (16.1, ys(16.1)), (16.1, -39.4), (-3.7, -39.4)]
NW, SW = ak.walls(mk.ring(NORTH_RING)), ak.walls(mk.ring(SOUTH_RING))


def at(ws, x, y):
    return next(w for w in ws if abs(w.a[0] - x) < 0.05 and abs(w.a[1] - y) < 0.05)


# Entrance holes: wall -> (u0, u1, floor z, top above floor). Look [inferred].
MAIN, NORTH, SERVICE = at(NW, -5.86, 3.06), at(NW, -5.8, 37.05), at(SW, -7.53, -53.18)
HOLES = {id(MAIN): (0.14, 1.24, -2.08, 2.5), id(NORTH): (0.1, 0.9, -2.88, 2.5), id(SERVICE): (0.4, 2.5, -5.48, 3.0)}

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1: KartaView 105702077 (768 x 576) from the W parking lot, set by hand against the ENF/ENE
# context render (not committed): ENF's W end at the right edge, ENE's W face behind trees.
# Eye 1.6 m over the W lot (grade -5.0 [lidar]).
CAMERAS = {"ref1_kv_sw": (((-91.0, -43.0, -3.4), (8.03, -56.92, 14.95), 40.0), (768, 576)),
           "ent_main": ((MAIN.p(1.2, 7.0, -0.4), MAIN.p(0.7, 0, -1.0), 24.0), (1024, 640)),
           "ent_north": ((NORTH.p(1.0, 7.0, -1.2), NORTH.p(0.5, 0, -2.0), 24.0), (1024, 640)),
           "ent_service": ((SERVICE.p(2.2, 9.0, -3.8), SERVICE.p(1.5, 0, -4.2), 24.0), (1024, 640))}
VIEWS = {"vo_top": (((5.0, -8.5, 1000.0), (5.0, -8.49, 0.0), 720.0), (300, 676))}   # Esri roof cmp (x -20..30, y -65..48)


def grade(w):
    """Lowest DTM grade 1.5 m outside wall w [lidar, z from 1115.5 asl]; walls reach it (buried below it is fine)."""
    x, y = w.p(w.L / 2, 0, 0)[:2]
    if y < CUT:                                  # south part: W lot -5.4, E lane -1.8, S / N courtyard edge -5.0
        return -5.5 if x < 0 else (-1.8 if x > 19 else -5.0)
    return -4.5 if x > 4 else (-2.9 if y > 30 else -2.1)    # north wing: E courtyard, NW end, W lane


def facade(K, w, roof):
    """3 window rows between piers from grade to the parapet top; a B1 row where a full basement is exposed
    (W lot, E courtyard: [seen] ref1 on the W lot, else [inferred]); the entrance hole, if any, left empty."""
    g, zt, st = grade(w), roof + PARA, roof / 3
    rows = ([(g + 0.9, -1.0)] if g < -4 else []) + ak.rows(0, 3, st, 0.9, 2.5)
    cols = ak.spaced(w.L, 1.8, 3.0, 0.6)
    ops = ak.grid(cols, rows)
    gaps = [((c0[1] + c1[0]) / 2) for c0, c1 in zip(cols, cols[1:])]
    hole = HOLES.get(id(w))

    def seg(z0, a, b):
        ak.punched(K, w, z0, zt, PRE, [o for o in ops if o[0] >= a and o[1] <= b and o[2] >= z0], GLS, depth=0.2,
                   sill=SIL, u0=a, u1=b)
        with K.tinted(PIER):
            ak.piers(K, w, [u for u in gaps if a < u < b], 0.5, z0, zt - 0.1, 0.15, PRE)

    if not hole:
        seg(g, 0, w.L)
        return
    a, b, z, h = hole
    seg(g, 0, a)
    seg(g, b, w.L)
    seg(z + h, a, b)
    two = b - a > 1.8
    ak.entrance(K, w, a, b, z=z, doors=2 if two else 1, leaf=0.95 if two else b - a - 0.2, head=h - 0.3, top=h, recess=0.15,
                glass=COP if w is SERVICE else CLR, frame=MUL, wall=PRE, stone=SIL)


def on_cut(w):
    return abs(w.a[1] - CUT) < 0.1 and abs(w.t[1]) < 0.01


def build():
    K = ak.Kit()
    K.tint[PRE] = BEIGE
    north, south = mk.ring(NORTH_RING), mk.ring(SOUTH_RING)
    for w in NW:
        if not on_cut(w):                        # the cut edge is inside the south part
            facade(K, w, N_ROOF)
    ak.parapet(K, north, N_ROOF, PARA, PRE, COP, ROOF)
    for w in SW:
        if on_cut(w) and min(w.a[0], w.p(w.L, 0, 0)[0]) < -7:   # W of x 4.2 the north wing covers it up to its parapet
            w.quad(K, "lo", PRE, 0, w.L, N_ROOF + PARA, S_ROOF + PARA)
        else:
            facade(K, w, S_ROOF)
    ak.parapet(K, south, S_ROOF, PARA, PRE, COP, ROOF)
    with K.tinted(tuple(c / b for c, b in zip(CREAM, BEIGE))):   # upper box, blank, seen only from above [inferred]
        ak.prism(K, mk.ring(BOX_RING), S_ROOF, BOX_TOP, PRE, ROOF)
    # rooftop units on the south part, N of the box (Esri, lean-corrected); size [inferred]
    ak.prism(K, mk.rect(11.2, -37.5, 6.0, 2.5), S_ROOF, S_ROOF + 1.5, MECH, MECH, tag="hi")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Engineering Block E",
                  storeys=3, notes="OSM way/270493221 footprint; heights NRCan HRDEM 2020 [lidar]; see refpack/REFS.md")


if __name__ == "__main__":
    main()
