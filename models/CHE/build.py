"""CHE (Craigie Hall Block E) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHE/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Remodelled 2026-12-21: straight walls with smooth cream ribs every 1.525 m, flared aggregate panels with a storey
ledge, white sash windows, 11-panel SE end with two cast screens, open S entrance recess, roof from the 2026 aerial.
Outputs in OUT: CHE.blend, CHE.glb (hi), CHE_md.glb, CHE_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/ (ref1_qyd_aerial.jpg)

# Street View (UC Geospatial, Jul 2026) screenshots 1280 x 577 in refs/view_only/. Pano xy from the URL
# lat/lon, z = LiDAR ground at the pano + 2.5 m (REMODEL.md).
SV = (1280, 577)
VIEWS = {
    "vo_sv1": ak.sv_cam(-17.16, -7.44, 2.44, 45, 5, 90, SV),       # SW face from the RT lawn
    "vo_sv1b": ak.sv_cam(-17.16, -7.44, 2.44, 340, 10, 90, SV),    # SW face NW half, RT link
    "vo_sv6b": ak.sv_cam(9.93, -36.57, 0.87, 10, 15, 90, SV),      # SE end and bridge from the SE
    # Photo spheres are placed by hand: these four poses are fitted to the ribs, windows and corners in the photo.
    "vo_ent_S": ak.sv_cam(-8.99, -19.64, 1.96, 61, 0, 60, SV),     # S entrance (sv_S_close)
    "vo_sv_SW": ak.sv_cam(-17.23, -2.42, 2.54, 65, 0, 80, SV),     # SW face straight on (sv_SW)
    "vo_sv_SE": ak.sv_cam(4.41, -33.05, 1.6, 18.5, 0, 80, SV),     # SE end (sv_SE_b)
    "vo_sv_link": ak.sv_cam(-17.23, -2.42, 2.54, 0, 0, 80, (1280, 720)),   # RT link end, first bays (RT sv_E_far)
    "vo_top": (((-5.6, 2.35, 700.0), (-5.6, 2.351, 0.0), 350.0), (768, 768)),   # vs the Esri z20 mosaic
}
CAMERAS = {
    # Qyd aerial crop from the S (refs/ref1_qyd_aerial.jpg, 768 x 512): main roof W and N corners and the
    # penthouse roof corners, as fitted for the old model (rms 7.3 px), z moved to the LiDAR levels.
    "ref1_qyd_aerial": (mk.fit_camera(
        [(-21.64, 19.47, 9.3), (-3.83, 25.6, 9.3), (-5.67, 6.11, 13.25), (3.47, 11.28, 13.25),
         (17.84, -12.85, 13.25), (8.34, -18.33, 13.25)],
        [(148, 190), (268, 163), (262, 205), (330, 188), (430, 300), (360, 328)], (768, 512)), (768, 512)),
}
LO_MERGE = {"cf_trim_white": "cf_stucco", "cf_brick_buff": "cf_stucco", "cf_glass_clear": "cf_ribbed_dark",
            "cf_mullion_bronze": "cf_ribbed_dark"}

# -------------------------------------------------------------------- BUILD ----
# Frame: no per-block OSM ring; origin = centroid of the CHE plan outlines. z = 0 is floor 01, taken
# 1.45 m over the LiDAR datum (1107.22 m asl), the NE/SW lawn level [lidar]. The bar is laid out on its
# own grid: a along the long axis (bearing 151 deg, towards the SE end), o across it (+o = NE face).
AX, NX = (0.483, -0.876), (0.876, 0.483)
DEG = -61.1                       # bearing of +a as a CCW angle from +x


def P(a, o):
    return (a * AX[0] + o * NX[0], a * AX[1] + o * NX[1])


Z0 = -1.5            # walls run below the lowest ground (S end lawn -1.2) [lidar]
TOP_ROOF = 8.85      # main roof membrane, LiDAR peak 10.3 m over datum [lidar]
TOP = TOP_ROOF + 0.45            # parapet top [seen sv1d]
Z_PH, PH_TOP = 12.9, 13.25       # penthouse roof, LiDAR peak 14.7 m [lidar]
O_SW, O_NE = -9.45, 9.45         # long walls [plan]; the plan's saw-tooth is the ribs: walls and coping run straight [aerial 2026-09]
A_NW, A_NW2, A_NWJ, A_SE = -27.5, -24.2, -28.37, 20.2   # NW end steps (party walls with CHF), SE end [plan]
RING_AO = [(A_NW, O_SW), (A_SE, O_SW), (A_SE, O_NE), (A_NW2, O_NE), (A_NW2, 1.13), (A_NWJ, 1.13), (A_NWJ, -1.49),
           (A_NW, -1.49)]
PITCH, A_LAST = 1.525, 15.6      # rib grid; the rib right of the last window before the S entrance [plan phase, sv_S_close, aerial]
DOOR = (16.75, 18.95)            # S entrance opening along a [plan F01 stair 102Z, seen sv_S_close]
TAN = (0.93, 0.87, 0.81)         # bridge: tan exposed aggregate, browner than the walls [seen sv_SE_b, sv_S_a]

# Craigie Hall precast system, same code in CHE and CHF: smooth cream ribs every ~1.525 m, exposed-aggregate strips
# between them. Heights fitted to sv_SW (2026-05) and CHF sv_W_* (2023-05), +-0.1 m.
RIB_W, RIB_D = 0.24, 0.26
Z_FOOT, Z_LEDGE = 0.15, 4.45                         # panel foot; joint between the storey panels
ROWS = [(1.38, 3.10), (5.65, 7.38)]                  # window sill / head per storey
BLIND = (0.5, 0.5, 0.85, 0.4, 0.5, 0.0)              # drawn part of the window, varied along the wall [seen]
METAL = (0.82, 0.84, 0.84)                           # thin light grey coping and roof joints
MESH = (0.50, 0.545, 0.55)                            # grey-green cast screens


def strip(K, w, a, b, kind, i=0):
    """One bay between rib centres a..b. c: panel per storey flaring out at its foot (ledge); w / u / l: windows on
    both, the upper, the lower storey; j: flat with joints; m: cast screen; p: plain."""
    ST, WH, P, n = "cf_stucco", "cf_trim_white", w.p, (*w.n, 0)
    rows = [r for r, ok in zip(ROWS, (kind in "wl", kind in "wu")) if ok]
    if kind == "m":
        with K.tinted(MESH):
            w.quad(K, "lo", ST, a, b, Z0, TOP)
    elif not rows:
        w.quad(K, "lo", ST, a, b, Z0, TOP)
    if kind == "c":
        for z in (Z_FOOT, Z_LEDGE):
            K.face("md", ST, [P(a, 0.1, z), P(b, 0.1, z), P(b, 0, z + 0.5), P(a, 0, z + 0.5)], n)
            K.face("md", ST, [P(a, 0, z), P(b, 0, z), P(b, 0.1, z), P(a, 0.1, z)], (0, 0, -1))
    joints = {"j": (ROWS[0][1], ROWS[1][1] + 0.2), "u": (ROWS[0][1],)}.get(kind, ())
    with K.tinted((0.45, 0.43, 0.4)):
        for z in joints:
            w.box(K, "hi", ST, a + 0.1, b - 0.1, z - 0.02, z + 0.02, 0, 0.02)
    if not rows:
        return
    c, zs = (a + b) / 2, [Z0, *(z for r in rows for z in r), TOP]
    u0, u1 = c - 0.55, c + 0.55
    for z0, z1 in zip(zs[::2], zs[1::2]):                                  # wall below, between and above
        w.quad(K, "lo", ST, a, b, z0, z1)
    for k, (z0, z1) in enumerate(rows):
        w.quad(K, "lo_only", "cf_glass_clear", a, b, z0, z1)
        w.quad(K, "md", ST, a, u0, z0, z1)
        w.quad(K, "md", ST, u1, b, z0, z1)
        for u, f in ((u0, 1), (u1, -1)):
            K.face("md", WH, [P(u, 0, z0), P(u, -0.1, z0), P(u, -0.1, z1), P(u, 0, z1)], (w.t[0] * f, w.t[1] * f, 0))
        for z, f in ((z0, 1), (z1, -1)):
            K.face("md", WH, [P(u0, 0, z), P(u1, 0, z), P(u1, -0.1, z), P(u0, -0.1, z)], (0, 0, f))
        zb = z1 - (z1 - z0) * BLIND[(i * 2 + k) % len(BLIND)]
        w.quad(K, "md", "cf_glass_clear", u0, u1, z0, zb, o=-0.1)
        with K.tinted((0.78, 0.8, 0.78)):                                 # pale blind behind the glass
            w.quad(K, "md", WH, u0, u1, zb, z1, o=-0.1)
        zm = (z0 + z1) / 2
        for f in ((u0, u0 + 0.09, z0, z1), (u1 - 0.09, u1, z0, z1), (u0 + 0.09, u1 - 0.09, z0, z0 + 0.09),
                  (u0 + 0.09, u1 - 0.09, z1 - 0.09, z1), (u0 + 0.09, u1 - 0.09, zm - 0.035, zm + 0.035)):
            w.quad(K, "md", WH, *f, o=-0.03)                             # white sash frame and meeting rail
        w.box(K, "hi", WH, u0 - 0.03, u1 + 0.03, z0 - 0.06, z0, 0, 0.06)


def rib(K, w, u, z0=None, width=RIB_W):
    a, b, z0, z1, P = u - width / 2, u + width / 2, Z0 if z0 is None else z0, TOP - 0.02, w.p
    t = (*w.t, 0)
    w.quad(K, "lo", "cf_trim_white", a, b, z0, z1, o=RIB_D)
    for s, f in ((a, tuple(-x for x in t)), (b, t)):
        K.face("lo", "cf_trim_white", [P(s, 0, z0), P(s, RIB_D, z0), P(s, RIB_D, z1), P(s, 0, z1)], f)
    K.face("md", "cf_trim_white", [P(a, 0, z1), P(b, 0, z1), P(b, RIB_D, z1), P(a, RIB_D, z1)], (0, 0, 1))


def trims(K, w, u0, u1, foot_end=None):
    """Cream head band under the coping and cream foot, both set behind the rib fronts."""
    w.box(K, "md", "cf_trim_white", u0, u1, TOP - 0.38, TOP - 0.11, 0, 0.05)
    w.box(K, "md", "cf_trim_white", u0, foot_end or u1, Z0, Z_FOOT - 0.01, 0, 0.15)


def flat_roof(K, ring, z, h, roof, tint, t=0.25):
    """Parapet with a thin metal coping round a roof in its own tint."""
    with K.tinted(METAL):
        ak.parapet(K, ring, z, h, "cf_stucco", "cf_trim_white", roof, t=t)
    K.cols[("lo", roof)][-1] = tint                  # parapet() draws the roof last


def roof_joint(K, p, q, z, h=0.12, half=0.13):
    """Raised metal joint between roof areas, from p to q [aerial 2026-09]."""
    j = ak.walls([p, q])[0]
    with K.tinted(METAL):
        j.box(K, "md", "cf_trim_white", 0, j.L, z, z + h, -half, half, back=True)


def long_wall(K, w, u_of, kinds, first=0):
    """Ribs and bays on the shared grid: bay m lies m pitches NW of A_LAST; u_of maps a to the wall."""
    for m, kind in enumerate(kinds, first):
        a, b = sorted((u_of(A_LAST - PITCH * m), u_of(A_LAST - PITCH * (m + 1))))
        strip(K, w, a, b, kind, m // 2)
    for m in range(first, first + len(kinds) + 1):
        rib(K, w, u_of(A_LAST - PITCH * m))


def south_entrance(K, w):
    """S entrance under the bridge landing [seen sv_S_close, sv_S_under, 2026-05]: cream portal round an open recess
    with dark brown stone walls; stairs climb inside it to the door, 3 m behind the face. No handrails.
    Door leaves: 2, brown frames, clear glass [one pane with a mid rail seen; count inferred]."""
    a, b = DOOR[0] - A_NW, DOOR[1] - A_NW
    s, top, gr, deep = A_LAST - A_NW, 2.65, -0.9, 3.0
    for u0, u1, z0, z1 in ((s, a, Z0, TOP), (b, w.L, Z0, TOP), (a, b, Z0, gr), (a, b, top, TOP)):
        w.quad(K, "lo", "cf_stucco", u0, u1, z0, z1)
    Q, t, STONE = w.p, (*w.t, 0), (0.42, 0.42, 0.46)
    with K.tinted(STONE):
        for u, f in ((a, 1), (b, -1)):
            K.face("md", "cf_brick_buff", [Q(u, 0, gr), Q(u, -deep, gr), Q(u, -deep, top), Q(u, 0, top)],
                   tuple(f * x for x in t))
        K.face("md", "cf_brick_buff", [Q(a, 0, top), Q(b, 0, top), Q(b, -deep, top), Q(a, -deep, top)], (0, 0, -1))
    with K.tinted((0.72, 0.72, 0.72)):
        K.face("md", "cf_trim_white", [Q(a, 0, gr), Q(b, 0, gr), Q(b, -deep, gr), Q(a, -deep, gr)], (0, 0, 1))
    w.quad(K, "lo_only", "cf_ribbed_dark", a, b, gr, top)
    back = ak.walls([Q(a, -deep, 0)[:2], Q(b, -deep, 0)[:2]])[0]
    ak.entrance(K, back, 0.0, back.L, doors=2, leaf=0.9, head=2.1, top=top, recess=0.02, glass="cf_glass_clear",
                frame="cf_mullion_bronze", wall=("cf_brick_buff", STONE), stone=("cf_trim_white", (0.72, 0.72, 0.72)),
                steps=dict(ground=gr, n=5, run=0.28, landing=0.7, u=(0.01, back.L - 0.01), rails=[]))
    for u0, u1, z0, z1 in ((a - 0.33, a, Z0, top + 0.25), (b, b + 0.33, Z0, top + 0.25), (a, b, top, top + 0.25)):
        w.box(K, "md", "cf_trim_white", u0, u1, z0, z1, 0, 0.32)
    rib(K, w, w.L - 0.12)                                                  # S corner
    for a_ in (17.125, 18.65):                                      # over the landing roof [aerial]
        rib(K, w, a_ - A_NW, Z_BR1 + 0.02)


_W = ak.walls([P(a, o) for a, o in RING_AO])
CAMERAS["ent_S"] = ((_W[0].p(DOOR[0] - A_NW + 3.1, 9.0, 0.6), _W[0].p(DOOR[0] - A_NW + 1.1, 0, 0.6), 24.0), (1024, 640))

VIEWS["vo_close"] = ((P(16.0, -17.5) + (0.4,), P(18.3, -9.45) + (0.6,), 24.0), (1024, 640))   # steps in the recess, S corner


def build():
    K = ak.Kit()
    K.tint["cf_stucco"] = (0.95, 0.905, 0.84)       # pale beige exposed aggregate [seen sv_SW 2026, CHF sv_W 2023]
    K.tint["cf_trim_white"] = (1.0, 0.98, 0.92)    # smooth cream precast ribs [same]
    K.tint["cf_mullion_bronze"] = (0.9, 1.0, 0.9)
    K.tint["cf_ribbed_dark"] = (0.95, 0.92, 0.76)  # olive-brown ribbed metal [seen RT sv_E_far 2026]
    GRAVEL = (0.71, 0.685, 0.61)                   # grey-beige roof [aerial 2026-09]
    ring = [P(a, o) for a, o in RING_AO]
    sw, se, ne, *party = ak.walls(ring)

    # SW face: 14 window bays, then a blank one beside the stone end of CHF [seen sv_SW, RT sv_E_far]
    long_wall(K, sw, lambda a: a - A_NW, "l" + "cw" * 13 + "c")
    end = A_LAST - PITCH * 28 - A_NW
    sw.quad(K, "lo", "cf_stucco", 0, end, Z0, TOP)
    trims(K, sw, 0, sw.L, A_LAST - A_NW)
    south_entrance(K, sw)
    # SE end: 11 windowless panels, the 6th and 7th are cast screens [seen sv_SE_b; count also in the aerial]
    us = [0.12] + [1.54 * k for k in range(1, 12)]
    for a, b, kind in zip(us, us[1:], "cccccmmcccc"):
        strip(K, se, a, b, kind)
        with K.tinted((0.8, 0.79, 0.76)):                                 # sunk panels in the plinth [seen sv_SE_b]
            se.quad(K, "hi", "cf_trim_white", a + 0.2, b - 0.2, -1.3, -0.12, o=0.17)
    se.quad(K, "lo", "cf_stucco", 0, us[0], Z0, TOP)
    se.quad(K, "lo", "cf_stucco", us[-1], se.L, Z0, TOP)
    rib(K, se, 0.0, width=0.5)                                            # solid S corner
    for u in us[1:]:
        rib(K, se, u)
    trims(K, se, 0, us[-1])
    NE0 = A_SE - A_LAST + 7 * PITCH
    # NE face: same system, 9 window bays; its SE part is CHD's party wall [ribs in the aerial; windows inferred]
    long_wall(K, ne, lambda a: A_SE - a, "cw" * 9 + "c", first=7)
    ne.quad(K, "lo", "cf_stucco", 0, NE0, Z0, TOP)
    end = A_SE - (A_LAST - PITCH * 26)
    ne.quad(K, "lo", "cf_stucco", end, ne.L, Z0, TOP)
    trims(K, ne, NE0, ne.L)
    for w in party:
        w.quad(K, "lo", "cf_stucco", 0, w.L, Z0, TOP)
    flat_roof(K, ring, TOP_ROOF, TOP - TOP_ROOF, "cf_roof_white", GRAVEL)
    roof(K, GRAVEL)
    link(K)
    bridge(K)
    return K


def roof(K, gravel):
    """Penthouse, roof joints and the paler strip beside CHF [aerial 2026-09; penthouse edges also LiDAR]."""
    ph = [P(a, o) for a, o in [(-11.2, -1.95), (16.2, -1.95), (16.2, 8.2), (-11.2, 8.2)]]
    for i, w in enumerate(ak.walls(ph)):
        if i == 3:                                                       # NW wall with a roof door [inferred]
            ak.punched(K, w, TOP_ROOF, PH_TOP, "cf_stucco", [(4.0, 5.0, TOP_ROOF, TOP_ROOF + 2.1)],
                       "cf_ribbed_dark", depth=0.1)
        else:
            w.quad(K, "lo", "cf_stucco", 0, w.L, TOP_ROOF, PH_TOP)
    flat_roof(K, ph, Z_PH, PH_TOP - Z_PH, "cf_roof_white", gravel)
    strip_ = [P(a, o) for a, o in [(-28.1, -1.2), (-27.2, -1.2), (-27.2, -9.2), (-24.35, -9.2), (-24.35, 0.88), (-28.1, 0.88)]]
    with K.tinted((0.72, 0.72, 0.7)):
        ak.prism(K, strip_, TOP_ROOF, TOP_ROOF + 0.06, "cf_roof_white", "cf_roof_white")
    roof_joint(K, P(A_NW2, -9.2), P(A_NW2, 1.1), TOP_ROOF, 0.43, 0.15)
    for (a0, o0), (a1, o1) in (((-24.0, -1.1), (-11.2, -1.1)), ((-9.4, -9.2), (-9.4, -1.95)), ((2.0, -9.2), (2.0, -1.95)),
                               ((11.5, -9.2), (11.5, -1.95)), ((16.2, 0.45), (19.95, 0.45))):
        roof_joint(K, P(a0, o0), P(a1, o1), TOP_ROOF)
    roof_joint(K, P(13.0, -1.75), P(13.0, 8.0), Z_PH)
    for a, o in ((-18.1, -5.9), (-18.4, 4.2)):                            # small vents
        ak.prism(K, mk.rect(*P(a, o), 0.4, 0.4, DEG), TOP_ROOF, TOP_ROOF + 0.5, "cf_ribbed_dark", "cf_ribbed_dark",
                 tag="hi")


# Link to Reeve Theatre, CHE half (OSM way/35961860): glazed one-storey corridor under a dark ribbed fascia
# [seen sv1b, RT sv_E_far]. Ring from the old model: 5 cm past RT's cut edge, its back 0-0.5 m inside the CHE wall.
LINK = [(-25.42, 10.95), (-22.08, 4.77), (-20.6, 5.58), (-15.36, 8.46), (-21.5, 19.3), (-24.51, 17.79),
        (-24.49, 11.49)]
# Bridge to the Art Building, CHE half (OSM way/1323994778): landing over the S entrance plus the deck,
# cut halfway to AB. Tan aggregate fascias, glass ribbon with dark mullions, ribbed soffit, square columns [seen sv6].
BRIDGE = [(-11.09, -20.07), (-8.46, -18.59), (-6.64, -17.82), (-1.94, -15.08), (-1.72, -14.26),
          (2.48, -21.56), (-1.67, -23.95), (6.67, -38.56), (0.58, -40.49)]
Z_LINK = 3.85        # link roof, LiDAR 5.3 m over datum [lidar]
Z_BR0, Z_BRG0, Z_BRG1, Z_BR1 = 3.0, 4.9, 6.9, 7.9   # soffit, glass sill/head, roof (LiDAR 9.4 m) [lidar; bands seen sv6]
SMOKED = (0.5, 0.48, 0.44)                          # dark brown glass of the link and the bridge [seen 2026-05]


def link(K):
    ring = mk.ring(LINK)
    for w in ak.walls(ring):
        pier = 0.8 if math.dist(w.p(w.L, 0, 0)[:2], LINK[3]) < 0.1 else 0.0   # buff brick pier beside CHE [seen]
        with K.tinted(SMOKED):
            w.quad(K, "lo", "cf_glass_clear", 0, w.L - pier, -0.3, 2.7)
        n = max(1, round((w.L - pier) / 1.6))
        for i in range(n + 1):
            u = min(max((w.L - pier) * i / n, 0.05), w.L - pier - 0.05)
            w.box(K, "md", "cf_mullion_bronze", u - 0.04, u + 0.04, -0.3, 2.69, 0, 0.07)
        for z in (-0.02, 1.0, 2.35):                                      # sill, mid and transom rails
            w.box(K, "md", "cf_mullion_bronze", 0, w.L - pier, z - 0.06, z + 0.06, 0, 0.05)
        if pier:
            w.quad(K, "lo", "cf_brick_buff", w.L - pier, w.L, -0.3, 2.7)
        w.quad(K, "lo", "cf_ribbed_dark", 0, w.L, 2.7, Z_LINK + 0.35)
    ak.parapet(K, ring, Z_LINK, 0.35, "cf_ribbed_dark", "cf_ribbed_dark", "cf_roof_white", t=0.2)
    K.cols[("lo", "cf_roof_white")][-1] = (0.62, 0.59, 0.52)              # tan gravel [aerial]


def bridge(K):
    ring = mk.ring(BRIDGE)
    with K.tinted(TAN):
        for w in ak.walls(ring):
            w.quad(K, "lo", "cf_stucco", 0, w.L, Z_BR0, Z_BRG0)
            w.box(K, "md", "cf_stucco", 0, w.L, Z_BR0 + 0.01, 3.9, 0, 0.06)       # lower of the two bands [seen sv_S_a]
            w.quad(K, "lo", "cf_stucco", 0, w.L, Z_BRG1, Z_BR1)
        for a, o in ((12.8, -18.8), (19.6, -18.8), (27.3, -13.4), (27.3, -18.5), (34.5, -13.4), (34.5, -18.5)):
            ak.prism(K, mk.rect(*P(a, o), 0.5, 0.5, DEG), Z0, Z_BR0, "cf_stucco", tag="md")
    with K.tinted(SMOKED):
        for w in ak.walls(ring):
            w.quad(K, "lo", "cf_glass_clear", 0, w.L, Z_BRG0, Z_BRG1)
    for w in ak.walls(ring):
        n = max(1, round(w.L / 1.5))
        for i in range(n + 1):
            u = min(max(w.L * i / n, 0.05), w.L - 0.05)
            w.box(K, "md", "cf_mullion_bronze", u - 0.04, u + 0.04, Z_BRG0, Z_BRG1, 0, 0.06)
    with K.tinted(TAN):
        ak.parapet(K, ring, Z_BR1 - 0.3, 0.3, "cf_stucco", "cf_stucco", "cf_roof_white", t=0.2)
    K.cols[("lo", "cf_roof_white")][-1] = (0.5, 0.47, 0.41)               # brown gravel [aerial]
    K.poly("lo", "cf_ribbed_dark", ring, Z_BR0, up=False)


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Craigie Hall Block E", storeys=2, osm_link="way/35961860 (CHE half)",
                  osm_bridge="way/1323994778 (CHE half)",
                  notes="No per-block OSM ring: footprint from the F02 plan sawtooth (layout.json) regularised to "
                        "3.04 m bays; heights from NRCan HRDEM LiDAR (2020); facades from UC Geospatial Street "
                        "View (Jul 2026). Party walls with CHD (NE wall, S part) and CHF (NW end).")


if __name__ == "__main__":
    main()
