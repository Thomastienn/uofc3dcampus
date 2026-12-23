"""Calgary CTrain light-rail cars running on the Red Line today, one kind per car type, three LOD tiers.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_transit/build_ctrain.py"

Writes models/_transit/<kind>.glb, <kind>_md.glb, <kind>_lo.glb, variants.json, transit.blend and
renders/overview.png (propkit, models/_tools/PROPS.md), then copies the most common kind to ctrain.glb /
ctrain_md.glb / ctrain_lo.glb. Frame: +X along the car, +Y across, +Z up, origin at the car centre on top of rail; a
running train heads +X, so that end shows head lamps and the other tail lamps. Shell: carbody.py, trucks and roof: gear.py.
Permanent lettering and car numbers are geometry; no adverts. Sources: SOURCES.md.
"""

import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
sys.path.insert(0, HERE)
import propkit as pk  # noqa: E402
import propshapes as ps  # noqa: E402
import carbody as cb  # noqa: E402
import gear  # noqa: E402
from carbody import GLASS, SEAM  # noqa: E402

ONE = ps.ONE
RED = ("white", (0.80, 0.07, 0.14))           # Calgary Transit red
ROOF = ("grey_mid", (0.92, 0.92, 0.92))
RUBBER = ("grey_dark", (0.40, 0.40, 0.40))    # window gaskets
PLASTIC = ("grey_dark", (0.24, 0.24, 0.26))   # the S200's mask
BLACK = ("grey_dark", (0.20, 0.20, 0.22))     # black panels between the S200's windows
TAIL = ("white", (0.90, 0.05, 0.05))
AMBER = ("white", (1.0, 0.52, 0.08))
LAMP = ("white", ONE)
CHROME = ("metal_light", ONE)
WHITE = ("white", ONE)
UNIT = ("grey_mid", (0.80, 0.80, 0.80))       # roof units
flat = lambda z: lambda x: z


def shell(P, sh, far, bands, lo_bands, roof, cab, breaks, smooth):
    """The skin in each tier: cab columns `cab`, body columns at |x| in breaks (hi: at most 0.45 m apart, so stripes run smooth)."""
    def cols(sh, cab, xs, step):
        out, xs = [], sorted(set(xs), reverse=True)
        for a, b in zip(xs, xs[1:]):
            n = max(1, round((a - b) / step))
            out += [sh.m + sh.cab_x - (a + (b - a) * k / n) for k in range(n)]
        return list(cab) + out[1:] + [sh.m + sh.cab_x - xs[-1]]
    ends = [sh.cab_x, 0.25]
    cb.skin(P.hi, sh, cols(sh, cab, ends + breaks, 0.45), bands, roof, smooth)
    cb.skin(P.md_only, sh, cols(sh, cab, ends + breaks, 1.3), bands, roof, smooth)
    cb.skin(P.lo_only, far, cols(far, [0, 1, 2], ends, 5.1), lo_bands, lambda s: roof(s + sh.m - far.m))


def bellows(B, sh, looks):
    """Articulation cover between the halves: looks = [(z0, z1, look), ...], tucked 3 cm inside the shell."""
    for z0, z1, look in looks:
        for sy in (1, -1):
            y0, y1 = (sy * (cb.lerp(sh.section, z) - 0.03) for z in (z0, z1))
            ps.face(B, [(-0.3, y0, z0), (0.3, y0, z0), (0.3, y1, z1), (-0.3, y1, z1)], look, (0, sy, 0.1))
    y = cb.lerp(sh.section, sh.top) - 0.03
    ps.face(B, [(-0.3, -y, sh.top - 0.03), (0.3, -y, sh.top - 0.03), (0.3, y, sh.top - 0.03), (-0.3, y, sh.top - 0.03)], SEAM, (0, 0, 1))


def window(P, sh, x0, x1, z0, z1, r, frame):
    cb.on_side(P.hi, sh, cb.rrect(x0 - frame, x1 + frame, z0 - frame, z1 + frame, r + frame), RUBBER, 1)
    cb.on_side(P.hi, sh, cb.rrect(x0, x1, z0, z1, r), GLASS, 2)
    cb.on_side(P.md_only, sh, cb.rrect(x0, x1, z0, z1, 0), GLASS, 1)


def line(B, sh, x0, x1, z0, z1, look=SEAM, lift=1):
    cb.on_side(B, sh, cb.rrect(x0, x1, z0, z1, 0), look, lift)


# ---------------------------------------------------------------- Siemens SD160 ----
# Calgary series 5-7 (2201-2272) in the refurbished cream, red and tan "wave" livery. Datasheet: 24.82 m over couplers, 2.654 m
# wide, floor 0.985 m, 1.8 m wheelbase; positions off the Siemens side elevation (67.6 px/m), front off photos of 2205 and 2204.
CREAM = ("white", (0.97, 0.95, 0.90))
TAN = ("white", (0.60, 0.54, 0.47))
GUTTER = ("white", (0.66, 0.05, 0.11))
SD_W = 1.327


def _sd_row(z, x0, k=1.0):
    return z, [(x0, 0.0), (x0 - 0.05, 0.62 * k), (x0 - 0.13, 1.02 * k), (x0 - 0.22, 1.12 * k), (x0 - 0.86, 1.245 * (k + 1) / 2)]


SD = cb.Shell(10.37,
              [(0.40, SD_W - 0.03), (0.50, SD_W), (3.10, SD_W), (3.12, SD_W + 0.03), (3.215, SD_W - 0.03), (3.50, SD_W - 0.27),
               (3.54, SD_W - 0.33)],
              [_sd_row(0.40, 11.44, 0.97), _sd_row(0.62, 11.60), _sd_row(0.90, 11.63), _sd_row(1.36, 11.62), _sd_row(2.76, 11.42),
               _sd_row(2.78, 11.44), _sd_row(3.16, 11.36), _sd_row(3.32, 11.16, 0.95), _sd_row(3.54, 10.62 + 0.3, 0.80)])
SD_FAR = SD.far((0, 3), (0.40, 1.36, 2.76, 3.54))
SD_TOP = cb.wave([(0.25, 0.90), (2.4, 0.99), (4.8, 1.25), (7.6, 1.50), (9.6, 1.44), (11.3, 1.34)])
SD_LOW = cb.wave([(0.25, 0.78), (2.4, 0.82), (4.8, 0.99), (7.6, 1.17), (9.6, 1.07), (11.3, 0.92)])
SD_CUT = (6.35, 8.75)                          # skirt opening over a power truck; the centre truck has none on this side of |x| 1.2


def sd_foot(s):
    x = SD.x_of(s)
    return 0.72 if SD_CUT[0] < x < SD_CUT[1] or x < 1.35 else 0.40


def sd_bands(s):
    foot = sd_foot(s)
    if s < 3:                                  # front: ribbed tan bumper, red with a V dip in the middle, cream, red header
        dip = lambda x: cb.lerp([(11.49, 1.38), (11.57, 1.30), (11.62, 1.12)], x)
        return [(flat(foot), 0), (flat(0.90), TAN), (dip, RED), (flat(2.77), CREAM), (flat(9), RED)]
    return [(flat(foot), 0), (lambda x: max(foot, SD_LOW(x)), TAN), (SD_TOP, RED), (flat(3.10), CREAM), (flat(3.215), GUTTER), (flat(9), RED)]


def sd_lo(s):
    if s < 1:
        return [(flat(0.40), 0), (flat(0.90), TAN), (flat(1.30), RED), (flat(1.50), CREAM), (flat(2.70), GLASS), (flat(9), RED)]
    if s < SD_FAR.m:
        return [(flat(0.40), 0), (flat(1.0), TAN), (flat(1.4), RED), (flat(3.10), CREAM), (flat(9), RED)]
    return [(flat(0.40), 0), (SD_LOW, TAN), (SD_TOP, RED), (flat(1.80), CREAM), (flat(2.80), GLASS), (flat(3.10), CREAM), (flat(9), RED)]


def sd160(P):
    sh = SD
    shell(P, sh, SD_FAR, sd_bands, sd_lo, lambda s: RED if s < sh.m else ROOF, [0, 0.5, 1, 2, 3, 4, 5], [1.35, *SD_CUT], lambda s, z: s < sh.m and z > 3.17)
    bellows(P.lo, sh, [(0.72, 0.90, RED), (0.90, 3.10, ("metal_light", (0.86, 0.86, 0.86))), (3.22, 3.50, SEAM), (3.10, 3.22, GUTTER)])
    for x in (0.25, 0.30):
        line(P.hi, sh, x, x + 0.02, 0.74, 3.09)

    # windows, doors, side details
    for x0, x1 in ((0.80, 2.09), (4.13, 5.44), (5.69, 6.98), (7.23, 8.53)):
        window(P, sh, x0, x1, 1.78, 2.82, 0.13, 0.045)
    for c in (3.125, 9.555):
        for a, b in ((-0.60, -0.17), (0.17, 0.60)):                                     # tall narrow leaf windows
            window(P, sh, c + a, c + b, 1.68, 2.70, 0.12, 0.03)
        for u in (-0.735, -0.012, 0.711):                                               # door gaps
            line(P.hi, sh, c + u, c + u + 0.024, 0.93, 3.02, lift=1)
        line(P.hi, sh, c - 0.735, c + 0.735, 3.02, 3.045)
        for u in (-0.085, 0.085):
            cb.on_side(P.hi, sh, cb.rrect(c + u - 0.045, c + u + 0.045, 2.13, 2.25, 0.03, 2), SEAM)             # door buttons
            cb.on_side(P.hi, sh, cb.rrect(c + u - 0.025, c + u + 0.025, 1.93, 1.98, 0.02, 2), SEAM)
    line(P.md, sh, 1.26, 2.16, 0.95, 1.36, ("metal_light", (0.75, 0.75, 0.75)))         # heater grille
    for k in range(9):
        line(P.hi, sh, 1.31 + 0.092 * k, 1.365 + 0.092 * k, 1.00, 1.31, ("grey_mid", (0.62, 0.55, 0.45)), 2)
    for z in (0.50, 0.68):                                                              # step recesses below the front door
        line(P.md, sh, 9.13, 9.55, z, z + 0.13, SEAM)
    for x, w in ((6.95, 0.30), (7.6, 0.22)):                                            # access hatches
        for z0, z1 in ((1.235, 1.245), (1.445, 1.455)):
            line(P.hi, sh, x, x + w, z0, z1, ("white", (0.50, 0.05, 0.09)), 2)
    for x in (2.2, 7.9):                                                                # side lamps in the gutter
        line(P.hi, sh, x, x + 0.17, 2.96, 3.03, SEAM)
        line(P.hi, sh, x + 0.03, x + 0.14, 2.975, 3.015, AMBER, 2)
    side_glass = [(10.52, 1.62), (11.12, 1.62), (11.17, 1.70), (11.02, 2.68), (10.95, 2.76), (10.52, 2.76)]     # cab side window
    if P.md is P.B:
        rim = [(10.47, 1.57), (11.15, 1.57), (11.22, 1.68), (11.07, 2.72), (10.97, 2.81), (10.47, 2.81)]
        cb.on_side(P.hi, sh, rim, RUBBER)
        cb.on_side(P.md, sh, side_glass, GLASS, 2)

        # front: windscreen, sign, lamps, bumper ribs
        cb.panel(P.hi, sh, 0.99, 1.49, 2.71, 0.11, RUBBER)
        cb.panel(P.md, sh, 0.93, 1.55, 2.65, 0.07, GLASS, 2, 3 if P.hi is P.B else 1)
        cb.panel(P.md, sh, 0.64, 2.83, 3.09, 0.07, PLASTIC, 1, 3 if P.hi is P.B else 1)
        for z in (0.68, 0.76, 0.84):
            cb.panel(P.hi, sh, 1.02, z, z + 0.025, 0, ("white", (0.38, 0.34, 0.30)))
    for sx in (1, -1):
        on = lambda B, y0, y1, z0, z1, r, look, lift=1: cb.on_front(B, sh, cb.rrect(y0, y1, z0, z1, r, 2), look, lift, ends=(sx,))
        on(P.hi, 0.72, 0.95, 0.98, 1.20, 0.05, SEAM)                                    # head lamp in a dark bezel
        on(P.md, 0.75, 0.92, 1.01, 1.17, 0.04, LAMP if sx > 0 else CHROME, 2)
        for z in (0.99, 1.10):                                                          # two small lamps inboard of it
            on(P.hi, 0.51, 0.68, z, z + 0.085, 0.04, SEAM)
            on(P.hi, 0.53, 0.66, z + 0.015, z + 0.07, 0.027, ("white", (0.45, 0.05, 0.05)) if sx > 0 else TAIL, 2)
        on(P.hi, 0.76, 0.84, 2.86, 3.02, 0.01, AMBER if sx > 0 else TAIL)               # marker lamps beside the sign
        for sy in (1, -1):                                                              # camera pods on the cab corners
            y0, y1 = gear.pair(sy, 1.15, 1.42)
            x0, x1 = sorted((sx * 10.86, sx * 11.02))
            ps.box(P.hi, x0, x1, y0, y1, 2.90, 3.02, CREAM, bottom=True)
            y0, y1 = gear.pair(sy, 1.38, 1.52)
            ps.box(P.hi, *sorted((sx * 10.80, sx * 11.04)), y0, y1, 2.88, 3.04, SEAM, bottom=True)
        for y in (-0.85, 0.25):                                         # wipers
            a, b = sh.front(sx * y, 1.50, sx, 0.04), sh.front(sx * (y + 0.50), 1.66, sx, 0.04)
            gear.bar(P.hi, a, b, 0.012, SEAM)
    if P.hi is P.B:
        grey = ("grey_mid", (0.72, 0.70, 0.68))
        cb.text_front(P.hi, sh, "Calgary Transit", 0, 1.335, 0.105, grey)
        cb.text_front(P.hi, sh, "2205", 0, 0.945, 0.12, WHITE)
        cb.text_front(P.hi, sh, "RED LINE", 0.05, 2.905, 0.115, AMBER)
        cb.on_front(P.hi, sh, cb.rrect(-0.56, -0.42, 2.90, 3.03, 0), TAIL, 2, both=False)                       # line colour tile
        cb.text_side(P.hi, sh, "2205", 9.55, 3.135, 0.06, WHITE)
        cb.text_side(P.hi, sh, "Calgary Transit", 5.6, 3.31, 0.10, WHITE)
        cb.text_side(P.hi, sh, "www.calgarytransit.com", 9.0, 3.31, 0.085, WHITE)
        cb.leaf(P.hi, sh, 6.33, 2.08, 0.42, ("metal_light", (0.8, 0.8, 0.8)), [(1, 1), (-1, -1)])

    for sx in (1, -1):                                                                  # A/C units and resistors
        X = lambda a, b: sorted((sx * a, sx * b))
        gear.roof_boxes(P.lo, sh.top, [(*X(6.2, 9.7), 0.78, 0.24, UNIT)], P.hi)
        gear.roof_boxes(P.md, sh.top, [(*X(4.25, 5.95), 0.62, 0.20, ("grey_dark", ONE))])
    gears(P, 24.82, (-7.57, 0.0, 7.57), 11.40, 0.35, sh.top, [(SD_CUT[0], SD_CUT[1])], [(1.5, 6.2, 0.45)])


# ---------------------------------------------------------------- Siemens S200 ----
# Calgary S200 (2401-2469 and the newer cars of the same type), "The Mask" cab. Datasheet: 25.80 m over couplers, 2.654 m wide,
# floor 0.99 m; positions off the Siemens side elevation (62.2 px/m), front off photos of 2417, 2403 and 2413.
BRONZE = ("white", (0.50, 0.47, 0.42))
S_W = 1.327


def _s_row(z, x0, ys=(0.95, 1.14, 1.215, 1.31), dx=(0.13, 0.34, 0.62)):
    return z, [(x0, 0.0), *((x0 - d, y) for d, y in zip(dx, ys)), (10.62, ys[3])]


S2 = cb.Shell(10.37,
              [(0.40, S_W - 0.04), (0.50, S_W), (3.12, S_W), (3.42, S_W - 0.20), (3.52, S_W - 0.42)],
              [_s_row(0.40, 11.74, (0.93, 1.09, 1.17, 1.28)), _s_row(0.84, 12.04), _s_row(1.32, 12.04), _s_row(1.50, 11.94), _s_row(2.92, 11.70),
               _s_row(2.95, 11.80, (0.96, 1.16, 1.235, 1.32)), _s_row(3.10, 11.78, (0.95, 1.14, 1.22, 1.315)),
               _s_row(3.28, 11.62, (0.92, 1.08, 1.16, 1.22)), _s_row(3.42, 11.30, (0.84, 0.98, 1.05, 1.12), (0.12, 0.27, 0.42)),
               _s_row(3.52, 10.95, (0.60, 0.76, 0.84, 0.90), (0.05, 0.12, 0.20))])
S2_FAR = S2.far((0, 2), (0.40, 1.32, 2.95, 3.28, 3.52))
S_RED = cb.wave([(0.25, 0.98), (2.3, 1.05), (5.4, 1.36), (7.6, 1.12), (8.6, 1.08), (10.4, 1.27), (11.0, 1.22), (11.7, 1.10)])
S_WHITE = lambda x: cb.lerp([(10.37, 1.61), (10.62, 1.60), (11.42, 1.24), (11.70, 1.101)], x)    # foot of the red frame
S_SILL = lambda x: cb.lerp([(10.62, 1.74), (11.42, 1.44), (11.70, 1.32)], x)                    # foot of the cab side glass
S_CUT = (6.95, 8.22)


def s_foot(s):
    x = S2.x_of(s)
    return 0.72 if S_CUT[0] < x < S_CUT[1] or x < 1.35 else 0.40


def s_bands(s):
    foot = s_foot(s)
    if s < 2:                                  # mask: bumper, nose plate, windscreen surround, then the red hood
        return [(flat(0.44), 0), (flat(1.40), PLASTIC), (flat(2.935), BLACK), (flat(9), RED)]
    if s < 4:                                  # cab side: red corner, white sliver, red frame, black glass
        return [(flat(foot), 0), (flat(0.84), BRONZE), (S_RED, RED), (S_WHITE, WHITE), (S_SILL, RED), (flat(2.90), GLASS), (flat(9), RED)]
    if s < S2.m:
        return [(flat(foot), 0), (flat(0.84), BRONZE), (S_RED, RED), (S_WHITE, WHITE), (flat(9), RED)]
    white = S2.x_of(s) > 8.8                   # the roof edge is white next to the cab
    return [(flat(foot), 0), (flat(0.84), BRONZE), (S_RED, RED), (flat(1.61), WHITE), (flat(3.12), BLACK), (flat(9), WHITE if white else RED)]


def s_lo(s):
    if s < 1:
        return [(flat(0.44), 0), (flat(1.40), PLASTIC), (flat(2.935), GLASS), (flat(9), RED)]
    if s < S2_FAR.m:
        return [(flat(0.40), 0), (flat(0.84), BRONZE), (flat(1.45), RED), (flat(2.90), GLASS), (flat(9), RED)]
    return [(flat(0.40), 0), (flat(0.84), BRONZE), (S_RED, RED), (flat(1.61), WHITE), (flat(3.12), BLACK), (flat(9), RED)]


def s200(P):
    sh = S2
    shell(P, sh, S2_FAR, s_bands, s_lo, lambda s: RED if s < sh.m else ROOF, [0, 1, 2, 3, 4, 5], [8.8, 1.35, *S_CUT],
          lambda s, z: s < sh.m and z > 2.94 or s < 2 and 1.5 < z < 2.9)
    bellows(P.lo, sh, [(0.72, 1.61, ("white", (0.80, 0.80, 0.80))), (1.61, 3.12, PLASTIC), (3.12, 3.42, PLASTIC)])
    for x in (0.25, 0.30):
        line(P.hi, sh, x, x + 0.02, 0.74, 3.10)

    # windows, doors, side details
    for x0, x1 in ((1.03, 2.07), (4.07, 5.31), (5.56, 6.80), (8.78, 9.84)):
        cb.on_side(P.hi, sh, cb.rrect(x0 - 0.02, x1 + 0.02, 1.72, 2.80, 0.09), ("metal_light", (0.42, 0.42, 0.44)))
        cb.on_side(P.hi, sh, cb.rrect(x0, x1, 1.74, 2.78, 0.07), GLASS, 2)
        line(P.md_only, sh, x0, x1, 1.74, 2.78, GLASS)
    for c in (2.985, 7.885):
        line(P.md, sh, c - 0.72, c + 0.72, 0.90, 3.02, PLASTIC)                          # door set in a black frame
        for a, b in ((-0.63, -0.04), (0.04, 0.63)):
            cb.on_side(P.hi, sh, cb.rrect(c + a, c + b, 1.12, 2.90, 0.05, 2), GLASS, 2)
            line(P.md_only, sh, c + a, c + b, 1.12, 2.90, GLASS, 2)
        for u in (-0.72, 0.695):
            line(P.md, sh, c + u, c + u + 0.03, 0.90, 3.02, CHROME, 2)                   # bright door edges
        for u in (-0.10, 0.10):
            cb.on_side(P.hi, sh, cb.rrect(c + u - 0.04, c + u + 0.04, 1.96, 2.04, 0.035, 2), TAIL, 3)           # red buttons
    line(P.hi, sh, 0.33, 10.37, 0.845, 0.862, SEAM)                                      # floor line over the skirt
    for x in (3.71, 5.6, 8.9):                                                          # skirt panel joints
        line(P.hi, sh, x, x + 0.015, 0.42, 0.84)
    for x in (1.0, 4.0, 6.9, 10.36):                                                    # side panel joints
        line(P.hi, sh, x, x + 0.012, 0.87, 1.61, ("grey_mid", (0.6, 0.6, 0.6)))
    for x in (5.6, 9.1, 10.7):
        line(P.hi, sh, x, x + 0.02, 1.16, 1.28, SEAM, 2)                                # hatch latches
    line(P.hi, sh, 11.35, 11.46, 0.50, 0.70, SEAM)                                      # yellow marker on the front skirt
    line(P.hi, sh, 11.365, 11.445, 0.53, 0.67, gear.YELLOW, 2)
    for sx, sy in cb.QUARTERS:                                                          # camera ball behind the cab
        y0, y1 = gear.pair(sy, S_W - 0.02, S_W + 0.13)
        gear.ycyl(P.hi, sx * 10.17, 2.68, 0.075, y0, y1, PLASTIC, 10, (sy < 0, sy > 0), smooth=True)
    if P.md is P.B:
        n = 3 if P.hi is P.B else 1
        cb.panel(P.hi, sh, 0.93, 1.53, 2.89, 0.10, RUBBER)                              # windscreen gasket and glass
        cb.panel(P.md, sh, 0.89, 1.57, 2.85, 0.07, GLASS, 2, n)
        cb.panel(P.hi, sh, 0.84, 2.54, 2.80, 0.03, PLASTIC, 3)                          # destination sign behind it
        cb.panel(P.hi, sh, 0.86, 1.05, 1.36, 0.06, BLACK)                               # glossy nose plate
        for z in (0.58, 0.67, 0.76, 0.85):
            cb.panel(P.hi, sh, 0.94, z, z + 0.035, 0, ("grey_dark", (0.75, 0.75, 0.75)))                        # ribbed bumper
    for sx in (1, -1):
        on = lambda B, y0, y1, z0, z1, r, look, lift=1: cb.on_front(B, sh, cb.rrect(y0, y1, z0, z1, r, 2), look, lift, ends=(sx,))
        for z in (1.09, 1.21):                                                          # twin LED head lamps
            on(P.hi, 0.51, 0.83, z, z + 0.105, 0.02, CHROME, 2)
            on(P.md, 0.53, 0.81, z + 0.015, z + 0.09, 0.0, LAMP if sx > 0 else ("grey_mid", ONE), 3)
        for z in (1.92, 2.28):                                                          # LED bars on the corner pillars
            on(P.md, 1.01, 1.08, z, z + 0.33, 0.0, AMBER if sx > 0 else TAIL, 2)
        on(P.hi, 0.68, 0.74, 2.58, 2.76, 0.0, AMBER if sx > 0 else TAIL, 4)
        a, b = sh.front(-0.02 * sx, 1.46, sx, 0.04), sh.front(-0.62 * sx, 2.10, sx, 0.04)        # wiper parked across the glass
        gear.bar(P.hi, a, b, 0.016, SEAM)
        gear.bar(P.hi, sh.front(-0.42 * sx, 1.66, sx, 0.03), sh.front(-0.74 * sx, 2.38, sx, 0.03), 0.012, SEAM)
    if P.hi is P.B:
        cb.text_front(P.hi, sh, "2417", 0, 1.13, 0.13, WHITE)
        cb.text_front(P.hi, sh, "RED LINE", 0.10, 2.605, 0.13, AMBER, lift=4)
        cb.on_front(P.hi, sh, cb.rrect(-0.50, -0.34, 2.60, 2.74, 0), TAIL, 4, both=False)                       # line colour tile
        cb.text_side(P.hi, sh, "2417", 10.72, 3.10, 0.12, WHITE, res=2)
        cb.text_side(P.hi, sh, "calgarytransit.com", 7.7, 3.21, 0.10, WHITE)
        cb.text_side(P.hi, sh, "Calgary", 9.55, 3.21, 0.11, RED)
        cb.leaf(P.hi, sh, 4.69, 2.02, 0.48, ("metal_light", (0.8, 0.8, 0.8)), [(1, 1), (-1, -1)])

    for sx in (1, -1):                                                                  # A/C, inverter and brake units
        X = lambda a, b: sorted((sx * a, sx * b))
        gear.roof_boxes(P.lo, sh.top, [(*X(4.53, 5.63), 0.80, 0.35, UNIT)], P.hi)
        gear.roof_boxes(P.md, sh.top, [(*X(6.06, 7.15), 0.72, 0.27, ("grey_dark", ONE))], P.hi)
        gear.roof_boxes(P.md, sh.top, [(*X(7.88, 8.62), 0.60, 0.19, UNIT), (*X(9.28, 10.12), 0.55, 0.14, UNIT)])
    gears(P, 25.80, (-7.585, 0.0, 7.585), 11.72, 0.05, sh.top, [S_CUT], [(1.5, 6.8, 0.45)])


# ---------------------------------------------------------------- shared gear ----
def gears(P, length, trucks, x_in, panto_x, roof, cuts, boxes):
    """Trucks, underframe, couplers and pantograph in every tier."""
    for B in (P.lo_only, P.md_only):
        gear.trucks_box(B, trucks)
    gear.trucks(P.hi, trucks)
    gear.underframe(P.md, 1.327, [(0.0, 10.3)], boxes)
    gear.couplers(P.lo_only, length / 2, x_in, False)
    gear.couplers(P.md_only, length / 2, x_in, False)
    gear.couplers(P.hi, length / 2, x_in, True)
    gear.pantograph(P.md_only, roof, panto_x, False)
    gear.pantograph(P.hi, roof, panto_x, True)


KINDS = {"sd160": sd160, "s200": s200}
# Fleet share, Dec 2026: SD160 series 5-7 (72) + series 8 (37 after one loss) vs. S200 (69 + the first of
# 40 newer S200-type cars entering service from mid 2026). U2s (32 left, retiring by 2028) are not modelled.
VARIANTS = [{"kind": "sd160", "weight": 109}, {"kind": "s200", "weight": 75}]
LEGACY = "sd160"                                  # copied to ctrain*.glb: the most common car

if __name__ == "__main__":
    pk.run(HERE, KINDS, VARIANTS)
    for tier in pk.ORDER:
        shutil.copyfile(pk.glb_path(HERE, LEGACY, tier), pk.glb_path(HERE, "ctrain", tier))
