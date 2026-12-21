"""TRB (Trailer B - Math Sciences): one-storey portable, khaki corrugated (east) / vertical-groove (north) siding, dark brown roof
edge, timber decks, stairs and a ramp. Sources and what is seen or inferred: refpack/REFS.md.
Remodelled on archkit (models/_tools/REMODEL.md); the old modelkit build is in git history.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/TRB/build.py")["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex-mean centroid of OSM way/119876217.
z = 0 = floor of the trailer = deck level, 0.8 m above the ground [seen]; ground is z = -0.8.
Walls run 0.3 m below ground. The footprint is the OSM way without its three stair bumps
(a plain rectangle, which is what the trailer body is [aerial, osm_paths.json]).

Entrances (OSM nodes not queried: Overpass blocks this IP; positions from osm_paths.json via
models/_tools/osm_doors.py TRB):
- East main (OSM entrance=main, x 11.2 y 0.4, edge 11 u 6.5, [osm]): two single doors at y -0.35 and
  y 1.15, wall-coloured leaves, small white-framed lite, no transom or canopy [seen sv 2026-07 sv_E], on a
  railed deck with stairs east and an L-shaped ramp south along the wall, then east [plan: aerials 2023-2026].
- North west: single door on a deck with parallel stairs: stairs [seen sv 2026-07 sv_N_door], the door
  leaf is hidden by a tree [inferred].
- South west: deck and stairs only, no door [inferred, aerial + OSM].
The render ground sits at z = -0.02: render the ground-level cameras with MK_GROUND=-0.82.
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
REFS = 0                         # no committable photo; Street View is view-only (refpack/REFS.md)
LO_MERGE = {"cf_concrete_ribbed": "cf_stucco", "cf_trim_white": "cf_stucco", "cf_concrete_board": "cf_stucco"}

# -------------------------------------------------------------------- BUILD ----
SIDE, RIB, WHITE, TIMBER, ROOF = "cf_stucco", "cf_concrete_ribbed", "cf_trim_white", "cf_concrete_board", "cf_roof_white"


def col(r, g, b):
    """sRGB colour as a vertex tint (the library tiles are near white)."""
    return (r / 255, g / 255, b / 255)


SIDING = col(148, 142, 108)      # khaki siding, grooved board on the north [seen sv 2026-07]
RIBBED = (0.79, 0.76, 0.58)      # the same khaki on the ribbed tile: corrugated sheet on the east [seen sv 2026-07]
GROOVE = (0.88, 0.88, 0.88)      # grooves a shade darker than the siding
BROWN = (0.56, 0.52, 0.6)        # roof edge, downpipe, plate: dark brown, on top of the siding tint [seen]
DOOR = col(152, 148, 122)        # painted door leaves [seen]
WOOD = (0.86, 0.82, 0.7)         # grey weathered deck timber, on the board tile [seen]
HOOD = (0.66, 0.74, 0.74)        # pale grey vent hood [seen]

GR = -0.8                        # ground below the floor [seen, 0.8 m deck height]
BASE = GR - 0.3
TOP = 3.0                        # roof: LiDAR 3.8-3.9 m above ground, flat [lidar]
WT = TOP - 0.4                   # siding top; 0.4 m dark roof-edge band above [seen sv 2026-07]
HEAD, DTOP = 2.1, 2.17           # door height [seen, 0.1 m accuracy]
X0, X1, Y0, Y1 = -7.4, 11.2, -7.3, 7.8
SEAMS = (-0.2, 0.8)              # skirt top and sheet joint, all along the east and north faces [seen sv 2026-07]
WALLS = [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)]          # CCW: south, east, north, west

CAMERAS = {
    "overview": (((29.0, 27.0, 15.0), (2.0, 0.5, 0.6), 40.0), (640, 480)),
    "ent_E": (((20.0, 5.5, 0.9), (12.0, 0.4, 0.2), 26.0), (1024, 640)),
    "ent_N": (((-2.0, 18.0, 0.9), (-5.7, 8.4, 0.4), 26.0), (1024, 640)),
    "ent_SW": (((-12.0, -18.0, 0.9), (-5.0, -8.0, 0.2), 26.0), (1024, 640)),
}


# Street View UC Geospatial Jul 2026, view-only, solved on wall corners, roof seam and height; the two panos are 11.7 m E,
# 16.1 m N apart, as their lat/lon say. vo_top: compare with data/ref orthophotos.
VIEWS = {"sv_E": ak.sv_cam(15.6, 4.84, 1.76, 270, 0, 80, (1024, 640)),
         "sv_N": ak.sv_cam(3.55, 20.95, 2.0, 180, 0, 83.3, (1024, 640)),
         "vo_top": (((1.9, 0.0, 700.0), (1.9, 0.01, 0.0), 700.0), (640, 640))}


def rail(K, w, a, b, z0=0.0, z1=0.0):
    """Timber rail from (u, o) a to b, deck height z0 to z1: top board, flat balusters close together [seen sv_E]."""
    p, q = w.p(*a, 0)[:2], w.p(*b, 0)[:2]
    ak.rod(K, "hi", TIMBER, (*p, z0 + 1.0), (*q, z1 + 1.0), 0.045)
    r = ak.Wall(p, q)
    n = max(1, round(r.L / 0.2))
    for i in range(n + 1):
        u = (r.L - 0.09) * i / n
        z = z0 + (z1 - z0) * i / n
        r.box(K, "hi", TIMBER, u, u + 0.09, z - 0.15, z + 0.97, -0.02, 0.02, back=True)


def deck(K, w, u0, u1, d, rails):
    """Timber deck at floor level on four legs; rails: polylines of (u, o), railed at 1.0 m."""
    u0, u1 = sorted((u0, u1))
    w.box(K, "md", TIMBER, u0, u1, -0.18, 0, 0, d)
    for u in (u0 + 0.02, u1 - 0.14):
        for o in (d - 0.14, 0.02):
            w.box(K, "md", TIMBER, u, u + 0.12, BASE, -0.18, o, o + 0.12, back=True)
    for pl in rails:
        for a, b in zip(pl, pl[1:]):
            rail(K, w, a, b)


def flight(K, w, along_o, a, b, start, sign, n=4, run=0.4):
    """n timber treads from the deck edge down to the ground. along_o: run goes out from the wall
    (else along it); a..b = width across the run; sign = direction of the run."""
    rise = -GR / (n + 1)
    for i in range(n):
        lo, hi = sorted((start + sign * i * run, start + sign * (i + 1) * run))
        top = -(i + 1) * rise
        if along_o:
            w.box(K, "md", TIMBER, a, b, BASE, top, lo, hi, back=True)
        else:
            w.box(K, "md", TIMBER, lo, hi, BASE, top, a, b, back=True)
    end = start + sign * n * run
    for s in (a + 0.07, b - 0.07):                                        # sloping handrails and foot posts
        uo = (lambda t: (s, t)) if along_o else (lambda t: (t, s))
        (u0, o0), (u1, o1), (u2, o2) = uo(start), uo(end), uo(end - sign * 0.1)
        ak.rod(K, "hi", TIMBER, (*w.p(u0, o0, 0)[:2], 0.95), (*w.p(u1, o1, 0)[:2], GR + 0.95), 0.04)
        w.box(K, "hi", TIMBER, u2 - 0.035, u2 + 0.035, GR, GR + 0.96, o2 - 0.035, o2 + 0.035, back=True)


def ramp(K, w, along_o, s0, s1, c0, c1, z0, z1, rails, th=0.12):
    """Plank ramp from s0 (height z0) to s1 (z1), out of the wall (along_o) or along it, c0..c1 wide; rails at these c."""
    P = (lambda s, c, z: w.p(c, s, z)) if along_o else (lambda s, c, z: w.p(s, c, z))
    side = w.t if along_o else w.n
    K.face("md", TIMBER, [P(s0, c0, z0), P(s0, c1, z0), P(s1, c1, z1), P(s1, c0, z1)], (0, 0, 1))
    K.face("md", TIMBER, [P(s0, c0, z0 - th), P(s0, c1, z0 - th), P(s1, c1, z1 - th), P(s1, c0, z1 - th)], (0, 0, -1))
    for c, k in ((min(c0, c1), -1), (max(c0, c1), 1)):
        K.face("md", TIMBER, [P(s0, c, z0 - th), P(s1, c, z1 - th), P(s1, c, z1), P(s0, c, z0)], (k * side[0], k * side[1], 0))
    for c in rails:
        rail(K, w, (c, s0) if along_o else (s0, c), (c, s1) if along_o else (s1, c), z0, z1)


def hood(K, w, u0, u1, z0, z1, out):
    """Vent hood with a quarter-round top, open below [seen sv_E]."""
    r = out
    prof = [(0, z1)] + [(r * math.sin(a), z1 - r + r * math.cos(a)) for a in (math.pi / 8, math.pi / 4, 3 * math.pi / 8, math.pi / 2)] + [(out, z0)]
    for (oa, za), (ob, zb) in zip(prof, prof[1:]):
        K.face("hi", WHITE, [w.p(u0, oa, za), w.p(u1, oa, za), w.p(u1, ob, zb), w.p(u0, ob, zb)], (w.n[0], w.n[1], 0.3))
    for u, k in ((u0, -1), (u1, 1)):
        K.face("hi", WHITE, [w.p(u, o, z) for o, z in prof + [(0, z0)]], (k * w.t[0], k * w.t[1], 0))
    K.face("hi", WHITE, [w.p(u0, 0, z0), w.p(u1, 0, z0), w.p(u1, out, z0), w.p(u0, out, z0)], (0, 0, -1))


def door(K, w, u, leaf):
    """Single painted service door in an empty hole in w (ak.entrance fills lo, md and hi)."""
    hw = leaf / 2 + 0.1
    ak.entrance(K, w, u - hw, u + hw, z=0, doors=1, leaf=leaf, head=HEAD, top=DTOP, recess=0.06,
                glass=(WHITE, DOOR), frame=(WHITE, col(128, 120, 100)), wall=SIDE, stone=(TIMBER, WOOD))
    # small square lite in the upper third, white frame, pale glass [seen sv 2026-07]
    lu, l0, l1 = u, 1.35, 1.8
    with K.tinted((0.9, 0.9, 0.88)):
        w.box(K, "hi", WHITE, lu - 0.17, lu + 0.17, l0 - 0.04, l1 + 0.04, -0.07, -0.04)
    with K.tinted((0.75, 0.78, 0.8)):
        w.quad(K, "hi", "cf_glass_dark", lu - 0.12, lu + 0.12, l0, l1, -0.035)
    return u - hw, u + hw


def build():
    K = ak.Kit()
    K.tint[SIDE] = SIDING
    K.tint[RIB] = RIBBED
    K.tint[ROOF] = (0.93, 0.92, 0.9)
    ring = mk.ring(WALLS)
    south, east, north, west = ak.walls(ring)
    # openings in wall u: north from x = X1, east from y = Y0
    nu, eu = (lambda x: X1 - x), (lambda y: y - Y0)
    # six windows in three pairs, two sashes of 2 x 3 panes [seen sv 2026-07 sv_N, x and z solved with camera sv_N, about 0.3 m]
    wins, z0, z1 = [(nu(x), 1.3) for x in (7.8, 6.15, 2.6, 0.95, -2.45, -4.1)], 0.9, 1.83
    dn, de = nu(-5.65), (eu(-0.35), eu(1.15))
    centres = {id(north): [c for c, _ in wins] + [dn]}

    # ---- north: six white-framed windows (three pairs) and a door at the west end
    n0, n1 = door(K, north, dn, 0.95)
    ak.punched(K, north, BASE, WT, SIDE, [(c - wd / 2, c + wd / 2, z0, z1) for c, wd in wins],
               "cf_glass_dark", depth=0.07, mullion=0.0, frame=WHITE, sill=WHITE, u1=n0)
    for c, wd in wins:                                                    # white sash frames and pane grid
        for u, h in ((-0.625, 0.025), (0, 0.035), (0.625, 0.025), (-0.32, 0.012), (0.32, 0.012)):
            north.box(K, "hi", WHITE, c + u - h, c + u + h, z0, z1, -0.07, -0.03)
        for k, h in ((0.03, 0.025), (0.333, 0.012), (0.667, 0.012), (0.97, 0.025)):
            z = z0 + k * (z1 - z0)
            north.box(K, "hi", WHITE, c - wd / 2, c + wd / 2, z - h, z + h, -0.07, -0.04)
    for x in (6.75, -2.1):                                                # small white grilles in the skirt [seen sv_N]
        north.box(K, "hi", WHITE, nu(x) - 0.14, nu(x) + 0.14, -0.74, -0.44, 0, 0.03)
        with K.tinted((0.3, 0.3, 0.3)):
            north.quad(K, "hi", WHITE, nu(x) - 0.1, nu(x) + 0.1, -0.7, -0.48, 0.04)
    north.quad(K, "lo", SIDE, n1, north.L, BASE, WT)
    north.quad(K, "lo", SIDE, n0, n1, DTOP, WT)
    north.quad(K, "lo", SIDE, n0, n1, BASE, 0)
    with K.tinted(WOOD):
        deck(K, north, nu(-5.0), nu(-7.1), 1.15, [[(nu(-5.0), 1.1), (nu(-7.05), 1.1), (nu(-7.05), 0)]])   # [seen sv_N, aerial 2025]
        flight(K, north, False, 0, 1.15, nu(-5.0), -1)

    # ---- east: two doors on a railed deck, stairs to the east, ramp south along the wall and then east
    segs, prev = [], 0.0
    for c in de:
        a, b = door(K, east, c, 1.0)
        segs.append((prev, a))
        prev = b
        east.quad(K, "lo", RIB, a, b, DTOP, WT)
        east.quad(K, "lo", SIDE, a, b, BASE, 0)
    segs.append((prev, east.L))
    for a, b in segs:
        east.quad(K, "lo", RIB, a, b, SEAMS[0], WT)
        east.quad(K, "lo", SIDE, a, b, BASE, SEAMS[0])
        for z in SEAMS:
            east.box(K, "hi", SIDE, a, b, z - 0.03, z + 0.03, 0, 0.025)
        with K.tinted((0.8, 0.8, 0.8)):                                   # valleys of the corrugation; plain skirt in wide sheets
            for i in range(math.ceil(a / 0.15), math.ceil((b - 0.05) / 0.15)):
                east.quad(K, "hi", RIB, i * 0.15, i * 0.15 + 0.05, SEAMS[0] + 0.03, WT, 0.01)
            for i in range(math.ceil(a / 0.6), math.ceil((b - 0.02) / 0.6)):
                east.quad(K, "hi", SIDE, i * 0.6, i * 0.6 + 0.02, GR, SEAMS[0] - 0.03, 0.01)
    with K.tinted(WOOD):
        ys, yn, yr, d = eu(-1.35), eu(2.35), eu(-6.15), 2.5               # deck [seen sv_E, plan: aerials 2023-2026]
        deck(K, east, ys, yn, d, [[(yn - 0.05, 0), (yn - 0.05, d)], [(ys + 0.05, 1.25), (ys + 0.05, d)]])
        flight(K, east, True, ys, yn, d, 1, run=0.425)
        yl = eu(-4.75)                                                    # ramp heights [inferred: even slope to the ground]
        ramp(K, east, False, ys, yl, 0.03, 1.25, 0, -0.3, [1.2])
        east.box(K, "md", TIMBER, yr, yl, -0.42, -0.3, 0.03, 1.25, back=True)
        rail(K, east, (yr + 0.05, 0.05), (yr + 0.05, 1.25), -0.3, -0.3)
        ramp(K, east, True, 1.25, 4.6, yr, yl, -0.3, GR + 0.03, [yr + 0.05, yl - 0.05])
        for u, o in ((yr + 0.02, 1.1), (yl - 0.14, 1.1), (eu(-3.1), 1.1), (yr + 0.02, 2.9), (yl - 0.14, 2.9)):
            east.box(K, "md", TIMBER, u, u + 0.12, BASE, -0.42, o, o + 0.12, back=True)
    with K.tinted((0.3, 0.31, 0.32)):                                     # dark mats at the doors [seen aerials 2023, 2025]
        for y0, y1 in ((-0.9, 0.15), (0.75, 1.95)):
            K.poly("hi", WHITE, mk.ring([(X1 + 0.3, y0), (X1 + 1.2, y0), (X1 + 1.2, y1), (X1 + 0.3, y1)]), 0.015)
    with K.tinted(HOOD):                                                  # one hood and a small box under it [seen sv_E]
        hood(K, east, eu(6.35), eu(6.92), 1.87, 2.58, 0.4)
        east.box(K, "hi", WHITE, eu(6.6), eu(6.78), 1.06, 1.24, 0, 0.12)
    with K.tinted(BROWN):                                                 # downpipe right of the doors, door plate [seen sv_E]
        east.box(K, "hi", SIDE, eu(2.69), eu(2.78), -0.6, WT, 0.0, 0.08)
        east.box(K, "hi", SIDE, eu(-0.3), eu(0.2), 2.22, 2.36, 0.0, 0.03)
    with K.tinted((0.25, 0.25, 0.26)):                                    # flat wall light under the roof edge [seen sv_E]
        east.box(K, "hi", WHITE, eu(7.05), eu(7.35), 2.46, 2.54, 0, 0.35)
    east.box(K, "hi", SIDE, eu(4.14), eu(4.26), GR, WT, 0.0, 0.035)       # joint between two modules [seen sv_E]

    # ---- west and south: blank siding; south-west deck and stairs, no door
    west.quad(K, "lo", SIDE, 0, west.L, BASE, WT)
    south.quad(K, "lo", SIDE, 0, south.L, BASE, WT)
    with K.tinted(WOOD):
        deck(K, south, 0.85, 3.2, 1.05, [[(0.85, 1.0), (3.15, 1.0), (3.15, 0)]])
        flight(K, south, False, 0, 1.05, 0.85, -1)
    # board grooves, clear of the openings; the same seams on the north face [seen north, inferred west and south]
    with K.tinted(GROOVE):
        for z in SEAMS:
            north.quad(K, "hi", SIDE, 0, n0 if z > 0 else north.L, z - 0.012, z + 0.012, 0.01)
        for wl in (south, north, west):
            n = round(wl.L / 1.22)
            for i in range(1, n):
                u = wl.L * i / n
                if all(abs(u - c) > 0.75 for c in centres.get(id(wl), [])):
                    wl.quad(K, "hi", SIDE, u - 0.012, u + 0.012, GR, WT, 0.012)

    # ---- roof: dark brown edge band under a thin pale lip [seen sv_E, sv_N]; white membrane in three modules with a
    # raised joint between them, vents and one air conditioner [plan: aerials 2025, 2026-09; look: sv_E, sv_N]
    with K.tinted(BROWN):
        ak.slab(K, mk.offset_ring(ring, 0.08), WT, TOP - 0.05, SIDE)
    ak.slab(K, mk.offset_ring(ring, 0.12), TOP - 0.05, TOP, ROOF)
    with K.tinted((0.86, 0.86, 0.86)):
        for y in (4.2, -3.2):
            ak.prism(K, mk.rect((X0 + X1) / 2, y, X1 - X0 + 0.2, 0.18), TOP, TOP + 0.07, ROOF, ROOF, tag="md")
        for x, y, r, h in ((-1.35, 6.0, 0.2, 0.3), (-1.4, -5.2, 0.22, 0.3), (10.4, 7.1, 0.12, 0.3), (10.2, -6.1, 0.14, 0.25), (11.1, 4.2, 0.13, 0.16)):
            ak.cylinder(K, (x, y), r, TOP, TOP + h, WHITE, top=WHITE, n=8, tag="hi")
    with K.tinted((0.93, 0.91, 0.84)):
        ac = mk.rect(9.6, 5.9, 0.65, 0.65)
        ak.prism(K, ac, TOP, TOP + 0.95, WHITE, WHITE, tag="hi")
        ak.prism(K, mk.rect(9.65, -5.3, 0.5, 0.4), TOP, TOP + 0.35, WHITE, WHITE, tag="hi")
    with K.tinted((0.45, 0.45, 0.43)):                                    # its louvred sides
        for wl in ak.walls(mk.ring(ac)):
            for i in range(6):
                wl.quad(K, "hi", WHITE, 0.06, 0.59, TOP + 0.12 + i * 0.12, TOP + 0.18 + i * 0.12, 0.012)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Trailer B (Math Sciences)",
                  storeys=1, notes="deck at z = 0, ground z = -0.8; render ent_* from the .blend with the ground moved down")


if __name__ == "__main__":
    main()
