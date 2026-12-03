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
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# ref1 (Qyd aerial crop, 750 x 550): roof corners W, S, E (parapet top), soffit S, E, penthouse
# roof centre. Nearly affine view, so distance/lens is weakly determined; guess fixes it.
CAMERAS["ref1_aerial_qyd"] = (mk.fit_camera(
    [(-38.52, 7.53, 13.1), (-3.32, -53.92, 13.1), (33.5, -33.13, 13.1), (-3.32, -53.92, 4.5),
     (33.5, -33.13, 4.5), (4.4, -29.3, 15.5)],
    [(108, 155), (378, 388), (565, 318), (378, 425), (548, 358), (410, 272)],
    (750, 550), guess=((-100, -1500, 1200), (0, -15, 5), 300)), (750, 550))


# -------------------------------------------------------------------- BUILD ----
# Education Classroom Block (EDC). 3 storeys above grade on a recessed, colonnaded ground
# floor; cream precast upper box; one mechanical penthouse. See refpack/REFS.md.
Z1 = 4.5                        # top of recessed ground floor (01) = soffit of upper box [inferred]
ZR = 12.5                       # main roof (02, 03 at 4 m each) [inferred]
PAR = 0.6                       # parapet
ZP = ZR + 3.0                   # penthouse roof: Esri shadow 3.8 m vs 16 m for the main parapet
HEIGHT = ZP
# F04 outline matches the penthouse in the satellite image in size and angle; layout.json puts
# its vertex mean at (7.5, -32.1), ~2.9 m E of the roof box, so the ring is recentred.
# Vertex mean of the notched F04 ring; (8.0, -29.8) left the box 3.8 m ENE of the roof seen in
# the 0.15 m/px Esri image (roof-rectangle centre measured at (4.4, -29.3)).
PH_CENTRE = (4.6, -31.6)
FIN = 3.0                       # precast pilaster spacing on the upper box [seen] drone + flickr


def inside(pt, poly):
    x, y = pt
    c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i - 1]
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            c = not c
    return c


def ring_of(level):
    return mk.ring(O["floors"][level]["polygons"][0]["exterior"])


def build():
    B = mk.Builder()
    rng = random.Random(1)
    up = ring_of("02")                                   # full rectangle 71 x 42 m
    g = ring_of("01")                                    # recessed ground floor
    ph = ring_of("04")
    cx, cy = sum(p[0] for p in ph) / len(ph), sum(p[1] for p in ph) / len(ph)
    ph = [(x - cx + PH_CENTRE[0], y - cy + PH_CENTRE[1]) for x, y in ph]

    # ground floor: dark glazing behind the colonnade
    mk.extrude(B, g, [(0, Z1, "curtain_grey", (0.85, 0.85, 0.85))], roof=None)
    # upper box: cream precast, soffit, parapet, gravel roof
    mk.extrude(B, up, [(Z1, ZR, "cream_precast")], roof=None, rng=rng, jit=(0.93, 1.0))
    B.poly(up, Z1, "concrete", up=False)
    mk.parapet(B, up, ZR, h=PAR, t=0.3, outer="cream_precast", inner="concrete", cap="white",
               roof="roof_gravel")
    for W in mk.walls(B, up):
        # vertical precast pilasters every ~3 m, up to just under the coping
        n = round(W.L / FIN)
        step = W.L / n
        for k in range(n + 1):
            u = min(max(k * step, 0.2), W.L - 0.2)
            W.box(u - 0.2, u + 0.2, Z1, ZR + PAR - 0.05, 0.0, 0.3, "cream")
        # SW face only: groups of 4 tall slot windows (one per pilaster bay), a group every 6
        # bays; the NE face is blank in the drone photo, SE/NW faces unseen up close
        if W.n[0] < -0.5 and W.n[1] < -0.2:
            for k in range(2, n - 2, 6):
                for j in range(4):
                    u = (k + j + 0.5) * step
                    W.quad(u - 0.3, u + 0.3, Z1 + 0.6, ZR - 0.6, "glass_black", off=0.02)
        # columns where the ground floor is recessed
        m = int(W.L // 7.0)
        for k in range(m + 1):
            u = 0.4 + k * (W.L - 0.8) / m
            if not inside(W.p(u, -1.0, 0)[:2], g):
                W.box(u - 0.3, u + 0.3, 0, Z1, -0.7, -0.1, "cream")
        # half of the ground-floor link to the Education Tower, on the NE face
        if W.n[0] > 0.5 and W.n[1] > 0.2:
            u0, u1 = sorted((W.u_of((7.78, 6.51)), W.u_of((3.63, 18.94))))
            link = [W.p(u0, -0.5, 0)[:2], W.p(u1, -0.5, 0)[:2], W.p(u1, 4.0, 0)[:2], W.p(u0, 4.0, 0)[:2]]
            mk.prism(B, mk.ring(link), 0, Z1 - 0.3, "curtain_grey", top="roof_membrane")
    mk.prism(B, ph, ZR, ZP, "stucco", top="roof_gravel")   # white walls [seen] ref1
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         osm=O["osm"]["id"], name="Education Classroom Block",
                         notes="F04 penthouse placed on the Esri roof box; 3 m pilasters; ground floor recess from F01")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
