"""PP (Physical Plant, UCalgary building 17) exterior on archkit (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/PP/build.py")["main"]()
Outputs in OUT: PP.blend, PP.glb (hi), PP_md.glb, PP_lo.glb, meta.json, renders/.
Source facts and tags ([seen] [lidar] [plan] [inferred]) are in refpack/REFS.md.
2026-12-21: facades redrawn from the Street View photospheres of Sep 2026 (south, east, wing north): window groups between
concrete fins with lime panels, smooth fascia and floor bands, ribbed east face with B1 garage doors, low south vestibule,
glazed B1 entry under the connector; roof heights from the 2020 LiDAR. North and west faces: photos of 2017-2018 only.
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
REFS = 2                        # committable reference photos in refs/ (KartaView, CC BY-SA 4.0)

AGGR, CREAM, GLASS, ROOF = "cf_aggregate", "cf_precast_cream", "cf_glass_dark", "cf_roof_grey"
CONC, DARK, WHITE, BRICK = "cf_concrete_grey", "cf_metal_dark", "cf_metal_white", "cf_brick_brown"
LO_MERGE = {CREAM: AGGR, DARK: AGGR, CONC: AGGR, BRICK: AGGR, WHITE: ROOF}   # lo tier: 3 materials

# Footprint: UCalgary plan 01 outline moved by SHIFT onto OSM way/25619408 (plan/OSM IoU 0.855, 0.860
# shifted). OSM cuts the south wing ~4 m short of the roof seen in imagery: the plan shape is used.
SHIFT = (-1.17, 0.28)
# Heights: z 0 = floor 01 = 1115.4 m, the grade at the south entrance (City 3D Buildings struct 1401353).
# NRCan 1 m LiDAR (2020): north block roof 1123.47 m, wing roof 1119.47 m, connector 0.4-0.8 m above the wing.
NT, ST, CT = 8.15, 4.35, 5.0          # roof edges: north block, wing [lidar], connector [lidar, seen sv_e_sw 2026-09]
PAR = 0.3                             # roof edge above the membrane
B1 = -4.1                             # B1 floor; the east lot is 0.3 m higher [lidar]
LOT = -3.8
# storey lines, measured on sv_main_s_close, sv_e_sw and sv_e_zoom (Sep 2026)
W_HEAD, W_SILL, W_BAND, W_LOW = 3.1, 1.15, 0.5, -0.5        # wing: under the fascia, glass / lime panel, panel / band, band foot
H_FASC, H_HEAD, H_SILL, H_BAND, H_LOW = 6.2, 3.85, 1.65, 0.8, -0.2      # north block
C_HEAD, C_SILL, C_BAND, C_LOW = 3.9, 2.0, 1.6, 0.5          # connector
FASC, FLASH = 0.22, 0.3               # fascia stands proud; pale metal flashing on top of it
LIME = (0.84, 0.88, 0.82)             # pale lime-yellow panel under the windows [seen 2026-09]
STEEL = (0.62, 0.64, 0.64)            # galvanised plate rail and bars
AGG_TINT, CONC_TINT = (0.94, 0.99, 1.0), (0.97, 0.98, 0.96)      # cool light grey [seen sunlit, sv_main_s_close 2026-09]

NORTH = [(14.64, 42.08), (-32.26, 42.85), (-32.91, 4.15), (-1.62, 3.80), (8.03, 3.44), (13.99, 3.39)]
# connector + office wing; first point pushed 0.3 m into the north block (no shared wall)
SOUTH = [(-1.62, 4.12), (-1.65, 2.55), (-2.61, 2.56), (-2.72, -3.81), (-1.75, -3.83), (-1.77, -5.03),
         (-3.91, -5.00), (-3.97, -8.29), (-5.14, -8.26), (-5.29, -17.66), (-2.59, -17.71),
         (-2.65, -21.09), (5.43, -21.21), (9.82, -21.30), (40.78, -21.80), (40.84, -18.42),
         (43.54, -18.46), (43.70, -9.37), (42.52, -9.36), (42.58, -5.97), (7.89, -5.40), (8.03, 3.77)]

# openings: u ranges on the named walls (u = metres along the wall)
DOCKS = [(6.0, 9.0), (10.0, 13.0), (14.0, 17.0), (18.0, 21.0)]   # west overhead doors [seen], count [inferred]
SHOP = (30.0, 34.0)                                               # north service door [inferred]
STAIR = (0.1, 1.2)                                                # wing east exit: south side of the stair bump, in the corner [seen sv_stair_e 2026-09]
VEST = [(5.43, -21.0), (5.43, -24.55), (9.82, -24.6), (9.82, -21.1)]      # vestibule 100Z [plan], one low roof in front of the wing [seen 2026-09]
MAIN = (0.6, 3.8)                                                 # 100Z glazing on the vestibule front [seen]
EAST = (2.2, 8.7)                                                 # glazed B1 entry under the connector [seen sv_e_sw 2026-09]
PERMIT = (28.6, 30.6)                                             # B1 door pair in the brick bay of the east face [seen sv_e_zoom 2026-09]
# window groups, 2.8 m wide every 4.55 m; both long faces share the grid [seen, measured on sv_e_sw and sv_main_s_close]
N_GROUPS, S_GROUPS = [6.35 + 4.55 * i for i in range(6)], [0.86 + 4.55 * i for i in range(6)]


def rings():
    sh = lambda pts: mk.ring([(x + SHIFT[0], y + SHIFT[1]) for x, y in pts])
    return sh(NORTH), sh(SOUTH), sh(VEST)


def cams():
    n, s, v = rings()
    wn, ws, wv = ak.walls(n), ak.walls(s), ak.walls(v)
    return {
        "ent_s": ((wv[1].p(3.4, 10.0, 1.7), wv[1].p(2.2, 0, 1.4), 24.0), (1024, 640)),
        "ent_w": ((wn[1].p(12.0, 12.0, 1.0), wn[1].p(8.0, 0, 1.6), 24.0), (1024, 640)),
        "ent_n": ((wn[0].p(30.0, 11.0, 1.7), wn[0].p(32.0, 0, 1.4), 24.0), (1024, 640)),
        "ent_e": ((ws[15].p(5.0, 7.5, 0.3), ws[15].p(1.0, 0, 0.0), 24.0), (1024, 640)),
        "ent_lot": ((ws[20].p(4.5, 14.0, -2.1), ws[20].p(5.2, 0, -1.8), 24.0), (1024, 640)),     # MK_GROUND=-3.8
        "ent_permit": ((wn[5].p(27.0, 13.0, -2.1), wn[5].p(29.6, 0, -1.6), 24.0), (1024, 640)),   # MK_GROUND=-3.8
        "view_sw": (((-70.0, -70.0, 38.0), (0.0, 5.0, 2.0), 35.0), (800, 520)),   # check view, no photo
        "view_ne": (((70.0, 75.0, 30.0), (0.0, 8.0, 2.0), 35.0), (800, 520)),   # check view, no photo
        # hand-set from the KartaView GPS fix plus the photo's wall vanishing point (dashcam pitched up);
        # render with the ground plane at -3.2 / -1.2 m (local grade) to match the photos
        "ref1_n": (((40.0, 56.5, -2.0), (-8.9, 66.7, 4.05), 27.7), (768, 432)),
        "ref2_nw": (((-109.8, 31.6, 0.2), (-63.5, 50.5, 12.0), 27.7), (768, 432)),
    }


CAMERAS = cams()
# View-only Street View checks (UC Geospatial, Sep 2026): renders/view_only/. lat/lon -> model m: x = dlon*70060, y = dlat*111200.
VIEWS = {"sv_main_s": ak.sv_cam(6.0, -37.0, 1.6, 0, 0, 80, (768, 346)),
         "sv_main_s_close": ak.sv_cam(5.8, -36.6, 1.1, 0, 0, 80, (1024, 461)),
         # east lot and east lawn: x moved 2 m west of the pano fix so both ends of the wing's north face line up; MK_GROUND=-3.8 / -1.7
         "sv_e_sw": ak.sv_cam(49.7, 17.05, -0.9, 228, 1, 50, (1024, 461)),
         "sv_e_zoom": ak.sv_cam(49.7, 17.05, -0.9, 275, 1, 45, (1024, 461)),
         "sv_stair_e2": ak.sv_cam(62.8, -28.6, -0.4, 270, 0, 60, (1024, 461))}


def facade(K, w, z0, z1, mat, openings=(), holes=(), **kw):
    """Punched wall z0..z1; holes (u0, u1, z_floor, z_top) stay empty for ak.entrance. One ak.punched per
    column of openings, so the flat glass of the lo tier keeps the solid panels between them."""
    u = 0.0
    for a, b, zf, zt in sorted(holes) + [(w.L, w.L, z1, z1)]:
        if a > u:
            ops = sorted(o for o in openings if o[0] >= u and o[1] <= a)
            cuts, end = [u], ops[0][1] if ops else 0.0
            for o in ops[1:]:
                if o[0] > end + 0.01:
                    cuts.append((end + o[0]) / 2)
                end = max(end, o[1])
            for c, d in zip(cuts, cuts[1:] + [a]):
                ak.punched(K, w, z0, z1, mat, [o for o in ops if c <= o[0] < d], GLASS, u0=c, u1=d, **kw)
        if b > a:
            w.quad(K, "lo", mat, a, b, z0, zf)
            w.quad(K, "lo", mat, a, b, zt, z1)
        u = b


def door(K, w, a, b, z, top, leaf, recess=0.15, glass=WHITE, **kw):
    ak.entrance(K, w, a, b, z=z, doors=1, leaf=leaf, head=top - 0.1, top=top, recess=recess, glass=glass,
                frame=DARK, wall=AGGR, stone=CONC, **kw)


def fascia(K, ring, z0, zt, skip=()):
    """Smooth concrete fascia z0..zt standing FASC out all round, pale flashing on top, then parapet and roof."""
    out, lip = ak.offset_ring(ring, FASC), ak.offset_ring(ring, FASC + 0.03)
    wo, wl, m = ak.walls(out), ak.walls(lip), len(ring)
    for i in range(m):
        j = (i + 1) % m
        if i in skip:
            continue
        wo[i].quad(K, "lo", CONC, 0, wo[i].L, z0, zt - FLASH)
        wl[i].quad(K, "lo", WHITE, 0, wl[i].L, zt - FLASH, zt - 0.1)
        for lo, hi, z, mat in ((ring, out, z0, CONC), (out, lip, zt - FLASH, WHITE)):
            K.face("md", mat, [(*lo[i], z), (*lo[j], z), (*hi[j], z), (*hi[i], z)], (0, 0, -1))
    ak.parapet(K, out, zt - PAR, PAR, CONC, WHITE, ROOF)


def group(K, w, u, head, sill, foot, lights, fin=0.35, depth=0.35, low=None):
    """Window group from u: panes of the widths in `lights` between square concrete fins, over a lime panel
    (foot..sill); `low` = (z0, z1) the B1 windows under the band. Returns the openings for facade()."""
    end = u + sum(lights) + fin * (len(lights) - 1)
    rows = [(foot, head)] + ([low] if low else [])
    w.quad(K, "md", CREAM, u, end, foot, sill, o=0.03 - depth)
    for k, pane in enumerate(lights):
        if pane > 0.9:                            # wide pane: low rail of the opening light
            w.box(K, "hi", DARK, u, u + pane, sill + 0.5, sill + 0.56, -depth, 0.05 - depth)
        u += pane
        if k < len(lights) - 1:
            for z0, z1 in rows:
                w.box(K, "md", CONC, u, u + fin, z0, z1, -depth, 0.05)
            u += fin
    return [(end - sum(lights) - fin * (len(lights) - 1), end, *r) for r in rows]


TRIPLE, PAIR = (0.5, 1.1, 0.5), (1.1, 0.5)


def build():
    K = ak.Kit()
    K.tint[AGGR], K.tint[CONC], K.tint[CREAM] = AGG_TINT, CONC_TINT, LIME
    north, south, vest = rings()
    wn, ws, wv = ak.walls(north), ak.walls(south), ak.walls(vest)
    nw, ww, ew = wn[0], wn[1], wn[5]

    # North block: high-bay shops/stores on floor 01 over B1. Aggregate panels between concrete ribs, deep fascia.
    b1_n = [(a, b, -3.4, -1.4) for a, b in ak.spaced(nw.L, 3.4, 5.8, 1.0)]    # B1 windows behind a fence [seen 2017]
    facade(K, nw, B1, NT, AGGR, b1_n, holes=[(*SHOP, -1.2, 3.6)])
    facade(K, ww, B1, NT, AGGR, holes=[(a, b, 0.0, 3.6) for a, b in DOCKS])
    for i in (2, 3, 4):                                                       # south side: plain precast [inferred]
        facade(K, wn[i], B1, NT, AGGR)
    ak.piers(K, nw, [5.8 * i for i in range(1, 8)], 0.5, B1, H_FASC, 0.16, CONC)
    ak.piers(K, ww, [25.0, 31.0], 0.5, -1.2, H_FASC, 0.16, CONC)
    # East face [seen sv_e_zoom 2026-09]: 7 bays; pairs of narrow windows in bays 1-3, B1 doors and windows below a smooth band
    bay = ew.L / 7
    slots = [(u, u + 0.95) for k in (1, 2, 3) for u in (bay * k + 0.42, bay * (k + 1) - 1.4)]
    low = [(1.0, 2.0, -2.6), (4.35, 5.2, -2.6), (6.0, 7.1, -3.0), (17.0, 17.6, -3.0), (22.6, 23.5, -2.9), (26.2, 27.2, -2.9),
           (31.2, 32.2, -2.9), (33.55, 34.1, -3.0), (36.9, 37.9, -2.7)]
    garage = [(7.4, 10.7), (11.6, 16.1), (17.9, 21.75)]
    facade(K, ew, H_LOW, NT, AGGR, [(a, b, H_BAND, H_HEAD) for a, b in slots])
    facade(K, ew, B1, H_LOW, AGGR, [(a, b, z, H_LOW - 0.1) for a, b, z in low]
           + [(a, b, LOT, H_LOW - 0.1, WHITE) for a, b in garage], holes=[(*PERMIT, LOT, -1.6)])
    for a, b in slots:
        ew.quad(K, "md", CREAM, a, b, H_BAND, H_SILL, o=-0.12)
    ak.band(K, ew, H_LOW, H_BAND, 0.13, CONC, 0, ew.L + 0.13)
    ak.piers(K, ew, [0.26] + [bay * k for k in range(1, 7)] + [ew.L - 0.26], 0.5, B1, H_FASC, 0.16, CONC)
    ak.band(K, nw, H_LOW, H_BAND, 0.13, CONC, 0, SHOP[0] - 0.3)                # [inferred from the east face]
    for u in (13.0, 13.7, 14.4):                                              # panes of the closed overhead door
        ew.box(K, "hi", GLASS, u - 0.2, u + 0.2, -2.3, -2.05, -0.15, -0.13)
    with K.tinted((0.66, 0.72, 0.76)):                                        # brick infill of the bay with the door pair
        for a, b, z0, z1 in ((27.95, 28.6, LOT, -0.3), (30.6, 31.2, LOT, -0.3), (32.2, 32.9, LOT, -0.3), (28.6, 30.6, -1.6, -0.3),
                             (31.2, 32.2, LOT, -2.9)):
            ew.quad(K, "md", BRICK, a, b, z0, z1, o=0.03)
    ak.entrance(K, ew, *PERMIT, z=LOT, doors=2, leaf=0.88, head=-1.65, top=-1.6, recess=0.35, glass=GLASS, frame=DARK,
                wall=BRICK, stone=CONC)
    ew.box(K, "md", WHITE, 28.1, 32.75, -1.5, -0.35, 0.03, 0.18)               # sign panel, left blank
    # West loading dock [OSM bump / dark canopy in imagery]: platform 1.2 m above the lot [seen], 4 doors, canopy on struts
    ww.box(K, "md", CONC, 5.0, 21.0, -1.2, 0.0, 0.0, 3.0)
    with K.tinted((0.78, 0.80, 0.82)):
        for a, b in DOCKS:
            door(K, ww, a, b, 0.0, 3.6, 2.7)
        door(K, nw, *SHOP, -1.2, 3.6, 3.0)
    ak.canopy(K, ww, 4.0, 22.0, 5.0, 4.5, DARK, thick=0.8, soffit=DARK, tag="lo")
    for u in (4.3, 13.0, 21.7):
        ak.rod(K, "hi", DARK, ww.p(u, 0.1, 3.7), ww.p(u, 4.2, 4.3), 0.12)
    fascia(K, north, H_FASC, NT)

    # Office wing [seen sv_main_s_close, sv_e_sw, sv_stair_e2 2026-09]: groups of narrow-wide-narrow windows between fins, lime
    # panels under the glass, a smooth band at floor 01 and B1 windows below it; blank stair bumps. West end [inferred].
    for i in range(5, 20):
        w, ops, holes = ws[i], [], []
        if i == 19:
            low = (-3.1, W_LOW)
            for u in N_GROUPS:
                ops += group(K, w, u, W_HEAD, W_SILL, W_BAND, TRIPLE, low=low)
            ops += group(K, w, 3.05, W_HEAD, W_SILL, W_BAND, PAIR, low=low)
        elif i in (11, 13):
            low = (-1.15, W_LOW)
            for u in S_GROUPS if i == 13 else [4.23]:
                ops += group(K, w, u, W_HEAD, W_SILL, W_BAND, TRIPLE, low=low)
            ops += group(K, w, 28.0 if i == 13 else 0.6, W_HEAD, W_SILL, W_BAND, PAIR, low=low)
        elif i in (10, 14, 18):                   # one slot window beside the bump
            u = {10: 0.5, 14: 2.2, 18: 0.3}[i]
            ops = group(K, w, u, W_HEAD, W_SILL, W_BAND, (0.65,)) + ([(u, u + 0.8, -1.35, -0.6)] if i != 18 else [])
        elif i == 15:
            holes = [(*STAIR, -1.7, 0.45)]
        facade(K, w, B1, ST, AGGR, ops, holes=holes, depth=0.35)
    for i, a, b in ((10, 0.0, 0.0), (11, -0.1, 0.0), (13, 0.0, 0.1), (14, 0.0, 0.0), (18, 0.0, 0.1), (19, 0.0, 0.0)):
        ak.band(K, ws[i], W_LOW, W_BAND, 0.1, CONC, a, ws[i].L + b)
    door(K, ws[15], *STAIR, -1.7, 0.45, 0.85, recess=0.25, glass=DARK)
    wing = south[5:21]
    fascia(K, wing, W_HEAD, ST, skip=(15,))                                   # its last edge is the connector

    # Connector: 0.65 m higher, four lights, a projecting band over the glazed B1 entry [seen sv_e_sw 2026-09]. West side [inferred].
    link = ws[20]
    lights = [(2.2, 2.8), (3.3, 4.8), (5.3, 6.8), (7.3, 8.6)]
    facade(K, link, B1, C_LOW, AGGR, holes=[(*EAST, LOT, C_LOW)])
    facade(K, link, C_LOW, CT, AGGR, [(2.2, 8.6, C_BAND, C_HEAD)], depth=0.3)
    link.quad(K, "md", CREAM, 2.2, 8.6, C_BAND, C_SILL, o=-0.27)
    for u in [1.95] + [(a[1] + b[0]) / 2 for a, b in zip(lights, lights[1:])]:
        link.box(K, "md", CONC, u - 0.22, u + 0.22, C_BAND, C_HEAD, -0.3, 0.06)
    link.box(K, "md", CONC, 0.12, 8.7, C_LOW, C_BAND - 0.25, 0, 0.9)
    link.box(K, "md", WHITE, 0.1, 8.7, C_BAND - 0.25, C_BAND, 0, 0.93)
    ak.entrance(K, link, *EAST, z=LOT, doors=2, leaf=1.0, at=5.6, head=-1.6, top=C_LOW, recess=0.6, glass=GLASS, frame=DARK,
                wall=AGGR, stone=CONC)
    for i in range(5):
        w, ops = ws[i], []
        if i == 2:
            ops = group(K, w, 1.8, C_HEAD, C_SILL, C_BAND, TRIPLE)
        facade(K, w, B1, CT, AGGR, ops, depth=0.35)
    conn = south[:6] + south[20:]
    ak.walls(conn)[5].quad(K, "lo", AGGR, 0, ak.walls(conn)[5].L, ST - PAR, CT)      # its south side above the wing roof
    fascia(K, conn, C_HEAD, CT, skip=(7,))

    # Roof [sat 2024-08]: expansion rib across the north block, units, small vents
    X = lambda x, y: (x + SHIFT[0], y + SHIFT[1])
    ak.prism(K, mk.rect(*X(-9.1, 23.1), 0.35, 38.3), NT - PAR, NT + 0.05, WHITE, WHITE, tag="md")
    for x, y, w_, d, z, h in ((-22.1, 20.3, 2.6, 1.8, NT, 0.6), (-21.1, 13.2, 2.0, 2.8, NT, 0.9), (-0.1, 10.3, 3.0, 1.0, NT, 0.4),
                              (3.4, -12.4, 2.6, 3.6, ST, 1.3), (0.4, -12.8, 1.8, 2.2, ST, 0.7), (1.6, 0.6, 1.2, 1.2, CT, 0.5)):
        ak.prism(K, mk.rect(*X(x, y), w_, d), z - PAR, z - PAR + h, CONC, ROOF, tag="md")
    for x, y, z in ((-19.2, 34.2, NT), (-31.2, 31.0, NT), (-21.3, 24.7, NT), (1.7, 24.7, NT), (11.4, 30.6, NT), (11.2, 12.8, NT),
                    (-10.6, 24.8, NT), (5.0, 1.5, CT), (12.0, -13.4, ST), (19.0, -13.6, ST), (26.0, -13.7, ST), (33.0, -13.8, ST), (36.5, -8.2, ST)):
        ak.prism(K, mk.rect(*X(x, y), 0.4, 0.4), z - PAR, z - PAR + 0.6, CONC, tag="hi")

    # South entry 100Z [plan, seen sv_main_s* 2026-09]: low flat-roofed vestibule with its own fascia, dark-framed glazed pair
    # with side lights, wide concrete ramp with a flat steel plate rail on the east and a barred railing on the west.
    front, top = wv[1], 3.0
    for w in (wv[0], wv[2]):
        w.quad(K, "lo", CONC, 0, w.L, B1, top)
    facade(K, front, B1, top, CONC, holes=[(*MAIN, 0.0, 2.3)])
    ak.entrance(K, front, *MAIN, z=0.0, doors=2, leaf=0.95, at=2.2, head=2.25, top=2.3, recess=0.3, glass=GLASS, frame=DARK,
                wall=CONC, stone=CONC)
    fascia(K, vest, 2.35, top, skip=(3,))
    P, L, RL, RD = front.p, front.L, 8.5, 0.7                    # ramp: length, drop to the lawn
    ua, ub = 0.2, L - 0.2
    K.face("md", CONC, [P(ua, 0, 0.03), P(ub, 0, 0.03), P(ub, 1.2, 0.03), P(ua, 1.2, 0.03)], (0, 0, 1))
    K.face("md", CONC, [P(ua, 1.2, 0.03), P(ub, 1.2, 0.03), P(ub, RL, -RD), P(ua, RL, -RD)], (0, 0, 1))
    t = (*front.t, 0)
    for u, f in ((ua, tuple(-c for c in t)), (ub, t)):
        K.face("md", CONC, [P(u, 0, -2.0), P(u, RL, -1.4), P(u, RL, -RD), P(u, 1.2, 0.03), P(u, 0, 0.03)], f)
    drop = lambda o: 0.03 if o <= 1.2 else 0.03 - (RD + 0.03) * (o - 1.2) / (RL - 1.2)      # 3 cm above the drawn ground at the door
    K.face("md", CONC, [P(ua, RL, -1.4), P(ub, RL, -1.4), P(ub, RL, -RD), P(ua, RL, -RD)], (*front.n, 0))
    with K.tinted(STEEL):
        for a, b in ((0.1, 1.2), (1.2, RL)):                     # plate rail, both sides and top
            for u, f in ((ub - 0.14, tuple(-c for c in t)), (ub - 0.08, t)):
                K.face("hi", WHITE, [P(u, a, drop(a) + 0.6), P(u, b, drop(b) + 0.6), P(u, b, drop(b) + 0.9), P(u, a, drop(a) + 0.9)], f)
            K.face("hi", WHITE, [P(ub - 0.14, a, drop(a) + 0.9), P(ub - 0.08, a, drop(a) + 0.9), P(ub - 0.08, b, drop(b) + 0.9),
                                 P(ub - 0.14, b, drop(b) + 0.9)], (0, 0, 1))
        for o in (0.4, 3.0, 5.6, RL - 0.3):
            front.box(K, "hi", WHITE, ub - 0.08, ub, drop(o) - 0.05, drop(o) + 0.85, o - 0.04, o + 0.04, back=True)
        for z in (0.12, 1.0):
            for a, b in ((0.1, 1.2), (1.2, RL)):
                ak.rod(K, "hi", WHITE, P(ua + 0.1, a, drop(a) + z), P(ua + 0.1, b, drop(b) + z), 0.025)
        for k in range(29):
            o = 0.15 + 0.295 * k
            r = 0.022 if k % 7 == 0 else 0.01
            front.box(K, "hi", WHITE, ua + 0.1 - r, ua + 0.1 + r, drop(o) + (0 if k % 7 == 0 else 0.12), drop(o) + 1.0, o - r, o + r, back=True)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Physical Plant", storeys="B1 + 1",
                  notes="footprint = UCalgary plan 01 outline shifted (-1.17, +0.28) m onto OSM way/25619408 (ODbL); "
                        "roof edges 8.15 m north block, 4.35 m wing, 5.0 m connector [NRCan LiDAR 2020]")


if __name__ == "__main__":
    main()
