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
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# ref1 (Msc_summer.jpg, 300x400): SE glass drum with stair tower SE2 at right. Only silhouette
# points are visible (no fixed corners), so this is a hand-placed camera, not a fit.
_C, _N, _E = (9.8, -35.2), (0.482, -0.876), (0.876, 0.482)
CAMERAS["ref1_msc_summer"] = (((_C[0] + _N[0] * 20 + _E[0] * 3, _C[1] + _N[1] * 20 + _E[1] * 3, 1.6),
                              (_C[0] + _E[0] * 1.5, _C[1] + _E[1] * 1.5, 2.9), 48.0), (300, 400))
# View-only checks (renders/*.png are gitignored; cmps go to renders/view_only/): hand-placed.
# vo_fl_6040430028 (Flickr hhs, 1024x768): SE face, frontal from the lawn, ~50 m.
CAMERAS["vo_fl_6040430028"] = (((34.1, -81.4, 1.6), (12.4, -33.8, 2.2), 35.0), (1024, 768))
# vo_cana_7-0004 (CANA aerial, 1398x1063): SE face and roofs from the E, c. 1987.
CAMERAS["vo_cana_7-0004"] = (((180.0, -84.2, 133.0), (8.0, -22.0, 4.0), 50.0), (1398, 1063))


# -------------------------------------------------------------------- BUILD ----
# MacEwan Student Centre (1987, Maurice Sunderland Architecture): terraced 4-storey block.
# F1/F2 cream precast with ribbon windows; F3 and F4 have a sloped glazed band on every
# outer wall and a dark fascia; half-round concrete stair towers and glass drum entrances
# on the NW and SE faces; oval vault skylight on the F4 roof. See refpack/REFS.md.
import math  # noqa: E402

# Floor levels F1..F4 and the F4 roof. Roof 17.7 m = City of Calgary 3D Buildings rooftop 1129.63
# minus SE entrance grade 1111.94 (struct 1557090); F2/F3 lines from the SE wing bands in the photos.
Z = [0.0, 4.5, 8.9, 13.3, 17.7]
TOWER_TOP, DRUM_TOP = 12.3, 9.2     # stair towers / glass drums (+0.5 m cap) [seen, SE photos]
MH_GAP = 0.05                       # keep clear of MacEwan Hall walls on the NE side
SKY_TOP = Z[4] + 2.4
HEIGHT = SKY_TOP
WARM = (0.9, 0.86, 0.78)           # beige precast, darker than the trim white (SE photos)
CONC = (0.8, 0.82, 0.86)           # light grey board-formed concrete of the stair towers

N_SE = (0.482, -0.876)              # outward normal of the SE face; NW face is -N_SE

# Rings simplified from OSM (F1, F2) and the plan outlines (F3, F4); stair bumps removed
# (the towers are separate prisms). F2 is flush with the F1 cream band (photos), so it reuses
# the OSM ring except the E corner, where an open patio sits on the F1 roof (aerial, satellite).
F1 = [(58.9, -5.6), (39.5, -16.4), (-22.9, -51.5), (-24.1, -50.7), (-43.3, -15.6), (-44.7, -14.9),
      (-58.4, 9.5), (-57.7, 11.0), (4.5, 46.0), (5.4, 45.5), (10.6, 36.2), (18.4, 40.7), (19.6, 40.3),
      (21.8, 38.6), (29.0, 26.0), (37.3, 30.9), (52.2, 5.4)]
F2 = [(39.5, -16.4), (-22.9, -51.5), (-24.1, -50.7), (-43.3, -15.6), (-44.7, -14.9), (-58.4, 9.5),
      (-57.7, 11.0), (4.5, 46.0), (5.4, 45.5), (10.6, 36.2), (18.4, 40.7), (19.6, 40.3), (21.8, 38.6),
      (29.0, 26.0), (37.3, 30.9), (44.1, 19.1), (38, 13), (27, 7)]
F3 = [(-57, 10), (-44, -14), (-29, -6), (-22, -19), (-32, -25), (-19, -47), (34, -17), (22, 5),
      (12, 0), (4, 13), (11, 17), (-1, 38), (-14, 30), (-17, 32)]
F4 = [(-12, 27), (-17, 24), (-29, 18), (-34, 15), (-38, 12), (-39, 10), (-22, -18), (-29, -22),
      (-29, -24), (-20, -40), (-18, -41), (-6, -34), (0, -31), (11, -24), (16, -21), (28, -14),
      (29, -12), (19, 4), (17, 5), (11, 1), (-5, 29), (-8, 30)]

# (tip-circle centre, outward normal sign) of the half-round stair towers, from the OSM bumps.
TOWERS = [((0.9, -42.6), 1), ((19.0, -32.5), 1), ((-36.4, 25.7), -1), ((-18.4, 35.9), -1)]
DRUMS = [((9.8, -35.2), 3.9), ((-27.4, 28.9), 3.8)]     # glass drums: centre, radius (SE: photo width)


def circle(c, r, n=16, a0=0.0):
    return [(c[0] + r * math.cos(a0 + 2 * math.pi * i / n), c[1] + r * math.sin(a0 + 2 * math.pi * i / n))
            for i in range(n)]


def stadium(c, sgn, r=2.5, back=4.8, n=8):
    """Half-round tower: semicircle around c on the outward side, straight sides back into the building."""
    nx, ny = N_SE[0] * sgn, N_SE[1] * sgn
    a = math.atan2(ny, nx)
    arc = [(c[0] + r * math.cos(a - math.pi / 2 + math.pi * i / n), c[1] + r * math.sin(a - math.pi / 2 + math.pi * i / n))
           for i in range(n + 1)]
    bx, by = c[0] - nx * back, c[1] - ny * back
    tx, ty = -ny, nx
    return mk.ring(arc + [(bx - tx * r, by - ty * r), (bx + tx * r, by + ty * r)][::-1])


def loft(B, lo, zlo, hi, zhi, tile, tint=(1, 1, 1)):
    """Sloped band between two matching CCW rings (sloped glazing, vault)."""
    b, t = B.strip(tile)
    w = mk.TRIM["tiles"][tile]["width_m"]
    u = 0.0
    for i in range(len(lo)):
        j = (i + 1) % len(lo)
        ex, ey = lo[j][0] - lo[i][0], lo[j][1] - lo[i][1]
        L = math.hypot(ex, ey)
        if L < 0.05:
            continue
        U0, U1 = u / w, (u + L) / w
        u += L
        B.face([(*lo[i], zlo), (*lo[j], zlo), (*hi[j], zhi), (*hi[i], zhi)],
               [(U0, b), (U1, b), (U1, t), (U0, t)], tint, facing=(ey, -ex, 0.2 * L))


def terrace_storey(B, ring, z0, z1, slope=1.2):
    """Setback storey: cream upstand, sloped glazing leaning in, dark fascia, roof."""
    inner = mk.offset_ring(ring, -slope)
    mk.extrude(B, ring, [(z0, z0 + 0.9, "cream_precast", WARM)], roof=None)
    B.ribbon(ring, inner, z0 + 0.9, "cream", up=True)
    loft(B, inner, z0 + 0.9, mk.offset_ring(ring, -slope - 1.3), z1 - 0.7, "glass_blue", (0.85, 0.9, 1.0))
    top = mk.offset_ring(ring, -slope - 1.3)
    mk.extrude(B, top, [(z1 - 0.7, z1, "dark_band", (0.75, 0.6, 0.5))], roof="roof_membrane")


def build():
    B = mk.Builder()
    rng = random.Random(1)
    f1, f2 = (mk.offset_ring(mk.ring(r), -MH_GAP) for r in (F1, F2))
    f3, f4 = (mk.ring(r) for r in (F3, F4))
    # F1: dark glazing recessed 1.5 m behind the column line, under a deep cream band (photos);
    # no sill at z = 0 so nothing is coplanar with the viewer's ground.
    f1in = mk.offset_ring(f1, -1.5)
    mk.extrude(B, f1in, [(Z[0], 3.2, "curtain_grey", (0.8, 0.8, 0.8))], roof=None)
    B.ribbon(f1, f1in, 3.2, "white", up=False)
    mk.extrude(B, f1, [(3.2, Z[1], "cream_precast", WARM)], roof="roof_membrane", rng=rng, jit=(0.95, 1.0))
    # F2: cream band, continuous blue ribbon window, cream band (SE wing in the photos).
    mk.extrude(B, f2, [(Z[1], 5.2, "cream_precast", WARM), (5.2, 7.6, "glass_blue", (0.8, 0.85, 0.9)),
                       (7.6, Z[2], "cream_precast", WARM)], roof="roof_membrane", rng=rng, jit=(0.94, 1.0))
    terrace_storey(B, f3, Z[2], Z[3])
    terrace_storey(B, f4, Z[3], Z[4])
    # Oval vault skylight over the two atria (satellite).
    c, ax, a, bb = (-4.7, -2.1), math.radians(-59.3), 20.0, 5.2

    def oval(da, db, n=20):
        ca, sa = math.cos(ax), math.sin(ax)
        return mk.ring([(c[0] + (a - da) * math.cos(t) * ca - (bb - db) * math.sin(t) * sa,
                         c[1] + (a - da) * math.cos(t) * sa + (bb - db) * math.sin(t) * ca)
                        for t in (2 * math.pi * i / n for i in range(n))])
    mk.extrude(B, oval(0, 0), [(Z[4], Z[4] + 0.4, "metal_light")], roof=None)
    loft(B, oval(0, 0), Z[4] + 0.4, oval(1.5, 2.6), Z[4] + 1.8, "glass_blue")
    loft(B, oval(1.5, 2.6), Z[4] + 1.8, oval(2.2, 4.4), SKY_TOP, "glass_blue")
    B.poly(oval(2.2, 4.4), SKY_TOP, "glass_black")
    # Glass dome and pyramid skylight on the F2 roof (satellite).
    d0 = circle((28.5, 18.4), 4.2, 12)
    mk.extrude(B, d0, [(Z[2], Z[2] + 0.5, "metal_light")], roof=None)
    loft(B, d0, Z[2] + 0.5, circle((28.5, 18.4), 3.0, 12), Z[2] + 1.8, "glass_blue")
    loft(B, circle((28.5, 18.4), 3.0, 12), Z[2] + 1.8, circle((28.5, 18.4), 1.2, 12), Z[2] + 2.5, "glass_blue")
    B.poly(circle((28.5, 18.4), 1.2, 12), Z[2] + 2.5, "glass_black")
    sq = mk.rect(18.7, 34.0, 8.0, 8.0, 29.5)
    mk.extrude(B, sq, [(Z[2], Z[2] + 0.4, "metal_light")], roof=None)
    loft(B, sq, Z[2] + 0.4, mk.rect(18.7, 34.0, 0.6, 0.6, 29.5), Z[2] + 2.4, "glass_blue")
    # Entrance bays between the stair towers: glass curtain wall from the ground up to the F3
    # fascia, standing forward of the F3 terrace (SE photos; NW bay mirrored).
    for (wa, wb), sgn, (ta, tb) in ((((-22.9, -51.5), (39.5, -16.4)), 1, (TOWERS[0][0], TOWERS[1][0])),
                                    (((-57.7, 11.0), (4.5, 46.0)), -1, (TOWERS[3][0], TOWERS[2][0]))):
        el = math.dist(wa, wb)
        ed = ((wb[0] - wa[0]) / el, (wb[1] - wa[1]) / el)        # F1 wall edge: towers projected onto it
        pa, pb = (tuple(wa[k] + ed[k] * ((t[0] - wa[0]) * ed[0] + (t[1] - wa[1]) * ed[1]) for k in (0, 1)) for t in (ta, tb))
        W = mk.Wall(B, pa, pb)
        W.quad(2.5, W.L - 2.5, Z[0], Z[2], "glass_blue", off=0.05, tint=(0.7, 0.75, 0.85))
        u = ((pb[0] - pa[0]) / W.L, (pb[1] - pa[1]) / W.L)
        bay = mk.ring([tuple(p[k] + u[k] * e - N_SE[k] * sgn * d for k in (0, 1))
                       for p, e, d in ((pa, 2.5, -0.05), (pb, -2.5, -0.05), (pb, -2.5, 2.6), (pa, 2.5, 2.6))])
        mk.extrude(B, bay, [(Z[2], Z[3] - 0.7, "glass_blue", (0.8, 0.85, 0.9)), (Z[3] - 0.7, Z[3], "dark_band", (0.75, 0.6, 0.5))],
                   roof="roof_membrane")
    # Stair towers (light concrete) and glass entrance drums.
    for c0, sgn in TOWERS:
        mk.prism(B, stadium(c0, sgn), 0.0, TOWER_TOP, "concrete", top="concrete", tint=CONC)
    for c0, r in DRUMS:
        mk.prism(B, circle(c0, r, 16), 0.0, DRUM_TOP, "glass_blue", top="metal_light", tint=(0.75, 0.8, 0.9))
        mk.extrude(B, circle(c0, r + 0.15, 16), [(DRUM_TOP, DRUM_TOP + 0.5, "metal_light")], roof="roof_membrane")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         name="MacEwan Student Centre", storeys=4, notes="F1/F2 ring from OSM, F3-F4 from UCalgary plan outlines; roof 17.7 m from City of Calgary 3D Buildings, other heights from SE photos")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
