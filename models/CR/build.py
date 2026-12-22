"""CR (Crowsnest Hall) on the archkit pipeline (models/_tools/REMODEL.md). Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CR/build.py")["main"]()
z = 0 is the ground floor (south passage floor), about 0.3 m above the LiDAR ground datum.
Entrances (OSM entrance nodes, positions from osm_paths.json / osm_doors.py; no node ids, Overpass blocked):
  main   S passage back wall, door pair at x -21.9..-19.9, dark red-brown leaves and wall [seen sv Jul 2026] + ramp and steps (way/990215701)
         (the passage runs on as an open breezeway to the courtyard, x -19.1..-14.4 [seen sv Jul 2026])
  exit W passage back wall, x -22.9..-21.8, node (-23.0, -17.2) exit [inferred: snaps into the passage]
  E1     S slab east end, node (43.8, -14.8) access=private [white glazed leaf with sidelight, seen UCalgary hero 2025]
  E2     N slab east end, node (36.7, 21.9) access=private [same door as E1, seen; hero 2025 and sv_Nface_e put it at y ~23.8, kept at the OSM node]
  N exit N slab north face, node (-24.0, 30.5) exit: grey double door in the closed rust part west of the undercroft [seen sv_Nexit Jul 2026]
Windows, bands and end bays are measured on rectified photos: see FACES / ENDS below and refpack/REFS.md.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
from lettering import Pen, letters  # noqa: E402
import modelkit as mk  # noqa: E402


from footing import drop_fn, foot  # noqa: E402  exposed foundation down to the drawn ground [lidar]

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
DROP = drop_fn(O["centroid_latlon"])
REFS = 1                         # refs/ref1_cr_s.jpg (KartaView, CC BY-SA)
LO_MERGE = {"cf_metal_white": "cf_metal_silver", "cf_trim_dark": "cf_metal_silver", "cf_glass_dark": "cf_glass_clear",
            "cf_concrete_grey": "cf_roof_grey", "cf_mullion_black": "cf_glass_clear"}

SIL, WHT, GL, GD, CON, ROOF, MUL, TRIM = ("cf_metal_silver", "cf_metal_white", "cf_glass_clear", "cf_glass_dark",
                                          "cf_concrete_grey", "cf_roof_grey", "cf_mullion_black", "cf_trim_dark")

# -------------------------------------------------------------------- BUILD ----
G, PAR = 4.0, 1.0
SOFF = 3.15                                                      # underside of the panel cladding, top of the rust base [measured on sv Jul 2026 and hero 2025]
# slabs: simplified from OSM building:parts way/1327696207 (11 levels, 40 m) and way/1327696217 (7 levels, 25 m)
NORTH = [(-29.0, 16.35), (36.7, 16.45), (36.7, 30.75), (-28.9, 30.7)]
SOUTH = [(-22.85, -21.8), (43.65, -21.9), (43.7, -7.4), (-22.7, -7.35)]
# roof deck above z = 0 [lidar 2020, datum shifted 0.3 m]: north 32.6, south 21.4; top of the rust wedge
# [lidar 35.7 / 24.5 are 1 m cell means of a slope; edge from hero 2025]
SLABS = ((NORTH, 10, 32.6, 35.9), (SOUTH, 6, 21.4, 24.7))      # ring, window storeys, roof z, wedge top
CORE_E, PASS_E, PORCH_D = -19.1, -14.4, 5.0                      # rust core x end, breezeway x end [sv Jul 2026]; porch depth [inferred]
RAMP = (-21.6, -19.4, -46.0, -21.84)                             # x0, x1, foot y, head y [sv Jul 2026: rails still beside the camera at y -47]
RAMP_FOOT = -1.45                                                # [lidar ground at the foot, vs floor]
STEPS = (-24.9, -23.2, -26.5, -22.9)                             # OSM way/990215701
CROFT = (-23.2, 30.0)                                            # open undercroft of the north slab, x range [sv Jul 2026]

RUST = (0.64, 0.30, 0.17)       # rust panels: base, bands, end bays [seen]
DOOR = (0.36, 0.14, 0.10)       # dark red-brown leaves and back wall [seen sv Jul 2026]
DOOR_WALL = (0.45, 0.20, 0.14)  # passage back wall, dark red-brown [seen sv Jul 2026]
DARK = (0.78, 0.79, 0.80)       # pod fascia, grey service door [seen sv Jul 2026]
SILVER = (1.0, 0.99, 0.97)      # silver panels [seen]
PALE = (0.80, 0.81, 0.80)       # spandrels of the stair window strip, pale mullions [seen]
PANE = (0.84, 1.0, 0.97)       # pale grey-green window glass [seen sv Jul 2026]

# Window tables per long face, model x of the window centres. W = wide (2.0 x 1.15 m), one column for all storeys;
# T = tall (1.55 x 1.5 m), shifted between even and odd storeys. bands: {storey: [(first x, last x)]}, an end snaps to the
# outer edge of the window there, None = runs to the building corner.
FACES = {
    "SS": dict(  # south slab, south face [measured: sv_main_ramp, sv_S_e Jul 2026, ref1 2017]
        W=[-14.6, -7.95, -4.3, 1.95, 4.95, 11.2, 14.5, 20.6, 23.4, 32.0],
        even=[-19.9, -11.7, -1.5, 7.5, 17.2, 27.0, 34.4, 39.8], odd=[-18.1, -10.9, -0.8, 8.4, 17.9, 28.8, 36.5, 40.8],
        bands={6: [(-19.9, -11.7), (17.2, 34.4)], 5: [(None, -0.8)], 4: [(7.5, 17.2), (27.0, 39.8)],
               3: [(-18.1, -10.9), (36.5, 40.8)], 2: [(None, -19.9), (-1.5, 7.5), (17.2, 34.4)], 1: [(36.5, 40.8)]}),
    "SN": dict(  # south slab, north face [seen x > 32: sv_Nface_e Jul 2026; rest inferred from SS]
        W=[33.4, 24.0, 21.0, 14.6, 11.4, 5.0, 2.0, -4.3, -7.9, -14.3, -17.2],
        even=[40.6, 35.3, 27.6, 18.0, 8.4, -1.2, -11.0, -20.7], odd=[38.3, 28.6, 17.2, 7.5, -1.8, -10.5, -20.0],
        bands={6: [(35.3, None), (8.4, 18.0)], 5: [(-10.5, -1.8)], 4: [(27.6, 35.3), (-11.0, 8.4)], 3: [(17.2, 28.6)],
               2: [(27.6, 35.3), (40.6, None), (-20.7, -11.0)], 1: [(7.5, 17.2)]}),
    "NN": dict(  # north slab, north face, storeys 1-8 [measured: sv_Nfar, sv_Nface_w, sv_Nexit Jul 2026]; 9-10 [inferred]
        W=[-23.3, -17.4, -14.7, -9.5, -3.6, 2.2, 5.0, 11.2, 13.8, 19.9],
        even=[-20.6, -12.0, -6.0, -0.4, 8.6, 17.0, 22.9, 29.0, 34.4], odd=[-21.3, -12.6, -6.6, -1.1, 7.7, 16.4, 22.3, 27.1, 32.3],
        bands={10: [(-0.4, 8.6), (29.0, None)], 9: [(-21.3, -12.6), (16.4, 27.1)], 8: [(-12.0, -9.5), (8.6, 17.0)],
               7: [(-1.1, 7.7)], 6: [(-20.6, -12.0), (17.0, None)], 4: [(-9.5, 22.9)], 3: [(-21.3, -9.5), (32.3, None)],
               2: [(-0.4, 17.0)], 1: [(-12.6, -1.1)]}),
    "NS": dict(  # north slab, south face [measured x > 18: UCalgary hero 2025; rest inferred, same rhythm]
        W=[31.2, 24.8, 22.0, 15.4, 12.4, 6.0, 3.0, -3.4, -6.4, -12.8, -15.8, -22.6, -25.4],
        even=[27.7, 18.7, 9.2, -0.2, -9.6, -19.2], odd=[28.4, 19.2, 9.9, 0.5, -8.9, -18.9],
        bands={10: [(9.2, 27.7), (None, -19.2)], 9: [(-8.9, 0.5)], 8: [(18.7, 27.7), (-19.2, -9.6)], 7: [(0.5, 9.9)],
               6: [(9.2, 18.7), (None, -19.2)], 5: [(-18.9, -8.9)], 4: [(-0.2, 9.2)], 3: [(19.2, 28.4), (None, -18.9)],
               2: [(18.7, 27.7), (-9.6, -0.2)], 1: [(0.5, 9.9)]}),
}
# Slab ends, silver part: storey -> slot a / b, or the u where a framed rust box to the corner starts
ENDS = {
    "SE": {6: 13.0, 5: "a", 4: "b", 3: "a", 2: 13.0, 1: "a"},                                                 # [hero 2025]
    "NE": {10: 12.9, 9: "a", 8: "b", 7: "a", 6: 12.9, 5: "a", 4: "b", 3: 10.8, 2: "b", 1: "a"},                # [hero 2025, sv_Nface_e]
    "SW": {6: "b", 5: 11.0, 4: "b", 3: "a", 2: 12.5, 1: "a"},                                                 # [sv_Nexit Jul 2026]
    "NW": {10: 12.7, 9: "a", 8: "b", 7: "a", 6: 12.7, 5: "a", 4: "b", 3: 12.7, 2: "b", 1: "a"},                # storeys 5-8 [sv_Nexit], rest [inferred]
}
SLOTS = {"a": 11.2, "b": 13.1}

# hand-placed to the committed photo (KartaView GPS 24 m E, 72 m S of the origin)
CAMERAS = {
    "ref1_cr_s": (((24.0, -72.0, 2.4), (2.0, -22.0, 16.0), 31.0), (768, 576)),
    "ent_s": (((-20.0, -31.0, 1.7), (-20.4, -17.0, 1.6), 24.0), (1024, 640)),
    "ent_e1": (((53.0, -14.0, 1.7), (43.7, -14.8, 1.6), 24.0), (1024, 640)),
    "ent_e2": (((46.5, 20.0, 1.7), (36.7, 21.9, 1.6), 24.0), (1024, 640)),
    "ent_n": (((-20.0, 41.0, 1.7), (-24.9, 30.7, 1.6), 24.0), (1024, 640)),
    "ent_w": (((-33.0, -25.0, 1.7), (-22.5, -19.0, 1.6), 24.0), (1024, 640)),
}
# view-only cameras, re-solved 2026-12-21 from the building corners (the pano GPS was up to 8 m off); hero = UCalgary page, 2025
VIEWS = {"sv_main_zoom": ak.sv_cam(-18.3, -47.0, 1.4, 0, 0, 45, (1024, 462)),
         "sv_main_ramp": ak.sv_cam(-18.3, -47.0, 1.4, 0, 0, 80, (1024, 462)),
         "sv_S_e": ak.sv_cam(-18.3, -47.0, 1.4, 70, 0, 60, (1024, 462)),
         "sv_Nfar": ak.sv_cam(44.2, 52.5, 2.6, 200, 0, 70, (1024, 462)),
         "sv_Nexit": ak.sv_cam(-53.6, 52.8, 1.2, 125, 0, 60, (1024, 462)),
         "hero": (((87.8, -47.9, 3.1), (25.0, 0.0, 10.7), 36.0), (1024, 686)),
         "roof": (((4.0, 2.5, 700.0), (4.0, 2.501, 0.0), 250.0), (1024, 870))}


def sunk(x, y, margin=0.1):
    """z of the ground at (x, y) where it lies below the z = 0 floor, else 0 [lidar]."""
    d = DROP(x, y)
    return -(d + margin) if d > 0.03 else 0.0


def pane(K, w, rng, tag, a, b, z0, z1, o):
    f = rng.choice((1.0, 0.86, 0.72))                            # blinds up or down
    with K.tinted(tuple(c * f for c in PANE)):
        w.quad(K, tag, GL, a, b, z0, z1, o)


def frame(K, w, a, b, z0, z1, t=0.08, out=0.15, tag="md"):
    """Dark grey frame just outside the rectangle a..b x z0..z1 (an end at a building corner stays open)."""
    ends = [(a - t, a)] if a > 0.01 else []
    ends += [(b, b + t)] if b < w.L - 0.01 else []
    P, tt = w.p, (*w.t, 0)
    ua, ub = max(0.0, a - t), min(w.L, b + t)
    for za, zb in ((z0 - t, z0), (z1, z1 + t)):                  # bars without hidden end caps: 3 faces each
        w.quad(K, tag, TRIM, ua, ub, za, zb, out)
        for z, up in ((za, -1), (zb, 1)):
            K.face(tag, TRIM, [P(ua, 0, z), P(ub, 0, z), P(ub, out, z), P(ua, out, z)], (0, 0, up))
        for u, side in ((0.0, -1), (w.L, 1)):                    # cut end of a bar at the building corner
            if u in (ua, ub):
                K.face("hi", TRIM, [P(u, 0, za), P(u, out, za), P(u, out, zb), P(u, 0, zb)], tuple(side * c for c in tt))
    for ua, ub in ends:
        w.quad(K, tag, TRIM, ua, ub, z0, z1, out)
        for u, za, zb, side in ((ua, z0 - t, z1 + t, -1), (ub, z0 - t, z1 + t, 1)):
            K.face(tag, TRIM, [P(u, 0, za), P(u, out, za), P(u, out, zb), P(u, 0, zb)], tuple(side * c for c in tt))


def window(K, w, rng, a, b, z0, z1, vent):
    """Glass 0.12 m deep in dark grey reveals, narrow side vent [seen]."""
    d, P, t = -0.12, w.p, (*w.t, 0)
    K.face("md", TRIM, [P(a, 0, z0), P(a, d, z0), P(a, d, z1), P(a, 0, z1)], t)
    K.face("md", TRIM, [P(b, 0, z0), P(b, d, z0), P(b, d, z1), P(b, 0, z1)], tuple(-c for c in t))
    K.face("md", TRIM, [P(a, 0, z1), P(b, 0, z1), P(b, d, z1), P(a, d, z1)], (0, 0, -1))
    K.face("md", TRIM, [P(a, 0, z0), P(b, 0, z0), P(b, d, z0), P(a, d, z0)], (0, 0, 1))
    pane(K, w, rng, "md", a, b, z0, z1, d)
    u = a + 0.42 if vent else b - 0.42
    w.box(K, "hi", TRIM, u - 0.04, u + 0.04, z0, z1, d, 0.03)


def long_face(K, w, n, storey, face, rng):
    """Silver panel face from SOFF up: rows of wide and tall windows, framed rust strips as high as the windows."""
    f, L = FACES[face], w.L
    top = lambda s: G + (s - 1) * storey + 2.5
    ux = lambda x: (x - w.a[0]) / w.t[0]
    below = SOFF
    with K.tinted(SILVER):
        w.quad(K, "lo_only", SIL, 0, L, SOFF, G + n * storey + PAR)
    for s in range(1, n + 1):
        z1, z0, zw = top(s), top(s) - 1.5, top(s) - 1.15
        wins = [(ux(x) - 1.0, ux(x) + 1.0, zw) for x in f["W"]]
        wins += [(ux(x) - 0.78, ux(x) + 0.78, z0) for x in f["odd" if s % 2 else "even"]]
        wins.sort()
        spans = []
        for pair in f["bands"].get(s, []):
            hit = [next(q for q in wins if q[0] <= ux(x) <= q[1]) if x is not None else None for x in pair]
            if w.t[0] < 0:
                hit.reverse()
            spans.append((hit[0][0] if hit[0] else 0.0, hit[1][1] if hit[1] else L))
        rust = lambda u: any(a < u < b for a, b in spans)
        with K.tinted(SILVER):
            w.quad(K, "md", SIL, 0, L, below, z0)
        cuts = sorted({0.0, L, *(c for q in wins for c in q[:2]), *(c for q in spans for c in q)})
        for a, b in zip(cuts, cuts[1:]):
            hit = next((q for q in wins if q[0] - 0.01 <= a and b <= q[1] + 0.01), None)
            zt = hit[2] if hit else z1
            if b - a > 0.005 and zt > z0:
                is_rust = rust((a + b) / 2)
                with K.tinted(RUST if is_rust else SILVER):
                    w.quad(K, "md", WHT if is_rust else SIL, a, b, z0, zt)
        for i, (a, b, za) in enumerate(wins):
            window(K, w, rng, a, b, za, z1, (i + s) % 2)
            pane(K, w, rng, "lo_only", a, b, za, z1, 0.12)
        for a, b in spans:
            frame(K, w, a, b, z0, z1)
            with K.tinted(RUST):
                w.quad(K, "lo_only", WHT, a, b, z0, z1, 0.06)
        below = z1
    with K.tinted(SILVER):
        w.quad(K, "md", SIL, 0, L, below, G + n * storey + PAR)


def slot(K, w, u, z1, h, wd=0.42):
    """Narrow vertical window: dark frame quad with the glass in front of it."""
    w.quad(K, "hi", TRIM, u - wd / 2 - 0.05, u + wd / 2 + 0.05, z1 - h - 0.05, z1 + 0.05, 0.02)
    with K.tinted(tuple(0.7 * c for c in PANE)):
        w.quad(K, "md", GL, u - wd / 2, u + wd / 2, z1 - h, z1, 0.04)


def end_face(K, w, n, storey, side, rng, door=None, porch=0.0):
    """Slab end, u from the rust corner: rust bay with two columns of slots, framed stair window strip, silver part with
    slots and framed rust boxes at the far corner. Same on all four ends [seen hero 2025, sv_Nexit Jul 2026]."""
    L, top = w.L, G + n * storey + PAR
    rim = 0.45 if side[1] == "E" else 0.0                        # silver corner strip, east ends only
    t = lambda s: G + (s - 1) * storey + 2.5
    with K.tinted(SILVER):
        if rim:
            w.quad(K, "lo", SIL, 0, rim, SOFF, top)
        w.quad(K, "lo", SIL, 4.9, L, SOFF, top)
    holes = [door - 0.85, door + 0.85] if door else []
    with K.tinted(RUST):
        w.quad(K, "lo", WHT, rim, 4.9, SOFF, top)
        cuts = [0.0, *holes, L - porch]
        for a, b in zip(cuts[::2], cuts[1::2]):
            w.quad(K, "lo", WHT, a, b, -0.25, SOFF)
        if door:
            w.quad(K, "lo", WHT, *holes, 2.9, SOFF)
    if door:                                                     # white glazed leaf with a sidelight [seen hero 2025, E1]
        ak.entrance(K, w, *holes, z=0.0, doors=1, leaf=1.0, head=2.6, top=2.9, recess=0.2, glass=GL,
                    frame=(WHT, PALE), wall=(WHT, RUST), stone=CON)
    for s in range(1, n + 1):
        slot(K, w, 1.2, t(s) - 1.9, 1.9)
        slot(K, w, 4.0, t(s) - 0.5, 1.9)
    a, b, z0, z1 = 6.05, 7.65, G + 0.35, t(n) - 0.2               # stair window strip
    frame(K, w, a, b, z0, z1, out=0.12)
    with K.tinted(PALE):
        w.quad(K, "lo", WHT, a, b, z0, z1, 0.03)
    for s in range(1, n + 1):
        pane(K, w, rng, "lo", a + 0.1, b - 0.1, t(s) - 1.75, t(s) - 0.4, 0.06)
    for s, what in ENDS[side].items():
        if what in SLOTS:
            slot(K, w, SLOTS[what], t(s) - 0.25, 1.55)
            continue
        frame(K, w, what, L, t(s) - 1.5, t(s))
        with K.tinted(RUST):
            w.quad(K, "lo", WHT, what, L, t(s) - 1.5, t(s), 0.03)
        pane(K, w, rng, "md", what, what + 0.55, t(s) - 1.5, t(s), 0.06)


def base(K, w, ranges):
    """Rust ground storey over the u ranges, down to the ground [seen]."""
    for a, b in ranges:
        with K.tinted(RUST):
            foot(K, w, WHT, DROP, u0=a, u1=b)
            w.quad(K, "lo", WHT, a, b, 0.0, SOFF)


def glazed(K, w, a, b):
    """Ground storey glazing with pale mullions about 1.05 m apart and a low transom [seen ref1 2017]."""
    with K.tinted(RUST):
        foot(K, w, WHT, DROP, u0=a, u1=b)
    with K.tinted(PALE):
        ak.curtain(K, w, 0.0, SOFF, GL, WHT, u0=a, u1=b, mullion=1.05, transoms=(1.0,), bar=(0.07, 0.1))


def undercroft(K, w, depth=6.5):
    """Open car park under the north slab: dark concrete columns about 6 m apart, rust closed parts at both ends
    [sv Jul 2026]; depth [inferred: cars park nose-in and stay under it]."""
    ux = lambda x: (x - w.a[0]) / w.t[0]
    ua, ub = ux(CROFT[1]), ux(CROFT[0])
    d0, d1 = ux(-23.9), ux(-26.0)                                 # grey double door in the west part, node (-24.0, 30.5)
    base(K, w, [(0.0, ua), (ub, d0), (d1, w.L)])
    with K.tinted(RUST):
        w.quad(K, "lo", WHT, d0, d1, 2.6, SOFF)
        foot(K, w, WHT, DROP, u0=d0, u1=d1)
    ak.entrance(K, w, d0, d1, z=0.0, doors=2, leaf=0.95, head=2.4, top=2.6, recess=0.15, glass=SIL, frame=TRIM,
                wall=(WHT, RUST), stone=CON)
    with K.tinted(DARK):
        w.quad(K, "lo", SIL, ux(34.6), ux(33.1), 0.02, 2.9, 0.03)  # grey service door
    pts = [w.p(u, o, 0)[:2] for u, o in ((ua, 0), (ub, 0), (ub, -depth), (ua, -depth))]
    with K.tinted((0.6, 0.6, 0.6)):
        K.face("md", CON, [(x, y, sunk(x, y)) for x, y in pts], (0, 0, 1))       # floor follows the sloping ground [lidar]
        K.poly("lo", CON, pts, SOFF, up=False)
        for x in (-22.0, -16.3, -10.6, -4.5, 1.5, 7.4, 13.3, 19.0, 25.0):
            x, y = w.p(ux(x), -0.5, 0)[:2]
            ak.prism(K, mk.rect(x, y, 0.5, 0.8), sunk(x, y), SOFF, CON, tag="md")
    P = [w.p(u, o, 0)[:2] for u, o in ((ub, 0), (ub, -depth), (ua, -depth), (ua, 0))]
    with K.tinted(DOOR_WALL):
        for a, b in ((P[3], P[2]), (P[2], P[1]), (P[1], P[0])):    # end wall, back, end wall, all facing the cars
            v = ak.Wall(a, b)
            foot(K, v, WHT, DROP)
            v.quad(K, "lo", WHT, 0.0, v.L, 0.0, SOFF)


def column(K, x, y, z0, z1, r=0.3):
    ak.prism(K, ak.circle((x, y), r, 10), z0, z1, CON, tag="md")


def sloped(K, x0, x1, ya, za, yb, zb, bottom, mat, tag="hi"):
    """Block whose top slopes from za (at ya) to zb (at yb); sides down to `bottom`."""
    top = [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)]
    K.face(tag, mat, top, (0, 0, 1))
    for a, b, n in ((0, 1, (0, -1, 0)), (1, 2, (1, 0, 0)), (2, 3, (0, 1, 0)), (3, 0, (-1, 0, 0))):
        p, q = top[a], top[b]
        K.face(tag, mat, [(p[0], p[1], bottom), (q[0], q[1], bottom), q, p], n)


def picket_rail(K, x, ya, za, yb, zb, gap=0.15):
    """Sloped steel rail along y: posts every 1.8 m, top and bottom rail, flat pickets [seen sv_main_zoom Jul 2026]."""
    z = lambda y: za + (zb - za) * (y - ya) / (yb - ya)
    for h, r in ((1.0, 0.03), (0.12, 0.02)):
        ak.rod(K, "hi", TRIM, (x, ya, za + h), (x, yb, zb + h), r)
    n = round((yb - ya) / 1.8)
    for i in range(n + 1):
        y = ya + (yb - ya) * i / n
        ak.rod(K, "hi", TRIM, (x, y, z(y)), (x, y, z(y) + 1.0), 0.03)
    m = round((yb - ya) / gap)
    for i in range(m):
        y = ya + (yb - ya) * (i + 0.5) / m
        pts = [(x, y - 0.012, z(y) + 0.12), (x, y + 0.012, z(y) + 0.12), (x, y + 0.012, z(y) + 1.0), (x, y - 0.012, z(y) + 1.0)]
        for s in (1, -1):
            K.face("hi", TRIM, [(x + 0.005 * s, *p[1:]) for p in pts], (s, 0, 0))


def passage(K):
    """Open passage under the south slab's west end: rust core with the main door and a west exit, breezeway to the
    courtyard east of it, two round columns [sv_main_zoom Jul 2026]; railed ramp, steps and terrace in front."""
    x0, y0 = SOUTH[0]
    y1, yn = y0 + PORCH_D, -7.37
    floor = [(x0, y0), (PASS_E, y0), (PASS_E, yn), (CORE_E, yn), (CORE_E, y1), (x0, y1)]
    K.face("md", CON, [(x, y, sunk(x, y)) for x, y in floor], (0, 0, 1))   # floor follows the sloping ground [lidar]
    K.poly("lo", CON, floor, SOFF, up=False)
    for cx in (x0 + 0.4, -16.1):
        column(K, cx, y0 + 0.4, sunk(cx, y0 + 0.4), SOFF)
    back = ak.Wall((x0, y1), (CORE_E, y1))                            # faces south into the passage
    with K.tinted(DOOR_WALL):
        foot(K, back, WHT, DROP)
        for a, b in ((0.0, 0.1), (1.2, 1.4), (3.4, back.L)):
            back.quad(K, "lo", WHT, a, b, 0.0, SOFF)
        back.quad(K, "lo", WHT, 0.1, 3.4, 2.9, SOFF)
    core = ak.Wall((CORE_E, y1), (CORE_E, yn))                        # faces east into the breezeway
    base(K, core, [(0.0, core.L)])
    ak.curtain(K, ak.Wall((PASS_E, yn), (PASS_E, y0)), 0.0, SOFF, GD, TRIM, mullion=1.4)   # east side, glazed [seen]
    ak.entrance(K, back, 1.4, 3.4, z=0.0, doors=2, leaf=0.9, head=2.4, top=2.9, recess=0.25, glass=(WHT, DOOR),
                frame=MUL, wall=(WHT, RUST), stone=CON, opener=(3.1, 0.6))   # dark red-brown pair [seen sv Jul 2026]
    ak.entrance(K, back, 0.1, 1.2, z=0.0, doors=1, leaf=0.9, head=2.4, top=2.9, recess=0.2, glass=SIL,
                frame=MUL, wall=(WHT, RUST), stone=CON)                 # west exit, opaque leaf
    # ramp up from Collegiate Blvd
    rx0, rx1, ya, yb = RAMP
    sloped(K, rx0, rx1, ya, RAMP_FOOT, yb, 0.0, RAMP_FOOT - 0.4, CON)
    for x in (rx0 + 0.06, rx1 - 0.06):
        picket_rail(K, x, ya, RAMP_FOOT, yb, 0.0)
    # steps and landing west of the ramp (OSM way/990215701)
    sx0, sx1, sa, sb = STEPS
    low = -0.5
    for i in range(3):
        z = low * (1 - (i + 1) / 3)
        y = sa + (sb - sa) * i / 3
        ak.prism(K, mk.rect((sx0 + sx1) / 2, y + (sb - sa) / 6, sx1 - sx0 - 0.04 * i, (sb - sa) / 3), low - 0.3, z, CON, CON, tag="hi")
    ak.prism(K, [(sx0, sb), (x0, sb), (x0, y0 + 3.0), (sx0, y0 + 3.0)], low - 0.3, 0.0, CON, CON, tag="hi")
    for x in (sx0 + 0.1, sx1 - 0.1):
        ak.rod(K, "hi", TRIM, (x, sa, low + 1.0), (x, sb, 0.95), 0.025)
        for y, z in ((sa, low), (sb, 0.0)):
            ak.rod(K, "hi", TRIM, (x, y, z), (x, y, z + 0.97), 0.025)
    # terrace between the ramp and the pod [sv_main_zoom Jul 2026, aerial Sep 2026]
    tx0, ty = rx1 + 0.05, -30.4
    ak.prism(K, [(tx0, ty), (PASS_E, ty), (PASS_E, y0 - 0.02), (tx0, y0 - 0.02)], -0.7, 0.03, CON, CON, tag="md")
    ak.railing(K, [(tx0 + 0.6, y0 - 1.5), (tx0 + 0.6, ty + 0.1), (PASS_E, ty + 0.1)], 0.03, TRIM, h=1.0)


def link_pod(K, ring, z_roof, glass_h, panel, glass, skip, dim):
    """One-storey link / pod [OSM levels=1; heights lidar]; edges against a slab are skipped."""
    for w in ak.walls(ring):
        mx, my = w.p(w.L / 2, 0, 0)[:2]
        if w.n[1] != 0 and any(abs(my - s) < 0.4 for s in skip):
            continue
        with K.tinted(panel):
            foot(K, w, SIL, DROP, z=-0.25)                              # panel base down to the ground [lidar]
        with K.tinted((dim, dim, dim)):
            ak.curtain(K, w, -0.25, glass_h, glass, TRIM, mullion=1.6)
        with K.tinted(panel):
            w.quad(K, "lo", SIL, 0, w.L, glass_h, z_roof + 0.3)
    ak.parapet(K, ring, z_roof, 0.3, SIL, SIL, ROOF, t=0.25)


def food_hub(K, ring):
    """Red tab and "Campus Food Hub" on the pod's south fascia [seen sv_main_ramp, Jul 2026].
    The name is tagged hi: md is 41 triangles under its budget."""
    w = max((w for w in ak.walls(ring) if w.n[1] < -0.9), key=lambda w: w.L)
    with K.tinted((0.75, 0.10, 0.07)):
        w.quad(K, "md", WHT, -13.5 - w.a[0], -13.22 - w.a[0], 3.12, 3.55, 0.05)
    letters(Pen(K, WHT, "hi"), "Campus Food Hub", w.p(-13.0 - w.a[0], 0.05, 3.2), 0.28, right=w.t, max_w=2.3, align="LEFT")


def roof_grid(K, x0, y0, x1, y1, z, nx, ny):
    """White steel grid over a dark well [seen aerial Sep 2026]; height above the deck [inferred]."""
    with K.tinted(PALE):
        ak.prism(K, mk.ring([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), z, z + 0.4, WHT, GD, tag="hi")
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            ak.rod(K, "hi", WHT, (x, y0, z + 0.45), (x, y1, z + 0.45), 0.09)
        for j in range(ny + 1):
            y = y0 + (y1 - y0) * j / ny
            ak.rod(K, "hi", WHT, (x0, y, z + 0.46), (x1, y, z + 0.46), 0.09)


# rooftop units x0, y0, x1, y1, height [plan: aerial Sep 2026; heights: lidar cells for the handler, rest inferred from shadows]
GEAR = {"N": [(-9.8, 23.4, 8.5, 24.6, 1.0), (8.5, 21.6, 18.1, 24.4, 1.6), (18.1, 21.7, 23.4, 25.3, 3.2), (-14.4, 20.4, -11.3, 23.0, 1.6),
              (-25.6, 24.0, -22.2, 26.6, 1.4), (28.9, 23.2, 32.2, 25.3, 1.4), (23.4, 25.6, 25.2, 26.8, 1.2)],
        "S": [(-12.1, -14.9, 11.5, -13.7, 1.0), (11.5, -15.4, 15.6, -13.0, 1.4), (15.6, -16.2, 19.9, -12.8, 2.4), (15.6, -12.4, 28.0, -11.4, 1.0),
              (-18.0, -15.0, -15.3, -13.2, 1.2), (34.8, -15.9, 38.2, -14.0, 1.2)]}
GRIDS = [(-27.9, 28.0, -24.4, 30.2, 2, 2), (-27.9, 17.0, -24.4, 22.4, 3, 4), (-17.9, 17.0, -8.9, 19.8, 8, 3), (26.6, 27.3, 35.2, 30.2, 8, 3)]


def slab(K, ring, n, z_roof, wedge_top, rng, south):
    r = mk.ring(ring)
    storey = (z_roof - G) / n
    for w in ak.walls(r):
        key = ("S" if south else "N")
        if abs(w.n[1]) > 0.5:                                           # long faces
            facing_s = w.n[1] < 0
            ux = lambda x: (x - w.a[0]) / w.t[0]
            if south and facing_s:                                      # passage, pod x -14.4..-1.5, then glazing and rust
                base(K, w, [(ux(13.0), ux(16.2)), (ux(21.4), w.L)])
                glazed(K, w, ux(-1.5), ux(13.0))
                glazed(K, w, ux(16.2), ux(21.4))
                for a, b, za, zb in ((22.2, 24.2, 1.5, 2.7), (26.2, 27.6, 0.4, 2.7)):    # windows in the rust wall [seen ref1 2017]
                    frame(K, w, ux(a), ux(b), za, zb, t=0.06, out=0.05)
                    pane(K, w, rng, "lo", ux(a), ux(b), za, zb, 0.03)
            elif south:                                                 # core, breezeway, link x -14.2..-1.5
                base(K, w, [(0.0, ux(-1.5)), (ux(CORE_E), w.L)])
            elif facing_s:                                              # link x -14.3..0.75
                base(K, w, [(0.0, ux(-14.3)), (ux(0.75), w.L)])
                frame(K, w, ux(-19.3), ux(-17.3), 1.3, 2.6, t=0.06, out=0.05)           # window seen through the breezeway [sv_main_zoom]
                pane(K, w, rng, "lo", ux(-19.3), ux(-17.3), 1.3, 2.6, 0.03)
            else:
                undercroft(K, w)
            long_face(K, w, n, storey, key + ("S" if facing_s else "N"), rng)
            if south == facing_s:                                       # wall vent beside the corner [seen hero 2025, sv_Nexit]
                with K.tinted(DARK):
                    w.box(K, "hi", SIL, ux(42.4 if south else -26.2) - 0.45, ux(42.4 if south else -26.2) + 0.45, 3.9, 4.9, 0, 0.05)
        else:
            east = w.n[0] > 0
            door = (-14.8 if south else 21.9) - w.a[1] if east else None
            porch = PORCH_D if (south and not east) else 0.0
            with K.tinted(RUST):
                foot(K, w, WHT, DROP, z=-0.25, u1=w.L - porch)
            end_face(K, w, n, storey, key + ("E" if east else "W"), rng, door, porch)
    ak.parapet(K, r, z_roof, PAR, SIL, SIL, ROOF)
    x1, y0 = max(p[0] for p in r), min(p[1] for p in r)
    with K.tinted(RUST):                                                # rust bay rises over the roof as a wedge, east ends [seen hero 2025, aerial 2026]
        sloped(K, x1 - 3.6, x1 + 0.06, y0 + 0.45, z_roof + PAR + 0.02, y0 + 6.0, wedge_top, z_roof + PAR - 0.12, WHT, tag="lo")
    for ax, ay, bx, by, h in GEAR["S" if south else "N"]:
        with K.tinted((0.85, 0.87, 0.9)):
            ak.prism(K, mk.rect((ax + bx) / 2, (ay + by) / 2, bx - ax, by - ay), z_roof, z_roof + h, SIL, SIL, tag="hi")


def build():
    K = ak.Kit()
    rng = random.Random(7)
    for ring, n, z_roof, wedge in SLABS:
        slab(K, ring, n, z_roof, wedge, rng, ring is SOUTH)
    for g in GRIDS:
        roof_grid(K, *g[:4], SLABS[0][2], *g[4:])
    passage(K)
    parts = {k: mk.ring(v["ring"]) for k, v in O["parts"].items()}
    link_pod(K, parts["link"], 4.0, 3.0, SILVER, GL, (16.4, -7.35), 0.8)
    link_pod(K, parts["pod"], 4.1, 2.8, DARK, GL, (-21.75,), 0.55)
    food_hub(K, mk.ring(parts["pod"]))
    ak.prism(K, mk.rect(-9.0, 3.0, 1.6, 6.0), 4.3, 5.4, SIL, SIL, tag="hi")      # link roof unit
    ak.prism(K, mk.rect(3.0, 13.4, 3.6, 4.0), 4.3, 7.7, SIL, SIL, tag="hi")      # tall roof box on the link bump [lidar 7.7]
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Crowsnest Hall",
                  storeys="north 11, south 7, link/pod 1")


if __name__ == "__main__":
    main()
