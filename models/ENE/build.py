"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# -------------------------------------------------------------------- BUILD ----
# Engineering Block E (1964). OSM way/270493221 only: data/ENE.json has no plan geometry and no
# layout placement. Heights from photo ratios (see refpack/REFS.md): the 3-storey sawtooth wing and
# north block, and a taller south block (y < -40.5) whose roof leans much further in the Esri aerial.
STOREY = 3.9
LOW = 3 * STOREY                # 11.7 roof of the 3-storey parts
TALL = 15.0                     # roof of the south block
PARA = 0.6
HEIGHT = TALL + PARA            # top of the south block parapet
BEIGE = (0.86, 0.82, 0.75)      # beige-grey precast with vertical piers
TALLC = (0.88, 0.83, 0.76)      # smooth cream-beige panels of the south block
CUT = -40.5                     # north edge of the south block (aerial roof step)

SRC = [tuple(p) for p in O["osm_footprint"][:-1]]
# OSM ring minus the south block: drop its three southern vertices, close along y = CUT
LOW_RING = [p for p in SRC if p[1] > CUT]
i = LOW_RING.index((19.14, -19.57)) + 1
LOW_RING[i:i] = [(19.2, CUT), (-7.6, CUT)]
TALL_RING = [(-7.6, CUT), (19.2, CUT), (19.35, -58.47), (-7.73, -58.84), (-7.53, -53.18)]

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1: KartaView 105702077 (768 x 576), from the parking lot west of the south block. The four
# usable points all lie on the x = -7.7 west face, so mk.fit_camera degenerates; a small LM fit
# (camera height fixed at 1.6 m, no roll; work/fitcam.py, not committed) gave this camera, rms 12.6 px.
# Points (model xyz -> px): south block SW top (-7.73, -58.84, 14.1) -> (760, 255); same at
# ground -> (760, 450); south block NW top (-7.6, -40.5, 14.1) -> (457, 263); north block NW top
# (-7.7, -14.9, 12.3) -> (107, 285).
CAMERAS = {"ref1_kv_sw": (((-80.4, -44.7, 1.6), (-19.5, -36.3, 10.2), 50.9), (768, 576)),
           # near-vertical view for the view-only Esri roof cmp (x -20..30, y -65..48)
           "vo_top": (((5.0, -8.5, 1000.0), (5.0, -8.49, 0.0), 720.0), (300, 676))}


def on_cut(W):
    return abs(W.a[1] - CUT) < 0.01 and abs(W.d[1]) < 1e-6


def build():
    B = mk.Builder()
    low, tall = mk.ring(LOW_RING), mk.ring(TALL_RING)
    for W in mk.walls(B, low):
        if on_cut(W):
            continue                                    # inside the south block
        for z0, z1, t, tint in mk.storeys(0, LOW, 3, "precast_punched_40", BEIGE):
            W.quad(0, None, z0, z1, t, tint=tint)
        W.quad(0, None, LOW, LOW + PARA, "cream_precast", tint=BEIGE)
    mk.parapet(B, low, LOW, h=PARA, t=0.3, outer=None, inner="concrete", cap="grey_mid", roof="roof_membrane")
    for W in mk.walls(B, tall):
        z0 = LOW + PARA if on_cut(W) else 0.0          # below that it is inside the low block
        W.quad(0, None, z0, TALL + PARA, "cream_precast", tint=TALLC, stack=True)
    mk.parapet(B, tall, TALL, h=PARA, t=0.3, outer=None, inner="concrete", cap="grey_mid", roof="roof_membrane")
    # rooftop units near the south end of the north block (aerial)
    mk.prism(B, mk.rect(10.0, -38.0, 6.0, 2.5), LOW, LOW + 1.5, "louvre_mech", top="metal_light")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/270493221", name="Engineering Block E")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
