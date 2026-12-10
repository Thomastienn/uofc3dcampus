"""RU: Rundle Hall, 1965 Y-plan residence (twin of Kananaskis Hall, KA), archkit build.
Three 7-storey wings (roof about 21 m) around a hexagonal centre (about 25 m) with a set-back
penthouse (about 26.6 m), pier-and-spandrel precast facade over a half-sunk basement row.
References and [seen]/[inferred] tags: refpack/REFS.md.

OSM way/25619424 ring (outlines.json osm_footprint), vertex ids below are indices into that ring.
Entrances (OSM positions from data/osm_paths.json; node ids not looked up, Overpass blocked):
  W junction (7,13), entrance=yes at (-10.4, 2.1): main entrance [position OSM; look seen sv 2026-06: dark leaves,
    glazed top and transom, brick-infill side windows, 2 steps, thin canopy, rubble wall right]
  NE junction (34,0), entrance=yes at (5.3, 6.4): courtyard entrance [position OSM; look seen sv 2026-06: dark leaves
    in a recess, flush path, no canopy, no steps, red panels above]
  SW wing end jog (18,19), entrance=exit at (-21.8, -27.0): single service/exit door [inferred look]
z = 0 is the ground at the entrances (LiDAR ground is within 0.2 m all round).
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
REFS = 1                         # ref1_qyd_aerial.jpg (distant winter aerial); KA photos are of the twin
PRE, GLS, CON, GRV = "cf_precast_cream", "cf_glass_dark", "cf_concrete_grey", "cf_roof_gravel"
BRZ, CLR, TEAL, RUST = "cf_mullion_bronze", "cf_glass_clear", "cf_glass_green", "cf_metal_corten"
LO_MERGE = {CON: PRE, BRZ: GLS, CLR: GLS, TEAL: GLS, RUST: GLS}


def _cam(w, u, du, out, z=1.7):
    return ((w.p(u + du, out, z), w.p(u, 0, 1.6), 24.0), (1024, 640))


_P = [tuple(p) for p in O["osm_footprint"]]
_W = ak.walls([_P[i] for i in (7, 13)] + [(0, 0)])[0]      # W junction chord, for the camera only
_NE = ak.walls([_P[i] for i in (34, 0)] + [(0, 0)])[0]
_X = ak.walls([_P[18], _P[19], (0, 0)])[0]
CAMERAS = {"ent_W": _cam(_W, 5.16, 3.0, 11.0), "ent_NE": _cam(_NE, 5.3, 3.0, 11.0),
           "ent_exit": _cam(_X, 0.75, 1.5, 7.0)}
VIEWS = {"sv_W": ak.sv_cam(-35, 2, 2.5, 90, 0, 45, (768, 346)),
         "sv_W_close": ak.sv_cam(-35, 2, 2.5, 90, 0, 20, (768, 346))}   # pano 25 m W of the door [seen sv 2026-06]

# ------------------------------------------------------------ heights ----
# metres above z = 0 [lidar: HRDEM DSM minus ground 0.15 m: wing 21.2, hex 24.9, penthouse 26.7]
BASE = 1.65                      # half-sunk basement row with low windows [seen KA ref1, vo_ucal_ka_exterior]
STOREY = 2.75                    # 7 window rows over it [seen KA ref1; OSM building:levels=7]
ROOF = BASE + 7 * STOREY         # 20.9
WING_TOP = ROOF + 0.3            # parapet top 21.2 [lidar]
CORE_TOP = 24.8                  # hexagonal centre [lidar 24.9]
PENT_TOP = 26.6                  # [lidar 26.7; no taller plant, unlike KA]
WALL = (0.93, 0.90, 0.84)        # tan precast spandrels [seen KA vo_ucal_ka_exterior]
FOOT = (0.62, 0.60, 0.56)        # grey basement band [seen KA ref1]
Z0 = -0.3                        # wall foot: viewer ground along the ring varies -0.23..+0.06

CORE = [7, 13, 21, 24, 34, 0]
WINGS = [[0, 1, 2, 3, 4, 6, 7], [13, 14, 15, 16, 17, 18, 19, 20, 21], [24, 25, 26, 27, 28, 31, 33, 34]]
LONG = {(0, 1), (6, 7), (13, 14), (20, 21), (24, 25), (33, 34)}
ENDS = {(3, 4), (16, 17), (27, 28)}
RED, DARK = (0.78, 0.30, 0.28), (0.45, 0.5, 0.52)
PANELS = [(RED, DARK), (TEAL, RED), (DARK, TEAL), (RED, TEAL), (TEAL, DARK), (DARK, RED), (RED, RED)]


def rows():
    return [(BASE + k * STOREY + 0.85, BASE + k * STOREY + 2.25) for k in range(7)]


def _wall(K, w, ups, lows=(), u0=0.0, u1=None, top=WING_TOP):
    """Basement band (grey, low windows) and the 7-storey pier-and-spandrel wall above it."""
    with K.tinted(FOOT):
        ak.punched(K, w, Z0, BASE, CON, lows, GLS, depth=0.1, frame=BRZ, u0=u0, u1=u1)
    with K.tinted(WALL):
        ak.punched(K, w, BASE, top, PRE, ups, GLS, depth=0.15, mullion=2.2, frame=BRZ, sill=CON, u0=u0, u1=u1)


def long_face(K, w):
    n = max(1, round(w.L / 3.75))
    bay = w.L / n
    ops = [(i * bay + 0.4, (i + 1) * bay - 0.4) for i in range(n)]
    rw = rows()
    with K.tinted(WALL):            # bowed spandrels, approximated by a slab 7 cm proud [seen sv 2026-06; slab not curve]
        for a, b in ops:
            for k in range(6):
                w.box(K, "hi", PRE, a, b, rw[k][1] + 0.02, rw[k + 1][0] - 0.02, 0.0, 0.07)
    _wall(K, w, [(a, b, z0, z1) for a, b in ops for z0, z1 in rows()], [(a, b, 0.2, 0.95) for a, b in ops])
    ak.piers(K, w, [min(max(i * bay, 0.23), w.L - 0.23) for i in range(n + 1)], 0.45, Z0 + 0.01, WING_TOP - 0.1, 0.22, PRE)


def end_face(K, w):
    c = w.L / 2
    _wall(K, w, [])
    panel_strip(K, w, c - 1.6, c + 1.6, BASE)
    ak.piers(K, w, [c - 1.8, c + 1.8], 0.4, Z0 + 0.01, WING_TOP - 0.1, 0.22, PRE)


def short_face(K, w):
    c, h = w.L / 2, min(0.8, w.L / 2 - 0.6)
    _wall(K, w, [(c - h, c + h, z0, z1) for z0, z1 in rows()] if w.L >= 2.8 else [])


def panel_strip(K, w, u0, u1, z0):
    """Red / dark / teal infill panels of the stair glazing [seen KA vo_ucal_ka_exterior, KA only]."""
    mid, n = (u0 + u1) / 2, 14
    for k in range(n):
        za, zb = z0 + (ROOF - z0) * k / n, z0 + (ROOF - z0) * (k + 1) / n
        for (a, b), c in zip(((u0, mid), (mid, u1)), PANELS[k % len(PANELS)]):
            mat = TEAL if c == TEAL else RUST if c == RED else GLS
            with K.tinted((1, 1, 1) if c == TEAL else (0.9, 0.5, 0.45) if c == RED else DARK):
                w.quad(K, "md", mat, a + 0.05, b - 0.05, za + 0.07, zb - 0.07, 0.05)


def louvres(K, w):
    gap = (w.L - 1.2) / 3
    with K.tinted((0.5, 0.5, 0.5)):
        for i in range(3):
            w.box(K, "hi", CON, 0.6 + i * gap + 0.25, 0.6 + (i + 1) * gap - 0.25, 23.3, 24.3, 0, 0.05)


def junction(K, w, door, top=2.5):
    """Chamfer between two wings: window, entrance or panel strip, window; runs up into the hex centre."""
    c = w.L / 2
    win = [(u - 0.95, u + 0.95, z0, z1) for u in (1.65, w.L - 1.65) for z0, z1 in rows()]
    low = [(u - 0.95, u + 0.95, 0.2, 0.95) for u in (1.65, w.L - 1.65)]
    if door:
        h0, h1 = c - 1.45, c + 1.45
        _wall(K, w, [o for o in win if o[1] < h0], [o for o in low if o[1] < h0], 0.0, h0, ROOF + 0.3)
        _wall(K, w, [o for o in win if o[0] > h1], [o for o in low if o[0] > h1], h1, None, ROOF + 0.3)
        with K.tinted(WALL):
            w.quad(K, "lo", PRE, h0, h1, top, ROOF + 0.3)
        if top < 2.6:                # red/blue strip over the NE door only [seen sv 2026-06]; none over the W door
            panel_strip(K, w, c - 1.0, c + 1.0, 3.2)
    else:
        _wall(K, w, win, low, top=ROOF + 0.3)
        panel_strip(K, w, c - 1.0, c + 1.0, BASE)
    with K.tinted(WALL):
        w.quad(K, "lo", PRE, 0, w.L, ROOF + 0.3, CORE_TOP)
    ak.piers(K, w, [0.23, 3.15, w.L - 3.15, w.L - 0.23], 0.45, Z0 + 0.06, ROOF, 0.22, PRE)
    louvres(K, w)
    return c


def exit_door(K, w):
    """Single leaf in the 1.5 m jog of the SW wing end [OSM entrance=exit; look inferred]."""
    with K.tinted(WALL):
        w.quad(K, "lo", PRE, 0, 0.25, Z0, WING_TOP)
        w.quad(K, "lo", PRE, 1.25, w.L, Z0, WING_TOP)
        w.quad(K, "lo", PRE, 0.25, 1.25, 2.35, WING_TOP)
    ak.entrance(K, w, 0.25, 1.25, z=0.0, doors=1, leaf=0.75, head=2.3, top=2.35, recess=0.12,
                glass=(CON, (0.35, 0.35, 0.38)), frame=BRZ, wall=BRZ)


DOOR_BROWN = (0.16, 0.10, 0.07)
BRICK = (0.42, 0.25, 0.20)


def main_door(K, w, c, canopy_w=2.6):
    """W main door [seen sv 2026-06 sv_W, sv_W_close]: dark brown leaf pair, dark glazed upper part with a lighter
    transom (leaf glazing is 1/3 of the leaf in the photo; modelled as dark glass all over), dark frame, 2 concrete
    steps (about 0.4 m), thin flat canopy about 3 piers wide, brick-infill side windows, low rubble wall right."""
    ak.entrance(K, w, c - 1.45, c + 1.45, z=0.4, doors=2, leaf=0.95, head=2.5, top=2.9, recess=0.4,
                glass=(CLR, (0.14, 0.12, 0.11)), transom=(3.4, 4.0, 4.2), frame=(BRZ, DOOR_BROWN), wall=(BRZ, DOOR_BROWN),
                stone=(CON, (0.8, 0.8, 0.8)),
                canopy=dict(out=1.6, z=3.25, thick=0.15, fascia=0.2, u=(c - canopy_w, c + canopy_w), mat=CON),
                steps=dict(ground=0.0, n=2, run=0.33, landing=0.8, u=(c - 1.7, c + 1.7)))
    for u0, u1 in ((c - 2.65, c - 1.55), (c + 1.55, c + 2.65)):
        with K.tinted(BRICK):
            w.box(K, "hi", CON, u0, u1, 0.0, 1.45, 0.0, 0.05)
        with K.tinted((0.25, 0.27, 0.3)):
            w.box(K, "hi", GLS, u0, u1, 1.45, 2.85, 0.0, 0.04)
    with K.tinted((0.3, 0.29, 0.28)):
        w.box(K, "hi", CON, c + 1.75, c + 3.3, 0.0, 0.55, 0.15, 1.3)


def ne_door(K, w, c):
    """NE courtyard door [seen sv 2026-06 sv_NE, sv_NE_close]: dark leaves in a recess, flush with the path,
    no canopy, no steps; leaf count and glazing hidden by a tree [inferred: 2 leaves, dark]."""
    ak.entrance(K, w, c - 1.45, c + 1.45, z=0.0, doors=2, leaf=0.95, head=2.4, top=2.5, recess=0.5,
                glass=(CLR, (0.14, 0.12, 0.11)), frame=(BRZ, DOOR_BROWN), wall=(BRZ, DOOR_BROWN),
                stone=(CON, (0.8, 0.8, 0.8)))


def build():
    K = ak.Kit()
    P = [tuple(p) for p in O["osm_footprint"]]
    junctions = {(CORE[k], CORE[k + 1]) for k in (0, 2, 4)}
    for ids in WINGS:
        ring = [P[i] for i in ids]
        assert mk.area(ring) > 0, "wing ring must be CCW"
        for k, w in enumerate(ak.walls(ring)[:-1]):          # the closing edge lies on the hex centre
            e = (ids[k], ids[k + 1])
            if e == (18, 19):
                exit_door(K, w)
            elif e in LONG:
                long_face(K, w)
            elif e in ENDS:
                end_face(K, w)
            else:
                short_face(K, w)
        ak.parapet(K, ring, ROOF, 0.3, PRE, CON, GRV, t=0.3)
    hexa = [P[i] for i in CORE]
    for k, w in enumerate(ak.walls(hexa)):
        e = (CORE[k], CORE[(k + 1) % 6])
        if e in junctions:
            c = junction(K, w, e in {(7, 13), (34, 0)}, 2.9 if e == (7, 13) else 2.5)
            if e == (7, 13):
                main_door(K, w, c)
            elif e == (34, 0):
                ne_door(K, w, c)
        else:                                                # wing root: only above the wing roof
            with K.tinted(WALL):
                w.quad(K, "lo", PRE, 0, w.L, ROOF, CORE_TOP)
            louvres(K, w)
    ak.parapet(K, hexa, CORE_TOP - 0.3, 0.3, PRE, CON, GRV, t=0.3)
    cx, cy = sum(p[0] for p in hexa) / 6, sum(p[1] for p in hexa) / 6
    pent = [(cx + (x - cx) * 0.7, cy + (y - cy) * 0.7) for x, y in hexa]
    with K.tinted(WALL):
        ak.prism(K, pent, CORE_TOP, PENT_TOP, PRE, GRV)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Rundle Hall",
                  storeys=7, notes="1965 twin of KA; levels from NRCan HRDEM; looks copied from KA [inferred]")


if __name__ == "__main__":
    main()
