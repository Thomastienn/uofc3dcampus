"""CSB (Clinical Skills Building, Vet Med, Spy Hill) on archkit (models/_tools/REMODEL.md).
Run inside Blender: import runpy; runpy.run_path("/abs/models/CSB/build.py")["main"]()

Sources: OSM way/307470161 (ODbL) footprint [plan]; NRCan HRDEM 1 m LiDAR 2020 for every height
[lidar] (floor = datum + 0.15 m, z = DSM - 0.15); view-only vo1-vo5 photos/aerial [seen]
(refs/view_only, gitignored; see refpack/REFS.md). OSM has no entrance node on CSB (osm_doors.py
lists none; Overpass is blocked, so no node ids): the main entrance is the glass pavilion
[seen vo1-vo3, sv Jun 2026] on the OSM bump (osm_paths.json position). Street View (refs/view_only/SHOTS.md,
view-only): pavilion doors/canopy/columns/level apron [seen sv Jun 2026]; side door B (N wall, 1 leaf, no canopy)
[seen sv Jun 2026]; side door A hidden by trees [inferred], wall is dark mesh [seen sv Jun 2026];
NW wing N door [seen sv Jun 2026]; S face has no door [seen sv Jun 2026]; W face, pavilion N/S sides [inferred].
Old modelkit build is in git history; its facts are ported here (heights now [lidar]).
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
REFS = 0                                   # no committable photo exists
WALL, ROOF, SLOPE, GL = "cf_metal_white", "cf_roof_white", "cf_metal_silver", "cf_glass_blue"
MUL, DRUM, MESH, STONE = "cf_mullion_silver", "cf_ribbed_silver", "cf_ribbed_dark", "cf_concrete_grey"
# DRUM = ribbed silver wing cladding + cistern drum [seen sv Jun 2026]; MESH = dark perforated mesh skin of the E wall
# [seen sv Jun 2026] and (inferred) the rooftop units, dark ribbed stands in for the mesh
LO_MERGE = {MUL: WALL, DRUM: WALL, MESH: GL, STONE: ROOF, SLOPE: ROOF}

# -------------------------------------------------------------------- BUILD ----
LOW = 5.1               # NE/NW low flat roofs, parapet top [lidar 5.3]
PAR = 0.4
EAVE, RIDGE = 7.0, 8.5  # central spine gable, ridge N-S at x 14.5 [lidar 7.2 / 8.7]
STRIP = 10.95           # tall strip on the west side of the spine [lidar 11.0]
PAV = 8.6               # glass pavilion roof [lidar 8.85]
SLOT0 = -57.0           # west sawtooth: shed roofs rising north 5.1 -> 8.2 over 22 m [lidar]


def tooth(y):
    return math.floor((y - SLOT0) / 22.0)


def z_tooth(y, k):
    return 5.1 + 3.1 * (y - (SLOT0 + 22 * k)) / 22.0


def z_se(x):
    return 6.15 + 0.041 * (x - 30.0)        # SE block shed roof, rising east [lidar 6.2 -> 7.8]


def kind(mx, my):
    if mx > 62 and 29 < my < 39.2:
        return "pav"
    if -8.6 < mx < -4 and my < -37.5:
        return "strip"
    if mx < -5:
        return "tooth"
    if mx < 29:
        return "spine"
    return "se" if my < -4.0 else "flat"


def top_at(kd, x, y, k=0):
    if kd == "tooth":
        return z_tooth(y, k)
    return {"spine": EAVE, "strip": STRIP, "se": z_se(x), "flat": LOW, "nw": LOW, "pav": PAV}[kd]


def wedge(K, w, ta, tb, zm):
    if abs(ta - tb) > 0.02:
        K.face("lo", WALL, [w.p(0, 0, zm), w.p(w.L, 0, zm), w.p(w.L, 0, tb), w.p(0, 0, ta)], (*w.n, 0))


def tops(w, kd):
    a, b = w.p(0, 0, 0), w.p(w.L, 0, 0)
    k = tooth((a[1] + b[1]) / 2)
    return top_at(kd, a[0], a[1], k), top_at(kd, b[0], b[1], k)


def skin(w):
    """(cladding, window bands, mullion pitch) per wall. E wall of the SE block (side door A): dark mesh, 3 ribbon
    bands [seen sv Jun 2026]; S face: tall glazing bays ~2.5 m, ribbed spandrel [seen sv Jun 2026];
    other wings: ribbed silver, one glazed band [seen sv Jun 2026]."""
    if w.n[0] > 0.9 and w.p(0, 0, 0)[0] > 66 and w.p(0, 0, 0)[1] < -5:
        return MESH, [(0.3, 2.6), (3.2, 4.4), (4.9, 6.0)], 1.5
    if w.n[1] < -0.9:
        return DRUM, [(0.5, 3.4)], 2.5
    return DRUM, [(0.9, 2.5)], 1.5


def facade(K, w, kd, z0=0.0):
    ta, tb = tops(w, kd)
    zm = min(ta, tb)
    wall, bands, mp = skin(w)
    if kd in ("flat", "se", "nw") and w.L > 6 and z0 == 0:     # ribbon windows under ribbed siding [seen sv Jun 2026]
        ak.ribbon(K, w, z0, zm, wall, bands, GL, margin=0.7, mullion=mp, frame=MUL)
    else:
        w.quad(K, "lo", WALL, 0, w.L, z0, zm)
    wedge(K, w, ta, tb, zm)


def near(ws, x, y):
    return min(ws, key=lambda w: math.dist(w.p(w.L / 2, 0, 0)[:2], (x, y)))


def door(K, w, kd, x, y, wd, doors=1):
    """Side door: ribbon facade with a hole over u0..u1 filled by ak.entrance. No canopy [seen sv Jun 2026, door B]."""
    u = (x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1]
    u0, u1 = u - wd / 2, u + wd / 2
    ta, tb = tops(w, kd)
    zm = min(ta, tb)
    cl, bands, mp = skin(w)
    b0, b1 = bands[0]
    ak.punched(K, w, 0, zm, cl, [(0.7, u0 - 1.0, a, b) for a, b in bands], GL, mullion=mp, frame=MUL, u0=0, u1=u0 - 0.5)
    ak.punched(K, w, 0, zm, cl, [(u1 + 1.5, w.L - 0.7, a, b) for a, b in bands], GL, mullion=mp, frame=MUL, u0=u1 + 0.5, u1=w.L)
    w.quad(K, "lo", cl, u0 - 0.5, u0, 0, zm)
    w.quad(K, "lo", cl, u1, u1 + 0.5, 0, zm)
    w.quad(K, "lo", cl, u0, u1, 2.5, zm)
    ak.entrance(K, w, u0, u1, z=0.02, doors=doors, leaf=0.95, head=2.3, top=2.5, recess=0.15,
                glass=GL, frame=MUL, wall=cl, stone=STONE)
    wedge(K, w, ta, tb, zm)


def flat_roof(K, ring, z):
    ak.parapet(K, ring, z - PAR, PAR, WALL, WALL, ROOF)


def build():
    K = ak.Kit()
    K.tint[GL] = (0.7, 0.75, 0.8)
    K.tint[SLOPE] = (0.82, 0.84, 0.86)
    ring = mk.ring(O["osm_footprint"])
    nw = mk.ring([(-42.5, 52.6), (-9.2, 53.0), (-9.0, 66.0), (-14.6, 66.0), (-14.6, 73.8), (-42.5, 73.8)])   # not in OSM [seen aerial]
    W = ak.walls(ring)
    wa, wb = near(W, 66.5, -24.0), near(W, 47.0, 51.6)               # side door A [inferred], B [seen sv Jun 2026]
    nws = ak.walls(nw)
    wn = near([x for x in nws if x.n[1] > 0.9], -24.0, 73.8)          # NW wing N door [seen sv Jun 2026]
    # ---- ring walls
    for w in W:
        mid = w.p(w.L / 2, 0, 0)
        kd = kind(mid[0], mid[1])
        if kd == "pav":
            continue
        if w is wa:
            door(K, w, kd, 66.6, -24.0, 2.2, doors=2)                # leaf count inferred (door hidden by trees)
        elif w is wb:
            door(K, w, kd, 46.0, 51.6, 1.6, doors=1)
        else:
            facade(K, w, kd, LOW if (kd == "tooth" and 52.4 < mid[1] < 53.2) else 0.0)
    for w in nws:
        if w is wn:
            door(K, w, "nw", -24.0, 73.8, 1.6, doors=1)
        elif w.n[1] > -0.5:                                         # the south edge abuts the OSM ring
            facade(K, w, "nw")
    flat_roof(K, nw, LOW)
    # ---- west sawtooth sheds (roof planes)
    spans = [(-60.0, -35.9), (-34.1, -13.9), (-12.1, 8.1), (9.8, 29.8), (31.5, 52.7)]
    rects = [(-44.4, -7.2, y0, y1, k) for k, (y0, y1) in enumerate(spans)]
    rects[0] = (-44.4, -7.2, -57.1, -35.9, 0)
    rects.append((-32.0, -7.2, -60.0, -57.1, 0))
    for xa, xb, ya, yb, k in rects:
        za, zb = z_tooth(ya, k), z_tooth(yb, k)
        K.face("lo", SLOPE, [(xa, ya, za), (xb, ya, za), (xb, yb, zb), (xa, yb, zb)], (0, 0, 1))
    # ---- tall west strip of the spine (glazed clerestory) [lidar 11.0, seen vo4 interior]
    strip = mk.rect(-2.85, 4.1, 8.7, 82.8)                           # x -7.2..1.5, y -37.3..45.5
    for w in ak.walls(strip):
        if w.n[1] < -0.5:
            continue
        z0 = 5.0 if w.n[0] < -0.5 or w.n[1] > 0.5 else 6.9
        w.quad(K, "lo", WALL, 0, w.L, z0, 8.2 if abs(w.n[0]) > 0.5 else STRIP)
        if abs(w.n[0]) > 0.5:
            ak.curtain(K, w, 8.2, 10.2, GL, MUL, mullion=1.6)
            w.quad(K, "lo", WALL, 0, w.L, 10.2, STRIP)
    K.poly("lo", ROOF, mk.ring(strip), STRIP)
    K.poly("lo", ROOF, mk.rect(-5.75, -40.5, 2.9, 6.4), STRIP)       # south extension x -7.2..-4.3 to y -43.7
    # ---- spine gable x 1.5..27.5, ridge N-S [lidar, seen aerial]
    ak.pitched(K, [(27.5, -37.3), (27.5, 60.7), (1.5, 60.7), (1.5, -37.3)], EAVE, RIDGE - EAVE, SLOPE, end=WALL)
    K.poly("lo", ROOF, mk.rect(-0.75, 53.1, 5.5, 15.2), EAVE)        # flat bit west of the gable, x -3.5..1.5
    ew = ak.walls([(27.5, -37.3), (27.5, 45.3)])[0]                  # spine east eave wall above the low roofs
    ew.quad(K, "lo", WALL, 0, 33.0, 6.2, EAVE)
    ak.curtain(K, ew, LOW + 0.1, 6.6, GL, MUL, u0=33.0, u1=82.6, mullion=1.8)
    ew.quad(K, "lo", WALL, 33.0, 82.6, 6.6, EAVE)
    ak.walls([(34.0, -4.3), (27.5, -4.3)])[0].quad(K, "lo", WALL, 0, 6.5, LOW, 6.2)
    # ---- NE/E flat roof with parapet, SE shed roof
    ef = [(27.5, -4.3), (34.01, -4.32), (34.14, -1.32), (35.24, -1.38), (35.43, 10.32), (33.4, 10.29), (33.03, 15.84),
          (66.26, 15.52), (66.14, 29.78), (61.55, 38.7), (61.21, 51.76), (32.07, 51.5), (32.29, 46.78), (27.74, 46.61)]
    flat_roof(K, mk.ring(ef), LOW)
    se = [(27.5, -37.3), (30.19, -37.1), (30.26, -44.52), (59.52, -44.74), (59.53, -38.86), (66.79, -38.83),
          (66.38, -10.07), (59.51, -10.43), (59.44, -4.11), (34.01, -4.32), (27.5, -4.3)]
    K.face("lo", SLOPE, [(x, y, z_se(x)) for x, y in se], (0, 0, 1))
    # ---- lobby strip with shed roof rising east to the pavilion [lidar 5.9 -> 8.3, seen aerial shadow]
    ly0, ly1, lx0, lx1 = 27.0, 38.7, 33.0, 61.5
    zl = lambda x: 5.9 + (x - lx0) * 2.4 / (lx1 - lx0)
    for y, s in ((ly0, -1), (ly1, 1)):
        K.face("lo", WALL, [(lx0, y, LOW), (lx1, y, LOW), (lx1, y, zl(lx1)), (lx0, y, zl(lx0))], (0, s, 0))
    K.face("lo", WALL, [(lx0, ly0, LOW), (lx0, ly1, LOW), (lx0, ly1, zl(lx0)), (lx0, ly0, zl(lx0))], (-1, 0, 0))
    K.face("lo", SLOPE, [(lx0, ly0, zl(lx0)), (lx1, ly0, zl(lx1)), (lx1, ly1, zl(lx1)), (lx0, ly1, zl(lx0))], (0, 0, 1))
    # ---- glass pavilion = main entrance, E face
    pring = mk.ring([(61.5, 29.7), (72.23, 29.54), (72.04, 38.75), (61.55, 38.7)])
    PW = ak.walls(pring)
    e = max(PW, key=lambda w: w.p(0, 0, 0)[0] + w.p(w.L, 0, 0)[0])
    for w in PW:
        if w is not e:
            ak.curtain(K, w, 0, PAV, GL, MUL, mullion=1.4, transoms=[3.4, 6.0])
    u0, u1 = e.L / 2 - 2.4, e.L / 2 + 2.0
    ak.curtain(K, e, 0, PAV, GL, MUL, 0, u0, mullion=1.35, transoms=[3.4, 6.0, 8.0])
    ak.curtain(K, e, 0, PAV, GL, MUL, u1, e.L, mullion=1.35, transoms=[3.4, 6.0, 8.0])
    ak.curtain(K, e, 3.4, PAV, GL, MUL, u0, u1, mullion=1.3, transoms=[6.0, 8.0])
    # 2 door groups x 2 leaves, transom, level apron: no steps, rails or opener [seen sv Jun 2026]
    ak.entrance(K, e, u0, u1, z=0.02, doors=4, leaf=0.95, head=2.4, top=3.4, recess=0.3, glass=GL, frame=MUL,
                wall=WALL, stone=STONE, transom=(0.55, 0.6, 0.65))
    e.box(K, "md", WALL, u1 + 1.0, u1 + 2.2, 0.0, 2.1, 1.2, 1.35)    # white freestanding sign slab [seen sv Jun 2026]
    K.poly("lo", ROOF, pring, PAV)
    cs = [e.p(-0.3, 0.2, 0)[:2], e.p(e.L + 0.3, 0.2, 0)[:2], e.p(e.L + 0.3, 4.0, 0)[:2], e.p(-0.3, 4.0, 0)[:2]]
    ak.slab(K, mk.ring(cs), PAV + 0.1, PAV + 0.5, WALL, tag="md")    # canopy to x ~76 [lidar]
    for u in (0.9, e.L - 0.9):                                       # thin grey steel canopy posts [seen sv Jun 2026]
        ak.cylinder(K, e.p(u, 3.6, 0)[:2], 0.1, 0.0, PAV + 0.1, SLOPE, n=10, tag="md")
    ak.cylinder(K, e.p(e.L / 2 - 0.4, 2.4, 0)[:2], 1.7, PAV - 1.2, 10.3, DRUM, top=SLOPE, n=14)   # cistern drum through the canopy [seen vo1-vo3, lidar 10.5]
    for u in (0.9, e.L - 0.9):                                       # diagonal canopy struts [seen vo3]
        ak.rod(K, "hi", SLOPE, e.p(u, 3.6, 5.6), e.p(u, 1.4, PAV), 0.05)
    # ---- rooftop units [lidar 8.1 at NW; others inferred, old build]
    for cx, cy, w_, d_, z in ((-29.6, 64.4, 6.0, 5.0, LOW), (-25.0, 20.0, 5.0, 3.0, z_tooth(20, 3) - 0.4),
                              (-25.0, -25.0, 5.0, 3.0, z_tooth(-25, 1) - 0.4), (48.0, -25.0, 6.0, 4.0, z_se(48) - 0.3)):
        ak.prism(K, mk.rect(cx, cy, w_, d_), z, z + (2.8 if cy > 60 else 1.9), MESH, MESH, tag="hi")
    return K, e


CAMERAS = {}
VIEWS = {"vo1": (((160.0, 100.0, 2.5), (45.0, 15.0, 4.0), 38.0), (768, 307)),
         "vo3": (((80.0, 25.0, 1.7), (70.0, 34.0, 4.5), 22.0), (768, 432)),
         # Street View pano @51.1603779,-114.2157314 (x 90.5, y 42.8), heading 270, URL fov 40 / 80; z = ground + 2.5
         "sv_main_zoom": ak.sv_cam(90.5, 42.8, 2.5, 270, 0, 40, (1280, 577)),
         "sv_main_E": ak.sv_cam(90.5, 42.8, 2.5, 270, 0, 80, (1280, 577))}


def main(render=True):
    K, e = build()
    uc = e.L / 2 - 0.3
    CAMERAS["ent_E"] = ((e.p(uc + 3.0, 11.0, 1.7), e.p(uc, 0, 1.6), 24.0), (1024, 640))
    for nm, (x, y, d) in {"ent_Es": (66.6, -24.0, (1, 0)), "ent_N": (46.0, 51.6, (0, 1)), "ent_NW": (-24.0, 73.8, (0, 1))}.items():
        CAMERAS[nm] = (((x + d[0] * 9 - d[1] * 3, y + d[1] * 9 + d[0] * 3, 1.7), (x, y, 1.6), 24.0), (1024, 640))
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Clinical Skills Building",
                  storeys=1, notes="No free photo (view-only Street View checked). Heights from 2020 LiDAR; west sawtooth sheds, SE shed roof, tall strip, spine gable. NW addition is outside the OSM way. Side door A inferred; B, NW N door and pavilion seen in Street View.")


if __name__ == "__main__":
    main()
