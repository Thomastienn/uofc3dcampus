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
CAMERAS = {
    # View-only check against the CANA photo (refs/view_only/vo_cana_15-0001.jpg): mk.fit_camera on
    # 12 corner / storey-line points with the photo-measured heights, rms 12.5 px, camera at eye
    # height (z 1.6). With the old 18.0 m top the fit put the camera 12 m under the ground.
    "view_only/vo_cana": (((-72.77, 139.68, 1.56), (-47.12, 97.12, 7.07), 42.81), (1084, 450)),
    # Near-nadir roof check against the Bing / Esri imagery (view-only).
    "view_only/vo_top": (((6.0, 8.0, 900.0), (6.0, 8.01, 0.0), 216.0), (900, 760)),
}


# -------------------------------------------------------------------- BUILD ----
# University Research Centre (URC), ex Esso / Imperial Oil Research Centre (CANA, 1990).
# Footprint: OSM way/23647430. The plan sheets are stretched about 7 % in y against OSM and
# the Esri imagery (plan N edge +5.6 m, S edge -0.2 m), so OSM rules; plan-only features are mapped
# with y_osm = 0.9365 * y_plan - 2.06, x_osm = x_plan - 1.1 (fit on the overall extents). See refpack/REFS.md.
# Heights [seen]: CANA photo camera fit (best rms at a 19.5-20 m top, camera then at eye height)
# and floor lines read off the photo (F2 5.0, F3 9.0, F4 13.2, tall top storey). City of Calgary
# 3D Buildings struct 1377257: ground 1111.3 (N entrance) .. 1106.9 (S yard), rooftop max 1134.0
# at (13.7, 11.3) = 22.7 m above the N grade, on penthouse R1.
FLOORS = (0.0, 5.0, 9.0, 13.2)
Z_ROOF = 18.5
PARAPET = 1.2                   # parapet top 19.7
PORTAL_TOP = Z_ROOF + PARAPET + 0.8
HEIGHT = 22.7                   # penthouse R1 plant, City rooftop max
RED = (0.85, 0.13, 0.12)        # neutral x RED: the red portal frames

# 4-storey office + lab block: OSM ring minus the 1-storey S annex and SW shed.
MAIN = [(-51.5, 51.0), (-52.0, -4.4), (-48.5, -4.4), (-21.0, -3.9), (-21.0, 2.3), (-17.8, 2.3),
        (-17.8, 0.0), (-8.4, 0.0), (-8.4, -9.0), (1.8, -9.0), (1.8, -11.8), (12.2, -11.8),
        (12.2, -9.0), (17.6, -9.0), (21.5, -8.9), (21.5, -7.5), (40.4, -7.5), (40.4, -14.2),
        (45.2, -14.2), (45.2, -12.4), (68.2, -12.3), (68.2, 33.4), (44.5, 33.4), (44.5, 38.9),
        (20.6, 38.9), (20.6, 45.8), (-21.0, 45.8), (-21.0, 51.0)]
# 1-storey S annex (labs / plant) [plan F01 only] and SW shed [OSM, Esri roof]; heights [inferred].
ANNEX = [(-19.9, -3.9), (-19.9, -15.8), (-13.9, -15.8), (-13.8, -23.4), (-4.1, -23.4),
         (-4.1, -34.5), (17.7, -34.5), (17.6, -9.0)]
SHED = [(-48.5, -4.4), (-48.4, -27.7), (-56.8, -27.5), (-56.9, -7.1), (-51.2, -7.1), (-51.1, -4.5)]
# Glazed atrium roofs (Esri imagery, inside the plan F02-F04 voids) and roof plant boxes.
SKYLIGHTS = [(-44.5, -25, 32.5, 36.9), (-20, 16.5, 26.9, 31.3), (20.6, 40.6, 20.4, 24.6), (44.5, 64, 15, 19.4)]
# Raised roof blocks (Bing/Esri: shadow strips on their N side) x0, x1, y0, y1, top; heights from the
# City rooftop max (R1) and relative shadow widths (R3) [seen aerial; walls inferred].
PENTHOUSES = [(12.5, 41, 3, 15, 22.0), (41, 65, -6, 7.5, 22.0), (-48, -21, 14, 24.5, 21.0)]
PLANT = [(-32.5, -22.5, 14.5, 22, 21.7), (18.7, 29.4, 4, 11, 22.7), (42.5, 53, -3, 3.75, 22.7),
         (-2, 2.5, 4.4, 18, Z_ROOF + 2.5), (-18.7, -5, 15, 20, Z_ROOF + 2.5)]
# Sloped glazing over the B1 areaway along each N face segment (Bing/Esri: 6 m glazed strips N of
# the roof edge; plan B1 reaches ~2 m under the W two): x0, x1, y_face, depth.
N_GLAZING = [(-48.8, -23.8, 51.0, 6.0), (-19.7, 3.8, 45.8, 5.6), (21.6, 42.0, 38.9, 5.4), (46.0, 66.6, 33.4, 5.4)]


def box_xy(x0, x1, y0, y1):
    return mk.ring([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


def red_prism(B, ring, z0, z1):
    mk.prism(B, ring, z0, z1, "neutral", top=None, tint=RED)
    B.poly(ring, z1, "neutral", tint=RED)


def wall_at(B, ring, pt):
    """Wall of ring whose segment passes nearest pt, and pt's u along it."""
    best = min(mk.walls(B, ring), key=lambda W: abs((pt[0] - W.a[0]) * W.n[0] + (pt[1] - W.a[1]) * W.n[1])
               + 10 * max(0.0, -W.u_of(pt), W.u_of(pt) - W.L))
    return best, best.u_of(pt)


def red_portal(B, ring, y0, y1, x_wall):
    """Full-height red frame round a glazed stair slot on an E or W end wall [seen W, E inferred]."""
    W, u0 = wall_at(B, ring, (x_wall, y0))
    u1 = W.u_of((x_wall, y1))
    u0, u1 = min(u0, u1), max(u0, u1)
    W.quad(u0, u1, 0.0, Z_ROOF + PARAPET, "curtain_grey", off=0.03, stack=False)
    for ua, ub in ((u0 - 0.9, u0), (u1, u1 + 0.9)):
        red_prism(B, mk.ring([W.p(ua, 0, 0)[:2], W.p(ub, 0, 0)[:2], W.p(ub, 1.6, 0)[:2], W.p(ua, 1.6, 0)[:2]]),
                  0.0, PORTAL_TOP)
    red_prism(B, mk.ring([W.p(u0, 0, 0)[:2], W.p(u1, 0, 0)[:2], W.p(u1, 1.6, 0)[:2], W.p(u0, 1.6, 0)[:2]]),
              PORTAL_TOP - 1.2, PORTAL_TOP)


def red_arch(B, x0, x1, y, z):
    """Red portal: two 0.6 m posts and a lintel across x0..x1 at y, top z [seen CANA photo, Bing]."""
    for xa in (x0, x1 - 0.6):
        red_prism(B, box_xy(xa, xa + 0.6, y - 0.3, y + 0.3), 0.0, z)
    red_prism(B, box_xy(x0 + 0.6, x1 - 0.6, y - 0.3, y + 0.3), z - 0.6, z)


def sloped_glazing(B, x0, x1, y_face, depth, z_hi=1.6, z_lo=0.4):
    """Glass slope falling N from the wall, with low end walls (single face per side)."""
    yb = y_face + depth
    b, t = B.strip("curtain_grey")
    B.face([(x0, yb, z_lo), (x1, yb, z_lo), (x1, y_face, z_hi), (x0, y_face, z_hi)],
           [(0, b), ((x1 - x0) / 7.0, b), ((x1 - x0) / 7.0, t), (0, t)], facing=(0, 1, 1))
    W = mk.Wall(B, (x1, yb), (x0, yb))   # N kerb, facing N
    W.quad(0, W.L, 0.0, z_lo, "white")
    for xa, s in ((x0, -1), (x1, 1)):
        pts = [(xa, y_face, 0), (xa, yb, 0), (xa, yb, z_lo), (xa, y_face, z_hi)]
        B.face(pts, B.uv_flat("white", pts), facing=(s, 0, 0))


def build():
    B = mk.Builder()
    rng = random.Random(1)
    main = mk.ring(MAIN)
    # white precast panels with ribbon windows, tall top storey with large windows [seen N, W]
    f = FLOORS
    bands = [(f[0], f[1], "ribbon_window"), (f[1], f[2], "ribbon_window"), (f[2], f[3], "ribbon_window"),
             (f[3], 17.4, "precast_punched_60"), (17.4, Z_ROOF, "cream_precast")]
    mk.extrude(B, main, bands, roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, main, Z_ROOF, h=PARAPET, outer="cream_precast", inner="white", cap="white", roof="roof_membrane")
    B.tag = "md"                # LOD: skylights and roof plant drop out of lo
    for x0, x1, y0, y1 in SKYLIGHTS:
        mk.prism(B, box_xy(x0, x1, y0, y1), Z_ROOF, Z_ROOF + 0.8, "metal_light", top="curtain_grey")
    B.tag = "lo"
    for x0, x1, y0, y1, z in PENTHOUSES:
        mk.prism(B, box_xy(x0, x1, y0, y1), Z_ROOF, z, "cream_precast", top="roof_membrane")
    for x0, x1, y0, y1, z in PLANT:
        z0 = max([p[4] for p in PENTHOUSES if p[0] <= x0 and x1 <= p[1] and p[2] <= y0 and y1 <= p[3]] or [Z_ROOF])
        with mt.tier(B, "md"):
            mk.prism(B, box_xy(x0, x1, y0, y1), z0, z, "louvre_mech", top="metal_light", tint=(0.9, 0.9, 0.9))
    for g in N_GLAZING:
        sloped_glazing(B, *g)

    # N entrance [seen CANA photo, Bing]: glazed vestibule (plan F02 bump) about 2.5 storeys tall in a
    # tall red frame, then a glazed walkway canopy to the berm stair with two lower red arches.
    mk.prism(B, box_xy(9.4, 14.0, 44.0, 49.5), 0.0, 11.5, "curtain_grey", top="metal_light")
    red_arch(B, 8.6, 14.8, 49.9, 12.0)                 # clear of the vestibule face (z-fight)
    mk.prism(B, box_xy(10.0, 16.0, 49.6, 65.0), 3.4, 3.8, "metal_light", top="curtain_grey")
    with mt.tier(B, "md"):
        red_arch(B, 9.2, 16.8, 57.0, 6.0)
        red_arch(B, 9.2, 16.8, 62.5, 6.0)
    red_portal(B, main, 29.0, 38.0, -51.8)   # W end [seen CANA photo + Esri]
    red_portal(B, main, 11.0, 20.0, 68.2)    # E end [Esri red roof edge; face inferred]

    # 1-storey annex and shed [inferred heights]
    annex = mk.ring(ANNEX)
    mk.extrude(B, annex, [(0, 5.0, "ribbon_window", (0.95, 0.95, 0.95))], roof=None)
    mk.parapet(B, annex, 5.0, h=0.8, outer="cream_precast", inner="white", cap="white", roof="roof_membrane")
    shed = mk.ring(SHED)
    mk.extrude(B, shed, [(0, 4.5, "cream_precast", (0.9, 0.9, 0.9))], roof="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         osm="way/23647430", notes="ex Esso/Imperial Oil Research Centre (1990); no free photos; heights from a view-only photo fit and City of Calgary 3D Buildings")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
