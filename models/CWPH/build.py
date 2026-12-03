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
REFS = 2                        # committable reference photos in refs/


# Cameras: name -> (mk.fit_camera(...) dict, (w, h)).
# ref1: Qyd, Foothills from Cougar Ridge (~5 km due W), crop 760x330. W face corners only
# (coplanar), so the fit starts from a guess; the far view is near-orthographic, so the fitted
# camera is pulled in to 1.5 km (lens scaled to match) to stay inside the render clip range.
def _far_fit(world, px, size, guess, dist=1500.0):
    import numpy as np
    f = mk.fit_camera(world, px, size, guess=guess)
    loc, tgt = np.array(f["loc"]), np.array(f["target"])
    fwd = (tgt - loc) / np.linalg.norm(tgt - loc)
    c = np.mean(np.asarray(world, float), 0)
    d0 = float((c - loc) @ fwd)
    f["loc"] = (loc + fwd * (d0 - dist)).tolist()
    f["target"] = (np.array(f["loc"]) + fwd * 50).tolist()
    f["lens"] *= dist / d0
    return f


CAMERAS = {
    "ref1_qyd": (_far_fit(
        [(7.3, 41.0, 34.4), (7.3, 41.0, 0.0), (-29.7, -32.8, 34.4), (-29.7, -32.8, 0.0)],
        [(120, 153), (120, 290), (437, 146), (437, 289)], (760, 330),
        guess=((-5000.0, 175.0, 150.0), (0.0, 0.0, 15.0), 300.0)), (760, 330)),
}

# -------------------------------------------------------------------- BUILD ----
# Cal Wenzel Precision Health Building (formerly TRW), Foothills campus. 8-storey glass slab
# (G1 + 01..07) on OSM way/487856209; long axis 63.3 deg from east (NNE), gently bowed W face.
STOREY = 4.2                    # 01..07 [inferred from photo band ratios]
G1 = 5.0                        # ground colonnade storey [inferred]
N_UP = 7
Z_ROOF = G1 + N_UP * STOREY     # 34.4: top of the 07 glass, underside of the roof canopy
CANOPY, OVER = 0.7, 1.2         # roof slab thickness and overhang [seen ref2]
PH = 4.5                        # mechanical penthouse height [inferred from aerial shadows]
HEIGHT = Z_ROOF + CANOPY + PH

# OSM ring minus the east link stub (the link to HRIC is modelled separately, half length).
FP = [(14.1, -5.5), (30.5, 28.1), (18.5, 34.0), (7.3, 41.0), (2.4, 33.1), (1.3, 34.0),
      (-5.8, 20.8), (-11.4, 10.2), (-13.6, 5.7), (-17.4, -2.2), (-23.6, -16.1), (-29.7, -32.8),
      (-16.1, -37.7), (-15.5, -36.2), (-4.1, -42.0), (12.6, -8.8)]
SW = (-29.7, -32.8)             # start of the W face (s = 0 for the level-02 recess)
# Ground-floor link east to HRIC: OSM stub cut at its midpoint, started inside the G1 inset.
LINK = [(10.34, -7.73), (18.65, -11.65), (19.95, -8.35), (11.84, -4.43)]
RECESS = (19.0, 52.0)           # level-02 recessed band with columns, metres along W face from SW
RECESS_D = 1.5
# End walls clad in white panel (east half of each end) [seen S end in view-only photo; N inferred]
SOLID_FROM = [(30.5, 28.1), (-15.5, -36.2)]
GLASS = "curtain_green"          # blue-green tinted glass [seen]
GLASS_TINT = (0.85, 0.92, 1.0)   # pull the green tile toward teal

# Slab frame for the roof boxes: s along the E face (NNE), t across toward ESE, origin mid S end.
AX = (0.449, 0.893)
AC = (0.893, -0.449)
S0 = (-16.9, -37.4)
ANG = 63.3


def sp(s, t):
    return (S0[0] + s * AX[0] + t * AC[0], S0[1] + s * AX[1] + t * AC[1])


def box_st(s0, s1, t0, t1):
    c = sp((s0 + s1) / 2, (t0 + t1) / 2)
    return mk.rect(c[0], c[1], s1 - s0, t1 - t0, ANG)


# Roof boxes read from the (view-only) Esri aerial: a bar on the east half with a wider middle.
PENTHOUSES = [box_st(10, 36, 1, 11), box_st(36, 46, -4, 12), box_st(46, 72, 1, 11)]


def face_of(W):
    nx, ny = W.n
    if nx < -0.75:
        return "W"
    if nx > 0.75:
        return "E"
    return "N" if ny > 0 else "S"


def cap(B, a, b, z0, z1, tile="white"):
    mk.Wall(B, a, b).quad(0, None, z0, z1, tile)


def build():
    fp = mk.ring(FP)
    B = mk.Builder()
    rng = random.Random(1)
    floors = [G1 + i * STOREY for i in range(N_UP + 1)]          # 5.0 .. 34.4
    z02 = (floors[1], floors[2])                                 # level 02

    # G1: glazed ground floor set back behind a colonnade of white columns [seen W, S; inferred N, E]
    mk.inset_band(B, fp, 0.0, G1, 2.5, "storefront", soffit="white", sill="concrete")

    s_acc = 0.0
    for W in mk.walls(B, fp):
        f = face_of(W)
        if W.L > 6:
            n = max(1, round((W.L - 1.0) / 8.4))
            for i in range(n + 1):
                u = 0.5 + (W.L - 1.0) * i / n
                W.box(u - 0.3, u + 0.3, 0.0, G1, -0.8, -0.2, "white")
        # upper storeys: blue glass curtain wall; solid white panel on the east half of the ends
        solid = f in ("N", "S") and min(math.dist(W.a, q) for q in SOLID_FROM) < 0.1
        tile = "panel_white" if solid else GLASS
        # level-02 recess span on this wall (W face only)
        r0 = r1 = None
        if f == "W":
            r0, r1 = max(RECESS[0] - s_acc, 0.0), min(RECESS[1] - s_acc, W.L)
            if r1 - r0 < 0.5:
                r0 = r1 = None
            s_acc += W.L
        for k in range(N_UP):
            z0, z1 = floors[k], floors[k + 1]
            tint = mk.jitter(rng, 0.9, 1.0)
            if tile == GLASS:
                tint = tuple(a * b for a, b in zip(tint, GLASS_TINT))
            if r0 is not None and (z0, z1) == z02:
                W.quad(0, r0, z0, z1, tile, tint=tint)
                W.quad(r1, W.L, z0, z1, tile, tint=tint)
                W.quad(r0, r1, z0, z1, tile, off=-RECESS_D, tint=tint)
                W.hquad(r0, r1, -RECESS_D, 0, z1, "white", up=False)
                W.hquad(r0, r1, -RECESS_D, 0, z0, "white", up=True)
                n = max(1, round((r1 - r0) / 8.4))
                for i in range(n + 1):
                    u = r0 + 0.4 + (r1 - r0 - 0.8) * i / n
                    W.box(u - 0.3, u + 0.3, z0, z1, -0.6, 0.0, "white")
                if r0 > 0.01:
                    cap(B, W.p(r0, 0, 0)[:2], W.p(r0, -RECESS_D, 0)[:2], z0, z1)
                if r1 < W.L - 0.01:
                    cap(B, W.p(r1, -RECESS_D, 0)[:2], W.p(r1, 0, 0)[:2], z0, z1)
            else:
                W.quad(0, W.L, z0, z1, tile, tint=tint)
        # light horizontal cap at every floor line [seen]
        if tile == GLASS:
            for z in floors[:-1]:
                W.quad(0, W.L, z - 0.15, z + 0.35, "metal_light", off=0.04)

    # roof canopy: thin white slab overhanging all round, dark soffit [seen ref2]
    outer = mk.offset_ring(fp, OVER)
    mk.extrude(B, outer, [(Z_ROOF, Z_ROOF + CANOPY, "white")], roof="roof_membrane")
    B.ribbon(outer, fp, Z_ROOF, "grey_dark", up=False)

    for pr in PENTHOUSES:
        mk.prism(B, mk.ring(pr), Z_ROOF + CANOPY, Z_ROOF + CANOPY + PH, "metal_panel_h",
                 top="roof_membrane", tint=(0.86, 0.87, 0.88))

    # half of the one-storey glazed link to HRIC [inferred materials]
    mk.extrude(B, mk.ring(LINK), [(0.0, 4.5, "glass_pale")], roof="roof_membrane")
    return mk.finish(B, CODE)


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
