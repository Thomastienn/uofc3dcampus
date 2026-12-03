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
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/ (none found)

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# No committable photo exists, so the only camera is a hand-set guess for the view-only
# east-face photo; its render and cmp go to renders/view_only/.
CAMERAS = {}
VO_CAMERAS = {"vo1_east_campus": (((160.0, 100.0, 2.5), (45.0, 15.0, 4.0), 38.0), (768, 307))}


# -------------------------------------------------------------------- BUILD ----
# Heights [inferred from refs/view_only/vo1 + aerial shadows, see refpack/REFS.md]
LOW = 6.0           # roof of the one-storey high-bay blocks
PAR = 0.6           # parapet
RIB = 3.8           # ribbon-window band height (tile height)
SP_EAVE, SP_RIDGE = 9.5, 11.0       # central spine, gable ridge N-S
SP_X0, SP_X1, SP_Y0, SP_Y1 = -3.5, 27.5, -37.2, 60.5
LOBBY = [(33.0, 27.0), (61.0, 27.0), (61.0, 37.5), (33.0, 37.5)]   # E-W lobby strip, z to 7.6
LOBBY_H = 7.6
ENT = [(61.2, 29.5), (72.2, 29.5), (72.2, 38.8), (61.2, 38.8)]     # glass entrance pavilion
ENT_H = 9.0
# NW addition: in the Esri aerial, not in OSM way/307470161 nor the 2020 plan [seen aerial].
NW_ADD = [(-42.5, 52.6), (-9.2, 53.0), (-9.0, 66.0), (-14.6, 66.0), (-14.6, 73.8), (-42.5, 73.8)]
HEIGHT = SP_RIDGE


def low_walls(B, ring, rng):
    """One-storey high-bay walls: ribbon windows on the east blocks, plain panels on the west teeth."""
    for W in mk.walls(B, ring):
        mx = W.a[0] + W.d[0] * W.L / 2
        k = rng.uniform(0.93, 1.0)
        t = (k, k, k)
        if mx > 28.0 and W.L > 3.0:          # NE/SE office + teaching blocks [seen vo1 for the E face]
            W.quad(0, None, 0.0, RIB, "ribbon_window", tint=t)
            W.quad(0, None, RIB, LOW + PAR, "panel_white", tint=t)
        else:                                 # animal-housing teeth, west [inferred]
            W.quad(0, None, 0.0, LOW + PAR, "panel_white", tint=t)


def gable(B, x0, x1, y0, y1, z_eave, z_ridge, tile, wall):
    """N-S ridged roof over a rectangle plus the two gable-end triangles."""
    xm = (x0 + x1) / 2
    b, t = B.strip(tile)
    w = mk.TRIM["tiles"][tile]["width_m"]
    k = math.floor(y0 / w)                  # keep U small for Draco
    for xe in (x0, x1):                     # slope: U along the ridge, V up the slope
        pts = [(xe, y0, z_eave), (xe, y1, z_eave), (xm, y1, z_ridge), (xm, y0, z_ridge)]
        uvs = [(y0 / w - k, b), (y1 / w - k, b), (y1 / w - k, t), (y0 / w - k, t)]
        B.face(pts, uvs, facing=(xe - xm, 0, 1))
    for y, s in ((y0, -1), (y1, 1)):
        pts = [(x0, y, z_eave), (x1, y, z_eave), (xm, y, z_ridge)]
        B.face(pts, B.uv_flat(wall, pts), facing=(0, s, 0))


def build():
    fp = mk.ring(O["osm_footprint"])
    nw = mk.ring(NW_ADD)
    B = mk.Builder()
    rng = random.Random(1)
    for r in (fp, nw):
        low_walls(B, r, rng)
        mk.parapet(B, r, LOW, h=PAR, t=0.3, outer=None, inner="metal_light", cap="metal_light", roof="roof_membrane")
    # central spine: clerestory walls above the low roofs, standing-seam gable roof [seen aerial]
    sp = mk.rect((SP_X0 + SP_X1) / 2, (SP_Y0 + SP_Y1) / 2, SP_X1 - SP_X0, SP_Y1 - SP_Y0)
    for W in mk.walls(B, sp):
        if abs(W.n[0]) > 0.9:
            W.quad(0, None, LOW, LOW + 1.9, "panel_white")
            W.quad(0, None, LOW + 1.9, SP_EAVE, "glass_pale", tint=(0.9, 0.9, 0.9))  # clerestory strip [seen vo4 inside]
        else:
            W.quad(0, None, LOW, SP_EAVE, "panel_white")
    gable(B, SP_X0, SP_X1, SP_Y0, SP_Y1, SP_EAVE, SP_RIDGE, "metal_seam", "white")
    # lobby strip from the spine to the entrance [seen aerial: casts a shadow on the NE roof]
    mk.prism(B, mk.ring(LOBBY), LOW, LOBBY_H, "panel_white", top="roof_membrane")
    # glass entrance pavilion + canopy + cistern drum [seen vo1-vo3]
    ent = mk.ring(ENT)
    for W in mk.walls(B, ent):
        W.quad(0, None, 0.0, ENT_H, "curtain_clear")
    B.poly(ent, ENT_H, "roof_membrane")
    east = [W for W in mk.walls(B, ent) if W.n[0] > 0.9][0]
    east.box(-1.0, east.L + 1.0, ENT_H, ENT_H + 0.6, -2.0, 6.0, "white")              # canopy slab
    for u in (0.5, east.L - 0.5):
        east.box(u - 0.2, u + 0.2, 0.0, ENT_H, 5.4, 5.8, "metal_light")                  # canopy posts
    drum = [(68.5 + 2.2 * math.cos(a * math.pi / 4), 34.0 + 2.2 * math.sin(a * math.pi / 4)) for a in range(8)]
    mk.prism(B, drum, ENT_H + 0.6, ENT_H + 3.4, "ribbed_metal", top="metal_light")
    # rooftop units [seen aerial: NW addition; others inferred]
    for cx, cy, w, d in ((-29.6, 64.4, 6.0, 5.0), (-25.0, 20.0, 5.0, 3.0), (-25.0, -25.0, 5.0, 3.0), (48.0, -25.0, 6.0, 4.0)):
        mk.prism(B, mk.rect(cx, cy, w, d), LOW, LOW + 1.8, "louvre_mech", top="metal_light")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         notes="No free-licence photo found; massing from OSM, 2020 plan, Esri aerial and view-only photos. NW addition is outside the OSM way.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VO_CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
