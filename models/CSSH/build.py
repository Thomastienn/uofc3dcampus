"""CSSH (Cenovus Spo'pi Solar House) mobile exterior on the shared trim sheet. See refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/CSSH/build.py"); result = ns["main"]()
Outputs in OUT: CSSH.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402
import mktiers as mt  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # no freely licensed photo found

# View-only comparisons (renders/*.png are not committed): name -> ((loc, target, lens_mm), (w, h)).
CAMERAS = {
    "view_w": (((-36.7, 7.5, 2.5), (-6.5, 0.5, 2.5), 72), (900, 600)),
    "view_sw": (((-15.0, -12.0, 2.2), (-2.0, -2.0, 2.2), 38), (900, 600)),
}


# -------------------------------------------------------------------- BUILD ----
DECK = 0.9                      # platform top above ground
RISE = 0.8                      # shell lifted to LiDAR (HRDEM 2020: ridge 5.3-5.8, slopes ~1 m over the old 4.75 shell)
APEX_Y, APEX_Z = -0.6, 4.75 + RISE     # roof ridge line
T = 0.2                         # roof shell thickness
HEIGHT = APEX_Z

# Roof stations west to east: x, north wall y, south eave y. -4.4 and 4.95 are the recessed end walls.
XS = [-5.65, -4.4, -2.4, 0.2, 2.4, 4.95, 6.28]
YN = [2.45, 2.75, 3.15, 3.45, 3.05, 2.4, 2.0]
YE = [-6.0, -6.2, -6.5, -6.65, -6.6, -6.2, -5.95]
SOUTH_WALL = [(-5.58, -4.7), (-4.4, -5.15), (-2.4, -5.92), (0.06, -6.27), (2.46, -6.19),
              (4.95, -5.5), (5.73, -5.27)]      # floor plan outline
# South slope, apex to eave: fraction of the run, height.
SF, SZ = [0.0, 0.31, 0.64, 1.0], [APEX_Z, 4.45 + RISE, 3.85 + RISE, 2.95 + RISE]

WHITE = (0.93, 0.94, 0.94)
WOOD = (1.0, 0.76, 0.59)       # brown stained boards (2023 panorama), on the board tile
WOOD_DARK = (0.80, 0.62, 0.49)

# PV array: 7 columns x 5 rows on the south slope (aerial); 3 dark units across the ridge.
PV_X = np.linspace(-5.5, 6.15, 8)
PV_F = np.linspace(0.20, 0.975, 6)
SKY_X = np.linspace(-0.55, 1.8, 4)
SKY_S, SKY_N = 0.18, 0.22       # extent down the south / north slope
GX, GF = 0.035, 0.006           # half gap between modules (m, slope fraction)


def at(x, table):
    return float(np.interp(x, XS, table))


def north_profile(x, inner=False):
    """North base to ridge: the white shell wraps down to the deck. [(y, z)], base first."""
    yn = at(x, YN)
    if inner:
        return [(yn - T, DECK - 0.03), (yn - T, 2.35 + RISE), (yn - 0.71, 3.36 + RISE), (yn - 1.75, 4.15 + RISE)]
    return [(yn, DECK - 0.03), (yn, 2.4 + RISE), (yn - 0.55, 3.5 + RISE), (yn - 1.7, 4.35 + RISE)]


def south_z(f):
    return float(np.interp(f, SF, SZ))


def under_south(x, y):
    return south_z((y - APEX_Y) / (at(x, YE) - APEX_Y)) - T


def face(B, pts, tile, tint=(1, 1, 1), facing=None):
    uvs = B.uv_flat(tile, pts)
    if uvs is None:
        w = mk.TRIM["tiles"][tile]["width_m"]
        b, t = B.strip(tile)
        uvs = [(0.1, b), (0.1 + 1 / w, b), (0.1 + 1 / w, t), (0.1, t)][:len(pts)]
    return B.face(pts, uvs, tint, facing)


def board_face(B, pts, along, z, tint):
    """Wood boards on the board-formed tile. along = metres along the wall per point (< 4.8 m span),
    z = heights. Vertical boards: the tile is turned a quarter."""
    b, t = B.strip("concrete_board")
    k = min(along)
    uvs = [(h / 4.8, b + min((a - k) / 2.4, 1.0) * (t - b)) for a, h in zip(along, z)]
    B.face(pts, uvs, tint)


def flat_boards(B, pts, tint, axis):
    """Horizontal boards on a vertical face; axis = 0 (face along x) or 1 (along y)."""
    b, t = B.strip("concrete_board")
    z0, z1 = min(p[2] for p in pts), max(p[2] for p in pts)
    uvs = [(p[axis] / 4.8, b + (p[2] - z0) / max(z1 - z0, 2.4) * (t - b)) for p in pts]
    return B.face(pts, uvs, tint)


def solid(B, x0, x1, y0, y1, z0, z1, tile, tint=(1, 1, 1)):
    """Closed axis-aligned box, normals out."""
    c = lambda i, j, k: ((x0, x1)[i], (y0, y1)[j], (z0, z1)[k])
    for axis in range(3):
        for s in (0, 1):
            idx = []
            for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)):
                v = [a, b]
                v.insert(axis, s)
                idx.append(v)
            n = [0, 0, 0]
            n[axis] = 1 if s else -1
            pts = [c(*v) for v in idx]
            if tile == "concrete_board" and axis < 2:
                f = flat_boards(B, pts, tint, 1 - axis)
                f.normal_update()
                if f.normal.dot(n) < 0:
                    f.normal_flip()
            else:
                face(B, pts, "neutral" if tile == "concrete_board" else tile, tint, facing=n)


def prism_y(B, profile, y0, y1, tile, tint):
    """Closed solid from an (x, z) profile extruded along y (stairs, ramp)."""
    a = [B.bm.verts.new((x, y0, z)) for x, z in profile]
    b = [B.bm.verts.new((x, y1, z)) for x, z in profile]
    n = len(profile)
    fs = [B.bm.faces.new(a), B.bm.faces.new(b[::-1])]
    fs += [B.bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n])) for i in range(n)]
    mk.bmesh.ops.recalc_face_normals(B.bm, faces=fs)
    uv, col = mk.TRIM["swatches"][tile]["uv"], (*[mk.lin(t) for t in tint], 1.0)
    for f in fs:
        for loop in f.loops:
            loop[B.uv].uv = (uv[0], 1 - uv[1])
            loop[B.col] = col
    mk.bmesh.ops.triangulate(B.bm, faces=fs[:2])


def rail(B, a, b, posts):
    """Black railing from a to b (xyz at walking level): top rail, mid rail, posts."""
    a, b = np.array(a, float), np.array(b, float)
    for i in range(posts):
        p = a + (b - a) * i / (posts - 1)
        solid(B, p[0] - 0.025, p[0] + 0.025, p[1] - 0.025, p[1] + 0.025, p[2] - 0.04, p[2] + 1.0, "grey_dark")
    d = (b - a) / np.linalg.norm(b - a)
    side = np.cross(d, (0, 0, 1))
    side *= 0.035 / np.linalg.norm(side)
    for h, t in ((1.0, 0.07), (0.18, 0.04)):
        q = [p + (0, 0, h + dz) + s * side for p in (a - d * 0.045, b + d * 0.045) for dz in (0, t) for s in (-1, 1)]
        for ids in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            pts = [tuple(q[i]) for i in ids]
            mid = np.mean(pts, axis=0) - np.mean(q, axis=0)
            face(B, pts, "grey_dark", facing=tuple(mid))


def roof(B):
    """One closed shell; the PV modules are cells of its outer surface, so nothing floats."""
    xs = sorted(set(XS) | {round(float(v + s * GX), 3) for g in (PV_X, SKY_X) for v in g for s in (-1, 1)
                           if XS[0] < v + s * GX < XS[-1]})
    fs = sorted(set(SF) | {SKY_S} | {round(float(v + s * GF), 4) for v in PV_F for s in (-1, 1) if 0 < v + s * GF < 1})

    def section(x, inner):
        n = north_profile(x, inner)
        ridge = (APEX_Y, APEX_Z - (T if inner else 0))
        y3, z3 = n[-1]
        g = SKY_N          # extra vertex where the ridge units end on the north slope
        n = n + [(APEX_Y + g * (y3 - APEX_Y), ridge[1] + g * (z3 - ridge[1])), ridge]
        s = [(APEX_Y + f * (at(x, YE) - APEX_Y), south_z(f) - (T if inner else 0)) for f in fs[1:]]
        return [(x, y, z) for y, z in n + s]

    out, inn = [section(x, False) for x in xs], [section(x, True) for x in xs]
    RIDGE = 5                      # index of the ridge point in a section

    def inside(grid, v):
        return any(grid[i] + GX < v < grid[i + 1] - GX for i in range(len(grid) - 1))

    for i in range(len(xs) - 1):
        xm = (xs[i] + xs[i + 1]) / 2
        for j in range(len(out[0]) - 1):
            dark = False
            if j == RIDGE - 1:
                dark = inside(SKY_X, xm)
            elif j >= RIDGE:
                fm = (fs[j - RIDGE] + fs[j - RIDGE + 1]) / 2
                dark = (fm < SKY_S and inside(SKY_X, xm)) or (
                    inside(PV_X, xm) and any(PV_F[k] + GF < fm < PV_F[k + 1] - GF for k in range(5)))
            q = [out[i][j], out[i + 1][j], out[i + 1][j + 1], out[i][j + 1]]
            face(B, q, "glass_black" if dark else "neutral", (1, 1, 1) if dark else WHITE, facing=(0, -0.2 if j >= RIDGE else 0.2, 1))
            q = [inn[i][j], inn[i + 1][j], inn[i + 1][j + 1], inn[i][j + 1]]
            face(B, q, "neutral", WOOD, facing=(0, 0.2 if j >= RIDGE else -0.2, -1))   # wood soffit
        for j, n in ((0, (0, 0, -1)), (len(out[0]) - 1, (0, -1, 0))):                  # base and eave edge
            face(B, [out[i][j], out[i + 1][j], inn[i + 1][j], inn[i][j]], "neutral", WHITE, facing=n)
    for i, n in ((0, (-1, 0, 0)), (len(xs) - 1, (1, 0, 0))):                           # arched end frames
        for j in range(len(out[0]) - 1):
            face(B, [out[i][j], out[i][j + 1], inn[i][j + 1], inn[i][j]], "neutral", WHITE, facing=n)


def end_wall(B, x, wall_y, sign):
    """Recessed arched end wall, horizontal boards, filling the shell down to the deck."""
    prof = north_profile(x, True) + [(APEX_Y, APEX_Z - T)]
    prof += [(APEX_Y + f * (at(x, YE) - APEX_Y), south_z(f) - T) for f in SF[1:]
             if APEX_Y + f * (at(x, YE) - APEX_Y) > wall_y]
    prof += [(wall_y, under_south(x, wall_y))]
    pts = [(x, prof[0][0], DECK - 0.02)] + [(x, y, z + 0.03) for y, z in prof[1:]] + [(x, wall_y, DECK - 0.02)]
    f = flat_boards(B, pts, WOOD, 1)
    if f.normal.x * sign < 0:
        f.normal_flip()
    mk.bmesh.ops.triangulate(B.bm, faces=[f])


def south_wall(B):
    """Curved south wall with vertical boards, following the plan, up into the roof."""
    run = 0.0
    for (ax, ay), (bx, by) in zip(SOUTH_WALL, SOUTH_WALL[1:]):
        L = float(np.hypot(bx - ax, by - ay))
        pts = [(ax, ay, DECK - 0.02), (bx, by, DECK - 0.02), (bx, by, under_south(bx, by) + 0.03),
               (ax, ay, under_south(ax, ay) + 0.03)]
        board_face(B, pts, [0, L, L, 0], [p[2] for p in pts], WOOD)
        run += L
    # glazed door pair toward the east end (2014 photo)
    W = mk.Wall(B, SOUTH_WALL[4], SOUTH_WALL[5])
    W.box(0.25, 2.05, DECK - 0.01, DECK + 2.2, -0.03, 0.04, "metal_light")
    for u in (0.32, 1.18):
        W.box(u, u + 0.8, DECK + 0.1, DECK + 2.12, 0.02, 0.06, "glass_black")


def west_end(B):
    solid(B, -5.55, -4.37, -2.45, -0.45, DECK - 0.015, DECK + 3.0, "concrete_board", WOOD)      # boarded bump-out
    solid(B, -5.59, -5.52, -1.95, -0.95, DECK + 2.02, DECK + 2.55, "metal_light")               # its high window
    solid(B, -5.61, -5.57, -1.89, -1.01, DECK + 2.08, DECK + 2.49, "glass_black")
    for y0, z0, z1 in ((-1.15, 0.65, 1.45), (-1.65, 0.65, 1.15)):                               # electrical boxes
        solid(B, -5.68, -5.53, y0, y0 + 0.32, DECK + z0, DECK + z1, "grey_mid")
    solid(B, -4.45, -4.37, -3.8, -2.78, DECK - 0.01, DECK + 2.18, "metal_light")         # glass door
    solid(B, -4.47, -4.43, -3.68, -2.9, DECK + 0.12, DECK + 2.06, "glass_black")
    solid(B, -4.45, -4.37, 1.12, 1.88, DECK + 0.85, DECK + 2.05, "metal_light")          # tall window
    solid(B, -4.47, -4.43, 1.2, 1.8, DECK + 0.93, DECK + 1.97, "glass_black")


def deck(B):
    ring = mk.ring([(-6.2, -5.35), (-2.45, -6.7), (0.06, -7.0), (2.5, -6.92), (5.9, -6.0), (6.45, -5.6),
                    (6.45, 2.0), (5.0, 2.5), (2.4, 3.15), (0.2, 3.55), (-2.4, 3.25), (-4.4, 2.9), (-6.2, 2.85)])
    mk.extrude(B, ring, [(0.0, DECK, "concrete_board", WOOD_DARK)], roof=None)
    B.poly(ring, DECK, "neutral", tint=(0.66, 0.58, 0.50))
    B.poly(ring, 0.0, "grey_dark", up=False)


def access(B):
    # stairs at the south-west, down toward the west
    run, rise = 0.28, DECK / 5
    prof = [(-6.17, 0.003)]
    for i in range(1, 5):
        x = -6.2 - (i - 1) * run
        prof += [(-6.17 if i == 1 else x, DECK - i * rise), (x - run, DECK - i * rise)]
    prof += [(-6.2 - 4 * run, 0.003)]
    prism_y(B, prof, -4.1, -2.65, "concrete", (0.9, 0.86, 0.8))
    B.tag = "md"
    for y in (-4.05, -2.7):
        rail(B, (-6.15 - 4 * run, y, rise), (-6.14, y, DECK), 3)
    B.tag = "lo"
    # concrete ramp at the north-west, down to the sidewalk
    prism_y(B, [(-11.4, 0.006), (-6.16, 0.006), (-6.16, DECK - 0.008), (-11.4, 0.03)], 2.15, 3.55, "white", (0.86, 0.86, 0.84))
    for y in (2.2, 3.5):
        B.tag = "md"
        rail(B, (-11.2, y, 0.06), (-6.13, y, DECK - 0.01), 6)
    # deck guards: west front beside the stairs, north-west corner, south-east end
    rail(B, (-6.12, -5.28, DECK), (-6.12, -4.16, DECK), 3)
    rail(B, (-6.12, 1.4, DECK), (-6.12, 2.0, DECK), 2)
    rail(B, (3.4, -6.64, DECK), (5.88, -5.93, DECK), 5)


def build():
    B = mk.Builder()
    roof(B)
    end_wall(B, -4.4, -5.17, -1)       # 2 cm proud of the south wall: no shared edge
    end_wall(B, 4.95, -5.52, 1)
    south_wall(B)
    B.tag = "md"                       # lo (3k tris) drops openings, railings, bed strips
    west_end(B)
    B.tag = "lo"
    solid(B, 4.92, 6.2, -3.05, -0.5, DECK - 0.015, DECK + 3.0, "concrete_board", WOOD)   # east bump-out (plan only)
    deck(B)
    access(B)
    B.tag = "md"
    # six pale strips in the bed south of the deck (aerial; use unknown, kept flat)
    for x in (-5.7, -3.95, -2.1, -0.15, 1.55, 3.5):
        solid(B, x - 0.4, x + 0.4, -8.2, -5.2, 0.003, 0.09, "concrete")
    B.tag = "lo"
    open_swatch_uvs(B)
    return mk.finish(B, CODE)


def open_swatch_uvs(B):
    """Swatch faces map to one point; spread them 3 px inside the swatch so the QA gate sees UV area."""
    r = 3 / mk.TRIM["size"][1]
    for f in B.bm.faces:
        uvs = [loop[B.uv].uv.copy() for loop in f.loops]
        if all((u - uvs[0]).length < 1e-6 for u in uvs):
            for i, loop in enumerate(f.loops):
                a = 2 * np.pi * i / len(uvs)
                loop[B.uv].uv = (uvs[0].x + r * np.cos(a), uvs[0].y + r * np.sin(a))


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         notes="Floor level in the model: deck 0.9 m above ground. See refpack/REFS.md.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
