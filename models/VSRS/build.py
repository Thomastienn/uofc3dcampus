"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# View-only photo camera (renders/view_only, never committed): entrance from the SE road.
VO_CAMERAS = {"vo1_hero": (((36.8, -46.2, 1.6), (16.55, -22.7, 6.2), 28.0), (768, 432)),
              # top-down, framed like refs/view_only/vo_b20.jpg (Bing z20 mosaic, 0.0936 m/px)
              "vo_b20": (((-14.3, 8.899, 1000.0), (-14.3, 8.9, 0.0), 375.4), (512, 640))}


# -------------------------------------------------------------------- BUILD ----
# Veterinary Science Research Station (Spy Hill campus). One storey, white walls, low-pitch
# metal gable roofs over the west and north wings, a conical roof over the SE rotunda
# (entrance), and a red barn-style monitor running diagonally over the wing junction
# (the F02 "V" rooms are attic plant / catwalks under the ridges). See refpack/REFS.md.
import math  # noqa: E402

EAVE = 4.3          # wall top / eave, from the entrance photo (door 2.3 m scale)
RIDGE = 7.2         # wing ridges: north gable-end shadow vs eave shadow in the Bing aerial (6.2-8.0 m)
BARN_EAVE, BARN_RIDGE = 8.45, 11.2  # red monitor, full-res entrance photo (scaled by its 10.4 m width)
CUP_EAVE, CUP_RIDGE, CUP_HW = 11.1, 11.9, 1.45   # ridge cupola on the monitor (photo + aerials)
HEIGHT = CUP_RIDGE
ROT = math.radians(-4.2)            # building grid vs model frame (OSM edges)
ROOF, ROOF_T = "metal_seam", (0.62, 0.63, 0.65)
# Rotunda cone: reads dark grey in the entrance photo but light metal in both aerials; split it.
CONE_T = (0.53, 0.54, 0.57)
WALL, WALL_T = "neutral", (0.97, 0.97, 0.96)
RED = (0.80, 0.17, 0.15)
OSM_WAY = "way/307470166"


def to_model(x, y):
    """Local building grid (axis-aligned wings) -> model frame."""
    c, s = math.cos(ROT), math.sin(ROT)
    return (c * x - s * y, s * x + c * y)


def tri_wall(B, a, b, z0, apex, tile, tint, out):
    """Gable-end triangle a-b at z0 rising to apex (x, y, z), facing 2D point `out`."""
    w = mk.TRIM["tiles"][tile]["width_m"]
    lo, hi = B.strip(tile)
    L = math.dist(a, b)
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    B.face([(*a, z0), (*b, z0), apex], [(0, lo), (L / w, lo), (L / w / 2, hi)], tint,
           facing=(out[0] - m[0], out[1] - m[1], 0))


def slope(B, p0, p1, z0, q0, q1, z1, tile, tint):
    """Roof plane: eave edge p0-p1 at z0, ridge edge q0-q1 at z1 (2D points)."""
    w = mk.TRIM["tiles"][tile]["width_m"]
    lo, hi = B.strip(tile)
    L = math.dist(p0, p1)
    B.face([(*p0, z0), (*p1, z0), (*q1, z1), (*q0, z1)], [(0, lo), (L / w, lo), (L / w, hi), (0, hi)],
           tint, facing=(0, 0, 1))


def gable(B, x0, x1, y0, y1, axis, r, ze, zr, ends=(True, True), tile=ROOF, tint=ROOF_T,
          wall=WALL, wall_t=WALL_T, rot=to_model):
    """Gable roof over local rect; axis 'x' = ridge along x at y=r, 'y' = ridge along y at x=r."""
    if axis == "x":
        P = lambda u, v: rot(u, v)  # noqa: E731
        u0, u1, v0, v1 = x0, x1, y0, y1
    else:
        P = lambda u, v: rot(v, u)  # noqa: E731
        u0, u1, v0, v1 = y0, y1, x0, x1
    slope(B, P(u0, v0), P(u1, v0), ze, P(u0, r), P(u1, r), zr, tile, tint)
    slope(B, P(u1, v1), P(u0, v1), ze, P(u1, r), P(u0, r), zr, tile, tint)
    for u, d, on in ((u0, -1, ends[0]), (u1, 1, ends[1])):
        if on:
            tri_wall(B, P(u, v0), P(u, v1), ze, (*P(u, r), zr), wall, wall_t, P(u + d, r))


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    mk.extrude(B, fp, [(0, EAVE, WALL, WALL_T)], roof=None, rng=rng, jit=(0.94, 1.0))
    B.poly(fp, EAVE, ROOF, tint=ROOF_T)          # flat fill under the gables (junction, bumps)

    # Windows: glass_black punched 1.2 x 1.2 m; [seen] on the rotunda, [inferred] elsewhere at 9 m.
    for W in mk.walls(B, fp):
        if W.L < 5.0:
            continue
        mid = W.L / 2
        if math.dist(W.p(mid, 0, 0)[:2], (16.55, -22.7)) < 1.0:
            W.quad(mid - 2.2, mid + 2.2, 0, 2.55, "grey_mid", off=0.03)         # entrance surround
            W.quad(mid - 1.45, mid + 1.45, 0, 2.3, WALL, off=0.06, tint=RED)    # red storefront frame
            for u in (mid - 1.3, mid + 0.55):                                   # dark sidelights
                W.quad(u, u + 0.75, 0.1, 2.15, "glass_black", off=0.08)
            W.box(mid - 2.3, mid + 2.3, 2.55, 2.75, 0, 0.35, "grey_mid")         # surround cap
            continue
        n = max(1, int(W.L // 9))
        for k in range(n):
            u = W.L * (k + 0.5) / n
            W.quad(u - 0.8, u + 0.8, 0.9, 2.5, "grey_mid", off=0.02)
            W.quad(u - 0.6, u + 0.6, 1.1, 2.3, "glass_black", off=0.04)

    # West wing: ridge E-W; east end runs into the monitor / rotunda.
    gable(B, -55.7, -4.0, -20.8, 10.9, "x", -3.9, EAVE, RIDGE, ends=(True, False))
    # North wing: ridge N-S; lower part is wider (east wall steps out below y 31).
    # Both parts share one ridge line (aerial: local x -0.2), so the wider lower part is flatter east.
    gable(B, -14.7, 16.8, -4.8, 31.3, "y", -0.2, EAVE, RIDGE, ends=(False, False))
    gable(B, -15.4, 12.5, 31.3, 52.1, "y", -0.2, EAVE, RIDGE, ends=(False, True))
    # East cross gable, steep: aerial shows its valleys meeting the north wing slope near x 4.
    # The OSM bump is drawn on model axes, so no grid rotation here.
    gable(B, 4.0, 24.6, 8.5, 14.5, "x", 11.5, EAVE, 6.4, ends=(False, True), rot=lambda u, v: (u, v))

    # Rotunda: low 24-facet cone; apex = circle fit of the OSM arc (aerial: hip lines meet there).
    cx, cy = 6.97, -12.29
    R, n, w = 14.6, 24, mk.TRIM["tiles"][ROOF]["width_m"]
    lo, hi = B.strip(ROOF)
    apex = (cx, cy, EAVE + R * 0.12)                 # photo: apex ~6.05 m
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p0 = (cx + R * math.cos(a0), cy + R * math.sin(a0), EAVE - 0.05)
        p1 = (cx + R * math.cos(a1), cy + R * math.sin(a1), EAVE - 0.05)
        L = math.dist(p0, p1) / w
        B.face([p0, p1, apex], [(0, lo), (L, lo), (L / 2, hi)], CONE_T, facing=(0, 0, 1))

    # Red barn monitor over the junction (F02 room 201V), diagonal, gable ends NW and SE.
    nw0, nw1, se0, se1 = (-19.0, 12.2), (-11.1, 18.9), (-0.8, -9.1), (7.2, -2.4)
    ax = math.atan2(se0[1] - nw0[1], se0[0] - nw0[0])
    o = ((nw0[0] + nw1[0]) / 2, (nw0[1] + nw1[1]) / 2)
    ln = math.dist(o, ((se0[0] + se1[0]) / 2, (se0[1] + se1[1]) / 2))
    hw = math.dist(nw0, nw1) / 2

    def brot(u, v):
        return (o[0] + u * math.cos(ax) - v * math.sin(ax), o[1] + u * math.sin(ax) + v * math.cos(ax))

    barn = [brot(0, -hw), brot(ln, -hw), brot(ln, hw), brot(0, hw)]
    mk.extrude(B, mk.ring(barn), [(5.0, BARN_EAVE, WALL, RED)], roof=None)
    gable(B, -0.3, ln + 0.3, -hw - 0.3, hw + 0.3, "x", 0, BARN_EAVE - 0.1, BARN_RIDGE,
          ends=(False, False), rot=brot)                          # light metal (both aerials)
    for u, d in ((0, -1), (ln, 1)):
        tri_wall(B, brot(u, -hw), brot(u, hw), BARN_EAVE, (*brot(u, 0), BARN_RIDGE), WALL, RED, brot(u + d, 0))
    gv = mk.Wall(B, brot(ln, -hw), brot(ln, hw))                   # SE gable louvres (photo)
    gv.quad(hw - 0.88, hw + 0.88, 7.2, 8.3, "louvres", off=0.03, fit=True)
    gv.quad(hw - 0.33, hw + 0.33, 9.25, 10.3, "louvres", off=0.03, fit=True)
    # Ridge cupola: red walls rising out of the slopes, own small gable; runs most of the length.
    c0, c1 = 2.5, ln - 1.0
    cup = [brot(c0, -CUP_HW), brot(c1, -CUP_HW), brot(c1, CUP_HW), brot(c0, CUP_HW)]
    mk.extrude(B, mk.ring(cup), [(10.3, CUP_EAVE, WALL, RED)], roof=None)
    gable(B, c0 - 0.2, c1 + 0.2, -CUP_HW - 0.2, CUP_HW + 0.2, "x", 0, CUP_EAVE - 0.05, CUP_RIDGE,
          ends=(False, False), rot=brot)
    for u, d in ((c0, -1), (c1, 1)):
        tri_wall(B, brot(u, -CUP_HW), brot(u, CUP_HW), CUP_EAVE, (*brot(u, 0), CUP_RIDGE), WALL, RED, brot(u + d, 0))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, osm=OSM_WAY)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VO_CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
