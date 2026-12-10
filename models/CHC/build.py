"""CHC (Craigie Hall Block C) exterior on archkit (models/_tools/REMODEL.md). Sources, heights and
the [seen]/[lidar]/[plan]/[inferred] tags are in refpack/REFS.md and refs/SOURCES.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHC.blend, CHC.glb (hi), CHC_md.glb, CHC_lo.glb, meta.json, renders/.

Frame: no OSM ring for the block (OSM way/4973053 is the whole Craigie Hall complex), so the origin
is the centroid of the CHC plan outlines (outlines.json). The plans match that way along every CHC
wall. z = 0 is the floor of F01 at the SE face / main entrance.
Entrances (osm_paths.json positions, snapped to this model's walls; no node ids, Overpass blocked):
  main  (23.1, -3.0) hinged, level 0: 3 glazed door units, silver frames, 4-light transom, ~0.3 m recess,
        level forecourt (no canopy, steps or landing), dark perforated screen above to the roof, brown
        stone pier + green-grey louvre on the E wall (B-N) [seen sv May/Jun 2026]; position [OSM, seen].
  wing  (13.1, 14.4) hinged, level 0: single plain grey door, flush, no canopy, wall blank [seen sv Sep 2026 sv_wing_ne_D240; position OSM].
  wing  (15.7, 13.9) double, level 1: in the short E facet of the wing [OSM; modelled as one
        leaf in the 1.7 m facet, level 1 ignored; [inferred]: no photo shows it].
  not modelled: (-11.4, -22.8) and (-18.9, -9.3) belong to CHD (party wall side).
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
REFS = 2                        # committable reference photos in refs/
LO_MERGE = {"cf_concrete_grey": "cf_precast_cream", "cf_mullion_silver": "cf_precast_cream",
            "cf_glass_clear": "cf_glass_blue", "cf_metal_white": "cf_precast_cream", "cf_rooftop_mech": "cf_roof_gravel"}

WALL, GLASS, CLEAR, MUL = "cf_precast_cream", "cf_glass_blue", "cf_glass_clear", "cf_mullion_silver"
COPING, GRAVEL, MECH = "cf_concrete_grey", "cf_roof_gravel", "cf_rooftop_mech"

# Heights above the F01 floor: [lidar] roofs 13.9 (coping top), 8.7 (NW strip), 5.1 (wing), 19.1
# (penthouse) over a datum that equals SE grade (+0.0); storey split [ref1 camera fit: 3 storeys].
Z1, Z2, Z3 = 4.4, 8.8, 13.5     # F02 floor, F03 floor, main roof [inferred split of the lidar total]
PAR = 0.4                       # coping band above the top windows: top 13.9 [lidar], 8.7 strip
Z_WING, WING_PAR = 4.5, 0.6     # lecture wing roof 4.5 + parapet = 5.1 [lidar 317 m2]
PH = (Z3, 19.1)                 # white penthouse top [lidar 19.1 m, 48 m2]
HEIGHT = PH[1]
GAP = 0.05                      # stand-off from the CHD wall (no coplanar faces)
BEIGE = (0.84, 0.82, 0.77)      # pale cream: piers, entrance-block walls [seen sv May 2026: piers lighter than panels]
BAYS = (0.78, 0.77, 0.74)       # darker beige aggregate panels between the piers [seen sv May 2026]
GREYWALL = (0.82, 0.82, 0.80)   # wing wall: grey-beige aggregate [seen sv Sep 2026]
SCREEN = (0.30, 0.30, 0.32)     # dark perforated screen above the main doors [seen sv May 2026]
LOUVRE = (0.40, 0.52, 0.45)     # same screen seen from the E, green-grey [seen sv Jun 2026]
STONE = (0.55, 0.45, 0.38)      # brown stone pier at the entrance block [seen sv Jun 2026]


def shift(a, b, d):
    """Move edge a-b by d along its left normal (inward for a CCW ring)."""
    L = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5
    n = (-(b[1] - a[1]) / L * d, (b[0] - a[0]) / L * d)
    return (a[0] + n[0], a[1] + n[1]), (b[0] + n[0], b[1] + n[1])


def meet(p, d, q, e):
    """Intersection of the lines p + t d and q + s e."""
    den = d[0] * e[1] - d[1] * e[0]
    t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den
    return (p[0] + t * d[0], p[1] + t * d[1])


# Main bar, F02 plan outline [plan]. SW wall (shared with CHD) moved GAP inward.
S_C, W_C = shift((-8.07, -23.78), (-16.76, -8.81), -GAP)
E_C, N_C = (22.66, -6.42), (18.34, 10.31)
A_C, B_C = (21.55, -4.49), (25.67, -2.29)      # E-corner recess edge (main entrance wall A-B)
NW_SW = (-13.58, -7.02)         # where F03 widens to the full bar at the SW end [plan F03]
NE_END = [E_C, A_C, B_C, N_C, (14.28, 8.01)]
STRIP_NW = [(14.28, 8.01), (13.99, 8.51), (11.97, 7.58), NW_SW]   # NW wall under the F02 roof strip
BAR = [S_C] + NE_END + STRIP_NW[1:] + [W_C]
AX = (0.869, 0.495)             # bar long axis (SW -> NE), 29.7 deg
NW_N = (0.495, -0.869)          # normal of the NW wall pointing into the bar

# F03: SE part of the bar; a 3.3 m strip along the NW wall stays at F02 roof level [plan F03, Esri].
SET = 3.3
nw0 = (W_C[0] + NW_N[0] * SET, W_C[1] + NW_N[1] * SET)
P1 = meet(nw0, AX, (14.28, 8.01), NW_N)
P2 = meet(nw0, AX, NW_SW, NW_N)
F03 = [S_C] + NE_END + [P1, P2, NW_SW, W_C]
STRIP = STRIP_NW + [P2, P1]

# Lecture-theatre wing, F01 only [plan F01]; closing edges run inside the bar (hidden, not walled).
WG_S, WG_W = shift((-16.6, -9.4), (-25.09, 6.09), -GAP)
nwi = (W_C[0] + NW_N[0] * 0.1, W_C[1] + NW_N[1] * 0.1)
I_SW = meet(nwi, AX, S_C, (W_C[0] - S_C[0], W_C[1] - S_C[1]))
X_N = (N_C[0] - 0.503 * GAP, N_C[1] + 0.865 * GAP)
Y_IN = (17.0, 9.0)
WING = [I_SW, WG_S, WG_W, (5.41, 23.31), (13.78, 9.36), (17.31, 11.35), (16.48, 12.8), (16.75, 12.95), X_N, Y_IN]
WING_HIDDEN = [(X_N, Y_IN), (Y_IN, I_SW)]

# SE face piers: 1.6 m wide, 0.3 m proud, 3.05 m bay [plan F01 saw-tooth, seen photos].
PIER_U0, BAY, PIER_W, PIER_D = 0.83, 3.05, 1.6, 0.3
WIN_W, SILL, HEAD = 1.1, 0.9, 2.1   # white aluminium window ~1.1 x 1.2 m, sill 0.9 m, per bay per storey [seen sv May 2026]

SUNK, SUNK_Z = (25.4, 34.2), -1.5   # SE-face stretch over the lidar dip, wall foot z [lidar]

# Penthouse on the SW half of the F03 roof, 1.2 m behind the SE face [ref1 fit, hero, Esri].
PH_ALONG, PH_ACROSS = (0.6, 16.0), (1.2, 7.2)

# Main entrance on wall A-B (L 4.67 m): hole u 0.7-3.97 [OSM node at u 2.1].
E0, E1, E_TOP = 0.7, 3.97, 3.0
# Wing doors: (wall a, wall b, u0, u1) found by endpoints; single leaves [OSM; inferred].
WING_DOORS = [((13.78, 9.36), (5.41, 23.31), 4.05, 5.35), ((16.48, 12.8), (17.31, 11.35), 0.2, 1.45)]


def bar_pt(along, across):
    """Point `along` m from the S corner along the SE wall, `across` m into the bar."""
    return (S_C[0] + AX[0] * along - NW_N[0] * across, S_C[1] + AX[1] * along - NW_N[1] * across)


def _between(w, a, b):
    near = lambda p, q: abs(p[0] - q[0]) < 0.05 and abs(p[1] - q[1]) < 0.05
    e = w.p(w.L, 0, 0)
    return (near(w.a, a) and near(e, b)) or (near(w.a, b) and near(e, a))


def find(ws, a, b):
    """The wall running between points a and b (either direction)."""
    for w in ws:
        if _between(w, a, b):
            return w
    raise KeyError((a, b))


WALLS = ak.walls(mk.ring(BAR))
MAIN = find(WALLS, A_C, B_C)
WING_WALLS = ak.walls(mk.ring(WING))

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1_jgcab: window-column centres of the SE face (u from the S corner) at the coping and at
# grade, read on refs/ref1_jgcab.jpg (614 x 768). Coplanar, so fitted from a guess.
_U = [2.355 + 3.05 * k for k in range(5)]
_REF1_PX = [(369.5, 566.5), (404, 567.5), (436.5, 567), (475.5, 566.5), (511.5, 565.5),
            (373, 745), (411.5, 745), (452, 746.5), (491.5, 748), (537.5, 750)]
_REF1_W = [(S_C[0] + AX[0] * u, S_C[1] + AX[1] * u, z) for z in (13.4, 0.0) for u in _U]


def _ent_cam(w, u, du, out=10.0):
    return ((w.p(u + du, out, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))


_w1, _w2 = (find(WING_WALLS, *WING_DOORS[i][:2]) for i in (0, 1))
CAMERAS = {
    "ref1_jgcab": (mk.fit_camera(_REF1_W, _REF1_PX, (614, 768), guess=((20, -66, 1.6), (-2, -35, 20), 33)), (614, 768)),
    "ent_ne": _ent_cam(MAIN, 2.3, 3.0),
    "ent_wing1": _ent_cam(_w1, 4.7, 2.5, 8.0),
    "ent_wing2": _ent_cam(_w2, 0.83, 1.5, 8.0),
}
# View-only Street View checks of the main entrance (pano positions in the model frame, SHOTS.md): renders/view_only/.
_sv = lambda x, y, h, vf: ak.sv_cam(x, y, 2.5, h, 0, vf, (1024, 462))
VIEWS = {"sv_main_B_close": _sv(34.0, -18.1, 330, 35), "sv_main_A_close": _sv(24.0, -19.2, 355, 40),
         "sv_main_C": _sv(50.5, -18.9, 300, 80)}


# -------------------------------------------------------------------- BUILD ----
def rows_for(z0, z1):
    """Window rows (sill, head) of the storeys that start inside z0..z1 (coping band excluded)."""
    return [(b + SILL, b + HEAD) for b in (0.0, Z1, Z2) if z0 <= b + 0.01 and b + HEAD < z1]


def punch(K, w, z0, z1, u0=0.0, u1=None, rows=None):
    """Plain-pattern wall: window rows in the 1.45 m-bay rhythm on walls long enough, flat otherwise."""
    u1 = w.L if u1 is None else u1
    cols = ak.spaced(u1 - u0, WIN_W, BAY, 0.9)
    rws = rows_for(z0, z1) if rows is None else rows
    ops = [(a + u0, b + u0, s, h) for a, b in cols for s, h in rws]
    with K.tinted(BAYS):
        ak.punched(K, w, z0, z1, WALL, ops, GLASS, depth=0.15, mullion=0.0, frame=MUL, sill=COPING, u0=u0, u1=u1)


def holed(K, w, u0, u1, top, zt, above=None):
    """Plain wall z 0..zt with an empty hole u0..u1 x 0..top (entrance() fills it); `above` = (mat, tint)
    for the wall over the hole."""
    w.quad(K, "lo", WALL, 0, u0, 0, zt)
    w.quad(K, "lo", WALL, u1, w.L, 0, zt)
    m, c = above or (WALL, (1, 1, 1))
    with K.tinted(c):
        w.quad(K, "lo", m, u0, u1, top, zt)


def se_face(K):
    """SE face: bays with recessed windows, beige piers 0.3 m proud to just under the coping [seen]."""
    se = WALLS[0]
    top = Z3 + PAR
    ps, u = [], PIER_U0
    while u + PIER_W / 2 < se.L - 0.5:
        ps.append(u)
        u += BAY
    ops = []
    for p, q in zip(ps, ps[1:]):
        c = (p + q) / 2
        ops += [(c - WIN_W / 2, c + WIN_W / 2, b + SILL, b + HEAD) for b in (0.0, Z1, Z2)]
    with K.tinted(BAYS):
        ak.punched(K, se, 0, top, WALL, ops, GLASS, depth=0.15, mullion=0.6, frame=MUL, sill=COPING)
    ak.piers(K, se, ps, PIER_W, 0, top - 0.1, PIER_D, WALL)
    # Sunken apron by the E end: lidar ground drops to -1.4 m at u 26-34 (-0.6 base) [lidar]; the bays and
    # piers continue down to it [inferred: no photo shows the face below grade]
    with K.tinted(BAYS):
        se.quad(K, "lo", WALL, SUNK[0], SUNK[1], SUNK_Z, 0)
    ak.piers(K, se, [p for p in ps if SUNK[0] < p < SUNK[1]], PIER_W, SUNK_Z, 0, PIER_D, WALL)


def bar(K):
    for a, b in zip(BAR[1:], BAR[2:] + BAR[:1]):
        w = find(WALLS, a, b)
        if w is MAIN:
            holed(K, w, E0, E1, E_TOP, Z3 + PAR, above=(MECH, SCREEN))   # dark perforated screen to the roof [seen sv]
        elif a == B_C:                                 # E wall of the entrance block [seen sv Jun 2026; u > 9.9 inferred]
            w.quad(K, "lo", WALL, 0, 9.9, 0, Z3 + PAR)
            with K.tinted(STONE):
                w.box(K, "md", COPING, 0, 0.9, 0, Z3 + PAR, 0, 0.2)
            with K.tinted(LOUVRE):
                w.quad(K, "lo", MECH, 1.6, 5.6, 0, Z3 + PAR, o=0.02)
            punch(K, w, 0, Z3 + PAR, 9.9, w.L)
        elif w.L < 3.0 or (a == W_C):                  # recess jog, strip end, CHD party wall
            w.quad(K, "lo", WALL, 0, w.L, 0, Z2 + PAR if a in STRIP_NW[:3] else Z3 + PAR)
        elif a in STRIP_NW[:3]:                        # NW wall under the F02 strip roof
            punch(K, w, 0, Z2 + PAR)
        else:
            punch(K, w, 0, Z3 + PAR)
    # F03-only walls around the strip (from Z2) [plan F03]
    for a, b in ((NE_END[-1], P1), (P1, P2), (P2, NW_SW)):
        w = ak.walls([a, b])[0]
        punch(K, w, Z2, Z3 + PAR) if w.L > 3.0 else w.quad(K, "lo", WALL, 0, w.L, Z2, Z3 + PAR)
    # NW strip parapet and gravel roof at the F02 level [plan F03, Esri]
    for a, b in zip(STRIP_NW, STRIP_NW[1:]):
        w = ak.walls([a, b])[0]
        w.quad(K, "lo", WALL, 0, w.L, Z2, Z2 + PAR, o=-0.3, facing=-1)
        w.box(K, "lo", COPING, 0, w.L, Z2 + PAR, Z2 + PAR + 0.05, -0.35, 0.04)
    K.poly("lo", GRAVEL, mk.ring(STRIP), Z2)
    ak.parapet(K, mk.ring(F03), Z3, PAR, WALL, COPING, GRAVEL)
    se_face(K)


def wing(K):
    """Windowless lecture-theatre wing, precast, parapet and gravel roof [plan F01; inferred]."""
    ring = mk.ring(WING)
    top = Z_WING + WING_PAR
    with K.tinted(GREYWALL):
        for w in ak.walls(ring):
            if any(_between(w, p, q) for p, q in WING_HIDDEN):
                continue
            door = next((x for x in WING_DOORS if _between(w, x[0], x[1])), None)
            if door:
                holed(K, w, door[2], door[3], 2.4, top)
            else:
                w.quad(K, "lo", WALL, 0, w.L, 0, top)
    ak.parapet(K, ring, Z_WING, WING_PAR, WALL, COPING, GRAVEL)
    for cx, cy, a, b, ang in ((-2.0, 4.0, 3.2, 2.0, 30), (4.0, 12.0, 2.6, 2.0, 30), (-9.0, -1.0, 2.2, 2.2, 30)):
        assert ak.inside((cx, cy), ring)
        ak.prism(K, mk.rect(cx, cy, a, b, ang), Z_WING, Z_WING + 1.5, MECH, MECH, tag="hi")   # [inferred, Esri]


def entrances(K):
    # Main: 3 glazed door units, flat forecourt, no canopy/steps, 4-light transom, 0.3 m recess [seen sv May 2026]
    ak.entrance(K, MAIN, E0, E1, z=0.0, doors=3, leaf=0.98, head=2.4, top=E_TOP, recess=0.3, glass=CLEAR,
                frame=MUL, wall=WALL, stone=COPING, opener=(E0 - 0.3, 0.8))
    for a, b, u0, u1 in WING_DOORS:
        w = find(WING_WALLS, a, b)
        ak.entrance(K, w, u0, u1, z=0.0, doors=1, leaf=0.95, head=2.2, top=2.4, recess=0.05, glass=MECH,
                    frame=MECH, wall=WALL, stone=COPING)


def penthouse(K):
    """White mechanical penthouse, louvre on the SE face, guard rail in front [seen ref1, hero]."""
    a0, a1 = PH_ALONG
    c0, c1 = PH_ACROSS
    ring = mk.ring([bar_pt(a0, c0), bar_pt(a1, c0), bar_pt(a1, c1), bar_pt(a0, c1)])
    ak.prism(K, ring, PH[0], PH[1], "cf_metal_white", "cf_metal_white")   # white panels [seen]
    sw = max(ak.walls(ring), key=lambda w: w.n[0] * AX[1] - w.n[1] * AX[0])      # the SE-facing wall
    sw.quad(K, "md", MECH, sw.L * 0.55, sw.L * 0.85, PH[0] + 1.0, PH[1] - 0.4, o=0.02)
    z = PH[0] + 1.1
    while z < PH[1] - 0.5:
        ak.band(K, sw, z, z + 0.05, 0.1, MECH, sw.L * 0.55, sw.L * 0.85)
        z += 0.2
    ak.railing(K, [bar_pt(a0, 0.6), bar_pt(a1, 0.6)], Z3, MECH, h=1.05, post=2.0)


def build():
    K = ak.Kit()
    for r in (BAR, F03, STRIP):
        assert mk.area(r) > 0, "rings must be CCW"
    K.tint[WALL] = BEIGE
    bar(K)
    wing(K)
    entrances(K)
    penthouse(K)
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 150, 28), (640, 480)), **CAMERAS}   # from the SE: the street face
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS, name="Craigie Hall Block C",
                  osm_crosscheck="way/4973053 (Craigie Hall, whole complex)",
                  footprint="UCalgary plan outlines CHC F01-F03 placed by data/layout.json",
                  notes="Block C only; SW wall 5 cm short of CHD. MFH owns the level-02 pedway.")


if __name__ == "__main__":
    main()
