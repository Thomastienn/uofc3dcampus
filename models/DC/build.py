"""DC (Dining Centre, 1965) on the archkit pipeline. Facts and sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/DC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: DC.blend, DC.glb (hi), DC_md.glb, DC_lo.glb, meta.json, renders/.

Frame: metres, origin = vertex-mean centroid of OSM way/25603078; z = 0 is the NW entrance grade
(LiDAR datum 1107.31 m is 0.1 m lower). Ground by side [lidar]: N +0.4, NE +1.6, E +1.9, SE +1.7,
S +1.5, SW +1.5, W +0.5, NW -0.1: the render ground is flat, so doors on those sides sit at that z.
Entrances (OSM nodes, ids unavailable: Overpass blocked; positions from data/osm_paths.json):
  NW main (-15.8, 30.1) + (-19.6, 27.9) entrance=main, canopy bump of the OSM way, 11 m wide [seen hero].
  N annex (2.7, 29.0) yes, hinged, wheelchair [inferred look]; link (18.4, 24.2) yes, hinged,
  wheelchair [inferred look]; S (-6.5, -35.5) yes, level 0.5 [inferred look]; SW (-29.2, -12.6)
  exit, double [inferred look]; NE emergency (20.7, 20.1) and (31.0, 6.9) private [inferred look].
  Far emergency/main nodes (20.9, 39.1), (39.2, 37.5) are on the neighbour to the N: not modelled.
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
REFS = 1                         # committable reference photos in refs/
CAMERAS = {}                     # filled below (they need the wall frames)
VIEWS = {}                       # view-only photos (renders/view_only/)
LO_MERGE = {"cf_trim_white": "cf_precast_cream", "cf_concrete_board": "cf_precast_cream",
            "cf_trim_dark": "cf_glass_dark", "cf_glass_clear": "cf_glass_dark", "cf_rooftop_mech": "cf_roof_grey"}

GLASS, CLEAR, CREAM, WHITE, DARK = "cf_glass_dark", "cf_glass_clear", "cf_precast_cream", "cf_trim_white", "cf_trim_dark"
ROOF, MECH, BOARD = "cf_roof_grey", "cf_rooftop_mech", "cf_concrete_board"

# -------------------------------------------------------------------- BUILD ----
# Roof edge: irregular octagon from the 8 straight edge lines of OSM way/25603078 [sat] (Esri
# agrees; face apothems 29.6-34.5 m, so not regular). Listed from the E/NE corner, CCW. The F01
# plan sheet agrees within ~0.4 m [plan]; OSM is used.
EAVE_RING = [(35.18, -5.30), (17.98, 24.92), (-6.12, 31.39), (-27.36, 19.50),
             (-34.04, -4.75), (-17.44, -32.55), (3.09, -38.08), (30.30, -22.91)]
TH = math.radians(7.5)          # octagon orientation (drum corner k at 7.5 + 45k deg)
OVERHANG = 0.6                  # fascia overhang past the perimeter wall [inferred]
DX, DY, RD = 0.0, 0.9, 12.7     # central drum (holds the F02 mezzanine): regular octagon [sat]
WALL_TOP = 6.2                  # perimeter glazing top / fascia underside [inferred]
EAVE = 7.4                      # fascia top: [lidar] E/S edge cells read 7.3-7.4 over ground +1.5..1.9
DRUM_BASE = 8.35                # lower roof meets the drum: [lidar] roof level 8.3 (1780 m2), datum -0.1
DRUM_TOP = 11.45                # [lidar] drum roof level 11.7 (440 m2) = roof + parapet
PARAPET = 0.3
WING = [(27.9, -23.2), (41.7, -27.2), (44.0, -20.0), (31.1, -16.5)]   # OSM loading wing, W edge pushed 1 m in
WING_TOP = 7.4                  # [lidar] wing cells read 7.3-7.8 over ground +1.7; walls [inferred]
# Small flat-roof annexes outside the octagon lines (OSM + City 3D outlines), inner edge pushed in.
ANNEXES = [[(34.2, -5.0), (36.5, -0.52), (35.38, 1.67), (29.6, 2.7)],      # E/NE corner, roof 7.5 [lidar]
           [(-20.2, -26.2), (-22.52, -31.18), (-16.9, -32.6), (-16.5, -31.0)],  # SW/S corner, roof 7.4 [lidar]
           [(2.0, 28.2), (5.8, 27.2), (7.6, 33.9), (3.8, 34.8)]]            # N vestibule (City 3D only), 3.0 [inferred]
ANNEX_TOP = (7.5, 7.4, 3.0)
LINK = [(18.6, 24.6), (21.6, 23.9), (22.2, 26.9), (19.2, 27.6)]           # half of the N link stub, 3.0 [inferred]
VEST = (7.2, 15.4, 3.6)         # NW glazed vestibule: u0, u1, depth [seen hero]; canopy 5.8-16.8, 4.3 out

EAVE_R = mk.ring(EAVE_RING)
OC = mk.offset_ring(EAVE_R, -OVERHANG)                       # perimeter wall line
DRUM = mk.ring([(DX + RD * math.cos(TH + k * math.pi / 4), DY + RD * math.sin(TH + k * math.pi / 4)) for k in range(8)])
PW = ak.walls(OC)                                            # PW[2] = NW face
NW = PW[2]
V = ak.Wall(NW.p(VEST[0], VEST[2], 0)[:2], NW.p(VEST[1], VEST[2], 0)[:2])     # vestibule front
LINKW = ak.walls(mk.ring(LINK))[3]
ANNW = ak.walls(mk.ring(ANNEXES[2]))[3]
WINGW = ak.walls(mk.ring(WING))[2]


def where(p):
    """(wall index, u) of the perimeter wall nearest to point p."""
    i = min((abs((p[0] - w.a[0]) * w.n[0] + (p[1] - w.a[1]) * w.n[1]), i) for i, w in enumerate(PW))[1]
    return i, (p[0] - PW[i].a[0]) * PW[i].t[0] + (p[1] - PW[i].a[1]) * PW[i].t[1]


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


# Perimeter doors: (OSM point, doors, leaf, solid, z). u comes from the nearest wall.
DOORS = [((-6.5, -35.5), 2, 0.95, False, 1.5), ((-29.2, -12.6), 2, 0.95, False, 1.5),
         ((20.7, 20.1), 1, 1.0, True, 1.6), ((31.0, 6.9), 1, 1.0, True, 1.6)]
HOLES = {i: [] for i in range(8)}
HOLES[2].append((VEST[0], VEST[1], 2.7))
_DU = {}
for _pt, _nd, _leaf, _solid, _z in DOORS:
    _i, _u = where(_pt)
    _DU[_pt] = (_i, _u)
    HOLES[_i].append((_u - _nd * _leaf / 2 - 0.2, _u + _nd * _leaf / 2 + 0.2, 2.45))

_S, _SW, _NE = (_DU[(-6.5, -35.5)], _DU[(-29.2, -12.6)], _DU[(20.7, 20.1)])
CAMERAS["ent_NW"] = eye(V, 6.0, 11.0, -3.0)
CAMERAS["ent_Nannex"] = eye(ANNW, 5.4, 9.0, -2.0, z=2.1)
CAMERAS["ent_link"] = eye(LINKW, 2.2, 9.0, -1.5, z=1.9)
CAMERAS["ent_S"] = eye(PW[_S[0]], _S[1], 10.0, -3.0, z=3.2, tz=3.0)
CAMERAS["ent_SW"] = eye(PW[_SW[0]], _SW[1], 10.0, -3.0, z=3.2, tz=3.0)
CAMERAS["ent_NE"] = eye(PW[_NE[0]], _NE[1], 9.0, -3.0, z=3.3, tz=3.0)
CAMERAS["ent_dock"] = eye(WINGW, 3.2, 12.0, -3.0, z=3.4, tz=3.4)
# ref1 (aerial, CC BY 2.5): eave corners k = 2..6 and drum corners k = 5..7 (top and base).
_fit = mk.fit_camera(
    [(*EAVE_RING[k], EAVE) for k in (2, 3, 4, 5, 6)] + [(*DRUM[k], z) for z in (DRUM_TOP + PARAPET, DRUM_BASE) for k in (5, 6, 7)],
    [(280, 78), (155, 107), (95, 190), (145, 285), (262, 296), (222, 216), (270, 227), (337, 212), (224, 225), (270, 239), (337, 222)],
    (720, 480), ((0, -1200, 900), (0, 0, 0), 200.0))
# The fit lands ~3.5 km out (near-orthographic aerial); pull it in so it stays inside the 3 km clip.
_fit["loc"] = tuple(0.5 * v for v in _fit["loc"])
_fit["lens"] *= 0.5
CAMERAS["ref1_aerial"] = (_fit, (720, 480))
VIEWS["vo_hero"] = (((-19.9, 38.2, 1.6), (-16.15, 27.38, 2.4), 35.0), (768, 307))   # hand-set to the UCalgary hero photo
VIEWS["top"] = (((0, 0, 1500), (0, 0.01, 0), 450.0), (512, 512))                   # straight down vs the Esri tile


def perimeter(K):
    """Tall dark glazing between white precast piers every ~3.35 m [seen hero]; holes for doors."""
    for i, w in enumerate(PW):
        holes = sorted(HOLES[i])
        edges = [0.0] + [x for h in holes for x in h[:2]] + [w.L]
        for a, b in zip(edges[0::2], edges[1::2]):
            if b - a > 0.05:
                ak.curtain(K, w, 0, WALL_TOP, GLASS, DARK, a, b, mullion=1.68)
        for a, b, top in holes:
            ak.curtain(K, w, top, WALL_TOP, GLASS, DARK, a, b, mullion=1.68)
        n = max(1, round(w.L / 3.35))
        us = [w.L * k / n for k in range(n + 1)]
        ak.piers(K, w, [u for u in us if not any(a - 0.4 < u < b + 0.4 for a, b, _ in holes)], 0.6, 0, WALL_TOP - 0.1, 0.35, WHITE)


def folded_canopy(K, w, u0, u1, n, off, z_eave, z_ridge, t=0.25):
    """Folded-plate canopy [seen hero]: n gables along the wall, ridges perpendicular, dark fascia."""
    g = (u1 - u0) / n
    for i in range(n):
        for ua, ub, za, zb in ((u0 + i * g, u0 + (i + 0.5) * g, z_eave, z_ridge),
                               (u0 + (i + 0.5) * g, u0 + (i + 1) * g, z_ridge, z_eave)):
            K.face("hi", WHITE, [w.p(ua, off, za), w.p(ub, off, zb), w.p(ub, 0.05, zb), w.p(ua, 0.05, za)], (0, 0, 1))
            K.face("hi", WHITE, [w.p(ua, 0.05, za - t), w.p(ub, 0.05, zb - t), w.p(ub, off, zb - t), w.p(ua, off, za - t)], (0, 0, -1))
            with K.tinted((0.5, 0.5, 0.5)):
                K.face("hi", DARK, [w.p(ua, off, za - t), w.p(ub, off, zb - t), w.p(ub, off, zb), w.p(ua, off, za)], (*w.n, 0))


def nw_entrance(K):
    """Glazed vestibule 8.2 x 3.6 m, z 0-2.7, two double-door pairs at the left and centre, glazed run right [seen hero],
    under a 3-gable folded-plate canopy on black posts (11 m wide, 4.3 m out, eaves 3.0, ridges 3.6)."""
    u0, u1, d = VEST
    # Two door pairs at the left and centre, long glazed run to the right [seen hero]; pair count beyond the frame [inferred] none.
    for a, b in ((0.4, 2.6), (2.9, 5.1)):
        ak.entrance(K, V, a, b, z=0.0, doors=2, leaf=0.95, head=2.3, top=2.7, recess=0.3, glass=CLEAR,
                    frame=WHITE, wall=WHITE, stone=BOARD, transom=(0.8, 0.8, 0.85))
    V.quad(K, "lo", WHITE, 2.6, 2.9, 0, 2.7)
    ak.curtain(K, ak.Wall(V.p(5.1, -0.3, 0)[:2], V.p(V.L - 0.4, -0.3, 0)[:2]), 0, 2.7, CLEAR, WHITE, mullion=1.35)
    for a, b in ((0, 0.4), (V.L - 0.4, V.L)):
        V.quad(K, "lo", WHITE, a, b, 0, 2.7)
    # side glazing: u0 side faces away from +u, u1 side faces toward +u
    ak.curtain(K, ak.Wall(NW.p(u0, 0, 0)[:2], NW.p(u0, d, 0)[:2]), 0, 2.7, GLASS, WHITE, mullion=1.2)
    ak.curtain(K, ak.Wall(NW.p(u1, d, 0)[:2], NW.p(u1, 0, 0)[:2]), 0, 2.7, GLASS, WHITE, mullion=1.2)
    folded_canopy(K, NW, 5.8, 16.8, 3, 4.3, 3.0, 3.6)
    for u in (6.0, 9.47, 13.13, 16.6):
        NW.box(K, "hi", DARK, u - 0.1, u + 0.1, 0.0, 2.75, 3.85, 4.05)


def small_entrances(K):
    ak.entrance(K, ANNW, 4.2, 6.5, z=0.4, doors=2, leaf=0.95, head=2.3, top=2.7, recess=0.2, glass=CLEAR, frame=WHITE, wall=WHITE,
                canopy=dict(out=1.2, z=2.9, fascia=0.15, mat=WHITE), opener=(6.5, 0.8))
    ak.entrance(K, LINKW, 1.6, 2.8, z=0.4, doors=1, leaf=0.95, head=2.3, top=2.7, recess=0.2, glass=CLEAR, frame=WHITE, wall=WHITE,
                opener=(1.3, 0.6))
    for pt, nd, leaf, solid, z in DOORS:
        i, u = _DU[pt]
        ak.entrance(K, PW[i], u - nd * leaf / 2 - 0.2, u + nd * leaf / 2 + 0.2, z=z, doors=nd, leaf=leaf, head=2.3, top=2.45, recess=0.15,
                    glass=DARK if solid else CLEAR, frame=DARK if solid else WHITE, wall=DARK,
                    canopy=None if solid else dict(out=1.0, z=2.7, fascia=0.15, mat=WHITE))


def wing(K):
    """Loading wing on the SE (OSM; walls and doors inferred): board-formed concrete, dock doors E."""
    ring = mk.ring(WING)
    top = WING_TOP + 0.4
    for w in ak.walls(ring):
        if w.n[0] > 0.9:                                  # east face: dock door
            ak.entrance(K, w, 1.5, 5.0, z=1.7, doors=2, leaf=1.65, head=3.5, top=3.6, recess=0.2, glass=DARK, frame=DARK, wall=DARK)
            w.quad(K, "lo", BOARD, 0, 1.5, 0, top)
            w.quad(K, "lo", BOARD, 5.0, w.L, 0, top)
            w.quad(K, "lo", BOARD, 1.5, 5.0, 3.6, top)
            w.quad(K, "lo", BOARD, 1.5, 5.0, 0, 1.7)
        else:
            w.quad(K, "lo", BOARD, 0, w.L, 0, top)
    ak.parapet(K, ring, WING_TOP, 0.4, CREAM, WHITE, ROOF, t=0.2)
    # Corner annexes and the N vestibule (OSM / City 3D outlines; walls inferred) and the N link stub.
    for a, h in zip(ANNEXES, ANNEX_TOP):
        ak.prism(K, mk.ring(a), 0.0, h, CREAM, CREAM)
    ak.prism(K, mk.ring(LINK), 0.0, 3.0, GLASS, ROOF)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.96, 0.95, 0.92)
    perimeter(K)
    # Fascia band and soffit; lower roof hips from the eave up to the drum [sat: hip seams].
    ak.prism(K, EAVE_R, WALL_TOP, EAVE, CREAM)
    K.poly("lo", WHITE, EAVE_R, WALL_TOP, up=False)
    with K.tinted((0.7, 0.72, 0.74)):
        for i in range(8):
            j = (i + 1) % 8
            a, c = EAVE_R[i], EAVE_R[j]
            K.face("lo", ROOF, [(*a, EAVE), (*c, EAVE), (*DRUM[j], DRUM_BASE), (*DRUM[i], DRUM_BASE)], (0, 0, 1))
    # Drum: cream band, flat roof with low parapet, rooftop units (satellite positions, 1 m [inferred]).
    ak.prism(K, DRUM, DRUM_BASE, DRUM_TOP + PARAPET, CREAM)
    ak.parapet(K, DRUM, DRUM_TOP, PARAPET, CREAM, WHITE, ROOF, t=0.25)
    for cx, cy, w, d in ((2.9, 7.0, 3.0, 2.0), (-8.8, 2.2, 1.6, 1.2), (-4.6, -3.3, 1.2, 3.0), (8.4, -3.7, 1.4, 1.2)):
        ak.prism(K, mk.rect(cx, cy, w, d, 7.5), DRUM_TOP, DRUM_TOP + 1.0, MECH, MECH, tag="hi")
    nw_entrance(K)
    small_entrances(K)
    wing(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="Irregular octagon from the OSM way edge lines plus wing and annexes (IoU 0.987 vs OSM); drum "
                        "from Esri satellite; heights from NRCan HRDEM LiDAR (roof 8.3, drum 11.7) and City of Calgary "
                        "3D Buildings struct 1383020; F01 plan sheet within ~0.4 m of OSM, unused.")


if __name__ == "__main__":
    main()
