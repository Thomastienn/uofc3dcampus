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
  y 1.15, wall-coloured leaves, small white-framed lite, no transom or canopy, on a railed deck with
  stairs east and a ramp south-east [seen sv 2026-07 sv_E, sv RDYZ.. 2022-06].
- North west: single door on a deck with parallel stairs: stairs [seen sv 2026-07 sv_N_door], the door
  leaf is hidden by a tree [inferred].
- South west: deck and stairs only, no door [inferred, aerial + OSM].
The render ground sits at z = -0.02: render the cameras below from the saved .blend with the
ground moved down to z = -0.82 (see REFS.md).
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
REFS = 0                         # no committable photo; Street View is view-only (refpack/REFS.md)
LO_MERGE = {"cf_trim_dark": "cf_stucco", "cf_trim_white": "cf_stucco", "cf_cedar": "cf_stucco",
            "cf_rooftop_mech": "cf_roof_white"}      # lo tier: stucco, roof_white, glass_dark

# -------------------------------------------------------------------- BUILD ----
SIDE, TRIM, WHITE, TIMBER, ROOFM = "cf_stucco", "cf_trim_dark", "cf_trim_white", "cf_cedar", "cf_rooftop_mech"


def col(r, g, b):
    """sRGB colour as a vertex tint (the library tiles are near white)."""
    return (r / 255, g / 255, b / 255)


SIDING = col(148, 142, 108)      # tan/khaki siding: vertical corrugated sheet on the east face, grooved board north [seen sv 2026-07]
GROOVE = (0.8, 0.8, 0.8)      # grooves a shade darker than the siding
EDGE = col(86, 68, 56)           # dark brown roof edge [seen]
DOOR = col(152, 148, 122)        # painted door leaves [seen]
WOOD = col(170, 215, 255)        # weathered deck timber [seen]
HOOD = col(150, 154, 156)        # grey vent hoods [seen]

GR = -0.8                        # ground below the floor [seen, 0.8 m deck height]
BASE = GR - 0.3
TOP = 3.0                        # roof: LiDAR 3.8-3.9 m above ground, flat [lidar]
WT = TOP - 0.3                   # siding top; 0.3 m dark roof-edge band above [seen sv 2026-07]
HEAD, DTOP = 2.1, 2.17           # door height [seen, 0.1 m accuracy]
X0, X1, Y0, Y1 = -7.4, 11.2, -7.3, 7.8
WALLS = [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)]          # CCW: south, east, north, west

CAMERAS = {
    "overview": (((29.0, 27.0, 15.0), (2.0, 0.5, 0.6), 40.0), (640, 480)),
    "ent_E": (((20.0, 5.5, 0.9), (12.0, 0.4, 0.2), 26.0), (1024, 640)),
    "ent_N": (((-2.0, 18.0, 0.9), (-5.7, 8.4, 0.4), 26.0), (1024, 640)),
    "ent_SW": (((-12.0, -18.0, 0.9), (-5.0, -8.0, 0.2), 26.0), (1024, 640)),
}


# Street View UC Geospatial Jul 2026, view-only: E face from 5 m east of the face (actual pano, not the requested viewpoint), heading 270, 80 deg vfov, z = ground + 2.5
VIEWS = {"sv_E": ak.sv_cam(16.3, 3.3, 1.7, 270, 0, 80, (1024, 640))}


def deck(K, w, u0, u1, d, rails):
    """Timber deck at floor level on four legs; rails: polylines of (u, o), railed at 1.0 m."""
    u0, u1 = sorted((u0, u1))
    w.box(K, "md", TIMBER, u0, u1, -0.18, 0, 0, d)
    for u in (u0 + 0.02, u1 - 0.14):
        for o in (d - 0.14, 0.02):
            w.box(K, "md", TIMBER, u, u + 0.12, BASE, -0.18, o, o + 0.12, back=True)
    for pl in rails:
        ak.railing(K, [w.p(u, o, 0)[:2] for u, o in pl], 0, TIMBER, h=1.0, post=0.45)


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


def ramp(K, w, ua, ub, o0, o1, th=0.12):
    """Plank ramp from the deck edge (z -0.05) down to the ground, handrails both sides."""
    z0, z1 = -0.05, GR + 0.05
    P = w.p
    t, n = (*w.t, 0), (*w.n, 0)
    K.face("md", TIMBER, [P(ua, o0, z0), P(ub, o0, z0), P(ub, o1, z1), P(ua, o1, z1)], (0, 0, 1))
    K.face("md", TIMBER, [P(ua, o0, z0 - th), P(ub, o0, z0 - th), P(ub, o1, z1 - th), P(ua, o1, z1 - th)], (0, 0, -1))
    for u, f in ((ua, tuple(-c for c in t)), (ub, t)):
        K.face("md", TIMBER, [P(u, o0, z0 - th), P(u, o1, z1 - th), P(u, o1, z1), P(u, o0, z0)], f)
    K.face("md", TIMBER, [P(ua, o1, z1 - th), P(ub, o1, z1 - th), P(ub, o1, z1), P(ua, o1, z1)], n)
    for u in (ua + 0.06, ub - 0.06):
        ak.rod(K, "hi", TIMBER, P(u, o0, 0.95), P(u, o1, GR + 0.95), 0.04)
        for i in range(1, 6):
            o = o0 + (o1 - o0) * i / 5
            z = z0 + (z1 - z0) * i / 5
            w.box(K, "hi", TIMBER, u - 0.03, u + 0.03, z - 0.1, z + 0.95, o - 0.03, o + 0.03, back=True)


def door(K, w, u, leaf):
    """Single painted service door in an empty hole in w (ak.entrance fills lo, md and hi)."""
    hw = leaf / 2 + 0.1
    ak.entrance(K, w, u - hw, u + hw, z=0, doors=1, leaf=leaf, head=HEAD, top=DTOP, recess=0.06,
                glass=(WHITE, DOOR), frame=(WHITE, col(128, 120, 100)), wall=SIDE, stone=(TIMBER, WOOD))
    # small square lite in the upper third, white frame, pale glass [seen sv 2026-07]
    lu, l0, l1 = u, 1.35, 1.8
    with K.tinted(WOOD):
        w.box(K, "hi", WHITE, lu - 0.17, lu + 0.17, l0 - 0.04, l1 + 0.04, -0.07, -0.04)
    with K.tinted((0.75, 0.78, 0.8)):
        w.quad(K, "hi", "cf_glass_dark", lu - 0.12, lu + 0.12, l0, l1, -0.075)
    return u - hw, u + hw


def build():
    K = ak.Kit()
    K.tint[SIDE] = SIDING
    ring = mk.ring(WALLS)
    south, east, north, west = w = ak.walls(ring)
    # openings in wall u: north from x = X1, east from y = Y0
    nu, eu = (lambda x: X1 - x), (lambda y: y - Y0)
    # six windows in three pairs, 3 x 3 panes [seen sv 2026-07 sv_N]; x about 1 m accuracy
    wins = [(nu(x), 1.1) for x in (6.4, 4.9, 1.6, 0.1, -2.9, -4.4)]
    dn, de = nu(-5.65), (eu(-0.35), eu(1.15))
    centres = {id(north): [c for c, _ in wins] + [dn], id(east): [*de, eu(6.4)]}

    # ---- north: six white-framed windows (three pairs) and a door at the west end
    n0, n1 = door(K, north, dn, 0.95)
    ak.punched(K, north, BASE, WT, SIDE, [(c - wd / 2, c + wd / 2, 1.15, 2.1) for c, wd in wins],
               "cf_glass_dark", depth=0.07, mullion=0.0, frame=WHITE, sill=WHITE, u1=n0)
    for c, wd in wins:                                                    # white 3 x 3 pane grid
        for k in (-1, 1):
            north.box(K, "hi", WHITE, c + k * wd / 6 - 0.015, c + k * wd / 6 + 0.015, 1.15, 2.1, -0.07, -0.05)
            north.box(K, "hi", WHITE, c - wd / 2, c + wd / 2, 1.625 + k * 0.158 - 0.015, 1.625 + k * 0.158 + 0.015, -0.07, -0.05)
    north.quad(K, "lo", SIDE, n1, north.L, BASE, WT)
    north.quad(K, "lo", SIDE, n0, n1, DTOP, WT)
    north.quad(K, "lo", SIDE, n0, n1, BASE, 0)
    with K.tinted(WOOD):
        deck(K, north, nu(-4.6), nu(-6.55), 1.15, [[(nu(-4.6), 1.1), (nu(-6.5), 1.1), (nu(-6.5), 0)]])
        flight(K, north, False, 0, 1.15, nu(-4.6), -1)

    # ---- east: two doors on a railed deck, stairs to the east, ramp south-east, two vent hoods
    segs, prev = [], 0.0
    for c in de:
        a, b = door(K, east, c, 1.0)
        segs.append((prev, a))
        prev = b
        east.quad(K, "lo", SIDE, a, b, DTOP, WT)
        east.quad(K, "lo", SIDE, a, b, BASE, 0)
    segs.append((prev, east.L))
    for a, b in segs:
        east.quad(K, "lo", SIDE, a, b, BASE, WT)
    with K.tinted(WOOD):
        deck(K, east, eu(-1.3), eu(2.3), 2.1, [[(eu(-1.3) + 0.05, 0), (eu(-1.3) + 0.05, 2.05)],
                                               [(eu(2.3) - 0.05, 0), (eu(2.3) - 0.05, 2.05)]])
        flight(K, east, True, eu(0.1), eu(2.3), 2.1, 1, run=0.425)
        ramp(K, east, eu(-1.3), eu(0.0), 2.1, 6.3)
    with K.tinted(HOOD):                                                  # one hood seen; the south one was not in frame, dropped
        east.box(K, "hi", ROOFM, eu(5.95), eu(6.85), 1.95, 2.65, 0, 0.4)
    with K.tinted(col(70, 62, 54)):                                       # dark downpipe right of the doors [seen sv 2026-07]
        east.box(K, "hi", TRIM, eu(2.67), eu(2.75), GR, WT, 0.0, 0.08)
    with K.tinted(col(168, 160, 132)):                                    # vertical joint trim and lower band [seen sv 2026-07]
        east.box(K, "hi", SIDE, eu(4.25), eu(4.37), GR, WT, 0.0, 0.03)
        east.box(K, "hi", SIDE, 0, east.L, GR + 0.55, GR + 0.62, 0.0, 0.03)

    # ---- west and south: blank siding; south-west deck and stairs, no door
    west.quad(K, "lo", SIDE, 0, west.L, BASE, WT)
    south.quad(K, "lo", SIDE, 0, south.L, BASE, WT)
    with K.tinted(WOOD):
        deck(K, south, 0.85, 3.2, 1.05, [[(0.85, 1.0), (3.15, 1.0), (3.15, 0)]])
        flight(K, south, False, 0, 1.05, 0.85, -1)
    # siding grooves every sheet width, clear of the openings [seen north]; east: corrugation ribs
    with K.tinted(GROOVE):
        for u in [0.15 * i for i in range(1, int(east.L / 0.15))]:
            if all(abs(u - c) > 0.65 for c in centres[id(east)]):
                east.quad(K, "hi", SIDE, u - 0.02, u + 0.02, GR, WT, 0.01)
        for wl in (south, north, west):
            n = round(wl.L / 1.22)
            for i in range(1, n):
                u = wl.L * i / n
                if all(abs(u - c) > 0.75 for c in centres.get(id(wl), [])):
                    wl.quad(K, "hi", SIDE, u - 0.025, u + 0.025, GR, WT, 0.01)

    # ---- roof: dark brown edge band, white membrane, black unit NE, small vent SW [seen from above]
    edge = mk.offset_ring(ring, 0.08)
    with K.tinted(EDGE):
        ak.prism(K, edge, WT, TOP, TRIM)
    K.poly("lo", "cf_roof_white", edge, TOP)
    with K.tinted(col(110, 112, 114)):
        ak.prism(K, mk.rect(9.45, 5.45, 0.7, 0.7), TOP, TOP + 0.9, ROOFM, ROOFM, tag="hi")
    ak.prism(K, mk.rect(-2.2, -4.8, 0.45, 0.45, 45), TOP, TOP + 0.35, ROOFM, ROOFM, tag="hi")
    with K.tinted(col(200, 204, 208)):                                    # small silver dome vent, north edge [seen sv 2026-07 sv_N]
        ak.prism(K, mk.rect(3.0, 7.0, 0.3, 0.3, 45), TOP, TOP + 0.22, ROOFM, ROOFM, tag="hi")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Trailer B (Math Sciences)",
                  storeys=1, notes="deck at z = 0, ground z = -0.8; render ent_* from the .blend with the ground moved down")


if __name__ == "__main__":
    main()
