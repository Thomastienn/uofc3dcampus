"""AD (Administration Building) exterior with real depth and library PBR materials
(models/_tools/REMODEL.md). Sources and marks: refpack/REFS.md.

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
LO_MERGE = {"cf_metal_white": "cf_precast_cream", "cf_sandstone": "cf_precast_cream",
            "cf_mullion_silver": "cf_glass_dark", "cf_glass_skylight": "cf_glass_dark",
            "cf_rooftop_mech": "cf_roof_white"}

LAT0, LON0 = O["centroid_latlon"]
Z0 = 0.85                        # floor 01 above the LiDAR datum (entrance ground W +0.86, E +0.19) [lidar]


def ll(lat, lon):
    return ((lon - LON0) * 111320 * math.cos(math.radians(LAT0)), (lat - LAT0) * 110540)


def sv(lat, lon, ground, heading, pitch=5, vfov=90):
    """Street View screenshot (1600 x 1000, Google's fov is vertical) -> camera at 768 x 480.
    z = LiDAR ground at the pano (above datum) + 2.5 m, shifted to the model z."""
    return ak.sv_cam(*ll(lat, lon), ground - Z0 + 2.5, heading, pitch, vfov, (768, 480))


CAMERAS = {}                     # no committable exterior photo (ref1, ref3 interiors; ref2 roof far off)
# View-only checks (Google Street View, UC Geospatial Jun-Jul 2026; Esri imagery): renders/view_only/.
VIEWS = {"sv_w": sv(51.0780941, -114.1277721, 0.28, 60),
         "sv_sw": sv(51.0777786, -114.1274563, -0.10, 40),
         "sv_n": sv(51.0787976, -114.1276403, 0.30, 150),
         "sv_W4": ak.sv_cam(*ll(51.0781834, -114.1277956), 0.28 - Z0 + 2.5, 60, 0, 80, (768, 346)),   # sv_W4.png Jul 2026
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

# Heights, model z (floor 01 = 0) [lidar roof 9.5 m above datum; storey lines from Street View 2026]
BASE = -1.0                      # walls run below grade (ground -0.15 W, -0.85 E)
PLINTH = 0.6                     # rubble sandstone plinth top [seen sv_e]
SILL, HEAD1 = 1.1, 3.1           # ground-floor windows
SILL2, HEAD2 = 5.0, 7.2          # upper windows; panel above them to the wall head
WALL_TOP = 7.85                  # wall head; sloped soffit rises out to the fascia
SOFFIT, ROOF = 8.35, 8.65        # fascia bottom, roof [lidar 9.5 - Z0]
EAVE = 1.2                       # overhang [OSM ring, lidar edges]
CANOPY = 3.3

PANEL = (0.74, 0.81, 0.83)       # pale blue-grey spandrel panels [seen]
DARK = (0.32, 0.33, 0.35)        # dark fascia / frames on mullion silver
BAY_W, DEPTH = 2.5, 0.2

# Doors: OSM entrance nodes (no ids in data/osm_paths.json) at model (-35.3, 18.1) WSW bay 4, (-3.5, -37.2)
# WSW bay 17 and (36.0, -14.7) ENE bay 3, each on the wall [seen: bays in sv_w/sv_e; leaf count and
# look inferred]. Nodes at (10.1, 40.3) (bridge link) and (40.7, -38.6) (exit, 9 m off the SSE end) not modelled.
# ak.entrance extras per face (index into the wall list). WSW: flush glazed pair under a thin canopy
# [seen sv_W4, sv_NW: canopy corners swept up, see wings() in build; recess inferred]. ENE: 2.6 m deep porch [plan notch] with steps down to grade
# (ground -0.66 [lidar]), no canopy (the upper glazing overhangs it), low wide steps with a stone side wall
# on the right, no rails [seen sv_E3 Jun 2026; riser count inferred].
ENTRANCE = {1: lambda a, b: dict(recess=0.5, canopy=dict(out=2.4, z=3.3, thick=0.35, u=(a - 0.8, b + 0.8),
                                                         mat="cf_metal_white"), opener=(b - 0.3, 0.8)),
            3: lambda a, b: dict(recess=2.6, steps=dict(ground=-0.66, n=4, run=0.33, landing=0.3, u=(a + 0.3, b - 0.3)))}   # no rails [seen sv_E3]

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


def windows(K, w, u0, u1, rows, panes, lo):
    """Glass in a bay recess, 3 cm proud of its back panel (md), frames round each window and
    `panes` - 1 mullions (hi); lo stand-in rects appended to `lo`."""
    o = -DEPTH + 0.03
    for za, zb in rows:
        w.quad(K, "md", "cf_glass_dark", u0, u1, za, zb, o=o)
        lo.append((u0, u1, za, zb, "cf_glass_dark", (1, 1, 1)))
        with K.tinted((0.95, 0.95, 0.95)):
            for a, b, c, d in ((u0, u1, za, za + 0.06), (u0, u1, zb - 0.06, zb),
                               (u0, u0 + 0.06, za + 0.06, zb - 0.06), (u1 - 0.06, u1, za + 0.06, zb - 0.06)):
                w.box(K, "hi", "cf_mullion_silver", a, b, c, d, o, o + 0.05)
            for i in range(1, panes):
                uc = u0 + i * (u1 - u0) / panes
                w.box(K, "hi", "cf_mullion_silver", uc - 0.03, uc + 0.03, za + 0.06, zb - 0.06, o, o + 0.06)


DOOR_TOP = 2.95                  # entrance opening top = canopy underside (CANOPY - 0.35)


def facade(K, w, bays, plinth_gaps=(), doors=None):
    """Cream precast wall with recessed bays (u0, u1, kind): 'win' two window rows over panels,
    'tall' two-storey glass, 'door' entrance bay (hole 0..DOOR_TOP for ak.entrance, curtain glazing
    above the canopy). doors: {bay start u: ak.entrance kwargs} (recess, canopy, steps, ...)."""
    ops, lo, holes = [], [], []
    for u0, u1, kind in bays:
        if kind == "door":
            holes.append((u0, u1))
            lo.append((u0, u1, 0.0, DOOR_TOP, None, (1, 1, 1)))
            lo.append((u0, u1, CANOPY, WALL_TOP, "cf_glass_dark", (1, 1, 1)))
            o = -DEPTH
            with K.tinted((0.95, 0.95, 0.95)):
                for i in range(1, 4):            # curtain grid above the canopy [seen sv_w]
                    uc = u0 + i * (u1 - u0) / 4
                    w.box(K, "hi", "cf_mullion_silver", uc - 0.04, uc + 0.04, CANOPY + 0.01, WALL_TOP, o, o + 0.08)
                for z in (CANOPY + 0.4, 4.5, 5.4, 6.3, HEAD2):
                    w.box(K, "hi", "cf_mullion_silver", u0, u1, z - 0.04, z + 0.04, o, o + 0.06)
            continue
        ops.append((u0, u1, SILL, WALL_TOP, "cf_metal_white"))
        rows = [(SILL + 0.05, HEAD1), (SILL2, HEAD2)] if kind != "tall" else [(SILL + 0.05, HEAD2)]
        sub = []
        windows(K, w, u0 + 0.08, u1 - 0.08, rows, max(2, round((u1 - u0) / 1.3)), sub)
        lo += split_panel(u0, u1, sub)
    rec = {("md", "cf_metal_white"): PANEL}      # recess back panels only, not the soffit
    cuts = [0.0, *(x for h in holes for x in h), w.L]
    for a, b in zip(cuts[::2], cuts[1::2]):      # wall between the entrance bays
        md_only(K, ak.punched, w, BASE, WALL_TOP, "cf_precast_cream", [o for o in ops if a <= o[0] and o[1] <= b],
                "cf_glass_dark", depth=DEPTH, u0=a, u1=b, recolor=rec)
    for a, b in holes:                           # plinth wall below the floor, band over the doors, glazing above
        md_only(K, ak.punched, w, BASE, 0.0, "cf_precast_cream", [], "cf_glass_dark", u0=a, u1=b)
        md_only(K, ak.punched, w, DOOR_TOP, WALL_TOP, "cf_precast_cream", [(a, b, CANOPY, WALL_TOP, "cf_glass_dark")],
                "cf_glass_dark", depth=DEPTH, u0=a, u1=b)
        ak.entrance(K, w, a, b, z=0.0, doors=2, leaf=0.95, head=2.4, top=DOOR_TOP, glass="cf_glass_dark",
                    frame="cf_mullion_silver", wall="cf_precast_cream", stone=("cf_precast_cream", (0.75, 0.75, 0.75)),
                    **doors[a])
    flat(K, w, BASE, WALL_TOP, "cf_precast_cream", lo)
    u = 0.0                                      # plinth band between entrances [seen sv_e]
    with K.tinted((0.78, 0.74, 0.7)):
        for a, b in [*plinth_gaps, (w.L, w.L)]:
            ak.band(K, w, BASE, PLINTH, 0.08, "cf_sandstone", u, a)
            u = b


def split_panel(u0, u1, sub):
    """lo rects of one window bay: panel bands between the window rows."""
    zs = [SILL] + [z for r in sub for z in r[2:4]] + [WALL_TOP]
    out = [(u0, u1, a, b, "cf_metal_white", PANEL) for a, b in zip(zs[::2], zs[1::2]) if b > a]
    return out + [(u0, u1, r[2], r[3], r[4], r[5]) for r in sub]


def wings(K, w, u0, u1):
    """Canopy front corners swept up (winged) [seen sv_W4, sv_NW]."""
    z, out = CANOPY, 2.4
    with K.tinted((0.9, 0.9, 0.9)):
        for u, d in ((u0, -1), (u1, 1)):
            ak.rod(K, "hi", "cf_metal_white", w.p(u, out, z + 0.15), w.p(u + d * 0.3, out + 0.15, z + 0.55), 0.06)
            ak.rod(K, "hi", "cf_metal_white", w.p(u, 0.4, z + 0.15), w.p(u + d * 0.3, out + 0.15, z + 0.55), 0.04)


def build():
    K = ak.Kit()
    K.tint["cf_roof_white"] = (0.76, 0.77, 0.77)          # light grey membrane [sat]
    ring = WALL
    wl = ak.walls(ring)
    # long faces: 20-bay grid, 2.5 m window bays between ~2.1 m cream piers [seen sv_w, sv_e, sv_sw]
    for i, doors, tall in ((1, (4, 17), (16,)), (3, (3,), (4,))):
        w = wl[i]
        P = w.L / 20
        bays, gaps, kw = [], [], {}
        for k in range(1, 20):
            uc = k * P
            if k in doors:
                bays.append((uc - 2.0, uc + 2.0, "door"))
                gaps.append((uc - 2.0, uc + 2.0))
                kw[uc - 2.0] = ENTRANCE[i](uc - 2.0, uc + 2.0)
            else:
                bays.append((uc - BAY_W / 2, uc + BAY_W / 2, "tall" if k in tall else "win"))
        facade(K, w, bays, gaps, kw)
        if i == 1:
            for a, b in gaps:
                wings(K, w, a - 0.8, b + 0.8)
        else:
            for a, b in gaps:                    # low stone wall right of the steps [seen sv_E3]
                with K.tinted((0.78, 0.74, 0.7)):
                    w.box(K, "hi", "cf_sandstone", b - 0.3, b - 0.1, -0.66, 0.45, 0.0, 2.6)
    # end faces: blank 8 m corners, four ribbon-window bays between thin piers [seen sv_n; SSE inferred]
    for i in (0, 2):
        w = wl[i]
        s = (w.L - 16.0) / 4
        facade(K, w, [(8.0 + j * s + 0.22, 8.0 + (j + 1) * s - 0.22, "win") for j in range(4)])
    # stone-clad stair well at the W corner of the NNW end, 3 low walls [seen sv_N; size inferred]
    w = wl[0]
    with K.tinted((0.78, 0.74, 0.7)):
        w.box(K, "hi", "cf_sandstone", w.L - 7.0, w.L - 1.0, -0.66, 0.5, 2.8, 3.1)
        w.box(K, "hi", "cf_sandstone", w.L - 7.0, w.L - 6.7, -0.66, 0.5, 0.0, 2.8)
        w.box(K, "hi", "cf_sandstone", w.L - 1.3, w.L - 1.0, -0.66, 0.5, 0.0, 2.8)
    # roof: sloped white soffit, thin dark fascia, flat membrane roof [seen sv; lidar; sat]
    eave = mk.offset_ring(ring, EAVE)
    for j in range(4):
        a, b = ring[j], ring[(j + 1) % 4]
        K.face("lo", "cf_metal_white", [(*a, WALL_TOP), (*b, WALL_TOP), (*eave[(j + 1) % 4], SOFFIT), (*eave[j], SOFFIT)],
               (0, 0, -1))
    with K.tinted(DARK):
        ak.prism(K, eave, SOFFIT, ROOF, "cf_mullion_silver")
    K.poly("lo", "cf_roof_white", eave, ROOF)
    roof_top(K)
    bridge(K)
    return K


def roof_top(K):
    # glazed barrel vault over the atrium: U -25.5..23, centred V -1.5, 11.5 m wide, curb 0.5 m,
    # ridge 11.35 [lidar 12.2 - Z0; sat]
    a, b = uv(-25.5, -1.5), uv(23.0, -1.5)
    W, z = 11.5, ROOF + 0.5
    curb = uvring([(-25.5 - 0.1, -1.5 - W / 2 - 0.1), (23.1, -1.5 - W / 2 - 0.1), (23.1, -1.5 + W / 2 + 0.1),
                   (-25.6, -1.5 + W / 2 + 0.1)])
    with K.tinted((0.85, 0.85, 0.85)):
        ak.prism(K, curb, ROOF, z, "cf_metal_white", "cf_metal_white")
    rise, n = 2.2, 6
    ak.vault(K, a, b, W, z + 0.01, rise, "cf_glass_skylight", n=n)
    vw = ak.Wall(a, b)                           # glazing ribs and purlins (hi)
    prof = [(W / 2 * math.cos(math.pi * k / n), z + 0.01 + rise * math.sin(math.pi * k / n)) for k in range(n + 1)]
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
            w.quad(K, "lo", "cf_precast_cream", 0, w.L, zf, zg)
        if w.L > 2.0:
            md_only(K, ak.curtain, w, zg, zh, "cf_glass_dark", "cf_mullion_silver", mullion=1.5,
                    bar=(0.08, 0.08), recolor={("md", "cf_mullion_silver"): DARK})
        else:
            w.quad(K, "lo", "cf_glass_dark", 0, w.L, zg, zh)
        with K.tinted(DARK):
            w.quad(K, "lo", "cf_mullion_silver", 0, w.L, zh, zr)
    K.poly("lo", "cf_roof_white", ring, zr)
    with K.tinted((0.6, 0.6, 0.6)):
        K.poly("lo", "cf_precast_cream", ring, zf, up=False)
        for x, y in ((17.9, 63.0), (18.6, 74.0)):              # supports over the dip [inferred]
            ak.prism(K, mk.rect(x, y, 0.6, 0.6, 15), -4.5, zf, "cf_precast_cream", tag="hi")


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Administration Building", storeys=2,
                  notes="2 storeys + basement. Heights from NRCan HRDEM LiDAR (roof 8.65 m, vault ridge 11.35 m "
                        "above floor 01), facades from Google Street View (UC Geospatial, Jun-Jul 2026), roof "
                        "from Esri imagery. Walls on the floor 02 plan outline; OSM ring = roof overhang. "
                        "SSE face inferred. See refpack/REFS.md")


if __name__ == "__main__":
    main()
