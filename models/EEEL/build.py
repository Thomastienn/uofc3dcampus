"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402
import mktiers as mt  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 3                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}

# -------------------------------------------------------------------- BUILD ----
# Plans are shifted +1.20 m E, +0.67 m N, which centres the floor 02-05 rectangle in the OSM
# rectangle (layout.json still leaves the sheets ~1.4 m south-west; IoU 0.84-0.89 -> see REFS.md). OSM traces the roof overhang, ~0.7 m outside the walls.
X0, X1, Y0, Y1 = -56.9, 55.7, -24.9, 13.6     # curtain-wall line, floors 02-05 [plan]
OV = 0.7                                      # roof overhang to the OSM outline [sat]
G = 5.8                                       # ground storey [section 2 ratio 1.2 x upper; photo fits]
S = 5.0                                       # upper storeys x4 [monitor top = OSM height 32 m]
ROOF = G + 4 * S                              # 25.8 underside of roof slab
TOP = ROOF + 0.7                              # 26.5 top of fascia / roof surface
HEIGHT = TOP + 5.5                            # atrium monitor top
GREEN = (0.45, 0.85, 0.12)                    # lime panels: tint the neutral tile
SOUTH, EAST, NORTH, WEST = range(4)
ZP = -1.4                                     # plinth bottom: LiDAR grade falls to -0.9 NW of the tower, -1.3 N of the berm

# Fit from points on the committed 768 px photo (roof corners from the overhang, SE base).
_F150 = mk.fit_camera([(X1 + OV, Y0 - OV, TOP), (X1 + OV, Y1 + OV, TOP), (X0 - OV, Y0 - OV, TOP), (X1, Y0, 0),
                       (X1, Y1, 0), (X0, Y0, 0)],
                      [(392, 33), (710, 195), (50, 358), (398, 497), (742, 468), (40, 488)], (768, 512),
                      guess=((80, -60, 1.6), (20, 0, 12), 20))
CAMERAS["ref_150"] = (_F150, (768, 512))
_F147 = mk.fit_camera([(X1, Y0, 0), (X1 + OV, Y1 + OV, TOP), (X0 - OV, Y0 - OV, TOP), (X0, Y0, 0),
                       (X1 + 4.6, -23.5, 5.2), (X1 + 4.6, -9.0, 5.2)],
                      [(388, 462), (760, 122), (30, 312), (25, 410), (460, 340), (680, 352)], (768, 512),
                      guess=((90, -70, 1.6), (20, 0, 12), 20))
CAMERAS["ref_147"] = (_F147, (768, 512))


def tower(B, rng):
    fp = [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)]
    ws = mk.walls(B, fp)
    for i, W in enumerate(ws):
        t = mk.jitter(rng, 0.78, 0.84)
        W.quad(0, None, 0, G, "glass_pale", tint=t)                           # ground floor, darker
        up = "curtain_clear" if i in (EAST, WEST) else "glass_pale"           # square grid on the ends
        for k in range(4):
            W.quad(0, None, G + k * S, G + (k + 1) * S, up, tint=mk.jitter(rng, 0.93, 1.0))
        if i in (NORTH, WEST):                                                # concrete plinth where grade drops [lidar]
            W.quad(0, None, ZP, 0, "concrete")
    # silver louvre band over the upper ~half of every storey, dark glass below [seen, SV Jul 2026];
    # the ends stay plain curtain wall: the east end's silver shimmer in SV is the diagonal fin screen.
    # Two of the south bands (x 17..31) and one above the south pavilion are lime green.
    for k in range(5):
        zt = G + k * S
        ws[SOUTH].quad(0, None, zt - 2.8, zt - 0.2, "louvres", off=0.9, stack=True, tint=(1.0, 1.0, 1.0))
    for x0, x1, zt in ((17, 31, G + 2 * S), (17, 31, G + 3 * S), (-28, -16, G + S)):
        ws[SOUTH].quad(x0 - X0, x1 - X0, zt - 2.8, zt - 0.2, "neutral", off=1.1, tint=GREEN)
    # entrances: storefront under the canopies
    ws[EAST].quad(1.4, 15.9, 0, 4.4, "storefront", off=0.05)
    ws[WEST].quad(Y1 - 3.7, Y1 + 15.2, 0, 4.5, "storefront", off=0.05)
    # canopies [plan 01 outline + seen; east one widened to the photos]
    ws[EAST].box(1.4, 15.9, 4.4, 5.2, 0, 4.6, "white")
    ws[WEST].box(Y1 - 3.7, Y1 + 15.2, 4.4, 5.2, 0, 3.6, "white")
    # roof slab with overhang and dark fascia
    outer = mk.offset_ring(fp, OV)
    mk.extrude(B, outer, [(ROOF, TOP, "grey_dark")], roof="roof_membrane")
    B.ribbon(outer, fp, ROOF, "grey_dark", up=False)


# North side [seen, Look Around 2025; LiDAR]: a two-storey charcoal-brick block projects from the
# tower (top ~7 m, face y ~20.5) with a tall glass slot at its west end; a grass bank (~1 m) runs
# from its base down to the sidewalk, and a low mound lies in front of the glass east of it.
# West of the block: canopy walk (models/STR_EEEL_ARCHES).
BX0, BX1, BY = -33.0, -10.5, 20.5
BRICK, GRASS = (0.32, 0.40, 0.55), (0.36, 0.46, 0.27)


def north(B):
    ws = mk.walls(B, [(BX0, Y1), (BX1, Y1), (BX1, BY), (BX0, BY)])
    for W in ws[1:]:                                       # south side is inside the tower
        W.quad(0, None, ZP, 7.0, "brick_buff", stack=True, tint=BRICK)
    ws[2].quad(19.7, 21.9, 0.9, 6.2, "glass_pale", off=0.05)    # glass slot ~0.6 m from the NW corner
    B.poly([(BX0, Y1), (BX1, Y1), (BX1, BY), (BX0, BY)], 7.0, "concrete")

    def face(pts, facing):
        B.face(pts, B.uv_flat("white", pts), GRASS, facing=facing)
    # grass bank: (x0, x1, profile (y, z) from the wall out, end caps); terraces at x < -28 are in STR_EEEL_ARCHES
    for x0, x1, prof, caps in ((-28.0, BX1, [(BY, 0.8), (25.0, -0.6)], (-1, 1)),
                               (BX1, -8.0, [(Y1, 0.1), (20.0, 0.9), (25.0, -0.4)], (1,))):
        for (ya, za), (yb, zb) in zip(prof, prof[1:]):
            face([(x0, yb, zb), (x1, yb, zb), (x1, ya, za), (x0, ya, za)], (0, za - zb, yb - ya))
        yo, zo = prof[-1]
        face([(x0, yo, ZP), (x1, yo, ZP), (x1, yo, zo), (x0, yo, zo)], (0, 1, 0))
        for s in caps:
            x = x0 if s < 0 else x1
            face([(x, prof[0][0], ZP), (x, yo, ZP)] + [(x, y, z) for y, z in reversed(prof)], (s, 0, 0))


def low_parts(B):
    # south entrance pavilion, one storey [plan 01, seen]
    sp = mk.ring([(-32.5, -29.1), (-11.3, -29.1), (-11.3, Y0), (-32.5, Y0)])
    mk.extrude(B, sp, [(0, 5.0, "storefront")], roof=None)
    mk.extrude(B, mk.offset_ring(sp, 0.3), [(5.0, 5.6, "white")], roof="roof_membrane")
    north(B)
    # exit stair to the north [plan 01/B1], NE service block [plan B1 + sat]
    mk.prism(B, mk.ring([(33.9, Y1), (36.8, Y1), (36.8, 24.2), (33.9, 24.2)]), 0, 3.0, "concrete_board", top="concrete")
    mk.prism(B, mk.ring([(58.4, 10.9), (72.3, 11.0), (72.3, 24.4), (58.4, 24.3)]), 0, 4.0, "concrete_board", top="roof_gravel")


def roof_parts(B):
    P = O["floors"]["P1"]["polygons"]
    sh = lambda r: mk.ring([(x + 1.20, y + 0.67) for x, y in r])
    for poly in P:
        r = sh(poly["exterior"])
        xs = [p[0] for p in r]
        if min(xs) < -12.5 or min(xs) > 20:               # west / east mechanical penthouses
            mk.prism(B, r, TOP, TOP + 4.0, "metal_panel_h", top="roof_membrane", tint=(0.95, 0.95, 0.95))
        else:                                              # atrium clerestory monitor
            mk.prism(B, r, TOP, TOP + 5.5, "curtain_clear", top="roof_membrane")
    # exhaust duct along the north half of the roof [sat]
    mk.prism(B, mk.ring([(-48, 4.8), (48, 4.8), (48, 6.0), (-48, 6.0)]), TOP + 0.6, TOP + 1.8, "metal_light", top="metal_light")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tower(B, rng)
    low_parts(B)
    roof_parts(B)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        mk.render(os.path.join(OUT, "renders", "north.png"), ((-75.0, 62.0, 18.0), (-30.0, 15.0, 3.0), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
