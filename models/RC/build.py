"""RC (Rozsa Centre) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/RC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: RC.blend, RC.glb (hi), RC_md.glb, RC_lo.glb, meta.json, renders/.
Sources and every [lidar] / [seen] / [inferred] mark: refpack/REFS.md.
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
    # UCalgary oblique aerial from the W (2012, view only); 7 roof points, rms 10 px
    "vo1_uc_aerial": ({"loc": (-707.17, 112.45, 472.44), "euler": (0.982, -0.036, -1.696), "lens": 235.08},
                      (768, 457)),
    # Street View (view-only, Jul 2026 UC Geospatial); URL @lat,lon,<a>,<vfov>y,<heading>h,<tilt>t; pano x, y from lat/lon
    "sv_N_main_far": ak.sv_cam(9.5, 58.1, 2.5, 188, 0, 25, (768, 346)),     # @51.0770027,-114.1313825,1114a,25y,188h,90t
    "sv_S_face": ak.sv_cam(4.4, -62.0, 1.1, 344, 0, 80, (768, 346)),        # @51.0759052,-114.1314546,1111a,80y,344h,90t
    "sv_S_door_zoom": ak.sv_cam(4.4, -62.0, 1.1, 350, 0, 28, (768, 346)),   # same pano, 28y,350h
    "sv_SW_zoom": ak.sv_cam(-30.7, -62.0, 1.1, 38, 0, 30, (768, 346)),      # @51.0759164,-114.1319567,1112a,30y,38h
    # straight down, matches refs/view_only/vo_esri_top.jpg (120 x 120 m around the origin)
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 162.0), (768, 768)),
}
LO_MERGE = {"cf_sandstone": "cf_stucco", "cf_trim_white": "cf_stucco", "cf_roof_gravel": "cf_stucco",
            "cf_mullion_silver": "cf_glass_dark", "cf_rooftop_mech": "cf_ribbed_silver"}

# -------------------------------------------------------------------- BUILD ----
# Rozsa Centre (1997, Culham Pedersen Valentine). z = 0 = N entrance grade = LiDAR datum + 1.5 m.
WALL, BASE, SEAM, GRAVEL = "cf_stucco", "cf_sandstone", "cf_ribbed_silver", "cf_roof_gravel"
TRIM, GLASS, FRAME, MECH = "cf_trim_white", "cf_glass_dark", "cf_mullion_silver", "cf_rooftop_mech"
TAN = (0.86, 0.80, 0.70)         # tan block base [seen ref2, UC aerial]
BLUE = (0.84, 0.88, 0.96)        # blue-grey standing seam of the wing and pyramids [seen UC aerial, Esri]


def grade(x, y):
    """Ground plane fitted to the LiDAR DTM 4 m around the walls (rms 0.26 m): N 0, S tip -1.4 [lidar]."""
    return min(0.0, 0.00106 * x + 0.01845 * y - 0.50)


# Footprint split along roof levels (OSM way/4976661 cut with shapely; CCW). top = parapet / eave top.
ZONES = {
    "MAIN": dict(roof=4.8, top=5.4, ring=[
        (-23.06, -0.16), (-23.61, -0.52),
        (-9.59, -25.28), (-18.27, -30.24), (-6.89, -50.08), (5.64, -42.95), (6.18, -43.99), (26.11, -32.62),
        (23.21, -27.48), (26.81, -25.46), (28.5, -18.5), (21.4, -18.5), (21.4, -3.5), (21.4, 1.39), (13.6, 15.36),
        (10.92, 13.95), (9.98, 15.59), (8.58, 18.04), (-0.9, 18.79), (-2.39, 17.94), (1.39, 11.47), (-19.13, -0.37)]),
    # link between the pavilion and the wing (W entrance) [lidar 6.2-6.4]
    "LINK": dict(roof=5.8, top=6.3, ring=[
        (-23.06, -0.16), (-19.13, -0.37), (-22.7, 6.37), (-24.42, 5.39), (-26.06, 8.26), (-27.5, 7.49)]),
    # W pavilion: the whole OSM cross stands at 6.6 [lidar 6.2-6.7 on the arms], cut from the link along u = -20.07
    "PAV": dict(roof=5.9, top=6.6, ring=[
        (-32.21, -2.71), (-30.4, -1.67), (-29.22, -3.8), (-23.61, -0.52), (-23.06, -0.16), (-27.5, 7.49),
        (-28.62, 9.41), (-34.66, 5.92), (-33.62, 4.09), (-35.4, 3.1)]),
    "OCT": dict(roof=5.6, top=6.3, ring=[
        (-1.13, 25.21), (-2.18, 20.95), (-0.9, 18.79), (8.58, 18.04), (9.73, 21.97), (7.28, 26.77), (3.87, 27.8)]),
    "EBLK": dict(roof=6.4, top=6.8, ring=[
        (34.55, -7.05), (32.31, -4.71), (32.07, -3.5), (21.4, -3.5), (21.4, -18.5), (28.5, -18.5), (28.63, -17.97)]),
    "NELOW": dict(roof=3.4, top=3.7, ring=[
        (27.49, 2.27), (22.49, -0.56), (21.4, 1.39), (21.4, -3.5), (32.07, -3.5), (31.4, -0.08), (31.3, 0.56),
        (31.17, 1.45), (30.93, 2.99)]),
    # Husky Oil Great Hall: gable roof, ridge along the NW road face [lidar ridge 9.7, eave 5.6; seen UC aerial]
    "WING": dict(roof=None, top=5.6, ring=[(-26.21, 12.98), (-22.7, 6.37), (-19.13, -0.37), (1.39, 11.47), (-6.23, 24.51)]),
}
WING4, WING_RIDGE = [(-19.13, -0.37), (1.39, 11.47), (-6.23, 24.51), (-26.21, 12.98)], 9.7
RT_SIDE = [(28.5, -18.5), (28.63, -17.97), (34.55, -7.05), (32.31, -4.71), (32.07, -3.5), (31.4, -0.08)]
# Eckhardt-Gramatte Hall: 32 x 25 m gable box on the flat roof, lean-to roofs over both ends [lidar profiles]
HALL = dict(c=(3.13, -13.5), ang=-60.3, s=16.0, t=12.5, eave=9.6, ridge=16.3, lean=21.5, lean_z=5.4)
PAV_C, PAV_ANG = (-27.85, 2.85), 29.9            # W pavilion pyramid: 7 m square, apex 9.1 [lidar, Esri]
OCT_C = (4.5, 22.3)                              # N entrance octagon pyramid: 5 m square, apex 9.4 [lidar, Esri]


def frame_pt(c, ang, s, t):
    a = math.radians(ang)
    return (c[0] + s * math.cos(a) - t * math.sin(a), c[1] + s * math.sin(a) + t * math.cos(a))


def pyramid(K, c, side, ang, z, apex, mat, tag="lo"):
    """Square pyramid roof (blue-grey) on a white curb."""
    h = side / 2
    ring = [frame_pt(c, ang, su * h, sv * h) for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    with K.tinted(BLUE):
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


# Entrances: (zone, wall index) -> opening u0..u1 and ak.entrance kwargs. The facade leaves the hole empty.
EWALL = ak.Wall((31.4, -0.08), (30.93, 2.99))                           # E end of the link: 3 collinear OSM edges
ENT = {
    # main, short ENE wall beside the octagon [OSM node 'main' at its S end; plan marker]; canopy [inferred]
    ("MAIN", 16): dict(u=(0.3, 2.5), doors=2, head=2.3, top=2.7, recess=0.3,
                       canopy=dict(out=1.6, z=3.1, thick=0.25, mat=TRIM)),
    # W entrance in the pavilion/wing link notch [plan marker; no OSM node; look inferred]
    ("LINK", 3): dict(u=(0.5, 2.8), doors=2, head=2.3, top=2.6, recess=0.3),
    # E entrance at the end of the NE link [OSM node, double door level 0]; three steps down to grade [inferred]
    ("NELOW", 5): dict(u=(0.4, 2.7), doors=2, head=2.3, top=2.6, recess=0.3,
                       steps=dict(ground=-0.44, n=3, run=0.3, landing=1.1)),
    # S service face (MAIN wall 4, SSE end of the S block) [seen sv Jul 2026: sv_S_door_zoom, sv_S_face]: one grey steel
    # single leaf door (no glass, no transom) up 2 steps with a pipe rail, and a yellow roll-up dock door (about 3 x 3.5 m)
    # in a deep recess on a raised concrete dock. Wall position along the face from the pano heading [inferred, +-1 m].
    ("MAIN", 4): [
        dict(u=(3.7, 5.0), doors=1, leaf=1.0, head=2.1, top=2.2, recess=0.1, dz=0.5, glass=(TRIM, (0.5, 0.52, 0.55)),
             steps=dict(ground=-0.0, n=2, run=0.3, landing=0.9, u=(3.6, 5.1), rails=[5.1])),
        dict(u=(5.6, 8.9), doors=1, leaf=2.95, head=3.5, top=3.6, recess=0.5, dz=1.0, dock=1.0,
             glass=(TRIM, (0.95, 0.72, 0.04))),
    ],
}
# The SW wall of the S block (MAIN wall 3) has no door: windows only [seen sv Jul 2026: sv_SW_zoom]
EWALL_SKIP = {("NELOW", 6), ("NELOW", 7)}
_M = ak.walls(ZONES["MAIN"]["ring"])
CAMERAS |= {
    "ent_NE": eye(_M[16], 1.4, 9.0, 2.5, tz=1.5),
    "ent_W": eye(ak.walls(ZONES["LINK"]["ring"])[3], 1.65, 1.0, 3.0, tz=1.4),
    "ent_E": eye(EWALL, 1.55, 9.0, 2.0, tz=1.4),
    "ent_S": eye(_M[4], 5.6, 9.0, -1.5, z=1.7, tz=0.6),
}


def entrance_wall(K, w, g, zb, top, openings, es):
    """Facade with a hole u0..u1 per entrance for ak.entrance: tan base and panels between (windows kept), wall over it."""
    es = es if isinstance(es, list) else [es]
    e = es[0]
    u0, u1 = e["u"]
    kw = {k: v for k, v in e.items() if k not in ("u", "dz", "dock")}
    z = e.get("dz", 0.0) + (g if "dz" in e else 0.0)
    if "steps" in kw:
        kw["steps"] = dict(kw["steps"], ground=z - 0.5)
    if "canopy" in kw:
        kw["canopy"] = dict(kw["canopy"], u=(max(u0 - 0.5, 0.0), min(u1 + 0.5, w.L)))
    if e.get("dock"):                                                   # raised concrete dock in front of the roll-up door
        with K.tinted((0.62, 0.62, 0.6)):
            w.box(K, "md", BASE, u0 - 0.3, u1 + 0.3, g - 0.1, z, 0, 1.2)
    ak.entrance(K, w, u0, u1, z=z, glass=kw.pop("glass", GLASS), frame=FRAME, wall=WALL, stone=(BASE, TAN), **kw)
    w.quad(K, "lo", WALL, u0, u1, e["top"], top)
    w.quad(K, "lo", WALL, u0, u1, zb, z)
    lo, hi = 0.0, u0
    sub = ak.Wall(w.p(lo, 0, 0)[:2], w.p(hi, 0, 0)[:2])
    facade(K, sub, g, zb, top, [(o[0], o[1], *o[2:]) for o in openings if o[1] <= hi + 1e-6])
    lo, hi = u1, w.L
    sub = ak.Wall(w.p(lo, 0, 0)[:2], w.p(hi, 0, 0)[:2])
    ops = [(o[0] - lo, o[1] - lo, *o[2:]) for o in openings if o[0] >= lo - 1e-6]
    if es[1:]:
        entrance_wall(K, sub, g, zb, top, ops, [dict(x, u=(x["u"][0] - lo, x["u"][1] - lo)) for x in es[1:]])
    else:
        facade(K, sub, g, zb, top, ops)


def facade(K, w, g, zb, z1, openings=()):
    """White panel wall over a tan block base: punched openings (u0, u1, z0, z1) above the base,
    one horizontal reveal line (md) where no opening crosses it."""
    zbase = g + 1.4                                                     # base ~1.4 m [seen ref2]
    with K.tinted(TAN):
        w.quad(K, "lo", BASE, 0, w.L, zb, zbase)
        ak.band(K, w, zbase - 0.06, zbase, 0.04, BASE, 0.0, w.L, tag="hi")       # base cap
    if openings:
        # one punched() per window group so the lo stand-in band stays on the group (kit gap: it spans
        # first to last opening); ribbons longer than half the wall are clipped at the group boundaries
        narrow = sorted(o for o in openings if o[1] - o[0] < w.L / 2)
        cuts = [(a[1] + b[0]) / 2 for a, b in zip(narrow, narrow[1:]) if b[0] - a[1] > 1.0]
        for a, b in zip([0.0] + cuts, cuts + [w.L]):
            seg = [(max(o[0], a), min(o[1], b), *o[2:]) for o in openings if o[0] < b and o[1] > a]
            ak.punched(K, w, zbase, z1, WALL, seg, GLASS, depth=0.18, mullion=1.0, frame=FRAME, sill=TRIM, u0=a, u1=b)
    else:
        w.quad(K, "lo", WALL, 0, w.L, zbase, z1)
    zr = g + 3.6
    if w.L > 4 and zr < z1 - 0.8 and not any(o[2] < zr + 0.1 and o[3] > zr - 0.1 for o in openings):
        with K.tinted((0.8, 0.8, 0.8)):
            ak.band(K, w, zr, zr + 0.05, 0.015, WALL, 0.02, w.L - 0.02)


def pairs(L, n, g, width=0.8, gap=0.5, z0=1.6, z1=3.4):
    """n pairs of tall narrow windows spread along a wall [seen UC aerial / KartaView: sparse tall slots]."""
    out = []
    for i in range(n):
        uc = L * (i + 1) / (n + 1)
        out += [(uc - gap / 2 - width, uc - gap / 2, g + z0, g + z1), (uc + gap / 2, uc + gap / 2 + width, g + z0, g + z1)]
    return out


def quads(L, n, g, width=1.1, z0=1.6, z1=3.0):
    """n groups of two windows side by side [seen UC aerial, S block]."""
    out = []
    for i in range(n):
        uc = L * (i + 1) / (n + 1)
        out += [(uc - width - 0.1, uc - 0.1, g + z0, g + z1), (uc + 0.1, uc + width + 0.1, g + z0, g + z1)]
    return out


def openings_for(name, w, g):
    """Window layout per exterior wall (by zone and facing); see REFS.md 'Faces'."""
    n = w.n
    if name == "WING" and w.L > 20:                                      # NW road face
        ops = [(1.0, w.L - 1.0, g + 4.0, 5.0)]                           # clerestory under the eave [seen]
        return ops + pairs(w.L, 3, g, z1=3.4)
    if name == "WING":                                                   # SW gable end: one gridded window [seen ref2]
        return [(w.L / 2 - 1.2, w.L / 2 + 1.2, g + 1.5, g + 3.0)] if w.L > 6 else []
    if name == "PAV" and w.L > 5:
        return [(w.L / 2 - 0.35, w.L / 2 + 0.35, g + 1.5, g + 4.6)]      # one tall slot [seen UC aerial]
    if name == "OCT" and w.L > 4:
        return [(w.L / 2 - 0.5, w.L / 2 + 0.5, g + 1.5, g + 4.4)]        # tall lobby windows [seen UC aerial]
    if name != "MAIN" or w.L < 9:
        return []
    if n[0] < -0.8 and abs(w.L - 22.9) < 0.5:                            # SW wall of the S block [seen sv_SW_zoom]
        return [(1.6, 2.5, g + 1.9, g + 3.0), (15.0, 17.4, g + 1.9, g + 3.0)]    # 2-pane small, 3-pane ribbon; u [inferred]
    if n[1] < -0.8 and abs(w.L - 14.4) < 0.5:                            # S service face [seen sv_S_face]
        return [(10.6, 11.5, g + 1.5, g + 4.0)]                          # tall narrow 4-pane right of the dock door
    if n[0] < -0.8:                                                      # WSW faces on University Gate
        return pairs(w.L, 2, g) if w.L > 25 else quads(w.L, 2, g)
    if n[1] < -0.8:                                                      # SSE faces (parking) [inferred]
        return quads(w.L, 2 if w.L > 20 else 1, g)
    if n[0] > 0.8 and n[1] > 0.4:                                        # NE face to the plaza [inferred]
        return quads(w.L, 2, g)
    return []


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
        g = grade(*w.p(w.L / 2, 0, 0)[:2])
        zb = min(grade(*a), grade(*b)) - 0.3
        if all(ak.on_ring(p, RT_SIDE, 0.05, closed=False) for p in (a, b)):
            w.quad(K, "lo", WALL, 0, w.L, zb, Z["top"])                  # against the Reeve Theatre
            continue
        if (name, i) in EWALL_SKIP:
            continue
        if name == "NELOW" and w.n[1] > 0.3:                             # glazed E entrance link [plan: entrance]
            w.quad(K, "lo", WALL, 0, w.L, zb, g)
            ak.curtain(K, w, g, Z["roof"], GLASS, FRAME, mullion=1.5, transoms=[g + 2.5])
            w.quad(K, "lo", WALL, 0, w.L, Z["roof"], Z["top"])
            continue
        if (name, i) in ENT:
            if name == "NELOW":
                w, g = EWALL, grade(31.2, 1.5)
            entrance_wall(K, w, g, zb, Z["top"], openings_for(name, w, g), ENT[(name, i)])
            continue
        facade(K, w, g, zb, Z["top"], openings_for(name, w, g))
    if Z["roof"] is not None:
        ak.parapet(K, Z["ring"], Z["roof"], Z["top"] - Z["roof"], WALL, TRIM, GRAVEL)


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
        with K.tinted((0.8, 0.8, 0.8)):
            for z in (6.4, 8.0):
                d = S + (E - z) / k - 0.3
                ak.band(K, w, z, z + 0.05, 0.015, WALL, L - d, L + d)
    for w in (walls[1], walls[3]):                                       # lean-to eaves
        ak.band(K, w, LZ - 0.3, LZ + 0.02, 0.2, TRIM, 0.0, w.L)


def wing(K):
    """Gable roof: blue-grey planes, white gable triangles (ak.pitched would tint both)."""
    z = ZONES["WING"]["top"]
    A, B, C, D = ((*p, z) for p in WING4)
    R1 = ((A[0] + D[0]) / 2, (A[1] + D[1]) / 2, WING_RIDGE)
    R2 = ((B[0] + C[0]) / 2, (B[1] + C[1]) / 2, WING_RIDGE)
    with K.tinted(BLUE):
        K.face("lo", SEAM, [A, B, R2, R1], (0, 0, 1))
        K.face("lo", SEAM, [C, D, R1, R2], (0, 0, 1))
    K.face("lo", WALL, [D, A, R1], (A[0] - B[0], A[1] - B[1], 0))
    K.face("lo", WALL, [B, C, R2], (B[0] - A[0], B[1] - A[1], 0))
    w4 = ak.walls(WING4)
    for w in (w4[0], w4[2]):                                             # eave fascias
        ak.band(K, w, 5.3, 5.62, 0.3, TRIM)


def roof_details(K):
    pyramid(K, PAV_C, 7.0, PAV_ANG, ZONES["PAV"]["roof"] + 0.3, 9.1, SEAM)
    pyramid(K, OCT_C, 5.0, PAV_ANG, ZONES["OCT"]["roof"] + 0.3, 9.4, SEAM)
    # few rooftop units on the gravel roofs [seen UC aerial: hatches and vents only; positions inferred]
    for c, wd, d, h in (((14.0, -36.0), 1.4, 1.0, 0.8), ((-1.0, -38.0), 1.0, 1.0, 0.6), ((15.0, 5.0), 1.6, 1.2, 0.9),
                        ((27.0, -11.0), 2.0, 1.4, 1.0), ((-12.0, -18.0), 0.9, 0.9, 0.5)):
        z = 4.8 if c[0] < 21 else 6.4
        ak.prism(K, mk.rect(c[0], c[1], wd, d, 29.9), z, z + h, MECH, MECH, tag="hi")


def build():
    K = ak.Kit()
    for name, Z in ZONES.items():
        zone(K, name, Z)
    hall(K)
    wing(K)
    roof_details(K)
    return K


def main(render=True):
    K = build()
    views = {**VIEWS, "vo_ne": (ak.overview(K, 45.0), (640, 480)), "vo_se": (ak.overview(K, 135.0), (640, 480))}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=views,
                  name="Rozsa Centre", storeys=1,
                  notes="Heights from NRCan HRDEM 1 m LiDAR (2020); roofs from Esri imagery and a UCalgary aerial; "
                        "W/SW faces from KartaView; E, S and NE window layout inferred")


if __name__ == "__main__":
    main()
