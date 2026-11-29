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
# View-only photo (UCalgary, all rights reserved): render + cmp go to renders/view_only/ only.
# Points read at 760 px width and scaled to 1140: N corner skin bottom/top, HNSC E corner, E corner top.
_S = 1140 / 760
VO_CAMERAS = {
    "vo_h48": (mk.fit_camera(
        [(8.0, 24.0, 5.0), (8.0, 24.0, 68.7), (36.95, 66.6, 19.3), (36.95, 66.6, 0.0), (27.7, -8.0, 68.7)],
        [(311 * _S, 355 * _S), (300 * _S, 80 * _S), (612 * _S, 240 * _S), (612 * _S, 375 * _S), (150 * _S, 15 * _S)],
        (1140, 760), guess=((97.0, 29.0, 1.6), (10.0, 30.0, 25.0), 20.0)), (1140, 760)),
    # Knippers Helbig photo (all rights reserved), long lens from the ENE: hand-set camera
    # (bearing 78 deg, 170 m, tower 16 deg left of centre); the photo is shift-corrected, the render is not.
    "vo_kh_142621": (((166.3, 35.3, 1.6), (-3.3, 47.2, 34.0), 25.0), (1920, 810)),
}
# The fit puts the camera ~2 m below z = 0 (rms ~20 px); lift it above the render ground plane.
for _cam, _ in VO_CAMERAS.values():
    if isinstance(_cam, dict):
        _cam["loc"] = (_cam["loc"][0], _cam["loc"][1], max(_cam["loc"][2], 1.0))


# -------------------------------------------------------------------- BUILD ----
# MacKimmie Tower after the 2017-2019 DIALOG deep retrofit: 1972 concrete tower kept, two
# floors added, re-clad in a double-skin glass facade (outer pleated blue-glass skin ~1.2 m in
# front of the inner wall). Footprint: rounded square fitted to OSM way/4973052 (F02-F13 plans
# match it); the corners round off more over the top floors (F15 plan chamfers, roof plan, photos).
F1 = 5.0                        # recessed ground storey (colonnade), from photo proportions
N_UP = 15                       # F02-F16 (14 original floors + 2 added)
Z_ROOF = 66.0                   # roof slab
HEIGHT = 68.7                   # top of the facade skin = City 3D rooftop 1177.4 - F01 ~1108.7
UP = (Z_ROOF - F1) / N_UP       # 4.07 m
RECESS = 1.5                    # ground-storey glazing behind the skin line
HNSC_TOP = 20.5                 # HNSC wing parapet top; the wing covers the NW face below it
BAY = 3.5                       # pleat bay used for the diagonal tint stagger
ANG = math.radians(29.8)        # tower axes (OSM NW face)
U_EXT, V_EXT = (-19.0, 21.04), (-22.26, 17.44)   # OSM extents along / across the axes
R0, R_TOP, Z_RND = 3.5, 10.0, 48.0               # corner radius: constant, at the top, growth start
HNSC_U = (-10.4, 11.94)         # HNSC wing ends on the NW face (u along the axes)
ARC = 4                         # segments per corner arc


def radius(z):
    t = max(0.0, (z - Z_RND) / (HEIGHT - Z_RND))
    return R0 + (R_TOP - R0) * t * t


def xy(u, v):
    return (u * math.cos(ANG) - v * math.sin(ANG), u * math.sin(ANG) + v * math.cos(ANG))


def tower_ring(r, d=0.0):
    """CCW rounded square, corner radius r, grown by d; fixed vertex count for lofting.
    Returns (points, side) where side[i] names the side of edge i ('se','ne','nw','sw','arc')."""
    (u0, u1), (v0, v1) = U_EXT, V_EXT
    u0, u1, v0, v1 = u0 - d, u1 + d, v0 - d, v1 + d
    rr = r + d
    # straight sides as (start, end) in (u, v), CCW from the SE side; fractions along each side
    nw_f = [(U_EXT[1] - R0 - h) / (U_EXT[1] - U_EXT[0] - 2 * R0) for h in reversed(HNSC_U)]  # fixed fractions
    sides = [("se", (u0 + rr, v0), (u1 - rr, v0), None), ("ne", (u1, v0 + rr), (u1, v1 - rr), None),
             ("nw", (u1 - rr, v1), (u0 + rr, v1), nw_f), ("sw", (u0, v1 - rr), (u0, v0 + rr), None)]
    centres = [(u1 - rr, v0 + rr), (u1 - rr, v1 - rr), (u0 + rr, v1 - rr), (u0 + rr, v0 + rr)]
    pts, tags = [], []
    for k, (name, a, b, extra) in enumerate(sides):
        ext = (U_EXT[1] - U_EXT[0]) if name in ("se", "nw") else (V_EXT[1] - V_EXT[0])
        n = max(1, round((ext - 2 * R0) / BAY))        # from R0, so every ring has the same count
        fr = [i / n for i in range(n)]
        if extra:   # HNSC split points replace the nearest bay points
            fr = sorted([f for f in fr if all(abs(f - e) > 0.5 / n for e in extra)] + extra)
        for f in fr:
            pts.append(xy(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
            tags.append(name)
        cu, cv = centres[k]
        for j in range(ARC):
            t = math.radians(-90 + 90 * k + 90 * j / ARC)
            pts.append(xy(cu + rr * math.cos(t), cv + rr * math.sin(t)))
            tags.append("arc")
    return pts, tags


def loft(B, lo, hi, z0, z1, tile, tint_of, skip=lambda i, side: False, tags=None):
    """Walls between two rings with the same vertex count (one storey band)."""
    b, t = B.strip(tile)
    W = mk.TRIM["tiles"][tile]["width_m"]
    s = 0.0
    n = len(lo)
    for i in range(n):
        j = (i + 1) % n
        L = math.dist(lo[i], lo[j])
        if not skip(i, tags[i] if tags else None):
            k = math.floor(s / W)
            B.face([(*lo[i], z0), (*lo[j], z0), (*hi[j], z1), (*hi[i], z1)],
                   [(s / W - k, b), ((s + L) / W - k, b), ((s + L) / W - k, t), (s / W - k, t)], tint_of(i))
        s += L


def build():
    B = mk.Builder()
    rng = random.Random(1)

    # Outer skin F02..top, lofted storey by storey so the corners can round off near the top.
    # Blue glass; a darker diagonal stagger (one bay per storey) mimics the pleated panels.
    zs = [F1 + k * UP for k in range(N_UP + 1)] + [HEIGHT]
    rings = [tower_ring(radius(z)) for z in zs]
    tags = rings[0][1]
    nw = [i for i, tg in enumerate(tags) if tg == "nw"]
    hnsc_edges = set(nw[1:-1]) if len(nw) > 2 else set()   # edges between the HNSC split points
    for k in range(len(zs) - 1):
        z0, z1 = zs[k], zs[k + 1]
        tint = lambda i: mk.jitter(rng, 0.84, 0.89) if (i + k) % 3 == 0 else mk.jitter(rng, 0.93, 1.0)
        if z0 < HNSC_TOP:   # NW face edges shared with the HNSC wing: only the part above its parapet
            if z1 > HNSC_TOP:
                loft(B, rings[k][0], rings[k + 1][0], HNSC_TOP, z1, "glass_blue", tint,
                     skip=lambda i, side: i not in hnsc_edges)
            loft(B, rings[k][0], rings[k + 1][0], z0, z1, "glass_blue", tint,
                 skip=lambda i, side: i in hnsc_edges)
        else:
            loft(B, rings[k][0], rings[k + 1][0], z0, z1, "glass_blue", tint)

    # Recessed glazed ground storey with the skin soffit above, and colonnade posts on the skin line.
    fp = rings[0][0]
    inner = mk.offset_ring(fp, -RECESS)
    mk.extrude(B, inner, [(0.0, F1, "curtain_grey", (0.8, 0.8, 0.8))], roof=None)
    B.ribbon(fp, inner, F1, "grey_mid", up=False)
    (u0, u1), (v0, v1) = U_EXT, V_EXT
    for a, b in (((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u1, v1), (u0, v1)), ((u0, v1), (u0, v0))):
        W = mk.Wall(B, xy(*a), xy(*b))
        n = 4
        for i in range(n + 1):
            u = R0 + 0.5 + (W.L - 2 * R0 - 1.0) * i / n
            W.box(u - 0.35, u + 0.35, 0.0, F1, -RECESS + 0.1, -0.3, "concrete")

    # Skin parapet over the double-skin cavity, roof, PV field, central penthouse (Esri imagery).
    top = rings[-1][0]
    mk.parapet(B, top, Z_ROOF, h=HEIGHT - Z_ROOF, t=1.2, outer=None, inner="grey_mid",
               cap="metal_light", roof="roof_membrane")
    pv = mk.offset_ring(top, -3.5)
    mk.prism(B, pv, Z_ROOF, Z_ROOF + 0.6, "grey_dark", top="glass_black")
    mk.prism(B, mk.rect(2.0, -1.0, 16.0, 6.5, -60.0), Z_ROOF, HEIGHT - 0.2, "white", top="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        mk.render(os.path.join(OUT, "renders", "overview_ne.png"), mk.overview_cam(O, HEIGHT, bearing_deg=60.0))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VO_CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
