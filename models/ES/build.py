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
REFS = 3                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
# ref3: 4 tower-roof points (SW, NW corners, W rib, core top), eye 1.7 m, lens 39 mm and roll 0 fixed
# (phone, portrait); rms ~7 px. With podium points added the fit failed (rms 22).
CAMERAS = {
    # ref1: from Campus Place (bus stop), NE corner top + base, SE corner top, E rib and N bump tops;
    # eye 1.6 m, roll 0. A NW view fits equally well (the E rib and N bump are the same size);
    # rms ~24 px (base and far roof picks are loose)
    "ref1_daderot152": ({"loc": (50.13, 65.361, 1.6), "euler": (1.914, 0.0, -3.963), "lens": 42.0}, (512, 768)),
    "ref3_jgcab_sw": ({"loc": (-106.782, -71.655, 1.7), "euler": (1.77, 0.0, -0.877), "lens": 39.0}, (576, 768)),
}


# -------------------------------------------------------------------- BUILD ----
# Plan outlines sit 0.6 m east of OSM way/539325873 (same size); shift them west onto OSM.
DX = -0.6
POD1, POD2 = 4.5, 4.5            # podium storeys (F01, F02); roof 9.0 [lidar 9.0, F01 at datum + 4.36]
B1, ZB = -4.4, -4.8              # B1 floor = Campus Place ground E of the tower [lidar -4.4..-4.6]; walls stop 0.4 below
TOWER_N, STOREY = 8, 3.95        # F03-F10 [plan count; height inferred from photos]
POD = POD1 + POD2                # podium roof / tower F03 floor
ROOF = POD + TOWER_N * STOREY    # tower roof
PAR = 0.8                        # tower parapet
P1_H = 5.8                       # dark mechanical penthouse [seen ref3]; roof 46.4 [lidar]
CORE_H = 6.6                     # cream stair/lift core above the roof [seen ref3]
HEIGHT = ROOF + CORE_H
BEIGE = (0.95, 0.89, 0.80)       # warm precast [seen ref1-3]


def R(pts):
    return mk.ring([(x + DX, y) for x, y in pts])


# tower F03-F10 (plan 03): square with E/W stair ribs and a small N bump
TOWER = [(-23.8, -1.8), (19.5, -1.8), (19.5, 17.8), (20.8, 17.8), (20.8, 21.6), (19.5, 21.6),
         (19.5, 41.2), (-0.1, 41.2), (-0.1, 42.4), (-4.0, 42.4), (-4.0, 41.2), (-23.8, 41.2),
         (-23.8, 21.6), (-25.0, 21.6), (-25.0, 17.8), (-23.8, 17.8)]
# podium F01-F02 south of the tower (plan 02); the F01 link south of y -28 belongs to SB
PODIUM = [(-23.8, -28.0), (19.4, -28.0), (19.4, -1.8), (-23.8, -1.8)]
CORE_W = [(-9.9, -4.4), (5.5, -4.4), (5.5, 1.4), (-9.9, 1.4)]        # core, wide part (P1 south)
CORE_N = [(-4.7, -8.4), (0.3, -8.4), (0.3, -4.4), (-4.7, -4.4)]      # projecting window stack
P1 = [(-13.8, 1.4), (0.8, 1.4), (0.8, 33.1), (-13.8, 33.1)]          # mechanical penthouse
E_VEST = [(19.4, -7.3), (21.4, -7.3), (21.4, -2.0), (19.4, -2.0)]    # east entrance vestibule (OSM)


def wall_near(B, ring, x, y):
    """Wall of ring whose midpoint is nearest (x, y) (plan coords, before DX)."""
    x += DX
    return min(mk.walls(B, ring), key=lambda W: (W.p(W.L / 2, 0, 0)[0] - x) ** 2 + (W.p(W.L / 2, 0, 0)[1] - y) ** 2)


def storey_glass(W, z0, n, h, tile, tint=(1, 1, 1), margin=0.4):
    for i in range(n):
        z = z0 + i * h
        W.quad(margin, W.L - margin, z + 0.9, z + 2.7, tile, off=0.03, tint=tint)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tower, podium = R(TOWER), R(PODIUM)

    # podium: two precast storeys, flat roof [seen ref3 (S/E part), Williams photo]
    mk.extrude(B, podium, [(0, POD1, "precast_punched_40", BEIGE), (POD1, POD, "precast_punched_40", BEIGE)],
               roof=None, rng=rng, jit=(0.94, 1.0))
    mk.parapet(B, podium, POD, h=0.6, t=0.3, outer="cream_precast", inner="cream_precast", cap="cream", roof="roof_gravel")
    # entrances in the tower/podium joint, W and E [plan 01]
    for x in (-23.8, 19.4):
        W = wall_near(B, podium, x, -4.6)
        u0, u1 = sorted((W.u_of((x + DX, -7.3)), W.u_of((x + DX, -2.0))))
        W.quad(u0, u1, 0.0, 3.6, "storefront", off=0.03)
        W.box(u0 - 0.5, u1 + 0.5, 3.6, 4.0, 0.0, 1.8, "grey_dark")
    mk.prism(B, R(E_VEST), 0, 3.6, "storefront", top="roof_gravel")
    # B1 and plinth below F01 [lidar, ground-fit]: the ground falls from -0.7 (W, N) to -4.4 on the E side
    # (Campus Place), where B1 stands at grade under the bridge to MS; its E faces carry the punched rows
    # of the floors above [seen ref1, rows run to the base]. Other faces: plain precast base, mostly buried.
    for ring, punched in ((podium, "precast_punched_40"), (tower, "precast_punched_25")):
        for W in mk.walls(B, ring):
            if W.n[0] > 0.7:
                W.quad(0, None, B1, 0, punched, tint=BEIGE, stack=True)
                W.quad(0, None, ZB, B1, "cream_precast", tint=BEIGE)
            else:
                W.quad(0, None, ZB, 0, "cream_precast", tint=BEIGE, stack=True)
    mk.extrude(B, R(E_VEST), [(ZB, 0, "cream_precast", BEIGE)], roof=None)   # vestibule base under the bridge landing

    # tower: full height from the ground on W, N, E; rows of narrow punched windows; the 25 % punched
    # tile keeps the light tone (ribbon_window read too dark) [seen ref1, ref3, hero]
    bands = [(0, POD1, "precast_punched_25", BEIGE), (POD1, POD, "precast_punched_25", BEIGE)]
    bands += mk.storeys(POD, ROOF, TOWER_N, "precast_punched_25", BEIGE)
    mk.extrude(B, tower, bands, roof=None, rng=rng, jit=(0.95, 1.0))
    mk.parapet(B, tower, ROOF, h=PAR, t=0.3, outer="cream_precast", inner="cream_precast", cap="cream", roof="roof_gravel")
    for W in mk.walls(B, tower):
        if W.L > 30:   # main faces: dark recessed joints at the quarter points [seen ref1, ref3]
            for u in (W.L * 0.25, W.L * 0.75):
                W.quad(u - 0.2, u + 0.2, 0.0, ROOF + PAR, "grey_dark", off=0.02, tint=(0.8, 0.8, 0.8))
        elif W.L < 5 and abs(W.d[1]) > 0.9:   # E/W stair ribs: blue-grey glass each storey [seen hero, ref1]
            storey_glass(W, POD, TOWER_N, STOREY, "glass_pale", (0.8, 0.85, 0.9))
            storey_glass(W, POD1, 1, POD2, "glass_pale", (0.8, 0.85, 0.9))

    # south core above the podium: blank cream block + projecting dark window stack [seen ref3]
    mk.prism(B, R(CORE_W), POD, ROOF + CORE_H, "cream_precast", top="roof_gravel", tint=BEIGE)
    W = wall_near(B, R(CORE_W), -2.2, -4.4)
    W.quad(0, None, ROOF + CORE_H - 1.6, ROOF + CORE_H - 0.4, "louvre_mech", off=0.03, tint=(0.35, 0.35, 0.35))
    stack = R(CORE_N)
    mk.prism(B, stack, POD, ROOF + 2.0, "cream_precast", top="roof_gravel", tint=BEIGE)
    for W in mk.walls(B, stack):
        if W.n[1] < 0.9:   # N side is inside the core
            storey_glass(W, POD, TOWER_N, STOREY, "curtain_grey", (0.7, 0.7, 0.7), margin=0.3)
    W = wall_near(B, stack, -2.2, -8.4)
    W.quad(0, None, ROOF, ROOF + 2.0, "louvre_mech", off=0.03, tint=(0.3, 0.3, 0.3))

    # P1 mechanical penthouse: dark ribbed cladding [seen ref3, Esri roof]
    mk.prism(B, R(P1), ROOF, ROOF + P1_H, "ribbed_metal", top="roof_membrane", tint=(0.32, 0.31, 0.3))
    return mk.finish(B, CODE)


_bake_ao = mk.bake_ao


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0, which would shade the exposed E B1 as if buried;
    lift the model so B1 sits on it (as ENB does). The buried W/N base gets light AO, unseen."""
    obj.location.z -= B1
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z += B1


mk.bake_ao = bake_ao


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
