"""HMRB (Heritage Medical Research Building, Foothills campus) on archkit (models/_tools/REMODEL.md).
Run inside Blender: import runpy; meta = runpy.run_path("/abs/models/HMRB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT, MK_OUTLINES. Facts and tags: refpack/REFS.md.

Axis frame (u along the long axis, bearing ~115 deg = -25.4 deg from +X; v across it, toward NNE)
maps to the model frame with M(u, v). z = 0 is G1 floor (grade on the NE side).
Entrances (OSM entrance nodes, ODbL; node ids unavailable, positions from osm_paths.json via osm_doors.py):
  - NE gable of the SE atrium arm (53.4, -12.2) + duplicate (53.2, -12.1), level 1 [position: OSM;
    3 single leaves, silver frames, arched transom, grid curtain either side, white pedway columns in front:
    seen sv 2024-06 (sv_gpu_NE_h205*); recess depth, leaf width, door height: inferred].
  - (20.0, 36.2) "Access to bicycle parking", customers only, level 0, 25 m off the footprint: not a
    building door, not modelled.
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
REFS = 0                         # no committable photo exists (refs/SOURCES.md)

WALL, GLASS, FRAME = "cf_precast_cream", "cf_glass_dark", "cf_mullion_bronze"
CLEAR, SILVER, ROOF = "cf_glass_clear", "cf_mullion_silver", "cf_roof_gravel"
LO_MERGE = {GLASS: CLEAR, FRAME: WALL, SILVER: CLEAR, "cf_concrete_grey": WALL, "cf_roof_grey": ROOF}   # lo: 3 materials

ANG = math.radians(-25.4)
CU, SU = math.cos(ANG), math.sin(ANG)


def M(u, v):
    return (u * CU - v * SU, u * SU + v * CU)


def R(pts):
    return mk.ring([M(u, v) for u, v in pts])


STOREY, N = 4.9, 5               # G1..04 floor to floor [lidar: main roof 24.5 m, 5 storeys]
Z_ROOF = N * STOREY              # 24.5 main roof (top of 04)
Z_BAYS = 4 * STOREY              # NE bays stop at 03 [plan: on 01-03, not 04/P1]
Z_PENT = 29.1                    # P1 mechanical attic, solid precast [lidar HRDEM 2020]
PAR = 0.9                        # parapet [inferred]
TOP = Z_ROOF + PAR
HEIGHT = Z_PENT + 0.4
PRECAST = (0.72, 0.65, 0.57)     # tan precast [seen sv 2024-06 NE]; was (0.88, 0.84, 0.78)
VN = 11.7                        # NE edge of the atrium arm (axis frame v)


def facade(K, w, z1, u0=0.0, u1=None, rows=None, piers=True):
    """Precast wall with groups of tall recessed windows between wide pilasters [seen uc_hero; sv 2024-06: window pairs ~1.5 m each]."""
    u1 = w.L if u1 is None else u1
    L = u1 - u0
    if L < 5:
        w.quad(K, "lo", WALL, u0, u1, 0, z1)
        return
    rows = rows or ak.rows(0, N, STOREY, sill=1.1, head=3.5)
    cols = [(a + u0, b + u0) for a, b in ak.spaced(L, 3.4, 5.2, 1.3)]
    ak.punched(K, w, 0, z1, WALL, ak.grid(cols, rows), GLASS, depth=0.35, mullion=1.25, frame=SILVER,  # pale frames [seen sv 2024-06]
               sill="cf_concrete_grey", u0=u0, u1=u1)
    if piers and len(cols) > 1:
        mids = [(cols[i][1] + cols[i + 1][0]) / 2 for i in range(len(cols) - 1)]
        ak.piers(K, w, mids, 1.2, 0.0, z1 - 0.1, 0.3, WALL)


def build():
    K = ak.Kit()
    K.tint[WALL] = PRECAST
    main = mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])         # plan outline [plan]
    ne = 33                                                               # 66.6 m NE face
    for i, w in enumerate(ak.walls(main)):
        if i != ne:
            facade(K, w, TOP)
    w = ak.walls(main)[ne]
    bays = [(27.6, 39.5), (48.1, 59.9)]                                   # bay spans along the NE wall
    for a, b in zip([0.0] + [s[1] for s in bays], [s[0] for s in bays] + [w.L]):
        facade(K, w, TOP, a, b)
    ak.parapet(K, main, Z_ROOF, PAR, WALL, WALL, ROOF)
    # Two projecting bays on the NE face, G1..03 [plan], ~3.8 m deep.
    for u0, u1 in ((-19.2, -7.4), (1.2, 13.1)):
        bay = R([(u0, 10.7), (u1, 10.7), (u1, 14.5), (u0, 14.5)])
        bw = ak.walls(bay)
        facade(K, bw[2], Z_BAYS + 0.6, rows=ak.rows(0, 4, STOREY, sill=1.1, head=3.5), piers=False)
        for s in (1, 3):
            bw[s].quad(K, "lo", WALL, 0, bw[s].L, 0, Z_BAYS + 0.6)
        ak.parapet(K, bay, Z_BAYS, 0.6, WALL, WALL, ROOF, t=0.25)
    # P1 attic over the NW two thirds, flush with the NW end wall [seen hric_hero, sat]; horizontal panel bands.
    pent = R([(-30.9, -12.0), (28.3, -12.0), (28.3, 9.2), (-27.3, 9.2), (-30.9, 5.6)])
    with K.tinted((0.93, 0.93, 0.93)):
        ak.prism(K, pent, Z_ROOF, Z_PENT, WALL, ROOF)
    pw = ak.walls(pent)
    for z in (Z_ROOF + 1.3, Z_ROOF + 2.6, Z_ROOF + 3.9):
        ak.band(K, pw[2], z, z + 0.12, 0.08, "cf_concrete_grey", 1.0, pw[2].L - 1.0, tag="hi")
    # Skylit atrium: lean-to along the SW face, arm round the SE end.
    zl, zh = 13.0, 17.5                                   # low (HSC side) and high edge [inferred]
    lo, hi = -30.9, -22.0
    K.face("lo", CLEAR, [(*M(-24.6, lo), zl), (*M(48.0, lo), zl), (*M(48.0, hi), zh), (*M(-24.6, hi), zh)],
           (*M(0, -1), 1))
    for u in [-24.6 + 4.0 * k for k in range(19)]:        # glazing bars up the slope
        ak.rod(K, "hi", SILVER, (*M(u, lo), zl + 0.04), (*M(u, hi), zh + 0.04), 0.04)
    K.face("lo", CLEAR, [(*M(-24.6, lo), zl), (*M(-24.6, hi), zh), (*M(-24.6, hi), zl)], (*M(-1, 0), 0))
    # SE arm: quarter-round glass vault, high against the HMRB SE wall, down to a vertical wall on the HSC side.
    ua, ub, vs = 48.0, 60.5, -30.9
    zs, n = 11.0, 6
    prof = [(ua + (ub - ua) * math.sin(math.pi / 2 * i / n), zs + (zh - zs) * math.cos(math.pi / 2 * i / n))
            for i in range(n + 1)]
    for (u0, z0), (u1, z1) in zip(prof, prof[1:]):
        K.face("lo", CLEAR, [(*M(u0, VN), z0), (*M(u1, VN), z1), (*M(u1, vs), z1), (*M(u0, vs), z0)], (*M(1, 0), 1))
    for u, z in prof[1:]:                                 # hoop bars along the vault
        ak.rod(K, "hi", SILVER, (*M(u, vs), z + 0.04), (*M(u, VN), z + 0.04), 0.04)
    g = ak.Wall(M(ub, VN), M(ua, VN))                     # NE gable, faces NNE [seen uc_hero]
    e0, e1 = 5.0, 9.0                                     # entrance hole u (OSM node at local u ~7)
    ak.curtain(K, g, 0, zs, CLEAR, SILVER, 0, e0, mullion=1.3, transoms=[2.4, 4.5])   # grid [seen sv 2024-06]
    ak.curtain(K, g, 0, zs, CLEAR, SILVER, e1, g.L, mullion=1.3, transoms=[2.4, 4.5])
    ak.curtain(K, g, 3.6, zs, CLEAR, SILVER, e0, e1, mullion=1.3, transoms=[4.5])
    ak.entrance(K, g, e0, e1, z=0.05, doors=3, leaf=1.05, head=2.4, top=3.6, recess=0.4, glass=CLEAR,
                frame=SILVER, wall=SILVER, stone="cf_concrete_grey")
    arch = [(ua, zs)] + prof
    K.face("lo", CLEAR, [(*M(u, VN), z) for u, z in arch], (*M(0, 1), 0))
    # Pedway N to the parkade at level 01: only the 17 m nearest HMRB (4 m wide, z 4.9-8.7) [seen uc_hero, sat].
    a, d = M(54.4, VN), (6.3 / 34.0, 33.4 / 34.0)
    nx, ny = d[1], -d[0]
    ped = mk.ring([(a[0] + nx * s + d[0] * t, a[1] + ny * s + d[1] * t) for s, t in ((-2, 0), (2, 0), (2, 17), (-2, 17))])
    ak.slab(K, ped, STOREY, STOREY + 0.6, "cf_concrete_grey")
    for i, pw_ in enumerate(ak.walls(ped)):
        if i:                                              # wall 0 would sit on the gable glass
            ak.curtain(K, pw_, STOREY + 0.6, STOREY + 3.8, CLEAR, SILVER, mullion=2.0, transoms=[STOREY + 2.0])
    K.poly("lo", "cf_roof_grey", ped, STOREY + 3.8)
    with K.tinted((0.95, 0.95, 0.95)):                     # two white columns under the pedway [seen sv 2024-06]
        for s in (-1.8, 1.8):
            ak.rod(K, "md", "cf_concrete_grey", (a[0] + nx * s + d[0] * 3.2, a[1] + ny * s + d[1] * 3.2, 0.0),
                   (a[0] + nx * s + d[0] * 3.2, a[1] + ny * s + d[1] * 3.2, STOREY), 0.3)
    return K


CAMERAS = {
    "ent_NE": (((*M(54.4, 22.7), 1.7), (*M(53.5, VN), 1.6), 24.0), (1024, 640)),
}
VIEWS = {
    "vo_hero": (((*M(-48, 38), 1.7), (*M(22, 10), 13.0), 20), (768, 307)),
    "vo_nw": (((*M(-75, 2), 1.6), (*M(-28, -4), 13.0), 22), (640, 480)),
    # Street View main entrance, view-only (renders/view_only/); pano x3_hZCCN4GnUREsBrVqgrQ, eye z 2.5 m [inferred ground]
    "sv_main_wide": ak.sv_cam(63.4, 6.5, 2.5, 205, 0, 45, (1463, 674)),
    "sv_main_z": ak.sv_cam(63.4, 6.5, 2.5, 205, 0, 14, (1463, 674)),
    "vo_ne": (((*M(62, 40), 1.6), (*M(48, 10), 13.0), 24), (640, 480)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Heritage Medical Research Building", storeys=N,
                  notes="Foothills campus; atrium SW/SE sides abut HSC (not walled)")


if __name__ == "__main__":
    main()
