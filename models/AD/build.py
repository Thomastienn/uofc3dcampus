"""AD (Administration Building) exterior with real depth and library PBR materials
(models/_tools/REMODEL.md). Sources and marks: refpack/REFS.md.
Dec 2026: facades, three entrances with butterfly canopies and the N exit stair redone from the
Jun-Jul 2026 Street View panoramas; massing and roof unchanged (LiDAR 2020, satellite).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/AD/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: AD.blend, AD.glb (hi), AD_md.glb, AD_lo.glb, meta.json, renders/.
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
REFS = 3                         # committable reference photos in refs/ (none shows the exterior well)
LO_MERGE = {"cf_sandstone": "cf_trim_white", "cf_concrete_grey": "cf_trim_white",
            "cf_mullion_silver": "cf_glass_dark", "cf_glass_skylight": "cf_glass_dark",
            "cf_rooftop_mech": "cf_roof_white"}

LAT0, LON0 = O["centroid_latlon"]
Z0 = 0.85                        # floor 01 above the LiDAR datum (entrance ground W +0.86, E +0.19) [lidar]


def ll(lat, lon):
    return ((lon - LON0) * 111320 * math.cos(math.radians(LAT0)), (lat - LAT0) * 110540)


def sv(lat, lon, ground, heading, pitch=5, vfov=90, size=(768, 480)):
    """Street View screenshot (Google's fov is vertical) -> camera.
    z = LiDAR ground at the pano (above datum) + 2.5 m, shifted to the model z."""
    return ak.sv_cam(*ll(lat, lon), ground - Z0 + 2.5, heading, pitch, vfov, size)


def shot(lat, lon, ground, heading):
    """sv_*.png of Jun-Jul 2026: 1280 x 577 cut from a 1280 x 720 view of 80 deg, so 68 deg remain (bay pitch checked)."""
    return sv(lat, lon, ground, heading, 0, 68, (1024, 462))


CAMERAS = {}                     # no committable exterior photo (ref1, ref3 interiors; ref2 roof far off)
# View-only checks (Google Street View, UC Geospatial Jun-Jul 2026; Esri imagery): renders/view_only/.
VIEWS = {"sv_w": sv(51.0780941, -114.1277721, 0.28, 60),
         "sv_sw": sv(51.0777786, -114.1274563, -0.10, 40),
         "sv_n": sv(51.0787976, -114.1276403, 0.30, 150),
         "sv_W4": shot(51.0781834, -114.1277956, 0.93, 60),         # sv_W4.png Jul 2026
         "sv_NW": shot(51.0784072, -114.1279947, 0.6, 70),          # sv_NW.png Jul 2026
         "sv_E3": shot(51.0780065, -114.1263732, -0.14, 240),       # sv_E3.png Jun 2026
         "sv_N": shot(51.0787457, -114.12776, -0.6, 150),           # sv_N.png Jul 2026
         "vo_top": (((0.0, 3.2, 700.0), (0.0, 3.201, 0.0), 223.8), (768, 768)),
         "close_w": (((-42.3, 4.8, 2.0), (-33.1, 17.0, 4.0), 24.0), (768, 480))}

# -------------------------------------------------------------------- BUILD ----
# Walls on the floor 02 plan outline, a clean 92.6 x 43.1 m rectangle (floor 01 is the same
# line except three entrance notches); the OSM ring way/4973043 is the roof overhang [plan, lidar].
WALL = [(-4.71, 54.25), (-42.31, 33.03), (3.77, -47.55), (41.38, -26.33)]   # N, W, S, E corners (CCW)
C = (-0.47, 3.35)                # centre; axes: T along the building (to SSE), N across (to WSW)
T, NV = (0.4966, -0.8683), (-0.8683, -0.4966)
# Enclosed bridge to Social Sciences at floor 01 level [plan 01, lidar roof, ref3 interior]; its
# base points sit 0.5 m inside the ENE wall so its end does not z-fight the facade.
BRIDGE = [(15.7, 85.2), (12.0, 82.9), (18.5, 70.9), (11.8, 46.7), (2.07, 41.15), (4.67, 36.75),
          (16.2, 43.3), (19.2, 54.0), (24.2, 52.7), (25.2, 57.6), (25.6, 57.8), (20.6, 59.1),
          (24.1, 71.6), (16.8, 84.4), (16.4, 84.0)]

# Heights, model z (floor 01 = 0) [lidar roof 9.5 m above datum; storey lines from sv_W4, sv_E3 2026]
BASE = -1.0                      # walls run below grade (ground -0.15 W, -0.85 E)
PLINTH = 0.1                     # rubble sandstone plinth top; the bays start on it [seen sv_E3, sv_N]
SILL, HEAD1 = 0.95, 2.95         # ground-floor windows
SILL2, HEAD2 = 4.8, 7.0          # upper windows
WALL_TOP = 7.85                  # wall head; sloped soffit rises out to the fascia
SOFFIT, ROOF = 8.35, 8.65        # fascia bottom, roof [lidar 9.5 - Z0]; level along both faces [lidar, sv waves are stitching]
EAVE = 1.2                       # overhang [OSM ring, lidar edges]
GLAZING = 3.3                    # bottom of the glass panel over the entrances
DOOR_TOP = 2.6                   # porch ceiling = canopy underside at the wall [seen sv_W4, sv_E3]

W = "cf_trim_white"              # every painted part: smooth, no speckle [seen sv_NW, sv_W4]; tints below
PANEL = (0.68, 0.73, 0.74)       # sage-grey spandrel panels
SOFFITC = (0.98, 0.95, 0.9)      # soffits, a little warmer than the walls
FASCIA = (0.42, 0.4, 0.385)      # dark brown-grey roof and canopy edge
FRAME = (0.91, 0.92, 0.91)       # pale window frames and mullions
DOOR = (0.93, 0.9, 0.82)         # cream door frames
STONE = (0.62, 0.67, 0.74)       # plinth and exit stair walls, greyer than the library sandstone [seen sv_N, sv_E3]
DARK = (0.32, 0.33, 0.35)        # bridge frames on mullion silver
BAY_W, DEPTH = 2.5, 0.2

# Doors: OSM entrance nodes (no ids in data/osm_paths.json) at model (-35.3, 18.1) WSW bay 4, (-3.5, -37.2)
# WSW bay 17 and (36.0, -14.7) ENE bay 3, each on the wall. Nodes at (10.1, 40.3) (bridge link) and
# (40.7, -38.6) (exit, 9 m off the SSE end) not modelled.
# All three: four leaves under a transom row in a 2.6 m deep porch [plan notch; seen sv_W4, sv_E3 2026; W17 as W4].
# Canopy (half width, half width of the level middle, reach, rise of the tips) [measured on sv_W4 / sv_E3].
CANOPY = {1: (3.35, 2.1, 2.7, 0.28), 3: (2.2, 1.3, 1.2, 0.1)}
CANOPY_T, CANOPY_RISE = 0.13, 0.55
# ENE: low wide steps down to grade (ground -0.66 [lidar]), running past the porch on the right [seen sv_E3; riser count inferred].
STEPS = {3: lambda a, b: dict(steps=dict(ground=-0.66, n=4, run=0.33, landing=2.0, u=(a - 0.1, b + 1.3)))}

# Entrance review cameras, eye level (1.7 m, 12 m out); ent_WSW_N is also the before/after pair.
_WL = ak.walls(WALL)
CAMERAS |= {"ent_WSW_N": ((_WL[1].p(15.5, 12.0, 1.7), _WL[1].p(18.5, 0, 1.8), 24.0), (1024, 640)),
            "ent_WSW_S": ((_WL[1].p(75.7, 12.0, 1.7), _WL[1].p(78.7, 0, 1.8), 24.0), (1024, 640)),
            "ent_ENE": ((_WL[3].p(10.9, 12.0, 1.7), _WL[3].p(13.9, 0, 1.8), 24.0), (1024, 640))}


def uv(u, v):
    """Point at u along the building axis and v across it."""
    return (C[0] + T[0] * u + NV[0] * v, C[1] + T[1] * u + NV[1] * v)


def uvring(pts):
    return mk.ring([uv(u, v) for u, v in pts])


# ------------------------------------------------- local helpers (kit gaps) ----
def md_only(K, fn, *a, recolor=None, **kw):
    """Run a kit helper but drop its lo_only stand-ins (punched fills the span between the
    first and last opening with the opening material, wrong for a pier-and-bay facade).
    recolor: {(tag, material): rgb} tint for just the faces it adds with that key."""
    before = {k: len(v) for k, v in K.parts.items()}
    fn(K, *a, **kw)
    for k in list(K.parts):
        n = before.get(k, 0)
        if k[0] == "lo_only":
            del K.parts[k][n:]
            del K.cols[k][n:]
        elif recolor and k in recolor:
            K.cols[k][n:] = [recolor[k]] * (len(K.cols[k]) - n)


def flat(K, w, z0, z1, mat, rects):
    """lo stand-in: the wall u 0..L, z0..z1 tiled with non-overlapping rects (u0, u1, za, zb, mat, tint)."""
    zs = sorted({z0, z1, *(z for r in rects for z in r[2:4] if z0 < z < z1)})
    for za, zb in zip(zs, zs[1:]):
        u = 0.0
        for r in sorted(r for r in rects if r[2] <= za and r[3] >= zb):
            w.quad(K, "lo_only", mat, u, r[0], za, zb)
            if r[4]:                             # None = entrance hole, ak.entrance fills it
                with K.tinted(r[5]):
                    w.quad(K, "lo_only", r[4], r[0], r[1], za, zb)
            u = r[1]
        w.quad(K, "lo_only", mat, u, w.L, za, zb)


def tbox(K, w, tag, tint, *a):
    with K.tinted(tint):
        w.box(K, tag, W, *a)


def bay(K, w, u0, u1, kind, lo):
    """Fill one recess (glass at -DEPTH): sage panels over, between and under the windows, pale frame
    lines, and a post on the bay centre ('win', 'tall') or dark mullions ('ribbon', the end faces)."""
    rows = [(SILL, HEAD2)] if kind == "tall" else [(SILL, HEAD1), (SILL2, HEAD2)]
    zs = [PLINTH, *(z for r in rows for z in r), WALL_TOP]
    a, b, uc = u0 + 0.005, u1 - 0.005, (u0 + u1) / 2
    for za, zb in zip(zs[::2], zs[1::2]):
        tbox(K, w, "md", PANEL, a, b, za, zb, -DEPTH, -0.1)
        lo.append((u0, u1, za, zb, W, PANEL))
    for za, zb in rows:
        lo.append((u0, u1, za, zb, "cf_glass_dark", (1, 1, 1)))
        for z0, z1 in ((za - 0.03, za + 0.05), (zb - 0.05, zb + 0.03)):
            tbox(K, w, "hi", FRAME, a, b, z0, z1, -DEPTH, -0.07)
        if kind == "ribbon":
            for i in range(1, 4):
                u = u0 + i * (u1 - u0) / 4
                tbox(K, w, "hi", (0.25, 0.25, 0.25), u - 0.025, u + 0.025, za + 0.05, zb - 0.05, -DEPTH, -0.15)
    for s in (a, b - 0.05):
        tbox(K, w, "hi", FRAME, s, s + 0.05, PLINTH, WALL_TOP, -DEPTH, -0.05)
    if kind != "ribbon":
        tbox(K, w, "md", FRAME, uc - 0.07, uc + 0.07, PLINTH, WALL_TOP, -DEPTH, 0.0)


def glass_panel(K, w, u0, u1, lo):
    """Two-storey panel over an entrance: 11 narrow lights in a pale frame; every other light has two
    more cross bars [seen sv_W4, sv_E3 2026]."""
    a, b, o = u0 + 0.15, u1 - 0.15, -DEPTH
    lo.append((u0, u1, GLAZING, WALL_TOP, "cf_glass_dark", (1, 1, 1)))
    for s0, s1 in ((u0 + 0.005, a), (b, u1 - 0.005)):
        tbox(K, w, "md", FRAME, s0, s1, GLAZING, WALL_TOP, o, -0.03)
    for z0, z1 in ((GLAZING, GLAZING + 0.1), (WALL_TOP - 0.22, WALL_TOP)):
        tbox(K, w, "md", FRAME, a, b, z0, z1, o, -0.05)
    p = (b - a) / 11
    for i in range(1, 11):
        tbox(K, w, "md", FRAME, a + i * p - 0.03, a + i * p + 0.03, GLAZING + 0.1, WALL_TOP - 0.22, o, -0.08)
        with K.tinted(FRAME):
            w.quad(K, "lo_only", W, a + i * p - 0.03, a + i * p + 0.03, GLAZING, WALL_TOP, 0.05)
    for z in (4.15, 5.0, 6.95):
        tbox(K, w, "md", FRAME, a, b, z - 0.025, z + 0.025, o, -0.1)
    for i in range(0, 11, 2):
        for z in (5.65, 6.3):
            tbox(K, w, "hi", FRAME, a + i * p, a + (i + 1) * p, z - 0.025, z + 0.025, o, -0.1)


def canopy(K, w, uc, half, mid, out, tip):
    """Thin butterfly plate: lowest at the wall over the doors, rising outwards and, past +-mid, to
    pointed tips; two lights in the soffit and a bent downpipe at each side [seen sv_W4, sv_NW, sv_E3 2026]."""
    def under(u, o):
        return DOOR_TOP + CANOPY_RISE * o / out + tip * max(0.0, abs(u) - mid) / (half - mid)

    def P(u, o, dz=0.0):
        return w.p(uc + u, o, under(u, o) + dz)

    t, n = (*w.t, 0), (*w.n, 0)
    us = [-half, -mid, mid, half]
    for a, b in zip(us, us[1:]):
        with K.tinted(SOFFITC):
            K.face("lo", W, [P(a, 0), P(b, 0), P(b, out), P(a, out)], (0, 0, -1))
        with K.tinted(FASCIA):
            K.face("lo", W, [P(a, 0, CANOPY_T), P(b, 0, CANOPY_T), P(b, out, CANOPY_T), P(a, out, CANOPY_T)], (0, 0, 1))
            K.face("lo", W, [P(a, out), P(b, out), P(b, out, CANOPY_T), P(a, out, CANOPY_T)], n)
    with K.tinted(FASCIA):
        for u, f in ((-half, tuple(-c for c in t)), (half, t)):
            K.face("lo", W, [P(u, 0), P(u, out), P(u, out, CANOPY_T), P(u, 0, CANOPY_T)], f)
    for s in (-1, 1):
        u, o = s * 1.15 * min(1.0, mid / 1.6), out * 0.4
        z = under(u, o)
        tbox(K, w, "hi", (0.25, 0.22, 0.2), uc + u - 0.22, uc + u + 0.22, z - 0.1, z + 0.1, o - 0.15, o + 0.15)
        tbox(K, w, "hi", (1, 0.93, 0.7), uc + u - 0.15, uc + u + 0.15, z - 0.115, z - 0.05, o - 0.09, o + 0.09)
        d = uc + s * 2.17
        pts = [w.p(d, 0.35, under(s * 2.1, 0.35) + 0.02), w.p(d, 0.35, DOOR_TOP - 0.12), w.p(d, 0.1, DOOR_TOP - 0.4),
               w.p(d, 0.1, 0.45), w.p(d + s * 0.3, 0.2, 0.1)]
        with K.tinted((0.3, 0.31, 0.29)):
            for p, q in zip(pts, pts[1:]):
                ak.rod(K, "hi", W, p, q, 0.045)


def facade(K, w, bays, doors=None):
    """Off-white wall with recessed bays (u0, u1, kind): 'win' two window rows, 'tall' two-storey glass,
    'ribbon' wide end-face bay, 'door' entrance bay (hole 0..DOOR_TOP for ak.entrance, glass panel
    above the canopy). doors: {bay start u: extra ak.entrance kwargs}."""
    ops, lo, holes = [], [], []
    for u0, u1, kind in bays:
        if kind == "door":
            holes.append((u0, u1))
            lo.append((u0, u1, 0.0, DOOR_TOP, None, (1, 1, 1)))
            glass_panel(K, w, u0, u1, lo)
        else:
            ops.append((u0, u1, PLINTH, WALL_TOP))
            bay(K, w, u0, u1, kind, lo)
    cuts = [0.0, *(x for h in holes for x in h), w.L]
    for a, b in zip(cuts[::2], cuts[1::2]):      # wall between the entrance bays, on its plinth
        md_only(K, ak.punched, w, BASE, WALL_TOP, W, [o for o in ops if a <= o[0] and o[1] <= b],
                "cf_glass_dark", depth=DEPTH, u0=a, u1=b)
        with K.tinted(STONE):
            ak.band(K, w, BASE, PLINTH - 0.01, 0.08, "cf_sandstone", a, b)
    for a, b in holes:                           # wall below the floor, band over the doors, glazing above
        md_only(K, ak.punched, w, BASE, 0.0, W, [], "cf_glass_dark", u0=a, u1=b)
        md_only(K, ak.punched, w, DOOR_TOP, WALL_TOP, W, [(a, b, GLAZING, WALL_TOP, "cf_glass_dark")],
                "cf_glass_dark", depth=DEPTH, u0=a, u1=b)
        ak.entrance(K, w, a, b, z=0.0, doors=4, leaf=0.9, head=2.05, top=DOOR_TOP, recess=2.6, glass="cf_glass_dark",
                    frame=(W, DOOR), wall=W, stone="cf_concrete_grey", **doors[a])
        uc = (a + b) / 2
        for i in range(-2, 2):                   # each leaf split into two lites by a wide lock rail
            tbox(K, w, "hi", DOOR, uc + i * 0.9 + 0.09, uc + i * 0.9 + 0.81, 0.78, 0.95, -2.62, -2.565)
        with K.tinted((0.3, 0.27, 0.27)):        # dark mat [seen sv_W4, sv_E3]
            K.face("hi", "cf_concrete_grey", [w.p(a + 0.4, -2.4, 0.015), w.p(b - 0.4, -2.4, 0.015),
                                              w.p(b - 0.4, -0.1, 0.015), w.p(a + 0.4, -0.1, 0.015)], (0, 0, 1))
    flat(K, w, BASE, WALL_TOP, W, lo)


def joints(K, w, bays, us=()):
    """Fine horizontal panel joints on the piers [seen sv_E3, sv_W4]; us: full-height expansion joints."""
    with K.tinted((0.85, 0.85, 0.84)):
        for (_, a, _), (b, _, _) in zip([(0, 0.0, 0), *bays], [*bays, (w.L, 0, 0)]):
            for z in (1.3, 2.65, 4.0, 5.35, 6.7):
                w.quad(K, "hi", W, a, b, z - 0.01, z + 0.01, 0.01)
    with K.tinted((0.5, 0.5, 0.49)):
        for u in us:
            w.quad(K, "hi", W, u - 0.025, u + 0.025, PLINTH, WALL_TOP, 0.015)


def exit_stair(K, w):
    """Covered basement exit stair against the blank N corner: stone side walls, dark sloping top
    [seen sv_N Jul 2026; plan B1; extent and slope from LiDAR]."""
    a, m, b, o, zt, zb = 0.2, 1.8, 5.7, 3.2, 2.1, -0.6
    t, n = (*w.t, 0), (*w.n, 0)
    with K.tinted(STONE):
        K.face("lo", "cf_sandstone", [w.p(a, o, BASE), w.p(m, o, BASE), w.p(m, o, zt), w.p(a, o, zt)], n)
        K.face("lo", "cf_sandstone", [w.p(m, o, BASE), w.p(b, o, BASE), w.p(b, o, zb), w.p(m, o, zt)], n)
        K.face("lo", "cf_sandstone", [w.p(a, 0, BASE), w.p(a, o, BASE), w.p(a, o, zt), w.p(a, 0, zt)], tuple(-c for c in t))
        K.face("lo", "cf_sandstone", [w.p(b, 0, BASE), w.p(b, o, BASE), w.p(b, o, zb), w.p(b, 0, zb)], t)
    with K.tinted((0.3, 0.3, 0.32)):
        K.face("lo", W, [w.p(a, 0, zt), w.p(m, 0, zt), w.p(m, o, zt), w.p(a, o, zt)], (0, 0, 1))
        K.face("lo", W, [w.p(m, 0, zt), w.p(b, 0, zb), w.p(b, o, zb), w.p(m, o, zt)], (0, 0, 1))


def build():
    K = ak.Kit()
    K.tint[W] = (1.0, 0.99, 0.975)                       # off-white paint, neutral in the photos
    K.tint["cf_roof_white"] = (0.76, 0.77, 0.77)          # light grey membrane [sat]
    ring = WALL
    wl = ak.walls(ring)
    # long faces: 20-bay grid, 2.5 m window bays between ~2.1 m off-white piers [seen sv_W4, sv_NW, sv_E3]
    for i, doors, tall in ((1, (4, 17), (16,)), (3, (3,), (4,))):
        w = wl[i]
        P = w.L / 20
        bays, kw = [], {}
        for k in range(1, 20):
            uc = k * P
            if k in doors:
                a, b = uc - 2.0, uc + 2.0
                bays.append((a, b, "door"))
                kw[a] = STEPS[i](a, b) if i in STEPS else {}
                canopy(K, w, uc, *CANOPY[i])
            else:
                bays.append((uc - BAY_W / 2, uc + BAY_W / 2, "tall" if k in tall else "win"))
        facade(K, w, bays, kw)
        joints(K, w, bays, (5.5 * P,) if i == 1 else ())      # expansion joint S of bay 5 [seen sv_W4]
    # end faces: blank 9.6 m corners, four 6 m ribbon-window bays between sage piers [seen sv_N; SSE inferred]
    for i in (0, 2):
        w = wl[i]
        s = (w.L - 19.2) / 4
        facade(K, w, [(9.6 + j * s + 0.3 * (j > 0), 9.6 + (j + 1) * s - 0.3 * (j < 3), "ribbon") for j in range(4)])
        for j in (1, 2, 3):
            u = 9.6 + j * s
            with K.tinted(PANEL):
                w.quad(K, "md", W, u - 0.3, u + 0.3, PLINTH, WALL_TOP, 0.012)
                w.quad(K, "lo_only", W, u - 0.3, u + 0.3, PLINTH, WALL_TOP, 0.05)
    exit_stair(K, wl[0])
    # roof: sloped white soffit, thin dark fascia, flat membrane roof [seen sv; lidar; sat]
    eave = mk.offset_ring(ring, EAVE)
    with K.tinted(SOFFITC):
        for j in range(4):
            a, b = ring[j], ring[(j + 1) % 4]
            K.face("lo", W, [(*a, WALL_TOP), (*b, WALL_TOP), (*eave[(j + 1) % 4], SOFFIT), (*eave[j], SOFFIT)], (0, 0, -1))
    with K.tinted(FASCIA):
        ak.prism(K, eave, SOFFIT, ROOF, W)
    K.poly("lo", "cf_roof_white", eave, ROOF)
    roof_top(K)
    bridge(K)
    return K


def roof_top(K):
    # glazed barrel vault over the atrium: U -25.5..23, centred V -1.5, 11.5 m wide, curb 0.5 m,
    # ridge 11.35 [lidar 12.2 - Z0; sat]
    a, b = uv(-25.5, -1.5), uv(23.0, -1.5)
    VW, z = 11.5, ROOF + 0.5
    curb = uvring([(-25.5 - 0.1, -1.5 - VW / 2 - 0.1), (23.1, -1.5 - VW / 2 - 0.1), (23.1, -1.5 + VW / 2 + 0.1),
                   (-25.6, -1.5 + VW / 2 + 0.1)])
    with K.tinted((0.85, 0.85, 0.85)):
        ak.prism(K, curb, ROOF, z, W, W)
    rise, n = 2.2, 6
    ak.vault(K, a, b, VW, z + 0.01, rise, "cf_glass_skylight", n=n)
    vw = ak.Wall(a, b)                           # glazing ribs and purlins (hi)
    prof = [(VW / 2 * math.cos(math.pi * k / n), z + 0.01 + rise * math.sin(math.pi * k / n)) for k in range(n + 1)]
    with K.tinted((0.9, 0.9, 0.9)):
        for m in range(1, 20):
            u = vw.L * m / 20
            for (o0, z0), (o1, z1) in zip(prof, prof[1:]):
                d = math.hypot(o1 - o0, z1 - z0)
                no = ((z1 - z0) / d, -(o1 - o0) / d)       # outward in (o, z)
                no = no if no[1] >= 0 else (-no[0], -no[1])
                q = [(o + no[0] * 0.05, zz + no[1] * 0.05) for o, zz in ((o0, z0), (o1, z1))]
                K.face("hi", "cf_mullion_silver", [vw.p(u - 0.06, q[0][0], q[0][1]), vw.p(u + 0.06, q[0][0], q[0][1]),
                                                   vw.p(u + 0.06, q[1][0], q[1][1]), vw.p(u - 0.06, q[1][0], q[1][1])],
                       (vw.n[0] * no[0], vw.n[1] * no[0], no[1]))
    # penthouse W of the vault's N end and a long unit across the S end [lidar 11.1 - Z0; sat]
    top = ROOF + 1.6
    for r in (uvring([(-33.5, 1.5), (-26.0, 1.5), (-26.0, 5.0), (-21.5, 5.0), (-21.5, 11.5), (-33.5, 11.5)]),
              uvring([(28.5, -7.5), (34.5, -7.5), (34.5, 11.5), (28.5, 11.5)])):
        ak.prism(K, r, ROOF, top, "cf_rooftop_mech")
        with K.tinted((0.55, 0.56, 0.58)):          # dark tops [sat]
            K.poly("lo", "cf_rooftop_mech", r, top)
    for u, v in ((-11.5, -9.5), (2.0, 7.0), (15.0, -12.0)):     # small units [sat, approximate]
        ak.prism(K, uvring([(u - 0.8, v - 0.8), (u + 0.8, v - 0.8), (u + 0.8, v + 0.8), (u - 0.8, v + 0.8)]),
                 ROOF, ROOF + 1.0, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")


def bridge(K):
    ring = mk.ring(BRIDGE)
    zf, zg, zh, zr = -0.6, 0.9, 3.2, 3.6     # roof 3.6 [lidar 4.45 - Z0]; low wall, glass [ref3]
    for w in ak.walls(ring):
        with K.tinted((0.8, 0.8, 0.78)):
            w.quad(K, "lo", W, 0, w.L, zf, zg)
        if w.L > 2.0:
            md_only(K, ak.curtain, w, zg, zh, "cf_glass_dark", "cf_mullion_silver", mullion=1.5,
                    bar=(0.08, 0.08), recolor={("md", "cf_mullion_silver"): DARK})
        else:
            w.quad(K, "lo", "cf_glass_dark", 0, w.L, zg, zh)
        with K.tinted(DARK):
            w.quad(K, "lo", "cf_mullion_silver", 0, w.L, zh, zr)
    K.poly("lo", "cf_roof_white", ring, zr)
    with K.tinted((0.6, 0.6, 0.6)):
        K.poly("lo", W, ring, zf, up=False)
        for x, y in ((17.9, 63.0), (18.6, 74.0)):              # supports over the dip [inferred]
            ak.prism(K, mk.rect(x, y, 0.6, 0.6, 15), -4.5, zf, W, tag="hi")


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Administration Building", storeys=2,
                  notes="2 storeys + basement. Heights from NRCan HRDEM LiDAR (roof 8.65 m, vault ridge 11.35 m "
                        "above floor 01), facades from Google Street View (UC Geospatial, Jun-Jul 2026), roof "
                        "from Esri imagery. Walls on the floor 02 plan outline; OSM ring = roof overhang. "
                        "SSE face inferred. See refpack/REFS.md")


if __name__ == "__main__":
    main()
