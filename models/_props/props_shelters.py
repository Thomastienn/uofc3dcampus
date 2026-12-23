"""Shelter kinds: pay_shelter (Lot 32 pay station) and bus_shelter (Calgary Transit glass shelter with its stop sign).
Frame as propkit (front -Y). The bus shelter keeps the footprint, origin and sign plate viewer/src/map/ground/dressing.ts,
stopSigns.ts and placing.ts count on (three.js z = Blender -y)."""

import propshapes as ps
from lettering import letters
from propparts import (BLACK, BLACK_DK, CONCRETE, FRAME, PANE, POLE_GREY, RED, SH_FRAME, SH_GLASS, SH_LINE, SH_SHEEN,
                       TRANSIT_BLUE, WHITE, YELLOW, disc, front, smooth)
from props_poles import _pole_sign


def _pad(P, x0, x1, y0, y1):
    """Concrete pad 3 cm proud of the ground (lo: just its top) that ties the separate posts together."""
    ps.face(P.lo_only, [(x0, y0, 0.02), (x1, y0, 0.02), (x1, y1, 0.02), (x0, y1, 0.02)], CONCRETE, (0, 0, 1))
    ps.box(P.md, x0, x1, y0, y1, 0, 0.03, CONCRETE)


def _vault(B, z, x0, x1, y0, y1, m, look, th=0.02):
    """Curved roof sheet over x0..x1 in m - 1 strips following z(y): a top and an underside face each, and its two end edges."""
    ys = [y0 + (y1 - y0) * j / (m - 1) for j in range(m)]
    for a, b in zip(ys, ys[1:]):
        za, zb = z(a), z(b)
        up = (0, -(zb - za), b - a)
        for dz, s in ((0, 1), (-th, -1)):
            ps.face(B, [(x0, a, za + dz), (x1, a, za + dz), (x1, b, zb + dz), (x0, b, zb + dz)], look, [s * c for c in up])


def _arc_z(y):
    """Bus shelter roof: eaves 2.38 m at y = +-0.85, crown 2.54 m."""
    return 2.38 + 0.16 * (1 - (y / 0.85) ** 2)


# panes of the bus shelter: (a, b) = foot corners in plan; back in two bays, two ends, and the left half of the front
BACK_PANES = (((-1.74, 0.72), (-0.03, 0.72)), ((0.03, 0.72), (1.74, 0.72)))
CLEAR_PANES = (((-1.8, -0.69), (-1.8, 0.69)), ((1.8, -0.69), (1.8, 0.69)), ((-1.74, -0.75), (-0.1, -0.75)))


def _pane(P, a, b, clear, z0=0.16, z1=2.28):
    """One glass pane, both sides. The props share one opaque material: the back is a pale green sheet with slanted
    reflections; a clear pane is open, drawn by its cut edge and glints, so the bench shows through. Both
    carry the dark blue line at waist height."""
    ln = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5
    n = ((b[1] - a[1]) / ln, -(b[0] - a[0]) / ln, 0)

    def quad(B, pts, o, look):
        """(u metres along the pane, z) corners, o metres off its middle on each side."""
        for s in (1, -1):
            ps.face(B, [(a[0] + (b[0] - a[0]) * u / ln + s * o * n[0], a[1] + (b[1] - a[1]) * u / ln + s * o * n[1], z) for u, z in pts],
                    look, [s * c for c in n])
    rect = lambda u0, u1, za, zb: [(u0, za), (u1, za), (u1, zb), (u0, zb)]
    slant = lambda u, w, za, zb: [(u, za), (u + w, za), (u + w + 0.3 * (zb - za), zb), (u + 0.3 * (zb - za), zb)]
    if clear:
        for q in (rect(0, 0.03, z0, z1), rect(ln - 0.03, ln, z0, z1)):
            quad(P.hi, q, 0.004, SH_GLASS)
        for u, w, za, zb in ((0.2, 0.03, 1.65, 2.15), (0.27, 0.012, 1.55, 2.15), (0.75, 0.02, 0.35, 0.75)):
            quad(P.hi, slant(u, w, za, zb), 0.003, SH_SHEEN)
    else:
        quad(P.md, rect(0, ln, z0, z1), 0.004, SH_GLASS)
        for u, w in ((0.25, 0.3), (0.63, 0.07)):
            quad(P.md, slant(u, w, z0, z1), 0.008, SH_SHEEN)
    quad(P.hi, rect(0, ln, 1.04, 1.065), 0.012, SH_LINE)


def _route_map(P, x0, x1, z0, z1, y):
    """Calgary Transit route information case on the back glass, facing the road: dark frame, white sheet, red Calgary
    Transit block, title, a schematic route in red and blue and a timetable grid."""
    ps.box(P.md, x0, x1, y - 0.03, y, z0, z1, BLACK, bottom=True)
    q = front(x0, x1, z0, z1, y - 0.03)
    ps.patch(P.md, q, 0.05, 0.95, 0.035, 0.965, WHITE)
    ps.patch(P.hi, q, 0.09, 0.91, 0.85, 0.94, RED, off=0.007)
    w, h = x1 - x0, z1 - z0
    letters(P.hi, "Calgary Transit", ((x0 + x1) / 2, y - 0.041, z0 + 0.875 * h), 0.032, max_w=0.72 * w)
    for u0, u1, v0, v1, look in ((0.1, 0.6, 0.79, 0.815, BLACK), (0.2, 0.23, 0.45, 0.7, RED), (0.2, 0.62, 0.68, 0.705, RED),
                                 (0.6, 0.63, 0.45, 0.7, RED), (0.3, 0.8, 0.55, 0.575, TRANSIT_BLUE), (0.78, 0.81, 0.45, 0.73, TRANSIT_BLUE),
                                 (0.1, 0.5, 0.35, 0.385, RED), (0.52, 0.9, 0.35, 0.385, TRANSIT_BLUE)):
        ps.patch(P.hi, q, u0, u1, v0, v1, look, off=0.007)
    for k in range(6):
        ps.patch(P.hi, q, 0.1, 0.9, 0.09 + 0.04 * k, 0.1 + 0.04 * k, POLE_GREY, off=0.007)
    for u, v in ((0.215, 0.45), (0.415, 0.69), (0.615, 0.45), (0.795, 0.73)):
        disc(P.hi, (x0 + u * w, y - 0.042, z0 + v * h), 0.014, 6, BLACK)


def bus_shelter(P):
    """Calgary Transit bus shelter, 3.8 x 1.7 m and 2.54 m tall (Street View Jul 2026, campus bus terminal): square aluminium
    posts, pale-green glass on the back, both ends and the left half of the road side, a low vaulted glass roof, a
    route map case on the back glass; stop sign on its own pole 0.6 m beside the right end."""
    _pad(P, -2.0, 2.65, -0.9, 0.9)
    _vault(P.lo_only, _arc_z, -1.9, 1.9, -0.85, 0.85, 3, SH_GLASS)
    with smooth(P.md):
        _vault(P.md_only, _arc_z, -1.9, 1.9, -0.85, 0.85, 5, SH_GLASS)
        _vault(P.hi, _arc_z, -1.9, 1.9, -0.85, 0.85, 9, SH_GLASS)
    ps.box(P.lo_only, -1.76, 1.76, 0.7, 0.74, 0.02, 2.4, lambda k, i: SH_GLASS if i in (0, 2) else None)
    for s in (-1, 1):
        ps.box(P.lo_only, *sorted((s * 1.78, s * 1.82)), -0.7, 0.7, 0.02, 2.4, lambda k, i: SH_GLASS if i in (1, 3) else None)
    ps.box(P.lo_only, 2.37, 2.43, -0.345, -0.285, 0, 2.8, POLE_GREY)
    _pole_sign(P.lo, P.md_only, P.scratch, 2.4, -0.3, 6)
    _pole_sign(P.scratch, P.hi, P.hi, 2.4, -0.3, 10)
    for x in (-1.8, 1.8):
        for y in (-0.75, 0.72):
            ps.box(P.md, x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0, _arc_z(y) - 0.02, SH_FRAME)
            ps.box(P.hi, x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0.03, 0.045, SH_FRAME)       # foot plates
    for y in (-0.82, 0.82):                                                                   # eave beams
        ps.box(P.md, -1.9, 1.9, y - 0.035, y + 0.035, 2.29, 2.375, SH_FRAME, bottom=True)
    for x in (-1.85, 0.0, 1.85):                                                              # roof ribs under the glass
        ps.tube(P.hi, [(y, _arc_z(y) - 0.045) for y in (-0.8, -0.4, 0.0, 0.4, 0.8)], 0.05, SH_FRAME, x=x, caps=(True, True))
    for x in (-1.9, -0.0, 1.9):                                                               # bars over the glass joints
        for a, b in zip((-0.85, -0.425, 0, 0.425), (-0.425, 0, 0.425, 0.85)):
            ps.face(P.hi, [(x - 0.03, a, _arc_z(a) + 0.006), (x + 0.03, a, _arc_z(a) + 0.006), (x + 0.03, b, _arc_z(b) + 0.006),
                           (x - 0.03, b, _arc_z(b) + 0.006)], SH_FRAME, (0, 0, 1))
    for a, b in BACK_PANES + CLEAR_PANES:
        _pane(P, a, b, (a, b) in CLEAR_PANES)
        x0, x1, y0, y1 = min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1])
        for z0, z1 in ((0.1, 0.16), (2.28, 2.33)):
            ps.box(P.hi, x0 - 0.02, x1 + 0.02, y0 - 0.02, y1 + 0.02, z0, z1, SH_FRAME, bottom=True)   # rails
    ps.box(P.md, -0.03, 0.03, 0.69, 0.75, 0.03, 2.36, SH_FRAME)                                # back mullion
    ps.box(P.md, -0.1, -0.04, -0.78, -0.72, 0.03, 2.36, SH_FRAME)                              # jamb of the opening
    _route_map(P, 0.75, 1.35, 1.0, 1.9, 0.7)


ROOF_GLASS = ("white", (0.42, 0.58, 0.51))      # green-tinted roof glass (opaque: the props share one material)
PAY_RED = ("white", (0.86, 0.20, 0.12))         # pay machines
PAY_FACE = ("white", (0.80, 0.80, 0.77))
BOOT = ("white", (0.12, 0.16, 0.36))            # dark blue post feet
BAYS = (-1.65, -0.55, 0.55, 1.65)


def _roof_z(y):
    """Barrel roof: eave 2.3 m at both edges (y -1.25 front, 1.15 back), crown 2.62 m mid-depth."""
    return 2.3 + 0.32 * (1 - ((y + 0.05) / 1.2) ** 2)


def _pay_machine(P, x):
    """Red ticket machine 0.36 x 0.26 x 1.6 m: pale face plate with screen, keypad, card slot and ticket tray, blue P corner."""
    ps.box(P.lo_only, x - 0.18, x + 0.18, 0.45, 0.7, 0, 1.6, lambda k, i: PAY_RED if i == 0 or k == 1 else None)
    ps.solid(P.md, [[(x - 0.18, 0.45, 0.03), (x + 0.18, 0.45, 0.03), (x + 0.18, 0.7, 0.03), (x - 0.18, 0.7, 0.03)],
                    [(x - 0.18, 0.45, 1.56), (x + 0.18, 0.45, 1.56), (x + 0.18, 0.7, 1.62), (x - 0.18, 0.7, 1.62)]], PAY_RED)
    q = front(x - 0.18, x + 0.18, 0, 1.6, 0.45)
    ps.patch(P.md, q, 0.3, 0.92, 0.58, 0.9, PAY_FACE)
    ps.patch(P.hi, q, 0.02, 0.26, 0.88, 0.965, TRANSIT_BLUE)
    letters(P.hi, "P", (x - 0.13, 0.441, 1.44), 0.075)
    for u0, u1, v0, v1, look in ((0.38, 0.72, 0.8, 0.87, BLACK_DK), (0.4, 0.62, 0.68, 0.76, BLACK), (0.7, 0.86, 0.72, 0.78, BLACK_DK),
                                 (0.42, 0.8, 0.61, 0.64, BLACK_DK)):
        ps.patch(P.hi, q, u0, u1, v0, v1, look, off=0.008)
    for r in range(3):
        for c in range(3):
            ps.patch(P.hi, q, 0.42 + 0.065 * c, 0.46 + 0.065 * c, 0.69 + 0.022 * r, 0.703 + 0.022 * r, PAY_FACE, off=0.011)
    disc(P.hi, (x + 0.1, 0.442, 1.34), 0.014, 8, YELLOW)


def pay_shelter(P):
    """Lot 32 pay station (Street View Jul 2026, OSM way/1353419647 5.0 x 2.5 m): four-bay shelter with grey posts in dark blue
    feet, clear glass behind, at the ends and in the two outer front bays, a barrel roof of green glass between silver bands,
    PAY HERE in red on the back glass, a red pay machine in each bay; a concrete pad running on to the SW (-X) under the
    help phone (its own prop); four yellow bollards in front, the first by the phone."""
    _pad(P, -3.9, 2.45, -1.3, 1.1)
    _vault(P.lo_only, _roof_z, -2.45, 2.45, -1.25, 1.15, 3, ROOF_GLASS)
    with smooth(P.md):
        _vault(P.md_only, _roof_z, -2.45, 2.45, -1.25, 1.15, 5, ROOF_GLASS)
        _vault(P.hi, _roof_z, -2.45, 2.45, -1.25, 1.15, 9, ROOF_GLASS)
    ys = [-1.25 + 0.3 * j for j in range(9)]
    for x in (-2.2, -1.1, 0.0, 1.1, 2.2):
        ps.face(P.lo_only, front(x - 0.04, x + 0.04, 0, 2.38, -0.79), FRAME, (0, -1, 0))
        for y in (-0.75, 0.85):
            B = P.md_only if y < 0 else P.scratch
            ps.box(B, x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0, 2.38, FRAME)              # md: front posts
            with smooth(P.hi, angle=60):
                ps.cyl(P.hi, x, y, [(0.045, 0.03), (0.045, _roof_z(y) - 0.02)], SH_FRAME, n=7, caps=(False, False))
                ps.cyl(P.hi, x, y, [(0.055, 0.03), (0.055, 0.2)], BOOT, n=7, caps=(False, False))
        with smooth(P.hi):
            for a, b in zip(ys, ys[1:]):                                                         # silver band over the glass
                ps.face(P.hi, [(x - 0.06, a, _roof_z(a) + 0.008), (x + 0.06, a, _roof_z(a) + 0.008), (x + 0.06, b, _roof_z(b) + 0.008),
                               (x - 0.06, b, _roof_z(b) + 0.008)], SH_FRAME, (0, 0, 1))
    for y in (-1.24, 1.14):
        ps.box(P.md, -2.47, 2.47, y - 0.03, y + 0.03, 2.24, 2.31, SH_FRAME, bottom=True)       # eave beams
    ps.box(P.hi, -2.25, 2.25, -0.79, -0.71, 2.2, 2.27, SH_FRAME, bottom=True)                   # head rail on the front posts
    ps.box(P.lo_only, -2.17, 2.17, 0.83, 0.87, 0.1, 2.3, lambda k, i: PANE if i in (0, 2) else None)
    for x in (-2.2, 2.2):
        ps.box(P.lo_only, x - 0.02, x + 0.02, -0.72, 0.82, 0.1, 2.3, lambda k, i: PANE if i in (1, 3) else None)
        _pane(P, (x, -0.7), (x, 0.8), True, z1=2.2)
        for z in (0.12, 2.2):
            ps.box(P.hi, x - 0.02, x + 0.02, -0.7, 0.8, z, z + 0.04, SH_FRAME, bottom=True)
    for x in BAYS:
        _pane(P, (x - 0.5, 0.85), (x + 0.5, 0.85), False, z1=2.2)
        if x != BAYS[1]:                                                                       # three signs seen, four bays
            letters(P.hi, "PAY HERE", (x, 0.836, 1.95), 0.13, max_w=0.8, tint=PAY_RED[1], weight=0.01)
        _pay_machine(P, x)
    for x in (BAYS[0], BAYS[-1]):
        _pane(P, (x - 0.5, -0.75), (x + 0.5, -0.75), True, z1=2.2)
        ps.box(P.hi, x - 0.51, x + 0.51, -0.775, -0.725, 0.1, 0.22, SH_FRAME, bottom=True)      # kick rail
    ps.patch(P.hi, front(0.95, 1.2, 1.62, 1.88, 0.83), 0, 1, 0, 1, WHITE)                       # notice on the glass
    for x in (-3.5, -1.65, 0.2, 2.05):
        ps.face(P.lo_only, front(x - 0.075, x + 0.075, 0, 1.05, -1.5), YELLOW, (0, -1, 0))
        with smooth(P.md, angle=65):
            ps.cyl(P.md_only, x, -1.5, [(0.075, 0), (0.075, 1.0), (0.04, 1.05)], YELLOW, n=5, caps=(False, True))
            ps.cyl(P.hi, x, -1.5, [(0.075, 0), (0.075, 0.99), (0.06, 1.03), (0.03, 1.05)], YELLOW, n=8)
