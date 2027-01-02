"""EEEL (Energy Environment Experiential Learning, DIALOG + Perkins&Will 2011) exterior with real
depth and library PBR materials (models/_tools/REMODEL.md). Archkit remodel of the old modelkit
build (git history keeps it). Facts, sources and [tags]: refpack/REFS.md.

Facades follow Street View of May-Jul 2026 and Look Around of 2025: puffed silver shingles on the east and west ends with a
central window patch behind 45 degree fins, ribbon windows and shingle bands on the north, shingle screens with three or four
sunshade shelves per storey on the south, lime louvre blocks beside the glazed stair columns.

Entrances: osm_doors.py lists no OSM entrance node for EEEL, so the entrances come from plan 01 and
Street View (view-only, refs/view_only/SHOTS.md): west colonnade [seen sv 2026-07], east canopy [seen sv 2026-05/07, vestibule 135Z],
small south stair door [seen sv 2026-07, stair 130Y], south pavilion (plan main entrance) [inferred: no close photo].
The canopy walk on the north face is its own model, models/STR_EEEL_ARCHES.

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
GLASS, MUL, MET, BRK = "cf_glass_clear", "cf_mullion_silver", "cf_trim_white", "cf_concrete_board"
CONC, ROOFM, CEDAR, GRASSM = "cf_concrete_grey", "cf_roof_white", "cf_cedar", "cf_roof_green"
WHITE = MET                      # one plain light metal, tinted: shingles, shelves, fins, fascia, lime louvres (the panel textures add false joints)
# BRK: no charcoal brick in the library, and brown brick cannot be tinted grey; the boards give its long thin courses
LO_MERGE = {MUL: MET, BRK: CONC, CEDAR: CONC, GRASSM: CONC, ROOFM: MET}   # lo tier: 3 materials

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
SILVER, SHADE = (0.95, 0.97, 0.96), (0.82, 0.85, 0.86)   # whole material; shingles a shade below shelves and fins [seen sv_E]
GREEN = (0.52, 0.86, 0.42)                       # lime louvre blocks: tint the silver metal
DARK = (0.3, 0.31, 0.33)
# glass tints: the ends, the south strips, the ground storey, the north ribbons (paler, they mirror the sky) [seen]
G_END, G_S, GROUND, G_N = (0.6, 0.61, 0.57), (0.55, 0.56, 0.52), (0.5, 0.55, 0.55), (0.8, 0.85, 0.88)
PALE = (0.93, 0.94, 0.95)                     # pale-grey canopy fascia [seen sv_Eside, sv_W2]
BX0, BX1, BY = -33.0, -10.5, 20.5             # north charcoal-brick block [seen Look Around 2025; top LiDAR]
BRICK, GRASS = (0.5, 0.5, 0.52), (0.7, 0.85, 0.55)
SOUTH, EAST, NORTH, WEST = range(4)
TOWER = [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)]
STAIRS = ((-36.4, -33.4), (33.7, 36.7))        # stair wells: glass reaches lower here on both long faces [plan 01, seen]
LIME = (15.8, 33.6)                           # lime louvre blocks beside the east stair, both faces [fit sv_N, ref_150]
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
CAMERAS["ent_east"] = ((_wt[EAST].p(14.0, 11.0, 1.7), _wt[EAST].p(11.3, 0, 1.6), 24.0), (1024, 640))
CAMERAS["ent_west"] = ((_wt[WEST].p(23.0, 10.0, 1.7), _wt[WEST].p(19.4, 0, 1.6), 24.0), (1024, 640))


def post(K, w, mat, u0, u1, z0, z1, o):
    """Upright strip between two bands: front and sides only, as its ends are never seen (md budget)."""
    w.quad(K, "md", mat, u0, u1, z0, z1, o)
    for u, s in ((u0, -1), (u1, 1)):
        K.face("md", mat, [w.p(u, 0, z0), w.p(u, o, z0), w.p(u, o, z1), w.p(u, 0, z1)], (s * w.t[0], s * w.t[1], 0))


def glaze(K, w, z0, z1, u0=0.0, u1=None, mullion=1.5, transoms=()):
    """Window run between two shingle bands: ak.curtain with the bar ends left out."""
    u1 = w.L if u1 is None else u1
    w.quad(K, "lo", GLASS, u0, u1, z0, z1)
    n = max(1, round((u1 - u0) / mullion))
    for i in range(n + 1):
        u = min(max(u0 + i * (u1 - u0) / n, u0 + 0.03), u1 - 0.03)
        post(K, w, MUL, u - 0.03, u + 0.03, z0, z1, 0.12)
    for z in transoms:
        w.quad(K, "md", MUL, u0, u1, z - 0.03, z + 0.03, 0.09)
        for zz, s in ((z - 0.03, -1), (z + 0.03, 1)):
            K.face("md", MUL, [w.p(u0, 0, zz), w.p(u1, 0, zz), w.p(u1, 0.09, zz), w.p(u0, 0.09, zz)], (0, 0, s))


def shingle(K, w, u0, u1, z0, z1, rows, tile=1.4):
    """Overlapping puffed metal shingles [seen sv_E, sv_Wcanopy, d_147]: each course leans out to a lip at its foot.
    lo: flat; md: whole courses with bright seams; hi: single tiles, each a shade off its neighbours."""
    with K.tinted(SHADE):
        w.quad(K, "lo_only", MET, u0, u1, z0, z1)
    n, h = max(1, round((u1 - u0) / tile)), (z1 - z0) / rows
    t = (u1 - u0) / n
    out, down = (*w.n, 0), (0, 0, -1)

    def lap(tag, a, b, z, o):
        K.face(tag, MET, [w.p(a, o + 0.07, z), w.p(b, o + 0.07, z), w.p(b, o, z + h), w.p(a, o, z + h)], out)
        K.face(tag, MET, [w.p(a, 0, z), w.p(b, 0, z), w.p(b, o + 0.07, z), w.p(a, o + 0.07, z)], down)
    for r in range(rows):
        z = z0 + r * h
        with K.tinted(SHADE):
            lap("md", u0, u1, z, 0.01)
        for i in range(n):
            with K.tinted(tuple(c * (0.96 + 0.012 * ((3 * r + 2 * i + r * i) % 6)) for c in SHADE)):
                lap("hi", u0 + i * t + 0.03, u0 + (i + 1) * t - 0.03, z, 0.04)
        w.quad(K, "hi", MET, u0, u1, z, z + 0.05, 0.12)         # the lip catches the sky [seen sv_E, sv_Eside]
    for i in range(1, n):
        w.quad(K, "md", MET, u0 + i * t - 0.025, u0 + i * t + 0.025, z0, z1, 0.125)
    for a in (u0, u1 - 0.08):                                   # end trims close the open ends of the courses
        post(K, w, MET, a, a + 0.08, z0, z1, 0.13)


def lime(K, w, u0, u1, z0, z1):
    """Lime louvre panel standing 0.95 m off the wall, about one fold per metre [seen sv_Stower, sv_N, ref_147]."""
    n = round(u1 - u0)
    t, out = (u1 - u0) / n, (*w.n, 0)
    with K.tinted(GREEN):
        w.box(K, "lo", MET, u0, u1, z0, z1, 0, 0.75)
        for i in range(n):
            a, b = u0 + i * t, u0 + (i + 1) * t
            K.face("md", MET, [w.p(a, 0.76, z0), w.p(b, 0.95, z0), w.p(b, 0.95, z1), w.p(a, 0.76, z1)], out)
            K.face("md", MET, [w.p(b, 0.75, z0), w.p(b, 0.95, z0), w.p(b, 0.95, z1), w.p(b, 0.75, z1)], (*w.t, 0))


def fins(K, w, u0, u1, z0, z1, flip):
    """Blades at 45 degrees across the window patch, 1.55 m apart, clipped to it [seen sv_E]. They rise along +u, or along -u
    with `flip`."""
    W, H, c = u1 - u0, z1 - z0, 0.09 * math.sqrt(0.5)
    s = 1.0 - H
    while s < W - 0.5:
        a, b = max(0, -s), min(H, W - s)
        ends = [(s + a, a), (s + b, b)]
        P = [[w.p(u1 - x if flip else u0 + x, o, z0 + z) for o in (0.3, 0.8) for x, z in ((e[0] - c, e[1] + c), (e[0] + c, e[1] - c))]
             for e in ends]
        up = (*(k * (-1 if flip else 1) for k in w.t), -1)
        for tag, i, j, f in (("lo", 2, 3, (*w.n, 0)), ("md", 0, 2, tuple(-k for k in up)), ("md", 1, 3, up)):
            K.face(tag, MET, [P[0][i], P[0][j], P[1][j], P[1][i]], f)
        for q, z in zip(P, (-1, 1)):
            K.face("hi", MET, [q[0], q[2], q[3], q[1]], (0, 0, z))
        s += 1.55


def ll(lat, lon):
    return ((lon - O["centroid_latlon"][1]) * 111320 * math.cos(math.radians(O["centroid_latlon"][0])),
            (lat - O["centroid_latlon"][0]) * 110540)


# Street View shots, view only (refs/view_only/SHOTS.md): 1280 x 577 screenshots, z = ground 0 + 2.5 m
VIEWS["sv_W"] = ak.sv_cam(-61.4, -6.2, 2.5, 90, 0, 80, (1280, 577))   # pano lat/lon (-60.1, -9.0) shifted to centre the door pairs
VIEWS["sv_Wcanopy"] = ak.sv_cam(*ll(51.0810266, -114.130294), 2.5, 60, 0, 60, (1280, 577))
VIEWS["sv_E"] = ak.sv_cam(*ll(51.0809687, -114.1282964), 2.5, 270, 0, 80, (1280, 577))
VIEWS["sv_Eside"] = ak.sv_cam(*ll(51.0808427, -114.1284324), 2.5, 300, 0, 80, (1280, 577))
# sv_Stower is fitted by hand to the east corner, the storey lines and the stair column (the pano URL is ~2 m off)
VIEWS["sv_Stower"] = ak.sv_cam(22.2, -52.9, 1.9, 0, 0, 60, (1280, 577))
VIEWS["sv_W2"] = ak.sv_cam(-59.3, 24.0, 1.5, 120, 0, 80, (1280, 577))
# Street View Jul 2026 from the path to the north-east (kept as .claude/model-audit/refs/bld_a/sv_eeel_e.png), rms 3.8 px
VIEWS["sv_N"] = (mk.fit_camera(
    [(X1, Y1, 19.5), (X1, Y1, 16.8), (X1, Y1, 14.5), (X1, Y1, 11.8), (X1, Y1, 9.5), (X1, Y1, 6.8), (36.7, Y1, 19.5),
     (36.7, Y1, 6.8), (33.7, Y1, 9.5), (X0 - OV, Y1 + OV, TOP), (X1 + OV, Y1 + OV, TOP)],
    [(171, 182), (169, 215), (168, 255), (166, 293), (164, 331), (162, 368), (392, 264), (392, 382), (414, 360), (633, 325), (158, 60)],
    (1050, 737), guess=((68, 46, 3.5), (24, 22, 8), 14.5)), (1050, 737))
VIEWS["la_brick"] = ak.sv_cam(0.0, 44.0, 2.0, 215, 2, 60, (768, 525))   # Look Around 2025, eeel_north_brick_la_SW, placed by eye



def south(K, w):
    """Long south face [seen sv_Stower, sv_eeel_s 2026-07; eeel_arches_la_W 2025; ref_147, ref_150]: per storey a dark window strip
    behind three straight silver shelves (four at the ground storey), then a shingle screen over the floor edge. The bends the
    shelves show in Street View are stitching: Look Around and the 2013 photos show them straight."""
    D0, D1 = 90.9, 93.3                           # small glazed double door in the east stair, x 34..36.4 [plan 130Y, seen sv_Stower]
    st = [(a - X0, b - X0) for a, b in STAIRS]
    a, b = LIME[0] + 0.5 - X0, LIME[1] - 1.4 - X0   # a little narrower than the north block [seen sv_Stower]
    blocks = [(a, b, 11.0, 14.2), (a, b, 14.4, 17.7),
              (-27.6 - X0, -11.6 - X0, 5.9, 9.4)]                               # over the pavilion [seen sv_eeel_s]
    for b in blocks:
        lime(K, w, *b)
    for a, b in ((0, D0), (D1, w.L)):
        shingle(K, w, a, b, 0, 1.0, 1, 1.8)
        with K.tinted(GROUND):
            glaze(K, w, 1.0, 4.76, a, b, mullion=3.6)
    with K.tinted(GROUND):
        glaze(K, w, 3.0, 4.76, D0, D1)
    ak.entrance(K, w, D0, D1, z=0.0, doors=2, leaf=1.0, head=2.3, top=3.0, recess=0.3, glass=GLASS,
                frame=MUL, wall=MET, stone=CONC)
    shelves = [2.1, 2.95, 4.05, 4.76]
    foot = 4.76
    for k in range(4):
        z = G + k * S + 1.4
        shingle(K, w, 0, st[0][0], foot, z, 3, 1.8)
        shingle(K, w, st[0][1], st[1][0], foot, z, 3, 1.8)
        shingle(K, w, st[1][1], w.L, foot, z, 3, 1.8)
        for a, b in st:                           # glass one course lower at the stairs [seen sv_Stower, daderot_141]
            shingle(K, w, a, b, foot, z - 1.2, 1, 1.5)
            with K.tinted(G_END):
                glaze(K, w, z - 1.2, z, a, b)
        foot = z + 2.6
        with K.tinted(G_S):
            glaze(K, w, z, foot, mullion=3.6)
        shelves += [z + 1.0, z + 1.8, foot]
    shingle(K, w, 0, w.L, foot, ROOF, 1, 1.8)
    for z in shelves:
        runs, u = [], 0.0
        for a, b in sorted((a, b) for a, b, z0, z1 in [*blocks, (D0, D1, 0, 2.5)] if z0 < z < z1):
            runs.append((u, a - 0.05))
            u = b + 0.05
        for a, b in [*runs, (u, w.L)]:
            w.box(K, "md", MET, a, b, z, z + 0.05, 0, 0.8)
            w.box(K, "lo", MET, a, b, z - 0.05, z + 0.12, 0.8, 0.92, back=True)
    with K.tinted(DARK):
        w.box(K, "md", MET, w.L - 0.5, w.L, 0, ROOF, 0, 0.15)                   # dark corner trim [seen ref_147]


def north(K, w):
    """Long north face [seen sv_N 2026-07, eeel_north_berm_la_S and eeel_north_canopy_la_S 2025]: a ribbon of paired panes and a
    shingle band per storey; ground glass from the brick block to the east stair, shingles with one low window east of it."""
    st = [(X1 - b, X1 - a) for a, b in STAIRS[::-1]]
    for z0, z1 in ((16.0, 19.35), (19.55, 22.9)):
        lime(K, w, X1 - LIME[1], X1 - LIME[0], z0, z1)
    a, b = X1 - 48.4, X1 - 37.9                   # low window [fit sv_N]
    for u0, u1, z0, z1, n in ((0, a, 0, 4.5, 6), (b, st[0][0], 0, 4.5, 6), (a, b, 0, 1.2, 2), (a, b, 2.9, 4.5, 2)):
        shingle(K, w, u0, u1, z0, z1, n, 1.6)
    with K.tinted(GROUND):
        glaze(K, w, 1.2, 2.9, a, b, mullion=1.6)
        glaze(K, w, 0, 4.5, st[0][0], w.L, mullion=1.6, transoms=(1.0, 2.2))
    foot = 4.5
    for k in range(4):
        z = G + k * S + 1.0
        for u0, u1 in ((0, st[0][0]), (st[0][1], st[1][0]), (st[1][1], w.L)):
            shingle(K, w, u0, u1, foot, z, 3, 1.6)
        for u0, u1 in st:
            shingle(K, w, u0, u1, foot, z - 0.9, 2, 1.5)
        with K.tinted(G_N):
            for u0, u1 in st:
                glaze(K, w, z - 0.9, z, u0, u1)
            foot = z + 2.7
            glaze(K, w, z, foot, mullion=1.6, transoms=(z + 0.75,))
    shingle(K, w, 0, w.L, foot, ROOF, 1, 1.6)


def end(K, w, base, p0, p1, f0, f1, flip, ground, e0, e1, doors, leaf, cu, at=None, cols=()):
    """East/west ends [seen sv_E, sv_Eside, sv_W, sv_Wcanopy, sv_W2; west upper storeys es_eeel]: shingles edge to edge from
    the concrete `base`, a window patch p0..p1 (one row per storey) with diagonal fins over f0..f1; under it the ground storey
    in `ground` glass, or plain grey panels when None; entrance hole e0..e1 (transom to 3.8) under a deep flat canopy cu with
    cedar-look soffit and square columns `cols`."""
    top, g1 = 3.8, 4.7
    for a, b in ((0, e0 if ground is None else p0), (p1, w.L)):
        z = g1 if ground is None and a else base
        w.quad(K, "lo", CONC, a, b, 0, base) if z == base else None
        if a == 0 and b < p0 + 1 and b != p0:                   # shingles run on to the door jamb below the patch
            shingle(K, w, 0, p0, g1, ROOF, 25)
            shingle(K, w, 0, b, base, g1, 5)
        else:
            shingle(K, w, a, b, z, ROOF, round((ROOF - z) / 0.84))
    foot = g1
    for k in range(4):
        z = G + k * S + 0.8
        shingle(K, w, p0, p1, foot, z, 2)
        foot = z + 3.4
        with K.tinted(G_END):
            glaze(K, w, z, foot, p0, p1, mullion=1.45, transoms=(z + 1.0,))
    shingle(K, w, p0, p1, foot, ROOF, 1)
    fins(K, w, f0, f1, G + 0.7, ROOF - 0.05, flip)
    with K.tinted(GROUND):
        glaze(K, w, top, g1, e0, e1)
        if ground:
            for a, b in ((p0, e0), (e1, p1)):
                glaze(K, w, 0, g1, a, b, mullion=2.0, transoms=(2.4,))
    with K.tinted(PALE):
        if cols:                                                # lo: the 19 m west canopy as one slab
            w.box(K, "lo_only", WHITE, cu[0], cu[1], 4.6, 5.2, 0, 4.6)
        ak.canopy(K, w, cu[0], cu[1], 5.2, 4.6, WHITE, thick=0.6, soffit=CEDAR, tag="md")
        for c in cols:
            w.box(K, "md", WHITE, c - 0.2, c + 0.2, 0, 4.6, 4.1, 4.5, back=True)
        if doors == 4:                                          # column between the two door pairs [seen sv_W]
            w.box(K, "md", WHITE, (e0 + e1) / 2 - 0.2, (e0 + e1) / 2 + 0.2, 0, 4.6, 0.2, 0.6, back=True)
    ak.entrance(K, w, e0, e1, z=0.0, doors=doors, leaf=leaf, at=at, head=2.3, top=top, recess=0.3, glass=GLASS,
                frame=MUL, wall=MET, stone=CONC, transom=(0.6, 0.65, 0.65), opener=(e1 + 0.4, 0.8))
    if doors == 4:                                              # mid rail on each leaf [seen sv_W]
        x0 = (at if at is not None else (e0 + e1) / 2) - 2 * leaf
        for i in range(4):
            w.box(K, "hi", MUL, x0 + i * leaf, x0 + (i + 1) * leaf, 0.95, 1.1, -0.3, -0.22)


def loading(K, w, u0):
    """East ground storey north of the door [seen sv_E 2026-05]: plain grey panels, two high windows, a loading door
    under a second flat canopy (its depth is inferred)."""
    with K.tinted((0.6, 0.61, 0.61)):
        w.quad(K, "lo", MET, u0, w.L, 0, 4.7)
    with K.tinted(GROUND):
        for a, b in ((14.0, 17.2), (18.6, 21.9)):
            w.box(K, "md", GLASS, a, b, 2.6, 3.45, 0, 0.04)
    with K.tinted((0.26, 0.27, 0.28)):
        w.box(K, "md", MET, 28.8, 32.9, 0, 3.4, 0, 0.05)
    with K.tinted(PALE):
        ak.canopy(K, w, 24.5, 35.5, 4.5, 3.0, WHITE, thick=0.4, soffit=WHITE, tag="md")
        for c in (6.0, 9.6):                                    # flat piers beside the door [seen ref_147]
            w.box(K, "md", WHITE, c - 0.18, c + 0.18, 0, 4.6, 0, 0.35)


def tower(K):
    ws = ak.walls(mk.ring(TOWER))
    south(K, ws[SOUTH])
    # east: one door pair + sidelight at vestibule 135Z [plan 01, seen sv_E, sv_Eside, ref_147, ref_150]
    end(K, ws[EAST], 0.5, 9.5, 28.6, 12.4, 26.0, False, None, 9.9, 12.7, 2, 0.95, (3.6, 13.8), at=11.6)
    loading(K, ws[EAST], 12.7)
    # west: 2 door pairs under the canopy [seen sv_W, sv_W2]; canopy length [plan 01, es_eeel], patch and its two dark window
    # stacks [es_eeel], fins as on the east end [inferred]
    end(K, ws[WEST], 0.9, 9.9, 28.9, 12.8, 26.6, True, True, 16.7, 22.1, 4, 1.2, (9.9, 28.9), cols=(12.5, 16.2, 22.6, 26.6))
    north(K, ws[NORTH])
    for w in ws:                                                # concrete plinth where the grade drops [lidar]
        w.quad(K, "lo", CONC, 0, w.L, ZP, 0)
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
    with K.tinted((0.2, 0.2, 0.21)):                            # long dark joints between the brick courses [seen eeel_north_brick_la_SW 2025]
        for u0, u1 in ((0, 19.65), (21.95, w.L)):
            for z in (2.2, 3.8, 5.4):
                w.quad(K, "md", BRK, u0, u1, z, z + 0.07, 0.03)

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
    """Rooftop volumes [plan P1, es_eeel; heights lidar, its raster sits ~3 m north of the plan]: glazed atrium monitor 5.5 m,
    east penthouse 6.3 m, west stair and lift house 6.3 m, low boxes beside them."""
    r = mk.ring([(x + 0.52, y - 0.05) for x, y in O["floors"]["P1"]["polygons"][2]["exterior"]])
    with K.tinted(GROUND):
        for w in ak.walls(r):
            ak.curtain(K, w, TOP, TOP + 5.5, GLASS, MUL)
    K.poly("lo", ROOFM, r, TOP + 5.5)
    for x0, x1, y0, y1, h in ((23.2, 49.2, -13.0, -0.2, 6.3), (36.0, 42.0, -20.5, -13.0, 3.3), (43.5, 49.2, -18.0, -13.0, 2.6),
                              (-39.7, -33.0, -11.5, -0.5, 6.3), (-36.5, -32.0, -19.5, -11.5, 3.0), (-51.0, -43.5, -6.5, -3.5, 3.3)):
        with K.tinted(SHADE):
            ak.prism(K, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], TOP, TOP + h, MET, ROOFM)
    # exhaust duct along the north half of the roof, its ends turn south to the penthouses [sat, lidar]
    for x0, x1, y0, y1 in ((-48.6, 46.6, 4.8, 6.4), (-48.6, -47.0, -3.5, 4.8), (45.0, 46.6, -0.2, 4.8)):
        with K.tinted(SHADE):
            ak.prism(K, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], TOP + 0.8, TOP + 2.4, MET, MET, tag="hi")


def build():
    K = ak.Kit()
    K.tint[MET] = SILVER
    tower(K)
    pavilion(K)
    north_block(K)
    # the cooling yard, NE: a pad in the open behind walls, its south side open to the drive [City aerial Sep 2026: coolers and pipes in the sun]
    ak.prism(K, mk.ring([(58.4, 10.9), (72.3, 11.0), (72.3, 24.4), (58.4, 24.3)]), 0, 0.15, CONC, CONC)
    for a, b, c, d in ((58.4, 10.9, 58.8, 24.3), (71.9, 10.9, 72.3, 24.3), (58.8, 23.9, 71.9, 24.3)):
        ak.prism(K, mk.ring([(a, b), (c, b), (c, d), (a, d)]), 0, 4.0, CONC, CONC)
    roof(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Energy Environment Experiential Learning Building", storeys=5,
                  notes="Archkit remodel; see refpack/REFS.md. North canopy walk: models/STR_EEEL_ARCHES.")


if __name__ == "__main__":
    main()
