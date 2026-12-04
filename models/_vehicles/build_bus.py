"""Calgary Transit 12 m low-floor city bus for the moving traffic (viewer life/movers/buses.ts), three LOD tiers.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_vehicles/build_bus.py"

Writes models/_vehicles/city_bus.glb, city_bus_md.glb, city_bus_lo.glb, bus.blend and renders/bus.png (propkit,
models/_tools/PROPS.md). Not in variants.json, so parked cars and car traffic never pick it. Frame as the cars:
+X right, +Y back, +Z up, front -Y, origin on the ground at the footprint centre; doors on the right (+X), the kerb.
Livery: a generic Calgary Transit look, white with a red band; no logos, fleet numbers, route signs or ads.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "_tools"), HERE]
import propkit as pk  # noqa: E402
import propshapes as ps  # noqa: E402
import carkit as ck  # noqa: E402

RED = ("white", (0.85, 0.07, 0.19))           # Calgary Transit red, as the CTrain (models/_transit)
ROOF = ("grey_mid", ps.ONE)

# 40 ft low-floor class (New Flyer Xcelsior XD40 / Nova LFS, most of Calgary Transit's fleet): 12.2 x 2.59 x 3.2 m,
# wheelbase 7.1 m, 305/70R22.5 tyres.
BUS = dict(
    W=1.29, r=0.50, tw=0.30, axles=(-3.75, 3.35), shoulder=2.92, arch=0.58,
    body=[(-6.10, 0.40, 2.85, 0.97), (-5.92, 0.32, 3.00, 1.0), (5.92, 0.32, 3.00, 1.0), (6.10, 0.40, 2.95, 0.97)],
    head=(0.48, 0.68, 0.78, 1.16), tail=(0.95, 1.35, 0.98, 1.18), plate=(0.45, 0.70, 0.40),
    lo_ys=(-6.10, 6.10))
DOORS = ((-5.80, -4.70), (0.55, 1.75))        # front and rear door, right side only
BAND = (0.75, 0.97)                           # red band, z
PANES = (1.30, 2.55)                          # side window band, z


def minus(y0, y1, holes):
    """[y0, y1] with the hole intervals cut out."""
    out = [(y0, y1)]
    for h0, h1 in holes:
        out = [p for a, b in out for p in ((a, min(b, h0)), (max(a, h1), b)) if p[1] - p[0] > 0.05]
    return out


def side(B, s, y0, y1, z0, z1, look, off=0.004):
    x = s * (BUS["W"] + off)
    ps.face(B, [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], look, (s, 0, 0))


def city_bus(P):
    S, R = BUS, BUS["arch"]
    ck.lo_block(P.lo_only, S)
    ck.body(P.md, S)
    arches = [(a - R, a + R) for a in S["axles"]]
    for s in (-1, 1):
        doors = DOORS if s > 0 else ()
        for a, b in minus(-5.92, 5.92, arches + list(doors)):        # red band, round the arches and doors
            side(P.md, s, a, b, *BAND, RED)
        for a, b in minus(-5.85 if s < 0 else -4.55, 5.20, doors):   # window panes, white pillars between
            n = max(1, round((b - a) / 1.45))
            for k in range(n):
                side(P.md, s, a + k * (b - a) / n + 0.06, a + (k + 1) * (b - a) / n - 0.06, *PANES, ck.GLASS)
        for a, b in doors:
            if s > 0:
                side(P.md, s, a, b, 0.36, 2.62, ck.GLASS)
    ck.wheels(P.md_only, S, 8, 3, hub=False)
    ck.wheels(P.hi, S, 12, 5)
    ck.lamps(P.hi, S)
    yf, yr = -6.104, 6.104
    ps.face(P.md, [(-1.15, yf, 1.02), (1.15, yf, 1.02), (1.15, yf, 2.55), (-1.15, yf, 2.55)], ck.GLASS, (0, -1, 0))
    ps.face(P.hi, [(-1.0, yf, 2.60), (1.0, yf, 2.60), (1.0, yf, 2.78), (-1.0, yf, 2.78)], ck.TRIM, (0, -1, 0))  # blank sign
    ps.face(P.md, [(-1.24, yf, 0.75), (1.24, yf, 0.75), (1.24, yf, 0.97), (-1.24, yf, 0.97)], RED, (0, -1, 0))
    ps.face(P.hi, [(-0.85, yr, 2.05), (0.85, yr, 2.05), (0.85, yr, 2.60), (-0.85, yr, 2.60)], ck.GLASS, (0, 1, 0))
    ps.face(P.hi, [(-1.24, yr, 1.45), (1.24, yr, 1.45), (1.24, yr, 1.62), (-1.24, yr, 1.62)], RED, (0, 1, 0))
    ps.box(P.md, -0.95, 0.95, 2.40, 5.20, 2.98, 3.24, ROOF)                                  # roof HVAC pod
    for s in (-1, 1):                                                                        # mirrors on arms
        ps.box(P.hi, *sorted((s * 1.05, s * 1.36)), -6.26, -6.06, 2.00, 2.06, ck.TRIM)
        ps.box(P.hi, *sorted((s * 1.30, s * 1.42)), -6.32, -6.20, 1.62, 2.08, ck.TRIM, bottom=True)


if __name__ == "__main__":
    pk.run(HERE, {"city_bus": city_bus}, None, family="vehicles", name="bus")
