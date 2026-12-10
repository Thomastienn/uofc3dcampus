"""KA: Kananaskis Hall (1965 Y-plan residence) on the archkit pipeline (models/_tools/REMODEL.md).
References, sources and the [seen]/[lidar]/[inferred] ledger: refpack/REFS.md.

Run inside Blender:  import runpy; runpy.run_path("/abs/models/KA/build.py")["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex mean of OSM way/25619423 (outlines.json);
z = 0 = grade at the main (east) entrance. Heights [lidar] NRCan HRDEM 1 m, datum + 0.3 = z 0.

OSM entrance nodes (osm_doors.py; Overpass blocked, so no node ids, positions from osm_paths.json):
  east junction vertex 25 (10.8, -1.3) entrance=yes  -> main entrance [seen sv Jul 2026 + ref1], position OSM
  SW junction vertex 10 (-3.9, -6.8)   entrance=yes  -> second entrance; door hidden by dumpster/truck in sv
                                          Aug 2026, look [inferred]
  south wing end vertex 23 (15.1, -26.6) entrance=exit -> service exit; not visible in sv Aug 2026, [inferred]
  (-43.0, 26.3) access=private entrance=yes lies 18 m off the footprint: not modelled (not seen in sv Aug 2026).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or "KA"
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                          # ref1_grizzwald (PD), ref2_qyd_aerial (CC BY 2.5)
LO_MERGE = {"cf_concrete_grey": "cf_precast_cream", "cf_glass_dark": "cf_glass_blue",
            "cf_mullion_silver": "cf_precast_cream", "cf_metal_white": "cf_precast_cream",
            "cf_rooftop_mech": "cf_roof_gravel"}

# ------------------------------------------------------------------ heights (z 0 = entrance grade) ----
SK = -0.4                         # wall foot, under the render ground [lidar: ground +0.0..+0.3 above datum]
BASE = 1.65                       # half-sunk basement with low windows [seen ref1]
STOREY = 2.75                     # 7 window rows [seen ref1; osm levels=7]
ROOF = BASE + 7 * STOREY          # 20.9 wing roof [lidar 21.0]
WING_TOP = ROOF + 0.3             # wing parapet
CORE_Z = 24.6                     # hexagonal centre [lidar 24.9 - 0.3]
PENT_TOP = 26.6                   # set-back penthouse [lidar 26.9 - 0.3]
PLANT = [(-0.4, 4.2, 6.0, 3.2, 60, 29.0), (4.2, 0.4, 3.5, 2.2, 0, 28.4)]   # [lidar] top 29.8 (p99 29.2) - 0.3, [sat] boxes
RED, TEAL = (0.78, 0.16, 0.16), (0.55, 0.80, 0.74)
PANELS = [(RED, RED), ("D", TEAL), (TEAL, "D"), (RED, "D"), (TEAL, RED), ("D", RED), (RED, TEAL)]
WALL, GLASS, SILL = "cf_precast_cream", "cf_glass_blue", "cf_concrete_grey"
MUL, DARK, PANEL = "cf_mullion_silver", "cf_glass_dark", "cf_metal_white"
K_WALL = (0.86, 0.83, 0.77)       # tan precast [seen vo_ucal_ka_exterior, sv Jul/Aug 2026: grey-buff, duller than before; ref1 of 2006 looks whiter]

# OSM ring indices (same as the old build)
CORE = [7, 13, 24, 26, 35, 38]
WINGS = [[38, 0, 1, 2, 3, 5, 6, 7], [13, 15, 16, 18, 19, 23, 24], [26, 27, 28, 29, 30, 32, 34, 35]]
LONG = {(38, 0), (6, 7), (13, 15), (23, 24), (26, 27), (34, 35)}
ENDS = {(2, 3), (18, 19), (29, 30)}

# eye-level cameras; ent_* from the junction chords, see build()
CAMERAS = {"ref1_grizzwald": ({"loc": [100.24, -19.85, 1.6], "euler": [1.6921, -0.0079, 1.4028], "lens": 46.75},
                              (768, 576))}   # old fit: 6 points, eye 1.6 m, rms 6.9 px; junction = east one [inferred]

# view-only Street View matches (pano lat/lon -> model frame, eye 2.5 m; (c) Google, never committed)
VIEWS = {"sv_entE": ak.sv_cam(24.38, -0.98, 2.5, 270, 0, 80, (1280, 577)),
         "sv_entE_door": ak.sv_cam(24.38, -0.98, 2.5, 245, 0, 60, (1280, 577))}


def rows():
    return [(BASE + k * STOREY + 0.85, BASE + k * STOREY + 2.25) for k in range(7)]


def windows(us, w_half, lows=True):
    """Window openings centred on u in us: basement slot + 7 rows."""
    return [(u - w_half, u + w_half, z0, z1) for u in us for z0, z1 in ([(0.2, 0.95)] if lows else []) + rows()]


def piers(K, w, us, top, z0=SK, width=0.45):
    ak.piers(K, w, [min(max(u, 0.23), w.L - 0.23) for u in us], width, z0, top, 0.25, WALL)


def wing_long(K, w):
    """Pier-and-spandrel frame, one wide window (centre mullion) per ~3.75 m bay [seen ref1]."""
    n = max(1, round(w.L / 3.75))
    bay = w.L / n
    ops = windows([(i + 0.5) * bay for i in range(n)], bay / 2 - 0.38)
    ak.punched(K, w, SK, WING_TOP, WALL, ops, GLASS, depth=0.2, mullion=1.5, frame=MUL, sill=SILL)
    piers(K, w, [i * bay for i in range(n + 1)], WING_TOP - 0.1)


def wing_short(K, w, skip=()):
    ops = windows([w.L / 2], min(0.8, w.L / 2 - 0.6), lows=False) if w.L >= 2.8 and not skip else []
    ak.punched(K, w, SK, WING_TOP, WALL, ops, GLASS, depth=0.2, mullion=1.5, frame=MUL, sill=SILL)


def strip(K, w, u0, u1, z0):
    """Red / dark / teal infill panels of the stair glazing, two columns [seen vo_ucal_ka_exterior]."""
    mid = (u0 + u1) / 2
    n = 14
    for k in range(n):
        za, zb = z0 + (ROOF - z0) * k / n, z0 + (ROOF - z0) * (k + 1) / n
        for (a, b), c in zip(((u0, mid), (mid, u1)), PANELS[k % len(PANELS)]):
            with K.tinted(c if c != "D" else (1, 1, 1)):
                w.quad(K, "md", DARK if c == "D" else PANEL, a + 0.05, b - 0.05, za + 0.07, zb - 0.07, o=0.05)
    w.quad(K, "lo_only", DARK, u0, u1, z0, ROOF, o=0.02)


def wing_end(K, w, blank=False):
    """Wing end: plain precast with the central panel strip [seen vo_ucal_ka_exterior; other ends inferred].
    blank: west end, plain wall without windows or strip [seen sv Aug 2026 faceW]."""
    c = w.L / 2
    ak.punched(K, w, SK, WING_TOP, WALL, [], GLASS)
    if blank:
        return
    strip(K, w, c - 1.6, c + 1.6, BASE)
    piers(K, w, [c - 1.8, c + 1.8], WING_TOP - 0.1, width=0.4)


def louvres(K, w):
    gap = (w.L - 1.2) / 3
    for i in range(3):
        for j in range(4):
            z = 23.3 + j * 0.27
            ak.band(K, w, z, z + 0.1, 0.06, "cf_rooftop_mech", 0.6 + i * gap + 0.25, 0.6 + (i + 1) * gap - 0.25, tag="hi")


def junction(K, w, door=None):
    """Chamfer between two wings: window, panel strip, window; runs up into the hex core [seen ref1].
    door = (u0, u1) of an entrance hole (z 0..3.0) or None."""
    L, c = w.L, w.L / 2
    keep = [u for u in (1.65, L - 1.65) if door is None or not (door[0] - 1.3 < u < door[1] + 1.3)]
    ops = windows(keep, 0.95)
    hole_top = 3.0
    if door is None:
        ak.punched(K, w, SK, CORE_Z, WALL, ops, GLASS, depth=0.2, mullion=1.5, frame=MUL, sill=SILL)
        with K.tinted(RED):
            w.quad(K, "md", PANEL, c - 1.0, c + 1.0, 0.0, BASE, o=0.05)
        strip(K, w, c - 1.0, c + 1.0, BASE)
    else:
        ak.punched(K, w, SK, CORE_Z, WALL, [o for o in ops if o[1] <= door[0]], GLASS, depth=0.2, mullion=1.5,
                   frame=MUL, sill=SILL, u0=0.0, u1=door[0])
        ak.punched(K, w, SK, CORE_Z, WALL, [o for o in ops if o[0] >= door[1]], GLASS, depth=0.2, mullion=1.5,
                   frame=MUL, sill=SILL, u0=door[1], u1=L)
        w.quad(K, "lo", WALL, door[0], door[1], hole_top, CORE_Z)
        w.quad(K, "lo", WALL, door[0], door[1], SK, 0.0)
        s0 = (door[0] + door[1]) / 2
        strip(K, w, s0 - 1.0, s0 + 1.0, hole_top + 0.55)
    piers(K, w, [0.23, 3.15, L - 3.15, L - 0.23], ROOF, z0=SK + 0.05)
    louvres(K, w)


def root(K, w):
    """Core face above a wing roof: plain precast with louvre slots [seen vo_ucal_ka_exterior]."""
    w.quad(K, "lo", WALL, 0, w.L, ROOF, CORE_Z)
    louvres(K, w)


def main_entrance(K, w, u0, u1):
    """East junction, door [seen ref1, sv Jul 2026 entE_door]: dark-framed glazed double door in a recess
    between piers, flat soffit and NO projecting canopy [seen sv Jul 2026, tree in the way], 3 shallow steps
    up from the path [seen sv Jul 2026], brick planter wall with stone cap right of the steps [seen sv Jul 2026],
    wider dark panel beside the glazed leaves [seen sv Jul 2026]; transom not visible so rendered dark
    [seen sv Jul 2026]; leaf width, recess depth, step size [inferred]."""
    c = (u0 + u1) / 2
    dk = (MUL, (0.13, 0.13, 0.14))
    ak.entrance(K, w, u0, u1, z=0.0, doors=2, leaf=0.95, at=c - 0.55, head=2.3, top=3.0, recess=0.4, glass=GLASS,
                frame=dk, wall=WALL, stone=SILL, transom=(0.2, 0.2, 0.22),
                steps=dict(ground=-0.45, n=3, run=0.33, landing=0.6, u=(u0 + 0.1, u1 - 0.1)))
    g = -0.4 + 0.03                                         # dark solid panel over the right sidelight
    with K.tinted((1, 1, 1)):
        w.quad(K, "md", DARK, c + 0.45, u1 - 0.05, 0.12, 2.3, o=g)
    with K.tinted((0.42, 0.22, 0.17)):                      # brick planter wall, stone cap
        w.box(K, "md", SILL, u1 + 0.15, u1 + 1.6, -0.45, 0.55, 0.0, 1.5, back=True)
    w.box(K, "md", SILL, u1 + 0.1, u1 + 1.65, 0.55, 0.62, -0.05, 1.55, back=True)


def build():
    K = ak.Kit()
    K.tint[WALL] = K_WALL
    ring = mk.ring(O["osm_footprint"])
    P = lambda i: ring[i]
    cams = {}
    # --- wings
    for ids in WINGS:
        wr = [P(i) for i in ids]
        assert mk.area(wr) > 0
        for k in range(len(wr) - 1):
            e, w = (ids[k], ids[k + 1]), ak.Wall(wr[k], wr[k + 1])
            if e == (19, 23):
                u1 = w.L - 0.3
                for a, b in ((0.0, u1 - 1.3), (u1, w.L)):
                    ak.punched(K, w, SK, WING_TOP, WALL, [], GLASS, u0=a, u1=b)
                w.quad(K, "lo", WALL, u1 - 1.3, u1, 2.2, WING_TOP)
                w.quad(K, "lo", WALL, u1 - 1.3, u1, SK, 0.0)
                ak.entrance(K, w, u1 - 1.3, u1, z=0.0, doors=1, leaf=0.95, head=2.2, top=2.2, recess=0.15,
                            glass=(PANEL, (0.62, 0.64, 0.66)), frame=MUL, wall=WALL, stone=SILL,
                            canopy=dict(out=0.8, z=2.45, thick=0.15, u=(u1 - 1.5, u1 + 0.2), mat=SILL, soffit=SILL))
                cams["ent_exit"] = ((w.p(u1 - 0.5 + 2, 8, 1.7), w.p(u1 - 0.5, 0, 1.5), 24.0), (1024, 640))
            elif e in LONG:
                wing_long(K, w)
            elif e in ENDS:
                wing_end(K, w, blank=e == (2, 3))
            else:
                wing_short(K, w)
        ak.parapet(K, wr, ROOF, WING_TOP - ROOF, WALL, WALL, "cf_roof_gravel")
    # --- hex centre: junction chords (0, 2, 4), wing roots between
    hexa = [P(i) for i in CORE]
    assert mk.area(hexa) > 0
    for k in range(6):
        w = ak.Wall(hexa[k], hexa[(k + 1) % 6])
        if k == 2:                                          # east junction: main entrance, OSM vertex 25
            u0, u1 = w.L / 2 - 1.6, w.L / 2 + 1.6
            junction(K, w, door=(u0 - 0.0, u1 + 0.0))
            main_entrance(K, w, u0, u1)
            cams["ent_east"] = ((w.p(w.L / 2 + 3, 11, 1.7), w.p(w.L / 2, 0, 1.6), 24.0), (1024, 640))
        elif k == 0:                                        # SW junction: second entrance, OSM vertex 10
            u = 6.6
            junction(K, w, door=(u - 0.95, u + 0.95))
            ak.entrance(K, w, u - 0.95, u + 0.95, z=0.0, doors=2, leaf=0.85, head=2.2, top=2.6, recess=0.3,
                        glass=GLASS, frame=MUL, wall=WALL, stone=SILL,
                        canopy=dict(out=1.2, z=2.9, thick=0.2, u=(u - 1.3, u + 1.3), mat=SILL, soffit=SILL))
            cams["ent_sw"] = ((w.p(u + 2, 10, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))
        elif k % 2 == 0:
            junction(K, w)
        else:
            root(K, w)
    ak.parapet(K, hexa, CORE_Z - 0.2, 0.2, WALL, WALL, "cf_roof_gravel")
    cx, cy = sum(p[0] for p in hexa) / 6, sum(p[1] for p in hexa) / 6
    pent = [(cx + (x - cx) * 0.68, cy + (y - cy) * 0.68) for x, y in hexa]
    ak.prism(K, pent, CORE_Z - 0.2, PENT_TOP, WALL, "cf_roof_gravel")
    for x, y, w_, d, a, top in PLANT:
        ak.prism(K, mk.rect(x, y, w_, d, a), PENT_TOP, top, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    CAMERAS.update(cams)
    return K


def main(render=True):
    K = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Kananaskis Hall", storeys=7,
                  levels={"roof_z": ROOF, "core_z": CORE_Z, "pent_z": PENT_TOP},
                  notes="1965 Y-plan hall; z 0 = east entrance grade; heights [lidar]")


if __name__ == "__main__":
    main()
