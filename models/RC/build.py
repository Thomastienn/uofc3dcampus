"""RC (Rozsa Centre) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/RC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: RC.blend, RC.glb (hi), RC_md.glb, RC_lo.glb, meta.json, renders/.
Sources and every [lidar] / [seen] / [inferred] mark: refpack/REFS.md.
White panels over a split-face stone base with one level top (3 m high at the S yard, 1.5 m at the N doors); windows
are one family of gridded dark glass, placed with cameras fitted to the Jul 2026 panos and the 2012 aerial.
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
REFS = 2                         # committable reference photos in refs/
CAMERAS = {
    # Qyd winter aerial crop from the SSW (CC BY 2.5); hand-set camera (too few sharp points for a fit)
    "ref1_qyd_aerial": (((201.6, -1249.5, 842.8), (18.0, -19.5, 4.0), 465.0), (750, 450)),
    # KartaView frame 229548021 (CC BY-SA 4.0) from the SW road: W pavilion and wing gable; 5-point fit, rms 8 px
    "ref2_kv_229548021": ({"loc": (-19.94, -55.0, 0.9), "euler": (1.718, -0.117, 0.104), "lens": 46.48},
                          (768, 432)),
}
VIEWS = {
    # UCalgary oblique aerial from the W (2012, view only); 12 corner points, rms 3 px of 1024
    "vo1_uc_aerial": ({"loc": (-698.48, 25.27, 445.73), "euler": (0.9966, 0.0426, -1.6247), "lens": 228.83},
                      (1024, 609)),
    # Street View (view-only, Jul 2026 UC Geospatial); URL @lat,lon,<a>,<vfov>y,<heading>h,<tilt>t; pano x, y from lat/lon
    "sv_N_main_far": ak.sv_cam(9.5, 58.1, 2.5, 188, 0, 25, (768, 346)),     # @51.0770027,-114.1313825,1114a,25y,188h,90t
    # position, height and heading of the next five fitted to 4-7 wall corners and windows each (rms 2-6 px of 1280)
    "sv_N_h165": ak.sv_cam(8.9, 57.1, 2.3, 165.5, -0.4, 25, (1280, 577)),   # @51.0770027,-114.1313825,25y,165h,90t
    "sv_N_west": ak.sv_cam(45.7, 10.6, 1.9, 213.4, 0.9, 80, (1280, 720)),   # RT/refs/view_only: @51.076597,-114.1308257,80y,215h
    "sv_S_face": ak.sv_cam(3.7, -67.5, 0.5, 343.1, 2.3, 80, (1280, 577)),   # @51.0759052,-114.1314546,1111a,80y,344h,90t
    "sv_S_door_zoom": ak.sv_cam(3.7, -67.5, 0.5, 348.6, 1.7, 28, (1280, 577)),   # same pano, 28y,350h
    "sv_SW_zoom": ak.sv_cam(-38.6, -60.6, 0.1, 47.7, 1.3, 30, (1280, 577)),      # @51.0759164,-114.1319567,1112a,30y,38h
    # straight down, matches refs/view_only/vo_esri_top.jpg (120 x 120 m around the origin)
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 162.0), (768, 768)),
}
LO_MERGE = {"cf_sandstone": "cf_trim_white", "cf_aggregate": "cf_trim_white", "cf_mullion_silver": "cf_glass_dark"}

# -------------------------------------------------------------------- BUILD ----
# Rozsa Centre (1997, Culham Pedersen Valentine). z = 0 = N entrance grade = LiDAR datum + 1.5 m.
WALL, BASE, SEAM, GRAVEL = "cf_trim_white", "cf_sandstone", "cf_ribbed_silver", "cf_aggregate"      # the aggregate has the light grey-tan of this gravel
TRIM, GLASS, FRAME = "cf_trim_white", "cf_glass_dark", "cf_mullion_silver"
STONE_TOP = 1.5                  # one level all round, 3 m above the yard in the S [seen, fits of all Jul 2026 panos: 1.4-1.7]
HEAD = 3.4                       # window heads on the 5.4 m blocks [seen, same fits: 3.35-3.6]
JOINT = (0.80, 0.80, 0.78)       # horizontal panel joints
CONCRETE = (0.72, 0.71, 0.67)    # on cf_trim_white: dock, planter
LO_STONE, LO_GRAVEL = (0.79, 0.73, 0.61), (0.67, 0.62, 0.56)    # the lo tier has no stone or gravel material: tinted wall


def grade(x, y):
    """Ground plane fitted to the LiDAR DTM 4 m around the walls (rms 0.26 m): N 0, S tip -1.4 [lidar]."""
    return min(0.0, 0.00106 * x + 0.01845 * y - 0.50)


# Footprint split along roof levels (OSM way/4976661 cut with shapely; CCW). top = parapet / eave top.
ZONES = {
    "MAIN": dict(roof=4.8, top=5.4, ring=[
        (-23.06, -0.16), (-23.61, -0.52),
        (-9.59, -25.28), (-18.27, -30.24), (-6.89, -50.08), (5.64, -42.95), (6.18, -43.99), (26.11, -32.62),
        (23.21, -27.48), (26.81, -25.46), (28.5, -18.5), (21.4, -18.5), (21.4, -3.5), (22.49, -0.56), (13.6, 15.36),
        (10.92, 13.95), (9.98, 15.59), (8.58, 18.04), (-0.9, 18.79), (-2.39, 17.94), (0.29, 13.38), (-20.23, 1.54),
        (-19.13, -0.37)]),
    # link between the pavilion and the wing (W entrance) [lidar 6.2-6.4]
    "LINK": dict(roof=5.8, top=6.3, ring=[
        (-23.06, -0.16), (-19.13, -0.37), (-20.23, 1.54), (-22.7, 6.37), (-24.42, 5.39), (-26.06, 8.26), (-27.5, 7.49)]),
    # W pavilion: the whole OSM cross stands at 6.6 [lidar 6.2-6.7 on the arms], cut from the link along u = -20.07
    "PAV": dict(roof=5.9, top=6.6, ring=[
        (-32.21, -2.71), (-30.4, -1.67), (-29.22, -3.8), (-23.61, -0.52), (-23.06, -0.16), (-27.5, 7.49),
        (-28.62, 9.41), (-34.66, 5.92), (-33.62, 4.09), (-35.4, 3.1)]),
    "OCT": dict(roof=5.6, top=6.3, ring=[
        (-1.13, 25.21), (-2.18, 20.95), (-0.9, 18.79), (8.58, 18.04), (9.73, 21.97), (7.28, 26.77), (3.87, 27.8)]),
    "EBLK": dict(roof=6.4, top=6.8, ring=[
        (34.55, -7.05), (32.31, -4.71), (32.07, -3.5), (21.4, -3.5), (21.4, -18.5), (28.5, -18.5), (28.63, -17.97)]),
    "NELOW": dict(roof=3.4, top=3.7, ring=[
        (27.49, 2.27), (22.49, -0.56), (21.4, -3.5), (32.07, -3.5), (31.4, -0.08), (31.3, 0.56),
        (31.17, 1.45), (30.93, 2.99)]),
    # Husky Oil Great Hall: end walls and the lower road wall with its parapet; the gable stands behind it, see wing()
    "WING": dict(roof=None, top=5.0, ring=[(-26.21, 12.98), (-22.7, 6.37), (-20.23, 1.54), (0.29, 13.38), (-6.23, 24.51)]),
}
RT_SIDE = [(28.5, -18.5), (28.63, -17.97), (34.55, -7.05), (32.31, -4.71), (32.07, -3.5), (31.4, -0.08)]
# Eckhardt-Gramatte Hall: 32 x 25 m gable box on the flat roof, lean-to roofs over both ends [lidar profiles]
HALL = dict(c=(3.13, -13.5), ang=-60.3, s=16.0, t=12.5, eave=9.6, ridge=16.3, lean=21.5, lean_z=5.4)
PAV_C, PAV_ANG = (-27.85, 2.85), 29.9            # W pavilion pyramid: 7 m square, apex 9.1 [lidar, Esri]
OCT_C = (4.5, 22.3)                              # N entrance octagon pyramid: 5 m square, apex 9.4 [lidar, Esri]


def frame_pt(c, ang, s, t):
    a = math.radians(ang)
    return (c[0] + s * math.cos(a) - t * math.sin(a), c[1] + s * math.sin(a) + t * math.cos(a))


def pyramid(K, c, side, ang, z, apex, mat, tag="lo"):
    """Square pyramid roof on a white curb."""
    h = side / 2
    ring = [frame_pt(c, ang, su * h, sv * h) for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        K.face(tag, mat, [(*ring[i], z), (*ring[(i + 1) % 4], z), (*c, apex)], (0, 0, 1))
    ak.prism(K, ak.offset_ring(ring, 0.05), z - 0.3, z, TRIM, tag=tag)


def shared(w, name):
    """Highest other zone whose ring holds this wall's midpoint (None = exterior)."""
    m = w.p(w.L / 2, 0, 0)[:2]
    best = None
    for other, Z in ZONES.items():
        if other != name and ak.on_ring(m, Z["ring"], 0.05):
            best = Z if best is None or Z["top"] > best["top"] else best
    return best


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


# Entrances: (zone, wall index) -> doors: hole u0..u1 x z..top, the rest are ak.entrance kwargs.
EWALL = ak.Wall((31.4, -0.08), (30.93, 2.99))                           # E end of the link: 3 collinear OSM edges
ENT = {
    # main, short ENE wall beside the octagon [OSM node 'main' at its S end; plan marker]; canopy [inferred]
    ("MAIN", 16): [dict(u=(0.3, 2.5), z=0.0, doors=2, head=2.3, top=2.7, recess=0.3,
                        canopy=dict(out=1.6, z=3.1, thick=0.25, mat=TRIM, u=(0.0, 2.82)))],
    # W entrance in the pavilion/wing link notch [plan marker; no OSM node; look inferred]
    ("LINK", 4): [dict(u=(0.5, 2.8), z=0.0, doors=2, head=2.3, top=2.6, recess=0.3)],
    # E entrance at the end of the NE link [OSM node, double door level 0]: set back beside a square stone-and-white
    # pier, small panes in the leaves, gridded side lights and transom, no canopy [seen RT sv_N_west, Jul 2026]
    ("NELOW", 4): [dict(u=(0.1, 2.3), z=0.0, doors=2, leaf=0.85, head=2.1, top=2.55, recess=0.6, panes=(2, 5),
                        steps=dict(ground=-0.44, n=2, run=0.3, landing=1.1, u=(0.0, 2.3)))],
    # S service face [seen sv_S_door_zoom, sv_S_face, Jul 2026]: grey steel door and yellow roll-up door, both on the
    # dock at -0.75; u from the fitted pano (+-0.5 m)
    ("MAIN", 4): [
        dict(u=(7.75, 8.8), z=-0.75, doors=1, leaf=0.85, head=1.35, top=1.45, recess=0.1, glass=(TRIM, (0.5, 0.52, 0.55))),
        dict(u=(9.55, 12.4), z=-0.75, doors=1, leaf=2.65, head=3.2, top=3.3, recess=0.5, glass=(TRIM, (0.95, 0.72, 0.1))),
    ],
}
EWALL_SKIP = {("NELOW", 5), ("NELOW", 6)}
_M = ak.walls(ZONES["MAIN"]["ring"])
CAMERAS |= {
    "ent_NE": eye(_M[16], 1.4, 9.0, 2.5, tz=1.5),
    "ent_W": eye(ak.walls(ZONES["LINK"]["ring"])[4], 1.65, 1.0, 3.0, tz=1.4),
    "ent_E": eye(EWALL, 1.55, 9.0, 2.0, tz=1.4),
    "ent_S": eye(_M[4], 10.3, 11.0, -3.0, z=0.4, tz=0.6),
}


# Windows per wall: (u0, u1, sill, head, columns, rows). One family everywhere: dark glass, thin pale bars, cut a little
# into the stone. u and z from cameras fitted to each photo (+-0.4 m).
LOW = STONE_TOP - 0.35
WINDOWS = {
    ("MAIN", 1): [(1.9, 4.5, LOW, HEAD, 2, 4)],                          # [seen ref2, 2018]; the rest hides behind spruces
    ("MAIN", 2): [(4.1, 5.4, 2.1, 3.3, 1, 2)],                           # [seen UC aerial, 2012]
    ("MAIN", 3): [(2.1, 4.8, 2.1, HEAD, 2, 2), (16.4, 19.1, 2.1, HEAD, 2, 2)],    # [seen sv_SW_zoom, 2026; width UC aerial]
    ("MAIN", 6): [(2.4, 3.55, -0.2, HEAD, 1, 6), (11.1, 12.25, LOW, HEAD, 1, 4), (16.75, 17.9, LOW, HEAD, 1, 4)],
    ("MAIN", 13): [(2.3, 4.8, LOW, HEAD + 0.1, 2, 4), (7.9, 10.4, LOW, HEAD + 0.1, 2, 4)],    # [seen sv_N_h165, RT sv_N_west]
    ("MAIN", 14): [(0.8, 2.25, LOW, HEAD, 1, 4)],                        # [seen sv_N_h165; sill hidden by a sign]
    ("NELOW", 0): [(1.35, 4.15, 0.95, 2.7, 3, 4)],                       # [seen sv_N_h165]
    ("OCT", 4): [(1.75, 3.3, LOW, HEAD + 0.1, 1, 4)],                    # [seen sv_N_main_far]
    ("OCT", 6): [(1.75, 3.3, LOW, HEAD + 0.1, 1, 4)],                    # [seen UC aerial, sv_N_main_far]
    ("PAV", 6): [(2.8, 4.15, STONE_TOP, 4.5, 1, 5)],                     # [seen UC aerial]
    ("PAV", 9): [(2.75, 4.1, STONE_TOP, 4.5, 1, 5)],                     # [seen UC aerial, ref2]
    ("WING", 4): [(2.2, 5.0, LOW, 3.15, 2, 4), (6.6, 16.4, LOW, 3.15, 8, 4), (18.0, 20.8, LOW, 3.15, 2, 4)],   # [seen UC aerial]
}


def free(w, items, z0, z1):
    """Stretches of wall w that no item (u0, u1, z0, z1) crosses between z0 and z1."""
    u, out = 0.0, []
    for a, b, za, zb in sorted(i[:4] for i in items):
        if za < z1 and zb > z0:
            out.append((u, a))
            u = b
    return [(a, b) for a, b in [*out, (u, w.L)] if b - a > 0.02]


def window(K, w, a, b, za, zb, cols, rows, d=0.15):
    """Recessed glass with white reveals and a grid of thin pale bars; flat glass in lo."""
    t, P = (*w.t, 0), w.p
    w.quad(K, "lo_only", GLASS, a, b, za, zb)
    w.quad(K, "md", GLASS, a, b, za, zb, o=-d)
    for u, f in ((a, t), (b, tuple(-c for c in t))):
        K.face("md", TRIM, [P(u, 0, za), P(u, -d, za), P(u, -d, zb), P(u, 0, zb)], f)
    for z, f in ((zb, (0, 0, -1)), (za, (0, 0, 1))):
        K.face("md", TRIM, [P(a, 0, z), P(b, 0, z), P(b, -d, z), P(a, -d, z)], f)
    for i in range(cols + 1):
        u = min(max(a + i * (b - a) / cols, a + 0.03), b - 0.03)
        w.box(K, "md", TRIM, u - 0.03, u + 0.03, za, zb, -d, -d + 0.07)
    for i in range(rows + 1):
        z = min(max(za + i * (zb - za) / rows, za + 0.025), zb - 0.025)
        w.box(K, "md", TRIM, a, b, z - 0.025, z + 0.025, -d, -d + 0.06)


def facade(K, w, zb, z1, windows=(), doors=()):
    """White panels over a stone base up to STONE_TOP, with holes for windows and doors, a ledge and two panel joints."""
    holes = [o[:4] for o in windows] + [(*d["u"], d["z"], d["top"]) for d in doors]
    for z0, zt, mat in ((zb, STONE_TOP, BASE), (STONE_TOP, z1, WALL)):
        zs = sorted({z0, zt, *(z for h in holes for z in h[2:] if z0 < z < zt)})
        for a, b in zip(zs, zs[1:]):
            for u0, u1 in free(w, holes, a, b):
                if mat == WALL:
                    w.quad(K, "lo", WALL, u0, u1, a, b)
                    continue
                w.quad(K, "md", BASE, u0, u1, a, b)
                with K.tinted(LO_STONE):
                    w.quad(K, "lo_only", TRIM, u0, u1, a, b)
    for u0, u1 in free(w, holes, STONE_TOP - 0.07, STONE_TOP):
        w.box(K, "md", BASE, u0, u1 + (0.05 if u1 == w.L else 0), STONE_TOP - 0.07, STONE_TOP, 0, 0.05)
    with K.tinted(JOINT):
        for z in (z1 - 1.1, HEAD + 0.12) if w.n[1] < 0.3 else (z1 - 1.1,):   # the N faces show the upper joint only [seen]
            for u0, u1 in free(w, holes, z, z + 0.04) if z < z1 - 0.4 else ():
                w.quad(K, "md", WALL, u0, u1, z, z + 0.04, o=0.012)
    for o in windows:
        window(K, w, *o)
    for d in doors:
        kw = {k: v for k, v in d.items() if k not in ("u", "z", "panes")}
        ak.entrance(K, w, *d["u"], z=d["z"], glass=kw.pop("glass", GLASS), frame=FRAME, wall=WALL, stone=(TRIM, CONCRETE), **kw)
        if "panes" in d:                                                 # bars over each leaf
            (nu, nz), mid, g = d["panes"], sum(d["u"]) / 2, -d["recess"]
            for a in (mid - d["leaf"] + 0.1, mid + 0.1):
                b = a + d["leaf"] - 0.2
                for i in range(1, nu):
                    u = a + i * (b - a) / nu
                    w.box(K, "hi", TRIM, u - 0.03, u + 0.03, d["z"] + 0.26, d["head"] - 0.12, g, g + 0.03)
                for i in range(1, nz):
                    z = d["z"] + 0.26 + i * (d["head"] - 0.38 - d["z"]) / nz
                    w.box(K, "hi", TRIM, a, b, z - 0.03, z + 0.03, g, g + 0.035)


def flat_roof(K, ring, z, h):
    """Gravel roof behind a white parapet; lo draws the gravel as tinted wall material."""
    ak.parapet(K, ring, z, h, WALL, TRIM, GRAVEL, tag="md")
    inner = ak.offset_ring(ring, -0.3)
    for i, w in enumerate(ak.walls(inner)):
        j = (i + 1) % len(ring)
        w.quad(K, "lo_only", WALL, 0, w.L, z, z + h, facing=-1)
        K.face("lo_only", TRIM, [(*ring[i], z + h), (*ring[j], z + h), (*inner[j], z + h), (*inner[i], z + h)], (0, 0, 1))
    with K.tinted(LO_GRAVEL):
        K.poly("lo_only", TRIM, inner, z)


def zone(K, name, Z):
    for i, w in enumerate(ak.walls(Z["ring"])):
        other = shared(w, name)
        if other is not None and other["top"] >= Z["top"]:
            continue                                                     # interior: the taller zone draws it
        if other is not None and other["roof"] is None:
            continue                                                     # against the wing's gable triangle
        if other is not None:                                            # wall rising over a lower roof
            w.quad(K, "lo", WALL, 0, w.L, other["roof"], Z["top"])
            continue
        a, b = w.p(0, 0, 0)[:2], w.p(w.L, 0, 0)[:2]
        zb = min(grade(*a), grade(*b)) - 0.3
        if all(ak.on_ring(p, RT_SIDE, 0.05, closed=False) for p in (a, b)):
            w.quad(K, "lo", WALL, 0, w.L, zb, Z["top"])                  # against the Reeve Theatre
            continue
        if (name, i) in EWALL_SKIP:
            continue
        if (name, i) in ENT and name == "NELOW":
            w = EWALL
        facade(K, w, zb, Z["top"], WINDOWS.get((name, i), ()), ENT.get((name, i), ()))
    if Z["roof"] is not None:
        flat_roof(K, Z["ring"], Z["roof"], Z["top"] - Z["roof"])


def hall(K):
    H = HALL
    P = lambda s, t, z: (*frame_pt(H["c"], H["ang"], s, t), z)   # noqa: E731
    S, T, E, R, L, LZ, Z0 = H["s"], H["t"], H["eave"], H["ridge"], H["lean"], H["lean_z"], 4.8
    ring4 = [frame_pt(H["c"], H["ang"], s, t) for s, t in ((-S, -T), (S, -T), (S, T), (-S, T))]
    ak.pitched(K, ring4, E, R - E, SEAM, end=WALL)
    us, ut = frame_pt((0, 0), H["ang"], 1, 0), frame_pt((0, 0), H["ang"], 0, 1)
    for sg in (-1, 1):
        # long wall: gable box plus the shoulders under the lean-tos, one face per side
        K.face("lo", WALL, [P(-L, sg * T, Z0), P(L, sg * T, Z0), P(L, sg * T, LZ), P(S, sg * T, E),
                            P(-S, sg * T, E), P(-L, sg * T, LZ)], (ut[0] * sg, ut[1] * sg, 0))
        # lean-to roof over the hall end and its low end wall
        K.face("lo", SEAM, [P(sg * S, -T, E), P(sg * S, T, E), P(sg * L, T, LZ), P(sg * L, -T, LZ)], (0, 0, 1))
        K.face("lo", WALL, [P(sg * L, -T, Z0), P(sg * L, T, Z0), P(sg * L, T, LZ), P(sg * L, -T, LZ)],
               (us[0] * sg, us[1] * sg, 0))
    walls = ak.walls([frame_pt(H["c"], H["ang"], s, t) for s, t in ((-L, -T), (L, -T), (L, T), (-L, T))])
    k = (E - LZ) / (L - S)                                               # lean-to slope
    for w in (walls[0], walls[2]):                                       # long sides: fascia and reveal lines
        ak.band(K, w, E - 0.35, E + 0.02, 0.3, TRIM, L - S, L + S)
        with K.tinted(JOINT):
            for z in (6.4, 8.0):
                d = S + (E - z) / k - 0.3
                ak.band(K, w, z, z + 0.05, 0.015, WALL, L - d, L + d)
    for w in (walls[1], walls[3]):                                       # lean-to eaves
        ak.band(K, w, LZ - 0.3, LZ + 0.02, 0.2, TRIM, 0.0, w.L)


def wing(K):
    """Great Hall gable: 12 m wide, set 1.9 m behind the road wall, its eave over the strip roof between them
    [seen UC aerial 2012, City aerial 2026: roof 1.4-13.4 m behind the road face; ridge 9.7 lidar]."""
    A, D, C, B = (ZONES["WING"]["ring"][i] for i in (0, 2, 3, 4))         # SW end A -> D, NE end B -> C, road side first
    W, back, eave, ridge, half = math.dist(A, D), 1.9, 5.6, 9.7, 6.0
    mid = back - 0.5 + half
    end = lambda P, Q, d: (P[0] + (Q[0] - P[0]) * d / W, P[1] + (Q[1] - P[1]) * d / W)   # noqa: E731
    zw = eave + (ridge - eave) * 0.5 / half - 0.12                        # wall top, inside the roof plate
    flat_roof(K, [end(A, D, 0), end(A, D, back), end(B, C, back), end(B, C, 0)], 4.4, 0.6)
    n = ak.Wall(B, A).n
    for d, z0, s in ((back, 4.9, 1), (W, 4.8, -1)):                       # long walls under the eaves
        a, b = end(A, D, d), end(B, C, d)
        K.face("lo", WALL, [(*a, z0), (*b, z0), (*b, zw), (*a, zw)], (n[0] * s, n[1] * s, 0))
    for P, Q, w in ((A, D, ak.Wall(A, D)), (B, C, ak.Wall(C, B))):        # gable ends, tan post on the ridge line [seen]
        pts = [(back, 5.0), (W, 5.0), (W, zw), (mid, ridge - 0.12), (back, zw)]
        K.face("lo", WALL, [(*end(P, Q, d), z) for d, z in pts], (*w.n, 0))
        u = mid if P is A else w.L - mid
        w.box(K, "md", BASE, u - 0.15, u + 0.15, 5.1, ridge + 0.45, 0.02, 0.4, back=True)
    t = ak.Wall(A, B).t
    out = lambda p, k: (p[0] + t[0] * 0.3 * k, p[1] + t[1] * 0.3 * k)     # noqa: E731  roof overhang at the gable ends
    R0, R1 = out(end(A, D, mid), -1), out(end(B, C, mid), 1)
    for d, s in ((mid - half, 1), (mid + half, -1)):
        E0, E1 = out(end(A, D, d), -1), out(end(B, C, d), 1)
        dn = 0.22
        K.face("lo", SEAM, [(*E0, eave), (*E1, eave), (*R1, ridge), (*R0, ridge)], (0, 0, 1))
        K.face("md", TRIM, [(*E0, eave - dn), (*E1, eave - dn), (*R1, ridge - dn), (*R0, ridge - dn)], (0, 0, -1))
        K.face("lo", TRIM, [(*E0, eave - dn), (*E1, eave - dn), (*E1, eave), (*E0, eave)], (n[0] * s, n[1] * s, 0))
        for E, R, k in ((E0, R0, -1), (E1, R1, 1)):
            K.face("lo", TRIM, [(*E, eave - dn), (*R, ridge - dn), (*R, ridge), (*E, eave)], (t[0] * k, t[1] * k, 0))


def dock(K, w):
    """Concrete dock in front of both service doors, steps and pipe rail at its W end, bollards, louvre
    [seen sv_S_door_zoom, Jul 2026; depth of the dock inferred]."""
    z, u0, u1, out = -0.75, 7.0, 13.9, 1.9
    with K.tinted(CONCRETE):
        w.box(K, "md", TRIM, u0, u1, z - 0.85, z, 0.05, out)
        for i in range(1, 4):
            w.box(K, "hi", TRIM, u0 - 0.3 * i, u0 - 0.3 * (i - 1), z - 0.85, z - 0.17 * i, 0.4, out)
    o = out - 0.12
    ak.railing(K, [w.p(u0, o, 0)[:2], w.p(9.4, o, 0)[:2]], z, FRAME, h=1.0, post=1.2)
    ak.rod(K, "hi", FRAME, w.p(u0, o, z + 0.97), w.p(u0 - 1.0, o, z + 0.42), 0.025)
    w.box(K, "hi", FRAME, u0 - 1.02, u0 - 0.98, z - 0.9, z + 0.42, o - 0.02, o + 0.02, back=True)
    with K.tinted((0.52, 0.42, 0.36)):
        for u in (8.0, 9.9, 13.2, 14.1):
            w.box(K, "hi", TRIM, u - 0.09, u + 0.09, -1.6, -0.35, out + 0.25, out + 0.43, back=True)
    with K.tinted((0.35, 0.36, 0.38)):
        w.quad(K, "md", TRIM, 8.05, 9.0, 3.4, 4.1, o=0.015)
    for i in range(5):
        w.box(K, "hi", TRIM, 8.05, 9.0, 3.42 + i * 0.14, 3.48 + i * 0.14, 0.015, 0.06)


def details(K):
    pyramid(K, PAV_C, 7.0, PAV_ANG, ZONES["PAV"]["roof"] + 0.3, 9.1, SEAM)
    pyramid(K, OCT_C, 5.0, PAV_ANG, ZONES["OCT"]["roof"] + 0.3, 9.4, SEAM)
    # square pier N of the E door: stone below, white above [seen RT sv_N_west, sv_N_h165]
    w = EWALL
    w.box(K, "md", BASE, 2.3, w.L, -0.9, STONE_TOP, 0, 0.5)
    w.box(K, "lo", WALL, 2.35, w.L - 0.05, STONE_TOP, 3.55, 0, 0.45)
    dock(K, _M[4])
    with K.tinted(CONCRETE):
        _M[13].box(K, "md", TRIM, 13.4, 18.2, -0.8, 0.35, 0.4, 5.0)       # planter box [seen sv_N_h165; plan City aerial 2026]
    # the one hatch that shows on the flat roofs [seen City aerial 2026]
    ak.prism(K, mk.rect(23.6, -24.0, 1.5, 1.5, 29.9), 4.8, 5.3, TRIM, TRIM, tag="hi")


def build():
    K = ak.Kit()
    K.tint[SEAM] = (1.0, 0.99, 0.94)                                    # plain light grey metal [City aerial 2026]
    for name, Z in ZONES.items():
        zone(K, name, Z)
    hall(K)
    wing(K)
    details(K)
    return K


def main(render=True):
    K = build()
    views = {**VIEWS, "vo_ne": (ak.overview(K, 45.0), (640, 480)), "vo_se": (ak.overview(K, 135.0), (640, 480))}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=views,
                  name="Rozsa Centre", storeys=1,
                  notes="Heights from NRCan HRDEM 1 m LiDAR (2020); roofs from City of Calgary (2026) and UCalgary (2012) "
                        "aerials; S, SW and NE faces from Street View (Jul 2026), W faces from KartaView (2018)")


if __name__ == "__main__":
    main()
