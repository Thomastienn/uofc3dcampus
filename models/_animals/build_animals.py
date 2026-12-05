"""Lawn animals for the main campus (viewer life/animals.ts): Richardson's ground squirrel, black-billed magpie,
white-tailed jackrabbit and Canada goose; plus the snow_duck (life/seasonal.ts). Life size; the viewer scales
them up to read from afar. Each body is one metaball surface (models/_tools/blobkit.py) decimated per tier, with legs,
bills, ears and eyes as small hulls.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_animals/build_animals.py"

Writes models/_animals/<kind>.glb, <kind>_md.glb, <kind>_lo.glb, animals.blend and renders/animals.png, renders/<kind>.png
(propkit, models/_tools/PROPS.md; family "animals"). Not in any variants.json: the map dressing never picks them.
Frame as the props: +X right, +Y back, +Z up, front -Y (three.js +z), origin on the ground under the body (the magpie:
under its legs, its long tail puts the footprint centre behind them).
The jackrabbit is near-white: the viewer tints it per season (grey-brown in summer, white in winter); its black ear tips
and eyes stay dark under the tint.
"""

import math
import os
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "_tools"), HERE]
import blobkit as bk  # noqa: E402
import modelkit as mk  # noqa: E402
import propkit as pk  # noqa: E402

BLACK = (0.06, 0.06, 0.07)
WHITE = (0.97, 0.97, 0.95)
# body triangles per tier (the small hulls come on top; hi tier also adds eyes)
TRIS = {"hi": 520, "md": 190, "lo": 50}


def tier(P):
    return "hi" if P.hi is P.B else "md" if P.md is P.B else "lo"


DROP = {"z": 0.0}   # the kind being drawn sits this much lower on its legs (feet on z = 0 stay put)


def M(p):
    """Animal frame (s forward, t left, z up) -> model frame (front -Y, the animal's left +X), lowered by DROP."""
    s, t, z = p
    return (t, -s, max(0.0, z - DROP["z"]) if z > 0 else z)


def hull(B, pts, tint):
    """Closed convex solid round the points (animal frame), flat shaded."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(M(p))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean([v.co[:] for v in bm.verts], 0)
    for f in bm.faces:
        q = [tuple(v.co) for v in f.verts]
        uv = B.uv_flat("white", q) or [(0.5, sum(B.strip("white")) / 2)] * len(q)
        out = np.mean(q, 0) - c
        f2 = B.face(q, uv, tint, tuple(out))
        if len(q) > 3:
            bmesh.ops.triangulate(B.bm, faces=[f2])
    bm.free()


def limb(B, a, b, r, tint, r2=None):
    """Four-sided stick from a to b (animal frame), r half-width at a, r2 at b."""
    r2 = r if r2 is None else r2
    hull(B, [(p[0] + i * w, p[1] + j * w, p[2]) for p, w in ((a, r), (b, r2)) for i in (-1, 1) for j in (-1, 1)], tint)


def eye(B, c, r):
    """Small faceted black bead (hi tier only)."""
    s, t, z = c
    hull(B, [(s + r * x, t + r * y, z + r * w) for x, y, w in
             ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))], BLACK)


def body(B, balls, tris, tint, res):
    """Metaball surface of the balls (animal frame), tint(c, n) per face in the animal frame."""
    v, f = bk.blob([(M(c), r) for c, r in balls], tris, res=res)
    bk.add(B, v, f, lambda c, n: tint(S(c), S(n)))


def S(p):
    """Model frame -> animal frame (inverse of M)."""
    x, y, z = p
    return (-y, x, z + DROP["z"])


def mirror(fn):
    for sd in (-1, 1):
        fn(sd)


# ---------------------------------------------------------------- ground squirrel ----
SANDY = (0.66, 0.52, 0.34)       # Richardson's ground squirrel: buff-brown back
BUFF = (0.82, 0.72, 0.55)        # paler belly and face sides
TAIL = (0.50, 0.38, 0.24)


def gopher(P):
    """~30 cm nose to tail, on all fours, belly near the grass; the viewer pivots it up onto its haunches when still."""
    B, t = P.B, tier(P)
    DROP["z"] = 0.014
    balls = bk.tube([(-0.08, 0, 0.055, 0.047), (-0.01, 0, 0.060, 0.050), (0.06, 0, 0.066, 0.040)])     # rump to chest
    balls += bk.tube([(0.095, 0, 0.080, 0.034), (0.135, 0, 0.078, 0.024), (0.158, 0, 0.072, 0.013)])  # head, snout
    for sd in (-1, 1):
        balls += bk.ball((-0.06, sd * 0.032, 0.040), 0.032)        # haunches
        balls += bk.ball((0.112, sd * 0.024, 0.112), 0.010)        # small round ears
    balls += bk.tube([(-0.12, 0, 0.055, 0.016), (-0.19, 0, 0.065, 0.012)])  # short tail
    body(B, balls, TRIS[t], lambda c, n: TAIL if c[0] < -0.12 else BUFF if n[2] < -0.35 or (c[0] > 0.1 and c[2] < 0.075)
         else SANDY, 0.006)
    mirror(lambda sd: limb(B, (0.05, sd * 0.024, 0.040), (0.06, sd * 0.026, 0.0), 0.008, BUFF, 0.006))   # forelegs
    mirror(lambda sd: limb(B, (-0.05, sd * 0.034, 0.012), (-0.01, sd * 0.034, 0.0), 0.012, BUFF, 0.008))  # hind feet
    if t == "hi":
        mirror(lambda sd: eye(B, (0.118, sd * 0.024, 0.090), 0.0065))
        eye(B, (0.170, 0, 0.073), 0.005)                                                                   # nose


# ---------------------------------------------------------------- magpie ----
IRIS = (0.10, 0.14, 0.20)        # blue-green sheen on wings and tail, read dark


def magpie(P):
    """~45 cm with its long tail; black with a white belly and white shoulder patches."""
    B, t = P.B, tier(P)
    DROP["z"] = 0.025
    balls = bk.tube([(-0.07, 0, 0.115, 0.036), (0.0, 0, 0.125, 0.045), (0.05, 0, 0.145, 0.036)])        # body
    balls += bk.tube([(0.07, 0, 0.170, 0.026), (0.09, 0, 0.190, 0.028)])                                 # neck, head
    for sd in (-1, 1):
        balls += bk.tube([(0.03, sd * 0.034, 0.140, 0.018), (-0.08, sd * 0.030, 0.128, 0.014)])            # folded wings

    def look(c, n):
        s, tt, z = c
        if abs(tt) > 0.028 and -0.01 < s < 0.04 and z > 0.125:
            return WHITE                                            # scapulars
        if -0.06 < s < 0.04 and z < 0.13 and n[2] < 0.5:
            return WHITE                                            # belly and flanks
        return IRIS if abs(tt) > 0.03 and s < 0.0 else BLACK

    body(B, balls, TRIS[t], look, 0.005)
    hull(B, [(-0.07, sd * w, z) for sd in (-1, 1) for w, z in ((0.018, 0.13), (0.018, 0.12))] +
         [(-0.29, sd * 0.042, z) for sd in (-1, 1) for z in (0.112, 0.104)] +
         [(-0.31, sd * 0.02, z) for sd in (-1, 1) for z in (0.111, 0.105)], IRIS)                         # long tail
    hull(B, [(0.108, sd * 0.008, z) for sd in (-1, 1) for z in (0.184, 0.196)] + [(0.145, 0, 0.186)], BLACK)  # bill
    mirror(lambda sd: limb(B, (0.0, sd * 0.016, 0.09), (0.005, sd * 0.016, 0.0), 0.004, BLACK, 0.003))       # legs
    mirror(lambda sd: limb(B, (-0.01, sd * 0.016, 0.003), (0.035, sd * 0.016, 0.0), 0.006, BLACK, 0.004))    # toes
    if t == "hi":
        mirror(lambda sd: eye(B, (0.100, sd * 0.022, 0.198), 0.005))


# ---------------------------------------------------------------- jackrabbit ----
COAT = (0.98, 0.98, 0.98)        # near-white: the viewer tints it per season
PALE = (1.0, 1.0, 1.0)


def hare(P):
    """~60 cm, crouched on its long hind feet, ears up; black ear tips."""
    B, t = P.B, tier(P)
    DROP["z"] = 0.0
    balls = bk.tube([(-0.12, 0, 0.115, 0.105), (-0.02, 0, 0.125, 0.090), (0.08, 0, 0.145, 0.068)])      # rump to chest
    balls += bk.tube([(0.15, 0, 0.200, 0.052), (0.205, 0, 0.190, 0.032)])                               # head, muzzle
    for sd in (-1, 1):
        balls += bk.tube([(-0.10, sd * 0.060, 0.080, 0.060), (-0.02, sd * 0.060, 0.025, 0.026),
                          (0.06, sd * 0.055, 0.016, 0.018)])                                              # thigh, long hind foot
    balls += bk.ball((-0.225, 0, 0.150), 0.034)                                                          # white tail
    body(B, balls, TRIS[t], lambda c, n: PALE if c[0] < -0.2 or n[2] < -0.4 else COAT, 0.008)

    def ear(sd):
        base, tip = (0.135, sd * 0.024, 0.235), (0.085, sd * 0.060, 0.390)
        mid = tuple(a + (b - a) * 0.8 for a, b in zip(base, tip))
        hull(B, [(p[0] + ds, p[1] + dt, p[2]) for p, w in ((base, 0.022), (mid, 0.020)) for ds, dt in
                 ((w, 0), (-w, 0), (0, 0.006), (0, -0.006))], COAT)
        hull(B, [(p[0] + ds, p[1] + dt, p[2]) for p, w in ((mid, 0.020), (tip, 0.004)) for ds, dt in
                 ((w, 0), (-w, 0), (0, 0.006), (0, -0.006))], BLACK)

    mirror(ear)
    mirror(lambda sd: limb(B, (0.10, sd * 0.032, 0.11), (0.11, sd * 0.032, 0.0), 0.008, COAT, 0.006))     # forelegs
    if t == "hi":
        mirror(lambda sd: eye(B, (0.175, sd * 0.038, 0.215), 0.008))


# ---------------------------------------------------------------- Canada goose ----
BROWN = (0.42, 0.35, 0.28)       # grey-brown back and wings
BREAST = (0.74, 0.68, 0.58)      # pale breast


def goose(P):
    """~95 cm, standing, neck up; black neck and head with the white chinstrap, white under the tail."""
    B, t = P.B, tier(P)
    DROP["z"] = 0.0
    balls = bk.tube([(-0.26, 0, 0.380, 0.075), (-0.10, 0, 0.360, 0.150), (0.10, 0, 0.380, 0.130)])     # body
    balls += bk.tube([(0.19, 0, 0.440, 0.065), (0.26, 0, 0.560, 0.042), (0.28, 0, 0.680, 0.036)])       # neck
    balls += bk.tube([(0.30, 0, 0.715, 0.044), (0.35, 0, 0.705, 0.028)])                                # head
    for sd in (-1, 1):
        balls += bk.tube([(0.06, sd * 0.11, 0.420, 0.055), (-0.24, sd * 0.07, 0.430, 0.040)])            # folded wings

    def look(c, n):
        s, tt, z = c
        if s > 0.18 and z > 0.46:
            cheek = 0.27 < s < 0.34 and 0.66 < z < 0.71 and abs(tt) > 0.022
            return WHITE if cheek or (0.27 < s < 0.33 and z < 0.68 and n[2] < -0.3) else BLACK   # chinstrap
        if s < -0.24 and (n[2] < 0.2 or z < 0.37):
            return WHITE                                            # under the tail
        if s > 0.05 and n[0] > 0.2 or n[2] < -0.4:
            return BREAST
        return BROWN

    body(B, balls, TRIS[t], look, 0.012)
    hull(B, [(-0.30, sd * 0.03, z) for sd in (-1, 1) for z in (0.36, 0.40)] + [(-0.36, 0, 0.395), (-0.355, 0, 0.37)], BLACK)  # tail
    hull(B, [(0.35, sd * 0.016, z) for sd in (-1, 1) for z in (0.690, 0.718)] + [(0.405, sd * 0.008, 0.698) for sd in (-1, 1)],
         BLACK)                                                                                            # bill
    mirror(lambda sd: limb(B, (-0.02, sd * 0.06, 0.26), (-0.01, sd * 0.065, 0.0), 0.010, BLACK, 0.008))     # legs
    mirror(lambda sd: hull(B, [(-0.03, sd * 0.065, 0.0), (-0.03, sd * 0.065, 0.008),
                               (0.06, sd * 0.03, 0.0), (0.06, sd * 0.10, 0.0), (0.06, sd * 0.065, 0.006)], BLACK))  # webbed feet
    if t == "hi":
        mirror(lambda sd: eye(B, (0.318, sd * 0.032, 0.730), 0.007))


# ---------------------------------------------------------------- snow duck ----
SNOW = (0.92, 0.95, 1.0)         # packed snow, faint blue


def snow_duck(P):
    """~15 cm long, ~9 cm tall duck pressed from snow: plump body, small upturned tail, round head, short flat bill."""
    B, t = P.B, tier(P)
    DROP["z"] = 0.014                                                                                  # flat base
    balls = bk.tube([(-0.045, 0, 0.044, 0.035), (0.02, 0, 0.044, 0.033)])                              # body
    balls += bk.tube([(-0.06, 0, 0.051, 0.016), (-0.078, 0, 0.069, 0.009)])                             # upturned tail
    balls += bk.ball((0.045, 0, 0.078), 0.024)                                                         # head
    body(B, balls, {"hi": 300, "md": 120, "lo": 40}[t], lambda c, n: SNOW, 0.005)
    hull(B, [(s, sd * w, z) for sd in (-1, 1) for s, w in ((0.060, 0.011), (0.086, 0.008)) for z in (0.068, 0.075)], SNOW)  # bill


KINDS = {"gopher": gopher, "magpie": magpie, "hare": hare, "goose": goose, "snow_duck": snow_duck}
# close-up camera per kind: eye, target (model frame, front -Y), lens
CLOSE = {"gopher": ((0.45, -0.55, 0.30), (0, -0.02, 0.06), 50), "magpie": ((0.55, -0.70, 0.40), (0, 0.04, 0.12), 50),
         "hare": ((0.80, -0.95, 0.50), (0, 0, 0.17), 50), "goose": ((1.6, -1.9, 1.1), (0, 0, 0.38), 50),
         "snow_duck": ((0.24, -0.30, 0.17), (0, -0.005, 0.045), 50)}


if __name__ == "__main__":
    import bpy
    pk.run(HERE, KINDS, None, family="animals", name="animals", pivots=("magpie",))  # origin under its legs, not mid-tail
    pk.show("hi")
    for o in bpy.context.scene.objects:
        o.location = (0, 0, 0)
    for kind in KINDS:
        for o in bpy.data.objects:
            o.hide_render = o.type == "MESH" and o.name not in (kind + "_hi", "ground")
        mk.render(os.path.join(HERE, "renders", f"{kind}.png"), CLOSE[kind], (640, 480))
