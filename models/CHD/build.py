"""CHD (Craigie Hall Block D) mobile exterior on the shared trim sheet.
Pipeline: models/_tools/TEMPLATE.md. References: refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/CHD/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHD.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                        # committable reference photos in refs/

# Frame: no OSM ring for the block, so the origin is the centroid of the CHD plan outlines
# (outlines.json). The plans match OSM way/4973053 "Craigie Hall" along every CHD wall.
# Geometry is laid out in slab coordinates: u along the slab (29.5 deg north of east, SW -> NE),
# v across it (towards NNW).
AXIS = math.radians(29.5)
_C, _S = math.cos(AXIS), math.sin(AXIS)


def xy(u, v):
    return (u * _C - v * _S, u * _S + v * _C)


# CHC frame -> CHD frame (difference of the two plan-centroid origins, metres).
CHC_D = (34.11, 27.93)

# ref1_jgcab: CHC's SE-face window columns at its coping (13.4 m) and at grade, the same
# points CHC fits on this photo (models/CHC/build.py), shifted into the CHD frame. Coplanar,
# so fitted from a guess.
_CS, _CAX = (-8.027, -23.755), (0.869, 0.495)
_CU = [2.355 + 3.05 * k for k in range(5)]
_REF1_PX = [(369.5, 566.5), (404, 567.5), (436.5, 567), (475.5, 566.5), (511.5, 565.5),
            (373, 745), (411.5, 745), (452, 746.5), (491.5, 748), (537.5, 750)]
_REF1_W = [(_CS[0] + _CAX[0] * u + CHC_D[0], _CS[1] + _CAX[1] * u + CHC_D[1], z)
           for z in (13.4, 0.0) for u in _CU]
CAMERAS = {
    "ref1_jgcab": (mk.fit_camera(_REF1_W, _REF1_PX, (614, 768),
                                 guess=((54, -11, 1.6), (32, -7, 20), 33)), (614, 768)),
}


# -------------------------------------------------------------------- BUILD ----
# Storeys: F01-F03 share CHC's floor levels (CHD F04 sits on the CHC roof); F04-F06 lower.
# [CHC fit 4.35 m; ref1 fit puts the slab coping at ~26 m]
ZF = [0.0, 4.35, 8.7, 13.05, 16.75, 20.45, 24.15]
SLOT_TOP = ZF[-1] + 0.3         # top of the F06 windows between the piers [seen]
ROOF = 25.0                     # slab roof; coping at ROOF + PAR [ref1 fit ~25.4 m]
PAR = 0.4
TOP = ROOF + PAR
WEST_TOP = TOP + 1.0            # west stair/core block, a little above the slab [Esri, hero]
P1_TOP = 31.0                   # P1 top [City 3D rooftop 1138.71 m, grade 1106.9-1108.8 m; ref1]
CORNICE = (TOP - 0.9, 0.45)     # projecting fascia over the pier tops: bottom z, depth [seen]
CHC_TOP = 13.4                  # CHC coping (models/CHC/build.py); the F04-F06 overhang sits above
OVER_Z0 = CHC_TOP + 0.05
BELOW = -0.5                    # walls run below grade to hide the sloping ground
HEIGHT = P1_TOP

# Slab: pier faces at v = -8.1 (SE) and +6.3 (NW); 1.45 m window slots 0.35 m deep on a
# 3.05 m bay [plan F01/F04 saw-tooth; seen ref1, hero, fl_5858424313].
U_W, U_E = -21.2, 20.2          # slab ends (west core / east stair)
V_S, V_N = -8.1, 6.3
SLOTS = [-19.6 + 3.05 * k for k in range(12)]
SLOT_W, SLOT_D = 1.45, 0.35

# East end: glass stair on the SE face, stone core behind it, both up to the slab roof; the
# shared wall with CHC runs (u, v) (24.66, -7.0) -> (24.30, 8.7), 5 cm+ short of the CHC wall.
E_SE, E_NE = (24.66, -7.0), (24.30, 8.7)
V_STAIR = -7.0
V_CORE_N = 8.7
U_NBUMP = 17.0                  # NE core bump on the NW face [plan F01, OSM]
U_P1E = 28.1                    # F04-F06 overhang and P1 east face, over the CHC roof [plan]
V_P1S, V_P1N = -1.0, 8.1

# West end: stair/core block; its west face stops 5 cm short of CHE (CHE wall at u = -25.7).
U_WW = -25.65
V_WS, V_WN = -4.4, 9.3
U_WBUMP = -18.4                 # NW bump of the west core [plan F04, OSM]
V_VEST = 12.3                   # F01 vestibule on the NW side [plan F01]

PIER = (0.90, 0.87, 0.80)       # beige exposed-aggregate piers [seen]
BEIGE = (0.92, 0.89, 0.82)      # window slots [seen]
STONE = (0.66, 0.63, 0.58)      # split-face stone on the east core [seen]
LIGHT = (0.88, 0.88, 0.87)      # light-grey panels of the F04-F06 overhang [seen ref1, hero]
GLASS = (0.85, 0.88, 0.9)


def ring(pts):
    return mk.ring([xy(u, v) for u, v in pts])


def wall(B, a, b):
    return mk.Wall(B, xy(*a), xy(*b))


def bands(W, u0, u1, z0, z1, tile, tint):
    """Wall patch from z0 to z1; tiles stack on their own height."""
    W.quad(u0, u1, z0, z1, tile, tint=tint, stack=tile in mk.TRIM["tiles"])


def slotted(B, W, slots, z0):
    """Pier facade: solid piers on the wall line, recessed window slots (u ranges on W)."""
    edges = [0.0] + [x for s in slots for x in s] + [W.L]
    for i in range(0, len(edges), 2):                       # piers between the slots
        W.quad(edges[i], edges[i + 1], z0, TOP, "cream", tint=PIER)
    d = (W.d[0], W.d[1], 0)
    for a, b in slots:
        W.quad(a, b, SLOT_TOP, TOP, "cream", tint=PIER)     # fascia above the slot
        W.quad(a, b, z0, ZF[0], "cream", off=-SLOT_D, tint=BEIGE)
        for k in range(6):
            W.quad(a, b, ZF[k], ZF[k + 1], "ribbon_window", off=-SLOT_D, tint=BEIGE)
        W.quad(a, b, ZF[6], SLOT_TOP, "cream", off=-SLOT_D, tint=BEIGE)
        for u, s in ((a, 1), (b, -1)):                      # jambs face into the slot
            pts = [W.p(u, 0, z0), W.p(u, -SLOT_D, z0), W.p(u, -SLOT_D, SLOT_TOP), W.p(u, 0, SLOT_TOP)]
            B.face(pts, B.uv_flat("cream", pts), PIER, facing=tuple(c * s for c in d))
        W.hquad(a, b, -SLOT_D, 0, SLOT_TOP, "cream", up=False)   # soffit
    W.box(0, W.L, CORNICE[0], TOP, 0, CORNICE[1], "cream")


def box_walls(B, pts, z0, z1, tiles, skip=()):
    """Walls of a CCW (u, v) ring; tiles[i] = (tile, tint) per edge, edges in skip omitted."""
    for i, (a, b) in enumerate(zip(pts, pts[1:] + pts[:1])):
        if i not in skip:
            bands(wall(B, a, b), 0, None, z0, z1, *tiles[i])


def build():
    B = mk.Builder()

    # Main block: slab + east stair/core, grade to the slab coping.
    main = [(U_W, V_S), (U_E, V_S), (U_E, V_STAIR), E_SE, E_NE, (U_NBUMP, V_CORE_N),
            (U_NBUMP, V_N), (U_WBUMP, V_N), (U_WBUMP, V_WN), (U_W, V_WN)]
    W = [wall(B, a, b) for a, b in zip(main, main[1:] + main[:1])]
    slotted(B, W[0], [(s - U_W, s - U_W + SLOT_W) for s in SLOTS], BELOW)
    slotted(B, W[6], [(U_NBUMP - s - SLOT_W, U_NBUMP - s) for s in SLOTS[1:]], BELOW)
    bands(W[1], 0, None, BELOW, TOP, "cream_precast", PIER)                 # step to the stair
    st = W[2]                                                               # glass stair, SE face
    bands(st, 0, 0.5, BELOW, TOP, "brick_buff", STONE)
    bands(st, st.L - 0.5, st.L, BELOW, TOP, "brick_buff", STONE)
    bands(st, 0.5, st.L - 0.5, BELOW, ZF[1], "storefront", (1, 1, 1))
    bands(st, 0.5, st.L - 0.5, ZF[1], TOP, "curtain_grey", GLASS)
    bands(W[3], 0, None, BELOW, TOP, "brick_buff", STONE)                  # east face (over CHC)
    cn = W[4]                                                               # NE core, NW face
    bands(cn, 0, 2.0, BELOW, TOP, "brick_buff", STONE)
    bands(cn, 2.0, 4.6, BELOW, TOP, "curtain_grey", GLASS)
    bands(cn, 4.6, None, BELOW, TOP, "brick_buff", STONE)
    bands(W[5], 0, None, BELOW, TOP, "brick_buff", STONE)
    for i in (7, 8, 9):                                                     # west-core bump, slab end
        bands(W[i], 0, None, BELOW, TOP, "cream_precast", PIER)
    mk.parapet(B, ring(main), ROOF, h=PAR, t=0.3, outer=None, inner="cream", cap="concrete",
               roof="roof_gravel")

    # West stair/core block; its SE face below the slab coping is inside the main block.
    wc = [(U_WW, V_WS), (U_W, V_WS), (U_W, V_WN), (U_WW, V_WN)]
    cream = ("cream_precast", PIER)
    box_walls(B, wc, BELOW, WEST_TOP, [cream] * 4, skip=(1,))
    bands(wall(B, wc[1], wc[2]), 0, None, TOP, WEST_TOP, *cream)
    B.poly(ring(wc), WEST_TOP, "roof_gravel")
    vest = [(U_WW, V_WN), (U_W, V_WN), (U_W, V_VEST), (U_WW, V_VEST)]     # F01 vestibule
    box_walls(B, vest, BELOW, ZF[1], [cream, cream, ("storefront", (1, 1, 1)), cream], skip=(0,))
    B.poly(ring(vest), ZF[1], "roof_gravel")

    # F04-F06 overhang above the CHC roof; west face is against the core (hidden).
    def e_at(v):
        return E_SE[0] + (E_NE[0] - E_SE[0]) * (v - E_SE[1]) / (E_NE[1] - E_SE[1])
    ov = [(e_at(V_P1S), V_P1S), (U_P1E, V_P1S), (U_P1E, V_P1N), (e_at(V_P1N), V_P1N)]
    lt = ("stucco", LIGHT)
    box_walls(B, ov, OVER_Z0, TOP, [lt] * 4, skip=(3,))
    B.poly(ring(ov), OVER_Z0, "grey_mid", up=False)

    # P1: stone stair/lift tower over the east core and the overhang, louvred box at its SW
    # corner [seen ref1, fl_5858424313].
    p1 = [(U_E, V_P1S), (U_P1E, V_P1S), (U_P1E, V_P1N), (U_E, V_P1N)]
    box_walls(B, p1, TOP, P1_TOP, [("brick_buff", STONE)] * 4)
    B.poly(ring(p1), P1_TOP, "roof_membrane")
    lv = wall(B, p1[0], p1[1])
    lv.quad(0.2, 3.0, TOP + 0.3, P1_TOP - 0.3, "louvre_mech", off=0.03, tint=(0.6, 0.6, 0.6))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm_crosscheck="way/4973053 (Craigie Hall, whole complex)",
                         footprint="UCalgary plan outlines CHD F01-F06, P1 placed by data/layout.json",
                         notes="Block D only; ends 5 cm short of CHE (W) and CHC (E); "
                               "F04-F06 overhang sits above the CHC roof.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
