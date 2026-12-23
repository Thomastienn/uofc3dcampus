"""Curved ends and hull of the buses (build_bus.py): End is a front (or rear) face lofted from a plan curve and height
levels, so the windscreen, dome and bumper corners are round; hull() is the straight body between two ends.

S["sec"] = [(z, half width)] is the body's cross-section, underside to roof. An End's levels from S["zs"] (where the
roof edge starts to turn) up must use the section's own heights, so end and hull meet without a crack."""

import math

import propshapes as ps

import carkit as ck
from bus_kit import Y, pl


def width(S, z):
    return pl([(b, a) for b, a in S["sec"]], z)


def coarse(sec):
    """The section with one roof-edge step instead of all: what md draws."""
    return sec[:3] + sec[-1:]


def smooth(*faces):
    for f in faces:
        f.smooth = True


class End:
    """plan: [(x, d)] centre to side, d metres in from the end face; the last point is the hull's end. levels:
    [(z, off)]: how far the face leans in at z. u = arc length along the plan from the centre line, + is the +X side."""

    def __init__(self, S, front, plan, levels):
        self.S, self.front, self.plan, self.levels = S, front, plan, levels
        self.u = [0.0]
        for (xa, da), (xb, db) in zip([(0.0, plan[0][1])] + plan, plan):
            self.u.append(self.u[-1] + math.hypot(xb - xa, db - da))
        self.pts = [(0.0, plan[0][1])] + plan
        self.D = plan[-1][1]
        self.join = S["d0"] + self.D if front else S["d1"] - self.D

    def at(self, u, z, out=0.0):
        """3D point `out` in front of the face at arc length u and height z."""
        a, s = abs(u), 1 if u >= 0 else -1
        i = next((k for k in range(1, len(self.u)) if a <= self.u[k] + 1e-9), len(self.u) - 1)
        t = (a - self.u[i - 1]) / (self.u[i] - self.u[i - 1])
        (xa, da), (xb, db) = self.pts[i - 1], self.pts[i]
        n = math.hypot(xb - xa, db - da)
        nx, nd = (db - da) / n, -(xb - xa) / n
        off = pl(self.levels, z)
        x = (xa + t * (xb - xa)) * width(self.S, z) / self.S["W"] + nx * out
        d = off + (da + t * (db - da)) * (self.D - off) / self.D + nd * out
        return (s * x, Y(self.S, self.S["d0"] + d if self.front else self.S["d1"] - d), z)

    def normal(self, u):
        p, q = self.at(u, 1.0), self.at(u, 1.0, 1.0)
        return [b - a for a, b in zip(p, q)]

    def shell(self, P, look, top=None):
        """The face itself in hi and, with a coarser dome, in md: look(segment from the centre, level) -> look, levels
        counted on the full list; top: the flat roof piece behind it."""
        self._shell(P.hi, self.levels, look, top)
        drop = {z for z, _ in self.S["sec"][3:-1]}
        self._shell(P.md_only, [v for v in self.levels if v[0] not in drop], look, top)

    def _shell(self, B, levels, look, top):
        for s in (-1, 1):
            for i, (a, b) in enumerate(zip(self.u, self.u[1:])):
                for (z0, off), (z1, _) in zip(levels, levels[1:]):
                    lk = look(i, self.levels.index((z0, off)))
                    if lk:
                        n = self.normal(s * (a + b) / 2)
                        n[2] = 0.3 if z0 >= self.S["zs"] else 0
                        f = ps.face(B, [self.at(s * a, z0), self.at(s * b, z0), self.at(s * b, z1), self.at(s * a, z1)], lk, n)
                        f.smooth = lk != ck.GLASS          # a raked windscreen stays flat: shaded with the hood it goes white
        if top:
            z = self.levels[-1][0]
            ps.face(B, [self.at(-u, z) for u in self.u[:0:-1]] + [self.at(u, z) for u in self.u[1:]], top, (0, 0, 1))

    def band(self, B, u0, u1, lo, hi, look, out=0.005):
        """Strip from lo(u) to hi(u) (numbers or knots), split wherever the face bends."""
        cuts = {s * u for u in self.u for s in (-1, 1)} | {u for k in (lo, hi) if not isinstance(k, (int, float)) for u, _ in k}
        us = [u0] + sorted(u for u in cuts if u0 + 1e-4 < u < u1 - 1e-4) + [u1]
        for a, b in zip(us, us[1:]):
            m = (a + b) / 2
            zs = [pl(lo, m)] + [z for z, _ in self.levels if pl(lo, m) + 1e-3 < z < pl(hi, m) - 1e-3] + [pl(hi, m)] \
                if isinstance(lo, (int, float)) and isinstance(hi, (int, float)) else None
            rows = list(zip(zs, zs[1:])) if zs else [None]
            for r in rows:
                za0, zb0, za1, zb1 = (r[0], r[0], r[1], r[1]) if r else (pl(lo, a), pl(lo, b), pl(hi, a), pl(hi, b))
                e = 1e-6                                       # stay on this segment's side of a bend
                ps.face(B, [self.at(a + e, za0, out), self.at(b - e, zb0, out), self.at(b - e, zb1, out),
                            self.at(a + e, za1, out)], look, self.normal(m))

    def poly(self, B, pts, look, out=0.008):
        """Convex polygon [(u, z)] on one plane piece of the face."""
        return ps.face(B, [self.at(u, z, out) for u, z in pts], look, self.normal(sum(p[0] for p in pts) / len(pts)))

    def disc(self, B, u, z, r, look, n=10, out=0.010, rz=None):
        """Round lamp, flat, turned the way the face looks at u."""
        c, m = self.at(u, z, out), self.normal(u)
        ln = math.hypot(m[0], m[1])
        tx, ty = -m[1] / ln, m[0] / ln
        a = [2 * math.pi * (k + 0.5) / n for k in range(n)]
        return ps.face(B, [(c[0] + r * math.cos(t) * tx, c[1] + r * math.cos(t) * ty, z + (rz or r) * math.sin(t)) for t in a],
                       look, m)


def hull(P, S, d0, d1, side, edge, roof, caps=(None, None)):
    """Body between d0 and d1: flat sides, the turned roof edges (edge: the looks of its first step and of the rest),
    roof, dark underside; caps: looks of flat end faces."""
    _hull(P.hi, S, S["sec"], d0, d1, side, edge, roof, caps)
    _hull(P.md_only, S, coarse(S["sec"]), d0, d1, side, edge, roof, caps)


def _hull(B, S, sec, d0, d1, side, edge, roof, caps):
    n = len(sec)
    ring = lambda d: [(w, Y(S, d), z) for z, w in sec] + [(-w, Y(S, d), z) for z, w in sec[::-1]]
    a, b = ring(d0), ring(d1)
    for i in range(2 * n):
        j = (i + 1) % (2 * n)
        k = i if i < n - 1 else None if i == n - 1 else 2 * n - 2 - i
        lk = ck.TRIM if i == 2 * n - 1 else roof if i == n - 1 else side if k == 0 else edge[min(k, 2) - 1]
        q = [a[i], a[j], b[j], b[i]]
        m = [sum(c) / 4 for c in zip(*q)]
        f = ps.face(B, q, lk, (m[0], 0, m[2] - 1.5) if k != 0 else (m[0], 0, 0))
        if k:
            smooth(f)
    for ring_, lk, ny in ((a, caps[0], -1), (b, caps[1], 1)):
        if lk:
            ps.face(B, ring_, lk, (0, ny, 0))
