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
REFS = 3                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
# No fit: no free photo shows AD's exterior with 6 sure points (ref1/ref3 are interiors,
# ref2 shows the roof far off, mostly behind trees).
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Walls sit on the floor 02 plan outline (clean 92.6 x 43.1 m rectangle); the OSM ring
# way/4973043 (ODbL) is about 1.2 m larger all round, which is the roof overhang [plan+sat].
WALL = [(-4.71, 54.25), (-42.31, 33.03), (3.77, -47.55), (41.38, -26.33)]
# Enclosed bridge to the north at floor 01 level (floor 01 plan); base points pushed 0.5 m
# into the main block so its end wall does not z-fight the main facade.
BRIDGE = [(2.09, 41.19), (11.84, 46.71), (18.53, 70.93), (12.01, 82.92), (15.67, 85.19),
          (16.77, 84.37), (24.06, 71.62), (20.59, 59.14), (25.6, 57.8), (24.19, 52.69),
          (19.19, 54.03), (16.24, 43.32), (4.65, 36.76)]
# Entrance recesses in the floor 01 plan (notch mid-points) [plan]
DOORS = [(-31.5, 18.8), (-1.1, -35.9), (34.0, -16.2)]
# Atrium: floor 02 hole (38.7 x 11.9 m), roofed by a glazed barrel vault [ref1, sat]
ATRIUM_C = (-1.615, 5.37)
DL = (0.496, -0.867)            # long axis, towards SSE
DW = (-0.869, -0.490)           # short axis
VAULT_L, VAULT_W, VAULT_RISE, CURB = 40.0, 9.0, 2.5, 0.6

Z_F2 = 4.5                      # 2 storeys [view-only photo]; heights [inferred]
Z_EAVE = 9.0
Z_FASCIA = 9.5                  # thin white fascia over a sloped soffit [view-only photo]
Z_ROOF = 9.8
OVERHANG = 1.2                  # wall ring to OSM ring
CORNER = 10.2                   # corner block length, corner to entrance recess [plan]
HEIGHT = Z_ROOF + CURB + VAULT_RISE


def pt(u, w):
    """Point at u along the atrium axis and w across it."""
    return (ATRIUM_C[0] + DL[0] * u + DW[0] * w, ATRIUM_C[1] + DL[1] * u + DW[1] * w)


def vault(B):
    z0 = Z_ROOF + CURB
    base = mk.ring([pt(-VAULT_L / 2, -VAULT_W / 2), pt(VAULT_L / 2, -VAULT_W / 2),
                    pt(VAULT_L / 2, VAULT_W / 2), pt(-VAULT_L / 2, VAULT_W / 2)])
    mk.extrude(B, base, [(Z_ROOF, z0, "metal_light")], roof=None)
    n = 5
    prof = [(VAULT_W / 2 * math.cos(math.pi * i / n), VAULT_RISE * math.sin(math.pi * i / n)) for i in range(n + 1)]
    T = mk.TRIM["tiles"]["curtain_clear"]
    b, t = B.strip("curtain_clear")
    U = VAULT_L / T["width_m"]
    for (w0, h0), (w1, h1) in zip(prof, prof[1:]):
        p = [(*pt(-VAULT_L / 2, w0), z0 + h0), (*pt(VAULT_L / 2, w0), z0 + h0),
             (*pt(VAULT_L / 2, w1), z0 + h1), (*pt(-VAULT_L / 2, w1), z0 + h1)]
        nw = (w0 + w1) / 2
        B.face(p, [(0, b), (U, b), (U, t), (0, t)], facing=(DW[0] * nw, DW[1] * nw, (h0 + h1) / 2 + 0.01))
    for s in (-1, 1):            # gable ends: fan of glass triangles
        u = s * VAULT_L / 2
        c = (*pt(u, 0), z0)
        for (w0, h0), (w1, h1) in zip(prof, prof[1:]):
            tri = [c, (*pt(u, w0), z0 + h0), (*pt(u, w1), z0 + h1)]
            B.face(tri, B.uv_flat("glass_black", tri), facing=(DL[0] * s, DL[1] * s, 0))


def roof_box(B, u, w, L, W, h, tile):
    r = mk.ring([pt(u - L / 2, w - W / 2), pt(u + L / 2, w - W / 2), pt(u + L / 2, w + W / 2), pt(u - L / 2, w + W / 2)])
    mk.prism(B, r, Z_ROOF, Z_ROOF + h, tile)


def build():
    wall = mk.ring(WALL)
    eave = mk.offset_ring(wall, OVERHANG)
    B = mk.Builder()
    rng = random.Random(1)
    # plinth (exposed basement wall) [view-only photo]
    mk.extrude(B, wall, [(-0.7, 0, "concrete_board", (0.75, 0.74, 0.72))], roof=None)
    for W in mk.walls(B, wall):
        for z0, z1 in ((0, Z_F2), (Z_F2, Z_EAVE)):
            k = rng.uniform(0.92, 1.0)
            if W.L < 60:         # ends: white-framed window pairs over blue-grey panels [view-only photo, S end; N end inferred]
                W.quad(0, None, z0, z1, "precast_punched_60", tint=(0.86 * k, 0.9 * k, 0.94 * k))
                continue
            # long faces: 10.2 m white-panel corner blocks (corner to entrance recess) with one
            # glazed bay [view-only photo, WSW face S corner; other corners inferred], tall
            # white-framed windows between [view-only photo, far; inferred]
            for u0, u1 in ((0, CORNER), (W.L - CORNER, W.L)):
                W.quad(u0, u1, z0, z1, "panel_white", tint=(k, k, k))
                c = u0 + CORNER - 3.0 if u0 == 0 else u0 + 3.0
                W.quad(c - 1.75, c + 1.75, z0, z1, "glass_blue", off=0.03, tint=(0.6, 0.65, 0.7))
            W.quad(CORNER, W.L - CORNER, z0, z1, "precast_punched_40", tint=(k, k, k))
    for d in DOORS:              # entrances at the floor 01 plan recesses [plan]
        W = min(mk.walls(B, wall), key=lambda W: abs((d[0] - W.a[0]) * W.n[0] + (d[1] - W.a[1]) * W.n[1]))
        u = W.u_of(d)
        W.quad(u - 4.5, u + 4.5, 0, Z_F2, "storefront", off=0.03)
    # deep white overhanging roof: soffit, fascia, membrane roof [view-only photo, sat]
    for i in range(len(wall)):   # soffit rises from the wall head to the thin fascia
        j = (i + 1) % len(wall)
        p = [(*wall[i], Z_EAVE), (*wall[j], Z_EAVE), (*eave[j], Z_FASCIA), (*eave[i], Z_FASCIA)]
        B.face(p, B.uv_flat("white", p), facing=(0, 0, -1))
    mk.extrude(B, eave, [(Z_FASCIA, Z_ROOF, "white")], roof="roof_membrane")
    vault(B)
    # roof units north and south of the vault [sat, approximate]
    roof_box(B, -24.0, -5.0, 6.0, 5.0, 1.5, "louvre_mech")
    roof_box(B, 27.0, 0.0, 4.0, 12.0, 1.2, "louvre_mech")
    # enclosed glazed bridge at floor 01 level [ref3 interior, plan, sat]; support band [inferred]
    mk.extrude(B, mk.ring(BRIDGE), [(-1.0, 0, "dark_band"), (0, 3.4, "spandrel_band", (0.8, 0.72, 0.62)),
                                    (3.4, 4.0, "white")], roof="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                          osm="way/4973043",
                          notes="2 storeys + basement. Heights inferred from a view-only photo: F02 4.5 m, eave 9.0 m, fascia top 9.8 m, atrium vault to 12.9 m. Walls on floor 02 plan outline; OSM ring = roof overhang. Bridge from floor 01 plan.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
