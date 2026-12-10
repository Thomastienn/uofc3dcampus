"""EEEL (Energy Environment Experiential Learning, DIALOG + Perkins&Will 2011) exterior with real
depth and library PBR materials (models/_tools/REMODEL.md). Archkit remodel of the old modelkit
build (git history keeps it). Facts, sources and [tags]: refpack/REFS.md.

Entrances: osm_doors.py lists no OSM entrance node for EEEL and Overpass was unreachable, so the
three entrances come from plan 01 and photos: south pavilion (main), east canopy, west canopy.
Positions [plan + seen]; leaf counts, steps and opener posts [inferred].

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/EEEL/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: EEEL.blend, EEEL.glb (hi), EEEL_md.glb, EEEL_lo.glb, meta.json, renders/.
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
REFS = 3                         # committable reference photos in refs/ (Daderot 141, 147, 150)
CAMERAS = {}                     # name -> ((loc, target, lens) or mk.fit_camera dict, (w, h)); committable photos
VIEWS = {}                       # same, view-only photos
GLASS, MUL, MET, BRK = "cf_glass_blue", "cf_mullion_silver", "cf_metal_silver", "cf_brick_brown"
CONC, ROOFM, WHITE, GRASSM = "cf_concrete_grey", "cf_roof_white", "cf_trim_white", "cf_roof_green"
LO_MERGE = {MUL: GLASS, MET: GLASS, BRK: CONC, WHITE: ROOFM, GRASSM: CONC}   # lo tier: 3 materials

# -------------------------------------------------------------------- BUILD ----
# Plans are shifted +1.20 m E, +0.67 m N: centres the floor 02-05 rectangle in the OSM rectangle.
# OSM traces the roof overhang, ~0.7 m outside the walls.
X0, X1, Y0, Y1 = -56.9, 55.7, -24.9, 13.6     # curtain-wall line, floors 02-05 [plan]
OV = 0.7                                      # roof overhang to the OSM outline [sat]
G = 5.8                                       # ground storey [section 2 ratio 1.2 x upper; photo fits]
S = 5.0                                       # upper storeys x4 [monitor top = OSM height 32 m]
ROOF = G + 4 * S                              # 25.8 underside of roof slab
TOP = ROOF + 0.7                              # 26.5 top of fascia / roof surface
ZP = -1.4                                     # plinth bottom: LiDAR grade -0.9 NW of the tower, -1.3 N of the berm
GREEN = (0.45, 0.85, 0.12)                    # lime panels: tint the white trim
DARK = (0.4, 0.42, 0.45)
GROUND = (0.62, 0.66, 0.7)                    # ground storey glass reads darker [seen]
BX0, BX1, BY = -33.0, -10.5, 20.5             # north charcoal-brick block [seen Look Around 2025; top LiDAR]
BRICK, GRASS = (0.45, 0.5, 0.6), (0.7, 0.85, 0.55)
SOUTH, EAST, NORTH, WEST = range(4)
TOWER = [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)]
PAV = [(-32.5, -29.1), (-11.3, -29.1), (-11.3, Y0), (-32.5, Y0)]   # south entrance pavilion [plan 01, seen 141]

CAMERAS["ref_150"] = (mk.fit_camera(
    [(X1 + OV, Y0 - OV, TOP), (X1 + OV, Y1 + OV, TOP), (X0 - OV, Y0 - OV, TOP), (X1, Y0, 0), (X1, Y1, 0), (X0, Y0, 0)],
    [(392, 33), (710, 195), (50, 358), (398, 497), (742, 468), (40, 488)], (768, 512),
    guess=((80, -60, 1.6), (20, 0, 12), 20)), (768, 512))
CAMERAS["ref_147"] = (mk.fit_camera(
    [(X1, Y0, 0), (X1 + OV, Y1 + OV, TOP), (X0 - OV, Y0 - OV, TOP), (X0, Y0, 0), (X1 + 4.6, -23.5, 5.2), (X1 + 4.6, -9.0, 5.2)],
    [(388, 462), (760, 122), (30, 312), (25, 410), (460, 340), (680, 352)], (768, 512),
    guess=((90, -70, 1.6), (20, 0, 12), 20)), (768, 512))
_wt, _wp = ak.walls(mk.ring(TOWER)), ak.walls(mk.ring(PAV))
CAMERAS["ent_south"] = ((_wp[0].p(13.6, 11.0, 1.7), _wp[0].p(10.6, 0, 1.6), 24.0), (1024, 640))
CAMERAS["ent_east"] = ((_wt[EAST].p(11.0, 11.0, 1.7), _wt[EAST].p(8.1, 0, 1.6), 24.0), (1024, 640))
CAMERAS["ent_west"] = ((_wt[WEST].p(23.0, 10.0, 1.7), _wt[WEST].p(19.4, 0, 1.6), 24.0), (1024, 640))


def storeys(K, w, z0, u0=0.0, u1=None):
    """Curtain wall, darker ground storey then 4 upper storeys with a transom line each [seen]."""
    with K.tinted(GROUND):
        ak.curtain(K, w, z0, G, GLASS, MUL, u0, u1)
    for k in range(4):
        ak.curtain(K, w, G + k * S, G + (k + 1) * S, GLASS, MUL, u0, u1)


def south(K, w):
    """Long south face [seen 141/147/150]: per storey a silver louvre band over the upper ~half, 0.9 m
    out (6 slats; the real facade has ~2 thinner shelves); lime panels: storey 2 above the pavilion
    (x -28..-16), storeys 3-4 at x 17..31 [seen 147, 150]."""
    storeys(K, w, 0)
    lime = {G + S: [(-28, -16)], G + 2 * S: [(17, 31)], G + 3 * S: [(17, 31)]}
    for k in range(5):
        zt = G + k * S
        runs, u = [], 0.0
        for x0, x1 in lime.get(zt, []):
            runs += [(u, x0 - X0, False), (x0 - X0, x1 - X0, True)]
            u = x1 - X0
        runs.append((u, w.L, False))
        for z in [zt - 2.8 + 0.45 * i for i in range(6)]:
            for a, b, lm in runs:
                with K.tinted(GREEN if lm else (1, 1, 1)):
                    ak.band(K, w, z, z + 0.05, 1.0 if lm else 0.9, WHITE if lm else MET, a, b, tag="hi")


def end(K, w, e0, e1, doors, leaf, cu, out):
    """East/west ends: square-grid curtain wall [seen 147/150, view-only ArchDaily]; storefront
    entrance hole e0..e1 under a white canopy cu, z 4.4-5.2 [plan 01 + photos]."""
    with K.tinted(GROUND):
        ak.curtain(K, w, 0, 4.4, GLASS, MUL, 0, e0)
        ak.curtain(K, w, 0, 4.4, GLASS, MUL, e1, w.L)
        ak.curtain(K, w, 4.4, G, GLASS, MUL)
    for k in range(4):
        ak.curtain(K, w, G + k * S, G + (k + 1) * S, GLASS, MUL)
    ak.canopy(K, w, cu[0], cu[1], 5.2, out, WHITE, thick=0.8, soffit=WHITE)
    ak.entrance(K, w, e0, e1, z=0.0, doors=doors, leaf=leaf, head=3.0, top=4.4, recess=0.3, glass=GLASS, frame=MUL,
                wall=MET, stone=CONC, opener=(e1 + 0.4, 0.8))


def tower(K):
    ws = ak.walls(mk.ring(TOWER))
    south(K, ws[SOUTH])
    end(K, ws[EAST], 5.6, 10.6, 4, 1.1, (1.4, 15.9), 4.6)       # y -23.5..-9.0 (widened to the photos) [seen + plan]
    end(K, ws[WEST], 16.7, 22.1, 4, 1.2, (9.9, 28.8), 3.6)      # y -15.2..3.7 [plan 01 + view-only photo]
    storeys(K, ws[NORTH], 0)                                    # plain pale curtain wall [inferred, no photo]
    for i in (NORTH, WEST):                                     # concrete plinth where the grade drops [lidar]
        ws[i].quad(K, "lo", CONC, 0, ws[i].L, ZP, 0)
    outer = mk.ring(mk.offset_ring(TOWER, OV))
    with K.tinted(DARK):                                        # roof slab, dark fascia, white membrane [seen, sat]
        ak.prism(K, outer, ROOF, TOP, MET)
        K.poly("lo", MET, outer, ROOF, up=False)
    K.poly("lo", ROOFM, outer, TOP)


def pavilion(K):
    """One-storey glazed pavilion [plan 01, seen 141]; main entrance on its south face [inferred: leaves,
    steps, canopy depth]."""
    ws = ak.walls(mk.ring(PAV))
    e0, e1 = 6.6, 14.6
    for a, b in ((0, e0), (e1, ws[0].L)):
        ak.curtain(K, ws[0], 0, 5.0, GLASS, MUL, a, b)
    ak.curtain(K, ws[0], 4.1, 5.0, GLASS, MUL, e0, e1)
    for i in (1, 3):
        ak.curtain(K, ws[i], 0, 5.0, GLASS, MUL)
    ak.entrance(K, ws[0], e0, e1, z=0.0, doors=4, leaf=1.1, head=2.6, top=4.1, recess=0.4, glass=GLASS, frame=MUL,
                wall=MET, stone=CONC,
                canopy=dict(out=2.4, z=4.5, thick=0.2, fascia=0.3, u=(e0 - 0.3, e1 + 0.3), cols=[e0 - 0.1, e1 + 0.1],
                            mat=WHITE, soffit=WHITE),
                steps=dict(ground=-0.3, n=2, run=0.3, landing=1.2, u=(e0, e1)), opener=(e1 + 0.5, 0.8))
    ak.slab(K, mk.ring(mk.offset_ring(PAV, 0.3)), 5.0, 5.6, WHITE)       # roof, thin white fascia [plan 01 + seen]


def north_block(K):
    """Two-storey charcoal-brick block, top ~7 m [seen Look Around 2025; LiDAR] with a tall glass slot at its
    west end; grass bank (~1 m) down to the sidewalk, low mound east of it. West of it: STR_EEEL_ARCHES."""
    ring = mk.ring([(BX0, Y1), (BX1, Y1), (BX1, BY), (BX0, BY)])
    with K.tinted(BRICK):
        ak.prism(K, ring, ZP, 7.0, BRK, CONC)
    w = ak.walls(ring)[2]                                       # north face, u from the east end
    w.box(K, "md", GLASS, 19.7, 21.9, 0.9, 6.2, 0, 0.05)        # slot ~0.6 m from the NW corner
    for u in (19.7, 21.85):
        w.box(K, "md", MUL, u, u + 0.05, 0.9, 6.2, 0, 0.09)

    def face(pts, facing):
        with K.tinted(GRASS):
            K.face("lo", GRASSM, pts, facing)
    for x0, x1, prof, caps in ((-28.0, BX1, [(BY, 0.8), (25.0, -0.6)], (-1, 1)),
                               (BX1, -8.0, [(Y1, 0.1), (20.0, 0.9), (25.0, -0.4)], (1,))):
        for (ya, za), (yb, zb) in zip(prof, prof[1:]):
            face([(x0, yb, zb), (x1, yb, zb), (x1, ya, za), (x0, ya, za)], (0, za - zb, yb - ya))
        yo, zo = prof[-1]
        face([(x0, yo, ZP), (x1, yo, ZP), (x1, yo, zo), (x0, yo, zo)], (0, 1, 0))
        for s in caps:
            x = x0 if s < 0 else x1
            face([(x, prof[0][0], ZP), (x, yo, ZP)] + [(x, y, z) for y, z in reversed(prof)], (s, 0, 0))


def roof(K):
    """P1 polygons [plan]: atrium clerestory monitor 5.5 m; W and E mechanical penthouses 4.0 m [height inferred]."""
    for poly in O["floors"]["P1"]["polygons"]:
        r = mk.ring([(x + 1.20, y + 0.67) for x, y in poly["exterior"]])
        xs = [p[0] for p in r]
        if min(xs) < -12.5 or min(xs) > 20:
            ak.prism(K, r, TOP, TOP + 4.0, MET, ROOFM)
        else:
            for w in ak.walls(r):
                ak.curtain(K, w, TOP, TOP + 5.5, GLASS, MUL)
            K.poly("lo", ROOFM, r, TOP + 5.5)
    # exhaust duct along the north half of the roof [sat], end bends omitted
    ak.prism(K, mk.ring([(-48, 4.8), (48, 4.8), (48, 6.0), (-48, 6.0)]), TOP + 0.6, TOP + 1.8, MET, MET, tag="hi")


def build():
    K = ak.Kit()
    tower(K)
    pavilion(K)
    north_block(K)
    ak.prism(K, mk.ring([(33.9, Y1), (36.8, Y1), (36.8, 24.2), (33.9, 24.2)]), 0, 3.0, CONC, CONC)    # exit stair [plan 01/B1]
    ak.prism(K, mk.ring([(58.4, 10.9), (72.3, 11.0), (72.3, 24.4), (58.4, 24.3)]), 0, 4.0, CONC, CONC)  # NE service block [plan B1 + sat]
    roof(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Energy Environment Experiential Learning Building", storeys=5,
                  notes="Archkit remodel; see refpack/REFS.md. Diagonal fin screens on the E/W ends not modelled.")


if __name__ == "__main__":
    main()
