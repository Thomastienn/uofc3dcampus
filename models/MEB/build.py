"""MEB (Mechanical Engineering Building, ex Petro-Canada, 1978) on archkit (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MEB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MEB.blend, MEB.glb (hi), MEB_md.glb, MEB_lo.glb, meta.json, renders/.

Facts and tags: refpack/REFS.md. Plan sheets F01-F06 sit on OSM way/23647433 (F02-F06 were ~13 m off
before the layout fix); F07 is still misplaced by ~(+6 m E, +12 m N). The rings below are OSM vertices plus
plan features (F03 east end; F07 moved by (-6, -12.5)). z = 0 = L1 floor (E loading yard); L2 (z 4) is at
grade on the N and S (City 3D: N ground 3.9 m above the E yard).
Entrances (no OSM node in data/osm_paths.json, Overpass unreachable): S main [seen uc_hero], N [inferred].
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
REFS = 1                         # committable reference photos in refs/ (KartaView 28332540)

PRE, GLASS, MULL, TRIM, ROOF_M = "cf_precast_cream", "cf_glass_dark", "cf_mullion_black", "cf_trim_dark", "cf_roof_grey"
CONC, MECH, RED_M = "cf_concrete_grey", "cf_rooftop_mech", "cf_trim_white"
RED = (0.80, 0.10, 0.08)         # entrance portal band, tinted white trim [seen uc_hero]
LO_MERGE = {MULL: GLASS, TRIM: ROOF_M, CONC: PRE, MECH: ROOF_M, RED_M: PRE}

STOREY = 4.0
N_BAR = 6                        # L1-L6: hero photo shows L2-L6 above the S entrance grade [seen]
Z_BAR = N_BAR * STOREY           # 24.0
Z_WING = 8.0                     # high-bay lab wing, L1 double height + L2 offices at its S end [seen ref1, approx]
PARA = 0.6
Z_PH = 28.0                      # F07 mech penthouse top: City 3D roof max 1137.52 - E grade 1109.33 = 28.2 [City 3D]
HEIGHT = Z_PH
GRADE = 3.5                      # terrace top in front of the L2 entrances (door floor z 4.0, 3 risers)
TOP, TOPW = Z_BAR + PARA, Z_WING + PARA

CAMERAS = {
    "ref1_kv_ne": (((72.0, 80.0, 1.5), (94.5, -4.0, 4.0), 18.0), (768, 432)),     # KartaView 28332540
    "ent_S": (((-9.6, -16.8, 5.3), (-16.6, -3.7, 5.5), 24.0), (1024, 640)),     # main entrance, 1.7 m over the terrace
    "ent_N": (((-14.0, 28.0, 5.7), (-14.0, 13.9, 5.5), 20.0), (1024, 640)),
    "ent_Eload": (((60.0, 5.0, 1.7), (45.6, 12.0, 2.0), 24.0), (1024, 640)),
}
VIEWS = {   # view-only UCalgary hero (S face, from SE, ground)
    "vo_hero": (((-24.0, -34.0, 5.2), (-10.0, -4.0, 11.0), 26.0), (768, 432)),
}

FP = O["osm_footprint"]


def clean(pts, min_edge=0.6, min_cross=0.05):
    """Drop OSM micro-steps and collinear vertices so the mitred parapet offset stays simple."""
    pts = [tuple(p) for p in pts]
    changed = True
    while changed:
        changed = False
        for i in range(len(pts)):
            a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]
            short = ((b[0] - c[0]) ** 2 + (b[1] - c[1]) ** 2) ** 0.5 < min_edge
            cross = abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]))
            if short or cross < min_cross * max(1e-9, ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5):
                del pts[i]
                changed = True
                break
    return pts


# Stepped bar L1-L6: OSM north/west/south edges; east end from F03 (stair/office over the wing) [plan].
BAR = clean(FP[1:35] + [(32.75, -12.5), (31.0, -12.5), (31.0, -6.5), (27.03, -6.5)])
WING = FP[33:40]                 # lab wing, N-S along the east (OSM)
# F06 (partial sheet, doubtful mpp) is not used. Mechanical penthouse (F07 level): F07 shape moved ~3 m north
# toward the lean-corrected satellite outline, kept inside the bar; contains the City 3D roof-max (-4.2, -4.1).
PH = [(-8.5, -6.0), (9.4, -6.0), (9.4, 4.8), (6.5, 4.8), (6.5, 1.5), (-8.5, 1.5)]


def wall_near(ring, pt):
    ws = ak.walls(ring)
    return min(ws, key=lambda W: (W.p(W.L / 2, 0, 0)[0] - pt[0]) ** 2 + (W.p(W.L / 2, 0, 0)[1] - pt[1]) ** 2)


def storeys_ops(w, first, pitch=4.8, width=3.4):
    """Window columns, pier u's between them, and the openings of storeys first..N_BAR-1."""
    cols = ak.spaced(w.L, width, pitch, 0.9)
    piers = [(a[1] + b[0]) / 2 for a, b in zip(cols, cols[1:])]
    return cols, piers, ak.grid(cols, ak.rows(first * STOREY, N_BAR - first, STOREY, sill=0.9, head=3.0))


def bays(K, w, cols, first):
    """Projecting bays (every 2nd window column, L2+): dark-reveal box 0.5 m out with a glass face
    [seen uc_hero S face: projecting splayed bays with dark reveals; splay itself not modelled]."""
    for i, (a, b) in enumerate(cols):
        if i % 2:
            continue
        for k in range(max(first, 1), N_BAR):
            z0, z1 = k * STOREY + 0.6, k * STOREY + 3.3
            w.box(K, "md", TRIM, a - 0.15, b + 0.15, z0, z1, 0.0, 0.5)
            w.quad(K, "md", GLASS, a + 0.1, b - 0.1, z0 + 0.25, z1 - 0.25, 0.51)


def facade(K, w, first, u0=0.0, u1=None):
    """Beige precast wall with dark ribbon windows, piers (bays) and slab bands between them [seen uc_hero;
    on faces without a photo inferred]."""
    cols, piers, ops = storeys_ops(w, first)
    u1 = w.L if u1 is None else u1
    if not cols or u1 - u0 < 1.0:
        w.quad(K, "lo", PRE, u0, u1, 0, TOP)
        return
    south = w.n[1] < -0.7                                  # S faces carry the bays [seen uc_hero]
    keep = [o for o in ops if o[0] >= u0 and o[1] <= u1 and not (south and cols.index((o[0], o[1])) % 2 == 0 and o[2] >= STOREY)]
    ak.punched(K, w, 0, TOP, PRE, keep, GLASS, depth=0.2, mullion=1.7, frame=MULL, u0=u0, u1=u1)
    if south:
        bays(K, w, [c for c in cols if c[0] >= u0 and c[1] <= u1], first)
    with K.tinted((0.92, 0.9, 0.86)):
        ak.piers(K, w, [p for p in piers if u0 < p < u1], 0.9, max(STOREY * first - 0.3, 0.0), TOP - 0.15, 0.3, PRE)
    edges = [0.0, *piers, w.L]
    for z in range(max(first, 1), N_BAR):
        for a, b in zip(edges, edges[1:]):
            if a >= u0 and b <= u1:
                ak.band(K, w, z * STOREY - 0.35, z * STOREY + 0.1, 0.1, TRIM,
                        a + (0.45 if a else 0.2), b - (0.45 if b < w.L else 0.2))


def hole_wall(K, w, h0, h1, hz0, hz1, first):
    """Facade with the entrance hole h0..h1 x hz0..hz1 left empty; wall below it blank, above it plain."""
    facade(K, w, first, 0.0, h0 - 0.01)
    facade(K, w, first, h1 + 0.01, w.L)
    w.quad(K, "lo", PRE, h0, h1, 0, hz0)
    w.quad(K, "lo", PRE, h0, h1, hz1, TOP)


def terrace(K, w, u0, u1):
    w.box(K, "lo", CONC, u0, u1, 0.0, GRADE, 0.0, 5.0)     # L1 is below grade on the S/N faces [City 3D + seen]


def main_entrance(K, W):
    """S face of the west block: glazed L2 lobby under a red band, recessed door pair, 3 wide shallow steps, no rails [seen uc_hero 2026-12-10: white strip over the red band, grey piers
    beside the door zone, low dark ribbon E of it; seen] [seen
    uc_hero; position along the face by pixel ratio; no OSM node found]. Red leg at the x -9.4 step."""
    L = W.L
    u0, u1, d0, d1 = 0.6, 14.6, 6.4, 9.4
    W.quad(K, "lo", PRE, 0, L, 0, 4.0)
    W.quad(K, "lo", PRE, 0, u0, 4.0, 7.0)
    W.quad(K, "lo", PRE, u1, L, 4.0, 7.0)
    ak.curtain(K, W, 4.0, 7.0, GLASS, MULL, u0, d0 - 1.0, mullion=1.5)          # W of the door: dark glass strip [seen, behind wrap]
    W.quad(K, "lo", PRE, d1 + 1.0, u1, 4.0, 4.9)                                  # E of the door: low dark ribbon only [seen]
    W.quad(K, "lo", PRE, d1 + 1.0, u1, 6.2, 7.0)
    ak.curtain(K, W, 4.9, 6.2, GLASS, MULL, d1 + 1.0, u1, mullion=1.5)
    W.quad(K, "lo", PRE, d0 - 1.0, d0, 4.0, 7.0)
    W.quad(K, "lo", PRE, d1, d1 + 1.0, 4.0, 7.0)
    with K.tinted((0.62, 0.62, 0.6)):                                             # grey cladding piers either side of the door zone [seen]
        W.box(K, "md", CONC, d0 - 1.0, d0, 4.0, 7.0, 0.0, 0.25)
        W.box(K, "md", CONC, d1, d1 + 1.0, 4.0, 7.0, 0.0, 0.25)
    W.quad(K, "lo", PRE, 0, L, 7.0, 7.9)
    W.box(K, "md", RED_M, u0 - 0.3, u1 + 0.3, 7.9, 8.9, 0.0, 0.1)                 # white panel strip above the red band [seen]
    cols, _, ops = storeys_ops(W, 2)
    keep = [o for o in ops if o[2] >= 8.0 and cols.index((o[0], o[1])) % 2]
    ak.punched(K, W, 7.9, TOP, PRE, keep, GLASS, depth=0.2, mullion=1.7, frame=MULL)
    bays(K, W, [c for i, c in enumerate(cols) if i % 2 == 0], 2)
    with K.tinted(RED):
        W.box(K, "md", RED_M, u0 - 0.3, u1 + 0.3, 7.0, 7.9, 0.0, 0.6)
        W.box(K, "md", RED_M, u1 - 0.3, u1 + 0.3, 4.0, 7.0, 0.0, 0.6)
    ak.entrance(K, W, d0, d1, z=4.0, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.8, glass=GLASS, frame=MULL,
                wall=PRE, stone=CONC, steps=dict(ground=GRADE, n=3, run=0.33, landing=2.0, u=(d0 - 1.0, d1 + 1.0)),
                opener=(d1 + 0.6, 0.6))
    terrace(K, W, 0.0, L - 0.05)


def north_entrance(K, W):
    """N face of the west block, L2 at grade on the parking side [inferred door: no photo, no OSM node]."""
    h0, h1 = 4.0, 7.0
    hole_wall(K, W, h0, h1, 4.0, 7.0, 1)
    ak.entrance(K, W, h0, h1, z=4.0, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.4, glass=GLASS, frame=MULL,
                wall=PRE, stone=CONC, canopy=dict(out=1.8, z=7.0, thick=0.2, fascia=0.3, mat=TRIM, soffit=TRIM),
                steps=dict(ground=GRADE, n=3, run=0.33, landing=1.5, u=(h0 - 0.4, h1 + 0.4)))
    terrace(K, W, 0.0, W.L)


def build():
    K = ak.Kit()
    bar, wing, ph = (mk.ring(r) for r in (BAR, WING, PH))
    S, N = wall_near(bar, (-17.0, -3.7)).p(0, 0, 0), wall_near(bar, (-18.0, 13.9)).p(0, 0, 0)
    for w in ak.walls(bar):
        if w.p(0, 0, 0) == S:
            main_entrance(K, w)
        elif w.p(0, 0, 0) == N:
            north_entrance(K, w)
        elif w.L < 1.5:
            w.quad(K, "lo", PRE, 0, w.L, 0, TOP)
        else:
            facade(K, w, 0 if w.p(w.L / 2, 0, 0)[0] > 20 else 1)   # L1 only exposed on the E (loading yard)
    ak.parapet(K, bar, Z_BAR, PARA, PRE, TRIM, ROOF_M)
    ak.prism(K, ph, Z_BAR, Z_BAR + 1.6, PRE)                          # penthouse base [plan + satellite]
    ak.prism(K, ph, Z_BAR + 1.6, Z_PH, MECH, ROOF_M)                  # louvre band [seen sat]
    for c, y, w_, d in ((-17.0, 0.0, 2.8, 2.4), (18.0, -8.0, 4.0, 3.2)):   # rooftop units [inferred]
        ak.prism(K, mk.rect(c, y, w_, d), Z_BAR, Z_BAR + 1.8, MECH, MECH, tag="hi")
    # lab wing: mostly blank precast; ribbon windows at its S end; loading doors on the E face [positions inferred]
    for w in ak.walls(wing):
        if w.n[1] < -0.7:                                             # S face, offices over the lab [inferred]
            ak.punched(K, w, 0, TOPW, PRE, ak.grid(ak.spaced(w.L, 2.6, 4.2, 0.8), [(1.0, 3.3), (5.0, 7.2)]), GLASS,
                       depth=0.2, mullion=1.3, frame=MULL)
        elif w.n[0] > 0.7 and w.L > 30:                               # E face: blank, 2 loading doors, dark fascia [seen ref1]
            doors = [(u, u + 4.0, 0.0, 4.5, TRIM) for u in (14.0, 30.0)]
            ak.punched(K, w, 0, TOPW, PRE, doors, GLASS, depth=0.3)
            ak.band(K, w, Z_WING - 0.9, Z_WING, 0.1, TRIM, 0.0, w.L)
            for u in (14.0, 30.0):
                ak.canopy(K, w, u - 0.3, u + 4.3, 4.9, 0.9, TRIM, thick=0.15, soffit=TRIM)
        else:
            w.quad(K, "lo", PRE, 0, w.L, 0, TOPW)
    ak.parapet(K, wing, Z_WING, PARA, PRE, TRIM, ROOF_M)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  osm="way/23647433", name="Mechanical Engineering Building", storeys=N_BAR,
                  notes="OSM + plan rings (F03 east end; F07 penthouse sheet misplaced, shifted ~(-6, -12.5) m). "
                        "Bar L1-L6 (24 m) from the view-only UCalgary photo; penthouse top 28 m from City 3D "
                        "Buildings (struct 1006144). L1 exposed only on the E (loading yard); L2 at grade on the "
                        "N and S. S entrance [seen]; N entrance, bays on unseen faces, loading doors, rooftop "
                        "units [inferred]. One committable KartaView photo (NE, wing E face).")


if __name__ == "__main__":
    main()
