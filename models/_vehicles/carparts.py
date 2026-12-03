"""Extras that some vehicle kinds bolt onto a carkit car: pickup bed, roof rails, light bars, beacons,
stripes, a spare wheel. Same frame and looks as carkit."""

import math

import propshapes as ps
import carkit as ck
from carkit import AMBER, GLASS, PAINT, TAIL, TRIM, TYRE, HUB


def yring(cx, y, cz, r, n=8):
    """n points on a circle in the plane y = const (a round lamp, a spare wheel section)."""
    return [(cx + r * math.cos(2 * math.pi * (k + 0.5) / n), y, cz + r * math.sin(2 * math.pi * (k + 0.5) / n))
            for k in range(n)]


def ycyl(B, cx, cz, r, y0, y1, look, n=8, caps=(False, True)):
    """Cylinder along Y from y0 to y1 (a spare wheel on a tailgate). caps[1] closes the y1 end."""
    ps.solid(B, [yring(cx, y0, cz, r, n), yring(cx, y1, cz, r, n)], look, caps)


def top(B, x0, x1, y0, y1, z, look):
    """Flat upward face at z (a bed floor, a cockpit, a sunroof laid 4 mm over a flat top)."""
    ps.face(B, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], look, (0, 0, 1))


def bed(P, S, y0, y1, inset=0.07):
    """Open pickup bed: a dark floor laid on the flat body top between y0 and y1 (all tiers), with
    dark wheel-tub bumps (hi). The lo body top slopes from the cowl to the tail, so its floor sits on
    the higher end."""
    zt = S["body"][-1][2]
    x = 0.94 * S["W"] - inset
    top(P.md, -x, x, y0, y1, zt + 0.004, TRIM)
    yc, yr = S["cabin"][0][1], S["body"][-1][0]
    zc = ck.lerp_at(S, yc, 2)
    top(P.lo_only, -x, x, y0, y1, zc + (y0 - yc) / (yr - yc) * (zt - zc) + 0.004, TRIM)
    for s in (-1, 1):                                               # wheel tubs inside the bed
        yc = S["axles"][1]
        ps.box(P.hi, *sorted((s * x, s * (x - 0.22))), yc - 0.45, yc + 0.45, zt - 0.02, zt + 0.12,
               ("grey_dark", (0.6, 0.6, 0.6)))


def roof_rails(B, S, look=TRIM, inset=0.08, h=0.06):
    """Two rails along the roof cap, standing on it."""
    z, y0, y1, w = S["cabin"][-1]
    for s in (-1, 1):
        x0, x1 = sorted((s * (w - inset), s * (w - inset - 0.05)))
        ps.box(B, x0, x1, y0 + 0.08, y1 - 0.08, z - 0.01, z + h, look)


def roof_box(B, S, look, y0, y1, w, h, z=None):
    """A box standing on the roof cap (cargo box, roof tent, light bar base); bottom face left out."""
    z = S["cabin"][-1][0] if z is None else z
    ps.box(B, -w, w, y0, y1, z - 0.01, z + h, look)


def light_bar(P, S, y, colours=(TAIL, AMBER, TAIL), w=0.55):
    """Roof light bar: dark base (md) with coloured lenses across its top (hi)."""
    z = S["cabin"][-1][0]
    ps.box(P.md, -w, w, y, y + 0.24, z - 0.01, z + 0.09, TRIM)
    n = len(colours)
    for k, c in enumerate(colours):
        x0 = -w + 0.03 + k * (2 * w - 0.06) / n
        ps.box(P.hi, x0 + 0.01, x0 + (2 * w - 0.06) / n - 0.01, y + 0.03, y + 0.21, z + 0.08, z + 0.13, c)


def beacon(B, x, y, z, look=AMBER, r=0.09, h=0.14):
    """Small round warning beacon on a dark base."""
    ps.cyl(B, x, y, [(r + 0.02, z - 0.01), (r + 0.02, z + 0.03)], TRIM, 8)
    ps.cyl(B, x, y, [(r, z + 0.03), (r, z + h), (r * 0.6, z + h + 0.03)], look, 8)


def side_stripe(B, S, y0, y1, z0, z1, look):
    """Stripe on both vertical body sides (between the underside and the shoulder) from y0 to y1."""
    for s in (-1, 1):
        x = s * (S["W"] + 0.004)
        pts = [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)]
        ps.face(B, pts, look, (s, 0, 0))


def top_stripes(B, rings, segs, xs, look):
    """Stripes along the body top: on the top face (i 3) of each body segment in segs; xs: [(u0, u1)] across
    the top, 0 = left edge, 1 = right edge."""
    for k in segs:
        a, b = rings[k], rings[k + 1]
        for u0, u1 in xs:
            ps.patch(B, [a[4], a[3], b[3], b[4]], u0, u1, 0.0, 1.0, look)


def roof_stripes(B, S, xs, look):
    """The same stripes on the roof cap."""
    z, y0, y1, w = S["cabin"][-1]
    q = [(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)]
    for u0, u1 in xs:
        ps.patch(B, q, u0, u1, 0.0, 1.0, look)


def spare(B, S, z, r=None, look=None):
    """Spare wheel on the rear face, centred at height z."""
    r = r or S["r"]
    y = S["body"][-1][0]
    ycyl(B, 0.0, z, r, y - 0.01, y + 0.22, TYRE, 10)
    ycyl(B, 0.0, z, r * 0.55, y + 0.21, y + 0.226, look or HUB, 8)


def windscreen(B, x, y0, z0, y1, z1, t=0.03, frame=PAINT):
    """Free-standing raked windscreen (open cars): glass slab y0,z0 (base) to y1,z1 (top), frame on top."""
    ring = lambda xx: [(xx, y0, z0), (xx, y0 + t, z0), (xx, y1 + t, z1), (xx, y1, z1)]
    ps.solid(B, [ring(-x), ring(x)], lambda k, i: frame if i in (-1, 2) else GLASS, caps=(True, True))
