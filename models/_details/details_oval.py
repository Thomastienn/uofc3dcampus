"""Kinds of models/_details (build_details.py) for the Oval and the sports fields west of it: flood_mast, goal_soccer, fence_field.
Seen: refpack/oval.md (sizes off the City aerial of Sep 2026 and its shadows). Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from props_lamps import hexlook

STEEL, LAMP, GLASS = hexlook("9A9D9C"), hexlook("55585A"), hexlook("D9DCD8")
FRAME, NET = hexlook("F0F0EC"), hexlook("C9CCC8")
GALV, WIRE = hexlook("A4A8A6"), hexlook("8D918F")


def flood_mast(P):
    """Light mast of a sports field, 18 m: a tapered steel pole on a concrete foot, two cross arms 3.6 m wide with three floodlights each."""
    ps.cyl(P.lo_only, 0, 0, [(0.2, 0), (0.09, 18)], STEEL, n=3)
    ps.cyl(P.md, 0, 0, [(0.2, 0), (0.09, 18)], STEEL, n=6)
    ps.cyl(P.md, 0, 0, [(0.35, 0), (0.35, 0.3)], ("white", (0.78, 0.77, 0.74)), n=8)
    for z in (16.6, 17.7):
        ps.box(P.md, -1.8, 1.8, -0.05, 0.05, z - 0.05, z + 0.05, STEEL, bottom=True)
        ps.box(P.lo_only, -1.8, 1.8, -0.3, 0, z, z + 0.5, LAMP)
        for x in (-1.5, 0, 1.5):
            quad = lambda y, s: [(x - s, y, z + 0.08), (x + s, y, z + 0.08), (x + s, y + 0.12, z + 0.08 + 1.6 * s), (x - s, y + 0.12, z + 0.08 + 1.6 * s)]
            ps.solid(P.md, [quad(-0.42, 0.33), quad(-0.1, 0.2)], LAMP, (False, True))
            ps.face(P.md, quad(-0.424, 0.33), GLASS, (0, -1, -0.3))


def goal_soccer(P):
    """Full-size football goal 7.3 x 2.4 m, 2 m deep at the ground: white posts, crossbar and ground frame, net drawn as thin cords."""
    w, h, y0, y1 = 3.66, 2.44, -1.0, 1.0
    for x in (-w, w):
        ps.tube(P.md, [(y0, 0), (y0, h), (y0 + 0.7, h), (y1, 0.05), (y0, 0.05)], 0.1, FRAME, x=x)
        ps.face(P.lo_only, [(x - 0.06, y0, 0), (x + 0.06, y0, 0), (x + 0.06, y0, h), (x - 0.06, y0, h)], FRAME, (0, -1, 0))
        ps.face(P.lo_only, [(x - 0.06, y0, 0.05), (x + 0.06, y0, 0.05), (x + 0.06, y1, 0.05), (x - 0.06, y1, 0.05)], FRAME, (0, 0, 1))
    ps.box(P.lo, -w, w, y0 - 0.05, y0 + 0.05, h - 0.06, h + 0.06, FRAME)
    ps.box(P.lo, -w, w, y1 - 0.05, y1 + 0.05, 0, 0.1, FRAME)
    ps.box(P.md, -w, w, y0 + 0.67, y0 + 0.73, h - 0.03, h + 0.03, FRAME, bottom=True)
    for k in range(1, 12):
        ps.tube(P.hi, [(y0, h), (y0 + 0.7, h), (y1, 0.1)], 0.018, NET, x=-w + k * w / 6)
    for t in (0.25, 0.5, 0.75):
        y, z = y0 + 0.7 + t * (y1 - y0 - 0.7), h * (1 - t)
        ps.box(P.hi, -w, w, y - 0.009, y + 0.009, z - 0.009, z + 0.009, NET, bottom=True)


def fence_field(P):
    """One 3 m bay of the chain-link fence round the fields, 1.8 m high: a post at its left end, top and bottom rail, the mesh drawn as thin wires."""
    ps.box(P.lo, -1.54, -1.46, -0.04, 0.04, 0, 1.85, GALV)
    ps.box(P.lo, -1.5, 1.5, -0.025, 0.025, 1.75, 1.8, GALV, bottom=True)
    ps.box(P.md, -1.5, 1.5, -0.015, 0.015, 0.08, 0.11, GALV, bottom=True)
    for z in (0.5, 0.92, 1.34):
        ps.box(P.md_only, -1.5, 1.5, -0.008, 0.008, z, z + 0.016, WIRE)
    for k in range(1, 15):   # the mesh's two slants, as crossed wires in the fence's plane
        for s in (-1, 1):
            a, b = -1.5 + k * 0.2 - s * 0.1, -1.5 + k * 0.2 + s * 0.1
            ps.face(P.hi, [(a - 0.006, 0, 0.1), (a + 0.006, 0, 0.1), (b + 0.006, 0, 1.76), (b - 0.006, 0, 1.76)], WIRE, (0, -1, 0))
            ps.face(P.hi, [(a - 0.006, 0, 0.1), (a + 0.006, 0, 0.1), (b + 0.006, 0, 1.76), (b - 0.006, 0, 1.76)], WIRE, (0, 1, 0))
    for z in (0.5, 0.92, 1.34):
        ps.box(P.hi, -1.5, 1.5, -0.006, 0.006, z, z + 0.012, WIRE)


KINDS = {"flood_mast": flood_mast, "goal_soccer": goal_soccer, "fence_field": fence_field}
