"""CHC (Craigie Hall Block C) mobile exterior on the shared trim sheet. Standard pipeline
(models/_tools/TEMPLATE.md); references and the [seen]/[plan]/[inferred] notes are in
refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/CHC/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHC.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1_jgcab: window-column centres of the SE face (u from the S corner) at the coping and at
# grade, read on refs/ref1_jgcab.jpg (614 x 768). Coplanar, so fitted from a guess.
_S, _AX = (-8.027, -23.755), (0.869, 0.495)
_U = [2.355 + 3.05 * k for k in range(5)]
_REF1_PX = [(369.5, 566.5), (404, 567.5), (436.5, 567), (475.5, 566.5), (511.5, 565.5),
            (373, 745), (411.5, 745), (452, 746.5), (491.5, 748), (537.5, 750)]
_REF1_W = [(_S[0] + _AX[0] * u, _S[1] + _AX[1] * u, z) for z in (13.4, 0.0) for u in _U]
CAMERAS = {
    "ref1_jgcab": (mk.fit_camera(_REF1_W, _REF1_PX, (614, 768), guess=((20, -66, 1.6), (-2, -35, 20), 33)), (614, 768)),
}


# -------------------------------------------------------------------- BUILD ----
# Frame: no OSM ring for the block, so the origin is the centroid of the CHC plan outlines
# (outlines.json). The plans match OSM way/4973053 "Craigie Hall" along every CHC wall.
Z1, Z2, Z3 = 4.35, 8.7, 13.0   # F02 floor, F03 floor, main roof [ref1 fit: coping 13.4 m, 3 storeys]
PAR = 0.4                       # coping band above the top windows [seen]
Z_WING = 4.95                   # lecture-theatre wing coping: roof 4.35 [lidar 1113.0 m asl] + 0.6 parapet
PH = (Z3, Z3 + 5.0)             # white penthouse, about one tall storey [seen ref1, hero; Esri]
HEIGHT = PH[1]
GAP = 0.05                      # stand-off from the CHD wall (no coplanar faces)

BEIGE = (0.92, 0.89, 0.82)      # window bays between the piers [seen]
PIER = (0.90, 0.87, 0.80)       # exposed-aggregate beige piers, on the cream swatch [seen]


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
S_C, W_C = shift((-8.07, -23.78), (-16.76, -8.81), -GAP)  # south and west corners of the bar
E_C, N_C = (22.66, -6.42), (18.34, 10.31)
NW_SW = (-13.58, -7.02)         # where F03 widens to the full bar at the SW end [plan F03]
NE_END = [E_C, (21.55, -4.49), (25.67, -2.29), N_C, (14.28, 8.01)]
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

# Lecture-theatre wing, F01 only [plan F01]. Its NE wall stops 5 cm before the bar's N corner;
# the closing edges run inside the bar (hidden).
WG_S, WG_W = shift((-16.6, -9.4), (-25.09, 6.09), -GAP)
nwi = (W_C[0] + NW_N[0] * 0.1, W_C[1] + NW_N[1] * 0.1)
I_SW = meet(nwi, AX, S_C, (W_C[0] - S_C[0], W_C[1] - S_C[1]))
X_N = (N_C[0] - 0.503 * GAP, N_C[1] + 0.865 * GAP)   # GAP before N_C, on the NE wall line
Y_IN = (17.0, 9.0)              # 1.2 m inside the bar's NW wall
WING = [I_SW, WG_S, WG_W, (5.41, 23.31), (13.78, 9.36), (17.31, 11.35), (16.48, 12.8), (16.75, 12.95), X_N, Y_IN]

# SE face piers: 1.6 m wide, 0.3 m proud, 3.05 m bay [plan F01 saw-tooth, seen photos].
PIER_U0, BAY, PIER_W, PIER_D = 0.83, 3.05, 1.6, 0.3

# Penthouse on the SW half of the F03 roof, 1.2 m behind the SE face [ref1 fit, hero, Esri].
PH_ALONG, PH_ACROSS = (0.6, 16.0), (1.2, 7.2)


def bar_pt(along, across):
    """Point `along` m from the S corner along the SE wall, `across` m into the bar."""
    return (S_C[0] + AX[0] * along - NW_N[0] * across, S_C[1] + AX[1] * along - NW_N[1] * across)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    for r in (BAR, F03, STRIP):
        assert mk.area(r) > 0, "rings must be CCW"

    # Wing: windowless lecture theatres, beige precast [inferred], parapet and gravel roof.
    wing = mk.ring(WING)
    mk.extrude(B, wing, [(0, Z_WING, "cream_precast", BEIGE)], roof=None, rng=rng, jit=(0.94, 1.0))
    mk.parapet(B, wing, Z_WING - 0.6, h=0.6, outer=None, inner="cream_precast", cap="cream", roof="roof_gravel")

    # Bar F01-F02 on the F02 outline (SE face built bay by bay below).
    for i in range(1, len(BAR)):
        W = mk.Wall(B, BAR[i], BAR[(i + 1) % len(BAR)])
        W.quad(0, None, 0, Z2, "cream_precast" if BAR[i] == W_C else "precast_punched_25", tint=BEIGE, stack=True)
    # NW strip at F02 roof level: parapet on the NW wall, gravel roof.
    for a, b in zip(STRIP_NW, STRIP_NW[1:]):
        W = mk.Wall(B, a, b)
        W.quad(0, None, Z2, Z2 + PAR, "cream_precast", tint=BEIGE)
        inner = mk.Wall(B, W.p(W.L, -0.3, 0)[:2], W.p(0, -0.3, 0)[:2])
        inner.quad(0, None, Z2, Z2 + PAR, "cream_precast", tint=BEIGE)
        W.hquad(0, W.L, -0.3, 0, Z2 + PAR, "cream")
    B.poly(mk.ring(STRIP), Z2, "roof_gravel")

    # F03 walls (SE face apart), plain band to the coping, parapet and roof.
    for i in range(1, len(F03)):
        W = mk.Wall(B, F03[i], F03[(i + 1) % len(F03)])
        W.quad(0, None, Z2, Z3, "cream_precast" if F03[i] == W_C else "precast_punched_25", tint=BEIGE, stack=True)
        W.quad(0, None, Z3, Z3 + PAR, "cream_precast", tint=BEIGE)
    mk.parapet(B, mk.ring(F03), Z3, h=PAR, outer=None, inner="cream_precast", cap="cream", roof="roof_gravel")

    # SE face: window bays centred between the piers, piers full height to above the coping.
    se = mk.Wall(B, S_C, E_C)
    piers = []
    u = PIER_U0
    while u + PIER_W / 2 < se.L - 0.5:
        piers.append(u)
        u += BAY
    se.quad(0, piers[0], 0, Z3 + PAR, "cream_precast", tint=BEIGE)
    se.quad(piers[-1], se.L, 0, Z3 + PAR, "cream_precast", tint=BEIGE)
    for p, q in zip(piers, piers[1:]):
        c = (p + q) / 2
        bay = mk.Wall(B, se.p(c - 1.5, 0, 0)[:2], E_C)
        for z0, z1 in ((0, Z1), (Z1, Z2), (Z2, Z3)):
            bay.quad(p - c + 1.5, q - c + 1.5, z0, z1, "precast_punched_25", tint=BEIGE)
        bay.quad(p - c + 1.5, q - c + 1.5, Z3, Z3 + PAR, "cream_precast", tint=BEIGE)
    zt = Z3 + PAR + 0.05
    for p in piers:                                      # front, two ends and top (no bottom on grade)
        u0, u1 = p - PIER_W / 2, p + PIER_W / 2
        se.quad(u0, u1, 0, zt, "cream", off=PIER_D, tint=PIER)
        mk.Wall(B, se.p(u0, 0, 0)[:2], se.p(u0, PIER_D, 0)[:2]).quad(0, None, 0, zt, "cream", tint=PIER)
        mk.Wall(B, se.p(u1, PIER_D, 0)[:2], se.p(u1, 0, 0)[:2]).quad(0, None, 0, zt, "cream", tint=PIER)
        se.hquad(u0, u1, 0, PIER_D, zt, "cream")

    # Entrance doors in the E corner recess [inferred from the "Craigie Hall" entrance, view only].
    ent = mk.Wall(B, (21.55, -4.49), (25.67, -2.29))
    ent.quad(0.3, ent.L - 0.3, 0, 3.0, "storefront", off=0.02)

    # Mechanical penthouse: white panels, louvre on the SE face [seen].
    a0, a1 = PH_ALONG
    c0, c1 = PH_ACROSS
    ph = mk.ring([bar_pt(a0, c0), bar_pt(a1, c0), bar_pt(a1, c1), bar_pt(a0, c1)])
    mk.prism(B, ph, PH[0], PH[1], "cream_precast", top="roof_membrane", tint=(0.98, 0.98, 0.97))
    lv = mk.Wall(B, bar_pt(a0, c0), bar_pt(a1, c0))
    lv.quad(lv.L * 0.55, lv.L * 0.85, PH[0] + 1.0, PH[1] - 0.4, "louvre_mech", off=0.02)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         osm=None, osm_crosscheck="way/4973053 (Craigie Hall, whole complex)",
                         footprint="UCalgary plan outlines CHC F01-F03 placed by data/layout.json",
                         notes="Block C only; SW wall 5 cm short of CHD. MFH owns the level-02 pedway.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
