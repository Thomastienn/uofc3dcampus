"""TI mobile exterior on the shared trim sheet: Taylor Institute for Teaching and Learning
(Diamond Schmitt / Gibbs Gage, 2016). Spec: refpack/REFS.md. Pipeline: models/_tools/TEMPLATE.md.

Massing: a glazed spine (ground entrances at both ends, a glass box on top that cantilevers
past both blocks) between a NW and a SE block clad in grey vertical metal panels. The spine
axis runs at ~31 deg north of east; (u, n) below are metres along / across it.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/TI/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: TI.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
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
REFS = 3                        # committable reference photos in refs/

# -------------------------------------------------------------------- BUILD ----
# Heights: ZT from City of Calgary 3D Buildings (struct 2297004, rooftop 1127.55 at the NE box,
# ground 1113.04 there); H_SE / H_NW / ZB measured on fitted cameras (ref1, ref2), REFS.md.
ZT = 14.5                       # glass box top (coping)
ZB = 5.2                        # glass box soffit
H_SE, H_NW = 11.0, 11.9         # block parapet tops
ST2 = 5.4                       # second-storey floor of the blocks
UP = (14.2, -5.0, 19.0, -19.0, 4.0)   # SE clerestory roof: top z, u0, u1, n0, n1 (satellite + ref2)
N0, N1 = 7.6, 17.6              # spine strip across the axis [plan F02 cantilevers]
U0, U1 = -27.8, 40.7            # glass box ends [plan F02]
USW, ZSW = -19.1, 3.7           # SW entrance glazing line (plan F01) and its head height (ref2)
A = math.radians(31.0)
AU, AN = (math.cos(A), math.sin(A)), (-math.sin(A), math.cos(A))

TAUPE = (0.92, 0.86, 0.76)      # warm grey-taupe panels on metal_seam (~170 grey): photo mean 134,122,101 in sun
LIGHT = (0.90, 0.86, 0.78)      # light accent panels
BRONZE = (0.45, 0.36, 0.26)     # vertical fins on the NW wing SW face, on `neutral`
WOOD = (0.62, 0.42, 0.26)       # SW soffit, on `neutral`
# window-to-wall ratio per storey by facing (lower, upper): NW face dsai_north, NE face ref1,
# SW faces ref2; SE faces [inferred]
WWR = {"+n": (0.25, 0.45), "+u": (0.45, 0.45), "-n": (0.3, 0.3), "-u": (0.1, 0.1)}


def xy(u, n):
    return (u * AU[0] + n * AN[0], u * AU[1] + n * AN[1])


def un(p):
    return (p[0] * AU[0] + p[1] * AU[1], p[0] * AN[0] + p[1] * AN[1])


def clip(ring, lo, hi):
    """Sutherland-Hodgman clip of an xy ring to lo <= n <= hi; returns a CCW xy ring."""
    pts = [un(p) for p in ring]
    for lim, keep in ((lo, lambda q: q[1] >= lo), (hi, lambda q: q[1] <= hi)):
        out = []
        for i, b in enumerate(pts):
            a = pts[i - 1]
            if keep(b) != keep(a):
                t = (lim - a[1]) / (b[1] - a[1])
                out.append((a[0] + (b[0] - a[0]) * t, lim))
            if keep(b):
                out.append(b)
        pts = out
    pts = [q for i, q in enumerate(pts) if math.dist(q, pts[i - 1]) > 0.05]
    return mk.ring([xy(*q) for q in pts])


def rect_un(u0, u1, n0, n1):
    return mk.ring([xy(u0, n0), xy(u1, n0), xy(u1, n1), xy(u0, n1)])


def facing(W):
    nu, nn = un(W.n)
    return ("+u" if nu > 0 else "-u") if abs(nu) > abs(nn) else ("+n" if nn > 0 else "-n")


def clad_block(B, ring, H, rng):
    """Vertical taupe panels in mixed shades, light accents, tall windows per storey, parapet."""
    for W in mk.walls(B, ring):
        u = 0.0
        while u < W.L - 0.05:                                  # panel strips 0.6-1.8 m, mixed shades
            w = min(rng.choice((0.6, 1.2, 1.2, 1.8)), W.L - u)
            k = rng.choice((0.6, 0.72, 0.84, 0.96))
            W.quad(u, u + w, 0, H, "metal_seam", tint=tuple(c * k for c in TAUPE))
            if rng.random() < 0.3:
                z = rng.uniform(0.8, H - 1.5)
                W.quad(u, u + w, z, z + 0.45, "neutral", off=0.02, tint=LIGHT)
            u += w
        if W.L < 4:
            continue
        cols, u = [], rng.uniform(0.6, 2.4)                    # window columns shared by both storeys (ref1)
        while u < W.L - 1.8:
            w = rng.choice((1.2, 1.2, 2.4))
            if u + w < W.L - 0.6:
                cols.append((u, u + w))
            u += w + 1.2
        for (z0, z1), r in zip(((0.6, ST2 - 0.6), (ST2 + 0.6, H - 1.0)), WWR[facing(W)]):
            for c0, c1 in cols:
                if rng.random() < r * 1.6:
                    W.quad(c0, c1, z0, z1, "curtain_grey", off=0.03, tint=mk.jitter(rng, 0.85, 1.0))
    mk.parapet(B, ring, H - 0.6, h=0.6, outer=None, inner="grey_mid", cap="metal_light", roof="roof_membrane")


def tri(B, pts, tile, tint, facing):
    b, t = B.strip(tile)
    B.face(pts, [(0.1, b), (0.9, b), (0.9, t), (0.1, t)][:len(pts)], tint, facing)


def fins(B, W, u0, u1, n, z1, depth=0.6):
    """n bronze vertical fins standing out of wall W (front + two sides each)."""
    for i in range(n):
        u = u0 + (u1 - u0) * (i + 0.5) / n
        W.quad(u - 0.08, u + 0.08, 0, z1, "neutral", off=depth, tint=BRONZE)
        for s in (-1, 1):
            a, b = W.p(u + 0.08 * s, 0.02, 0), W.p(u + 0.08 * s, depth, 0)
            tri(B, [a, b, (b[0], b[1], z1), (a[0], a[1], z1)], "neutral",
                tuple(c * 0.8 for c in BRONZE), (W.d[0] * s, W.d[1] * s, 0))


def build():
    f01 = O["floors"]["01"]["polygons"][0]["exterior"]
    f02 = O["floors"]["02"]["polygons"][0]["exterior"]
    B = mk.Builder()
    rng = random.Random(1)
    # NW and SE blocks: F02 outline either side of the spine
    nw = clip(f02, N1, 99)
    clad_block(B, nw, H_NW, rng)
    clad_block(B, clip(f02, -99, N0), H_SE, rng)
    # bronze fins on the NW wing SW face (u = -20.8, n 17.8..24.9) [seen ref2, dsai_west]
    for W in mk.walls(B, nw):
        (ua, na), (ub, nb) = un(W.a), un(W.p(W.L, 0, 0)[:2])
        if abs(ua + 20.8) < 0.5 and abs(ub + 20.8) < 0.5:
            fins(B, W, 0.3, W.L - 0.3, 8, H_NW - 0.3)
    # SE clerestory: taupe walls with a strip of windows below the roof
    zt, u0, u1, n0, n1 = UP
    up = rect_un(u0, u1, n0, n1)
    mk.extrude(B, up, [(H_SE - 0.6, zt, "metal_seam", tuple(c * 0.8 for c in TAUPE))], roof="roof_membrane")
    for W in mk.walls(B, up):
        W.quad(0.6, W.L - 0.6, zt - 1.6, zt - 0.5, "ribbon_window", off=0.03)
    # spine ground storey: F01 inside the strip, glazed entrances at both ends
    mk.extrude(B, clip(f01, N0, N1), [(0, ZB, "storefront")], roof=None)
    # glass box over the whole spine, cantilevered at both ends
    box = rect_un(U0, U1, N0, N1)
    mk.extrude(B, box, mk.storeys(ZB, ZT - 0.2, 2, "glass_pale", (0.88, 0.96, 0.96)), roof=None)
    mk.parapet(B, box, ZT - 0.2, h=0.2, outer="metal_light", inner="metal_light", cap="metal_light", roof="roof_membrane")
    B.poly(rect_un(USW, U1, N0, N1), ZB, "neutral", up=False, tint=(0.85, 0.85, 0.85))   # NE soffit, light [seen ref1]
    # SW soffit: wood plane sloping from the box edge down to the entrance head, closed at the sides
    a0, a1, b0, b1 = xy(U0, N0), xy(U0, N1), xy(USW, N0), xy(USW, N1)
    tri(B, [(*a0, ZB), (*b0, ZSW), (*b1, ZSW), (*a1, ZB)], "neutral", WOOD, (0, 0, -1))
    for (p, q), s in (((a0, b0), -1), ((a1, b1), 1)):
        tri(B, [(*p, ZB), (*q, ZB), (*q, ZSW)], "neutral", tuple(c * 0.85 for c in WOOD), (AN[0] * s, AN[1] * s, 0))
    return mk.finish(B, CODE)


# Cameras: name -> (mk.fit_camera(...) dict, (w, h)). Correspondences (u, n, z) -> photo px at
# the committed size; unknown heights (block parapets, box soffit) are measured, not fitted.
def _fit(pts, size, guess):
    return mk.fit_camera([(*xy(u, n), z) for (u, n, z), _ in pts], [q for _, q in pts], size, guess)


REF1 = [((U1, N0, ZT), (435, 149)), ((U1, N0, ZB), (435, 292.5)), ((U1, N1, ZT), (495, 187.5)),
        ((U1, N1, ZB), (495, 297.5)), ((30.3, N0, 0), (320, 367.5)), ((30.3, N0, ZT), (320, 180))]
# ref2: the SW plaza is ~0.5 m below the floor (City ground min 1112.44 there) and the street lower still
REF2 = [((U0, N1, ZT), (113, 54)), ((U0, N0, ZT), (258, 44)), ((-11.0, -20.4, -0.5), (632, 263)),
        ((-20.8, 24.9, -0.5), (72, 273)), ((-20.8, 17.8, -0.5), (150, 272))]


def _lift(fit, dz):
    """Camera fitted below the z = 0 render ground (street below the plaza): raise it for the render."""
    up = lambda p: (p[0], p[1], p[2] + dz)
    return (up(fit["loc"]), up(fit["target"]), fit["lens"])

CAMERAS = {
    "ref1_east": (_fit(REF1, (768, 469), ((58.3, 12.0, 1.6), (26.2, 25.9, 8.7), 24.0)), (768, 469)),   # rms 2.7 px
    "ref2_sw": (_lift(_fit(REF2, (768, 432), ((-56.0, -36.0, 1.6), (0.0, 5.0, 6.0), 26.0)), 0.6), (768, 432)),   # rms 3.0 px, z -0.5 lifted 0.6
}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, ZT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm=O["osm"]["id"], name="Taylor Institute for Teaching and Learning")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, ZT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
