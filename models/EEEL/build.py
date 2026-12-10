"""EEEL (Energy Environment Experiential Learning, DIALOG + Perkins&Will 2011) exterior with real
depth and library PBR materials (models/_tools/REMODEL.md). Archkit remodel of the old modelkit
build (git history keeps it). Facts, sources and [tags]: refpack/REFS.md.

Entrances: osm_doors.py lists no OSM entrance node for EEEL, so the entrances come from plan 01 and
Street View (view-only, refs/view_only/SHOTS.md): west colonnade [seen sv 2026-07], east canopy [seen sv 2026-05/07],
small south tower door [seen sv 2026-07, x +-4 m], south pavilion (plan main entrance) [inferred: no close photo].

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/EEEL/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: EEEL.blend, EEEL.glb (hi), EEEL_md.glb, EEEL_lo.glb, meta.json, renders/.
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
REFS = 3                         # committable reference photos in refs/ (Daderot 141, 147, 150)
CAMERAS = {}                     # name -> ((loc, target, lens) or mk.fit_camera dict, (w, h)); committable photos
VIEWS = {}                       # same, view-only photos (Street View)
GLASS, MUL, MET, BRK = "cf_glass_blue", "cf_mullion_silver", "cf_metal_silver", "cf_brick_brown"
CONC, ROOFM, CEDAR, GRASSM = "cf_concrete_grey", "cf_roof_white", "cf_cedar", "cf_roof_green"
WHITE = MET                      # canopy fascia, lime louvres, pavilion roof: tinted silver metal (8-material budget)
LO_MERGE = {MUL: GLASS, MET: GLASS, BRK: CONC, CEDAR: CONC, GRASSM: CONC}   # lo tier: 3 materials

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
PALE = (0.93, 0.94, 0.95)                     # pale-grey canopy fascia [seen sv_Eside, sv_W2]
DKG = (0.5, 0.55, 0.6)                        # dark glass bands between the silver shingle bands [seen sv_Stower, sv_E]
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


def upper(K, w, u0=0.0, u1=None):
    """Storeys 2-5 [seen sv_E, sv_Stower, sv_W2]: silver shingle bands (0-1.2, 2.4-3.6 m above each floor)
    alternating with dark glass strips on a 4.5 m mullion grid (md budget)."""
    u1 = w.L if u1 is None else u1
    for k in range(4):
        z = G + k * S
        for a, b in ((0, 1.2), (2.4, 3.6)):
            w.quad(K, "lo", MET, u0, u1, z + a, z + b)
        with K.tinted(DKG):
            for a, b in ((1.2, 2.4), (3.6, S)):
                ak.curtain(K, w, z + a, z + b, GLASS, MUL, u0, u1, mullion=4.5)


def ll(lat, lon):
    return ((lon - O["centroid_latlon"][1]) * 111320 * math.cos(math.radians(O["centroid_latlon"][0])),
            (lat - O["centroid_latlon"][0]) * 110540)


# Street View shots, view only (refs/view_only/SHOTS.md): 1280 x 577 screenshots, z = ground 0 + 2.5 m
VIEWS["sv_W"] = ak.sv_cam(-61.4, -6.2, 2.5, 90, 0, 80, (1280, 577))   # pano lat/lon (-60.1, -9.0) shifted to centre the door pairs
VIEWS["sv_Wcanopy"] = ak.sv_cam(*ll(51.0810266, -114.130294), 2.5, 60, 0, 60, (1280, 577))
VIEWS["sv_E"] = ak.sv_cam(*ll(51.0809687, -114.1282964), 2.5, 270, 0, 80, (1280, 577))
VIEWS["sv_Eside"] = ak.sv_cam(*ll(51.0808427, -114.1284324), 2.5, 300, 0, 80, (1280, 577))
VIEWS["sv_Stower"] = ak.sv_cam(*ll(51.0806442, -114.1290887), 2.5, 0, 0, 80, (1280, 577))


def storeys(K, w, z0, u0=0.0, u1=None):
    """Curtain wall, darker ground storey then 4 upper storeys [seen]; north face stays pale [inferred]."""
    with K.tinted(GROUND):
        ak.curtain(K, w, z0, G, GLASS, MUL, u0, u1)
    for k in range(4):
        ak.curtain(K, w, G + k * S, G + (k + 1) * S, GLASS, MUL, u0, u1)


def south(K, w):
    """Long south face [seen 141/147/150]: per storey a silver louvre band over the upper ~half, 0.9 m
    out (6 slats; the real facade has ~2 thinner shelves); lime panels: storey 2 above the pavilion
    (x -28..-16), storeys 3-4 at x 17..31 [seen 147, 150]."""
    SD = 96.9                                     # small glazed double door right of centre, x ~40 [seen sv_Stower, position +-4 m]
    with K.tinted(GROUND):
        ak.curtain(K, w, 0, G, GLASS, MUL, 0, SD - 1.2)
        ak.curtain(K, w, 0, G, GLASS, MUL, SD + 1.2, w.L)
        ak.curtain(K, w, 3.0, G, GLASS, MUL, SD - 1.2, SD + 1.2)
    ak.entrance(K, w, SD - 1.2, SD + 1.2, z=0.0, doors=2, leaf=1.0, head=2.3, top=3.0, recess=0.3, glass=GLASS,
                frame=MUL, wall=MET, stone=CONC)
    upper(K, w)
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


def end(K, w, e0, e1, doors, leaf, cu, out, at=None, cols=(), bay=None, block=None, colz=None):
    """East/west ends [seen sv_E, sv_Eside, sv_W, sv_Wcanopy, sv_W2]: dark ground glass, silver shingle bands
    above; entrance hole e0..e1 (door leaves with mid rails, transom to 3.8) under a deep flat canopy cu with
    cedar-look soffit and square columns `cols` (`colz` = {u: foot z} where the ground falls away [lidar]); `bay` = solid silver panel bay; `block` = glass-block wall."""
    top = 3.8
    with K.tinted(GROUND):
        for a, b in ((0, e0), (e1, w.L)):
            ak.curtain(K, w, 0, G, GLASS, MUL, a, bay[0] if bay and a == 0 else b)   # bay ends at e0
        ak.curtain(K, w, top, G, GLASS, MUL, e0, e1)
    upper(K, w)
    with K.tinted(PALE):
        ak.canopy(K, w, cu[0], cu[1], 5.2, out, WHITE, thick=0.6, soffit=CEDAR)
    for c in cols:
        with K.tinted(PALE):
            w.box(K, "md", WHITE, c - 0.2, c + 0.2, (colz or {}).get(c, 0), 4.6, out - 0.5, out - 0.1)
    if doors == 4:                                              # column between the two door pairs [seen sv_W]
        with K.tinted(PALE):
            w.box(K, "md", WHITE, (e0 + e1) / 2 - 0.2, (e0 + e1) / 2 + 0.2, 0, 4.6, 0.2, 0.6)
    if bay:
        w.quad(K, "lo", MET, bay[0], bay[1], 0, G, 0.0)
        for u in [bay[0] + 1.0 * i for i in range(1, int(bay[1] - bay[0]))]:
            w.box(K, "hi", MUL, u, u + 0.03, 0, G, 0.05, 0.08)
    if block:
        with K.tinted((0.75, 0.8, 0.8)):
            w.box(K, "md", GLASS, block[0], block[1], 0, 4.4, 0, 0.1)
    ak.entrance(K, w, e0, e1, z=0.0, doors=doors, leaf=leaf, at=at, head=2.3, top=top, recess=0.3, glass=GLASS,
                frame=MUL, wall=MET, stone=CONC, transom=(0.6, 0.65, 0.65), opener=(e1 + 0.4, 0.8))
    if doors == 4:                                              # mid rail on each leaf [seen sv_W]
        x0 = (at if at is not None else (e0 + e1) / 2) - 2 * leaf
        for i in range(4):
            w.box(K, "hi", MUL, x0 + i * leaf, x0 + (i + 1) * leaf, 0.95, 1.1, -0.3, -0.22)


def tower(K):
    ws = ak.walls(mk.ring(TOWER))
    south(K, ws[SOUTH])
    # east: one door pair + sidelight, solid silver bay to its south, pale-grey canopy, no columns [seen sv_Eside]
    end(K, ws[EAST], 5.6, 10.6, 2, 1.15, (1.4, 15.9), 4.6, at=7.0, bay=(1.6, 5.6))   # [seen sv 2026-07]
    # [seen sv 2026-07] west: 2 door pairs in a long colonnade, columns ~4 m [seen sv_W, sv_W2]; glass-block corner [seen sv_Wcanopy]
    end(K, ws[WEST], 16.7, 22.1, 4, 1.2, (3.0, 36.0), 4.0, cols=(4.5, 8.5, 12.5, 16.2, 22.6, 26.6, 30.6, 34.6),
        block=(0.0, 2.6), colz={4.5: -0.95})   # NW column stands on ground 0.85 m below floor 01 [lidar]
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
