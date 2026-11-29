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
REFS = 5                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# ref1_nw (refs/ref1_nw.jpg, 576 x 768): NW corner line (storey lines counted from the top) and
# three top-band bay joints on the W face (bay ~3.8 m, read off the photo). The narrow end-wall
# sliver at the left edge does not fit a flush end wall and is left out (refpack/REFS.md).
_NW, _D = (-16.8, 20.8), (0.491, -0.871)
_W1 = [(*_NW, 61.4), (*_NW, 59.4), (*_NW, 46.65), (*_NW, 33.9), (*_NW, 21.15), (*_NW, 12.65)] + \
      [(_NW[0] + _D[0] * u, _NW[1] + _D[1] * u, 60.25) for u in (12.4, 23.8, 35.2)]
_P1 = [(182, 151), (180, 158), (158, 235), (129, 335), (85, 485), (46, 620), (295, 166.5), (408, 176), (518, 185.2)]
CAMERAS["ref1_nw"] = (mk.fit_camera(_W1, _P1, (576, 768), guess=((-30.0, -5.0, 1.7), (0.0, 10.0, 40.0), 24.0)), (576, 768))
# ref3_campus (refs/ref3_campus.jpg, 614 x 768): from the Mathematical Sciences building, WNW of the tower;
# hand-placed camera, not fitted.
CAMERAS["ref3_campus"] = (((-115.0, 62.0, 30.0), (25.0, -60.0, 36.0), 34.0), (614, 768))


# -------------------------------------------------------------------- BUILD ----
# Social Sciences (1969): 14-storey precast slab tower on a one-storey W podium, N mechanical penthouse.
# z = 0 is storey 01 at about 1108.0 m ASL (City of Calgary 3D Buildings struct 1557072: grade
# 1106.2 at the N end, 1109.0 at the W podium tip; rooftop 1173.94 m ASL on the N penthouse = z 65.9).
# Storey rows counted on refs (13 window rows above the podium = storeys 02-14); storey height is
# what makes the dataset roof fit (refpack/REFS.md).
Z1 = 5.0                        # top of storey 01 (taller ground floor)
ST = 4.25                       # typical storey 02-14
N_UP = 13
Z_ROOF = Z1 + N_UP * ST         # 60.25 roof slab
PAR = 1.15                      # solid precast band above the top window row
Z_PH = 65.9                     # N penthouse top (dataset max)
Z_POD = 5.0                     # podium roof
POD_PAR = 0.8
HEIGHT = Z_PH

CREAM = (0.97, 0.93, 0.85)      # warm cream precast
GREY = (0.86, 0.85, 0.82)

# Tower rectangle from the storey 02-13 plan outline (23.5 x 56.6 m, long axis NNW-SSE).
SW, SE, NE, NW = (11.0, -28.5), (31.5, -17.2), (3.7, 32.2), (-16.8, 20.8)
# Storey 01 west podium (plan 01): its E edge lies on the tower W face.
POD = [(2.0, -30.2), (11.0, -28.5), (-15.44, 18.4), (-15.1, 18.4), (-27.1, 11.7), (-28.1, 8.5), (-18.2, 5.7)]
# N penthouse (plan 14 N room block), flush with the N end and the E face.
PH = [(3.7, 32.2), (-11.1, 24.3), (-4.1, 11.8), (11.1, 20.3)]


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tower = mk.ring([SW, SE, NE, NW])
    for W in mk.walls(B, tower):
        mid = W.p(W.L / 2, 0, 0)
        long_face = W.L > 40
        west = long_face and mid[0] < 8          # W face: storey 01 hidden by the podium
        if long_face:
            if not west:                          # E face: storey 01 [seen KartaView]
                W.quad(0, None, 0.0, 0.6, "concrete", tint=GREY)
                W.quad(0, None, 0.6, Z1, "precast_punched_60", tint=CREAM)
            for k in range(N_UP):
                z = Z1 + k * ST
                W.quad(0, None, z, z + ST, "precast_punched_40", tint=tuple(c * mk.jitter(rng, 0.95, 1.0)[0] for c in CREAM))
        else:
            # ends: PV wall (S, 2023) and matching dark metal panels (N) over storeys 02-14 + parapet
            north = mid[1] > 0
            W.quad(0, None, 0.0, Z1, "cream_precast" if north else "brick_red", tint=CREAM if north else (1, 1, 1), stack=True)
            for k in range(N_UP):
                z = Z1 + k * ST
                W.quad(0, None, z, z + ST, "curtain_grey", tint=(0.9, 0.92, 1.0))
            W.quad(0, None, Z_ROOF, Z_ROOF + PAR, "curtain_grey", tint=(0.9, 0.92, 1.0))
    # parapet band on the long faces only (the ends carry their panels to the top)
    for W in mk.walls(B, tower):
        if W.L > 40:
            W.quad(0, None, Z_ROOF, Z_ROOF + PAR, "cream_precast", tint=CREAM)
    mk.parapet(B, tower, Z_ROOF, h=PAR, t=0.3, outer=None, inner="cream_precast", cap="cream", roof="roof_membrane")
    # N mechanical penthouse, walls start at the parapet top so they never overlap the tower walls
    mk.prism(B, mk.ring(PH), Z_ROOF + PAR, Z_PH, "cream_precast", top="roof_gravel", tint=(0.88, 0.85, 0.8))
    mk.prism(B, mk.rect(12.0, -15.0, 4.0, 3.0, -61), Z_ROOF, Z_ROOF + 3.0, "louvre_mech", top="grey_mid")  # roof unit [seen Esri]
    # W podium: glazing under a precast fascia; skip the edge shared with the tower
    pod = mk.ring(POD)
    for W in mk.walls(B, pod):
        if W.L > 50:
            continue
        W.quad(0, None, 0.0, 3.8, "curtain_grey")
        W.quad(0, None, 3.8, Z_POD + POD_PAR, "cream_precast", tint=GREY, stack=True)
    B.poly(mk.offset_ring(pod, -0.3), Z_POD + 0.2, "roof_gravel")
    # entrances [plan 01 recesses]: N end, podium W
    for ring, pt in ((tower, (-6.5, 26.5)), (pod, (-8.0, -12.6))):
        for W in mk.walls(B, ring):
            u = W.u_of(pt)
            q = W.p(u, 0, 0)
            if 0.5 < u < W.L - 0.5 and abs(q[0] - pt[0]) + abs(q[1] - pt[1]) < 1.5:
                W.quad(max(0, u - 4.5), min(W.L, u + 4.5), 0.0, 4.5, "storefront", off=0.03)
                break
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes="Social Sciences (1969). 14-storey precast slab tower (storey 01 5.0 m, 02-14 4.25 m) on a one-storey W "
                               "podium, N mechanical penthouse. z0 ~1108.0 m ASL; top 1173.94 m ASL from City of Calgary 3D Buildings "
                               "(struct 1557072). End walls show the 2023 PV (S) / matching metal panel (N) recladding. B1/B2 not modelled.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
