"""MTH (Mathison Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MTH/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
MK_CAMS=vo_sv_m2,... also renders the view-only Street View check cameras (renders/view_only/).
Outputs in OUT: MTH.blend, MTH.glb (hi), MTH_md.glb, MTH_lo.glb, meta.json, renders/.
"""

import math
import os
import random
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
VIEWS = {"vo_sv_ent": ak.sv_cam(-18.7, -31.7, 2.5, 60, 0, 80, SV_E),
         "vo_sv_entclose": ak.sv_cam(-18.7, -31.7, 2.5, 60, 0, 40, SV_E),
         "vo_sv_m2": ak.sv_cam(56.0, 34.4, 6.3, 235, 10, 80, SV),
         "vo_sv_m3": ak.sv_cam(-41.1, -23.7, 2.5, 60, 10, 80, SV),
         "vo_sv_m4": ak.sv_cam(32.1, -61.0, 4.5, 330, 10, 80, SV)}
LO_MERGE = {"cf_mullion_black": "cf_glass_blue", "cf_metal_dark": "cf_metal_silver",
            "cf_cedar": "cf_metal_silver", "cf_metal_white": "cf_metal_silver"}

# -------------------------------------------------------------------- BUILD ----
# Mathison Hall (Haskayne School of Business, 2022). See refpack/REFS.md for every mark below.
# Local frame: a = metres along the long axis (north -> south, bearing ~151 deg),
# e = metres across it (west -> east). World (x east, y north) = a * DA + e * DE.
DA = (0.4904, -0.8714)
DE = (0.8714, 0.4904)
GLASS, FIN, PANEL, TERRA = "cf_glass_blue", "cf_mullion_black", "cf_metal_silver", "cf_metal_dark"
CEDAR, WHITE, ROOF_M = "cf_cedar", "cf_metal_white", "cf_roof_grey"
SAGE = (0.8, 0.84, 0.76)          # tint: grey-green panels and fins [seen m2, m3]
DARK_T = (0.2, 0.2, 0.2)          # tint: near-black terracotta of the SW tower and NW block [seen m4]
# z = 0 = F1 = the W ground: a walk-out storey under the fins with doors at grade [seen m3], flush with
# Scurfield Hall 01 (data/floor_levels.json, the viewer base). The E plaza is one storey up at E0
# (W photo fit: parapet 19.2 above the W ground; E photos: 15.4 above the plaza), see REFS.md.
E0 = 3.8
# Storey lines above the E plaza from level shift-lens fits of the SE and S photos and the frontal E photo
# (box 1.15 x the open lower part; parapet top = 1.68 x the 9 m column bay), see REFS.md.
Z = [E0 + z for z in (0.0, 3.7, 7.4, 10.9, 14.4)]
ROOF, PAR = Z[4], 1.0
FOOT = -3.8                     # wall feet: below the 2020 LiDAR construction dig the viewer terrain still shows
Z_W0 = E0 - 0.9                 # W face: fins start here, recessed dark glazing below [seen W, m3]
# SW covered passage (OSM footways 1303967831, 1353551627, covered=yes, paving): F1 open under the fins
# and the SW glazed strip, white round columns, cedar soffit at Z_W0, glass entrance wall behind [seen m3,
# m4]; clear height Z_W0 = 2.9 m. North end ~7 m past the mid column [m3, rough]. (a0, a1, e0, e1):
PASS = (12.0, 27.95, -24.6, -17.72)
# Entrance in the passage's glass wall at a = 24.3 [OSM entrance node (a 24.3, e -17.7); [seen sv_ent, sv_entclose Jun 2026]:
# 2 double-leaf pairs (4 leaves), black frames, clear glass, sidelights, transom, flush grade, no steps/ramp]. Not modelled:
# yellow bin, bike hoops and bins (movable), cedar soffit downlights, vertical pull handles (too small) [inferred skipped].
ENT_A = 24.3
MON = 2.6                       # sawtooth monitor peak above the roof
A_NW = -31.8                    # W face: terracotta block north of this a [seen W photo]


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


NORTH = clear_sh(NORTH)
L2 = NORTH + [(-38.37, -24.61), (27.87, -24.6)] + SOUTH
FP = clear_sh([local(p) for p in O["osm_footprint"]])


def face_kind(w):
    """Classify a wall by its midpoint and outward normal in the local frame."""
    a, e = local(w.p(w.L / 2, 0, 0))
    na = w.n[0] * DA[0] + w.n[1] * DA[1]
    ne = w.n[0] * DE[0] + w.n[1] * DE[1]
    if a > 28.0 and -18.0 < e < -6.5:
        return "tower"                          # SW stair/sign tower bump
    if ne > 0.7:
        return "east"
    if ne < -0.7 and a > -38.0:
        return "west"
    if na > 0.7 and e > 8.0:
        return "box_s"                          # SE overhang of the F3-F4 box
    if na > 0.7 and -7.1 < e <= 8.0:
        return "south_glass"
    if na > 0.7 and e < -17.0:
        return "sw_glass"                       # glazed strip west of the tower [seen m4]
    if na < -0.7 or a < -38.0:
        return "north_glass" if (na < -0.7 and -3.5 < e < 14.0) else "north_dark"
    return "west"


def spans(w):
    """(u0, u1, kind) along a wall; the W face splits off the NW terracotta block at a = A_NW."""
    kind = face_kind(w)
    a0, a1 = local(w.p(0, 0, 0))[0], local(w.p(w.L, 0, 0))[0]
    if kind == "west" and min(a0, a1) < A_NW < max(a0, a1):
        u = w.L * (A_NW - a0) / (a1 - a0)
        k0, k1 = ("north_dark", kind) if a0 < A_NW else (kind, "north_dark")
        return [(0, u, k0), (u, w.L, k1)]
    return [(0, w.L, kind)]


def grid(K, w, u0, u1, z0, z1, rows):
    """Glass curtain wall with black mullions and transoms at the storey lines [seen m1, m4]."""
    ak.curtain(K, w, z0, z1, GLASS, FIN, u0, u1, mullion=1.5, transoms=[z for z in rows if z0 < z < z1])


def box_east(K, w, u0, u1, z0, z1, rng):
    """F3-F4 box: dark glass, grey-green panels in an irregular vertical rhythm, near-black
    vertical fins on every module line [seen m2, m4]."""
    w.quad(K, "lo", GLASS, u0, u1, z0, z1)
    k = max(1, round((u1 - u0) / 1.5))
    step = (u1 - u0) / k
    with K.tinted(SAGE):
        for i in range(k):
            if rng.random() < 0.4:
                w.box(K, "md", PANEL, u0 + i * step + 0.05, u0 + (i + 1) * step - 0.05, z0, z1, 0, 0.03)
    for i in range(k + 1):
        uc = min(max(u0 + i * step, u0 + 0.05), u1 - 0.05)
        w.box(K, "md", FIN, uc - 0.05, uc + 0.05, z0, z1, 0, 0.3)


def west(K, w, u0, u1, z0, z1, rng):
    """W face: wide grey-green fins of varied width with narrow windows between [seen m3, W]."""
    with K.tinted((0.45, 0.45, 0.45)):
        w.quad(K, "lo", GLASS, u0, u1, z0, z1)
    u = u0 + 0.3
    with K.tinted(SAGE):
        while u < u1 - 0.8:
            wd = min(rng.choice((1.0, 1.4, 1.8, 2.2)), u1 - 0.3 - u)
            w.box(K, "lo", PANEL, u, u + wd, z0, z1, 0, 0.25)
            u += wd + rng.choice((0.5, 0.7, 0.9))


def terra(K, w, u0, u1, z0, z1):
    with K.tinted(DARK_T):
        w.quad(K, "lo", TERRA, u0, u1, z0, z1)


def lower(K, rng):
    """F1-F2 (L2 ring): glazing under the box, flush fins on the W face."""
    for w in ak.walls(mk.ring(W(L2))):
        for u0, u1, kind in spans(w):
            if kind == "west":
                a0, a1 = local(w.p(0, 0, 0))[0], local(w.p(w.L, 0, 0))[0]
                up = min(u1, w.L * (PASS[0] - a0) / (a1 - a0))   # F1 glazing stops at the passage
                with K.tinted((0.45, 0.45, 0.45)):
                    w.quad(K, "lo", GLASS, u0, up, FOOT, Z_W0)
                west(K, w, u0, u1, Z_W0, ROOF + PAR, rng)     # flush with the box: one run of fins
            elif kind in ("tower", "north_dark"):
                terra(K, w, u0, u1, FOOT, Z[2])
            elif kind == "sw_glass":                       # passage mouth below the soffit
                grid(K, w, u0, u1, Z_W0, Z[2], [Z[0], Z[1]])
            else:                                          # plinth below the plaza [TM-1 S photo]
                terra(K, w, u0, u1, FOOT, E0)
                grid(K, w, u0, u1, E0, Z[2], [Z[1]])


def box(K, rng):
    """F3-F4 (footprint ring) up to the parapet top; the facades run over the parapet."""
    ring = mk.ring(W(FP))
    zt = ROOF + PAR
    for w in ak.walls(ring):
        for u0, u1, kind in spans(w):
            if kind in ("east", "box_s"):
                box_east(K, w, u0, u1, Z[2], zt, rng)
            elif kind == "west":                # drawn full height by lower()
                continue
            elif kind in ("tower", "north_dark"):
                terra(K, w, u0, u1, Z[2], zt)
            else:
                grid(K, w, u0, u1, Z[2], zt, [Z[3], ROOF])
    ak.parapet(K, ring, ROOF, PAR, PANEL, FIN, ROOF_M)
    K.poly("lo", CEDAR, mk.ring(W(SOFFIT_E)), Z[2], up=False)   # cedar soffit [seen m1, m2]
    for k in range(7):                          # round white columns, 9 m bays [seen E, m1, m2]
        ak.cylinder(K, W([(28.5 - 9 * k, 21.4)])[0], 0.35, FOOT, Z[2], WHITE, n=8)


def passage(K):
    """SW covered passage at F1: glass entrance wall (faces W), terracotta north end (faces S),
    cedar soffit, two white columns on the W face line 9 m apart [seen m3, m4]."""
    a0, a1, e0, e1 = PASS
    door = ak.Wall(*W([(a0, e1), (a1, e1)]))
    h0, h1 = ENT_A - a0 - 2.5, ENT_A - a0 + 2.5               # 5 m hole: 4 leaves + sidelights [seen sv_entclose Jun 2026]
    for u0, u1 in ((0, h0), (h1, door.L)):
        ak.curtain(K, door, FOOT, Z_W0, GLASS, FIN, u0, u1, mullion=1.5, transoms=[2.3])
    terra(K, door, h0, h1, FOOT, 0.0)                         # below the sill, under grade
    ak.entrance(K, door, h0, h1, z=0.0, doors=4, leaf=0.9, head=2.3, top=Z_W0, recess=0.3, glass=GLASS,
                frame=FIN, wall=FIN, stone=PANEL, opener=(h0 + 1.2, 1.2))
    terra(K, ak.Wall(*W([(a0, e0), (a0, e1)])), 0, e1 - e0, FOOT, Z_W0)
    K.poly("lo", CEDAR, mk.ring(W([(a0, e0), (a1, e0), (a1, e1), (a0, e1)])),
           Z_W0 - 0.02, up=False)   # 2 cm under mullion ends: no z-fight
    for a in (a1 - 0.65, a1 - 9.65):
        ak.cylinder(K, W([(a, e0 + 0.6)])[0], 0.35, FOOT, Z_W0, WHITE, n=8)


def monitors(K):
    """Five north-light sawtooth monitors over the atrium [sat: shadow wedges]; peak [inferred],
    not seen over the parapet from the street (consistent: they sit 22 m back from the S edge)."""
    for k in range(5):
        a0, a1 = -37.5 + k * 9.5, -28.0 + k * 9.5
        n = [(*W([(a0, e)])[0], ROOF + MON) for e in (-2.5, 9.5)]
        s = [(*W([(a1, e)])[0], ROOF + 1.0) for e in (-2.5, 9.5)]
        b = lambda a, e: (*W([(a, e)])[0], ROOF + 0.02)
        K.face("lo", GLASS, [b(a0, -2.5), b(a0, 9.5), n[1], n[0]], (-DA[0], -DA[1], 0))
        K.face("lo", PANEL, [n[0], n[1], s[1], s[0]], (0, 0, 1))
        K.face("lo", PANEL, [b(a0, -2.5), n[0], s[0], b(a1, -2.5)], (-DE[0], -DE[1], 0))
        K.face("lo", PANEL, [b(a0, 9.5), n[1], s[1], b(a1, 9.5)], (DE[0], DE[1], 0))
        if k == 4:                              # the others butt against the next monitor's glass
            K.face("lo", PANEL, [b(a1, -2.5), b(a1, 9.5), s[1], s[0]], (DA[0], DA[1], 0))


def build():
    K = ak.Kit()
    rng = random.Random(1)
    lower(K, rng)
    box(K, rng)
    passage(K)
    monitors(K)
    # NW rooftop mechanical / stair penthouses [sat; beige box in the W photo]
    with K.tinted((0.85, 0.82, 0.75)):
        for r in ([(-39.0, -22.0), (-34.0, -22.0), (-34.0, -15.0), (-39.0, -15.0)],
                  [(-33.5, -13.0), (-28.5, -13.0), (-28.5, -7.5), (-33.5, -7.5)]):
            ak.prism(K, mk.ring(W(r)), ROOF, ROOF + 2.0, PANEL, PANEL)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="No free photo exists; built from Street View (2023, 2026), view-only architect/press "
                        "photos (heights from level-camera fits), Esri satellite and OSM. North link kept 0.65 m "
                        "off Scurfield Hall (its pilasters). LiDAR (2020) predates the building. z 0 = F1 = W ground "
                        "(flush with SH 01), E plaza 3.8 m up; covered SW passage at F1.")


if __name__ == "__main__":
    main()
