"""Parked cars: one model per kind, three LOD tiers, drawn by the viewer as tinted instances.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_vehicles/build_vehicles.py"

Writes models/_vehicles/<kind>.glb, <kind>_md.glb, <kind>_lo.glb, variants.json, vehicles.blend and
renders/overview.png (propkit, models/_tools/PROPS.md). Frame: +X right, +Y back, +Z up, origin on the
ground at the footprint centre, front -Y. The paint is the near-white `white` swatch, so the viewer's
per-instance colour (variants.json paints) tints it; glass, tyres and trim are dark enough to stay dark.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import propkit as pk  # noqa: E402
import propshapes as ps  # noqa: E402

ONE = ps.ONE
PAINT = ("white", ONE)
GLASS = ("glass_black", ONE)
TYRE = ("grey_dark", (0.5, 0.5, 0.5))
WELL = ("grey_dark", (0.3, 0.3, 0.3))         # wheel-well shadow
TRIM = ("grey_dark", ONE)                     # grille, rocker, diffuser, underside
HEAD = ("metal_light", ONE)                   # headlight lenses: silver, so a dark paint keeps them light
TAIL = ("white", (0.72, 0.07, 0.09))
HUB = ("metal_light", (0.85, 0.85, 0.85))

# Generic modern compact sedan (Civic / Corolla / Elantra class): 4.65 x 1.80 x 1.44 m,
# wheelbase 2.70 m, 205/55R16 tyres (0.63 m), ~0.15 m ground clearance.
W = 0.90                                      # half body width
R_WHEEL, X_TYRE = 0.32, 0.19                  # tyre radius; tyre width showing inside the body
AXLES = (-1.38, 1.32)                         # front, rear axle y (front overhang 0.95 m)
R_ARCH = 0.37
# Body stations front to back: (y, underside z, top z, width factor)
STATIONS = [(-2.325, 0.30, 0.66, 0.84),       # front bumper face
            (-2.15, 0.22, 0.80, 0.96),        # hood leading edge
            (-1.95, 0.18, 0.85, 1.0),
            (-0.95, 0.18, 0.97, 1.0),         # cowl: windscreen base
            (1.15, 0.18, 1.00, 1.0),          # C-pillar base
            (1.95, 0.18, 1.04, 1.0),          # trunk lid
            (2.20, 0.24, 1.01, 0.97),
            (2.325, 0.32, 0.90, 0.88)]        # rear bumper face
# Greenhouse: horizontal rings (z, y front, y back, half width): belt (sunk into the body), roof rail, roof
CABIN = [(0.95, -0.95, 1.70, 0.80), (1.39, -0.08, 0.90, 0.69), (1.44, 0.0, 0.80, 0.56)]


def section(y, zb, zt, wf, shoulder=0.78):
    """Body cross-section at y: underside, vertical lower side up to the shoulder, tumblehome to the top."""
    w, zs = W * wf, min(shoulder, zt - 0.1)
    return [(-w, y, zb), (w, y, zb), (w, y, zs), (0.94 * w, y, zt), (-0.94 * w, y, zt), (-w, y, zs)]


def rect(z, y0, y1, w):
    return [(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)]


def wheels(B, n, arch_n):
    """Tyres along X with a vertex on the ground, outer face just proud of the body side, dark arch behind.
    Tread quads wholly above the body underside are hidden inside the body: skipped."""
    z = [p[2] for p in ps.circle((0, 0, R_WHEEL), R_WHEEL, n, "x", -n / 4)]
    tyre = lambda k, i: TYRE if i < 0 or min(z[i], z[(i + 1) % n]) < 0.18 else None
    for s in (-1, 1):
        x0, x1 = sorted((s * (W + 0.008), s * (W + 0.008 - X_TYRE)))
        for yc in AXLES:
            ps.xcyl(B, yc, R_WHEEL, R_WHEEL, x0, x1, tyre, n, caps=(s < 0, s > 0), phase=-n / 4)
            arc = [p[1:] for p in ps.circle((0, yc, R_WHEEL), R_ARCH, 2 * arch_n, "x", 0)[:arch_n + 1]]
            pts = [(yc + R_ARCH, 0.18)] + arc + [(yc - R_ARCH, 0.18)]
            ps.face(B, [(s * (W + 0.003), y, z) for y, z in pts], WELL, (s, 0, 0))


def sedan(P):
    # lo: two-box body with a dark lower band (no underside: it sits on the ground), cabin box
    lo_body = lambda k, i: None if i == 0 else (TRIM if i in (1, 5) else PAINT)
    ps.solid(P.lo_only, [section(y, 0.0, zt, wf, shoulder=0.24) for y, zt, wf in
                         ((-2.325, 0.70, 0.86), (-0.95, 0.97, 1.0), (2.325, 0.98, 0.92))], lo_body, caps=(True, True))
    ps.solid(P.lo_only, [rect(0.95, -0.95, 1.70, 0.80), rect(1.42, -0.05, 0.85, 0.62)],
             lambda k, i: PAINT if i == -1 else GLASS)

    # md + hi: shaped body and cabin
    rings = [section(*s) for s in STATIONS]
    ps.solid(P.md, rings, lambda k, i: TRIM if i == 0 else PAINT, caps=(True, True))
    cabin = [rect(z, y0, y1, w) for z, y0, y1, w in CABIN]
    ps.solid(P.md, cabin, lambda k, i: PAINT if i == -1 or (k == 1 and i in (1, 3)) else GLASS)
    wheels(P.md_only, 8, 3)

    # hi: round wheels with hubs, lights, grille, pillars, mirrors, rockers
    wheels(P.hi, 10, 4)
    for s in (-1, 1):
        x0, x1 = sorted((s * W, s * (W + 0.018)))
        for yc in AXLES:
            ps.xcyl(P.hi, yc, R_WHEEL, 0.19, x0, x1, HUB, 10, caps=(s < 0, s > 0), phase=-2.5)
        ps.face(P.hi, [(s * (W + 0.003), y, z) for y, z in ((-1.0, 0.18), (0.94, 0.18), (0.94, 0.27), (-1.0, 0.27))],
                TRIM, (s, 0, 0))                                              # rocker
        ps.box(P.hi, *sorted((s * 0.78, s * 0.97)), -0.82, -0.66, 0.98, 1.10, PAINT, bottom=True)   # mirror
    a, b = cabin[0], cabin[1]
    # side windows: right u runs front to back, left back to front (u x v points out)
    for side, a_pillar, c_pillar in (((a[1], a[2], b[2], b[1]), (0.0, 0.07), (0.8, 1.0)),
                                     ((a[3], a[0], b[0], b[3]), (0.93, 1.0), (0.0, 0.2))):
        for u0, u1 in (a_pillar, c_pillar):
            ps.patch(P.hi, side, u0, u1, 0.0, 1.0, PAINT)
    n0, n1 = rings[0], rings[1]
    nose_top = [n0[4], n0[3], n1[3], n1[4]]                                   # u +x, v back: normal up-forward
    for u0, u1 in ((0.02, 0.36), (0.64, 0.98)):                        # slim lamps across the top of the nose
        ps.patch(P.hi, nose_top, u0, u1, 0.4, 0.95, HEAD)
    yf, yr = STATIONS[0][0] - 0.004, STATIONS[-1][0] + 0.004
    ps.face(P.hi, [(x, yf, z) for x, z in ((-0.38, 0.34), (0.38, 0.34), (0.38, 0.52), (-0.38, 0.52))], TRIM, (0, -1, 0))
    for x0, x1, z0, z1, look in ((-0.70, -0.40, 0.72, 0.84, TAIL), (0.40, 0.70, 0.72, 0.84, TAIL),
                                 (-0.40, 0.40, 0.78, 0.82, TAIL), (-0.60, 0.60, 0.34, 0.43, TRIM)):
        ps.face(P.hi, [(x0, yr, z0), (x1, yr, z0), (x1, yr, z1), (x0, yr, z1)], look, (0, 1, 0))


KINDS = {"sedan": sedan}
VARIANTS = [{"kind": "sedan", "weight": 30,
             "paints": ["#f2f2f2", "#1e1f22", "#a7aaad", "#5b5f63", "#24364f", "#8e1b1b"]}]

if __name__ == "__main__":
    pk.run(HERE, KINDS, VARIANTS)
