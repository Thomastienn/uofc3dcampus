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
# No committable photo exists, so there is no fitted camera. view_only/kv242 is a hand-set
# guess of KartaView photo 242940107 (phone on 33 St NW, heading ~9 deg from the road vanishing point, ~70 deg HFOV); it
# renders to renders/view_only/ and is never committed.
CAMERAS = {
    "view_only/kv242": (((-42.0, -10.0, 1.5), (-37.3, 20.0, 1.5), 25.7), (640, 360)),
}


# -------------------------------------------------------------------- BUILD ----
# Parts (model frame, OSM way/23647426). See refpack/REFS.md for [seen]/[plan]/[inferred].
TOP = 6.0                       # north wing + core: brick to 6.0 m, 2 storeys [seen view-only kv242: ~7 m to fascia top]
PAR = 1.0                       # beige fascia band
MECH_H = (2.4, 2.8)             # roof plant boxes on the east block
HEIGHT = TOP + max(MECH_H)      # 8.8 m, top of the roof plant (fascia top is 7.0 m)
W_TOP = 4.0                     # west block (room 121): one storey [inferred from its Esri shadow]

NORTH = [(-12.0, 10.0), (9.3, 10.1), (9.3, 55.4), (-12.0, 55.5)]
VEST = [(-3.0, 55.4), (0.2, 55.4), (0.2, 58.5), (-2.8, 58.5)]          # N entrance/stair bump
WEST = [(-19.5, -5.1), (-5.0, -5.0), (-5.0, 6.9), (-19.5, 6.9)]
CORE = [(-5.9, -17.4), (-5.9, -41.4), (3.2, -41.5), (3.3, -44.5), (6.3, -44.5), (6.2, -41.6),
        (15.3, -41.5), (15.4, -21.6), (15.5, -14.2), (27.4, -14.2), (27.5, 6.7), (7.9, 7.0),
        (7.7, 10.0), (-9.1, 10.0), (-8.9, 6.9), (-5.0, 6.9), (-5.0, -5.1), (-13.6, -5.2),
        (-13.5, -10.7), (-13.4, -14.2), (-4.9, -14.2), (-4.8, -17.3)]
MECH = [mk.rect(14.5, -5.3, 3.4, 9.4), mk.rect(21.7, -9.5, 6.6, 6.6)]  # roof plant, Esri [seen]
FASCIA = (0.95, 0.9, 0.8)       # beige precast fascia tint


def wall_from(B, ring, a):
    """Wall of ring starting at the vertex nearest a."""
    return min(mk.walls(B, ring), key=lambda w: (w.a[0] - a[0]) ** 2 + (w.a[1] - a[1]) ** 2)


def fascia_parapet(B, ring, z, h):
    """Beige precast fascia (tinted cream_precast) as the parapet's outer face."""
    mk.extrude(B, ring, [(z, z + h, "cream_precast", FASCIA)], roof=None)
    mk.parapet(B, ring, z, h=h, t=0.3, outer=None, inner="brick_red", cap="grey_mid", roof="roof_membrane")


def slots(W, u0, u1, z0, z1, bay=3.0):
    """Tall slot windows with a cream precast fin, as on the N wing W face (KartaView 242940107)."""
    u = u0 + bay / 2
    while u + 0.5 < u1:
        W.quad(u - 0.4, u + 0.4, z0, z1, "curtain_grey", off=0.02)
        W.quad(u + 0.4, u + 0.65, z0, z1 + 0.2, "cream", off=0.06)
        u += bay


def build():
    B = mk.Builder()
    rng = random.Random(1)
    north, vest, west, core = (mk.ring(r) for r in (NORTH, VEST, WEST, CORE))

    # North wing and core (central, east, south blocks): brick, full-height slot windows with
    # cream fins every ~4 m, beige fascia [seen view-only on the N wing W face; rest inferred]
    for ring in (north, core):
        mk.extrude(B, ring, [(0, TOP, "brick_red")], roof=None, rng=rng, jit=(0.9, 1.0))
        fascia_parapet(B, ring, TOP, PAR)
        for w in mk.walls(B, ring):
            slots(w, 0.0, w.L, 0.3, TOP - 0.2, bay=4.0)
    for r, h in zip(MECH, MECH_H):                    # roof plant on the east block [seen Esri]
        mk.prism(B, mk.ring(r), TOP, TOP + h, "louvre_mech", top="grey_mid", tint=(0.85, 0.85, 0.85))
    # Entrance vestibule at the north end [plan bump + inferred storefront]
    mk.extrude(B, vest, [(0, 4.5, "brick_red")], roof="roof_membrane")
    wall_from(B, vest, (0.2, 58.5)).quad(0.1, 3.0, 0.0, 3.4, "storefront", off=0.02, fit=True)

    # West block (room 121): one storey, same brick and slots [inferred]
    mk.extrude(B, west, [(0, W_TOP, "brick_red")], roof=None, rng=rng, jit=(0.92, 1.0))
    fascia_parapet(B, west, W_TOP, 0.8)
    slots(wall_from(B, west, (-19.5, 6.9)), 0.0, 12.0, 0.3, W_TOP - 0.2)          # W face
    slots(wall_from(B, west, (-19.5, -5.1)), 0.0, 5.9, 0.3, W_TOP - 0.2)          # S face, exposed part
    slots(wall_from(B, west, (-5.0, 6.9)), 3.9, 14.5, 0.3, W_TOP - 0.2)           # N face, exposed part
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         notes="Energy Resources Research Building. No free photos found; massing from Esri "
                               "shadows and one view-only KartaView frame (N wing W face). Most faces inferred.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
