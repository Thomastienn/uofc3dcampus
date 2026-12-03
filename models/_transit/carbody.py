"""C-Train car geometry shared by every kind (build_ctrain.py): lofted carbody with livery bands, cab ends,
articulation, window and door patches, trucks, pantograph. A kind is a Car spec plus livery functions.

Frame: +X along the car, +Y across, +Z up, metres, origin at the car centre on top of rail (z = 0).
The car is mirror-symmetric in X except the pantograph (on the +X half). Nothing reaches past the
coupler faces at +-L/2, so the viewer can butt cars end to end by bounding-box length.
"""

import math

import propshapes as ps

ONE = ps.ONE
GLASS = ("glass_black", ONE)
SEAM = ("grey_dark", (0.45, 0.45, 0.45))     # door gaps, bellows, underframe
TRUCK = ("grey_dark", (0.6, 0.6, 0.6))
WHEEL = ("grey_dark", (0.42, 0.42, 0.42))
STEEL = ("metal_light", (0.8, 0.8, 0.8))
ROOFBOX = ("grey_mid", ONE)
GRILLE = ("grey_dark", (0.8, 0.8, 0.8))
LAMP = ("metal_light", ONE)

ZB = 0.55            # carbody underside above top of rail (skirt bottom), datasheet drawings
EAVE = 3.10          # top of the vertical side
GAUGE = 1.435
WHEELBASE = 1.8      # power and centre trucks, Siemens datasheets
R_WHEEL = 0.36       # 720 mm new wheel
ART = 0.30           # half length of the articulation (bellows) gap
OFF = 0.004          # patch lift over a face (no coplanar faces)

# Edge band names of the full section, bottom to roof edge (one per profile segment); then the flat roof.
BANDS = ("tuck", "skirt", "red", "belt", "win", "upper", "shoulder", "roofside")
LO_BANDS = ("skirt", "red", "belt", "win", "upper", "roofside")


class Car:
    """Dimensions of one car type. Positions along X are from the car centre (articulation) on one half."""

    def __init__(self, **kw):
        self.__dict__.update(kw)
        self.W = self.width / 2

    def wave(self, x):
        """(skirt top z, red band top z) at |x|: the livery 'wave' rolls once along each half."""
        a = 2 * math.pi * x / self.H
        return self.skirt_z + self.skirt_amp * math.sin(a + 0.6), self.red_z + self.red_amp * math.sin(a)

    def nose(self, x):
        """(width scale, roof drop, rake fraction t) at |x|; 1, 0, 0 behind the cab nose."""
        d = self.H - x
        if d >= self.nose_d[0][0]:
            return 1.0, 0.0, 0.0
        for (d0, s0, r0), (d1, s1, r1) in zip(self.nose_d, self.nose_d[1:]):
            if d1 <= d <= d0:
                f = (d0 - d) / (d0 - d1)
                return s0 + f * (s1 - s0), r0 + f * (r1 - r0), 1 - d / self.nose_d[0][0]
        return self.nose_d[-1][1], self.nose_d[-1][2], 1.0


def profile(car, x, lo=False):
    """Half section at |x| as (|y|, z), bottom to the flat-roof edge."""
    W = car.W
    if lo:
        return [(W - 0.08, ZB), (W, car.skirt_z), (W, car.red_z), (W, car.sill), (W, car.head), (W, EAVE), (W - 0.36, car.roof)]
    skirt, red = car.wave(x)
    return [(W - 0.10, ZB), (W, ZB + 0.10), (W, skirt), (W, red), (W, car.sill), (W, car.head), (W, EAVE),
            (W - 0.12, car.roof - 0.12), (W - 0.40, car.roof)]


def ring(car, x, sign, inset=False, lo=False):
    """Closed loop at x = sign * |x|: right side (-y) bottom to top, then left side top to bottom."""
    pts = profile(car, x, lo)
    s, drop, t = car.nose(x)
    out = []
    for y, z in pts:
        if inset:                                  # bellows: narrower and lower than the body
            y, z = 0.93 * y, min(max(z, ZB + 0.12), car.roof - 0.10)
        if drop and z > car.head:
            z -= drop * (z - car.head) / (car.roof - car.head)
        rake = t * car.rake * max(0.0, z - 1.3) / (car.roof - 1.3)
        out.append((sign * (x - rake), -y * s, z))
    return out + [(px, -py, pz) for px, py, pz in reversed(out)]


def stations(car, lo=False):
    """Sorted (x, inset) for the whole car, -H .. +H."""
    if lo:
        half = [(car.H - car.nose_d[0][0], False), (car.H, False)]
    else:
        n = max(2, round(car.H - car.nose_d[0][0]))
        xs = {ART + (car.H - car.nose_d[0][0] - ART) * k / n for k in range(n + 1)}
        xs = {round(x, 4) for x in xs | {car.cab_x} | {car.H - d for d, _, _ in car.nose_d}}
        half = [(ART - 0.02, True)] + [(x, False) for x in sorted(xs)]
    return [(-x, i) for x, i in reversed(half)] + half


def body(B, car, side, front, lo=False):
    """Lofted carbody, both cab fronts as horizontal strips. side(xm, band) / front(band) -> look."""
    st = stations(car, lo)
    rings = [ring(car, abs(x), 1 if x > 0 else -1, i, lo) for x, i in st]
    bands = LO_BANDS if lo else BANDS
    n = len(bands)

    def look(k, i):
        (xa, ia), (xb, ib) = st[k], st[k + 1]
        if ia and ib:
            return SEAM                                         # bellows
        if i == n:
            band = "roof"
        elif i == 2 * n + 1:
            band = "bottom"
        else:
            band = bands[i if i < n else 2 * n - i]
        return side(abs(xa + xb) / 2, band) if band != "bottom" else SEAM

    ps.solid(B, rings, look, caps=(False, False))
    for r, sign in ((rings[0], -1), (rings[-1], 1)):
        for i, band in enumerate(bands):
            a, b, c, d = r[i], r[-1 - i], r[-2 - i], r[i + 1]       # right, left (bottom), left, right (top)
            ps.face(B, [a, b, c, d], front(band), (sign, 0, 0))
    return rings


def front_quad(rings, sign, i):
    """Strip i of a cab front as a quad wound for ps.patch (u across the car, v up, normal outward)."""
    r = rings[-1] if sign > 0 else rings[0]
    a, b, c, d = r[i], r[-1 - i], r[-2 - i], r[i + 1]
    return [a, b, c, d] if sign > 0 else [b, a, d, c]


def side_rect(B, car, x0, x1, z0, z1, look, off=OFF, mirror_x=True):
    """Flat rectangle on both car sides at |y| = W + off, x0..x1 on the +X half (and mirrored on -X)."""
    for sx in ((1, -1) if mirror_x else (1,)):
        for sy in (1, -1):
            xa, xb = sorted((sx * x0, sx * x1))
            y = sy * (car.W + off)
            ps.face(B, [(xa, y, z0), (xb, y, z0), (xb, y, z1), (xa, y, z1)], look, (0, sy, 0))


def windows(B, car, look=GLASS):
    for x0, x1 in car.windows:
        side_rect(B, car, x0, x1, car.sill, car.head, look)


def doors(B, car, glass_z):
    """Door leaf windows, two per door."""
    z0, z1 = glass_z
    for xc in car.doors:
        w = car.door_w / 2
        for a, b in ((xc - w + 0.14, xc - 0.10), (xc + 0.10, xc + w - 0.14)):
            side_rect(B, car, a, b, z0, z1, GLASS)


def door_gaps(B, car):
    """Dark door gaps: two jambs, the centre parting line and the head, lifted over the leaf windows."""
    for xc in car.doors:
        w = car.door_w / 2
        for a, b in ((xc - w, xc - w + 0.03), (xc - 0.012, xc + 0.012), (xc + w - 0.03, xc + w)):
            side_rect(B, car, a, b, car.floor - 0.03, car.door_top, SEAM, off=2 * OFF)
        side_rect(B, car, xc - w + 0.03, xc + w - 0.03, car.door_top - 0.03, car.door_top, SEAM, off=2 * OFF)


def ycyl(B, xc, zc, r, y0, y1, look, n=10, caps=(True, True)):
    """Cylinder along Y (a wheel), a vertex at the bottom (touches z = zc - r)."""
    circ = lambda y: [(xc + r * math.sin(2 * math.pi * k / n), y, zc - r * math.cos(2 * math.pi * k / n)) for k in range(n)]
    ps.solid(B, [circ(y0), circ(y1)], look, caps)


def trucks_box(B, car):
    """md/lo stand-in: one dark block per truck from the rail to the carbody underside (sides only)."""
    for xc in (-car.truck_x, 0.0, car.truck_x):
        ps.box(B, xc - 1.35, xc + 1.35, -0.95, 0.95, 0.0, ZB + 0.03, lambda k, i: TRUCK if i >= 0 else None)


def trucks(B, car):
    """Three trucks: four wheels on the rails, outside side frames with axle boxes, bolster; motors on the
    two power trucks."""
    yw = GAUGE / 2 + 0.035                   # wheel tread centre over the rail head
    for xc in (-car.truck_x, 0.0, car.truck_x):
        for ax in (-WHEELBASE / 2, WHEELBASE / 2):
            for sy in (-1, 1):
                y0, y1 = sorted((sy * (yw - 0.07), sy * (yw + 0.07)))
                ycyl(B, xc + ax, R_WHEEL, R_WHEEL, y0, y1, WHEEL, 12, caps=(sy < 0, sy > 0))
                ps.box(B, xc + ax - 0.18, xc + ax + 0.18, *sorted((sy * 0.86, sy * 1.02)), 0.22, 0.52, TRUCK, bottom=True)
            ps.box(B, xc + ax - 0.06, xc + ax + 0.06, -0.90, 0.90, R_WHEEL - 0.05, R_WHEEL + 0.05, WHEEL, bottom=True)   # axle
        for sy in (-1, 1):                    # side frame, slung low between the axle boxes
            ps.box(B, xc - 1.25, xc + 1.25, *sorted((sy * 0.87, sy * 0.99)), 0.30, 0.48, TRUCK, bottom=True)
        ps.box(B, xc - 0.30, xc + 0.30, -0.90, 0.90, 0.40, ZB + 0.02, TRUCK, bottom=True)          # bolster
        if xc:                                                                                       # traction motors
            for ax in (-0.45, 0.45):
                ps.box(B, xc + ax - 0.22, xc + ax + 0.22, -0.55, 0.55, 0.28, 0.62, SEAM, bottom=True)


def bar(B, a, b, hy, hz, look):
    """Beam from point a to point b (mostly along X), cross-section 2hy x 2hz."""
    sq = lambda p: [(p[0], p[1] - hy, p[2] - hz), (p[0], p[1] + hy, p[2] - hz), (p[0], p[1] + hy, p[2] + hz), (p[0], p[1] - hy, p[2] + hz)]
    ps.solid(B, [sq(a), sq(b)], look, caps=(True, True))


def pantograph(B, car, x0):
    """Single-arm pantograph locked down on the +X half: insulators, base frame, lower arm, upper arm
    folded back over it, collector head across the car with horns. Top at car.panto_top."""
    R, top = car.roof, car.panto_top
    k = ("grey_dark", (0.75, 0.75, 0.75))
    for x in (x0, x0 + 2.0):                                                                        # insulators
        for y in (-0.45, 0.45):
            ps.cyl(B, x, y, [(0.07, R - 0.02), (0.05, R + 0.18)], ("cream", (0.75, 0.7, 0.62)), n=6)
    for y in (-0.45, 0.45):                                                                          # base frame
        ps.box(B, x0 - 0.12, x0 + 2.12, y - 0.05, y + 0.05, R + 0.16, R + 0.24, k, bottom=True)
    for x in (x0 + 0.05, x0 + 1.95):
        ps.box(B, x - 0.05, x + 0.05, -0.42, 0.42, R + 0.17, R + 0.23, k, bottom=True)
    zh = top - 0.05                                                                                  # head strip centre
    elbow = (x0 + 0.05, 0.0, R + 0.30)                                                              # folded flat
    for y in (-0.30, 0.30):                                                                          # lower arm frame
        bar(B, (x0 + 1.90, y, R + 0.27), (elbow[0], y * 0.15, elbow[2]), 0.03, 0.03, k)
    bar(B, (elbow[0] - 0.04, 0.0, elbow[2] + 0.02), (x0 + 1.62, 0.0, zh - 0.08), 0.025, 0.025, k)              # upper arm
    for dx in (1.52, 1.72):                                                                          # contact strips
        ps.box(B, x0 + dx - 0.04, x0 + dx + 0.04, -0.70, 0.70, zh - 0.05, top, k, bottom=True)
    ps.box(B, x0 + 1.47, x0 + 1.77, -0.10, 0.10, zh - 0.10, zh - 0.04, k, bottom=True)              # head frame
    for sy in (-1, 1):                                                                               # horns, bent down
        ps.solid(B, [[(x0 + 1.48, sy * y, z - 0.02), (x0 + 1.76, sy * y, z - 0.02), (x0 + 1.76, sy * y, z + 0.02),
                      (x0 + 1.48, sy * y, z + 0.02)] for y, z in ((0.68, zh - 0.01), (0.95, zh - 0.18))], k, caps=(True, True))


def roof_boxes(B, car, boxes, look=ROOFBOX):
    """Roof equipment: (x0, x1, half width, height) on both halves, sunk 2 cm into the roof."""
    for x0, x1, hw, h in boxes:
        for sx in (1, -1):
            a, b = sorted((sx * x0, sx * x1))
            ps.box(B, a, b, -hw, hw, car.roof - 0.02, car.roof + h, look)


def couplers(B, car):
    """Coupler shank and head out to the coupler face at +-L/2 (sets the car's bounding-box length)."""
    L2 = car.L / 2
    for sx in (1, -1):
        a, b = sorted((sx * (car.H - 0.10), sx * (L2 - 0.15)))
        ps.box(B, a, b, -0.10, 0.10, 0.52, 0.68, SEAM, bottom=True)
        a, b = sorted((sx * (L2 - 0.18), sx * L2))
        ps.box(B, a, b, -0.20, 0.20, 0.44, 0.76, TRUCK, bottom=True)
