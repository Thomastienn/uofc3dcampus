"""Neutral low-poly people for build_life.py: plain clothes, no faces. 1.75 m standing; front is -Y.

person_sitting is posed on a 0.47 m seat and shares build_props.bench's origin: place it with the
bench's x, z and turn and it sits on the bench.
"""

import math

from build_props import solid

SHOE = (0.22, 0.21, 0.21)


def limb(B, a, b, ra, rb, tint):
    """Square-section tapered limb from joint a to joint b (half-widths ra, rb)."""
    d = [q - p for p, q in zip(a, b)]
    l = math.hypot(*d)
    d = [c / l for c in d]
    u = [(i == 0) - d[0] * d[i] for i in range(3)]               # world X made square to the limb
    n = math.hypot(*u)
    u = [c / n for c in u]
    v = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0])
    ring = lambda p, r: [tuple(p[i] + r * (su * u[i] + sv * v[i]) for i in range(3))
                         for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    solid(B, [ring(a, ra), ring(b, rb)], "white", tint, (True, True))


def oval(B, rings, tint, y=0.0, n=8):
    """Stacked ellipses rings = [(rx, ry, z), ...], bottom to top: torso, head, hair."""
    solid(B, [[(rx * math.cos(2 * math.pi * (k + 0.5) / n), y + ry * math.sin(2 * math.pi * (k + 0.5) / n), z)
               for k in range(n)] for rx, ry, z in rings], "white", tint, (True, True))


def shoe(B, x, toe, pitch=0.0):
    """Shoe from its toe at y = toe back to the heel; pitch lifts the heel (radians)."""
    c, s = math.cos(pitch), math.sin(pitch)
    side = [(0, 0), (0.25, 0), (0.25, 0.1), (0.11, 0.1), (0, 0.05)]
    solid(B, [[(x + dx, toe + y * c - z * s, y * s + z * c) for y, z in side] for dx in (-0.058, 0.058)],
          "white", SHOE, (True, True))


def leg(B, joints, tint):
    """Trouser leg through hip, (knee,) ankle."""
    for i, (a, b) in enumerate(zip(joints, joints[1:])):
        r = (0.082, 0.055) if len(joints) == 2 else ((0.082, 0.068), (0.062, 0.05))[i]
        limb(B, a, b, *r, tint)


def arm(B, shoulder, elbow, wrist, top, skin):
    limb(B, shoulder, elbow, 0.052, 0.044, top)
    limb(B, elbow, wrist, 0.041, 0.034, top)
    d = [q - p for p, q in zip(elbow, wrist)]
    k = 0.09 / math.hypot(*d)
    limb(B, [w - 0.2 * k * c for w, c in zip(wrist, d)], [w + k * c for w, c in zip(wrist, d)], 0.029, 0.025, skin)


def upper(B, y, dz, top, trousers, skin, hair):
    """Hips, torso, neck, head and hair; dz drops the standing body onto a seat."""
    oval(B, [(0.135, 0.078, 0.86 + dz), (0.168, 0.095, 1.01 + dz)], trousers, y)
    oval(B, [(0.177, 0.104, 0.99 + dz), (0.175, 0.115, 1.25 + dz), (0.215, 0.11, 1.42 + dz),
             (0.09, 0.07, 1.49 + dz)], top, y)
    limb(B, (0, y, 1.46 + dz), (0, y, 1.55 + dz), 0.04, 0.04, skin)
    oval(B, [(0.06, 0.065, 1.52 + dz), (0.1, 0.108, 1.59 + dz), (0.1, 0.108, 1.68 + dz),
             (0.06, 0.065, 1.73 + dz)], skin, y)
    oval(B, [(0.108, 0.104, 1.655 + dz), (0.092, 0.095, 1.72 + dz), (0.045, 0.05, 1.755 + dz)], hair, y + 0.018)


def person_standing(B):
    top, trousers, skin = (0.30, 0.52, 0.50), (0.30, 0.36, 0.48), (0.82, 0.62, 0.48)
    upper(B, 0, 0, top, trousers, skin, (0.24, 0.17, 0.12))
    for s in (-1, 1):
        leg(B, [(s * 0.088, 0, 0.93), (s * 0.1, 0.01, 0.07)], trousers)
        shoe(B, s * 0.1, -0.16)
        arm(B, (s * 0.215, 0, 1.4), (s * 0.25, 0.015, 1.12), (s * 0.265, -0.005, 0.87), top, skin)


def person_walking(B):
    top, trousers, skin = (0.80, 0.66, 0.40), (0.33, 0.33, 0.35), (0.56, 0.39, 0.28)
    upper(B, 0, -0.02, top, trousers, skin, (0.13, 0.11, 0.1))
    leg(B, [(-0.09, 0, 0.91), (-0.095, -0.17, 0.5), (-0.095, -0.31, 0.08)], trousers)     # leading leg
    shoe(B, -0.095, -0.47)
    leg(B, [(0.09, 0, 0.91), (0.095, 0.11, 0.5), (0.095, 0.33, 0.15)], trousers)          # trailing, heel up
    shoe(B, 0.095, 0.21, 0.42)
    arm(B, (-0.215, 0, 1.38), (-0.255, 0.1, 1.12), (-0.265, 0.15, 0.89), top, skin)
    arm(B, (0.215, 0, 1.38), (0.255, -0.07, 1.11), (0.26, -0.21, 0.92), top, skin)
    solid(B, [[(-w, 0.08, z), (w, 0.08, z), (w, d, z), (-w, d, z)]                        # backpack
              for w, d, z in ((0.125, 0.22, 1.02), (0.135, 0.24, 1.2), (0.11, 0.19, 1.39))],
          "white", (0.34, 0.37, 0.42), (True, True))


def person_sitting(B):
    top, trousers, skin = (0.68, 0.36, 0.30), (0.62, 0.55, 0.43), (0.94, 0.76, 0.64)
    y = 0.05
    upper(B, y, -0.39, top, trousers, skin, (0.46, 0.31, 0.17))
    for s in (-1, 1):
        leg(B, [(s * 0.09, y, 0.56), (s * 0.1, -0.35, 0.56), (s * 0.105, -0.39, 0.08)], trousers)
        shoe(B, s * 0.105, -0.55)
        arm(B, (s * 0.215, y, 1.01), (s * 0.245, 0.06, 0.75), (s * 0.13, -0.14, 0.65), top, skin)


PEOPLE = {"person_standing": person_standing, "person_sitting": person_sitting, "person_walking": person_walking}