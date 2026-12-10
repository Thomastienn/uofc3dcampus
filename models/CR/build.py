"""CR (Crowsnest Hall) on the archkit pipeline (models/_tools/REMODEL.md). Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CR/build.py")["main"]()
z = 0 is the ground floor (south passage floor), about 0.3 m above the LiDAR ground datum.
Entrances (OSM entrance nodes, positions from osm_paths.json / osm_doors.py; no node ids, Overpass blocked):
  main   S passage back wall, door pair at x -21.9..-19.9, dark red-brown leaves and wall [seen sv Jul 2026] + ramp and steps (way/990215701)
  exit W passage back wall, x -22.9..-21.8, node (-23.0, -17.2) exit [inferred: snaps into the passage]
  E1     S slab east end, node (43.8, -14.8) access=private [seen end door, UCalgary hero]
  E2     N slab east end, node (36.7, 21.9) access=private [inferred: same door as E1]
  N exit N slab north face, node (-24.0, 30.5) exit, in the back wall of the open column undercroft [seen sv Jul 2026: undercroft; door too small to see, look inferred]
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402


from footing import drop_fn, foot  # noqa: E402  exposed foundation down to the drawn ground [lidar]

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
DROP = drop_fn(O["centroid_latlon"])
REFS = 1                         # refs/ref1_cr_s.jpg (KartaView, CC BY-SA)
LO_MERGE = {"cf_metal_white": "cf_metal_silver", "cf_glass_green": "cf_glass_blue",
            "cf_concrete_grey": "cf_roof_grey", "cf_mullion_black": "cf_glass_blue"}

SIL, WHT, GDK, GGR, CON, ROOF, MUL = ("cf_metal_silver", "cf_metal_white", "cf_glass_blue", "cf_glass_green",
                                      "cf_concrete_grey", "cf_roof_grey", "cf_mullion_black")

# -------------------------------------------------------------------- BUILD ----
G, PAR = 4.0, 1.0
# slabs: simplified from OSM building:parts way/1327696207 (11 levels, 40 m) and way/1327696217 (7 levels, 25 m)
NORTH = [(-29.0, 16.35), (36.7, 16.45), (36.7, 30.75), (-28.9, 30.7)]
SOUTH = [(-22.85, -21.8), (43.65, -21.9), (43.7, -7.4), (-22.7, -7.35)]
# roof deck above z = 0 [lidar 2020, datum shifted 0.3 m]: north 32.6, south 21.4; east bays to 35.4 / 24.2
SLABS = ((NORTH, 10, 32.6, 35.4), (SOUTH, 6, 21.4, 24.2))      # ring, window storeys above G, roof z, bay top
PORCH_W, PORCH_D = 8.45, 5.0                                     # open passage at the south slab SW corner [depth inferred]
RAMP = (-21.6, -19.4, -42.0, -21.84)                             # x0, x1, foot y, head y [position seen; size inferred]
RAMP_FOOT = -0.97                                                # [lidar ground at the foot, vs floor]
STEPS = (-24.9, -23.2, -26.5, -22.9)                             # OSM way/990215701

RUST = (0.58, 0.25, 0.17)       # red-orange base [seen]
ACCENT = (0.52, 0.28, 0.20)     # orange-brown window bands [seen]
ORANGE = (0.88, 0.36, 0.11)     # orange end bay [seen]
TAN = (0.77, 0.68, 0.53)        # tan end volume [seen]
BUTTER = (0.90, 0.82, 0.52)     # window column spandrels [seen]
LIGHT = (0.86, 0.87, 0.88)
DOOR = (0.36, 0.14, 0.10)     # dark red-brown leaves and back wall [seen sv Jul 2026]
DOOR_WALL = (0.45, 0.20, 0.14)  # passage back wall, dark red-brown [seen sv Jul 2026]
DARK = (0.34, 0.36, 0.38)
SILVER = (0.84, 0.86, 0.9)     # silver panels [seen]

# accent bands {storey: [(first bay, bays)]}, read off refs/ref1_cr_s.jpg (south slab, south face)
SEEN = {6: [(0, 3)], 5: [(0, 6)], 4: [(8, 4), (15, 2)], 3: [(0, 3)], 2: [(0, 1), (5, 4), (12, 5)]}
# the other long faces [inferred: same kit of 2-5 bay bands, shifted]
OTHER = {10: [(1, 4), (12, 3)], 9: [(7, 2)], 8: [(2, 5), (14, 4)], 6: [(9, 3)], 5: [(0, 3), (13, 5)],
         3: [(5, 4)], 2: [(0, 2), (11, 4)]}

# hand-placed to the committed photo (KartaView GPS 24 m E, 72 m S of the origin)
CAMERAS = {
    "ref1_cr_s": (((24.0, -72.0, 2.4), (2.0, -22.0, 16.0), 31.0), (768, 576)),
    "ent_s": (((-20.0, -31.0, 1.7), (-20.4, -17.0, 1.6), 24.0), (1024, 640)),
    "ent_e1": (((53.0, -14.0, 1.7), (43.7, -14.8, 1.6), 24.0), (1024, 640)),
    "ent_e2": (((46.5, 20.0, 1.7), (36.7, 21.9, 1.6), 24.0), (1024, 640)),
    "ent_n": (((-20.0, 41.0, 1.7), (-24.0, 30.7, 1.6), 24.0), (1024, 640)),
    "ent_w": (((-33.0, -25.0, 1.7), (-22.5, -19.0, 1.6), 24.0), (1024, 640)),
}
# view-only Street View cameras (pano P2 on the ramp, Jul 2026): model x,y from the pano lat/lon, z = ground + 2.5
VIEWS = {"sv_main_zoom": ak.sv_cam(-20.0, -39.0, 1.7, 0, 0, 45, (1024, 462)),
         "sv_main_ramp": ak.sv_cam(-20.0, -39.0, 1.7, 0, 0, 80, (1024, 462))}


def sunk(x, y, margin=0.1):
    """z of the ground at (x, y) where it lies below the z = 0 floor, else 0 [lidar]."""
    d = DROP(x, y)
    return -(d + margin) if d > 0.03 else 0.0


def segs(spans, L):
    """Alternate band / panel segments along u: spans = [(ua, ub)] bands -> [(ua, ub, is_band)]."""
    out, u = [], 0.0
    for a, b in sorted(spans):
        a, b = max(a, u), min(b, L)
        if a > u + 0.01:
            out.append((u, a, False))
        if b > a:
            out.append((a, b, True))
            u = b
    if u < L - 0.01:
        out.append((u, L, False))
    return out


def window_glass(rng):
    return GGR if rng.random() < 0.45 else GDK


def tinted_wall(K, w, z0, z1, ops, tint, mat, u0, u1, depth=0.1):
    with K.tinted(tint):
        ak.punched(K, w, z0, z1, mat, ops, GDK, depth=depth, u0=u0, u1=u1, sill=CON)
    if tint != SILVER:                                   # glass quad in front of the tint-darkened one
        for a, b, za, zb, gm in ops:
            w.quad(K, "md", gm, a, b, za, zb, -depth + 0.01)


def ground(K, w, ranges, glaze, hole=None):
    """Rust ground storey; glazing groups (3.8 m, centre bar) at `glaze` centres. hole: (u0, u1) left empty."""
    spans = []
    for a, b in ranges:
        if hole and a < hole[1] and b > hole[0]:
            if hole[0] > a:
                spans.append((a, hole[0]))
            if hole[1] < b:
                spans.append((hole[1], b))
        else:
            spans.append((a, b))
    for a, b in spans:
        ops = [(c - 1.9, c + 1.9, 0.5, 3.4, GGR) for c in glaze if c - 1.9 >= a and c + 1.9 <= b]
        with K.tinted(RUST):
            ak.punched(K, w, -0.25, G, WHT, ops, GGR, depth=0.12, mullion=1.9, frame=MUL, u0=a, u1=b)
    if hole:
        with K.tinted(RUST):
            w.quad(K, "lo", WHT, hole[0], hole[1], 3.0, G)


def undercroft(K, w, uc, depth=3.0):
    """Open column undercroft under a long face: columns every ~5 m, recessed rust wall, concrete soffit and
    floor, one exit door at u=uc [columns, parking and open ground storey seen sv Jul 2026; spacing estimated]."""
    L = w.L
    pts = [w.p(u, o, 0)[:2] for u, o in ((0, 0), (L, 0), (L, -depth), (0, -depth))]
    K.face("hi", CON, [(x, y, sunk(x, y)) for x, y in pts], (0, 0, 1))       # floor follows the sloping ground [lidar]
    K.poly("lo", CON, pts, G, up=False)
    n = round(L / 5.0)
    for i in range(n + 1):
        x, y = w.p(i * L / n, 0.4, 0)[:2]
        ak.prism(K, ak.circle((x, y), 0.25, 8), sunk(x, y), G, CON, tag="hi")
    back = ak.Wall(w.p(0, -depth, 0)[:2], w.p(L, -depth, 0)[:2])
    with K.tinted(RUST):
        foot(K, back, WHT, DROP)
        for a, b in ((0.0, uc - 0.6), (uc + 0.55, L)):
            back.quad(K, "lo", WHT, a, b, 0.0, G)
        back.quad(K, "lo", WHT, uc - 0.6, uc + 0.55, 3.0, G)
    ak.entrance(K, back, uc - 0.6, uc + 0.55, z=0.0, doors=1, leaf=0.9, head=2.4, top=3.0, recess=0.2,
                glass=SIL, frame=MUL, wall=(WHT, RUST), stone=CON)


def long_face(K, w, n, storey, bands, rng, ranges=None, hole=None, open_ground=False):
    """Silver panel face: ground storey, n window rows, accent bands as separate wall runs [seen / inferred]."""
    L = w.L
    cols = ak.spaced(L, 1.5, 3.45, 0.5)
    if not open_ground:
        ground(K, w, ranges or [(0.0, L)], [(a + b) / 2 for a, b in cols[1::3]], hole)
    for s in range(1, n + 1):
        z0 = G + (s - 1) * storey
        z1 = z0 + storey + (PAR if s == n else 0)
        spans = [(cols[f][0] - 1.0 - 0.1, cols[f + c - 1][1] + 1.0 + 0.1)
                 for f, c in bands.get(s, []) if f + c <= len(cols)]
        for ua, ub, band in segs(spans, L):
            ops = [(a, b, z0 + 0.75, z0 + 2.4, window_glass(rng)) for a, b in cols if ua <= (a + b) / 2 < ub]
            tinted_wall(K, w, z0, z1, ops, ACCENT if band else SILVER, WHT if band else SIL, ua, ub)


def entrance_door(K, w, u0, u1, doors, leaf, glass, wall=(WHT, RUST), **kw):
    ak.entrance(K, w, u0, u1, z=0.0, doors=doors, leaf=leaf, head=2.4, top=3.0, recess=0.25, glass=glass,
                frame=MUL, wall=wall, stone=CON, **kw)


def end_face(K, w, n, storey, east, rng, porch=0.0, door=None):
    """Slab end: orange bay on the south part, butter window column, tan volume with orange boxes
    [seen on both east ends; west ends inferred from the satellite red strip]."""
    L = w.L
    u = (lambda f: f * L) if east else (lambda f: (1 - f) * L)      # f: 0 at the south corner
    ground(K, w, [(0.0, L - porch)], [], door and (door - 1.0, door + 1.0))
    if door:
        entrance_door(K, w, door - 1.0, door + 1.0, 2, 0.9, GDK, wall=(WHT, RUST))
    top = G + n * storey + PAR
    cuts = ((0.0, 0.04, LIGHT, SIL), (0.04, 0.42, ORANGE, WHT), (0.42, 0.56, BUTTER, WHT), (0.56, 1.0, TAN, SIL))
    wins = ((0.20, 0.5), (0.49, 1.4), (0.76, 0.45))
    for fa, fb, tint, mat in cuts:
        ua, ub = sorted((u(fa), u(fb)))
        ops = []
        for s in range(1, n + 1):
            z = G + (s - 1) * storey
            ops += [(u(f) - wd / 2, u(f) + wd / 2, z + 0.7, z + 2.4, GDK) for f, wd in wins if fa <= f < fb]
        tinted_wall(K, w, G, top, ops, tint, mat, ua, ub)
    if east:
        for s in (2, 3, n):
            z = G + (s - 1) * storey + 0.7
            with K.tinted(ORANGE):
                w.box(K, "md", WHT, *sorted((u(0.86), u(0.99))), z - 0.2, z + 2.0, 0.0, 0.35)


def column(K, x, y, z0, z1, r=0.25):
    ak.prism(K, ak.circle((x, y), r, 8), z0, z1, CON, tag="md")


def sloped(K, x0, x1, ya, za, yb, zb, bottom, mat, tag="hi"):
    """Block whose top slopes from za (at ya) to zb (at yb); sides down to `bottom`."""
    top = [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)]
    K.face(tag, mat, top, (0, 0, 1))
    for a, b, n in ((0, 1, (0, -1, 0)), (1, 2, (1, 0, 0)), (2, 3, (0, 1, 0)), (3, 0, (-1, 0, 0))):
        p, q = top[a], top[b]
        K.face(tag, mat, [(p[0], p[1], bottom), (q[0], q[1], bottom), q, p], n)


def passage(K):
    """Open ground passage at the south slab's SW corner: columns, concrete floor and soffit, brown back
    wall with the main door and a west exit, glazed east of the middle column [seen Look Around]; railed ramp
    and steps in front."""
    x0, y0 = SOUTH[0]
    x1, y1 = x0 + PORCH_W, y0 + PORCH_D
    floor = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    K.face("md", CON, [(x, y, sunk(x, y)) for x, y in floor], (0, 0, 1))   # floor follows the sloping ground [lidar]
    K.poly("lo", CON, floor, G, up=False)
    for cx in (x0 + 0.4, x0 + 4.3):                                   # two round front columns [seen sv Jul 2026]
        column(K, cx, y0 + 0.4, sunk(cx, y0 + 0.4), G)
    back = ak.Wall((x0, y1), (x1, y1))                                # faces south into the passage
    with K.tinted(DOOR_WALL):
        foot(K, back, WHT, DROP)
        back.quad(K, "lo", WHT, 0.0, 0.1, 0.0, G)
        back.quad(K, "lo", WHT, 1.2, 1.4, 0.0, G)
        back.quad(K, "lo", WHT, 3.4, 4.3, 0.0, G)
        back.quad(K, "lo", WHT, 0.1, 3.4, 3.0, G)
    ak.curtain(K, back, 0.0, G, GGR, MUL, u0=4.3, mullion=1.4)
    side = ak.Wall((x1, y1), (x1, y0))                                # east return, glazed [seen]
    ak.curtain(K, side, 0.0, G, GGR, MUL, mullion=1.4)
    entrance_door(K, back, 1.4, 3.4, 2, 0.9, (WHT, DOOR), opener=(3.1, 0.6))   # dark red-brown pair [seen sv Jul 2026]
    ak.entrance(K, back, 0.1, 1.2, z=0.0, doors=1, leaf=0.9, head=2.4, top=3.0, recess=0.2, glass=SIL,
                frame=MUL, wall=(WHT, RUST), stone=CON)                 # west exit, opaque leaf
    # ramp up from Collegiate Blvd with top and bottom rail both sides [seen]
    rx0, rx1, ya, yb = RAMP
    sloped(K, rx0, rx1, ya, RAMP_FOOT, yb, 0.0, RAMP_FOOT - 0.4, CON)
    slope = lambda y: RAMP_FOOT * (yb - y) / (yb - ya)
    for x in (rx0 + 0.06, rx1 - 0.06):
        for h in (1.0, 0.2):
            ak.rod(K, "hi", MUL, (x, ya, RAMP_FOOT + h), (x, yb, h), 0.03)
        for k in range(0, 11):
            y = ya + (yb - ya) * k / 10
            ak.rod(K, "hi", MUL, (x, y, slope(y)), (x, y, slope(y) + 1.0), 0.025)
    # steps and landing west of the ramp (OSM way/990215701)
    sx0, sx1, sa, sb = STEPS
    low = RAMP_FOOT * 0.5
    for i in range(2):
        z = low * (1 - (i + 1) / 2)
        y = sa + (sb - sa) * i / 2
        ak.prism(K, mk.rect((sx0 + sx1) / 2, y + (sb - sa) / 4, sx1 - sx0 - 0.04 * i, (sb - sa) / 2), low - 0.3, z, CON, CON, tag="hi")
    ak.prism(K, [(sx0, sb), (x0, sb), (x0, y0 + 3.0), (sx0, y0 + 3.0)], low - 0.3, 0.0, CON, CON, tag="hi")


def link_pod(K, ring, z_roof, glass_h, panel, skip):
    """One-storey link / pod [OSM levels=1; heights lidar]; edges against a slab are skipped."""
    for w in ak.walls(ring):
        mx, my = w.p(w.L / 2, 0, 0)[:2]
        if w.n[1] != 0 and any(abs(my - s) < 0.4 for s in skip):
            continue
        with K.tinted(panel):
            foot(K, w, SIL, DROP, z=-0.25)                              # panel base down to the ground [lidar]
        ak.curtain(K, w, -0.25, glass_h, GGR, MUL, mullion=1.6)
        with K.tinted(panel):
            w.quad(K, "lo", SIL, 0, w.L, glass_h, z_roof + 0.3)
    ak.parapet(K, ring, z_roof, 0.3, SIL, SIL, ROOF, t=0.25)


def roof_gear(K, ring, z, mid, x_min, x1, handler_h):
    for cx, cy, w, d, h in ((4.0, mid, 32.0, 0.9, 0.7), (16.0, mid, 7.0, 4.0, handler_h),
                            (-6.0, mid + 0.6, 2.5, 2.5, 1.2), (x_min + 4.0, mid, 3.0, 5.0, 1.1),
                            (x1 - 8.0, mid - 3.5, 1.6, 1.6, 1.0)):
        with K.tinted((0.55, 0.57, 0.6)):
            ak.prism(K, mk.rect(cx, cy, w, d), z, z + h, SIL, SIL, tag="hi")


def slab(K, ring, n, z_roof, bay_top, rng, south):
    r = mk.ring(ring)
    storey = (z_roof - G) / n
    for w in ak.walls(r):
        mx = w.p(w.L / 2, 0, 0)[0]
        my = w.p(w.L / 2, 0, 0)[1]
        if abs(w.n[1]) > 0.5:                                           # long faces
            facing_s = w.n[1] < 0
            bands = SEEN if (south and facing_s) else OTHER
            ranges, hole = None, None
            if not south and facing_s:                                  # N slab south face: link at x -14.3..0.75
                a, b = sorted(((-14.3 - w.a[0]) / w.t[0], (0.75 - w.a[0]) / w.t[0]))
                ranges = [(0.0, a), (b, w.L)]
            if south and not facing_s:                                  # S slab north face: link x -14.2..-1.5
                a, b = sorted(((-14.2 - w.a[0]) / w.t[0], (-1.5 - w.a[0]) / w.t[0]))
                ranges = [(0.0, a), (b, w.L)]
            if south and facing_s:                                      # south face: passage first, pod x -14.4..-1.5
                a, b = (-14.4 - w.a[0]) / w.t[0], (-1.5 - w.a[0]) / w.t[0]
                ranges = [(PORCH_W, a), (b, w.L)]
            if not south and not facing_s:                              # N slab north face exit door x -24
                uc = (-24.0 - w.a[0]) / w.t[0]
                undercroft(K, w, uc)
            if south or facing_s:                                       # (the open undercroft has no ground wall)
                with K.tinted(RUST):
                    foot(K, w, WHT, DROP, z=-0.25)                      # rust ground storey down to the ground [lidar]
            long_face(K, w, n, storey, bands, rng, ranges, hole, open_ground=not south and not facing_s)
        else:
            east = w.n[0] > 0
            if east:
                node_y = -14.8 if south else 21.9
                door = node_y - w.a[1]
            else:
                door = None
            with K.tinted(RUST):
                foot(K, w, WHT, DROP, z=-0.25, u1=w.L - (PORCH_D if (south and not east) else 0.0))
            end_face(K, w, n, storey, east, rng, PORCH_D if (south and not east) else 0.0, door)
    ak.parapet(K, r, z_roof, PAR, SIL, SIL, ROOF)
    xs, ys = [p[0] for p in r], [p[1] for p in r]
    x1, y0, y1 = max(xs), min(ys), max(ys)
    cap = [(x1 - 3.6, y0), (x1, y0), (x1, y0 + 6.0), (x1 - 3.6, y0 + 6.0)]
    with K.tinted(ORANGE):                                              # orange east bay, seam roof [seen satellite]
        ak.prism(K, cap, z_roof + PAR, bay_top, WHT, WHT)
    roof_gear(K, r, z_roof, (y0 + y1) / 2, min(xs), x1, 3.4 if not south else 2.4)


def build():
    K = ak.Kit()
    rng = random.Random(7)
    for ring, n, z_roof, bay in SLABS:
        slab(K, ring, n, z_roof, bay, rng, ring is SOUTH)
    passage(K)
    parts = {k: mk.ring(v["ring"]) for k, v in O["parts"].items()}
    link_pod(K, parts["link"], 4.0, 3.0, SILVER, (16.4, -7.35))
    link_pod(K, parts["pod"], 4.1, 2.8, DARK, (-21.75,))
    ak.prism(K, mk.rect(-9.0, 3.0, 1.6, 6.0), 4.3, 5.4, SIL, SIL, tag="hi")      # link roof unit
    ak.prism(K, mk.rect(3.0, 13.4, 3.6, 4.0), 4.3, 7.7, SIL, SIL, tag="hi")      # tall roof box on the link bump [lidar 7.7]
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Crowsnest Hall",
                  storeys="north 11, south 7, link/pod 1")


if __name__ == "__main__":
    main()
