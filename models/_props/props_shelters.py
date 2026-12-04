"""Shelter kinds: pay_shelter (Lot 32 pay station) and bus_shelter (Calgary Transit glass shelter with its stop sign).
Frame as propkit (front -Y). The bus shelter keeps the footprint, colours and sign plate of the box shelter it replaces
in viewer/src/map/ground/dressing.ts (three.js z = Blender -y)."""

import propshapes as ps
from propparts import (BLACK, BLACK_DK, CONCRETE, CREAM, FRAME, PANE, POLE_GREY, RED, SH_FRAME, SH_FRIT, SH_GLASS,
                       YELLOW, back, front)
from props_poles import _pole_sign


def _xquad(x, y0, y1, z0, z1, s):
    """Quad in the plane x facing s * X, wound for ps.patch (u along y, v up)."""
    return [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)] if s > 0 else \
        [(x, y1, z0), (x, y0, z0), (x, y0, z1), (x, y1, z1)]


def _pad(P, x0, x1, y0, y1):
    """Concrete pad 3 cm proud of the ground (lo: just its top) that ties the separate posts together."""
    ps.face(P.lo_only, [(x0, y0, 0.02), (x1, y0, 0.02), (x1, y1, 0.02), (x0, y1, 0.02)], CONCRETE, (0, 0, 1))
    ps.box(P.md, x0, x1, y0, y1, 0, 0.03, CONCRETE)


def bus_shelter(P):
    """Calgary Transit bus shelter 3.8 x 1.7 x 2.56 m, open to the road (front): flat dark roof on four posts, glass back
    and end walls in framed bays with a bird-safe frit band, stop sign on its own pole 0.6 m beside the right end."""
    _pad(P, -2.0, 2.65, -0.9, 0.9)
    ps.box(P.lo, -1.9, 1.9, -0.85, 0.85, 2.44, 2.56, SH_FRAME, bottom=True)                 # roof
    glass_lo = lambda k, i: SH_GLASS if i in (0, 2) else None
    ps.box(P.lo_only, -1.76, 1.76, 0.675, 0.725, 0.02, 2.45, glass_lo)
    for s in (-1, 1):
        ps.box(P.lo_only, *sorted((s * 1.755, s * 1.805)), -0.5, 0.7, 0.02, 2.45, lambda k, i: SH_GLASS if i in (1, 3) else None)
    ps.box(P.lo_only, 2.37, 2.43, -0.345, -0.285, 0, 2.8, POLE_GREY)
    _pole_sign(P.lo, P.md_only, P.scratch, 2.4, -0.3, 6)
    _pole_sign(P.scratch, P.hi, P.hi, 2.4, -0.3, 10)
    # md + hi: posts, panes
    for x in (-1.8, 1.8):
        for y in (-0.75, 0.75):
            ps.box(P.md, x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0, 2.5, SH_FRAME)
    ps.box(P.md, -1.765, 1.765, 0.675, 0.725, 0.15, 2.35, SH_GLASS, bottom=True)
    for s in (-1, 1):
        ps.box(P.md, *sorted((s * 1.755, s * 1.805)), -0.5, 0.7, 0.155, 2.345, SH_GLASS, bottom=True)
    # hi: rails, mullions, fascia, frit bands
    for z0, z1 in ((0.1, 0.17), (2.33, 2.4)):
        ps.box(P.hi, -1.78, 1.78, 0.665, 0.735, z0, z1, SH_FRAME, bottom=True)
        for s in (-1, 1):
            ps.box(P.hi, *sorted((s * 1.745, s * 1.815)), -0.505, 0.705, z0 - 0.005, z1 + 0.005, SH_FRAME, bottom=True)
    ps.box(P.hi, -0.025, 0.025, 0.66, 0.74, 0.105, 2.395, SH_FRAME)                            # back mullion
    for s in (-1, 1):
        ps.box(P.hi, *sorted((s * 1.74, s * 1.82)), -0.53, -0.47, 0.09, 2.41, SH_FRAME)      # end-wall front edge
        for x, f in ((s * 1.805, s), (s * 1.755, -s)):
            ps.patch(P.hi, _xquad(x, -0.47, 0.665, 1.3, 1.4, f), 0, 1, 0, 1, SH_FRIT)
    for q in (front(-1.745, 1.745, 1.3, 1.4, 0.675), back(-1.745, 1.745, 1.3, 1.4, 0.725)):
        ps.patch(P.hi, q, 0, 1, 0, 1, SH_FRIT)
    ps.patch(P.hi, front(-1.9, 1.9, 2.44, 2.56, -0.85), 0, 1, 0.15, 0.85, BLACK)              # roof fascia band


ROOF_GLASS = ("white", (0.56, 0.72, 0.64))      # green-tinted roof glass (opaque: the props share one material)
BAYS = (-1.65, -0.55, 0.55, 1.65)


def _roof_z(y):
    """Curved roof: eave 2.35 m at both edges (y -1.25 front, 1.15 back), peak 2.55 m mid-depth."""
    return 2.35 + 0.2 * (1 - ((y + 0.05) / 1.2) ** 2)


def _roof(B, m):
    """Roof glass over x -2.45..2.45 in m - 1 curved strips, a top and an underside face each."""
    ys = [-1.25 + 2.4 * j / (m - 1) for j in range(m)]
    for y0, y1 in zip(ys, ys[1:]):
        z0, z1 = _roof_z(y0), _roof_z(y1)
        up = (0, -(z1 - z0), y1 - y0)
        for dz, s in ((0, 1), (-0.02, -1)):
            ps.face(B, [(-2.45, y0, z0 + dz), (2.45, y0, z0 + dz), (2.45, y1, z1 + dz), (-2.45, y1, z1 + dz)], ROOF_GLASS,
                    [s * c for c in up])


def pay_shelter(P):
    """Lot 32 pay station (Street View 2026, OSM way/1353419647 5.0 x 2.5 m): four-bay shelter open to the front, five
    grey posts a side, glass back and ends, gently curved green glass roof overhanging the front; a red pay machine in
    each bay; a concrete pad running on to the SW (-X) under the help phone (its own prop); four yellow bollards in
    front, the first by the phone. The 'PAY HERE' panel lettering is left out."""
    _pad(P, -3.9, 2.45, -1.3, 1.1)
    _roof(P.lo_only, 3)
    _roof(P.md_only, 5)
    _roof(P.hi, 9)
    xs = (-2.2, -1.1, 0.0, 1.1, 2.2)
    for x in xs:
        ps.face(P.lo_only, front(x - 0.04, x + 0.04, 0, 2.38, -0.79), FRAME, (0, -1, 0))
        for y in (-0.75, 0.85):
            ps.box(P.md if y < 0 else P.hi, x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0, 2.38, FRAME)   # md: front posts
        ps.tube(P.hi, [(y, _roof_z(y) - 0.03) for y in (-1.25, -0.65, -0.05, 0.55, 1.15)], 0.05, FRAME, x=x,
                caps=(True, True))                                                              # roof rib
    for y in (-1.25, 1.15):
        ps.box(P.hi, -2.45, 2.45, y - 0.03, y + 0.03, 2.31, 2.36, FRAME, bottom=True)          # eave beams
    ps.box(P.lo, -2.17, 2.17, 0.83, 0.87, 0.1, 2.3, lambda k, i: PANE if i in (0, 2) else None)   # back glass
    for x in (-2.2, 2.2):
        ps.box(P.lo, x - 0.02, x + 0.02, -0.72, 0.82, 0.1, 2.3, lambda k, i: PANE if i in (1, 3) else None)
    for x in BAYS:
        ps.box(P.lo_only, x - 0.18, x + 0.18, 0.45, 0.7, 0, 1.6, lambda k, i: RED if i == 0 or k == 1 else None)
        ps.box(P.md, x - 0.18, x + 0.18, 0.45, 0.7, 0, 1.6, RED)                                # pay machine
        q = front(x - 0.18, x + 0.18, 0, 1.6, 0.45)
        ps.patch(P.hi, q, 0.2, 0.8, 0.62, 0.82, CREAM)                                         # display panel
        ps.patch(P.hi, q, 0.3, 0.7, 0.45, 0.52, BLACK_DK)                                      # card slot
    for x in (-3.5, -1.65, 0.2, 2.05):
        ps.face(P.lo_only, front(x - 0.075, x + 0.075, 0, 1.05, -1.5), YELLOW, (0, -1, 0))
        ps.cyl(P.md_only, x, -1.5, [(0.075, 0), (0.075, 1.0), (0.04, 1.05)], YELLOW, n=6)
        ps.cyl(P.hi, x, -1.5, [(0.075, 0), (0.075, 0.99), (0.06, 1.03), (0.03, 1.05)], YELLOW, n=8)
