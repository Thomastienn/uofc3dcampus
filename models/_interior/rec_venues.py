"""Pool, running track, ice oval, gymnastics centre and wrestling room (build_rec.py).

Evidence: pool 50 m, 8 lanes, moveable bulkhead, usually two 25 m halves, deep and shallow ends
(active-living.ucalgary.ca/facilities/aquatic-centre); track 200 m, 6 lanes, around the opening over the
Jack Simpson gym (…/facilities/fitness-centres, KNB floor 2 plan); Olympic Oval 400 m long track, two
international rinks, running track around the ice (en.wikipedia.org/wiki/Olympic_Oval). Equipment positions
are generic. Frame: X across, Y the long axis, front = -Y.
"""

import math
import random


from build_places import bar, disc
from rec_lines import At, STEP, arc, curve, line, rect, ribbon, slab

MPP_KNB2 = 0.346021  # data/layout.json KNB/F02, m per plan point
# the opening in KNB/F02 room 260 (primitive KNB/F02/p112), plan points; centre = TRACK_AT in recProps.ts
VOID = [(354.5, 269.2), (250.9, 328.7), (231.0, 349.0), (275.8, 426.4), (303.0, 419.4), (406.6, 359.9),
        (426.8, 339.1), (382.7, 262.3)]
TRACK_AT = (329.0, 344.0)


def offset(poly, d, steps=3):
    """Closed outline `d` outside a convex counter-clockwise polygon, corners rounded."""
    out = []
    for i, p in enumerate(poly):
        a, b = poly[i - 1], poly[(i + 1) % len(poly)]
        t0 = math.atan2(-(p[0] - a[0]), p[1] - a[1])                    # outward normal angle of each edge
        t1 = math.atan2(-(b[0] - p[0]), b[1] - p[1])
        turn = (t1 - t0) % (2 * math.pi)
        out += [(p[0] + d * math.cos(t0 + turn * k / steps), p[1] + d * math.sin(t0 + turn * k / steps)) for k in range(steps + 1)]
    return out + out[:1]


def track(M):
    """Six-lane indoor track around the opening: rubber surface and white lane lines."""
    poly = [((x - TRACK_AT[0]) * MPP_KNB2, -(y - TRACK_AT[1]) * MPP_KNB2) for x, y in VOID]
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(poly, poly[1:] + poly[:1])) < 0:
        poly.reverse()
    ribbon(M, offset(poly, 0.3), offset(poly, 6.1), 0, 0.02, "track")
    for k in range(7):
        d = 0.45 + k * 0.915
        ribbon(M, offset(poly, d - 0.03), offset(poly, d + 0.03), 0.02, 0.02 + STEP, "white")


def pool(M):
    """50 m tank (18 x 50) in 25 m set-up: bulkhead across the middle, 8 lanes each side, deep half at +y."""
    for s, colour in ((-1, "water"), (1, "deep")):
        slab(M, 17.99, 24.99, 0.02, colour, 0, s * 12.5)
    for x in (-9.25, 9.25):                                                 # coping
        M.box(x - 0.25, x + 0.25, -25.5, 25.5, 0, 0.07, "tile", skip=("-z",))
    for y in (-25.25, 25.25):
        M.box(-8.99, 8.99, y - 0.25, y + 0.25, 0, 0.07, "tile", skip=("-z",))
    M.box(-8.98, 8.98, -0.5, 0.5, 0, 0.35, "tile", skip=("-z",))                 # moveable bulkhead
    lane = 18 / 8
    for i in range(8):
        x = -9 + (i + 0.5) * lane
        for e in (-1, 1):
            line(M, (x, e * 2.5), (x, e * 23), 0.02, "navy", 1, 0.25)       # bottom lines with their T ends
            for y in (2.5, 23):
                line(M, (x - 0.5, e * y), (x + 0.5, e * y), 0.02, "navy", 2, 0.25)
            for y in (25.2, 0.28):                                          # starting blocks: end wall and bulkhead
                base = 0.07 if y > 1 else 0.35
                M.box(x - 0.12, x + 0.12, e * y - 0.1, e * y + 0.1, base, base + 0.3, "steel", skip=("-z",))
                M.box(x - 0.28, x + 0.28, e * y - 0.2, e * y + 0.2, base + 0.28, base + 0.4, "blue")
    for i in range(1, 8):                                                   # lane ropes
        x = -9 + i * lane
        for e in (-1, 1):
            for k in range(10):
                y0, y1 = sorted((e * (0.5 + k * 2.45), e * (0.495 + (k + 1) * 2.45)))
                M.box(x - 0.06, x + 0.06, y0, y1, 0.02, 0.1, "red" if k in (0, 1, 8, 9) else ("yellow", "blue")[k % 2],
                      skip=("-z", "-y", "+y"))
    for y in (-20, 20):                                                     # backstroke flags
        for x in (-9.3, 9.3):
            bar(M, (x, y, 0.06), (x, y, 1.85), 0.07, "steel")
        bar(M, (-9.3, y, 1.8), (9.3, y, 1.8), 0.02, "white")
        for k in range(18):
            x = -8.5 + k
            M.box(x - 0.14, x + 0.14, y - 0.006, y + 0.006, 1.55, 1.795, ("red", "yellow")[k % 2])
    for x in (-9.15, 9.15):                                                 # ladders
        for y in (-18, -6, 6, 18):
            for dy in (-0.25, 0.25):
                bar(M, (x, y + dy, 0.06), (x, y + dy, 0.85), 0.05, "steel")
                bar(M, (x, y + dy, 0.83), (x - math.copysign(0.45, x), y + dy, 0.55), 0.05, "steel")
    for x in (-9.3,):                                                       # lifeguard chair
        for dx in (-0.15, 0.15):
            for dy in (-0.3, 0.3):
                bar(M, (x + dx, 11 + dy, 0.06), (x + dx, 11 + dy, 1.5), 0.06, "white")
        M.box(x - 0.22, x + 0.22, 10.65, 11.35, 1.45, 1.55, "red")


def stadium(straight, r, n=14):
    """Closed outline of a skating oval: straights along y, half circles of radius r at the ends."""
    h = straight / 2
    pts = arc(0, h, r, 0, math.pi, n) + arc(0, -h, r, math.pi, 2 * math.pi, n)
    return pts + pts[:1]


def rink(M, base):
    """International ice hockey rink, 30 across by 60 along y: low boards, lines, face-off circles, goals."""
    corner = lambda r: [p for cx, cy, a in ((6.5, 21.5, 0), (-6.5, 21.5, 1), (-6.5, -21.5, 2), (6.5, -21.5, 3))
                        for p in arc(cx, cy, r, a * math.pi / 2, (a + 1) * math.pi / 2, 4)]
    inner, outer = corner(8.4), corner(8.6)
    ribbon(M, inner + inner[:1], outer + outer[:1], base, base + 1.0, "white")
    for y, colour in ((0, "red"), (-8.7, "blue"), (8.7, "blue"), (-26, "red"), (26, "red")):
        w = 14.9 if abs(y) < 22 else 13.9
        line(M, (-w, y), (w, y), base, colour, 1, 0.3)
    for x, y in ((0, 0), (-7, -20), (7, -20), (-7, 20), (7, 20)):
        curve(M, x, y, 4.5, 0, 2 * math.pi, base, "blue" if not y else "red", 2, 0.15)
    for e in (-1, 1):
        g = e * 26
        for x in (-0.92, 0.92):
            bar(M, (x, g, base), (x, g, base + 1.22), 0.15, "red")
        bar(M, (-0.99, g, base + 1.2), (0.99, g, base + 1.2), 0.15, "red")


def oval(M, straight=104.0):
    """400 m long track (warm-up lane and two race lanes), two rinks in the infield, running track around."""
    out = stadium(straight, 33.5)
    ends = [arc(0, e * straight / 2, 33.5, a, a + math.pi, 14) for e, a in ((1, 0), (-1, math.pi))]
    ice = [(end[k], end[k + 1], end[13 - k], end[14 - k]) for end in ends for k in range(7)]
    for quad in ice + [(ends[0][-1], ends[1][0], ends[1][-1], ends[0][0])]:  # no n-gon: strips across both ends, one middle
        pts = [p for i, p in enumerate(quad) if all(math.dist(p, q) > 1e-4 for q in quad[:i])]
        M.face([(*p, 0.02) for p in pts], "ice", (0, 0, 1))
    ribbon(M, out, stadium(straight, 33.9), 0, 0.12, "dark")                # ice edge
    for r in (21, 25, 29):
        ribbon(M, stadium(straight, r - 0.15), stadium(straight, r + 0.15), 0.02, 0.026, "blue" if r == 21 else "black")
    ribbon(M, stadium(straight, 35), stadium(straight, 41), 0, 0.02, "track")
    for r in (35.2, 37.1, 39, 40.8):
        ribbon(M, stadium(straight, r - 0.1), stadium(straight, r + 0.1), 0.02, 0.026, "white")
    for y in (-30.8, 30.8):
        rink(At(M, 0, y), 0.02)


def mat_pad(M, x, y, w, d, colour, h=0.2):
    M.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0.02, 0.02 + h, colour, skip=("-z",))


def gymnastics(M):
    """KNB 92 gymnastics centre: sprung floor, vault, beams, bars, rings, pommel horse, trampoline, foam pit."""
    rnd = random.Random(7)
    slab(M, 19, 34.4, 0.02, "mat")
    mat_pad(M, -2.8, -10.4, 13, 13, "blue", 0.03)                           # floor exercise, 12 x 12 inside the line
    rect(M, -2.8, -10.4, 12, 12, 0.05, "white", 1, 0.1)
    mat_pad(M, 8.2, -5.5, 1.2, 21, "red", 0.02)                               # vault run, table, landing
    bar(M, (8.2, 5.8, 0.02), (8.2, 5.8, 1.1), 0.35, "steel_dk")
    M.box(7.72, 8.68, 5.25, 6.35, 1.08, 1.32, "orange")
    mat_pad(M, 8.2, 8.6, 2.2, 4.2, "blue", 0.35)
    for x in (2.0, 4.8):                                                    # balance beams
        M.box(x - 0.06, x + 0.06, -2, 3, 1.11, 1.27, "wood")
        for y in (-1.4, 2.4):
            bar(M, (x, y, 0.03), (x, y, 1.13), 0.12, "steel_dk")
            M.box(x - 0.45, x + 0.45, y - 0.05, y + 0.05, 0.02, 0.12, "dark")
        mat_pad(M, x, 0.5, 2.0, 6.4, "yellow", 0.12)
    mat_pad(M, -6.4, 1.5, 6, 4, "blue")                                     # pommel horse
    bar(M, (-6.5, 1.5, 0.2), (-6.5, 1.5, 0.9), 0.3, "steel_dk")
    M.box(-7.3, -5.7, 1.32, 1.68, 0.88, 1.15, "wood")
    for x in (-6.72, -6.28):
        for y in (1.38, 1.62):
            bar(M, (x, y, 1.13), (x, y, 1.28), 0.04, "white")
        bar(M, (x, 1.36, 1.27), (x, 1.64, 1.27), 0.045, "white")
    mat_pad(M, -6.4, 7, 6, 4, "blue")                                       # uneven bars
    for y, z in ((6.3, 2.5), (7.9, 1.7)):
        for x in (-7.7, -5.3):
            bar(M, (x, y, 0.2), (x, y, z), 0.09, "steel")
        bar(M, (-7.75, y, z), (-5.25, y, z), 0.05, "wood")
    mat_pad(M, -6.5, 13, 6, 4.4, "blue")                                    # parallel bars
    for x in (-6.75, -6.25):
        for y in (12.1, 13.9):
            bar(M, (x, y, 0.2), (x, y, 1.95), 0.08, "steel")
        bar(M, (x, 11.4, 1.95), (x, 14.6, 1.95), 0.055, "wood")
    mat_pad(M, 0, 12, 3.4, 8, "blue")                                       # high bar with guy wires
    for x in (-1.2, 1.2):
        bar(M, (x, 12, 0.2), (x, 12, 2.82), 0.09, "steel")
        for y in (9.2, 14.8):
            bar(M, (x, 12, 2.7), (x * 1.3, y, 0.2), 0.025, "dark")
    bar(M, (-1.25, 12, 2.8), (1.25, 12, 2.8), 0.04, "steel")
    mat_pad(M, 4, 8, 4, 4, "blue")                                          # rings
    for x in (2.6, 5.4):
        bar(M, (x, 8, 0.2), (x, 8, 3.3), 0.14, "dark")
    bar(M, (2.55, 8, 3.27), (5.45, 8, 3.27), 0.12, "dark")
    for x in (3.75, 4.25):
        bar(M, (x, 8, 1.95), (x, 8, 3.25), 0.03, "white")
        pts = [(x + 0.12 * math.cos(k * math.pi / 3), 8, 1.84 + 0.12 * math.sin(k * math.pi / 3)) for k in range(6)]
        for a, b in zip(pts, pts[1:] + pts[:1]):
            bar(M, a, b, 0.035, "wood")
    for x in (3.0, 8.0):                                                    # foam pit walls and cubes
        M.box(x - 0.15, x + 0.15, 11, 17, 0.02, 0.6, "blue", skip=("-z",))
    for y in (11.15, 16.85):
        M.box(3.16, 7.84, y - 0.15, y + 0.15, 0.02, 0.6, "blue", skip=("-z",))
    for i in range(7):
        for j in range(8):
            x, y, h = 3.5 + i * 0.67, 11.65 + j * 0.68, rnd.uniform(0.25, 0.5)
            M.box(x - 0.28, x + 0.28, y - 0.28, y + 0.28, 0.02, h, rnd.choice(("yellow", "green", "purple", "orange")), skip=("-z",))
    for y in (-15.5, -12.4):                                                # trampolines
        for x in (6.0, 7.4):
            for dy in (-1.1, 1.1):
                bar(M, (x - 0.6, y + dy, 0.02), (x - 0.6, y + dy, 0.85), 0.07, "steel")
        M.box(5.35, 7.45, y - 1.2, y + 1.2, 0.8, 0.9, "blue")
        M.box(5.6, 7.2, y - 0.95, y + 0.95, 0.895, 0.915, "black", skip=("-z",))


def wrestling(M):
    """KNA 13 wrestling room: two mats with their circles."""
    slab(M, 11, 21.6, 0.02, "mat")
    for y in (-5.3, 5.3):
        mat_pad(M, 0, y, 10, 10, "blue", 0.05)
        curve(M, 0, y, 4.5, 0, 2 * math.pi, 0.07, "yellow", 1, 0.3, n=24)
        curve(M, 0, y, 0.5, 0, 2 * math.pi, 0.07, "red", 2, 0.12, n=10)
