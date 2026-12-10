"""Building entrances for the remodel kit (re-exported by archkit as ak.entrance, ak.rod).

    ak.entrance(K, w, u0, u1, z=0.0, doors=2, ...)

The caller leaves the facade hole u0..u1 x z..top empty (no wall, glass or bars there); entrance()
fills it. LOD: lo_only = flat glass in the wall plane (only when recessed); md = recess returns,
soffit and floor, glass, storefront frame, canopy, landing, steps, ramp; hi = door leaves, pulls,
push bars, handrails, door-opener post. Materials are names or (name, (r, g, b)) for a tinted
shade, so an entrance reuses the building's own <= 8 library materials.
No two parts share a face plane (REMODEL.md z-fighting rules)."""

import math

from archgeo import Kit, Wall


def _m(spec):
    return (spec, (1.0, 1.0, 1.0)) if isinstance(spec, str) else spec


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def _unit(v):
    n = math.hypot(*v)
    return [c / n for c in v]


def rod(K, tag, mat, p, q, r=0.025):
    """Square bar of half-width r from 3D point p to q, any direction (sloped rails, struts, hangers)."""
    d = _unit([b - a for a, b in zip(p, q)])
    s = _unit(_cross(d, (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0)))
    t = _cross(s, d)
    ring = lambda c: [tuple(c[i] + r * (a * s[i] + b * t[i]) for i in range(3)) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    A, B = ring(p), ring(q)
    for i in range(4):
        j = (i + 1) % 4
        K.face(tag, mat, [A[i], A[j], B[j], B[i]], [(A[i][k] + A[j][k]) / 2 - p[k] for k in range(3)])
    K.face(tag, mat, A, [-c for c in d])
    K.face(tag, mat, B, d)


def _layout(u0, u1, doors, leaf, at, mid=0.1):
    """Door leaves in pairs (an odd count ends with a single) centred at `at`, a `mid` m mullion between
    pairs -> (leaves [(a, b)], frame verticals [(u, half width)]). Sidelights fill the rest, mullions
    <= 1.5 m apart. Verticals stop 1 cm short of leaves and the opening edges."""
    groups = [2] * (doors // 2) + [1] * (doors % 2)
    span = doors * leaf + (len(groups) - 1) * mid
    d0 = (at if at is not None else (u0 + u1) / 2) - span / 2
    assert u0 + 0.09 <= d0 and d0 + span <= u1 - 0.09, "doors do not fit the opening"
    ja, jb = u0 + 0.045, u1 - 0.045                            # jambs, 7 cm
    leaves, cols, u = [], [(ja, 0.035), (jb, 0.035)], d0
    if d0 - ja > 0.2:
        cols.append((d0 - 0.045, 0.035))
    for i, g in enumerate(groups):
        leaves += [(u + k * leaf, u + (k + 1) * leaf) for k in range(g)]
        u += g * leaf
        if i < len(groups) - 1:
            cols.append((u + mid / 2, mid / 2 - 0.01))
            u += mid
    if jb - u > 0.2:
        cols.append((u + 0.045, 0.035))
    for a, b in ((ja + 0.035, d0 - 0.08), (u + 0.08, jb - 0.035)):    # sidelight mullions
        k = math.ceil((b - a) / 1.5 - 1e-9)
        cols += [(a + i * (b - a) / k, 0.03) for i in range(1, k)] if b - a > 0.3 else []
    return leaves, sorted(cols)


def entrance(K, w, u0, u1, z=0.0, doors=2, leaf=0.95, at=None, head=2.4, top=None, recess=0.3,
             glass="cf_glass_clear", frame="cf_mullion_silver", wall=None, stone=None, transom=None,
             canopy=None, steps=None, ramp=None, opener=None):
    """Storefront entrance in wall w over u0..u1, floor at z, door heads at `head`, opening top at
    `top` (default head + 0.6; a gap over 0.3 m above the head is transom glass in panels <= 1.5 m
    tall, otherwise the doors run to the top).
    doors: leaf count (pairs, odd -> one single), each `leaf` m wide, centred at u `at`.
    recess: storefront depth behind the wall plane; returns and soffit in `wall`, floor in `stone`.
    glass: glazing, or an opaque panel material for solid service doors. transom: rgb tint of the
    transom glass (e.g. dark), None = as `glass`.
    canopy: dict(out, z (top), thick=0.2, fascia=0 (front band height), u=(a, b), cols=[u], mat, soffit).
    steps: dict(ground, n, run=0.33, landing=2.0, u=(a, b), rails=[u]): landing at z, n risers down to ground.
    ramp: dict(length, drop, width=1.5, side=1): along the wall from the landing end (side=1: +u end).
    opener: (u, o) of an accessible door-opener push-button post."""
    top = head + 0.6 if top is None else top
    tr = top - head > 0.3                                       # transom above the doors
    G, F, Wm, S = _m(glass), _m(frame), _m(wall or frame), _m(stone or frame)
    P, t, n, g = w.p, (*w.t, 0), (*w.n, 0), -recess
    nt = tuple(-c for c in t)

    def box(tag, spec, *a, **kw):
        with K.tinted(spec[1]):
            w.box(K, tag, spec[0], *a, **kw)

    def face(tag, spec, pts, facing):
        with K.tinted(spec[1]):
            K.face(tag, spec[0], pts, facing)

    def quad(tag, spec, a, b, z0, z1, o):
        face(tag, spec, [P(a, o, z0), P(b, o, z0), P(b, o, z1), P(a, o, z1)], n)

    # ---- opening: lo flat glass, md recess + glazing
    if recess > 0:
        quad("lo_only", G, u0, u1, z, top, 0)
        face("md", Wm, [P(u0, 0, z), P(u0, g, z), P(u0, g, top), P(u0, 0, top)], t)
        face("md", Wm, [P(u1, 0, z), P(u1, g, z), P(u1, g, top), P(u1, 0, top)], nt)
        face("md", Wm, [P(u0, 0, top), P(u1, 0, top), P(u1, g, top), P(u0, g, top)], (0, 0, -1))
        face("md", S, [P(u0, 0, z), P(u1, 0, z), P(u1, g, z), P(u0, g, z)], (0, 0, 1))
    gtag = "md" if recess > 0 else "lo"
    quad(gtag, G, u0, u1, z, head if tr else top, g)
    if tr:
        quad(gtag, (G[0], tuple(a * b for a, b in zip(G[1], transom or (1, 1, 1)))), u0, u1, head, top, g)

    # ---- storefront frame (md): verticals, 20 % shallower horizontals running through them
    leaves, cols = _layout(u0, u1, doors, leaf, at)
    for c, h in cols:
        box("md", F, c - h, c + h, z + 0.01, top - 0.01, g - 0.04, g + 0.08, back=True)
    k = max(1, math.ceil((top - head - 0.1) / 1.5 - 1e-9))
    zs = [head + 0.05 + i * (top - head - 0.05) / k for i in range(k)] if tr else []
    for zz in zs + [top - 0.065]:                             # top face 5 mm under the vertical tops
        box("md", F, u0 + 0.02, u1 - 0.02, zz - 0.05, zz + 0.05, g - 0.032, g + 0.064, back=True)
    for (a, ha), (b, hb) in zip(cols, cols[1:]):                # sidelight bottom rails
        if not any(a < (la + lb) / 2 < b for la, lb in leaves):     # no rail under a door leaf
            box("md", F, a + ha - 0.01, b - hb + 0.01, z + 0.015, z + 0.12, g - 0.032, g + 0.064, back=True)

    # ---- door leaves (hi): stiles, rails, kick plate, outside pull, push bar seen through the glass
    edges = [round(x, 6) for ab in leaves for x in ab]
    meet = {e for e in edges if edges.count(e) == 2}            # meeting stiles of a pair
    hd = head - 0.01 if tr else top - 0.12
    for a, b in leaves:
        for s0, s1 in ((a + 0.01, a + 0.1), (b - 0.1, b - 0.01)):
            box("hi", F, s0, s1, z + 0.015, hd, g - 0.02, g + 0.05, back=True)
        for z0, z1 in ((z + 0.02, z + 0.26), (hd - 0.12, hd - 0.005)):       # ends sunk 1 cm into the stiles
            box("hi", F, a + 0.09, b - 0.09, z0, z1, g - 0.016, g + 0.04, back=True)
        pu = a + 0.055 if round(a, 6) in meet else b - 0.055      # pull on the lock (meeting) stile
        box("hi", F, pu - 0.017, pu + 0.017, z + 0.85, z + 1.55, g + 0.09, g + 0.125, back=True)
        for zz in (z + 0.95, z + 1.45):                         # pull standoffs
            box("hi", F, pu - 0.01, pu + 0.01, zz - 0.01, zz + 0.01, g + 0.04, g + 0.1)
        box("hi", F, a + 0.12, b - 0.12, z + 0.98, z + 1.05, g - 0.11, g - 0.07, back=True)
        for c0, c1 in ((a + 0.03, a + 0.13), (b - 0.13, b - 0.03)):  # push-bar end caps, sunk into the stiles
            box("hi", F, c0, c1, z + 0.96, z + 1.07, g - 0.115, g - 0.01, back=True)

    # ---- canopy (md) with fascia band and columns
    if canopy:
        c = dict(thick=0.2, fascia=0.0, u=(u0 - 0.3, u1 + 0.3), cols=(), mat=frame, soffit=None) | canopy
        ca, cb, out, zt = *c["u"], c["out"], c["z"]
        Cm, Cs = _m(c["mat"]), _m(c["soffit"] or c["mat"])
        with K.tinted(Cm[1]):
            w.box(K, "md", Cm[0], ca, cb, zt - c["thick"], zt, 0, out, bottom=Cs[0])
        if c["fascia"] > c["thick"]:
            box("md", Cm, ca - 0.02, cb + 0.02, zt - c["fascia"], zt + 0.03, out - 0.08, out + 0.02, back=True)
        for cu in c["cols"]:
            box("md", Cm, cu - 0.1, cu + 0.1, z - 0.1, zt - c["thick"] + 0.05, out - 0.45, out - 0.25, back=True)

    # ---- landing, steps, ramp (md); handrails (hi)
    if steps:
        s = dict(run=0.33, landing=2.0, u=(u0 - 0.5, u1 + 0.5), rails=()) | steps
        sa, sb, L, run, nr, gr = *s["u"], s["landing"], s["run"], s["n"], s["ground"]
        assert nr >= 2 and gr < z
        rise, base = (z - gr) / nr, gr - 0.3
        os_ = [L + i * run for i in range(nr)]                    # riser planes
        hs = [z - i * rise for i in range(nr + 1)]                # hs[i]: tread height before riser i
        oe = os_[-1]
        rail_z = lambda o: z + 0.9 - (min(max(o, L), oe) - L) * (z - gr - rise) / (oe - L)
        face("md", S, [P(sa, 0, z), P(sb, 0, z), P(sb, L, z), P(sa, L, z)], (0, 0, 1))
        for i, o in enumerate(os_):
            quad("md", S, sa, sb, base if i == nr - 1 else hs[i + 1], hs[i], o)
            if i < nr - 1:
                face("md", S, [P(sa, o, hs[i + 1]), P(sb, o, hs[i + 1]), P(sb, o + run, hs[i + 1]), P(sa, o + run, hs[i + 1])], (0, 0, 1))
        for u, f in ((sa, nt), (sb, t)):
            face("md", S, [P(u, 0, base), P(u, L, base), P(u, L, z), P(u, 0, z)], f)
            for i, o in enumerate(os_[:-1]):
                face("md", S, [P(u, o, base), P(u, o + run, base), P(u, o + run, hs[i + 1]), P(u, o, hs[i + 1])], f)
        for u in s["rails"]:                                      # handrail: landing, flight, bottom extension
            pts = [P(u, L - 0.3, z + 0.9), P(u, L, z + 0.9), P(u, oe, rail_z(oe)), P(u, oe + 0.3, rail_z(oe))]
            for p, q in zip(pts, pts[1:]):
                rod(K, "hi", F[0], p, q, 0.022)
            mid = L + (nr // 2) * run - run / 2                     # on a tread, mid flight
            for o, h in ((L - 0.25, z), (mid, hs[nr // 2]), (oe + 0.25, gr)):
                box("hi", F, u - 0.025, u + 0.025, h - 0.05, rail_z(o) - 0.01, o - 0.025, o + 0.025, back=True)
        if ramp:
            r = dict(width=1.5, side=1) | ramp
            ua, W, zr = sb if r["side"] > 0 else sa, r["width"], z - r["drop"]
            ue = ua + r["side"] * r["length"]
            assert W < L
            face("md", S, [P(ua, 0, z), P(ua, W, z), P(ue, W, zr), P(ue, 0, zr)], (0, 0, 1))
            face("md", S, [P(ua, W, base), P(ue, W, min(base, zr - 0.3)), P(ue, W, zr), P(ua, W, z)], n)
            face("md", S, [P(ue, 0, zr - 0.3), P(ue, W, zr - 0.3), P(ue, W, zr), P(ue, 0, zr)], t if r["side"] > 0 else nt)
            rod(K, "hi", F[0], P(ua, W - 0.08, z + 0.9), P(ue, W - 0.08, zr + 0.9), 0.022)
            m = max(1, round(r["length"] / 1.5))
            for i in range(m + 1):
                d = min(i * r["length"] / m, r["length"] - 0.03)
                uu, h = ua + r["side"] * d, z - r["drop"] * d / r["length"]
                box("hi", F, uu - 0.025, uu + 0.025, h - 0.05, h + 0.89, W - 0.105, W - 0.055, back=True)

    # ---- accessible door-opener post (hi): post, push-button plate
    if opener:
        ou, oo = opener
        box("hi", F, ou - 0.05, ou + 0.05, z - 0.05, z + 1.1, oo - 0.05, oo + 0.05, back=True)
        with K.tinted((0.35, 0.45, 0.8)):
            box("hi", F, ou - 0.04, ou + 0.04, z + 0.85, z + 1.0, oo + 0.04, oo + 0.07)


# ----------------------------------------------------------- self-check ----
def _selfcheck():
    leaves, cols = _layout(0, 6, 4, 0.95, 3.0)
    assert len(leaves) == 4 and abs(leaves[0][0] - 1.05) < 1e-9 and abs(leaves[-1][1] - 4.95) < 1e-9
    for (a, ha), (b, hb) in zip(cols, cols[1:]):                  # frame verticals never touch ...
        assert a + ha < b - hb - 0.005, (a, b)
    for la, lb in leaves:                                         # ... nor cover a door leaf
        assert all(c + h <= la - 0.009 or c - h >= lb + 0.009 for c, h in cols), (la, lb)
    K = Kit()
    w = Wall((0, 0), (10, 0))                                     # faces -y
    entrance(K, w, 2, 8, doors=4, recess=0.4, top=4.0, wall="wall", stone="stone", transom=(0.5, 0.5, 0.5),
             canopy=dict(out=2.5, z=4.5, fascia=0.5, cols=[2.5]),
             steps=dict(ground=-0.8, n=5, landing=2.6, rails=[5.0]), ramp=dict(length=9, drop=0.5), opener=(7.5, 1.2))
    assert K.parts[("lo_only", "cf_glass_clear")] and K.parts[("md", "cf_glass_clear")]
    assert not any(t == "lo" for t, _ in K.parts), "a recessed entrance adds nothing to lo"
    for (tag, mat), fs in K.parts.items():                        # glass only in the wall (lo) or storefront plane
        if mat == "cf_glass_clear":
            assert all(abs(p[1] - (0 if tag == "lo_only" else 0.4)) < 1e-9 for f in fs for p in f), tag
    tr = [f for f, c in zip(K.parts[("md", "cf_glass_clear")], K.cols[("md", "cf_glass_clear")]) if c == (0.5, 0.5, 0.5)]
    assert len(tr) == 1 and min(p[2] for p in tr[0]) == 2.4
    stone = [p for f in K.parts[("md", "stone")] for p in f]
    assert abs(min(p[2] for p in stone) + 1.1) < 1e-9 and abs(min(p[1] for p in stone) + 2.6 + 4 * 0.33) < 1e-9
    K2 = Kit()
    entrance(K2, w, 2, 4, doors=1, recess=0, top=2.45)              # flush single door, no transom
    assert K2.parts[("lo", "cf_glass_clear")] and ("lo_only", "cf_glass_clear") not in K2.parts
    assert max(p[2] for f in K2.parts[("hi", "cf_mullion_silver")] for p in f) < 2.45 - 0.11
    K3 = Kit()
    entrance(K3, w, 2, 4, leaf=0.85, recess=0.1)                    # pair fills the opening: no sill rail across it
    assert not any(0.005 < min(p[2] for p in f) < 0.13 and max(p[0] for p in f) - min(p[0] for p in f) > 0.5
                   for f in K3.parts[("md", "cf_mullion_silver")])
    print("archentry self-check ok:", {f"{t}.{m}": len(fs) for (t, m), fs in sorted(K.parts.items())})


if __name__ == "__main__":
    _selfcheck()
