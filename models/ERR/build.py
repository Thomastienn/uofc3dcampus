"""ERR (Energy Resources Research Building) exterior on archkit (models/_tools/REMODEL.md).
OSM way/23647426 (ODbL). Frame: metres, origin = OSM ring centroid, z = 0 = ground at the N
stair porch (LiDAR ground: N, S and E sides 0.8 m over its datum; the W forecourt about 0.8 m lower, hidden).
Sources: [lidar] NRCan HRDEM 1 m DSM 2020; [air <year>] City of Calgary / Pictometry orthophotos 2015-2026, whose lean
shows the walls of a different side each year; [kv107] KartaView 242940107 (May 2018) and [kv423] 190010423
(Jan 2018), W face of the N wing; [plan] floor 01; [inferred]. See refpack/REFS.md.
Shape: one 7 m high brick box with a deep precast fascia; low lobby block on the W; a stair porch on the N and S ends;
the upper floor of the core hangs over the W entrance [air 2017, plan].
Entrances (no OSM entrance node within 70 m): W main doors under the overhang, S wing E doors in the corner glazing,
E block service door, N and S stair porch doors."""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no committable photo exists (refs/SOURCES.md)
CAMERAS = {                      # one per entrance
    "ent_N": (((-0.5, 70.5, 1.7), (-1.3, 58.5, 1.6), 24.0), (1024, 640)),
    "ent_W": (((-24.5, -17.0, 1.7), (-13.0, -6.5, 2.6), 24.0), (1024, 640)),
    "ent_SE": (((29.0, -20.5, 1.7), (15.5, -16.6, 2.8), 26.0), (1024, 640)),
    "ent_E": (((39.0, -9.5, 1.7), (27.5, -6.3, 2.8), 24.0), (1024, 640)),
    "ent_S": (((15.0, -50.0, 1.7), (5.8, -43.6, 2.2), 26.0), (1024, 640)),
}
VIEWS = {                        # view-only photo viewpoints; both phones ~ 62 deg wide (f = 3186 px of 3840)
    "kv107": ak.sv_cam(-42, -10, 1.5, 7.5, 7.1, 37.4, (1280, 720)),       # KartaView 242940107, N wing W face
    "kv423": ak.sv_cam(-71, 41, 1.5, 93.4, 4.8, 37.4, (1280, 720)),       # KartaView 190010423, N wing W face, frontal
    "aer": (((46.0, 5.6, 178.0), (3.4, 5.6, 0.0), 58.0), (960, 768)),     # City aerial Sep 2026: from the E, W is up
    "se": (((62.0, -48.0, 26.0), (13.0, -10.0, 1.0), 32.0), (960, 600)),  # E faces and roof plant
    "sw": (((-46.0, -34.0, 16.0), (-10.0, -2.0, 2.0), 30.0), (960, 600)),  # forecourt, lobby, S wing W face
}
LO_MERGE = {"cf_trim_dark": "cf_roof_grey", "cf_rooftop_mech": "cf_roof_grey", "cf_glass_clear": "cf_roof_grey",
            "cf_mullion_silver": "cf_roof_grey"}

# -------------------------------------------------------------------- BUILD ----
BRICK, CREAM, GLASS, CLEAR, SILVER, ROOFM, DARK, MECH = (
    "cf_brick_buff", "cf_precast_cream", "cf_glass_dark", "cf_glass_clear", "cf_mullion_silver", "cf_roof_grey",
    "cf_trim_dark", "cf_rooftop_mech")
BRICK_T, BEIGE = (0.86, 0.68, 0.66), (0.94, 0.93, 0.95)     # orange-brown brick, warm grey precast [seen kv423, kv107]
PANEL_T, PLINTH_T = (0.50, 0.38, 0.30), (0.80, 0.82, 0.86)  # brown infill panel, concrete plinth [seen kv423]
TOP, ROOF = 5.4, 7.0             # brick to 5.4, precast fascia to the roof edge [seen kv423; lidar roof 7.8 over datum]
LOW, LOW_F = 3.4, 2.4            # lobby roof [lidar 4.2 over datum] and the underside of its 1 m fascia [seen kv242940105]
PORCH = 4.9                      # stair porches [lidar 5.8 S, 5.5 N over datum]
SILL, HEAD = 3.75, 1.7           # upper glass from SILL to TOP, brown panel below it down to HEAD, lower glass [seen kv423]
PITCH, WIN, FIN = 3.07, 1.5, 0.17   # bay, window slot, precast fin in its middle [seen kv423, air 2022-2026]
XB = -9.9                        # back wall of the covered W entrance [inferred: just E of vestibule 121A, plan]
N_WING = [52.2 - PITCH * k for k in range(14)]              # y of the fins, W and E face [air 2017, 2019, 2022, 2025]
S_WING = [-40.05 + PITCH * k for k in range(8)]             # y, W and E face [air 2017, 2019, 2022, 2025]
E_BLOCK = [5.25, 2.18, -0.89, -3.96]                        # y, E face [air 2022, 2025, 2026]
CORE_W = [-12.25 + PITCH * k for k in range(6)]             # y, upper floor only [air 2017]
E_DOOR = -7.0                    # y of the service door under a single upper window [air 2025, 2026]
MAIN = mk.ring([(-13.6, 6.92), (-13.43, -14.15), (-4.92, -14.22), (-4.8, -17.3), (-5.89, -17.3), (-5.86, -41.44),
                (15.33, -41.45), (15.48, -14.25), (27.44, -14.24), (27.48, 6.74), (7.89, 6.97), (7.72, 10.01),
                (9.28, 10.05), (9.3, 55.39), (-12.03, 55.49), (-11.99, 10.03), (-9.12, 10.0), (-8.87, 6.9)])   # OSM
LOBBY = mk.ring([(-13.6, 6.92), (-19.53, 6.94), (-19.53, -5.09), (-13.51, -5.2)])                             # OSM
PORCH_N = mk.ring([(0.19, 55.44), (0.19, 58.46), (-2.8, 58.5), (-2.99, 55.45)])                               # OSM
PORCH_S = mk.ring([(3.2, -41.44), (3.31, -44.53), (6.26, -44.5), (6.21, -41.45)])                             # OSM


def wall_at(ring, x, y):
    """The wall of the ring whose middle is nearest to (x, y)."""
    return min(ak.walls(ring), key=lambda w: (w.p(w.L / 2, 0, 0)[0] - x) ** 2 + (w.p(w.L / 2, 0, 0)[1] - y) ** 2)


def at_y(w, y):
    """u of a point at height y on the plan, for a wall that runs north-south."""
    return (y - w.a[1]) / w.t[1]


def slot(K, w, u, z0):
    """One window slot from z0 to the fascia: glass, brown panel, glass, with the precast fin in the middle."""
    a, b, d = u - WIN / 2, u + WIN / 2, 0.09
    parts = [(max(SILL, z0), TOP, GLASS)] + ([(HEAD, SILL, CREAM), (0.25, HEAD, GLASS)] if z0 < HEAD else [])
    for lo, hi, m in parts:
        with K.tinted(PANEL_T if m == CREAM else (1, 1, 1)):
            w.quad(K, "md", m, a, b, lo, hi, -d)
        with K.tinted(PANEL_T if m == CREAM else (0.30, 0.31, 0.32)):       # lo has 3 materials: dark roof grey reads as glass
            w.quad(K, "lo_only", CREAM if m == CREAM else ROOFM, a, b, lo, hi)
    bottom = parts[-1][0]
    if bottom == SILL:
        z0 = SILL                                                            # upper window only: brick below it
    with K.tinted(BRICK_T):
        for e, back in ((a, 1), (b, -1)):
            K.face("md", BRICK, [w.p(e, 0, bottom), w.p(e, -d, bottom), w.p(e, -d, TOP), w.p(e, 0, TOP)],
                   (w.t[0] * back, w.t[1] * back, 0))
        K.face("md", BRICK, [w.p(a, 0, bottom), w.p(b, 0, bottom), w.p(b, -d, bottom), w.p(a, -d, bottom)], (0, 0, 1))
    for z in [z for z in (SILL, HEAD) if z > bottom]:                        # dark transoms [seen kv423]
        w.box(K, "hi", DARK, a + 0.01, b - 0.01, z - 0.04, z + 0.04, -d, -d + 0.05)
    for e in (a + 0.03, b - 0.03):                                           # dark frame edges
        w.quad(K, "hi", DARK, e - 0.02, e + 0.02, bottom, TOP, -d + 0.03)
    with K.tinted(BEIGE):
        w.quad(K, "lo_only", CREAM, u - FIN / 2, u + FIN / 2, bottom, TOP, 0.03)
        w.box(K, "md", CREAM, u - FIN / 2, u + FIN / 2, bottom - 0.05, TOP + 0.12, -d, 0.1)
    with K.tinted((0.6, 0.6, 0.6)):
        w.quad(K, "hi", CREAM, u - 0.012, u + 0.012, TOP + 0.12, ROOF - 0.1, 0.08)     # fascia panel joint [seen kv423]


def facade(K, w, us=(), z0=0.0, holes=()):
    """Brick wall with full-height window slots centred at `us`, plinth and precast fascia. holes: (u0, u1, z0, z1) left empty."""
    cuts = sorted([(u - WIN / 2, u + WIN / 2, 0.25 if z0 < HEAD else SILL, TOP) for u in us] + list(holes))
    x = 0.0
    with K.tinted(BRICK_T):
        for a, b, lo, hi in cuts:
            w.quad(K, "lo", BRICK, x, a, z0, TOP)
            if lo > z0:
                w.quad(K, "lo", BRICK, a, b, z0, lo)
            if hi < TOP:
                w.quad(K, "lo", BRICK, a, b, hi, TOP)
            x = b
        w.quad(K, "lo", BRICK, x, w.L, z0, TOP)
    for u in us:
        slot(K, w, u, z0)
    with K.tinted(BEIGE):
        w.quad(K, "lo_only", CREAM, 0, w.L, TOP, ROOF)
        w.box(K, "md", CREAM, 0, w.L + 0.07, TOP, ROOF, 0, 0.07)
    if z0 == 0:
        plinth(K, w, holes)


def plinth(K, w, holes=()):
    x = 0.0
    with K.tinted(PLINTH_T):
        for a, b, lo, _ in sorted(h for h in holes if h[2] < 0.25) + [(w.L, 0, 0, 0)]:
            w.box(K, "hi", CREAM, x, a, 0, 0.25, 0, 0.03)
            x = b


def low_block(K, ring, skip, top, fascia, holes=None):
    """One lower volume: brick walls (skip = the wall inside the main block), light fascia, roof with a thin dark edge."""
    for w in ak.walls(ring):
        if w.p(w.L / 2, 0, 0) == skip.p(skip.L / 2, 0, 0):
            continue
        hs = (holes or {}).get((round(w.n[0]), round(w.n[1])), [])
        x = 0.0
        with K.tinted(BRICK_T):
            for a, b, lo, hi in hs:
                w.quad(K, "lo", BRICK, x, a, 0, top - fascia)
                w.quad(K, "lo", BRICK, a, b, hi, top - fascia)
                x = b
            w.quad(K, "lo", BRICK, x, w.L, 0, top - fascia)
        with K.tinted(BEIGE):
            w.quad(K, "lo_only", CREAM, 0, w.L, top - fascia, top)
            w.box(K, "md", CREAM, 0, w.L + 0.05, top - fascia, top, 0, 0.05)
        plinth(K, w, hs)
    ak.parapet(K, ring, top - 0.08, 0.08, DARK, DARK, ROOFM, t=0.15, lip=0.08)


def leaf(K, w, u, width, z=0.05, mat=SILVER, tint=(0.8, 0.8, 0.8)):
    """Solid service door in the empty hole u +- width / 2: ak.entrance with opaque leaves."""
    ak.entrance(K, w, u - width / 2, u + width / 2, z=z, doors=1 if width < 1.3 else 2, leaf=0.85, head=2.15, top=2.3,
                recess=0.12, glass=(mat, tint), frame=DARK, wall=CREAM, stone=CREAM)


def covered_entrance(K, w):
    """W entrance: the ground floor steps back 3.7 m under the upper floor, S of the lobby [air 2017: upper windows end at a
    light band at half height, no wall below it; plan: vestibule 121A opens S]. Depth and back wall [inferred]."""
    y0, y1, xs = -5.2, -14.0, w.p(at_y(w, -14.0), 0, 0)[0]
    u0, u1 = at_y(w, y0), w.L
    with K.tinted(BEIGE):
        w.box(K, "lo", CREAM, u0, u1, LOW_F, LOW, -0.3, 0.05)
        K.poly("lo", CREAM, [(-13.55, y0), (XB, y0), (XB, y1), (-13.4, y1)][::-1], LOW_F + 0.2, up=False)
    side = ak.Wall((-13.51, y0), (XB, y0))                                   # faces S, holds the main doors
    back = ak.Wall((XB, y0), (XB, y1))                                       # faces W
    end = ak.Wall((XB, y1), (xs, y1))                                        # inside of the S wall, faces N
    a, b, top = 0.35, 3.35, LOW_F + 0.2
    with K.tinted(BRICK_T):
        for v, spans in ((side, ((0, a), (b, side.L))), (back, ((0, back.L),)), (end, ((0, end.L),))):
            for p, q in spans:
                v.quad(K, "lo", BRICK, p, q, 0, top)
        K.face("lo", BRICK, [w.p(at_y(w, y1), 0, 0), w.p(u1, 0, 0), w.p(u1, 0, LOW_F), w.p(at_y(w, y1), 0, LOW_F)], (*w.n, 0))
    with K.tinted(PLINTH_T):
        K.poly("lo", CREAM, [(-13.45, y1), (XB, y1), (XB, y0), (-13.51, y0)], 0.03)
    ak.entrance(K, side, a, b, z=0.05, doors=2, leaf=0.95, head=2.15, top=top, recess=0.1, glass=CLEAR, frame=SILVER,
                wall=CREAM, stone=CREAM, opener=(b + 0.15, 0.6))


def corner_glazing(K, w, u0, u1):
    """S wing E face, first bay S of the E block: glazed over its full height, a fin above the doors, a path to the parking
    [air 2022, 2025, 2026]; door leaves [inferred]."""
    um, z = (u0 + u1) / 2, 2.75
    ak.curtain(K, w, z, TOP, CLEAR, SILVER, u0=u0, u1=u1, mullion=(u1 - u0) / 2, transoms=[SILL])
    with K.tinted(BEIGE):
        w.box(K, "md", CREAM, um - FIN / 2, um + FIN / 2, z, TOP + 0.12, 0.07, 0.2)
    ak.entrance(K, w, u0, u1, z=0.05, doors=2, leaf=0.95, head=2.15, top=z, recess=0.25, glass=CLEAR, frame=SILVER,
                wall=CREAM, stone=CREAM)


def rooftop(K):
    """Plant and vents [air 2026, heights from their shadows; penthouse top lidar 10.1 over datum]."""
    house = mk.ring([(14.0, 0.3), (16.7, 0.3), (16.6, -12.9), (11.1, -12.9), (11.1, -11.4), (13.7, -8.8)])
    with K.tinted((0.80, 0.78, 0.72)):
        ak.prism(K, house, ROOF, 9.3, MECH, None)
    with K.tinted((1.0, 0.97, 0.88)):
        K.poly("lo", MECH, house, 9.3)
    ak.prism(K, mk.ring(mk.rect(12.3, -3.7, 1.9, 6.8)), ROOF + 0.3, 8.6, MECH, MECH, tag="md")     # 3-fan condenser
    for y in (-1.5, -3.8, -6.1):
        ak.cylinder(K, (12.3, y), 0.78, 8.6, 8.72, DARK, DARK, n=12, tag="hi")
    with K.tinted((0.72, 0.73, 0.73)):
        for x, y, dx, dy, z in ((4.75, -7.4, 0.85, 5.7, 0.55), (18.9, -10.6, 0.75, 5.0, 0.7), (20.9, -10.6, 0.75, 5.0, 0.7)):
            ak.prism(K, mk.ring(mk.rect(x, y, dx, dy)), ROOF + 0.12, ROOF + 0.12 + z, MECH, MECH, tag="hi")   # ducts
    for x in (17.5, 22.1):
        ak.prism(K, mk.ring(mk.rect(x, -10.4, 0.18, 7.0)), ROOF + 0.25, ROOF + 0.45, DARK, DARK, tag="hi")    # steel dunnage
    for x, y, d, z in ((21.6, 0.5, 0.9, 0.9), (23.7, 1.1, 0.7, 0.45), (23.7, -0.3, 0.7, 0.45), (26.2, -9.2, 1.0, 0.7), (6.0, -1.3, 1.0, 0.6),
                       (23.7, 3.9, 0.45, 0.4)):
        ak.prism(K, mk.ring(mk.rect(x, y, d, d)), ROOF, ROOF + z, MECH, MECH, tag="hi")
    ak.cylinder(K, (8.8, -2.6), 0.18, ROOF, 10.4, DARK, DARK, n=8, tag="hi")                       # tall stack, wide cap
    ak.cylinder(K, (8.8, -2.6), 0.5, 10.4, 10.7, DARK, DARK, n=10, tag="hi")
    for x, y in ((-9.2, 52.3), (-3.2, 52.6), (-5.5, 50.7), (-5.5, 49.4), (1.2, 49.9), (1.8, 46.3), (1.8, 45.2), (-3.4, 32.2), (-4.3, 26.7),
                 (-3.3, 26.7), (-5.7, 16.8), (-5.8, 15.3), (3.4, -0.3), (11.6, 2.2)):
        ak.cylinder(K, (x, y), 0.22, ROOF, ROOF + 0.45, MECH, None, n=8, tag="hi")                 # turbine vents
        ak.cylinder(K, (x, y), 0.42, ROOF + 0.45, ROOF + 0.85, CREAM, CREAM, n=8, tag="hi")
    for x0, x1, y in ((-12.0, 9.2, 10.1), (-4.8, 15.3, -17.6)):                                    # roof joints over the wing walls
        ak.prism(K, mk.ring(mk.rect((x0 + x1) / 2, y, x1 - x0 - 0.8, 0.16)), ROOF, ROOF + 0.12, DARK, DARK, tag="hi")


def build():
    K = ak.Kit()
    K.tint[ROOFM] = (1.0, 0.98, 0.94)                                        # neutral grey membrane [air 2026]
    core_w = wall_at(MAIN, -13.5, -3.6)
    nw_w, nw_e = wall_at(MAIN, -12.0, 32.8), wall_at(MAIN, 9.3, 32.7)
    sw_w, sw_e = wall_at(MAIN, -5.9, -29.4), wall_at(MAIN, 15.4, -27.9)
    eb = wall_at(MAIN, 27.5, -3.8)
    fins = {nw_w.a: N_WING, nw_e.a: N_WING, sw_w.a: S_WING, sw_e.a: S_WING, eb.a: E_BLOCK}
    glazed = (at_y(sw_e, -17.2), at_y(sw_e, -14.4))
    door = at_y(eb, E_DOOR)
    for w in ak.walls(MAIN):
        us = [at_y(w, y) for y in fins.get(w.a, ())]
        if w.a == core_w.a:                                       # upper floor over the lobby and the covered entrance
            facade(K, w, [at_y(w, y) for y in CORE_W], z0=LOW - 0.05)
            covered_entrance(K, w)
        elif w.a == sw_e.a:
            facade(K, w, us, holes=[(*glazed, 0, TOP)])
            corner_glazing(K, w, *glazed)
        elif w.a == eb.a:
            facade(K, w, us, holes=[(door - 0.95, door + 0.95, 0, TOP)])
            with K.tinted(BRICK_T):
                w.quad(K, "lo", BRICK, door - 0.95, door + 0.95, 2.3, SILL)
                for a, b in ((door - 0.95, door - WIN / 2), (door + WIN / 2, door + 0.95)):
                    w.quad(K, "lo", BRICK, a, b, SILL, TOP)
            slot(K, w, door, SILL)
            leaf(K, w, door, 1.9)
            ak.canopy(K, w, door - 1.05, door + 1.05, 2.75, 0.8, DARK, thick=0.15)                 # [air 2025: thin frame over the door]
        else:
            facade(K, w, us)
    ak.parapet(K, MAIN, ROOF - 0.1, 0.1, DARK, DARK, ROOFM, t=0.2, lip=0.11)

    glass_u = (3.45, 5.95)                                                   # S face of the lobby [seen kv242940105, dark from x -16.1 on]
    low_block(K, LOBBY, wall_at(LOBBY, -13.55, 0.9), LOW, LOW - LOW_F, {(0, -1): [(*glass_u, 0, LOW_F - 0.05)]})
    lob = wall_at(LOBBY, -16.5, -5.15)
    ak.curtain(K, lob, 0, LOW_F - 0.05, CLEAR, SILVER, u0=glass_u[0], u1=glass_u[1], mullion=1.25, transoms=[2.0])
    north, south = wall_at(PORCH_N, -1.3, 58.5), wall_at(PORCH_S, 6.2, -43.0)
    un, ue = north.L / 2, 0.85                                               # S porch: white door on its E face [air 2025, 2026]
    low_block(K, PORCH_N, wall_at(PORCH_N, -1.4, 55.4), PORCH, 0.25, {(0, 1): [(un - 0.95, un + 0.95, 0, 2.3)]})
    low_block(K, PORCH_S, wall_at(PORCH_S, 4.7, -41.4), PORCH, 0.25, {(1, 0): [(ue - 0.55, ue + 0.55, 0, 2.3)]})
    leaf(K, north, un, 1.9)                                                  # N porch door [inferred, kept from the old model]
    leaf(K, south, ue, 1.1, tint=(1, 1, 1))
    rooftop(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Energy Resources Research Building", storeys=2,
                  notes="Heights from LiDAR (HRDEM 2020); facades from KartaView photos of the N wing W face (2018) and the walls "
                        "seen in City orthophotos 2017-2026; N and S end walls blank as the N one in 2017. Depth of the covered W "
                        "entrance and all door leaves inferred.")


if __name__ == "__main__":
    main()
