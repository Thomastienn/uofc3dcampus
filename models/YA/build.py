"""YA (Yamnuska Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Sources and [seen]/[lidar]/[inferred] tags: refpack/REFS.md. OSM way/165680964 (ODbL).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/YA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Frame: z = 0 is the floor of the ground storey on the south (low) side [lidar: ground S +0.0, N +1.7].
Entrances (OSM node ids not queried, Overpass blocked; positions from osm_doors.py / osm_paths.json):
  S main   (-3.6, -31.9) entrance=main, covered=yes, wheelchair=yes: door recessed under the south bar [OSM; look inferred]
  N canopy x 4.5..10, y 23.75: red entry box, flat canopy on round columns [seen UCalgary news photo; no OSM node]
  wing N   (-5.9, 48.0) entrance=main, level 1: low north wing [OSM; look inferred]
  E end    (32.2, 15.2) entrance=yes, level 0: tan end of the east bar [OSM; look inferred]
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0

PANEL, GLASS, MUL, TRIM = "cf_metal_silver", "cf_glass_blue", "cf_mullion_silver", "cf_trim_dark"
CONC, ROOFM, MECH, RED = "cf_concrete_grey", "cf_roof_grey", "cf_rooftop_mech", "cf_brick_red"
LO_MERGE = {MUL: PANEL, TRIM: PANEL, CONC: ROOFM, MECH: PANEL, RED: PANEL}   # lo: panel, glass, roof

GROUND_H = 3.9
Z_ROOF = 21.1                       # [lidar] DSM roof peak 21.1 m over the S ground (1947 m2)
N = 6                               # storeys above the ground floor (7 in all) [OSM levels=7, seen]
STOREY = (Z_ROOF - GROUND_H) / N
PAR = 0.6                           # parapet [inferred]
TOP_WALL = Z_ROOF + PAR
WING_H = 7.1                        # [lidar] 7.1 m (234 m2); old build 7.5 from its aerial shadow
PEN_H = 2.4                         # [lidar] 23.5 m peak (92 m2) = the plant blocks
G_N, G_WING = 1.4, 1.9              # uphill grade at the north entrance and the wing end [lidar +1.36, +1.93]

PANEL_T = (0.90, 0.93, 0.99)        # pale blue-grey metal panels [seen]
TAN = (0.80, 0.71, 0.55)            # bar ends [seen news photo, one end]
DARK = (0.25, 0.27, 0.31)
PAVER = (0.56, 0.45, 0.41)          # brown walkway pavers [seen satellite]
RED_T = (0.55, 0.12, 0.14)

# OSM way/165680964 without the low north wing (outlines.json osm_footprint, simplified)
MAIN = [(-53.9, 22.7), (-53.8, 6.5), (-6.45, 6.6), (-6.6, -18.1), (-32.9, -18.0), (-33.0, -19.1),
        (-36.0, -19.1), (-35.8, -33.6), (-35.6, -35.2), (46.8, -35.3), (46.7, -19.1), (44.0, -19.1),
        (44.0, -18.0), (2.7, -18.1), (2.85, 6.5), (32.2, 6.6), (32.15, 22.8), (29.0, 22.8),
        (29.0, 23.75), (-50.6, 23.75), (-50.6, 22.7)]
WING = [(-11.85, 23.75), (0.6, 23.75), (0.4, 48.2), (-12.0, 48.2)]
CANOPY_X = (0.9, 17.0)              # [seen news photo; size inferred]
ENT_N = (4.5, 10.0)                 # x range of the red entry box


def at(w, x, y):
    """u of the point (x, y) projected on wall w."""
    return (x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1]


def ground_floor(K, w, hole=None, z_top=3.55):
    """Dark-glazed ground floor under a dark band; hole = (u0, u1, top) is left for an entrance."""
    segs = [(0.0, w.L)] if hole is None else [(0.0, hole[0]), (hole[1], w.L)]
    with K.tinted((0.62, 0.68, 0.72)):
        for a, b in segs:
            if b - a > 0.3:
                ak.curtain(K, w, 0, z_top, GLASS, MUL, a, b, mullion=3.0)
        if hole:
            w.quad(K, "lo", GLASS, hole[0], hole[1], hole[2], z_top)
    with K.tinted(DARK):
        w.quad(K, "lo", TRIM, 0, w.L, z_top, GROUND_H)


def panel_face(K, w, rng, skip=lambda u, z: False, hole=None):
    """Panel facade with staggered single or paired window units: tall pale pane over a dark panel,
    narrow vent over a red square [seen hero photo; positions approximate]."""
    ground_floor(K, w, hole)
    ops, dark, red, vent = [], [], [], []
    for s in range(N):
        z = GROUND_H + s * STOREY
        for c in ak.spaced(w.L, 0.5, 3.9, 0.3):
            pair = rng.random() < 0.45
            width = 2.9 if pair else 1.37
            u = min(max(c[0] + 0.25 - width / 2 + rng.uniform(-0.45, 0.45), 0.15), w.L - width - 0.15)
            if skip(u, z):
                continue
            for k in range(2 if pair else 1):
                a = u + 1.53 * k
                ops.append((a, a + 0.85, z + 0.8, z + 2.6))
                vent.append((a + 0.97, a + 1.37, z + 0.6, z + 2.6))
                dark.append((a, a + 0.85, z + 0.15, z + 0.8))
                red.append((a + 0.97, a + 1.37, z + 0.15, z + 0.6))
    with K.tinted(PANEL_T):
        ak.punched(K, w, GROUND_H, TOP_WALL, PANEL, ops, GLASS, depth=0.12)
    for tint, items, mat in ((DARK, dark, TRIM), (RED_T, red, RED), ((0.2, 0.25, 0.3), vent, GLASS)):
        with K.tinted(tint):
            for a, b, z0, z1 in items:
                w.quad(K, "hi", mat, a, b, z0, z1, o=0.02)


def curtain_face(K, w):
    """Courtyard glass wall: glazed ground floor, banded curtain wall above [seen hero photo]."""
    with K.tinted((0.75, 0.8, 0.82)):
        ak.curtain(K, w, 0, GROUND_H, GLASS, MUL, mullion=3.0)
    sp = [(GROUND_H + s * STOREY, GROUND_H + s * STOREY + 0.9) for s in range(N)]
    with K.tinted((0.85, 0.92, 0.95)):
        ak.curtain(K, w, GROUND_H, Z_ROOF, GLASS, MUL, mullion=3.0,
                   transoms=[GROUND_H + s * STOREY + 0.9 for s in range(N)])
    with K.tinted((0.62, 0.7, 0.76)):                # spandrel bands as panels (no 9th material)
        for z0, z1 in sp:
            ak.band(K, w, z0, z1, 0.04, PANEL)
    with K.tinted((0.55, 0.57, 0.60)):
        w.quad(K, "lo", PANEL, 0, w.L, Z_ROOF, TOP_WALL)
    for u in ak.spaced(w.L, 0.4, 6.0, 1.0):       # ground-floor columns [seen hero]
        w.box(K, "md", CONC, u[0], u[1], 0.0, GROUND_H - 0.2, 0.0, 0.45)


def end_face(K, w, hole=None):
    """Bar end: tan cladding with one dark glazed strip [seen news photo; other ends inferred]."""
    if w.L <= 8:
        with K.tinted(TAN):
            w.quad(K, "lo", PANEL, 0, w.L, 0, TOP_WALL)
        return
    a = w.L / 2 - 1.5
    side = [(u, u + 0.6, GROUND_H + s * STOREY + 0.5, GROUND_H + s * STOREY + 2.3)
            for u in (a / 2 - 0.3, w.L - a / 2 - 0.3) for s in range(N)]
    with K.tinted(TAN):
        ak.punched(K, w, 0, TOP_WALL, PANEL, [o for o in side if o[0] < a], GLASS, depth=0.1, u0=0, u1=a)
        ak.punched(K, w, 0, TOP_WALL, PANEL, [o for o in side if o[0] > a], GLASS, depth=0.1, u0=a + 3.0, u1=w.L)
    zt = [GROUND_H + s * STOREY + 0.7 for s in range(N)]
    with K.tinted(DARK):
        segs = [(a, a + 3.0)] if hole is None else [(a, hole[0]), (hole[1], a + 3.0)]
        for x0, x1 in segs:
            ak.curtain(K, w, 0.4, TOP_WALL - 0.4, GLASS, MUL, x0, x1, mullion=3.0, transoms=zt)
        if hole:
            ak.curtain(K, w, hole[2], TOP_WALL - 0.4, GLASS, MUL, hole[0], hole[1], mullion=3.0, transoms=zt)


def entrance_S(K, w):
    """Main entrance [OSM node (-3.6, -31.9) entrance=main, covered=yes, wheelchair=yes; look inferred]:
    two pairs of doors recessed 3 m under the building."""
    u = at(w, -3.6, -35.2)
    ak.entrance(K, w, u - 2.4, u + 2.4, z=0.0, doors=4, leaf=1.0, head=2.4, top=3.3, recess=3.0, glass=GLASS,
                frame=MUL, wall=PANEL, stone=CONC, opener=(u + 2.8, 0.9))
    return u - 2.4, u + 2.4, 3.3


def entrance_N(K, w):
    """North entrance [seen news photo; no OSM node]: red entry box 0.6 m deep, dark glazed doors,
    wide flat canopy on two round columns; storefront glazing either side."""
    u0, u1 = at(w, ENT_N[1], 23.75), at(w, ENT_N[0], 23.75)
    c0, c1 = at(w, CANOPY_X[1], 23.75), at(w, CANOPY_X[0], 23.75)
    z = G_N
    ak.entrance(K, w, u0, u1, z=z, doors=4, leaf=1.1, head=2.5, top=3.1, recess=0.6, glass=GLASS,
                frame=MUL, wall=RED, stone=CONC,
                canopy=dict(out=6.75, z=z + 3.6, fascia=0.55, thick=0.2, u=(c0, c1),
                            cols=[at(w, 3.1, 23.75), at(w, 15.8, 23.75)], mat=CONC))
    with K.tinted(RED_T):                                # red brick surround of the entry box [seen]
        for a, b, z0, z1 in ((u0 - 0.5, u0, z, z + 3.5), (u1, u1 + 0.5, z, z + 3.5), (u0 - 0.5, u1 + 0.5, z + 3.1, z + 3.5)):
            w.box(K, "md", RED, a, b, z0, z1, 0.0, 0.6)
    return u0, u1, z + 3.1


def build():
    K = ak.Kit()
    rng = random.Random(3)
    ring = mk.ring(MAIN)
    for w in ak.walls(ring):
        nx, ny = w.n
        mid = w.p(w.L / 2, 0, 0)
        if abs(nx) > 0.7:
            if 20 < w.L < 30:                            # the link's two faces [W seen, E inferred]
                curtain_face(K, w)
            elif abs(mid[0] - 32.2) < 0.3:               # east end with the OSM entrance (32.2, 15.2)
                u = at(w, 32.2, 15.2)
                hole = (u - 1.25, u + 1.25, 3.0)
                ak.entrance(K, w, hole[0], hole[1], z=0.15, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3,
                            glass=GLASS, frame=MUL, wall=PANEL, stone=CONC, opener=(u + 1.3, 0.8))
                end_face(K, w, hole)
            else:
                end_face(K, w)
        elif ny > 0.7 and abs(mid[1] + 18.05) < 0.3:     # south bar, courtyard side
            curtain_face(K, w)
        elif ny > 0.7 and abs(mid[1] - 23.75) < 0.3:     # north face with the entrance
            hole = entrance_N(K, w)
            cu = (at(w, CANOPY_X[1], 23.75), at(w, CANOPY_X[0], 23.75))
            wu = (at(w, 1.7, 23.75), at(w, -13, 23.75))
            panel_face(K, w, rng, lambda u, z: (z < 6 and cu[0] - 1 < u < cu[1] + 1)
                       or (z < WING_H and wu[0] - 1 < u < wu[1] + 1), hole)
        elif ny < -0.7 and abs(mid[1] + 35.25) < 0.3:    # south face with the main entrance
            panel_face(K, w, rng, hole=entrance_S(K, w))
        elif w.L > 4:
            panel_face(K, w, rng)
        else:
            end_face(K, w)
    ak.parapet(K, ring, Z_ROOF, PAR, PANEL, PANEL, ROOFM, t=0.35)
    for cx, cy, w_, d in ((-10.8, 15.1, 78.0, 11.6), (5.4, -26.7, 76.0, 11.6)):   # pavers round each bar roof
        for sx, sy, sw, sd in ((0, d / 2, w_, 0.8), (0, -d / 2, w_, 0.8),
                               (-w_ / 2, 0, 0.8, d - 0.8), (w_ / 2, 0, 0.8, d - 0.8)):
            with K.tinted(PAVER):
                K.poly("md", CONC, mk.rect(cx + sx, cy + sy, sw, sd), Z_ROOF + 0.06)
    for cx, cy, w_, d, h in ((-1.8, 15.0, 7.0, 3.0, 1.8), (2.0, 9.0, 3.0, 8.0, PEN_H),
                             (-1.8, -21.0, 3.0, 8.0, PEN_H), (-1.8, -27.5, 6.5, 3.0, 1.6)):
        ak.prism(K, mk.rect(cx, cy, w_, d), Z_ROOF + 0.08, Z_ROOF + h, MECH, MECH, tag="hi")

    # low north wing: glazed upper level over a concrete base [inferred]; OSM main entrance at its north end
    for w in ak.walls(mk.ring(WING)):
        if w.n[1] < -0.7:
            continue
        hole = None
        if w.n[1] > 0.7:
            u = at(w, -5.9, 48.2)
            hole = (u - 1.3, u + 1.3, 3.2)
            ak.entrance(K, w, hole[0], hole[1], z=G_WING, doors=2, leaf=1.1, head=2.5, top=3.2, recess=0.4,
                        glass=GLASS, frame=MUL, wall=PANEL, stone=CONC, opener=(hole[1] + 0.4, 0.8))
        segs = [(0, w.L)] if not hole else [(0, hole[0]), (hole[1], w.L)]
        with K.tinted((0.66, 0.65, 0.63)):
            for a, b in segs:
                w.quad(K, "lo", CONC, a, b, 0, G_WING + 0.15)
            if hole:
                w.quad(K, "lo", CONC, hole[0], hole[1], 0, G_WING)
        with K.tinted((0.8, 0.86, 0.9)):
            for a, b in segs:
                ak.curtain(K, w, G_WING + 0.15, WING_H - 1.3, GLASS, MUL, a, b, mullion=3.0)
            if hole:
                ak.curtain(K, w, hole[2], WING_H - 1.3, GLASS, MUL, hole[0], hole[1], mullion=3.0)
        with K.tinted(PANEL_T):
            w.quad(K, "lo", PANEL, 0, w.L, WING_H - 1.3, WING_H)
    ak.parapet(K, mk.ring(WING), WING_H - 0.4, 0.4, PANEL, PANEL, ROOFM, t=0.3)
    return K


def _cam(w, u, du, out, z):
    return ((w.p(u + du, out, z + 1.7), w.p(u, 0, z + 1.6), 24.0), (1024, 640))


_w = ak.walls(mk.ring(MAIN))
_N = next(w for w in _w if w.n[1] > 0.7 and abs(w.a[1] - 23.75) < 0.3 and w.L > 50)
_S = next(w for w in _w if w.n[1] < -0.7 and abs(w.a[1] + 35.25) < 0.3)
_E = next(w for w in _w if w.n[0] > 0.7 and abs(w.a[0] - 32.2) < 0.3)
_G = next(w for w in ak.walls(mk.ring(WING)) if w.n[1] > 0.7)
CAMERAS = {
    "ent_N": _cam(_N, at(_N, 7.25, 23.75), 4.0, 17.0, G_N),
    "ent_S": _cam(_S, at(_S, -3.6, -35.2), 4.0, 12.0, 0.0),
    "ent_E": _cam(_E, at(_E, 32.2, 15.2), 3.0, 11.0, 0.0),
    "ent_wing": _cam(_G, at(_G, -5.9, 48.2), 3.0, 11.0, G_WING),
}
VIEWS = {}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Yamnuska Hall",
                  storeys=7,
                  notes="OSM way/165680964, 7 levels, 18 m tag; modelled from LiDAR: roof 21.1 m, wing 7.1 m, plant "
                        "23.5 m over the south ground. North wing, courtyard/east faces and most window positions "
                        "are inferred. z=0 is the south ground floor; the north entrance floor sits at z=1.4.")


if __name__ == "__main__":
    main()
