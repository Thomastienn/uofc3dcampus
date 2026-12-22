"""MTH (Mathison Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MTH/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
MK_CAMS=vo_W_a,... also renders the view-only Street View check cameras (renders/view_only/).
Outputs in OUT: MTH.blend, MTH.glb (hi), MTH_md.glb, MTH_lo.glb, meta.json, renders/.

Facades follow the Street View of Jun and Jul 2026 (refs/view_only/SHOTS.md), roof the City aerial of Sep 2026:
W, E and SE box are flush glass walls in shallow sawtooth facets, each facet one module of clear blue glass or
grey-green panel, in the order read off the photos (W_PAT, E_PAT, S_PAT).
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
REFS = 0                         # no committable photo exists (refs/SOURCES.md)
CAMERAS = {}

# View-only checks (Google Street View May 2023 / Jun 2026): .claude/model-audit/refs/kna_mth/,
# never committed. Position from the panorama URL; z = ground + 2.5 m (W ground 0, S street 2.0,
# E plaza 3.8, see refpack/REFS.md). The refs crop the top 120 px of the 1050 x 737 viewport:
# crop the 768 x 539 render 768x451+0+88 before comparing.
SV = (768, 539)
SV_E = (768, 480)
SV26 = (1024, 640)
VIEWS = {"vo_sv_ent": ak.sv_cam(-18.7, -31.7, 2.5, 60, 0, 80, SV_E),
         "vo_sv_entclose": ak.sv_cam(-18.7, -31.7, 2.5, 60, 0, 40, SV_E),
         "vo_sv_m2": ak.sv_cam(56.0, 34.4, 6.3, 235, 10, 80, SV),
         "vo_sv_m3": ak.sv_cam(-41.1, -23.7, 2.5, 60, 10, 80, SV),
         "vo_sv_m4": ak.sv_cam(32.1, -61.0, 4.5, 330, 10, 80, SV),
         # Jun/Jul 2026 shots, whole 1280 x 800 frame; position, heading and pitch refined by a fit on corners
         "vo_W_a": ak.sv_cam(-47.0, -24.1, 1.45, 40.5, 0, 80, SV26),
         "vo_E_a": ak.sv_cam(40.95, 47.7, 5.0, 213.55, 2.0, 80, SV26),
         "vo_S_a": ak.sv_cam(51.6, -47.4, 5.4, 274.4, -1.4, 80, SV26),
         "vo_S_b": ak.sv_cam(19.4, -79.9, 4.5, 344, 0, 80, SV26),
         "vo_top": (((0, 0, 700), (0, 0.01, 0), 252.0), (1000, 1000))}
LO_MERGE = {"cf_mullion_black": "cf_glass_blue", "cf_metal_dark": "cf_glass_blue",
            "cf_concrete_grey": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Mathison Hall (Haskayne School of Business, 2022). See refpack/REFS.md for every mark below.
# Local frame: a = metres along the long axis (north -> south, bearing ~151 deg),
# e = metres across it (west -> east). World (x east, y north) = a * DA + e * DE.
DA = (0.4904, -0.8714)
DE = (0.8714, 0.4904)
GLASS, FIN, PANEL, TERRA = "cf_glass_blue", "cf_mullion_black", "cf_glass_clear", "cf_metal_dark"
CEDAR, CONC, ROOF_M, SIGN = "cf_cedar", "cf_concrete_grey", "cf_roof_white", "cf_trim_white"
GLASS_T = (0.82, 0.92, 1.0)       # vision glass clearly bluer than the panels beside it [seen all 2026 shots]
SEE_T = (0.9, 0.83, 0.74)         # see-through curtain walls (S face, passage): dark, neutral [seen sv_S_a, sv_ent 2026]
PANEL_T = (0.71, 0.72, 0.66)    # grey-green back-painted glass panels [seen sv_W_a, sv_E_a 2026]
FROST_T = (0.76, 0.81, 0.74)      # frosted ground-storey panes [seen sv_W_b, sv_E_a 2026]
DARK_T = (0.5, 0.5, 0.5)          # near-black terracotta of the SW tower and NW block [seen sv_NW, sv_S_a 2026]
POST_T = (0.25, 0.25, 0.25)       # black facet posts and caps, in TERRA so that lo keeps them black (see LO_MERGE)
ROOF_T = (0.74, 0.75, 0.76)       # pale neutral membrane [seen City aerial Sep 2026]
# z = 0 = F1 = the W ground: a walk-out storey under the facets with doors at grade [seen m3], flush with
# Scurfield Hall 01 (data/floor_levels.json, the viewer base). The E plaza is one storey up at E0
# (W photo fit: parapet 19.2 above the W ground; E photos: 15.4 above the plaza), see REFS.md.
E0 = 3.8
# Storey lines above the E plaza from level shift-lens fits of the SE and S photos and the frontal E photo
# (box 1.15 x the open lower part; parapet top = 1.68 x the 9 m column bay), see REFS.md.
Z = [E0 + z for z in (0.0, 3.7, 7.4, 10.9, 14.4)]
ROOF, PAR = Z[4], 1.0
FOOT = -3.8                     # wall feet: below the 2020 LiDAR construction dig the viewer terrain still shows
Z_W0 = E0 - 0.9                 # W face: the facets start here, ground-storey glazing below [seen W, m3]
# SW covered passage (OSM footways 1303967831, 1353551627, covered=yes, paving): F1 open under the facets
# and the SW glazed strip, round concrete columns, cedar soffit at Z_W0, glass entrance wall behind [seen m3,
# m4]; clear height Z_W0 = 2.9 m. North end ~7 m past the mid column [m3, rough]. (a0, a1, e0, e1):
PASS = (12.0, 27.95, -24.6, -17.72)
# Entrance in the passage's glass wall at a = 24.3 [OSM entrance node (a 24.3, e -17.7); [seen sv_ent, sv_entclose Jun 2026]:
# 2 double-leaf pairs (4 leaves), black frames, clear glass, sidelights, transom, flush grade, no steps/ramp]. Not modelled:
# yellow bin, bike hoops and bins (movable), cedar soffit downlights, vertical pull handles (too small) [inferred skipped].
ENT_A = 24.3
MON, MON_LOW = 4.7, 2.2         # sawtooth monitors above the roof: N peak, S end [shadow lengths, City aerial Sep 2026]

# Facets, one letter per module in wall direction (W: north -> south, E: south -> north, SE box: west -> east):
# P = grey-green panel, G = clear glass, H = clear glass above z 7.0 with a panel below.
W_PAT = "HPHPHPHPPHPHPHPHPHPPGPPGPPGGPGGPGGPGGPGG"        # 1.5 m modules [seen sv_W_a, sv_W_b, sv_ent 2026]
E_PAT = "PPPGGPGPPGGPGPPGGPGPPGPGGPPGGPGPPGGPGPPGPGGPP"   # 1.48 m modules [seen sv_E_a Jun 2026]
S_PAT = "PGPPGPGGPP"                                      # 1.37 m modules [seen sv_S_b Jul 2026]
A_NW = 27.87 - 1.5 * len(W_PAT)                           # W face: terracotta block north of this a [seen sv_W_a]
TOOTH = 0.35                    # facet depth: a panel leans out 0.15 -> 0.35, glass 0 -> 0.35 [measured on sv_W_a roof line]
THIN, BOLD = 0.05, 0.12         # transom heights; bold = frame of an opening light
P_BARS = [(4.1, THIN), (8.6, THIN), (13.1, THIN), (17.2, THIN)]
G_BARS = [(4.9, BOLD), (7.0, BOLD), (9.2, THIN), (11.5, THIN), (13.1, THIN), (16.0, THIN), (17.2, THIN)]
H_BARS = [(4.1, THIN), (7.0, BOLD), (8.6, THIN), (11.5, THIN), (13.1, THIN), (14.05, BOLD), (16.0, BOLD), (17.2, THIN)]
# E ground storeys: windowless dark bays (a0, a1) between the glazing [seen sv_E_a, sv_Ecolon; the first by the 12.7 m pitch, inferred]
E_DARK = [(11.0, 13.3), (-1.7, 0.9), (-14.2, -12.3), (-27.1, -24.8)]


def W(pts):
    return [(a * DA[0] + e * DE[0], a * DA[1] + e * DE[1]) for a, e in pts]


def local(p):
    return (p[0] * DA[0] + p[1] * DA[1], p[0] * DE[0] + p[1] * DE[1])


# Entrance review camera: eye level, 11 m west of the passage's glass wall, looking at the doors
CAMERAS["ent_W"] = (((*W([(ENT_A + 3.0, -28.5)])[0], 1.7), (*W([(ENT_A, -17.72)])[0], 1.5), 24.0), (1024, 640))

# Lower rings (a, e). L2: F1-F2, east face recessed to e = 18.5 (colonnade under the F3-F4 box),
# SE box overhang recessed to a = 28.6. The W face is flush with the box.
NORTH = [(-34.2, 18.5), (-34.18, 15.61), (-42.02, 13.78), (-41.86, -3.03), (-41.82, -7.64),
         (-38.68, -7.72), (-38.63, -10.18)]
SOUTH = [(27.95, -17.72), (32.47, -17.74), (32.68, -7.01), (28.48, -7.0), (28.6, 18.5)]
SOFFIT_E = [(-34.25, 22.3), (32.31, 21.84), (32.15, 16.81), (31.88, 8.13), (28.71, 8.11),
            (28.6, 18.5), (-34.2, 18.5)]

# Scurfield Hall SE face, copied from models/SH/build.py (C, ANG, WID; origin 51.0772815,
# -114.1247729 = (-7.55, 60.45) here). Its pilasters stand 0.6 m proud of that face, so the link
# end of the ring keeps 0.65 m off it (5 cm gap, no coplanar faces).
_SH_C = (-1.35 - 7.55, 10.05 + 60.45)
_SH_N = (math.sin(math.radians(29.6)), -math.cos(math.radians(29.6)))   # SE face outward normal


def clear_sh(pts):
    """Pull (a, e) points of the north link back so they sit 0.65 m off SH's SE face."""
    out = []
    for a, e in pts:
        if a < -39.0:
            x, y = a * DA[0] + e * DE[0], a * DA[1] + e * DE[1]
            d = (x - _SH_C[0]) * _SH_N[0] + (y - _SH_C[1]) * _SH_N[1] - 23.8   # metres beyond the face
            na = _SH_N[0] * DA[0] + _SH_N[1] * DA[1]                             # face normal along a
            a += (0.65 - d) / na
        out.append((a, e))
    return out


def straight(pts, tol=0.1):
    """Drop the vertices of the main faces that lie on the line between their neighbours: a facet run needs one wall."""
    def off(p, q, r):
        return abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / math.dist(p, r)
    return [q for p, q, r in zip(pts[-1:] + pts, pts, pts[1:] + pts[:1]) if q[0] < -35 or off(p, q, r) > tol]


NORTH = clear_sh(NORTH)
L2 = NORTH + [(-38.37, -24.61), (27.87, -24.6)] + SOUTH
FP = straight(clear_sh([local(p) for p in O["osm_footprint"]]))


def face_kind(w):
    """Classify a wall by its midpoint and outward normal in the local frame."""
    a, e = local(w.p(w.L / 2, 0, 0))
    na = w.n[0] * DA[0] + w.n[1] * DA[1]
    ne = w.n[0] * DE[0] + w.n[1] * DE[1]
    if a > 28.0 and -18.0 < e < -6.5:
        return "tower"                          # SW stair/sign tower bump
    if a < -34.0 and ne > 0.7:
        return "link_east"                      # glazed link to Scurfield Hall [seen sv_E_a]
    if ne > 0.7:
        return "east"
    if ne < -0.7 and a > 28.0:
        return "dark"                           # W return of the SE box [seen sv_S_b]
    if ne < -0.7 and w.L > 40:
        return "west"
    if ne < -0.7 and e > -8.0 and a < -38.0 and w.L < 3.5:
        return "north_glass"                    # glazed slot beside Scurfield Hall [seen sv_NW]
    if na > 0.7 and e > 8.0 and a > 30.0:
        return "box_s"                          # SE overhang of the F3-F4 box
    if na > 0.7 and e > -7.1:
        return "south_glass"
    if na > 0.7:
        return "sw_glass"                       # glazed strip west of the tower [seen m4]
    return "north_glass" if (na < -0.7 and -3.5 < e < 14.0) else "dark"


def grid(K, w, u0, u1, z0, z1, rows, mullion=1.5, glass=GLASS):
    """Glass curtain wall with black mullions and transoms."""
    ak.curtain(K, w, z0, z1, glass, FIN, u0, u1, mullion=mullion, transoms=[z for z in rows if z0 < z < z1])


def terra(K, w, u0, u1, z0, z1):
    with K.tinted(DARK_T):
        w.quad(K, "lo", TERRA, u0, u1, z0, z1)


def facets(K, w, u_a, z0, z1, pattern, bars):
    """Sawtooth glass wall from u_a to the wall end: each module leans out towards its far end, where a black
    post returns to the next one [seen sv_W_a, sv_E_a, sv_ent 2026]. bars: letter -> transoms (z, height)."""
    step, up, n = (w.L - u_a) / len(pattern), (0, 0, 1), (*w.n, 0)
    zt = z1 - 0.02                              # 2 cm under the parapet coping, which overlaps the facets
    for i, k in enumerate(pattern):
        u0, u1 = u_a + i * step, u_a + (i + 1) * step - 0.1
        o0 = 0.15 if k == "P" else 0.0
        o1 = o0 + (TOOTH - o0) * (u1 - u0) / step

        def flat(tag, mat, za, zb, d=0.0):
            K.face(tag, mat, [w.p(u0, o0 + d, za), w.p(u1, o1 + d, za), w.p(u1, o1 + d, zb), w.p(u0, o0 + d, zb)], n)

        zg = {"P": zt, "G": z0, "H": 7.0}[k]    # panel below, clear glass above
        if zg > z0:
            with K.tinted(PANEL_T):
                flat("lo", PANEL, z0, zg)
        if zg < zt:
            flat("lo", GLASS, zg, zt)
        with K.tinted(POST_T):
            w.box(K, "lo", TERRA, u1, u1 + 0.1, z0, zt, 0, TOOTH + 0.02)
            for z, f in ((zt, up), (z0, (0, 0, -1))):
                K.face("lo", TERRA, [w.p(u0, 0, z), w.p(u0, o0, z), w.p(u1, o1, z), w.p(u1, 0, z)], f)
            if i == 0 and o0:
                K.face("lo", TERRA, [w.p(u0, 0, z0), w.p(u0, o0, z0), w.p(u0, o0, zt), w.p(u0, 0, zt)],
                       tuple(-c for c in (*w.t, 0)))
        for z, h in [(z0 + 0.06, BOLD), (z1 - 0.12, 0.2)] + [b for b in bars[k] if z0 < b[0] < z1]:
            flat("md", FIN, z - h / 2, z + h / 2, 0.02)


def west(K, w):
    """W face: terracotta block, facets over the full height, ground-storey glazing and the pier before the passage."""
    un, up = A_NW + 38.37, PASS[0] + 38.37      # u of the block's edge and of the passage's north end
    terra(K, w, 0, un, FOOT, ROOF + PAR)
    facets(K, w, un, Z_W0, ROOF + PAR, W_PAT, {"P": P_BARS, "G": G_BARS, "H": H_BARS})
    terra(K, w, un, up, FOOT, 0.6)                          # dark plinth [seen sv_W_b]
    terra(K, w, up - 1.1, up, 0.6, Z_W0)                    # pier [seen sv_ent]
    f0, f1 = 38.37 - 17.0, 38.37 - 3.2                      # frosted panes [seen sv_W_b]
    for a, b, tint in ((un, f0, (0.7, 0.7, 0.7)), (f0, f1, FROST_T), (f1, up - 1.1, (0.7, 0.7, 0.7))):
        with K.tinted(tint):
            ak.curtain(K, w, 0.6, Z_W0, PANEL if tint is FROST_T else GLASS, FIN, a, b, mullion=1.42, bar=(0.07, 0.05))


def east_lower(K, w):
    """E ground storeys behind the colonnade: frosted lower panes, clear upper ones, dark bays between [seen sv_E_a]."""
    terra(K, w, 0, w.L, FOOT, E0 + 0.4)
    a_s = local(w.p(0, 0, 0))[0]
    u = 0.0
    for a0, a1 in E_DARK + [(-99.0, -34.2)]:
        ud = min(a_s - a1, w.L)
        with K.tinted(FROST_T):
            w.quad(K, "lo", PANEL, u, ud, E0 + 0.4, 8.2)
        w.quad(K, "lo", GLASS, u, ud, 8.2, Z[2])
        k = max(1, round((ud - u) / 1.42))
        for i in range(k + 1):
            uc = min(max(u + i * (ud - u) / k, u + 0.04), ud - 0.04)
            w.box(K, "md", FIN, uc - 0.04, uc + 0.04, E0 + 0.4, Z[2], 0, 0.1)
        for z, h in ((E0 + 0.45, 0.1), (8.2, 0.16), (10.1, 0.06)):
            w.box(K, "md", FIN, u, ud, z - h / 2, z + h / 2, 0, 0.08)
        if a0 > -90:
            u = a_s - a0
            terra(K, w, ud, u, E0 + 0.4, Z[2])


def lower(K):
    """F1-F2 (L2 ring), and the full height of the W face."""
    for w in ak.walls(mk.ring(W(L2))):
        kind = face_kind(w)
        if kind == "west":
            west(K, w)
        elif kind == "east":
            east_lower(K, w)
        elif kind == "sw_glass":                       # passage mouth below the soffit [seen sv_S_b]
            grid(K, w, 0, w.L, Z_W0, Z[2], [4.9, 7.0, 8.6], 1.72)
        elif kind == "south_glass":                    # glazed to the street, plinth under the SE box [seen sv_S_a, sv_S_b]
            terra(K, w, 0, 13.6, FOOT, 2.2)
            terra(K, w, 13.6, w.L, FOOT, 4.1)
            with K.tinted(SEE_T):
                grid(K, w, 0, 13.6, 2.2, Z[2], [3.2, 4.1, 6.7, 8.2], 1.51)
                grid(K, w, 13.6, w.L, 4.1, Z[2], [6.7, 8.2, 10.2], 1.45)
        elif kind == "north_glass":
            terra(K, w, 0, w.L, FOOT, 0.4)
            grid(K, w, 0, w.L, 0.4, Z[2], [2.9, E0, 5.6, Z[1], 9.3])
        else:
            terra(K, w, 0, w.L, FOOT, Z[2])


def sign(K, w):
    """Building name in white on the SW tower [seen sv_S_a, sv_S_b Jul 2026]; the red mark is a plain block."""
    from lettering import letters

    class Pen:                                         # letters() draws into an mk.Builder: forward its faces to the Kit
        uv_flat = staticmethod(lambda *_: None)
        face = staticmethod(lambda pts, _uv, _tint, facing=None: K.face("hi", SIGN, pts, facing))

    letters(Pen, "Mathison Hall", w.p(2.0, 0.03, 16.1), 0.68, right=w.t, max_w=5.0, align="LEFT")
    letters(Pen, "Haskayne School of Business", w.p(2.0, 0.03, 15.15), 0.5, right=w.t, max_w=7.9, align="LEFT")
    with K.tinted((0.95, 0.2, 0.15)):
        w.quad(K, "hi", CEDAR, 1.1, 1.6, 16.0, 17.0, 0.03)


def box(K):
    """F3-F4 (footprint ring) up to the parapet top; the facades run over the parapet."""
    ring = mk.ring(W(FP))
    zt = ROOF + PAR
    for w in ak.walls(ring):
        kind = face_kind(w)
        if kind == "east":
            facets(K, w, 0, Z[2], zt, E_PAT, {"P": P_BARS, "G": P_BARS})
        elif kind == "box_s":
            facets(K, w, 0, Z[2], zt, S_PAT, {"P": P_BARS, "G": P_BARS})
        elif kind == "west":                           # drawn full height by lower()
            continue
        elif kind == "sw_glass":
            grid(K, w, 0, w.L, Z[2], zt, [11.5, 13.1, 16.0, 17.2], 1.72)
        elif kind == "south_glass":
            with K.tinted(SEE_T):
                grid(K, w, 0, w.L, Z[2], zt, [11.5, 13.1, 15.0, 17.2], 1.51)
        elif kind in ("north_glass", "link_east"):
            grid(K, w, 0, w.L, Z[2], zt, [11.5, 13.1, 15.0, 17.2], 1.51)
        else:
            terra(K, w, 0, w.L, Z[2], zt)
            if kind == "tower" and w.L > 10:
                sign(K, w)
    with K.tinted(ROOF_T):
        ak.parapet(K, ring, ROOF, PAR, ROOF_M, FIN, ROOF_M)
    soffit(K, W(SOFFIT_E), Z[2])                       # [seen m1, m2]
    for k in range(8):                                 # round concrete columns [seen sv_E_a: 8, pitch 8.8 m]
        column(K, 28.5 - 8.8 * k, 21.4, Z[2])


def soffit(K, ring, z):
    """Cedar underside; lo has no wood material and takes a tinted flat one."""
    K.poly("md", CEDAR, mk.ring(ring), z, up=False)
    with K.tinted((0.6, 0.42, 0.26)):
        K.poly("lo_only", ROOF_M, mk.ring(ring), z, up=False)


def column(K, a, e, z1):
    with K.tinted((0.85, 0.85, 0.82)):
        ak.cylinder(K, W([(a, e)])[0], 0.35, FOOT, z1, CONC, n=12)


def passage(K):
    """SW covered passage at F1: glass entrance wall (faces W), terracotta north end (faces S),
    cedar soffit, two concrete columns 6.7 m apart just inside the W face line [seen sv_ent Jun 2026]."""
    a0, a1, e0, e1 = PASS
    door = ak.Wall(*W([(a0, e1), (a1, e1)]))
    h0, h1 = ENT_A - a0 - 2.5, ENT_A - a0 + 2.5               # 5 m hole: 4 leaves + sidelights [seen sv_entclose Jun 2026]
    with K.tinted(SEE_T):
        for u0, u1 in ((0, h0), (h1, door.L)):
            ak.curtain(K, door, FOOT, Z_W0, GLASS, FIN, u0, u1, mullion=1.5, transoms=[2.3])
        ak.entrance(K, door, h0, h1, z=0.0, doors=4, leaf=0.9, head=2.3, top=Z_W0, recess=0.3, glass=GLASS,
                    frame=FIN, wall=FIN, stone=CONC, opener=(h0 + 1.2, 1.2))
    terra(K, door, h0, h1, FOOT, 0.0)                         # below the sill, under grade
    terra(K, ak.Wall(*W([(a0, e0), (a0, e1)])), 0, e1 - e0, FOOT, Z_W0)
    soffit(K, W([(a0, e0), (a1, e0), (a1, e1), (a0, e1)]), Z_W0 - 0.02)   # 2 cm under mullion ends: no z-fight
    for a in (18.7, 25.4):
        column(K, a, e0 + 0.55, Z_W0)
        ak.cylinder(K, W([(a, e0 + 0.55)])[0], 0.37, FOOT, 0.3, FIN, FIN, n=12, tag="hi")   # dark base ring


def monitors(K):
    """Five north-light sawtooth monitors over the atrium [seen City aerial Sep 2026: position, shadows]."""
    for k in range(5):
        a0, a1 = -33.3 + k * 8.9, -24.4 + k * 8.9
        w0, e0 = -2.4, 9.3
        n = [(*W([(a0, e)])[0], ROOF + MON) for e in (w0, e0)]
        s = [(*W([(a1, e)])[0], ROOF + MON_LOW) for e in (w0, e0)]
        b = lambda a, e: (*W([(a, e)])[0], ROOF + 0.02)
        K.face("lo", GLASS, [b(a0, w0), b(a0, e0), n[1], n[0]], (-DA[0], -DA[1], 0))
        with K.tinted((0.8, 0.81, 0.82)):
            K.face("lo", ROOF_M, [n[0], n[1], s[1], s[0]], (0, 0, 1))
            K.face("lo", ROOF_M, [b(a0, w0), n[0], s[0], b(a1, w0)], (-DE[0], -DE[1], 0))
            K.face("lo", ROOF_M, [b(a0, e0), n[1], s[1], b(a1, e0)], (DE[0], DE[1], 0))
            if k == 4:                          # the others butt against the next monitor's glass
                K.face("lo", ROOF_M, [b(a1, w0), b(a1, e0), s[1], s[0]], (DA[0], DA[1], 0))


def rooftop(K):
    """[seen City aerial Sep 2026]: white curbed wells, exhaust stacks (tops also over the parapet in sv_E_a), dark walkway strips."""
    for a, e, da, de in ((-34.5, -18.5, 3.4, 7.1), (-28.9, -10.0, 3.3, 5.3), (17.1, -8.3, 4.2, 3.6)):
        ring = mk.ring(W([(a - da / 2, e - de / 2), (a + da / 2, e - de / 2), (a + da / 2, e + de / 2), (a - da / 2, e + de / 2)]))
        with K.tinted((0.95, 0.95, 0.93)):
            for w in ak.walls(ring):
                w.quad(K, "lo", ROOF_M, 0, w.L, ROOF, ROOF + 2.4)
            ak.parapet(K, ring, ROOF + 1.6, 0.8, ROOF_M, ROOF_M, ROOF_M, t=0.4)
    with K.tinted((0.5, 0.5, 0.47)):
        for a, e in ((-31.5, 11.4), (4.2, 11.7), (-28.8, -4.8), (7.6, -4.3)):
            ak.cylinder(K, W([(a, e)])[0], 1.3, ROOF, ROOF + 5.4, ROOF_M, ROOF_M, n=12)
    with K.tinted((0.36, 0.36, 0.36)):
        for a0, a1, e0, e1 in ((-25.5, 5.0, -6.4, -5.8), (12.6, 13.2, -3.2, 14.5), (-30.5, 12.6, 13.9, 14.5)):
            K.poly("md", ROOF_M, mk.ring(W([(a0, e0), (a1, e0), (a1, e1), (a0, e1)])), ROOF + 0.03)


def build():
    K = ak.Kit()
    K.tint[GLASS] = GLASS_T
    K.tint[FIN] = (0.6, 0.6, 0.6)               # lo turns these faces into glass: keep the coping dark there too
    lower(K)
    box(K)
    passage(K)
    monitors(K)
    rooftop(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="No free photo exists; built from Street View (2023, Jun-Jul 2026), view-only architect/press "
                        "photos (heights from level-camera fits), City aerial (Sep 2026) and OSM. North link kept 0.65 m "
                        "off Scurfield Hall (its pilasters). LiDAR (2020) predates the building. z 0 = F1 = W ground "
                        "(flush with SH 01), E plaza 3.8 m up; covered SW passage at F1.")


if __name__ == "__main__":
    main()
