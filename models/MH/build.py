"""MH (MacEwan Hall) mobile exterior on the shared trim sheet. Standard pipeline, see
models/_tools/TEMPLATE.md; references and the [seen]/[plan]/[inferred] marks in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/MH/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MH.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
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
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1 is hand-placed (guess only): its points cannot be fitted without the heights we are solving for.
# It looks west at the east face of the hall wing (recess wall at x = 51 between two tall piers).
CAMERAS = {
    "ref1_daderot": (((110.0, 6.0, 1.5), (45.0, 6.0, 13.0), 35.0), (768, 512)),
    "overview_ne": (((120.0, 110.0, 70.0), (0.0, -5.0, 6.0), 35.0), (640, 480)),
    # view-only CANA photo (refs/view_only/vo_cana_5.png): S face of the hall wing from the S plaza,
    # hand-placed; its cmp goes to renders/view_only/
    "vo_cana5": (((20.0, -100.0, 1.6), (20.0, 0.0, 4.0), 30.0), (900, 444)),
}


# -------------------------------------------------------------------- BUILD ----
# Datum: z = 0 = storey 01 floor = MSC F1 floor, 1111.94 m ASL (MSC SE entrance grade, struct 1557090).
# MH 01 and MSC 01 are one floor (joined corridors and a shared stair at the junction in the UCalgary
# plans); MH grade runs 1109.22 (SW, at the MSC junction) to 1112.94 m (N side). See REFS.md.
# City LiDAR (3D Buildings, struct 1557088): rooftop max 1125.47 m = z 13.5 at the atrium lantern.
Z2, Z3, Z4 = 4.5, 8.9, 12.6     # floor 02/03 levels (= MSC F2/F3, joined floors) and the 03 parapet top
BALL_Z = 12.9                   # ballroom box (plan 04 square) roof, below the LiDAR max [aerial shadow]
LANTERN_Z = 13.5                # atrium lantern top = LiDAR rooftop max 1125.47 m
EAST_X = 5.0                    # [plan] floor 02/03 stop at x ~ 5; east of it is the 2002 hall wing
WING = LANTERN_Z / 15.4         # hall wing heights were fitted to ref1 under a 15.4 m max; keep their ratios
EAST_Z = round(8.0 * WING, 1)   # [seen] split-face block lobby walls around the hall (7.0)
HALL = [(7.0, -6.2), (47.3, -6.2), (49.0, -4.5), (49.0, 18.5), (46.9, 20.6), (7.0, 20.6)]  # [seen] aerial + ref1
HALL_Z = round(14.6 * WING, 1)  # [seen] metal-clad hall box (12.8); parapet top 13.2, under the LiDAR max
HEIGHT = LANTERN_Z
GAP = 0.05                      # clearance to MSC's walls (no coplanar faces)


def msc_zone():
    """MSC's ground ring (F1 in models/MSC/build.py) in this frame, grown by GAP. MSC builds its F1/F2
    walls GAP inside F1 (and F2 inside F1), so MH stays 2 * GAP off them.
    shortcut: copy of MSC's F1 (checked 2026-11-28), re-copy if MSC's footprint changes."""
    F1 = [(58.9, -5.6), (39.5, -16.4), (-22.9, -51.5), (-24.1, -50.7), (-43.3, -15.6), (-44.7, -14.9),
          (-58.4, 9.5), (-57.7, 11.0), (4.5, 46.0), (5.4, 45.5), (10.6, 36.2), (18.4, 40.7), (19.6, 40.3),
          (21.8, 38.6), (29.0, 26.0), (37.3, 30.9), (52.2, 5.4)]
    (la0, lo0), (la1, lo1) = O["centroid_latlon"], mk.load_outlines("MSC")["centroid_latlon"]
    dx = (lo1 - lo0) * 111320 * math.cos(math.radians(la0))
    dy = (la1 - la0) * 110540
    return mk.offset_ring(mk.ring([(x + dx, y + dy) for x, y in F1]), GAP)


def clip_line(ring, a, b):
    """Sutherland-Hodgman clip of a ring to the left of the line a -> b."""
    side = lambda p: (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    out = []
    for i, q in enumerate(ring):
        p = ring[i - 1]
        sp, sq = side(p), side(q)
        if (sp >= 0) != (sq >= 0):
            t = sp / (sp - sq)
            out.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
        if sq >= 0:
            out.append(q)
    return out


def off_msc(ring, zone):
    """Split ring into the parts outside MSC: NE of MSC's long NE face (A-C), and the tooth in
    MSC's notch (C-D-E). Lines run along MSC's ring grown by GAP, so a 5 cm gap remains."""
    near = lambda x, y: min(zone, key=lambda q: math.dist(q, (x, y)))
    A, C, D, E = near(-39.1, -53.2), near(-60.7, -16.7), near(-69.0, -21.6), near(-76.2, -9.0)
    pieces = [clip_line(ring, C, A)]                                    # NE of the A-C face
    t = clip_line(clip_line(clip_line(ring, A, C), D, C), E, D)          # notch tooth
    pieces.append(t)
    return [mk.ring(q) for q in pieces if len(q) >= 3 and mk.area(mk.ring(q)) > 1.0]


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


def frustum(B, base, top, z0, z1, tile, tint):
    """Hipped roof: sloped faces from ring base at z0 to ring top (same vertex count) at z1."""
    for i in range(len(base)):
        a, b, c, d = base[i - 1], base[i], top[i], top[i - 1]
        pts = [(a[0], a[1], z0), (b[0], b[1], z0), (c[0], c[1], z1), (d[0], d[1], z1)]
        B.face(pts, B.uv_flat(tile, pts), tint)


def build():
    zone = msc_zone()
    osm = mk.ring(O["osm_footprint"])
    west = mk.ring(clip_x(osm, EAST_X, False))
    east = mk.ring(clip_x(osm, EAST_X, True))
    assert abs(mk.area(west) + mk.area(east) - mk.area(osm)) < 1.0, "x-clip lost area"
    B = mk.Builder()
    rng = random.Random(1)
    cream = (0.93, 0.89, 0.80)
    block = (0.93, 0.92, 0.88)
    green = (0.45, 0.62, 0.52)

    # 1967 block + 1987/2002 infill west of the hall, kept 5 cm off MSC: ground storey on the OSM
    # footprint [plan], glazed under a cream precast fascia [seen 1967 aerial, vo_cana5]
    for r in off_msc(west, zone):
        mk.extrude(B, r, [(0, Z2 - 0.9, "ribbon_window", cream), (Z2 - 0.9, Z2, "cream_precast", cream)],
                   roof="roof_gravel", rng=rng, jit=(0.9, 1.0))
    # floor 02: ribbon windows under a deep fascia [seen vo_cana5]; floor 03 on its plan outline [plan]
    for r in off_msc(floor_ring("02"), zone):
        mk.extrude(B, r, [(Z2, Z3 - 1.4, "ribbon_window", cream), (Z3 - 1.4, Z3, "cream_precast", cream)],
                   roof="roof_gravel", rng=rng, jit=(0.9, 1.0))
    r3 = floor_ring("03")                                   # already >= 5 cm off MSC
    mk.extrude(B, r3, [(Z3, Z4 - 0.6, "precast_punched_25", cream)], roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, r3, Z4 - 0.6, h=0.6, outer="dark_band", inner="concrete", cap="grey_mid", roof="roof_gravel")
    # ballroom box (plan 04 square), blank cream walls [seen aerial: highest roof of the SW block]
    r4 = off_msc(floor_ring("04"), zone)[0]
    mk.extrude(B, r4, [(Z4 - 0.6, BALL_Z, "cream_precast", cream)], roof=None)
    mk.parapet(B, r4, BALL_Z, h=0.4, outer="dark_band", inner="concrete", cap="grey_mid", roof="roof_gravel")

    # green hipped atrium roof with a lantern (the LiDAR max) and two metal skylight roofs [seen aerial]
    frustum(B, mk.rect(-18.5, -4.0, 13.0, 13.0, 30.2), mk.rect(-17.6, -3.0, 5.0, 5.0, 30.2),
            Z4 - 0.6, LANTERN_Z - 1.0, "metal_light", green)
    mk.prism(B, mk.rect(-17.6, -3.0, 5.0, 5.0, 30.2), LANTERN_Z - 1.0, LANTERN_Z, "metal_light",
             top="metal_light", tint=green)
    for ring_ in (mk.rect(-11.7, 12.8, 16.6, 6.0), mk.rect(-3.0, 0.9, 8.0, 15.8)):
        mk.prism(B, ring_, Z4 - 0.6, Z4 + 0.4, "metal_light", top="metal_light", tint=(0.62, 0.70, 0.80))

    # 2002 hall wing: block lobby walls with glazed sawtooth returns, metal hall box above [seen]
    for W in mk.walls(B, east):
        if W.L < 0.3:
            continue
        glazed = 3.0 < W.L < 6.0
        W.quad(0, None, 0, EAST_Z, "curtain_clear" if glazed else "cream_precast", tint=(1, 1, 1) if glazed else block, stack=True)
    B.poly(east, EAST_Z, "roof_membrane")
    hall = mk.ring(HALL)
    mk.extrude(B, hall, [(EAST_Z, HALL_Z, "metal_seam", (0.55, 0.57, 0.62))], roof=None)
    for cx, cy, w, top in ((55.6, -1.0, 2.1, round(15.2 * WING, 1)), (55.6, 13.3, 2.1, round(11.5 * WING, 1))):   # [seen] tall block piers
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
                         notes="z 0 = MSC F1 floor 1111.94 m ASL; heights from City LiDAR max (atrium lantern 13.5 m) and MSC floor levels; roof features from aerial imagery.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
