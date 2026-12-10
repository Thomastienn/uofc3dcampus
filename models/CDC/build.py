"""CDC (Child Development Centre, 3820 24 Ave NW, 2007, Kasian) exterior on archkit (models/_tools/REMODEL.md).
Facts, sources and the seen / lidar / plan / inferred marks: refpack/REFS.md and refs/SOURCES.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CDC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CDC.blend, CDC.glb (hi), CDC_md.glb, CDC_lo.glb, meta.json, renders/.

Footprint: OSM way/26809277 (ground storey = whole ring). F02-F04 = UPPER, the plan shapes moved
onto the OSM edges (extract_plans IoU 0.83-0.98; sheet P1 not used, penthouse from LiDAR).
Entrances (OSM nodes by position, Overpass is blocked so no ids; osm_paths.json / osm_doors.py). sv = Google Street View
(Jul 2026 capture, view-only, refs/view_only/SHOTS.md), tagged [seen sv 2026-12-10]:
  main  (33.3, -25.2)  S face of the lobby strip, edge 7 u 0.0, wheelchair=yes   [OSM]
        look: dark brick, glazed storefront wider than the 2 dark-framed leaves (glazed sidelights left, transom row),
        flush, no canopy, no steps [seen sv 2026-12-10 sv_S2/S3/Edoor]; opener post [inferred]
  main  (38.0, -22.7)  E face of the lobby strip, edge 9 u 0.0, wheelchair=yes   [OSM]
        no door on that face in sv_E/E2/Edoor: modelled as brick wall + teal windows [seen sv 2026-12-10 absent door]
  sign wall: free-standing green-glass panels 1.6 m high in front of the strip, east of the S door [seen sv 2026-12-10 sv_Edoor/S2]
  exit  (29.6,   1.1)  E face of the W block, edge 14 u 0.0, door=hinged         [OSM]
  exit  (29.6,  13.6)  E face of the W block, edge 14 u 12.5, door=hinged        [OSM]
        look: lap zinc wall, 3-storey curtain bay with one narrow dark-framed glass door at its foot, plain flush grey door
        north of the bay, no canopy/steps [seen sv 2026-12-10 sv_exitE/E2/E3]; which node the photos show, bay width 3 m and
        flush-door offset [inferred]
Faces: S/N long faces zinc with teal ribbon glass [seen sv_Edoor, sv_S3]; ground storey dark brick + teal glazing [seen sv_E, S3].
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
REFS = 0                         # committable reference photos in refs/ (none exist)
LO_MERGE = {"cf_mullion_silver": "cf_ribbed_silver", "cf_glass_green": "cf_glass_blue", "cf_glass_dark": "cf_glass_blue",
            "cf_roof_white": "cf_precast_cream", "cf_brick_brown": "cf_precast_cream"}   # lo tier: 3 materials

ZINC, CREAM, BRICK, GLASS, GREEN, MUL, ROOFM, DARK = (
    "cf_ribbed_silver", "cf_precast_cream", "cf_brick_brown", "cf_glass_blue", "cf_glass_green",
    "cf_mullion_silver", "cf_roof_white", "cf_glass_dark")

# -------------------------------------------------------------------- BUILD ----
STOREY = 4.3
Z1 = 4.6                          # top of the ground storey (F01) [plan]
ZR = Z1 + 3 * STOREY              # main roof 17.5; F02-F04 above [plan, lidar 18.1 incl. parapet - 0.2 ground]
PARA = 0.6                        # [inferred]
PH, PH_LO = 6.0, 4.6              # penthouse: tall block, lower east L [lidar 23.7 / 22.3 asl-datum, minus 0.2 ground]
HEIGHT = ZR + PH

UPPER = [(-44.7, -2.4), (-4.8, -2.4), (-4.8, -20.3), (53.7, -20.3), (53.7, -1.8),
         (29.6, -1.8), (29.6, 20.9), (-44.7, 20.9)]                     # F02-F04, OSM-snapped [plan 02-04][sat]
PODIUM = [[(-53.69, 6.63), (-44.7, 6.62), (-44.7, 20.9), (-38.53, 20.9), (-38.53, 22.79),
           (-53.63, 22.86)],                                            # 1-storey NW wing [plan 01][sat][lidar 4.7]
          [(-4.8, -25.19), (38.03, -25.19), (38.03, -20.3), (-4.8, -20.3)]]  # lobby strip on the south
# Rooftop plant placed from the LiDAR DSM and Esri (the P1 sheet shift put it ~7 m east).
P1 = mk.rect(13.65, 2.0, 19.7, 29.2)                                    # x 3.8..23.5, y -12.6..16.6 [lidar][sat]
P1_LO = [(23.5, -12.6), (40.2, -12.6), (40.2, -2.2), (29.4, -2.2), (29.4, 10.0), (23.5, 10.0)]   # [lidar 22.3 m]
STAIR = mk.rect(-25.6, 4.2, 2.2, 6.2)                                   # P1 stair (plan), same shift
MONITOR = mk.rect(-10.95, 3.85, 29.5, 4.0)                              # louvred roof strip, x -25.7..3.8 [lidar 19.9]
DARK_ROOF = [mk.rect(-41.9, 9.25, 5.0, 23.0), mk.rect(-1.5, -11.2, 5.9, 17.6)]   # PV / skylights [sat]
BRICK_X = 26.0                    # brick starts on the S face of the lobby strip [seen sv_S1]
CAMERAS = {}                      # filled below (needs wall frames)


def facing(w):
    nx, ny = w.n
    return ("E" if nx > 0 else "W") if abs(nx) > abs(ny) else ("N" if ny > 0 else "S")


def glazed(K, w, glass, holes=(), top=3.0, z1=Z1, mullion=1.8):
    """Ground curtain wall on w; each hole (u0, u1, z_top) is left open up to z_top (door) and glazed above."""
    tr = [top]
    cut, u = [], 0.0
    for a, b, zt in sorted(holes):
        cut.append((u, a))
        u = b
        ak.curtain(K, w, zt, z1, glass, MUL, a, b, mullion=mullion, transoms=[])
    cut.append((u, w.L))
    for a, b in cut:
        if b - a > 0.05:
            ak.curtain(K, w, 0, z1, glass, MUL, a, b, mullion=mullion, transoms=tr)


def checker(K, w, rng, hand_u=None):
    """White panel end, punched windows; red and grey squares between the windows [seen gab1, ma1]."""
    cols = ak.spaced(w.L, 1.4, 3.0, 1.2)
    ops = ak.grid(cols, ak.rows(Z1, 3, STOREY, sill=1.0, head=3.0))
    if hand_u is not None:                                   # no windows inside the handprint area
        ops = [o for o in ops if not (o[1] > hand_u - 3.4 and o[0] < hand_u + 5.6 and o[3] > 8.0 and o[2] < 16.7)]
    ak.punched(K, w, Z1, ZR + PARA, CREAM, ops, GLASS, depth=0.2, mullion=0.7, frame=MUL, sill=CREAM)
    for (a, b), (c, d) in zip(cols, cols[1:]):
        for i in range(3):
            if rng.random() < 0.5:
                z = Z1 + i * STOREY + rng.choice((0.5, 2.2))
                tint = (0.72, 0.1, 0.12) if rng.random() < 0.45 else (0.7, 0.71, 0.72)
                if hand_u is not None and hand_u - 3.4 < b < hand_u + 5.6 and z > 7.5:
                    continue
                with K.tinted(tint):
                    w.quad(K, "md", CREAM, b + 0.2, c - 0.2, z, z + 1.2, 0.03)
    if hand_u is not None:                                   # big dark handprint on the E end [seen gab1, uc_hero]
        g = (0.5, 0.52, 0.53)
        with K.tinted(g):
            w.quad(K, "md", CREAM, hand_u - 3.0, hand_u + 3.0, 8.0, 12.6, 0.04)
            for du, top in ((-2.4, 15.6), (-0.8, 16.6), (0.8, 16.4), (2.4, 15.2)):
                w.quad(K, "md", CREAM, hand_u + du - 0.6, hand_u + du + 0.6, 12.6, top, 0.04)
            w.quad(K, "md", CREAM, hand_u + 3.0, hand_u + 5.2, 10.4, 11.6, 0.04)


def zinc(K, w, pv, z0=Z1):
    """Zinc long face: ribbon windows per storey, PV sunshade louvres above them on the south [seen gab3, ma1]."""
    bands = [(Z1 + i * STOREY + 0.9, Z1 + i * STOREY + 3.3) for i in range(3)]
    ak.ribbon(K, w, z0, ZR + PARA, ZINC, bands, GREEN, margin=0.6, mullion=2.4, frame=MUL)
    if pv:
        for z, _ in bands:
            w.box(K, "hi", DARK, 0.6, w.L - 0.6, z + 2.45, z + 2.6, 0.0, 1.1)


DKF = (MUL, (0.22, 0.23, 0.25))   # dark door frames [seen sv_S2, sv_Edoor, sv_exitE2]


def entrances(K, w7, wE):
    # S main door [seen sv_S2, sv_S3, sv_Edoor]: dark brick, glazed storefront wider than the door (glazed sidelights + transom
    # row), 2 dark-framed leaves at the right, no canopy and no steps (flush); brick return east of it.
    ak.entrance(K, w7, 0.0, 4.2, doors=2, leaf=0.95, at=3.0, head=2.4, top=3.2, recess=0.4, glass=GLASS, frame=DKF,
                wall=BRICK, stone=(CREAM, (0.7, 0.7, 0.7)), transom=(0.6, 0.65, 0.7), opener=(4.5, 1.0))    # opener [inferred]
    w7.quad(K, "lo", BRICK, 0, 4.2, 3.2, Z1)
    w7.quad(K, "lo", BRICK, 4.2, w7.L, 0, Z1)
    # OSM "main" node (38.0, -22.7), E face of the strip: no door in sv_E/E2/Edoor [seen absent], so a brick wall with teal windows
    ak.punched(K, wE, 0, Z1, BRICK, [(1.0, 2.4, 0.9, 3.2), (3.4, 4.8, 0.9, 3.2)], GREEN, depth=0.2, mullion=0.0, frame=MUL,
               sill=CREAM)
    # free-standing sign wall of green glass panels in front of the strip, east of the door [seen sv_Edoor, sv_S2]
    for u in range(0, 4):
        w7.box(K, "md", GREEN, 4.8 + u * 2.0, 6.7 + u * 2.0, 0.35, 1.6, 2.5, 2.62)
    w7.box(K, "md", CREAM, 4.8, 12.7, 0.0, 0.35, 2.4, 2.7)


def exits(K, wX):
    """E face of the W block [seen sv_exitE/E2/E3]: lap zinc wall, 3-storey curtain bay with a narrow glass door at its foot
    (dark frame, no canopy, no steps), plain flush grey door right (north) of the bay. Bays at the OSM exit nodes
    (y 1.1, 13.6 -> u 2.8, 15.4 on wX); a bay at both nodes and its 3 m width are [inferred]."""
    bays = [(c - 1.5, c + 1.5) for c in (2.8, 15.4)]
    flush = [(b + 1.0, b + 2.2) for _, b in bays]
    tr = [Z1, Z1 + STOREY, Z1 + 2 * STOREY]
    seg = lambda a, b: ak.Wall(wX.p(a, 0, 0)[:2], wX.p(b, 0, 0)[:2])
    u = 0.0
    for b0, b1 in bays + [(wX.L, wX.L)]:                    # zinc between the bays: ribbon windows above the ground wall
        if b0 - u > 0.05:
            zinc(K, seg(u, b0), pv=False, z0=Z1)
        u = b1
    u = 0.0
    for a, b in sorted(bays + flush) + [(wX.L, wX.L)]:      # ground zinc (flush doors and bays are holes)
        if a - u > 0.05:
            wX.quad(K, "lo", ZINC, u, a, 0, Z1)
        u = b
    for b0, b1 in bays:
        s = seg(b0, b1)
        ak.curtain(K, s, 0, ZR + PARA, GLASS, MUL, 0, 1.0, mullion=1.5, transoms=tr)
        ak.curtain(K, s, 0, ZR + PARA, GLASS, MUL, 2.2, 3.0, mullion=1.5, transoms=tr)
        ak.curtain(K, s, 2.4, ZR + PARA, GLASS, MUL, 1.0, 2.2, mullion=1.5, transoms=tr)
        ak.entrance(K, s, 1.0, 2.2, doors=1, leaf=0.9, head=2.2, top=2.4, recess=0.1, glass=GLASS, frame=DKF, wall=MUL)
    for a, b in flush:
        wX.quad(K, "lo", ZINC, a, b, 2.2, Z1)
        ak.entrance(K, wX, a, b, doors=1, leaf=0.9, head=2.1, top=2.2, recess=0.05,
                    glass=(ZINC, (0.62, 0.64, 0.66)), frame=DKF, wall=ZINC)


def build():
    K = ak.Kit()
    K.tint[ZINC] = (0.45, 0.49, 0.53)                      # pre-weathered zinc, darker than the library silver
    K.tint[BRICK] = (0.55, 0.5, 0.5)
    rng = random.Random(7)
    osm = mk.ring(O["osm_footprint"])
    W = ak.walls(osm)
    w6, w7 = W[6], W[7]
    wE = ak.Wall(W[8].a, W[10].a)                           # edges 8+9 are collinear: one east wall of the strip
    up = mk.ring(UPPER)

    # ground storey on the OSM ring
    entrances(K, w7, wE)
    wX = ak.Wall(W[13].a, W[16].a)                          # edges 13-15 are collinear: one E wall of the W block
    exits(K, wX)
    for i, w in enumerate(W):
        if w.L < 0.05 or i in (7, 8, 9, 13, 14, 15):
            continue
        f = facing(w)
        if i == 6:                                       # S strip: glass west, brick east with teal windows [seen sv_S1]
            ub = BRICK_X - w.a[0]
            ak.curtain(K, w, 0, Z1, GLASS, MUL, 0, ub, mullion=1.8, transoms=[3.0])
            ak.punched(K, w, 0, Z1, BRICK, [(ub + 1.2, ub + 2.6, 0.9, 3.2), (ub + 3.6, ub + 5.0, 0.9, 3.2),
                                            (ub + 6.0, ub + 7.4, 0.9, 3.2)], GREEN, depth=0.2, mullion=0.0, frame=MUL,
                       sill=CREAM, u0=ub, u1=w.L)
        else:
            glazed(K, w, {"S": GLASS, "N": DARK}.get(f, GREEN), [])
        if not ak.on_ring(w.p(w.L / 2, 0, 0)[:2], up) or i == 5:
            u0 = w.L - 4.9 if i == 5 else 0.0
            w.quad(K, "lo", ZINC, u0, w.L, Z1, Z1 + 0.5)       # podium fascia [inferred]
    # B1 parkade level (floor -4, layout FB1) exposed where the LiDAR ground falls 2-3.3 m west of the NW wing
    # (parkade ramp side [lidar]); precast wall continuing the podium, one dark vehicle opening [inferred]
    ZB = -3.5
    ak.punched(K, W[0], ZB, 0, CREAM, [(7.0, 10.5, ZB, -0.9, DARK)], DARK, depth=0.2, u0=4.0, u1=W[0].L)
    W[1].quad(K, "lo", CREAM, 0, W[1].L, ZB, 0)
    W[2].quad(K, "lo", CREAM, 0, 7.5, ZB, 0)
    for pod in PODIUM:
        K.poly("lo", ROOFM, mk.ring(pod), Z1 + 0.2)

    # F02-F04: zinc long faces (PV louvres on the south), checker ends
    for w in ak.walls(up):
        f = facing(w)
        if f == "E" and abs(w.a[0] - 29.6) < 0.1:                       # E face of the W block: lap zinc + bays, see exits()
            continue
        if f in "NS":
            zinc(K, w, pv=f == "S")
        else:
            checker(K, w, rng, hand_u=8.5 if f == "E" and w.a[0] > 50 else None)
    ak.parapet(K, up, ZR, PARA, ZINC, CREAM, ROOFM)
    for r in DARK_ROOF:
        K.poly("md", DARK, mk.ring(r), ZR + 0.05)

    # roof: mechanical penthouse, stair, louvred monitor
    with K.tinted((0.85, 0.87, 0.9)):
        ak.prism(K, mk.ring(P1), ZR, ZR + PH, ZINC, ROOFM)
        ak.prism(K, mk.ring(P1_LO), ZR, ZR + PH_LO, ZINC, ROOFM)
        ak.prism(K, mk.ring(STAIR), ZR, ZR + 2.4, ZINC, ROOFM)
        ak.prism(K, mk.ring(MONITOR), ZR, ZR + 2.2, ZINC, ROOFM)
        for r in (mk.rect(8.0, 8.0, 3.0, 2.0), mk.rect(18.0, -6.0, 2.5, 2.5)):   # rooftop units [inferred]
            ak.prism(K, mk.ring(r), ZR + PH, ZR + PH + 1.2, ZINC, ZINC, tag="hi")
    for z in (ZR + 0.5, ZR + 1.1, ZR + 1.7):               # monitor louvres, S face
        mw = ak.walls(mk.ring(MONITOR))[0]
        mw.box(K, "hi", ZINC, 0.3, mw.L - 0.3, z, z + 0.12, 0, 0.08)

    # review cameras, eye level
    CAMERAS.update({
        "ent_S": (((38.8, -36.2, 1.7), (35.1, -25.2, 1.6), 24.0), (1024, 640)),
        "ent_X1": ((wX.p(2.8 + 3.0, 9.0, 1.7), wX.p(2.8 + 0.6, 0, 1.4), 24.0), (1024, 640)),
        "ent_X2": ((wX.p(15.4 + 3.0, 9.0, 1.7), wX.p(15.4 + 0.6, 0, 1.4), 24.0), (1024, 640)),
    })
    return K


# Street View twin of the main entrance (view-only render): pano 51.0743936,-114.1435527, 20h 90t 80y (sv_S3), 1280x577
VIEWS = {"sv_S3": ak.sv_cam(30.3, -41.0, 2.5, 20, 0, 80, (1280, 577))}


def main(render=True):
    K = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Child Development Centre", storeys="4 + penthouse",
                  notes="No free photos; view-only refs (see refs/SOURCES.md). Plan sheets 01-04 sit on OSM; "
                        "penthouse + monitor placed from LiDAR; heights LiDAR. Not geo-checked beyond OSM.")
