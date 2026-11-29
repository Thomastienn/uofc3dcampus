"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Mathison Hall (Haskayne School of Business, 2022). See refpack/REFS.md.
# Local frame: a = metres along the long axis (north -> south, bearing ~151 deg),
# e = metres across it (west -> east). World (x east, y north) = a * DA + e * DE.
DA = (0.4904, -0.8714)
DE = (0.8714, 0.4904)
# Storey lines from level shift-lens fits of the SE and S photos and the frontal E photo
# (box 1.15 x the open lower part; parapet top = 1.68 x the 9 m column bay), see REFS.md.
Z = [0.0, 3.7, 7.4, 10.9, 14.4]
ROOF = Z[4]
PAR = 1.0
GRADE = -3.8                    # ground falls to the W (W photo fit -3.8, S tower -1.9); walls reach down
Z_W0 = -0.9                     # W face: gold fins start here, recessed dark glazing below [seen W]
MON = 2.6                       # sawtooth monitor peak above the roof
HEIGHT = ROOF + MON
A_NW = -31.8                    # W face: terracotta block north of this a [seen W photo]

TERRA = (0.27, 0.25, 0.24)      # dark terracotta rainscreen, on metal_panel_h
TIMBER = (0.80, 0.58, 0.36)     # wood soffit, on neutral


def W(pts):
    return mk.ring([(a * DA[0] + e * DE[0], a * DA[1] + e * DE[1]) for a, e in pts])


def local(p):
    return (p[0] * DA[0] + p[1] * DA[1], p[0] * DE[0] + p[1] * DE[1])


# Lower rings (a, e). L2: F2, east face recessed to e = 18.5 (colonnade under the F3-F4 box),
# SE box overhang recessed to a = 28.6. L1 = L2: the W face is flush (gold fins reach Z_W0).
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
L1 = L2
FP = clear_sh([local(p) for p in O["osm_footprint"]])


def face_kind(wall):
    """Classify a wall by its midpoint and outward normal in the local frame."""
    m = local(wall.p(wall.L / 2, 0, 0))
    na = wall.n[0] * DA[0] + wall.n[1] * DA[1]
    ne = wall.n[0] * DE[0] + wall.n[1] * DE[1]
    a, e = m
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
        return "sw_glass"                       # glazed strip west of the tower [seen S photo]
    if na < -0.7 or a < -38.0:
        return "north_glass" if (na < -0.7 and -3.5 < e < 14.0) else "north_dark"
    return "west"


# tile per (kind, storey index 0..3)
def tile_for(kind, i):
    if kind in ("tower", "north_dark"):
        return ("metal_panel_h", TERRA)
    if kind in ("east", "box_s"):
        return ("curtain_grey", (0.6, 0.6, 0.62)) if i >= 2 else ("glass_pale", (1, 1, 1))
    if kind == "west":
        return ("curtain_bronze", (1, 1, 1))
    if kind == "sw_glass":
        return ("glass_blue", (0.8, 0.8, 0.82))
    return ("glass_pale", (1, 1, 1))            # south curtain wall, north glazing [inferred]


def facade(B, ring, storeys, rng):
    for wall in mk.walls(B, ring):
        kind = face_kind(wall)
        # W face: split off the NW terracotta block (all storeys) at a = A_NW
        a0, a1 = local(wall.p(0, 0, 0))[0], local(wall.p(wall.L, 0, 0))[0]
        spans = [(0, wall.L, kind)]
        if kind == "west" and min(a0, a1) < A_NW < max(a0, a1):
            u = wall.L * (A_NW - a0) / (a1 - a0)
            spans = [(0, u, "north_dark" if a0 < A_NW else kind), (u, wall.L, kind if a0 < A_NW else "north_dark")]
        for u0, u1, kd in spans:
            for i in storeys:
                tile, tint = tile_for(kd, i)
                k = rng.uniform(0.93, 1.0)
                if kd == "west" and i == 0:     # low W ground: dark glazing, gold from Z_W0
                    wall.quad(u0, u1, GRADE, Z_W0, "glass_pale", tint=(0.55 * k,) * 3)
                    wall.quad(u0, u1, Z_W0, Z[1], "curtain_bronze", tint=(k,) * 3)
                    continue
                wall.quad(u0, u1, GRADE if i == 0 else Z[i], Z[i + 1], tile,
                          tint=tuple(c * k for c in tint), stack=tile == "metal_panel_h")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    fp = W(FP)
    facade(B, W(L1), [0], rng)
    facade(B, W(L2), [1], rng)
    facade(B, fp, [2, 3], rng)
    # timber soffit under the east/SE box
    B.poly(W(SOFFIT_E), Z[2], "neutral", up=False, tint=TIMBER)
    # round white columns (as square posts) at the box edge, 9 m bays from the SE corner [seen E]
    for k in range(7):
        B_post(B, 28.5 - 9 * k, 21.4, Z[2])
    mk.parapet(B, fp, ROOF, h=PAR, t=0.3, outer="grey_dark", inner="grey_mid", cap="grey_dark",
               roof="roof_membrane")
    # atrium: 5 north-light sawtooth monitors over the atrium (Esri satellite: shadow wedges)
    for k in range(5):
        a0 = -37.5 + k * 9.5
        sawtooth(B, W([(a0, -2.5), (a0 + 9.5, -2.5), (a0 + 9.5, 9.5), (a0, 9.5)]))
    # NW rooftop mechanical / stair penthouses [seen satellite; beige box in W photo]
    for ring in ([(-39.0, -22.0), (-34.0, -22.0), (-34.0, -15.0), (-39.0, -15.0)],
                 [(-33.5, -13.0), (-28.5, -13.0), (-28.5, -7.5), (-33.5, -7.5)]):
        mk.prism(B, W(ring), ROOF, ROOF + 2.0, "louvre_mech", top="grey_mid", tint=(0.85, 0.82, 0.75))
    return mk.finish(B, CODE)


def sawtooth(B, ring, lo=1.0):
    """Monitor rising to MON at its north (-a) end, glazed there, sloping to `lo` at the south."""
    z_lo, z_hi = ROOF + lo, ROOF + MON
    top = []
    for wall in mk.walls(B, ring):
        na = wall.n[0] * DA[0] + wall.n[1] * DA[1]
        if na < -0.7:
            wall.quad(0, None, ROOF, z_hi, "glass_pale", tint=(0.8, 0.8, 0.8))
            continue
        wall.quad(0, None, ROOF, z_lo, "metal_panel_h", tint=(0.75, 0.75, 0.75))
        if abs(na) < 0.7:                       # side: triangle up to the north end
            un = 0.0 if local(wall.p(0, 0, 0))[0] < local(wall.p(wall.L, 0, 0))[0] else wall.L
            us = wall.L - un
            pts = [wall.p(un, 0, z_lo), wall.p(us, 0, z_lo), wall.p(un, 0, z_hi)]
            B.face(pts, B.uv_flat("grey_mid", pts), facing=(wall.n[0], wall.n[1], 0))
    # sloped top: north corners at z_hi, south corners at z_lo
    pts = [(*p, z_hi if local(p)[0] < sum(local(q)[0] for q in ring) / 4 else z_lo) for p in ring]
    B.face(pts, B.uv_flat("grey_mid", pts), facing=(0, 0, 1))


def B_post(B, a, e, z1, r=0.3):
    ring = W([(a - r, e - r), (a + r, e - r), (a + r, e + r), (a - r, e + r)])
    for wall in mk.walls(B, ring):
        wall.quad(0, None, GRADE, z1, "white")


# View-only cameras (renders/ is gitignored). The architect photos use shift lenses, so each was
# fitted as a level camera with a free vertical principal point v0 (rms 1-6 px, points in REFS.md);
# Blender has no shift here, so the render is 2 * v0 tall and the photo frame is its top rows.
def _level(x, y, z, yaw_deg, lens):
    t = math.radians(yaw_deg)
    return ((x, y, z), (x + 50 * math.cos(t), y + 50 * math.sin(t), z), lens)


CAMERAS["vo_se"] = (_level(58.0, -39.0, 0.6, 143.0, 21.7), (768, 844))     # dsai SE dusk, 768 x 498
CAMERAS["vo_e"] = (_level(86.9, 42.7, 6.0, -148.8, 50.4), (768, 716))  # Construction Canada E, 768 x 480
CAMERAS["vo_w"] = (_level(-100.0, -51.0, 5.9, 29.2, 29.7), (768, 796))     # dsai W, 768 x 610


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes="No free photo exists; built from view-only architect/press photos (heights from level-camera fits), Esri satellite and OSM. North link kept 0.65 m off Scurfield Hall (its pilasters). Plans not placed in layout.json.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
