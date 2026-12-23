"""Extras of a few vehicle kinds: roof light bar, beacon, round parts along Y (spare wheel, exhaust), the cart's windscreen.
Same frame and looks as carkit."""

import math

import propshapes as ps
from carkit import AMBER, PAINT, PANE as GLASS, TRIM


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


def box_bar(P, z, y, colours, w=0.55, h=0.10, d=0.26):
    """Low-profile roof light bar standing on roof height z, centred at y: dark base, a lens block per colour."""
    ps.box(P.hi, -w, w, y - d / 2, y + d / 2, z - 0.02, z + 0.05, TRIM)
    ps.box(P.md_only, -w, w, y - d / 2, y + d / 2, z - 0.02, z + 0.05 + h, colours[0])
    n = len(colours)
    for k, c in enumerate(colours):
        x0, x1 = -w + 2 * w * k / n + 0.008, -w + 2 * w * (k + 1) / n - 0.008
        ps.box(P.hi, x0, x1, y - d / 2 + 0.02, y + d / 2 - 0.02, z + 0.05, z + 0.05 + h, c)


def beacon(B, x, y, z, look=AMBER, r=0.09, h=0.14):
    """Small round warning beacon on a dark base."""
    ps.cyl(B, x, y, [(r + 0.02, z - 0.01), (r + 0.02, z + 0.03)], TRIM, 8)
    ps.cyl(B, x, y, [(r, z + 0.03), (r, z + h), (r * 0.6, z + h + 0.03)], look, 8)


def windscreen(B, x, y0, z0, y1, z1, t=0.03, frame=PAINT):
    """Free-standing raked windscreen (open cars): glass slab y0,z0 (base) to y1,z1 (top), frame on top."""
    ring = lambda xx: [(xx, y0, z0), (xx, y0 + t, z0), (xx, y1 + t, z1), (xx, y1, z1)]
    ps.solid(B, [ring(-x), ring(x)], lambda k, i: frame if i in (-1, 2) else GLASS, caps=(True, True))
