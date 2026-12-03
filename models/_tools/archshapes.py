"""Plan shapes and curved/sloped surfaces for archkit, pure python (no bpy). Promoted from
models/MSC/build.py; import through archkit (`import archkit as ak`). Rings are CCW (x, y).

    python3 models/_tools/archshapes.py      # self-check
"""

import math

from archgeo import Kit, Wall, newell, prism, punched, walls


# ---------------------------------------------------------------- plans ----
def rotate(pts, deg, c=(0.0, 0.0)):
    """Points turned `deg` CCW about c. Lay a plan out on its own grid (u, v), then rotate it into
    the model frame (x east, y north) by the grid's angle from east."""
    a = math.radians(deg)
    co, si = math.cos(a), math.sin(a)
    return [(c[0] + (x - c[0]) * co - (y - c[1]) * si, c[1] + (x - c[0]) * si + (y - c[1]) * co) for x, y in pts]


def circle(c, r, n=16):
    """CCW n-gon of radius r about c, first vertex towards +x."""
    return [(c[0] + r * math.cos(2 * math.pi * i / n), c[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def half_round(c, r, back, facing=90.0, n=8):
    """Half-round stair tower plan: semicircle of radius r about c bulging towards `facing` (degrees
    CCW from +x), straight sides running `back` m the other way into the building. CCW."""
    f = math.radians(facing)
    arc = [(c[0] + r * math.cos(f - math.pi / 2 + math.pi * i / n), c[1] + r * math.sin(f - math.pi / 2 + math.pi * i / n))
           for i in range(n + 1)]
    bx, by = -back * math.cos(f), -back * math.sin(f)
    return arc + [(arc[-1][0] + bx, arc[-1][1] + by), (arc[0][0] + bx, arc[0][1] + by)]


def stadium(c, half_w, half_l, n=8, deg=0.0):
    """Stadium (two half-circles of radius half_w joined by straight sides) about c, long axis along
    +y turned `deg` CCW; straight part 2 * half_l long. Shrink it in steps for an oval vault skylight."""
    top = [(c[0] + half_w * math.cos(math.pi * i / n), c[1] + half_l + half_w * math.sin(math.pi * i / n)) for i in range(n + 1)]
    bot = [(2 * c[0] - x, 2 * c[1] - y) for x, y in top]
    return rotate(top + bot, deg, c)


def inside(p, poly):
    """Point p inside polygon poly (even-odd rule)."""
    hit = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > p[1]) != (y1 > p[1]) and p[0] < x0 + (p[1] - y0) * (x1 - x0) / (y1 - y0):
            hit = not hit
    return hit


def on_ring(p, pts, tol=0.05, closed=True):
    """Point p lies within tol of an edge of polyline pts (e.g. is this edge shared with the storey above?)."""
    for a, b in zip(pts, pts[1:] + (pts[:1] if closed else [])):
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
        if math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) < tol:
            return True
    return False


# ------------------------------------------------------ sloped / curved ----
def loft(K, tag, mat, lo, zlo, hi, zhi):
    """Sloped band between two matching CCW rings (same vertex count) at zlo and zhi, facing out:
    glazing leaning in (hi = ak.offset_ring(lo, -lean)), mansards, flared eaves, dome rings."""
    for i in range(len(lo)):
        j = (i + 1) % len(lo)
        dx, dy = lo[j][0] - lo[i][0], lo[j][1] - lo[i][1]
        K.face(tag, mat, [(*lo[i], zlo), (*lo[j], zlo), (*hi[j], zhi), (*hi[i], zhi)], (dy, -dx, 0))


def loft_stack(K, tag, mat, layers, cap=True):
    """loft() through [(ring, z), ...] bottom to top, flat top on the last ring: oval vault skylight
    (shrinking stadium() rings), stepped or curved roofs."""
    for (a, za), (b, zb) in zip(layers, layers[1:]):
        loft(K, tag, mat, a, za, b, zb)
    if cap:
        K.poly(tag, mat, layers[-1][0], layers[-1][1])


def dome(K, c, r, z, rise, mat, n=12, steps=3, tag="lo"):
    """Dome on a circle of radius r at height z, `rise` tall: quarter-ellipse rings (to 78 deg) and a
    small flat top. Add a curb with ak.prism(K, ak.circle(c, r, n), z - h, z, frame) if needed."""
    a = [math.radians(78) * k / steps for k in range(steps + 1)]
    loft_stack(K, tag, mat, [(circle(c, r * math.cos(t), n), z + rise * math.sin(t) / math.sin(a[-1])) for t in a])


def vault(K, a, b, width, z, rise, mat, n=6, end=None, tag="lo"):
    """Barrel vault: half-elliptic roof `width` wide and `rise` tall, springing at z, its axis the
    line a -> b. End walls (semi-ellipses) in `end` material, default mat; end=False: none."""
    w = Wall(a, b)
    prof = [(width / 2 * math.cos(math.pi * k / n), z + rise * math.sin(math.pi * k / n)) for k in range(n + 1)]
    for k, ((o0, z0), (o1, z1)) in enumerate(zip(prof, prof[1:])):
        m = math.pi * (k + 0.5) / n
        K.face(tag, mat, [w.p(0, o0, z0), w.p(w.L, o0, z0), w.p(w.L, o1, z1), w.p(0, o1, z1)],
               (w.n[0] * math.cos(m), w.n[1] * math.cos(m), math.sin(m)))
    if end is not False:
        K.face(tag, end or mat, [w.p(0, o, zz) for o, zz in prof], (-w.t[0], -w.t[1], 0))
        K.face(tag, end or mat, [w.p(w.L, o, zz) for o, zz in prof], (w.t[0], w.t[1], 0))


def slope_bars(K, lo, zlo, hi, zhi, mat, pitch=1.6, width=0.08, proud=0.03, tag="hi"):
    """Glazing bars on a loft(lo -> hi, hi = an inward offset of lo): a `width` strip `proud` m in
    front of the glass every `pitch` m, running straight up the slope; skipped past mitred corners."""
    for i in range(len(lo)):
        j = (i + 1) % len(lo)
        w, wi = Wall(lo[i], lo[j]), Wall(hi[i], hi[j])
        lean = (lo[i][0] - hi[i][0]) * w.n[0] + (lo[i][1] - hi[i][1]) * w.n[1]
        rise, k = zhi - zlo, int(w.L // pitch)
        sl = math.hypot(lean, rise)
        nn = (w.n[0] * rise / sl, w.n[1] * rise / sl, lean / sl)
        for m in range(1, k + 1):
            u = w.L * m / (k + 1)
            p, q = [*w.p(u, 0, 0)[:2], zlo], [*w.p(u, -lean, 0)[:2], zhi]
            s_ = (q[0] - wi.a[0]) * wi.t[0] + (q[1] - wi.a[1]) * wi.t[1]
            if not 0.1 < s_ < wi.L - 0.1:
                continue
            t = (*w.t, 0)
            K.face(tag, mat, [[e[d] + nn[d] * proud + s * t[d] * width / 2 for d in range(3)]
                              for e, s in ((p, -1), (p, 1), (q, 1), (q, -1))], nn)


def cylinder(K, c, r, z0, z1, mat, top=None, n=16, frame=None, transoms=(), windows=(), glass=None,
             facets=None, width=0.6, tag="lo"):
    """Round tower or glass drum: n-sided prism (tag) with an optional flat top.
    frame: a mullion on every facet edge plus a bar across each facet at every `transoms` z (md).
    windows: (z_sill, z_head) rows punched (ak.punched, recessed) into the `facets` indices (default
    all), each opening `width` x the facet length, in `glass`; the other facets stay flat (lo)."""
    ring = circle(c, r, n)
    if windows:
        for i, w in enumerate(walls(ring)):
            if facets is None or i in facets:
                m = w.L * (1 - width) / 2
                punched(K, w, z0, z1, mat, [(m, w.L - m, a, b) for a, b in windows], glass, depth=0.1)
            else:
                w.quad(K, tag, mat, 0, w.L, z0, z1)
        if top:
            K.poly(tag, top, ring, z1)
    else:
        prism(K, ring, z0, z1, mat, top, tag)
    for w in walls(ring) if frame else ():
        w.box(K, "md", frame, -0.04, 0.04, z0, z1, 0, 0.08)
        for z in transoms:
            w.box(K, "md", frame, 0.04, w.L - 0.04, z, z + 0.08, 0, 0.06)


# ----------------------------------------------------------- self-check ----
def _selfcheck():
    area = lambda pts: sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1])) / 2
    for shape in (circle((1, 2), 3), half_round((0, 0), 2, 5, 270), stadium((0, 0), 2, 6, deg=30)):
        assert area(shape) > 0, shape
    assert abs(area(stadium((0, 0), 2, 6)) - (math.pi * 4 + 48)) < 1.0
    assert all(math.dist(p, q) < 1e-9 for p, q in zip(rotate([(1, 0)], 90), [(0, 1)]))
    hr = half_round((0, 0), 2, 5, 90)
    assert inside((0, 1.5), hr) and inside((0, -4), hr) and not inside((0, 2.5), hr)
    assert on_ring((0, -5), hr) and not on_ring((0, 0), hr)
    K = Kit()
    dome(K, (0, 0), 4, 10, 3, "glass")
    vault(K, (0, 0), (20, 0), 6, 8, 2, "glass", end="wall")
    sq = [(0, 0), (10, 0), (10, 10), (0, 10)]
    inner = [(1, 1), (9, 1), (9, 9), (1, 9)]
    loft(K, "lo", "glass", sq, 0, inner, 2)
    slope_bars(K, sq, 0, inner, 2, "bar")
    assert all(newell(f)[2] > -1e-9 for f in K.parts[("lo", "glass")]), "roof face points down"
    assert abs(max(p[2] for f in K.parts[("lo", "glass")] for p in f) - 13) < 1e-9
    assert len(K.parts[("hi", "bar")]) == 4 * 6 and all(newell(f)[2] > 0 for f in K.parts[("hi", "bar")])
    cylinder(K, (0, 0), 3, 0, 9, "conc", "roof", n=8, windows=[(1, 2.5), (5, 6.5)], glass="g", facets=(0, 4))
    cylinder(K, (20, 0), 3, 0, 9, "g", n=8, frame="frame", transoms=(3, 6))
    assert len(K.parts[("lo", "conc")]) == 6 and K.parts[("md", "g")] and len(K.parts[("md", "frame")]) == 8 * 3 * 5
    print("archshapes self-check ok:", {f"{t}.{m}": len(fs) for (t, m), fs in sorted(K.parts.items())})


if __name__ == "__main__":
    _selfcheck()
