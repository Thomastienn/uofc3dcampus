"""MH (MacEwan Hall) mobile exterior on the shared trim sheet. Standard pipeline, see
models/_tools/TEMPLATE.md; references and the [seen]/[plan]/[inferred] marks in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/MH/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MH.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1 is hand-placed (guess only): its points cannot be fitted without the heights we are solving for.
# It looks west at the east face of the hall wing (recess wall at x = 51 between two tall piers).
CAMERAS = {
    "ref1_daderot": (((110.0, 6.0, 1.5), (45.0, 6.0, 13.0), 35.0), (768, 512)),
    "overview_ne": (((120.0, 110.0, 70.0), (0.0, -5.0, 6.0), 35.0), (640, 480)),
}


# -------------------------------------------------------------------- BUILD ----
STOREY = 4.5                    # [inferred] 1967 block storey height
Z2, Z3, Z4, Z5 = STOREY, 2 * STOREY, 3 * STOREY, 4 * STOREY   # floor 02/03/04 levels, top of 04
EAST_X = 5.0                    # [plan] floor 02/03 stop at x ~ 5; east of it is the 2002 hall wing
EAST_Z = 8.0                    # [seen] split-face block lobby walls around the hall
HALL = [(7.0, -6.2), (47.3, -6.2), (49.0, -4.5), (49.0, 18.5), (46.9, 20.6), (7.0, 20.6)]  # [seen] aerial + ref1
HALL_Z = 15.0                   # [seen] metal-clad hall box, height estimated from ref1
HEIGHT = max(HALL_Z + 0.4, Z5 + 0.6)


def clip_x(ring, x0, keep_east):
    """Sutherland-Hodgman clip of a ring against the half-plane x >= x0 (or x <= x0)."""
    inside = (lambda p: p[0] >= x0) if keep_east else (lambda p: p[0] <= x0)
    out = []
    for i, b in enumerate(ring):
        a = ring[i - 1]
        if inside(a) != inside(b):
            t = (x0 - a[0]) / (b[0] - a[0])
            out.append((x0, a[1] + t * (b[1] - a[1])))
        if inside(b):
            out.append(b)
    return out


def simplify(ring, tol=0.7):
    """Drop vertices closer than tol to the chord of their neighbours (plan-trace window teeth)."""
    pts = list(ring)
    changed = True
    while changed and len(pts) > 4:
        changed = False
        for i in range(len(pts)):
            a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]
            L = ((c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2) ** 0.5 or 1e-9
            if abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L < tol:
                del pts[i]
                changed = True
                break
    return pts


def floor_ring(level):
    return simplify(mk.ring(O["floors"][level]["polygons"][0]["exterior"]))


def pyramid(B, cx, cy, w, z0, h, ang, tile, tint):
    """Hipped (pyramid) roof on a w x w square rotated by ang degrees."""
    base = mk.rect(cx, cy, w, w, ang)
    top = (cx, cy, z0 + h)
    for i in range(4):
        a, b = base[i], base[(i + 1) % 4]
        B.face([(a[0], a[1], z0), (b[0], b[1], z0), top], B.uv_flat(tile, [(a[0], a[1], z0), (b[0], b[1], z0), top]), tint)


def build():
    osm = mk.ring(O["osm_footprint"])
    west = mk.ring(clip_x(osm, EAST_X, False))
    east = mk.ring(clip_x(osm, EAST_X, True))
    assert abs(mk.area(west) + mk.area(east) - mk.area(osm)) < 1.0, "x-clip lost area"
    B = mk.Builder()
    rng = random.Random(1)
    cream = (0.93, 0.89, 0.80)
    block = (0.93, 0.92, 0.88)

    # 1967 block + 1987/2002 infill west of the hall: ground storey on the OSM footprint [plan]
    mk.extrude(B, west, [(0, Z2, "ribbon_window", cream)], roof="roof_gravel", rng=rng, jit=(0.9, 1.0))
    # floors 02 and 03 from the plan outlines, floor 04 box on the SW block [plan]
    mk.extrude(B, floor_ring("02"), [(Z2, Z3, "precast_punched_25", cream)], roof="roof_gravel", rng=rng, jit=(0.9, 1.0))
    r3 = floor_ring("03")
    mk.extrude(B, r3, [(Z3, Z4 - 0.6, "precast_punched_25", cream)], roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, r3, Z4 - 0.6, h=0.6, outer="dark_band", inner="concrete", cap="grey_mid", roof="roof_gravel")
    r4 = floor_ring("04")
    mk.extrude(B, r4, [(Z4, Z5, "precast_punched_25", cream)], roof=None)
    mk.parapet(B, r4, Z5, h=0.6, outer="dark_band", inner="concrete", cap="grey_mid", roof="roof_gravel")

    # green hipped roof over the central atrium and the two metal skylight roofs [seen aerial]
    pyramid(B, -18.5, -4.0, 13.0, Z4, 4.0, 30.2, "metal_light", (0.45, 0.62, 0.52))
    for ring_ in (mk.rect(-11.7, 12.8, 16.6, 6.0), mk.rect(-3.0, 0.9, 8.0, 15.8)):
        mk.prism(B, ring_, Z4, Z4 + 1.0, "metal_light", top="metal_light", tint=(0.62, 0.70, 0.80))

    # 2002 hall wing: block lobby walls with glazed sawtooth returns, metal hall box above [seen]
    for W in mk.walls(B, east):
        if W.L < 0.3:
            continue
        glazed = 3.0 < W.L < 6.0
        W.quad(0, None, 0, EAST_Z, "curtain_clear" if glazed else "cream_precast", tint=(1, 1, 1) if glazed else block, stack=True)
    B.poly(east, EAST_Z, "roof_membrane")
    hall = mk.ring(HALL)
    mk.extrude(B, hall, [(EAST_Z, HALL_Z, "metal_seam", (0.55, 0.57, 0.62))], roof=None)
    for cx, cy, w, top in ((55.6, -1.0, 2.1, 15.5), (55.6, 13.3, 2.1, 11.5)):   # [seen] tall block piers
        mk.prism(B, mk.rect(cx, cy, 1.6, w), 0, top, "cream_precast", top="concrete", tint=block)
    mk.parapet(B, hall, HALL_Z, h=0.4, outer="grey_dark", inner="grey_mid", cap="grey_dark", roof="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/521659157", name="MacEwan Hall",
                         notes="Hall box and roof features from aerial imagery; storey heights inferred.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
