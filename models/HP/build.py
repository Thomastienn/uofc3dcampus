"""HP exterior (Central Heating and Cooling Plant) on archkit, library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/HP/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Heating Plant, 1966 + 1970/73 expansions; cogeneration addition, office strip and new green/red metal
cladding about 2010-11 (refpack/REFS.md). Footprint: OSM way/271935039 (ODbL), split into the tall N hall
and one low union ring along the roof joint seen on Esri imagery.
Heights [lidar] NRCan HRDEM 2020, datum = 10th pct ground (1107.05 m); z = 0 = datum + 0.15 (door floors,
ground reads +0.0..0.3 round the plant): tall roof 13.5, low roofs 9.7 (all of M, C, E strip, annex and S
hall; the old 11.5 / 7.6 / 4.5 / 9.0 guesses were wrong), stack top 24.6. City of Calgary 3D Buildings
(struct 1401348) gave 13.2-13.5 m for the N part.
OSM has no entrance node within 30 m of HP (osm_doors.py): doors are [seen sv <date>] (Street View, view only, see
refpack/REFS.md and refs/view_only/SHOTS.md) with positions approximate where noted, or [inferred]; no node ids.
Not seen anywhere (still [inferred]): W and S faces, annex walls, N face doors, roof plant footprints.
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
REFS = 1                         # committable reference photos in refs/

# Materials (8): panels are white metal tinted green/red/light grey
PAN, LOUV, CONC, GLASS, BLK, ROOF, MECH = ("cf_metal_white", "cf_ribbed_silver", "cf_concrete_board",
                                           "cf_glass_dark", "cf_mullion_black", "cf_roof_white", "cf_rooftop_mech")
GREEN = (0.27, 0.60, 0.45)       # mid green panels [seen hero]
GREEN_D = (0.20, 0.42, 0.30)     # darker green bands, cap [seen hero, ref1]
GREEN_H = (0.16, 0.30, 0.25)     # hall/office dark grey-green panels, overcast [seen sv Aug 2026 N, NE, office]
BLUE = (0.16, 0.30, 0.62)        # office accent piers [seen sv office_E_door Aug 2026]
PGREY = (0.62, 0.64, 0.66)       # office grey piers [seen sv Aug 2026]
NEAR_BLACK = (0.05, 0.06, 0.07)  # block round the office door [seen sv Aug 2026]
GREEN_T = (0.62, 0.82, 0.72)     # light green glazing tint, office bays and transom [seen sv Aug 2026]
STEEL = (0.74, 0.76, 0.78)       # galvanised stair [seen sv SE_stairs Jul 2026]
RED = (0.72, 0.12, 0.15)         # red panels and doors [seen hero]
LIGHT = (0.78, 0.80, 0.80)       # light grey panels [seen ref1]
GREY = (0.85, 0.85, 0.85)        # concrete base [seen ref1]
LO_MERGE = {LOUV: PAN, CONC: PAN, GLASS: BLK, MECH: ROOF}      # lo tier: 3 materials

TH, PH = 13.35, 0.6              # tall hall: top of parapet, parapet height [lidar]
TL, PL = 9.55, 0.5               # low blocks [lidar]
ZH, ZL = TH - PH, TL - PL

# Rings, CCW. HALL = N hall + cogen addition; LOW = old boiler hall, link, office strip, annex, S hall.
HALL = [(-31.0, 16.3), (20.11, 16.3), (20.1, 21.74), (19.26, 21.74), (19.25, 34.14), (-32.45, 34.09),
        (-32.44, 21.42), (-31.01, 21.42)]
LOW = [(-15.68, -37.05), (16.01, -37.01), (15.99, -14.54), (19.28, -14.54), (19.28, -5.49), (14.71, -5.74),
       (14.62, 16.3), (-31.0, 16.3), (-31.0, -6.84), (-11.99, -6.82), (-11.99, -13.6), (-15.68, -13.6)]
SR = [(-15.68, -37.05), (16.01, -37.01), (15.99, -13.6), (-15.68, -13.6)]   # S hall (ref1: overhanging upper part)
STACK = ((-34.3, 24.3), 2.8, 1.8, 24.45)                         # centre, base r, top r, top z [lidar x,y,h]
# Rooftop plant on the low roofs [lidar]: cx, cy, w, d, top z
UNITS = [(-5.0, 11.0, 12.0, 10.0, 11.6), (-14.5, 3.5, 7.0, 7.0, 13.0), (7.0, 9.0, 4.0, 4.0, 11.2),
         (0.0, 9.0, 3.0, 4.0, 11.2), (10.0, -5.5, 4.0, 5.0, 10.9), (-7.5, -7.0, 3.0, 2.0, 11.2),
         (7.5, -19.0, 5.0, 4.0, 11.0), (-1.0, -30.5, 6.0, 3.0, 10.9)]
STOREFRONT = (15.95, 20.8)         # glazed bays N of the door [seen sv office_E_door Aug 2026; width approximate]
BLOCK = (9.0, 13.45)             # near-black block S of the door [seen sv; extent approximate]
OFFICE_DOOR = (13.45, 15.95)     # u on the office E wall (y = -5.74 + u, about 7.7..10.2) [inferred from hero]


def region(x, y):
    """Facade style at a plan point of LOW."""
    if y < -13.6 and (x < 6.4 or y < -14.54):
        return "S"
    return "P" if x > 14.65 else "O" if x > 6.4 else "M"


def spans(w, others, h):
    """[(u0, u1, z0)] parts of wall w that show: z0 = height the neighbour rings in `others` hide."""
    n = max(1, round(w.L / 0.25))
    cuts = []
    for i in range(n):
        x, y, _ = w.p((i + 0.5) * w.L / n, 0.15, 0)
        z0 = max([hh for ring, hh in others if ak.inside((x, y), ring)], default=0.0)
        if z0 < h:
            if cuts and cuts[-1][2] == z0 and cuts[-1][1] == i:
                cuts[-1][1] = i + 1
            else:
                cuts.append([i, i + 1, z0])
    return [(a * w.L / n, b * w.L / n, z0) for a, b, z0 in cuts]


def clad(K, w, u0, u1, za, zb, tint, z0=0.0, holes=(), pz=0.0, pu=0.0, mat=PAN):
    """Flat panel cladding u0..u1 x za..zb (clipped above z0), none in the `holes` (a, b, top);
    joint lines every pz m (horizontal) and pu m (vertical) stand 2 cm out of it."""
    za = max(za, z0)
    if za >= zb - 1e-3:
        return
    hs = sorted((a, b, t) for a, b, t in holes if b > u0 and a < u1 and t > za)
    u = u0
    with K.tinted(tint):
        for a, b, t in hs:
            w.quad(K, "lo", mat, u, a, za, zb)
            if t < zb:
                w.quad(K, "lo", mat, a, b, t, zb)
            u = b
        w.quad(K, "lo", mat, u, u1, za, zb)

    def free(z):                                   # u spans of this row that are not in a hole
        out, c = [], u0
        for a, b, t in hs:
            if t > z:
                out.append((c, a))
                c = b
        return out + [(c, u1)]
    z = (int(za / pz) + 1) * pz if pz else zb
    while z < zb - 0.1:
        for a, b in free(z):
            if b - a > 0.2:
                w.box(K, "md", BLK, a, b, z, z + 0.03, 0, 0.02)
        z += pz
    if pu:
        for k in range(int(u0 / pu) + 1, int(u1 / pu) + 1):
            uj = k * pu
            if u0 + 0.1 < uj < u1 - 0.1 and not any(a - 0.05 < uj < b + 0.05 and t > za for a, b, t in hs):
                w.box(K, "md", BLK, uj - 0.015, uj + 0.015, za, zb, 0, 0.02)


# Full-height black glazed strip at the hall NE corner [seen sv hallE_long_N Aug 2026]: key = 2*n.x + n.y,
# (u0, u1) on that wall; E long face (key 2) near its N end, N face (key 1) from the corner.
NE_STRIP = {2: [(10.2, 12.4)], 1: [(0.0, 2.2)]}


def hall_wall(K, w, u0, u1, z0):
    """Base 0..6.6, grey vertical louvres 6.6..12.6, green cap [seen hero E face; louvre divider
    pitch 1.8 and blade pitch 0.3 inferred]. Red base on the cogen addition's long E face [seen hero],
    green elsewhere [inferred]."""
    east = w.n[0] > 0.5
    long_e = east and w.L > 10
    holes = [(3.0, 6.4, 3.6), (7.0, 8.2, 2.3)] if long_e else [(1.9, 3.2, 2.3)] if east else []
    strip = [(a, b, 99.0) for a, b in NE_STRIP.get(round(w.n[0]) * 2 + round(w.n[1]), [])]   # full-height glazing
    clad(K, w, u0, u1, 0, 6.6, RED if long_e else GREEN_H, z0, holes + strip, pz=1.2, pu=1.5)
    clad(K, w, u0, u1, 12.6, TH, GREEN_H, z0, strip, pz=1.2, pu=1.5)
    za = max(6.6, z0)
    if za < 12.6:
        grey = (0.62, 0.64, 0.63)
        clad(K, w, u0, u1, 6.6, 12.6, grey, z0, strip, mat=LOUV)
        free = lambda u: not any(a - 0.1 < u < b + 0.1 for a, b, _ in strip)
        ak.piers(K, w, [k * 1.8 for k in range(int(u0 / 1.8) + 1, int(u1 / 1.8) + 1) if u0 < k * 1.8 < u1
                        and free(k * 1.8)], 0.1, za, 12.6, 0.1, BLK)
        with K.tinted(grey):
            ak.piers(K, w, [u for u in (u0 + 0.15 + i * 0.3 for i in range(int((u1 - u0) / 0.3))) if free(u)],
                     0.08, za, 12.55, 0.05, LOUV, tag="hi")


def old_wall(K, w, u0, u1, z0, S=False, holes=()):
    """Re-clad old plant: concrete base, dark-green band, light panels, dark-green top band [seen ref1];
    M and C faces copy the S hall [inferred]. S hall base is the recessed concrete drawn in build()."""
    if not S:
        clad(K, w, u0, u1, 0, 4.2, GREY, z0, mat=CONC)
    clad(K, w, u0, u1, 4.2, 4.9, GREEN_D, z0)
    clad(K, w, u0, u1, 4.9, TL - 1.0, LIGHT, z0, holes, pz=1.2, pu=1.5)
    clad(K, w, u0, u1, TL - 1.0, TL, GREEN_D, z0)


def annex_wall(K, w, u0, u1, z0):
    """Annex [roof seen on Esri; walls inferred]: concrete base, green above."""
    clad(K, w, u0, u1, 0, 4.0, GREY, z0, mat=CONC)
    clad(K, w, u0, u1, 4.0, TL, GREEN_D, z0, pz=1.2)


def office_wall(K, w, u0, u1, z0):
    """2-storey office strip E face [seen sv office_E_door, _b Aug 2026]: dark grey-green panels, two rows of
    light-green glazed bays (~3 m pitch) between grey, blue and red piers, near-black block S of the main
    door, glazed storefront N of it (see entrances). Bay width and pier order approximate."""
    e0, e1 = OFFICE_DOOR
    b0, sf1 = BLOCK[0], STOREFRONT[1]
    rows = ak.rows(0, 2, 3.9, sill=1.0, head=3.0)
    for a, b, z, rws in ((u0, b0, 0.0, rows), (e0, e1, 3.7, rows[1:]), (e1, sf1, 3.7, rows[1:]), (sf1, u1, 0.0, rows)):
        wins = [(a + c0, a + c1, s, h) for c0, c1 in ak.spaced(b - a, 2.4, 3.0, 0.7) for s, h in rws]
        with K.tinted(GREEN_H):
            ak.punched(K, w, z, TL, PAN, wins, GLASS, depth=0.12, mullion=1.0, sill=PAN, u0=a, u1=b)
    clad(K, w, b0, e0, 0, TL, NEAR_BLACK, z0)                       # black block frames the door
    cols = [PGREY, BLUE, PGREY, RED]
    for k, u in enumerate(u for u in range(3, int(w.L), 3) if not b0 - 1 < u < sf1 + 1):
        with K.tinted(cols[k % 4]):
            ak.piers(K, w, [u], 0.4, 0.0, TL - 0.1, 0.06, PAN)


def office_E():
    return next(w for w in ak.walls(mk.ring(LOW)) if w.n[0] > 0.9 and w.L > 20 and w.p(0, 0, 0)[1] > -10)


def hall_E_long():
    return next(w for w in ak.walls(mk.ring(HALL)) if w.n[0] > 0.9 and w.L > 10)


def hall_E_bump():
    return next(w for w in ak.walls(mk.ring(HALL)) if w.n[0] > 0.9 and w.L < 10)


def cam(w, u, du, out, lens=24.0, z=1.7):
    return ((w.p(u + du, out, z), w.p(u, 0, 1.6), lens), (1024, 640))


CAMERAS = {
    "ref1_kv_e": (((38.0, -52.0, 1.5), (6.0, -39.0, 5.0), 26.0), (768, 432)),   # hand-placed: SE corner at the right edge
    "ent_E_office": cam(office_E(), 14.7, -2.0, 11.0),
    "ent_E_hall": cam(hall_E_long(), 7.5, -4.0, 14.0, 22.0),
    "ent_E_bump": cam(hall_E_bump(), 2.5, 1.5, 9.0),
    "ent_E_stair": ((((16 + 8.0), -41.0, 2.5), (16.0, -29.0, 3.0), 22.0), (1024, 640)),   # S hall stair, from the SE
}
VIEWS = {
    # Street View, URL ...@51.0747942,-114.1382251,1113a,45y,329h,90t (office E door), 1280x577 screenshot. The pano
    # lat/lon (33.6, -22.6) puts the camera ~37 m out and the annex in front of the door, which the photo does not
    # show (door pair 16 m away at 45y), so the position is hand-placed 17 m SE of the door and fitted by eye.
    "sv_office_E_door": (ak.sv_cam(27.0, -6.0, 2.5, 337, 0, 45, (1280, 577))[0], (1280, 577)),
    # Hand-placed: the photo is perspective-corrected (shifted lens, verticals parallel, horizon low),
    # which a centred pinhole cannot fit (DLT/LM rms > 20 px).
    "vo_hero": (((27.0, 40.0, 1.6), (16.0, 18.0, 7.0), 20.0), (768, 512)),
}


def stair_E():
    """S hall E face: wall (upper plane), base wall (1 m back) [seen sv SE_stairs Jul 2026]."""
    up = next(w for w in ak.walls(mk.ring(LOW)) if w.n[0] > 0.9 and w.p(0, 0, 0)[1] < -30)
    base = ak.walls(mk.offset_ring(mk.ring(SR), -1.0))[1]
    return up, base


S_DOOR_UP = (9.9, 11.1)         # u on the upper plane; landing z 4.9 [inferred position, door seen]
S_DOOR_GR = (9.4, 10.6)          # u on the base wall [inferred position, door seen]


def steel_stair(K, w):
    """Galvanised switchback stair [seen sv SE_stairs Jul 2026: 2 flights both rising N, rails both sides, landing
    under an upper steel door]: flight A outer (o 1.6..2.6, z 0..2.45), B near the wall (o 0.4..1.4, z 2.45..4.9)."""
    with K.tinted(STEEL):
        for u0, u1, z0, z1, o0 in ((1.0, 5.0, 0.0, 2.45, 1.6), (5.0, 9.0, 2.45, 4.9, 0.4)):
            n = 13
            r, run = (z1 - z0) / n, (u1 - u0) / n
            for i in range(n):
                w.box(K, "hi", PAN, u0 + i * run, u0 + (i + 1) * run, z0 + i * r + r - 0.04, z0 + i * r + r, o0, o0 + 1.0)
            for o in (o0, o0 + 1.0):                                  # stringer rails
                ak.rod(K, "hi", PAN, w.p(u0, o, z0 + 0.9), w.p(u1, o, z1 + 0.9), 0.02)
                ak.rod(K, "hi", PAN, w.p(u0, o, z0), w.p(u1, o, z1), 0.03)
        w.box(K, "md", PAN, 4.8, 5.4, 2.4, 2.5, 0.4, 2.6)             # mid landing
        w.box(K, "md", PAN, 9.0, 11.6, 4.8, 4.9, 0.0, 1.4, bottom=PAN)   # top landing
        ak.rod(K, "hi", PAN, w.p(9.0, 1.4, 5.8), w.p(11.6, 1.4, 5.8), 0.02)
        ak.rod(K, "hi", PAN, w.p(11.6, 0.0, 5.8), w.p(11.6, 1.4, 5.8), 0.02)


def entrances(K):
    """Doors, all [seen sv Aug 2026] unless noted; no OSM entrance node near HP. Hall E long face: ONE flush red
    panel door ~3 m x 3.5 m (not a pair, sv hallE_long_N), a red flush man door right of it (sv hallE_long_door;
    u [inferred], trees); E bump man door at its S end [seen sv hallE_long_N; u approximate]. Full-height black
    glazed strip at the NE corner. Office main door: glazed pair in light grey frames, recessed under a thin dark
    steel-and-glass canopy with no columns, glazed storefront with green transom N of it, white pedestal S of it.
    S hall E face: steel stair, upper steel door, red ground door [positions inferred, trees/angle]."""
    red, stone = (PAN, RED), (CONC, (0.8, 0.8, 0.8))
    w = hall_E_long()
    ak.entrance(K, w, 3.0, 6.4, doors=1, leaf=3.0, head=3.5, top=3.6, recess=0.1, glass=red, frame=red, wall=red,
                stone=stone)
    ak.entrance(K, w, 7.0, 8.2, doors=1, leaf=0.9, head=2.2, top=2.3, recess=0.1, glass=red, frame=red, wall=red,
                stone=stone)
    ak.entrance(K, hall_E_bump(), 1.9, 3.2, doors=1, leaf=0.9, head=2.2, top=2.3, recess=0.1, glass=red, frame=red,
                wall=red, stone=stone)
    wn = next(x for x in ak.walls(mk.ring(HALL)) if x.n[1] > 0.9 and x.p(0, 0, 0)[0] > 19)
    for x, (a, b) in ((w, NE_STRIP[2][0]), (wn, NE_STRIP[1][0])):
        ak.curtain(K, x, 0.0, 12.6, GLASS, BLK, u0=a, u1=b, mullion=0.75, transoms=(3.0, 6.0, 9.0), bar=(0.08, 0.1))
    e0, e1 = OFFICE_DOOR
    ow = office_E()
    light = (PAN, (0.6, 0.62, 0.64))                       # light grey aluminium frames
    ak.entrance(K, ow, e0, e1, doors=2, leaf=0.95, head=2.4, top=3.7, recess=0.4, glass=GLASS, frame=light,
                wall=(PAN, NEAR_BLACK), stone=stone, transom=GREEN_T,
                canopy=dict(out=2.3, z=4.0, thick=0.12, fascia=0.2, u=(e0 - 0.9, STOREFRONT[1]), mat=BLK))
    s0, s1 = STOREFRONT
    with K.tinted((0.6, 0.64, 0.64)):
        ak.curtain(K, ow, 0.0, 2.7, GLASS, PAN, u0=s0, u1=s1, mullion=1.15, bar=(0.06, 0.1))
    with K.tinted(GREEN_T):
        ak.curtain(K, ow, 2.7, 3.7, GLASS, PAN, u0=s0, u1=s1, mullion=1.15, bar=(0.06, 0.1))
    ow.box(K, "md", PAN, e0 - 1.3, e0 - 0.7, 0.0, 1.5, 0.0, 0.5)    # white pedestal unit S of the door
    up, base = stair_E()
    steel_stair(K, up)
    ak.entrance(K, up, S_DOOR_UP[0], S_DOOR_UP[1], z=4.9, doors=1, leaf=0.9, head=7.0, top=7.1, recess=0.1,
                glass=(PAN, NEAR_BLACK), frame=(BLK, (0.25, 0.27, 0.28)), wall=(PAN, LIGHT), stone=(CONC, LIGHT))
    ak.entrance(K, base, S_DOOR_GR[0], S_DOOR_GR[1], doors=1, leaf=0.95, head=2.1, top=2.2, recess=0.1, glass=red,
                frame=red, wall=red, stone=stone)


def build():
    K = ak.Kit()
    low, hall = mk.ring(LOW), mk.ring(HALL)
    for w in ak.walls(hall):
        for u0, u1, z0 in spans(w, [(low, TL)], TH):
            hall_wall(K, w, u0, u1, z0)
    for w in ak.walls(low):
        for u0, u1, z0 in spans(w, [(hall, TH)], TL):
            x, y, _ = w.p((u0 + u1) / 2, -0.5, 0)
            s = region(x, y)
            if s == "O" and w.n[0] > 0.9:
                office_wall(K, w, u0, u1, z0)
            elif s == "P":
                annex_wall(K, w, u0, u1, z0)
            else:
                up = s == "S" and w.n[0] > 0.9 and w.p(0, 0, 0)[1] < -30
                old_wall(K, w, u0, u1, z0, S=s == "S", holes=[(*S_DOOR_UP, 7.1)] if up else ())
    # S hall: upper storey overhangs a concrete base set back 1 m [seen ref1]
    with K.tinted(GREY):
        for i, w in enumerate(ak.walls(mk.offset_ring(mk.ring(SR), -1.0))[:3]):
            clad(K, w, 0, w.L, 0, 4.2, GREY, holes=[(*S_DOOR_GR, 2.2)] if i == 1 else (), mat=CONC)
        K.poly("lo", CONC, mk.ring(SR), 4.2, up=False)
    entrances(K)
    ak.parapet(K, hall, ZH, PH, ROOF, BLK, ROOF)
    ak.parapet(K, low, ZL, PL, ROOF, BLK, ROOF)
    for cx, cy, w_, d, top in UNITS:
        ak.prism(K, mk.rect(cx, cy, w_, d), ZL, top, MECH, MECH, tag="hi")
    with K.tinted((0.75, 0.77, 0.78)):                     # round steel vent cap on the N roof [seen sv N face; position approx]
        ak.loft(K, "md", PAN, ak.circle((6.0, 31.5), 0.9, 10), ZH, ak.circle((6.0, 31.5), 0.9, 10), ZH + 1.6)
        K.poly("md", PAN, ak.circle((6.0, 31.5), 1.0, 10), ZH + 1.6)
    c, r0, r1, h = STACK                       # tapered round stack [lidar position, profile from Esri shadow]
    with K.tinted((0.8, 0.8, 0.8)):
        ak.loft(K, "lo", PAN, ak.circle(c, r0, 12), 0, ak.circle(c, r1, 12), h)
        K.poly("lo", PAN, ak.circle(c, r1, 12), h)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Heating Plant",
                  storeys=2, notes="Heights [lidar]; OSM has no entrance nodes near HP; stack placed from LiDAR")


if __name__ == "__main__":
    main()
