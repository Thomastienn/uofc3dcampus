"""TFDL (Taylor Family Digital Library) exterior with real depth and library PBR materials
(models/_tools/REMODEL.md). Sources and every [seen]/[plan]/[lidar]/[sat]/[inferred] mark: refpack/REFS.md.
Dec 2026: the tower pattern is traced storey by storey (PATTERN) from Street View Jul/Sep 2026 and the Sep 2026
aerial, in pale green panels and dark glass; the wing veil is a see-through net; the SW strip is panelled.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/TFDL/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: TFDL.blend, TFDL.glb (hi), TFDL_md.glb, TFDL_lo.glb, meta.json, renders/.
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
REFS = 4                         # committable reference photos in refs/ (ref1-ref4)
# Cameras from the old model's photo fits (same frame).
CAMERAS = {
    "ref1_daderot": (((-26.8, 117.3, 1.7), (-14.7, 19.9, 21.3), 45.0), (768, 512)),
    "ref2_quad": (((-184.2, -27.6, 1.7), (-87.2, -16.9, 23.5), 30.0), (768, 576)),
    "ref3_jgcab": (((-128.0, 38.0, 10.0), (-16.0, 18.0, 15.0), 30.0), (768, 432)),
}
# Street View (UC Geospatial, Jun/Jul 2026) and satellite: view-only. z = LiDAR ground + 2.5 - 1.0 (our z = 0).
VIEWS = {
    "sv_W": ak.sv_cam(-68.66, -3.54, 2.7, 75, 10, 90, (1280, 800)),
    "sv_W2": ak.sv_cam(-54.9, -20.0, 2.3, 20, 0, 80, (1280, 577)),       # photo facts: refs/view_only/SHOTS.md
    "sv_Wzoom": ak.sv_cam(-54.9, -20.0, 2.3, 64, 0, 35, (1280, 577)),
    "sv_Wmain": ak.sv_cam(-54.9, -20.0, 2.3, 64, 0, 80, (1280, 577)),
    "sv_N": ak.sv_cam(-12.93, 90.1, 2.4, 190, 0, 80, (1280, 577)),
    # Sep 2026, MT/refs/view_only/sv_S_door.png; eye and heading solved from the TFDL roof line
    "sv_E": ak.sv_cam(63.0, -42.8, 2.0, 342.4, 0, 80, (1280, 577)),
    "vo_S": (((60.0, -115.0, 22.0), (24.0, -45.0, 13.0), 30.0), (1024, 640)),   # S end, inferred: no photo
    "vo_top": (((6.0, -3.0, 700.0), (6.0, -2.999, 0.0), 194.0), (768, 768)),
}
LO_MERGE = {"cf_mullion_silver": "cf_trim_white", "cf_precast_cream": "cf_trim_white", "cf_roof_white": "cf_trim_white",
            "cf_rooftop_mech": "cf_roof_grey"}   # lo tier: glass, light panels, grey roofs

# -------------------------------------------------------------------- BUILD ----
# Heights [lidar]: HRDEM datum 1108.34 m asl; z = 0 is the W entrance plaza (datum + 1.0).
ZB = -1.3                        # wall base, buried where the E/SE ground dips; LiDAR ground under the wing walls reaches origin-1.2 (world -1.0) [lidar]
F02 = 5.5                        # podium storeys F01-F02 [inferred: podium roof / 2]
POD = 11.0                       # podium roofs (wing, SW strip) [lidar 12.1 - 1.0]
POD_TOP = POD + 0.6              # podium parapet top
TOWER = [POD, 15.6, 20.15, 24.7, 29.3]   # F03..F06 floors + roof [lidar 30.3 - 1.0]
TOP = 29.6                       # thin tower coping [seen ref1]
PH = 33.7                        # penthouse top [lidar 34.7]

GLASS, WHITE, MUL, CREAM = "cf_glass_blue", "cf_trim_white", "cf_mullion_silver", "cf_precast_cream"
ROOF, ROOFW, MECH = "cf_roof_grey", "cf_roof_white", "cf_rooftop_mech"
# Tints, measured on the sunlit parts of sv_W_main (Jul 2026) and the aerial (Sep 2026).
GREEN = (0.72, 0.795, 0.755)      # opaque pale green glass panels on WHITE
JOINT = (0.42, 0.50, 0.47)       # their thin joints
NIGHT = (0.62, 0.74, 0.74)       # the one dark blue-black tower glass, on GLASS
SEA = (0.95, 1.0, 0.94)          # greener, lighter glass: F03 band, atrium, wing
PALE = (0.80, 0.80, 0.75)        # smooth grey-cream panels of the SW strip, on WHITE
VEIL = (0.66, 0.66, 0.62)        # warm grey woven steel, on WHITE
DARK = (0.45, 0.45, 0.47)        # dark frames on silver (pedway, door frames)

# Tower rectangle [plan F03-F06], CCW: SW, SE, NE, NW.
T = [(10.9, -58.42), (42.03, -45.31), (1.37, 51.27), (-29.76, 38.16)]
# Podium blocks from OSM way/539331376, snapped onto the tower faces they share.
WING = [(-16.56, 6.8), (-44.1, 12.72), (-53.36, 34.72), (-39.59, 42.83), (-13.42, 57.67),
        (-4.63, 48.74), (-29.76, 38.16)]
SW = [(-12.56, -2.69), (-25.46, -8.03), (5.36, -61.52), (6.69, -63.51),
      (29.95, -50.96), (29.64, -50.53), (10.9, -58.42)]
# Level-02 bridge to MacKimmie Block (now HNSC) [plan]; the E end runs 0.1 m into the HNSC wall
# (side rays on HNSC.glb placed by meta.json origins hit it at (45.15, 23.92) and (43.09, 27.44)).
PEDWAY = [(18.37, 10.9), (45.24, 23.96), (43.18, 27.48), (16.77, 14.7)]
# Tower wall u-ranges that run down to grade (the rest starts on the podium roof) [plan, seen].
TO_GRADE = {"S": [(20.33, 33.77)], "E": [(0.0, 1e9)], "N": [(0.0, 6.6)], "W": []}
WING_TRANSOMS = (2.6, 8.1, 10.2)
PIER_X = 34.0                    # pedway piers: 0.68 of the way to MacKimmie, sighted from the sv_N pano
ENTRANCE = (34.05, 44.37)        # W face under the tower between the wing and the SW strip
# E face grade cuts (u0, u1, top, floor) [seen la_E1/E2]: doors + flanking white piers under the pedway, service pair.
E_HOLES = [(59.0, 67.0, F02 - 0.4, 0.08), (91.5, 93.5, 2.45, -0.25)]
# Twin roof ducts in the tower frame (a east, b north) [seen aerial Sep 2026].
DUCTS = [[(-12.1, 13), (-12.1, 33.2), (-1.2, 33.2)], [(-10.0, 13), (-10.0, 31.1), (-1.2, 31.1)],
         [(-12.1, -13.5), (-12.1, -36.2), (-1.2, -36.2)], [(-10.0, -13.5), (-10.0, -34.1), (-1.2, -34.1)],
         [(11.9, -13.5), (11.9, -24.3), (3.0, -24.3), (3.0, -22.2)], [(9.7, -13.5), (9.7, -20.8), (7.8, -20.8)],
         [(11.9, 13), (11.9, 21.0), (8.0, 21.0)], [(9.7, 13), (9.7, 18.8), (8.0, 18.8)]]

# Facade pattern, one string per storey along the wall, read off rectified photos cell by cell:
# "#" dark glass, "." opaque green panel, "=" lighter green vision glass. Rows F01..F06.
# N [seen ref1 2013, the same in sv_N Jul 2026]; W F04-F06 [seen sv_W_main Jul 2026] up to cell 96, behind trees
# beyond [inferred: the same rhythm]; E [seen aerial Sep 2026 and MT sv_S_door Sep 2026], F01-F02 N of the pedway in shade
# [inferred]. S has no photo from 2020 or later: the N end mirrored, E rows wrapped to grade [inferred].
PATTERN = {
    "N": ["#..#####" + "=" * 32,
          ".###.###" + "=" * 32,
          "##.###" + "=" * 34,
          "...###.###...##..##.#.########..##..##..",
          "###....####..###...#..##..#.##......##..",
          "#..#.####....##..####.##.#..####..#..##."],
    "W": ["=" * 140] * 3 + [
          ".......................#####..##.#..##..##..##..###.....##......####..##..##..........###.##....##..#.##......####..##.....###...##..#..##..",
          ".#...#####..#####..###.#..####..#.##....##.#..#####...##..##.#....####..##..###..##.#####..#.#....#.####..##....###..##.#...####..##...###..",
          "#..#.######.##...#..####..##..#.##..#####.##..##....##..##..#.##..####..####.....##.#..##..##.#.####..##..#...####..##.#..##....####..#.##.."],
    "E": ["............#.#.................#........###############..#...###.....#....#............................#.....##......#....##....#...#......",
          "....####...#....##.#.....#......#....###...##..##........####......####..##.....#.......#...##....#..#....#...####......#..###..##..####.##.",
          "......##......##....##..####......####................###...#......####..##.....#.....####..####...#.###..##..##.#######..####....#######...",
          ".....#..##....######.#....#.....#...##...##............##......##..........##...#.......#.#...#####.........###.##......#######..####.......",
          ".......###....####..#...#...##....#.......#####..................##.......##....#...##....###...##..###.####..#...####..######..#####.#...##",
          "................##...#....#.....#...#.........#####...............###..#..###.......##....####..######..##.....##.....#####.##..##..##....#."],
}
PATTERN["S"] = ["=" * 24 + PATTERN["E"][k][15::-1] for k in (0, 1)] + [r[::-1] for r in PATTERN["N"][2:]]


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level (1.7 m over the local ground) camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


# Entrance review cameras, eye level. ent_W matches the pre-entrance-kit render (before/after pair).
_E = ak.Wall(T[1], T[2])
CAMERAS |= {
    "ent_W": (((-24.77, -2.06, 1.7), (-14.63, 2.21, 2.4), 24.0), (1024, 640)),
    "ent_E": eye(_E, 63.0, 12.0, -2.0, z=0.9, tz=1.8),
    "ent_E2": eye(_E, 66.0, 13.0, 12.0, z=1.3, tz=0.5),
    "ent_Esvc": eye(_E, 92.5, 9.0, -3.0, z=1.45, tz=1.2),
    "vo_mesh": (((-66.0, 2.0, 3.0), (-45.0, 14.0, 7.5), 30.0), (1024, 640)),   # veil corner, close
    "ent_Nexit": eye(ak.Wall(WING[4], WING[3]), 27.8, 8.0, -2.0),
}


def tower_frame(a, b):
    """Tower axes: a metres east across (W face -16.9, E +16.9), b metres north along (S -52.4, N +52.4)."""
    return (6.135 + 0.9217 * a - 0.388 * b, -3.575 + 0.388 * a + 0.9217 * b)


def pattern(K, w, name, row, a, b, z0, z1, holes=()):
    """One storey of the flush curtain wall between a and b: dark glass, green panels, vision glass (lo),
    a thin projecting fin at the N or far edge of each dark strip (hi) [seen MT sv_S_door, Sep 2026]."""
    cells = PATTERN[name][row]
    p = w.L / len(cells)
    edges = sorted({a, b, *(i * p for i in range(1, len(cells)) if cells[i] != cells[i - 1] and a < i * p < b),
                    *(x for h in holes for x in h[:2] if a < x < b)})
    for u, v in zip(edges, edges[1:]):
        c = cells[min(int((u + v) / 2 / p), len(cells) - 1)]
        zb = max([z0, *(h[2] for h in holes if h[0] < (u + v) / 2 < h[1])])
        if zb >= z1:
            continue
        with K.tinted({"#": NIGHT, "=": SEA, ".": GREEN}[c]):
            w.quad(K, "lo", WHITE if c == "." else GLASS, u, v, zb, z1)
        if c == "#" and v < b - 0.2 and zb == z0:
            with K.tinted((0.92, 0.95, 0.93)):
                w.box(K, "hi", WHITE, v - 0.03, v + 0.03, max(z0, 0.35) + 0.04, z1 - 0.04, 0.0, 0.28)


def joints(K, w, name, a, b, rows, holes=()):
    """Thin flush joints of the curtain wall: one every 2 cells (~1.5 m), two level ones per storey (hi) [seen sv_W_main, ref1]."""
    n = len(PATTERN[name][0])
    with K.tinted(JOINT):
        for u in (i * w.L / n for i in range(2, n, 2)):
            if not a + 0.1 < u < b - 0.1:
                continue
            zb = max([rows[0][0], *(h[2] for h in holes if h[0] - 0.05 < u < h[1] + 0.05)])
            w.quad(K, "hi", WHITE, u - 0.02, u + 0.02, zb, rows[-1][1], 0.03)
        for z0, z1 in rows:
            for z in (z0, z0 + 0.2 * (z1 - z0), z0 + 0.6 * (z1 - z0)):
                us = [a, *(x for h in holes if z < h[2] for x in h[:2] if a < x < b), b]
                for u, v in zip(us[::2], us[1::2]):
                    w.quad(K, "hi", WHITE, u, v, z - 0.02, z + 0.02, 0.035)


def tower(K):
    low, high = [(ZB, F02), (F02, POD)], list(zip(TOWER, TOWER[1:]))
    for name, w in zip("SENW", ak.walls(T)):
        cuts = sorted({0.0, w.L, *(min(x, w.L) for r in TO_GRADE[name] for x in r)})
        for a, b in zip(cuts, cuts[1:]):
            grade = any(r[0] <= a and min(r[1], w.L) >= b for r in TO_GRADE[name])
            holes = E_HOLES if grade and name == "E" else []
            rows = low + high if grade else high
            for k, (z0, z1) in enumerate(rows, 6 - len(rows)):
                pattern(K, w, name, k, a, b, z0, z1, holes if k == 0 else ())
            w.quad(K, "lo", WHITE, a, b, TOWER[-1], TOP)                 # roof-edge fascia
            joints(K, w, name, a, b, rows, holes)
        if name == "W":
            entrance_W(K, w)
        if name == "E":
            entrances_E(K, w)
    ak.parapet(K, T, TOWER[-1], TOP - TOWER[-1], WHITE, MUL, ROOF, t=0.25)


def entrance_W(K, w):
    """Main entrance [seen sv14_W1/W2, seen sv 2026-07 sv_W_main_zoom, OSM node 2328301709 (wheelchair=yes)]: storefront recessed
    0.5 m, 4 leaves S of centre, sidelights, level plaza (no steps); light-grey canopy [seen sv 2026-07] with a deep fascia on one front column and
    hangers up to the 2-storey atrium curtain wall [seen sv 2026-07]. Opener post [inferred; not visible in sv 2026-07]."""
    e0, e1 = ENTRANCE
    ak.entrance(K, w, e0, e1, z=0.05, doors=4, at=40.5, head=2.4, top=3.6, recess=0.5, glass=GLASS,
                frame=MUL, wall=WHITE, stone=(CREAM, (0.8, 0.8, 0.8)),
                canopy=dict(out=2.6, z=4.2, fascia=0.4, u=(e0 + 0.1, e1 - 0.3), cols=[e0 + 0.4], mat=(WHITE, (0.78, 0.8, 0.82))),
                opener=(43.6, 1.0))
    with K.tinted((0.8, 0.8, 0.8)):
        w.quad(K, "lo", CREAM, e0, e1, ZB, 0.05)                         # threshold
    with K.tinted(SEA):                                                  # dark green glass, thin grid [seen sv_W_main_zoom 2026]
        ak.curtain(K, w, 3.6, POD, GLASS, MUL, e0, e1, mullion=1.15, transoms=[4.6, 6.9, 8.2, 9.5], bar=(0.05, 0.08))
    k = round((e1 - e0) / 1.15)
    with K.tinted(DARK):                                                 # canopy hangers, on the mullions
        for i in range(1, k):
            u = e0 + i * (e1 - e0) / k
            ak.rod(K, "hi", MUL, w.p(u, 2.3, 4.22), w.p(u, 0.06, 6.6), 0.03)


def entrances_E(K, w):
    """E entrance under the pedway [seen la_E2, OSM node 12215142006]: 4 leaves, dark 2-row transom
    up to the pedway, white piers, 5 steps with 3 handrails, ramp N along the wall [seen la_E1], opener
    post. Service pair N of it [seen la_E1; position inferred]: solid leaves, no transom. Concrete plinth."""
    ak.entrance(K, w, 60.0, 66.0, z=0.08, doors=4, leaf=0.92, top=F02 - 0.4, glass=GLASS, frame=MUL,
                wall=WHITE, stone=(CREAM, (0.8, 0.8, 0.8)), transom=(0.4, 0.4, 0.45),
                steps=dict(ground=-0.8, n=5, run=0.35, landing=2.6, u=(58.6, 66.6), rails=[58.75, 63.0, 66.45]),
                ramp=dict(length=9.0, drop=0.48, width=1.8), opener=(66.2, 1.2))
    ak.entrance(K, w, 91.5, 93.5, z=-0.25, leaf=0.85, head=2.35, top=2.45, recess=0.12,
                glass=(WHITE, (0.92, 0.92, 0.94)), frame=MUL, wall=MUL)
    for a, b in ((59.0, 60.0), (66.0, 67.0)):                            # white piers flanking the doors
        w.quad(K, "lo", WHITE, a, b, ZB, F02 - 0.4)
        w.box(K, "md", WHITE, a + 0.01, b - 0.01, ZB + 0.01, F02 - 0.41, 0, 0.06)
    with K.tinted((0.8, 0.8, 0.8)):
        for a, b, z in ((60.0, 66.0, 0.08), (91.5, 93.5, -0.25)):        # sills under the doors
            w.quad(K, "lo", CREAM, a, b, ZB, z)
    with K.tinted((0.72, 0.74, 0.77)):                                   # grey concrete base [seen la_E1]
        for a, b in ((0.0, 58.5), (67.1, 91.4), (93.6, w.L)):
            w.box(K, "md", CREAM, a, b, ZB + 0.01, 0.3, 0, 0.04)


def on_tower(w):
    return ak.on_ring(w.p(w.L / 2, 0, 0)[:2], T, 0.1, True)


def glazing(K, w, u0=0.0, u1=None):
    """Wing curtain wall: thin silver grid, the F02 slab only a darker glass stripe [seen ref1, sv_N Jul 2026]."""
    with K.tinted(SEA):
        ak.curtain(K, w, ZB, POD, GLASS, MUL, u0, u1, mullion=1.5, transoms=WING_TRANSOMS, bar=(0.05, 0.08))
    with K.tinted(NIGHT):
        w.quad(K, "md", GLASS, u0, w.L if u1 is None else u1, 4.9, 6.0, 0.03)


def wing(K):
    """NW wing, 2 storeys: glass NW/NE faces [seen ref1, sv_N], mesh-screened W/S faces [seen sv_W2]."""
    ring = mk.ring(WING)
    for w in ak.walls(ring):
        if on_tower(w):
            continue
        if w.a == WING[4]:                                               # NE face with the exit door
            wing_exit(K, w)
        else:
            glazing(K, w)
        w.quad(K, "lo", MUL, 0, w.L, POD, POD_TOP)                       # metal fascia under the coping
    ak.parapet(K, ring, POD, POD_TOP - POD, WHITE, MUL, ROOFW)
    mesh(K)


def wing_exit(K, w):
    """Exit near the wing's N corner [OSM node 12251409190 at the corner; bay and door inferred]: one
    glazed leaf in the curtain bay 1.5-3 m from the corner, the curtain split around it."""
    p = w.L / round(w.L / 1.5)                                           # the curtain's mullion pitch
    a, b = 18 * p + 0.03, 19 * p - 0.03                                  # bay 18 of 20, between its mullions
    for u0, u1 in ((0, a), (b, w.L)):
        glazing(K, w, u0, u1)
    ak.entrance(K, w, a, b, doors=1, head=2.3, top=2.45, recess=0.15, glass=GLASS, frame=MUL, wall=MUL)
    with K.tinted(SEA):
        w.quad(K, "lo", GLASS, a, b, 2.45, POD)
        for z in (2.475, *WING_TRANSOMS, POD - 0.03):                    # 1 cm into the bay mullions, thinner
            w.box(K, "md", MUL, a - 0.01, b + 0.01, z - 0.02, z + 0.02, 0, 0.055)   # and shallower: no shared planes
    with K.tinted(NIGHT):
        w.quad(K, "md", GLASS, a, b, 4.9, 6.0, 0.03)
    with K.tinted(DARK):
        w.quad(K, "lo", MUL, a, b, ZB, 0.0)                              # sill


def mesh(K):
    """See-through woven steel veil [seen sv_W2, sv_W_main Jul 2026]: 1.1 m proud of the NW wing W face and the W
    20 m of its S face, from 5 m to above the parapet, its lower edge bent outward on struts; light posts
    at 6 m. A net of thin strips, a bit under half open (md); a solid sheet of the mixed colour in lo."""
    a, c = (-53.36, 34.72), (-44.1, 12.72)
    s = ak.Wall(c, (-16.56, 6.8))
    corner = ak.offset_ring([a, c, s.p(20.0, 0, 0)[:2]], 1.1)[1]          # mitred corner
    z0, z1, zl, out = 5.0, POD_TOP + 0.5, 4.3, 0.45
    for w in (ak.Wall(ak.Wall(a, c).p(0, 1.1, 0)[:2], corner), ak.Wall(corner, s.p(20.0, 1.1, 0)[:2])):
        with K.tinted((0.50, 0.505, 0.47)):
            for f in (1, -1):
                w.quad(K, "lo_only", WHITE, 0, w.L, zl, z1, 0, f)
        with K.tinted(VEIL):
            n = round(w.L / 0.2)
            for i in range(n):
                u = (i + 0.3) * w.L / n
                w.quad(K, "md", WHITE, u, u + 0.065, z0, z1)
                K.face("md", WHITE, [w.p(u, out, zl), w.p(u + 0.065, out, zl), w.p(u + 0.065, 0, z0), w.p(u, 0, z0)], (*w.n, 0))
            n = round((z1 - z0) / 0.2)
            for i in range(n):
                z = z0 + (i + 0.3) * (z1 - z0) / n
                w.quad(K, "md", WHITE, 0, w.L, z, z + 0.065, 0.01)
        bays = max(1, round(w.L / 6.0))
        with K.tinted((0.88, 0.88, 0.84)):
            ak.rod(K, "md", WHITE, w.p(0, out, zl), w.p(w.L, out, zl), 0.05)          # bent lower edge
            ak.rod(K, "md", WHITE, w.p(0, 0, z1), w.p(w.L, 0, z1), 0.05)
            for i in range(bays + 1):
                u = min(max(i * w.L / bays, 0.06), w.L - 0.06)
                w.box(K, "hi", WHITE, u - 0.05, u + 0.05, z0, z1 - 0.06, 0.02, 0.1)
                for p, q in ((w.p(u, -1.08, zl + 0.7), w.p(u, out, zl)), (w.p(u, -1.08, z0 + 2.6), w.p(u, 0, z0 + 2.6)),
                             (w.p(u, -0.9, z1 - 0.3), w.p(u, 0, z1 - 0.3))):
                    ak.rod(K, "hi", WHITE, p, q, 0.05)                    # struts back to the slab and parapet


def sw_block(K):
    """Smooth grey-cream panel strip SW of the tower, one tall storey [plan, lidar]; panels ~1.3 m wide with thin
    joints and one full-height green glass strip beside Craigie Hall [seen sv_W_main_zoom, sv_W2 Jul 2026]."""
    ring = mk.ring(SW)
    levels = (2.6, 5.1, 6.2, 8.8, 10.8)
    for w in ak.walls(ring):
        if on_tower(w):
            continue
        glass = (4.75, 6.45) if w.n[0] < -0.8 and w.L > 50 else None
        with K.tinted(PALE):
            for a, b in ((0, glass[0]), (glass[1], w.L)) if glass else ((0, w.L),):
                w.quad(K, "lo", WHITE, a, b, ZB, POD_TOP)
        if glass:
            with K.tinted(GREEN):
                w.quad(K, "lo", WHITE, *glass, ZB, POD_TOP)
        if w.L < 3:
            continue
        with K.tinted(tuple(0.72 * c for c in PALE)):
            for i in range(1, round(w.L / 1.3)):
                u = i * w.L / round(w.L / 1.3)
                if not glass or not glass[0] - 0.4 < u < glass[1] + 0.4:
                    w.quad(K, "hi", WHITE, u - 0.015, u + 0.015, ZB, POD_TOP, 0.03)
            for z in levels:
                w.quad(K, "hi", WHITE, 0, w.L, z - 0.015, z + 0.015, 0.035)
        if glass:
            with K.tinted(JOINT):                                        # its frame, and a flush door-like panel at the foot
                for u in (glass[0], glass[1], 5.92):
                    w.box(K, "hi", WHITE, u - 0.025, u + 0.025, ZB, POD_TOP - 0.05, 0, 0.05)
                for u in (4.95, 5.72):
                    w.quad(K, "hi", WHITE, u - 0.015, u + 0.015, 0.05, 2.45, 0.03)
                w.quad(K, "hi", WHITE, 4.95, 5.72, 2.42, 2.45, 0.03)
            w.box(K, "hi", MUL, 3.55, 3.95, 3.45, 3.6, 0, 0.3)            # wall lamp [seen sv_W_main_zoom]
    ak.parapet(K, ring, POD, POD_TOP - POD, WHITE, MUL, ROOFW)


def pedway(K):
    """Level-02 bridge to MacKimmie Block [plan]: all glass, a dark band below, a light vision band, a grey band above,
    light roof, on one pair of concrete piers [seen MT sv_S_zoom Sep 2026, sv_N Jul 2026, aerial]."""
    for i in (0, 2):                                                     # long sides only; the ends abut buildings
        w = ak.Wall(PEDWAY[i], PEDWAY[i + 1])
        ak.curtain(K, w, F02 + 0.9, F02 + 3.0, GLASS, MUL, mullion=1.6, bar=(0.05, 0.08))
        with K.tinted(NIGHT):
            w.quad(K, "lo", GLASS, 0, w.L, F02 - 0.4, F02 + 0.9)
        with K.tinted((0.40, 0.44, 0.44)):
            w.quad(K, "lo", WHITE, 0, w.L, F02 + 3.0, F02 + 4.3)
        u = max(range(int(w.L)), key=lambda u: -abs(w.p(u, 0, 0)[0] - PIER_X))
        with K.tinted((0.86, 0.87, 0.88)):
            w.box(K, "md", CREAM, u - 0.45, u + 0.45, ZB, F02 + 4.25, -0.4, 0.5, back=True)
    K.poly("lo", ROOFW, PEDWAY, F02 + 4.3)
    with K.tinted(DARK):
        K.poly("lo", MUL, PEDWAY, F02 - 0.4, up=False)


def roof(K):
    """Penthouse and roof structures [plan P1, lidar], ducts, sheet seams and antennas [seen aerial Sep 2026, sv_W_main]."""
    ph, core, north, s1, s2 = [mk.ring(p["exterior"]) for p in O["floors"]["P1"]["polygons"]]
    with K.tinted((0.84, 0.86, 0.83)):                                   # pale screen walls [seen sv_W_main]
        ak.prism(K, ph, TOWER[-1], PH, WHITE)
    ak.parapet(K, ph, PH - 0.5, 0.5, WHITE, MUL, ROOF)
    ak.prism(K, core, TOWER[-1], PH + 0.5, MECH, ROOF)                   # SE stair/elevator core [lidar 35]
    ak.prism(K, north, TOWER[-1], 31.7, MECH, ROOF)                      # N mechanical box [lidar 32.5]
    for r in (s1, s2):
        ak.prism(K, r, TOWER[-1], 31.4, MECH, ROOF, tag="hi")
    with K.tinted((0.72, 0.72, 0.72)):                                   # seams of the ribbed sheet, across the building
        for i in range(48):
            b = -51.0 + i * 2.17
            K.poly("hi", ROOF, [tower_frame(x, y) for x, y in ((-16.5, b), (16.5, b), (16.5, b + 0.14), (-16.5, b + 0.14))], TOWER[-1] + 0.04)
        for i in range(12):
            b = -12.0 + i * 2.17
            K.poly("hi", ROOF, [tower_frame(x, y) for x, y in ((-12.6, b), (12.0, b), (12.0, b + 0.14), (-12.6, b + 0.14))], PH - 0.46)
    with K.tinted((0.88, 0.89, 0.9)):
        for path in DUCTS:                                                   # fat round-topped ducts on low stands
            pts = [tower_frame(a, b) for a, b in path]
            for k, (p, q) in enumerate(zip(pts, pts[1:])):
                w, h = ak.Wall(p, q), 0.9 - 0.03 * k                      # unequal widths: no shared planes at elbows
                z0, z1 = 29.7 + 0.02 * k, 31.0 - 0.02 * k
                w.box(K, "md", WHITE, -h if k else 0, w.L + h, z0, z1, -h, h, back=True)
                w.box(K, "hi", WHITE, (-h if k else 0) + 0.35, w.L + h - 0.35, z1, z1 + 0.35, -h + 0.35, h - 0.35, back=True)
    for a, b in ((5, 40), (-6, 44), (8, 28), (-4, -24), (6, -48), (-8, -46)):   # roof hatches and vents
        ak.prism(K, mk.rect(*tower_frame(a, b), 0.8, 0.8, 23), TOWER[-1], 29.9, MECH, MECH, tag="hi")
    for b in (9.6, 10.6, 11.8, -7.0, -8.2, -9.4):                        # two antenna groups on the W edge [seen sv_W_main]
        ak.prism(K, mk.rect(*tower_frame(-13.4, b), 0.22, 0.22, 23), PH - 0.5, PH + 1.6, WHITE, WHITE, tag="hi")


def build():
    K = ak.Kit()
    K.tint[ROOF] = (0.94, 0.925, 0.885)                                   # brownish grey sheet [seen aerial Sep 2026]
    K.tint[ROOFW] = (0.72, 0.715, 0.69)                                  # light grey podium membrane [same]
    K.tint[MECH] = (0.92, 0.91, 0.87)
    tower(K)
    wing(K)
    sw_block(K)
    pedway(K)
    roof(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  osm="way/539331376", name="Taylor Family Digital Library", storeys=6)


if __name__ == "__main__":
    main()
