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

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
# ref1_kv_e: KartaView photo 10036851 (CC BY-SA 4.0) of the E face, refs/ref1_kv_e.jpg 768 x 432.
# Hand LM fit, camera height 1.5 m, 8 points on the E face, rms 31 px (coplanar points; the
# phone frame is distorted; a free-height fit degenerates). vo_esri_top: top view vs Esri.
CAMERAS = {"ref1_kv_e": (((35.42, -4.91, 1.5), (15.74, 0.69, 5.38), 21.41), (768, 432)),
           "vo_esri_top": (((0.0, -0.5, 400.0), (0.0, 0.0, 0.0), 240.0), (512, 512))}   # vs Esri crop


# -------------------------------------------------------------------- BUILD ----
# Engineering Block B (1966-67, east side of the engineering complex). Footprint and storeys
# from plans B1-F04 (refpack/plans), moved 0.55 m south onto OSM way/270493216 (both long
# edges of every plan sit ~0.6 m north of OSM and of Block A's north wall). West edge cut at
# x -24.0: Block C (models/ENC) owns x < -24.06. Faces: E [seen, view-only KartaView]: grey
# metal rainscreen with narrow full-height green glass slots; N, S, F04 [inferred] same.
DY = -0.55                      # plan -> OSM correction (report)
XW = -24.0                      # west cut, 6 cm short of ENC's east wall
YS = -11.24                     # south wall, 5 cm short of ENA's north wall (-11.29)
YN = 12.82 + DY                 # 12.27
XE = 15.2
STOREY = 4.0                    # [plan] storey count; height [inferred], E face ~13 m [seen ratio]
ROOF = 3 * STOREY               # 12.0, F01-F03 block
TOP = 4 * STOREY                # 16.0, F04 west half; same level as ENC's S block roof
PARA = 0.9
BASE = -0.6                     # walls run a little below grade; ground ~ F01 on E and N [inferred]
MECH = 1.5
HEIGHT = TOP + MECH              # top of the F04 roof units
PANEL = (0.66, 0.67, 0.69)      # light grey metal panels [seen E face]

LOW = [(XW, YN), (XW, -13.06 + DY), (-18.73, -13.06 + DY), (-18.73, YS), (XE, YS), (XE, YN)]
F04 = [(XW, 6.6 + DY), (XW, -13.0 + DY), (-18.24, -13.0 + DY), (-18.24, -10.5 + DY),
       (-10.84, -10.5 + DY), (-10.84, -12.54 + DY), (-5.22, -12.54 + DY), (-5.22, 6.6 + DY)]
# glass slots (u0, u1) along a wall, from the KartaView E-face photo (projective fit)
SLOTS_E = [(0.0, 1.15), (9.7, 10.8), (12.6, 13.7), (22.4, 23.51)]
SLOTS_N = [(0.0, 1.1), (16.0, 17.1)]                  # [inferred] from the E face rhythm
MECH_BOXES = [mk.rect(-16.8, -5.5, 4.7, 3.9)]       # F04 roof unit [aerial, lean-corrected]; the
# second unit at x ~ -26 sits on the ENC side of the joint and is left to ENC.
LOW_MECH = [mk.rect(6.0, -2.8, 15.0, 1.0), mk.rect(5.0, 3.5, 1.0, 8.0),        # ducts, F03 roof
            mk.rect(1.5, -5.0, 3.0, 3.0)]                                     # unit [aerial]


def skin(B, ring, z0, z1, slots_for):
    for W in mk.walls(B, ring):
        W.quad(0, None, z0, z1, "panel_white", tint=PANEL, stack=True)
        for u0, u1 in slots_for(W):
            W.quad(u0, u1, z0, z1, "curtain_green", off=0.03, stack=True)


def low_slots(W):
    if W.n[0] > 0.9:
        return SLOTS_E
    if W.n[1] > 0.9:
        return SLOTS_N
    return []


def build():
    B = mk.Builder()
    low, up = mk.ring(LOW), mk.ring(F04)
    skin(B, low, BASE, ROOF + PARA, low_slots)
    mk.parapet(B, low, ROOF, h=PARA, t=0.3, outer=None, inner="metal_light", cap="metal_light",
               roof="roof_membrane")
    skin(B, up, ROOF, TOP + PARA, lambda W: [])
    mk.parapet(B, up, TOP, h=PARA, t=0.3, outer=None, inner="metal_light", cap="metal_light",
               roof="roof_membrane")
    for r in MECH_BOXES:
        mk.prism(B, mk.ring(r), TOP, TOP + MECH, "louvre_mech", top="grey_mid", tint=(0.85, 0.86, 0.88))
    for r in LOW_MECH:
        mk.prism(B, mk.ring(r), ROOF, ROOF + 1.0, "metal_panel_h", top="grey_mid", tint=(0.8, 0.8, 0.82))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/270493216", name="Engineering Block B",
                         plan_offset_m=[0.0, DY], notes="E face seen (view-only); N, S, F04 faces inferred")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT, bearing_deg=60.0))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
