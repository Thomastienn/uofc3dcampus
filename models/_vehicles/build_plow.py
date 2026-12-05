"""Sidewalk plow for the winter paths (viewer life/winter/plow.ts), three LOD tiers (propkit family "vehicles"):

    sidewalk_plow   compact four-wheel municipal tractor, glass cab, front blade, amber beacon

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_vehicles/build_plow.py"

Writes models/_vehicles/sidewalk_plow.glb, _md, _lo, plow.blend and renders/plow.png, a side build that leaves
variants.json alone (the parked cars never pick it). Frame as the cars: +X right, +Y back, +Z up, front -Y, origin
on the ground at the footprint centre. A fixed orange livery (the viewer does not tint it), no makes or lettering.
About 3.0 x 1.5 (blade) x 2.1 m: the class of tractor cities run on sidewalks and pathways.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "_tools"), HERE]
import propkit as pk  # noqa: E402
import propshapes as ps  # noqa: E402
import carkit as ck  # noqa: E402
import carparts as cp  # noqa: E402

ORANGE = ("white", (0.95, 0.42, 0.06))
STEEL = ("metal_light", ps.ONE)

# Body: engine hood in front of the cab, short rear deck; big lugged tyres; tall boxy glass cab.
PLOW = dict(
    W=0.52, r=0.34, tw=0.22, axles=(-0.62, 0.78), shoulder=0.80, arch=0.38, out=0.04, paint=ORANGE,
    body=[(-1.05, 0.38, 0.78, 0.86), (-0.95, 0.32, 0.92, 1.0), (1.32, 0.32, 0.92, 1.0), (1.42, 0.38, 0.84, 0.92)],
    cabin=[(0.90, -0.42, 0.95, 0.50), (2.0, -0.36, 0.90, 0.47)],
    head=(0.66, 0.76, 0.20, 0.40), grille=(0.42, 0.60, 0.30), tail=(0.62, 0.72, 0.32, 0.46),
    pillars=((0.0, 0.05), (0.95, 1.0)))
BLADE = (-0.78, 0.78, -1.58, -1.48, 0.03, 0.56)   # x0, x1, y0, y1, z0, z1: wider than the tractor


def sidewalk_plow(P):
    S = PLOW
    x0, x1, y0, y1, z0, z1 = BLADE
    # lo: hood sloping up to a cab that runs to the back
    lo = dict(S, body=[(-1.05, 0.0, 0.92, 1.0), (-0.42, 0.0, 2.0, 0.95), (1.42, 0.0, 2.0, 0.95)],
              lo_ys=(-1.05, -0.42, 1.42), lo_glass=(1,), band=0.25)
    lo.pop("cabin")
    ck.lo_block(P.lo_only, lo)
    ps.box(P.lo_only, x0, x1, y0, y1, z0, z1, ORANGE)
    ck.car(P, S, lo=False)
    ps.box(P.md, x0, x1, y0, y1, z0, z1, ORANGE, bottom=True)                              # blade
    ps.box(P.hi, x0 - 0.01, x1 + 0.01, y0 - 0.01, y1 + 0.01, 0.0, 0.07, STEEL)              # cutting edge
    for x in (-0.34, 0.26):                                                               # push arms
        ps.box(P.md, x, x + 0.08, y1, -1.02, 0.26, 0.38, ck.TRIM)
    ps.box(P.hi, -0.30, 0.30, y1, -1.30, 0.40, 0.50, ck.TRIM)                              # lift frame
    cp.beacon(P.hi, 0.0, 0.25, 2.0)
    ps.box(P.md_only, -0.09, 0.09, 0.16, 0.34, 1.99, 2.12, ck.AMBER)
    ps.box(P.hi, -0.40, 0.40, 1.02, 1.40, 0.92, 1.02, ck.TRIM)                              # rear deck grille


if __name__ == "__main__":
    pk.run(HERE, {"sidewalk_plow": sidewalk_plow}, None, family="vehicles", name="plow")
