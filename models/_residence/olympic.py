"""Parts shared by Glacier and Olympus Halls (1988 athletes' village pair): brick ground floor, tan
stucco above, bay windows under gablets, dark low-pitched roofs and a gabled entrance porch."""

import math

import bmesh
import numpy as np

import reskit as rk
from reskit import mk

STOREY = 2.9
UP = (0, 0, 1)

BRICK = (0.61, 0.50, 0.47)          # brick_buff darkened to red-brown [seen]
STUCCO = (0.69, 0.57, 0.47)         # neutral: tan stucco [seen]
CREAM = (0.86, 0.77, 0.61)          # neutral: bay panels, pediments, window surrounds [seen]
ROOF = (0.34, 0.29, 0.27)           # roof_membrane darkened: brown roofing [seen]
FASCIA = (0.24, 0.20, 0.19)


def window(W, u, z, w=1.5, h=1.35, off=0.0, frame=CREAM, rim=0.16):
    rk.window(W, u - w / 2, z, w, h, frame=frame, off=off, rim=rim)
    W.quad(u - 0.03, u + 0.03, z, z + h, "neutral", off=off + 0.11, tint=FASCIA)


def tri(B, pts, tile, tint, facing=None):
    uv = B.uv_flat(tile, pts)
    if uv is None:                                      # strip tile: flat sample from its middle
        lo, hi = B.strip(tile)
        uv = [(p[0] / 8.0, lo + (hi - lo) * ((p[1] / 8.0) % 1.0)) for p in pts]
    f = B.face(pts, uv, tint, facing=facing)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def gablet(B, W, u0, u1, front, eave, rise=1.35):
    """Cream pediment with a dark arch on the bay front, and its little roof running back."""
    mid = (u0 + u1) / 2
    n = (W.n[0], W.n[1], 0)
    tri(B, [W.p(u0, front, eave), W.p(u1, front, eave), W.p(mid, front, eave + rise)], "neutral", CREAM, n)
    arch = [W.p(mid + 0.75 * math.cos(a), front + 0.03, eave + 0.05 + 0.5 * math.sin(a))
            for a in np.linspace(0, math.pi, 6)]
    tri(B, arch, "neutral", STUCCO, n)
    peak, back = eave + rise + 0.12, -3.2
    for u in (u0 - 0.25, u1 + 0.25):
        tri(B, [W.p(u, front + 0.25, eave - 0.1), W.p(mid, front + 0.25, peak), W.p(mid, back, peak),
                W.p(u, back, eave - 0.1)], "roof_membrane", ROOF, UP)


def bay(B, W, c, eave, w=3.5, out=0.95):
    """Three-sided bay window from the first floor to the eave [seen]; wide window below it."""
    u0, u1, side = c - w / 2, c + w / 2, 0.75
    pts = [W.p(u0, 0, 0), W.p(u0 + side, out, 0), W.p(u1 - side, out, 0), W.p(u1, 0, 0)]
    faces = [mk.Wall(B, a[:2], b[:2]) for a, b in zip(pts, pts[1:])]
    for k, F in enumerate(faces):
        F.quad(0, None, STOREY, eave, "neutral", tint=CREAM)
        for s in range(1, round(eave / STOREY)):
            z = s * STOREY + 0.95
            F.quad(0.1, F.L - 0.1, z, z + 1.45, "glass_black", off=0.05)
            if k == 1:
                F.quad(F.L / 2 - 0.03, F.L / 2 + 0.03, z, z + 1.45, "neutral", off=0.09, tint=FASCIA)
    B.poly([p[:2] for p in pts], STOREY, "neutral", up=False, tint=STUCCO)
    window(W, c, 0.85, 2.7, 1.5, frame=None)
    gablet(B, W, u0 + 0.25, u1 - 0.25, out, eave)


def walls(B, ring, eave, skip=lambda W: False, bayed=()):
    """Brick ground floor, stucco above; long walls split into ~7.5 m sections that carry a bay
    or two windows in turn, punched windows elsewhere. bayed: midpoints of walls that must have a bay."""
    flip = 0
    for W in mk.walls(B, ring):
        if skip(W):
            continue
        W.quad(0, None, eave - 0.28, eave, "neutral", off=0.04, tint=FASCIA)
        W.quad(0, None, 0, STOREY, "brick_buff", tint=BRICK, stack=True)
        W.quad(0, None, STOREY, eave, "neutral", tint=STUCCO)
        W.quad(0, None, STOREY - 0.08, STOREY + 0.08, "neutral", off=0.03, tint=FASCIA)
        if W.L < 2.4:
            continue
        n = max(1, round(W.L / 7.5)) if W.L >= 11 else 1
        for i in range(n):
            S = mk.Wall(B, W.p(W.L * i / n, 0, 0)[:2], W.p(W.L * (i + 1) / n, 0, 0)[:2])
            wide = S.L >= 5.6
            flip += wide
            forced = any(math.dist(S.p(S.L / 2, 0, 0)[:2], p) < 1.0 for p in bayed)
            if forced or wide and (flip % 2 or S.L >= 8.5):
                bay(B, S, S.L / 2, eave)
                cols = [0.95, S.L - 0.95] if S.L >= 8.5 else []
                for u in (S.L / 2 - 2.0, S.L / 2 + 2.0):        # brick piers flanking the bay
                    S.quad(u - 0.25, u + 0.25, STOREY + 0.08, eave - 0.28, "brick_buff", off=0.04, tint=BRICK)
            else:
                cols = rk.bays(S.L, 2.9) or [S.L / 2]
            for u in cols:
                for k in range(round(eave / STOREY)):
                    window(S, u, k * STOREY + 0.95, min(1.4, S.L - 1.0), frame=CREAM if k else None)


def _mitred(line, h):
    """Offset an open polyline h to its left (negative: right), mitred."""
    out = []
    d = [np.subtract(b, a) / math.dist(a, b) for a, b in zip(line, line[1:])]
    for i, p in enumerate(line):
        a, b = d[max(i - 1, 0)], d[min(i, len(d) - 1)]
        na, nb = np.array((-a[1], a[0])), np.array((-b[1], b[0]))
        out.append(tuple(np.add(p, (na + nb) * h / (1 + float(na @ nb)))))
    return out


def roof(B, ridge, h, eave, top):
    """Hip roof swept along a ridge polyline: eaves h to each side, hipped h past both ends."""
    def past(a, b):
        return tuple(np.add(a, np.subtract(a, b) / math.dist(a, b) * h))
    line = [past(ridge[0], ridge[1]), *ridge[1:-1], past(ridge[-1], ridge[-2])]
    left, right = _mitred(line, h), _mitred(line, -h)
    crest = [(*p, top) for p in ridge]
    for edge, sign in ((left, 1), (right, -1)):
        e = [(*p, eave) for p in edge]
        for i in range(len(ridge) - 1):
            tri(B, [e[i], e[i + 1], crest[i + 1], crest[i]], "roof_membrane",
                ROOF if i % 2 else tuple(c * 0.9 for c in ROOF), UP)
        for a, b in zip(edge, edge[1:]):
            mk.Wall(B, *((b, a) if sign > 0 else (a, b))).quad(0, None, eave - 0.3, eave, "neutral", tint=FASCIA)
    for i, j in ((0, 0), (-1, -1)):                     # hip ends
        a, b = (*left[i], eave), (*right[j], eave)
        tri(B, [a, b, crest[i]], "roof_membrane", ROOF, UP)
        mk.Wall(B, *((a[:2], b[:2]) if i == 0 else (b[:2], a[:2]))).quad(0, None, eave - 0.3, eave, "neutral", tint=FASCIA)


def cap(B, ring, eave):
    """Closes the top of the walls where the footprint sticks out past the roof sweep."""
    B.poly(ring, eave - 0.02, "roof_membrane", tint=FASCIA)


def porch(B, site, at, toward, width=4.6, depth=5.0):
    """Gabled entrance porch on round columns with a cream arched front; `at` on the wall."""
    d = np.divide(toward, np.hypot(*toward))
    side = np.array((-d[1], d[0]))
    tip = np.add(at, d * depth)
    g = site.ground(*tip)
    a, b = tuple(tip - side * width / 2), tuple(tip + side * width / 2)
    W = mk.Wall(B, a, b)
    if np.dot(W.n, d) < 0:
        W = mk.Wall(B, b, a)
    eave = g + 2.9
    for u in (0.45, W.L - 0.45):
        x, y = W.p(u, -0.35, 0)[:2]
        ring = [(x + 0.22 * math.cos(i * math.pi / 4), y + 0.22 * math.sin(i * math.pi / 4)) for i in range(8)]
        for C in mk.walls(B, ring):
            C.quad(0, None, -site.drop, eave, "concrete")
    n = (W.n[0], W.n[1], 0)
    mid, rise = W.L / 2, 1.7
    arch = [(mid + 1.35 * math.cos(t), eave + 0.85 * math.sin(t)) for t in np.linspace(0, math.pi, 7)]
    front = [(0, eave), (mid, eave + rise), (W.L, eave)]
    outline = [front[0], *arch[::-1], front[2], front[1]]
    tri(B, [W.p(u, 0, z) for u, z in outline], "neutral", CREAM, n)
    for u in (-0.3, W.L + 0.3):
        tri(B, [W.p(u, 0.3, eave - 0.1), W.p(mid, 0.3, eave + rise + 0.18),
                W.p(mid, -depth - 0.4, eave + rise + 0.18), W.p(u, -depth - 0.4, eave - 0.1)],
            "roof_membrane", ROOF, UP)
    back = mk.Wall(B, W.p(0, -depth + 0.1, 0)[:2], W.p(W.L, -depth + 0.1, 0)[:2])
    back.quad(0.2, back.L - 0.2, g, g + 2.6, "storefront", off=0.12, tint=(0.8, 0.75, 0.7))
