"""YA (Yamnuska Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Sources and [seen]/[lidar]/[inferred] tags: refpack/REFS.md. OSM way/165680964 (ODbL).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/YA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Frame: z = 0 is the floor of the ground storey on the south (low) side [lidar: ground S +0.0, N +1.7].
Entrances (OSM node ids not queried, Overpass blocked; positions from osm_doors.py / osm_paths.json):
  S main   (-3.6, -31.9) entrance=main, covered=yes, wheelchair=yes: colonnade, one glazed door pair behind the piers
           [OSM position; look seen sv 2026-07, sv_S_main_zoom]
  wing N   (-5.9, 48.0) entrance=main, level 1: red entry box (4 leaves, transom), flat canopy on 2 square columns,
           5-6 wide steps with rails [OSM position; look seen sv 2026-08, sv_wingN_zoom: the canopied red entry is
           the wing end (pano 18 m N of it); the old bar-north red box (x 4.5..10, y 23.75) was removed]
  E end    (32.2, 15.2) entrance=yes, level 0: buff end of the east bar, glazed double door under the stair strip,
           plus a grey solid door 3 m north [OSM position; look seen sv 2026-08, sv_E_end_zoom]
  W end    grey single solid door at the north corner base of the north bar's west end [seen sv 2026-08, sv_W_end]
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402


from footing import drop_fn, foot  # noqa: E402  exposed foundation down to the drawn ground [lidar]

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
DROP = drop_fn(O["centroid_latlon"])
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
G_WING = 1.9                        # uphill grade at the wing end [lidar +1.93]

PANEL_T = (0.88, 0.89, 0.91)        # light grey-white flat panels [seen sv 2026-07/08]
TAN = (0.86, 0.80, 0.62)            # bar ends: pale cream/buff cladding [seen sv 2026-08, E and W ends]
DARK = (0.25, 0.27, 0.31)
PAVER = (0.56, 0.45, 0.41)          # brown walkway pavers [seen satellite]
RED_T = (0.55, 0.12, 0.14)

# OSM way/165680964 without the low north wing (outlines.json osm_footprint, simplified)
MAIN = [(-53.9, 22.7), (-53.8, 6.5), (-6.45, 6.6), (-6.6, -18.1), (-32.9, -18.0), (-33.0, -19.1),
        (-36.0, -19.1), (-35.8, -33.6), (-35.6, -35.2), (46.8, -35.3), (46.7, -19.1), (44.0, -19.1),
        (44.0, -18.0), (2.7, -18.1), (2.85, 6.5), (32.2, 6.6), (32.15, 22.8), (29.0, 22.8),
        (29.0, 23.75), (-50.6, 23.75), (-50.6, 22.7)]
WING = [(-11.85, 23.75), (0.6, 23.75), (0.4, 48.2), (-12.0, 48.2)]
WING_X = (-5.0, 3.8)                # red entry box centre x, width [seen sv; centre inferred from the pano]
CANOPY_WX = (-11.2, -0.6)           # canopy x range (~10.5 m wide, from the sv angular width) [seen sv, size inferred]
REC_S = 2.5                         # S colonnade: shopfront set back behind the piers [seen sv; depth inferred 2-3 m]
GREY = (0.42, 0.44, 0.47)            # solid grey steel service doors [seen sv]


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


def colonnade(K, w, hole):
    """S ground storey [seen sv_S_main_zoom]: slim square piers every ~5 m on the wall plane, dark glazed
    shopfront set back REC_S behind them under a flat soffit; hole = the entrance bay."""
    w2 = ak.Wall((w.a[0] - w.n[0] * REC_S, w.a[1] - w.n[1] * REC_S),
                 (w.a[0] + w.t[0] * w.L - w.n[0] * REC_S, w.a[1] + w.t[1] * w.L - w.n[1] * REC_S))
    ground_floor(K, w2, hole)
    with K.tinted((0.62, 0.64, 0.66)):
        foot(K, w2, CONC, DROP, step=4.5)                               # shopfront base and piers reach the sloping ground [lidar]
        w.box(K, "md", CONC, 0, w.L, 3.4, 3.55, -REC_S, 0)
        for a, b in ak.spaced(w.L, 0.45, 5.0, 0.8):
            if not (a - 0.5 < hole[1] and b + 0.5 > hole[0]):
                w.box(K, "md", CONC, a, b, -max(0.0, DROP(*w.p((a + b) / 2, -0.2, 0)[:2]) + 0.1), 3.4, -0.45, 0)


def panel_face(K, w, rng, skip=lambda u, z: False, hole=None, gf=None):
    """Panel facade with staggered single or paired window units: tall pale pane over a dark panel,
    narrow vent over a red square [seen hero photo, sv 2026-07/08: light grey panels, window groups of 2-3, small red squares; positions approximate]."""
    (gf or ground_floor)(K, w, hole)
    ops, dark, red, vent = [], [], [], []
    for s in range(N):
        z = GROUND_H + s * STOREY
        for c in ak.spaced(w.L, 0.5, 4.2, 0.3):
            pair = rng.random() < 0.65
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
    for tint, items, mat in (((0.5, 0.52, 0.56), dark, TRIM), (RED_T, red, RED), ((0.35, 0.4, 0.45), vent, GLASS)):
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


def end_face(K, w, hole=None, door=None):
    """Bar end: buff cladding, one 3 m dark glazed stair strip, optional grey door [seen sv E and W ends; other ends inferred]."""
    if w.L <= 8:
        with K.tinted(TAN):
            w.quad(K, "lo", PANEL, 0, w.L, 0, TOP_WALL)
        return
    a = w.L / 2 - 1.5
    side = [(u, u + 0.6, GROUND_H + s * STOREY + 0.5, GROUND_H + s * STOREY + 2.3)
            for u in (a / 2 - 0.3, w.L - a / 2 - 0.3) for s in range(N)]
    if door is not None:                             # solid grey single door at the foot of the wall [seen sv]
        side.append((door, door + 1.0, 0.0, 2.2, TRIM))
    with K.tinted(TAN):
        ak.punched(K, w, 0, TOP_WALL, PANEL, [o for o in side if o[0] < a], GLASS, depth=0.1, u0=0, u1=a)
        ak.punched(K, w, 0, TOP_WALL, PANEL, [o for o in side if o[0] > a], GLASS, depth=0.1, u0=a + 3.0, u1=w.L)
    if door is not None:
        with K.tinted(GREY):
            w.quad(K, "hi", PANEL, door + 0.04, door + 0.96, 0.02, 2.16, o=-0.08)
    zt = [GROUND_H + s * STOREY + 0.7 for s in range(N)]
    with K.tinted(DARK):
        segs = [(a, a + 3.0)] if hole is None else [(a, hole[0]), (hole[1], a + 3.0)]
        for x0, x1 in segs:
            ak.curtain(K, w, 0.4, TOP_WALL - 0.4, GLASS, MUL, x0, x1, mullion=3.0, transoms=zt)
        if hole:
            ak.curtain(K, w, hole[2], TOP_WALL - 0.4, GLASS, MUL, hole[0], hole[1], mullion=3.0, transoms=zt)


def entrance_S(K, w):
    """Main entrance [OSM node (-3.6, -31.9) entrance=main, covered=yes, wheelchair=yes; look seen sv_S_main_zoom]:
    one glazed door pair (2 leaves), flush, no steps, on the shopfront line REC_S behind the piers."""
    u = at(w, -3.6, -35.2)
    return u - 1.6, u + 1.6, 3.3


def entrance_S_doors(K, w, hole):
    w2 = ak.Wall((w.a[0] - w.n[0] * REC_S, w.a[1] - w.n[1] * REC_S),
                 (w.a[0] + w.t[0] * w.L - w.n[0] * REC_S, w.a[1] + w.t[1] * w.L - w.n[1] * REC_S))
    ak.entrance(K, w2, hole[0], hole[1], z=0.0, doors=2, leaf=1.0, head=2.4, top=3.3, recess=0.15, glass=GLASS,
                frame=MUL, wall=PANEL, stone=CONC)


def entrance_wing(K, w):
    """Wing N end [OSM node (-5.9, 48.0) entrance=main; look seen sv_wingN_zoom]: red entry box (4 leaves, dark
    frames, transom, red surround and lintel), wide flat concrete canopy on 2 square columns, full-width flight
    of 6 steps with steel rails. Widths and depths inferred from the pano distance."""
    u0, u1 = at(w, WING_X[0] + WING_X[1] / 2, 48.2), at(w, WING_X[0] - WING_X[1] / 2, 48.2)
    ca, cb = at(w, CANOPY_WX[1], 48.2), at(w, CANOPY_WX[0], 48.2)
    z, out = G_WING, 4.8
    top = z + 3.3
    stp = dict(ground=z - 6 * 0.17, n=6, run=0.33, landing=2.2, u=(ca + 0.9, cb - 0.9),
               rails=[ca + 1.0, (u0 + u1) / 2])
    ak.entrance(K, w, u0, u1, z=z, doors=4, leaf=0.85, head=z + 2.5, top=top, recess=0.6, glass=GLASS,
                frame=MUL, wall=RED, stone=CONC, steps=stp,
                canopy=dict(out=out, z=z + 3.9, fascia=0.5, thick=0.2, u=(ca, cb), mat=CONC))
    for cu in (ca + 0.3, cb - 0.7):                       # square concrete columns
        w.box(K, "md", CONC, cu, cu + 0.45, 0.0, z + 3.7, out - 0.6, out - 0.15, back=True)
    # plinth under the steps down to the render ground (terrain is not modelled)
    w.box(K, "md", CONC, stp["u"][0] + 0.05, stp["u"][1] - 0.05, 0.0, stp["ground"] - 0.3, 0.0, 2.2 + 6 * 0.33 - 0.05)
    with K.tinted(RED_T):                                 # red surround and lintel of the entry box
        for a, b, z0, z1 in ((u0 - 0.4, u0, z, top + 0.4), (u1, u1 + 0.4, z, top + 0.4), (u0, u1, top, top + 0.4)):
            w.box(K, "md", RED, a, b, z0, z1, 0.0, 0.3)
    return u0, u1, top


def build():
    K = ak.Kit()
    rng = random.Random(3)
    ring = mk.ring(MAIN)
    for w in ak.walls(ring):
        nx, ny = w.n
        mid = w.p(w.L / 2, 0, 0)
        if not (ny < -0.7 and abs(mid[1] + 35.25) < 0.3):    # (the colonnade face has its own base)
            with K.tinted(TAN if abs(nx) > 0.7 else PANEL_T):   # facade panel down to the sloping ground [lidar]
                foot(K, w, PANEL, DROP, step=4.5)   # 4.5 m: md tier budget
        if abs(nx) > 0.7:
            if 20 < w.L < 30:                            # the link's two faces [W seen, E inferred]
                curtain_face(K, w)
            elif abs(mid[0] - 32.2) < 0.3:               # east end with the OSM entrance (32.2, 15.2)
                u = at(w, 32.2, 15.2)
                hole = (u - 1.25, u + 1.25, 3.0)
                ak.entrance(K, w, hole[0], hole[1], z=0.15, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3,
                            glass=GLASS, frame=MUL, wall=PANEL, stone=CONC, opener=(u + 1.3, 0.8))
                end_face(K, w, hole, door=at(w, 32.2, 18.6))     # grey solid door 3.4 m N [seen sv_E_end_zoom]
            elif abs(mid[0] + 53.85) < 0.3:              # N bar west end: grey solid door at the N corner [seen sv_W_end]
                end_face(K, w, door=at(w, -53.85, 19.4))
            else:
                end_face(K, w)
        elif ny > 0.7 and abs(mid[1] + 18.05) < 0.3:     # south bar, courtyard side
            curtain_face(K, w)
        elif ny > 0.7 and abs(mid[1] - 23.75) < 0.3:     # north face of the north bar: no door seen
            wu = (at(w, 1.7, 23.75), at(w, -13, 23.75))
            panel_face(K, w, rng, lambda u, z: z < WING_H and wu[0] - 1 < u < wu[1] + 1)
        elif ny < -0.7 and abs(mid[1] + 35.25) < 0.3:    # south face with the main entrance
            hole = entrance_S(K, w)
            panel_face(K, w, rng, hole=hole, gf=colonnade)
            entrance_S_doors(K, w, hole)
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

    # low north wing: glazed upper level over a concrete base [inferred]; red canopied main entrance at its north end [seen sv]
    for w in ak.walls(mk.ring(WING)):
        if w.n[1] < -0.7:
            continue
        hole = None
        if w.n[1] > 0.7:
            hole = entrance_wing(K, w)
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
_S = next(w for w in _w if w.n[1] < -0.7 and abs(w.a[1] + 35.25) < 0.3)
_E = next(w for w in _w if w.n[0] > 0.7 and abs(w.a[0] - 32.2) < 0.3)
_G = next(w for w in ak.walls(mk.ring(WING)) if w.n[1] > 0.7)
CAMERAS = {
    "ent_S": _cam(_S, at(_S, -3.6, -35.2), 4.0, 12.0, 0.0),
    "ent_E": _cam(_E, at(_E, 32.2, 15.2), 3.0, 11.0, 0.0),
    "ent_wing": _cam(_G, at(_G, WING_X[0], 48.2), 3.0, 13.0, G_WING),
}
# Street View, view-only (renders/view_only/); 1280x577 shots, vfov from the URL `y`, z = ground + 2.5
VIEWS = {
    "sv_S_main": ak.sv_cam(-2.3, -62.5, 2.5, 0, 0, 35, (1280, 577)),
    "sv_wingN": ak.sv_cam(-3.8, 66.2, 4.4, 180, 0, 40, (1280, 577)),
    "sv_E_end": ak.sv_cam(65.2, 12.9, 2.5, 270, 0, 28, (1280, 577)),
    "sv_W_end": ak.sv_cam(-73.6, 35.4, 3.0, 90, 0, 80, (1280, 577)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Yamnuska Hall",
                  storeys=7,
                  notes="OSM way/165680964, 7 levels, 18 m tag; modelled from LiDAR: roof 21.1 m, wing 7.1 m, plant "
                        "23.5 m over the south ground. Entrances, end walls and the S facade follow Street View photos (view-only); courtyard/east faces and most window positions "
                        "are inferred. z=0 is the south ground floor; the wing entrance floor sits at z=1.9.")


if __name__ == "__main__":
    main()
