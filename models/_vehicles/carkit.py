"""Parked-car kit for build_vehicles.py: a car is a lofted body, a greenhouse, four wheels, lamps and
mirrors, described by a spec dict S; kinds add their own extras (carparts.py) on top.

Frame (propkit): +X right, +Y back, +Z up, front -Y, origin on the ground at the footprint centre.
Spec keys (metres):
    W        half body width
    body     [(y, z_underside, z_top, width factor)] front bumper to rear bumper
    shoulder z where the vertical body side turns into the tumblehome (capped 0.1 under the top)
    cabin    [(z, y_front, y_back, half width)] greenhouse rings, belt (sunk into the body) to roof
    axles    (y_front, y_rear); r tyre radius; tw tyre width showing; arch arch radius (default r + 0.05)
    head     (z0, z1, x_in, x_out) headlamps on the front face; tail the same on the rear face
    grille   (z0, z1, half width) dark front opening; optional plate (z0, z1, half width) dark rear band
    pillars  [(u0, u1)] painted pillar strips on the side glass, u = 0 front .. 1 back
    out      how far the tyre stands proud of the body side (default 0.012)
    arch_off how far the dark arch stands off the body side (default 0.003; raise it over livery patches)
The paint is the near-white `white` swatch so the viewer's instance colour tints it; fixed-livery kinds
pass S["paint"] = ("white", srgb tint).
"""

import propshapes as ps

ONE = ps.ONE
PAINT = ("white", ONE)
GLASS = ("glass_black", ONE)
TYRE = ("grey_dark", (0.45, 0.45, 0.45))
WELL = ("grey_dark", (0.22, 0.22, 0.22))      # wheel-well shadow, darker than the tyre so the tyre reads
TRIM = ("grey_dark", ONE)                     # grille, rocker, bumpers, underside
HUB = ("grey_mid", ONE)                       # alloy: mid grey keeps a dark ring of tyre around it
HEAD = ("metal_light", ONE)                   # silver lenses stay light under dark paint
TAIL = ("white", (0.72, 0.07, 0.09))
AMBER = ("white", (1.0, 0.62, 0.08))
CHROME = ("metal_light", ONE)


def section(y, zb, zt, wf, W, shoulder):
    """Body cross-section at y: underside, vertical lower side up to the shoulder, tumblehome to the top.
    Face index i: 0 underside, 1 right side, 2 right tumblehome, 3 top, 4 left tumblehome, 5 left side."""
    w, zs = W * wf, min(shoulder, zt - 0.1)
    return [(-w, y, zb), (w, y, zb), (w, y, zs), (0.94 * w, y, zt), (-0.94 * w, y, zt), (-w, y, zs)]


def rect(z, y0, y1, w):
    return [(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)]


def lerp_at(S, y, j):
    """Body station value j (1 underside, 2 top, 3 width factor) interpolated at y."""
    st = S["body"]
    for a, b in zip(st, st[1:]):
        if a[0] <= y <= b[0]:
            t = (y - a[0]) / (b[0] - a[0])
            return a[j] + t * (b[j] - a[j])
    return (st[0] if y < st[0][0] else st[-1])[j]


def body(B, S, look=None):
    paint = S.get("paint", PAINT)
    rings = [section(y, zb, zt, wf, S["W"], S["shoulder"]) for y, zb, zt, wf in S["body"]]
    ps.solid(B, rings, look or (lambda k, i: TRIM if i == 0 else paint), caps=(True, True))
    return rings


def cabin(B, S, look=None):
    """Greenhouse: glass sides on the first segment, painted roof edges after it, painted roof cap."""
    paint = S.get("paint", PAINT)
    rings = [rect(*c) for c in S["cabin"]]
    ps.solid(B, rings, look or (lambda k, i: paint if i == -1 or (k > 0 and i in (1, 3)) else GLASS))
    return rings


def wheels(B, S, n, arch_n, hub=True, axles=None, w=None, arch=True, full=None):
    """Tyres along X with a vertex on the ground, outer face proud of the body side, a dark arch behind and
    (hub) a flat alloy disc on the tyre face. Tread hidden inside the body is skipped. axles / w override
    the spec's axles and the body half width there (wheels under a box, dual rear wheels); full draws the
    whole tread (default: when the tyre stands 3 cm or more proud)."""
    r, tw, out = S["r"], S.get("tw", 0.2), S.get("out", 0.012)
    R = S.get("arch", r + 0.05)
    z = [p[2] for p in ps.circle((0, 0, r), r, n, "x", -n / 4)]
    w0, full = w, out >= 0.03 if full is None else full
    for yc in axles or S["axles"]:
        # widest body side along the arch, so the flat arch face never dips into a tapering body
        ys = [yc - R, yc + R] + [st[0] for st in S["body"] if abs(st[0] - yc) < R]
        w, zb = w0 or S["W"] * max(lerp_at(S, y, 3) for y in ys), lerp_at(S, yc, 1)
        tyre = lambda k, i: TYRE if i < 0 or full or min(z[i], z[(i + 1) % n]) < zb else None
        for s in (-1, 1):
            xo = s * (w + out)
            ps.xcyl(B, yc, r, r, *sorted((xo, xo - s * tw)), tyre, n, caps=(s < 0, s > 0), phase=-n / 4)
            arc = [(yc + R, zb)] + [p[1:] for p in ps.circle((0, yc, r), R, 2 * arch_n, "x", 0)[:arch_n + 1]] \
                + [(yc - R, zb)]
            if arch:
                ps.face(B, [(s * (w + S.get("arch_off", 0.003)), y, zz) for y, zz in arc], S.get("well", WELL), (s, 0, 0))
            if hub:
                disc = ps.circle((xo + s * 0.004, yc, r), r * S.get("hub", 0.6), n - 2, "x")
                ps.face(B, disc, S.get("hub_look", HUB), (s, 0, 0))


def lamps(B, S, rings=None):
    """Head- and tail-lamps, grille and rear plate band as faces 4 mm off the front and rear caps; S["nose"]
    = (v0, v1) adds slim lamps across the top of the first body segment (rings: body rings)."""
    if "nose" in S:
        n0, n1 = rings[0], rings[1]
        for u0, u1 in ((0.02, 0.34), (0.66, 0.98)):
            ps.patch(B, [n0[4], n0[3], n1[3], n1[4]], u0, u1, *S["nose"], S.get("head_look", HEAD))
    yf, yr = S["body"][0][0] - 0.004, S["body"][-1][0] + 0.004
    for y, key, look, d in ((yf, "head", S.get("head_look", HEAD), -1), (yr, "tail", TAIL, 1)):
        if key in S:
            z0, z1, xi, xo = S[key]
            for s in (-1, 1):
                ps.face(B, [(s * xi, y, z0), (s * xo, y, z0), (s * xo, y, z1), (s * xi, y, z1)], look, (0, d, 0))
    for y, key, d in ((yf, "grille", -1), (yr, "plate", 1)):
        if key in S:
            z0, z1, x = S[key]
            ps.face(B, [(-x, y, z0), (x, y, z0), (x, y, z1), (-x, y, z1)], TRIM, (0, d, 0))


def mirrors(B, S, look=None):
    z, yf, _, w = S["cabin"][0] if "cabin" in S else (0, 0, 0, 0)
    y, zm, w = S.get("mirror", (yf + 0.14, max(z + 0.04, lerp_at(S, yf + 0.21, 2) + 0.015), w))
    for s in (-1, 1):
        x0, x1 = sorted((s * (w - 0.04), s * (w + 0.17)))
        ps.box(B, x0, x1, y, y + 0.14, zm, zm + 0.12, look or S.get("paint", PAINT), bottom=True)


def pillars(B, S, rings):
    """Painted pillar strips laid on the side glass of the first greenhouse segment."""
    a, b = rings[0], rings[1]
    paint = S.get("paint", PAINT)
    for u0, u1 in S.get("pillars", ((0.0, 0.07), (0.47, 0.52), (0.86, 1.0))):
        ps.patch(B, (a[1], a[2], b[2], b[1]), u0, u1, 0.0, 1.0, paint)           # right: u front to back
        ps.patch(B, (a[3], a[0], b[0], b[3]), 1 - u1, 1 - u0, 0.0, 1.0, paint)   # left: u back to front


def rockers(B, S):
    """Dark sill strip between the arches on both sides."""
    (yf, yr), R = S["axles"], S.get("arch", S["r"] + 0.05)
    zb = lerp_at(S, (yf + yr) / 2, 1)
    for s in (-1, 1):
        x = s * (S["W"] * lerp_at(S, (yf + yr) / 2, 3) + 0.003)
        ps.face(B, [(x, y, z) for y, z in ((yf + R, zb), (yr - R, zb), (yr - R, zb + 0.09), (yf + R, zb + 0.09))],
                TRIM, (s, 0, 0))


def lo_block(B, S, cab=None):
    """lo stand-in: three-ring body with a dark wheel band (no underside), and a glass-sided cab box."""
    st, paint = S["body"], S.get("paint", PAINT)
    band, glass = S.get("band", S["r"] * 0.75), S.get("lo_glass", ())
    ys = S.get("lo_ys") or (st[0][0], S["cabin"][0][1], st[-1][0])
    rings = [section(y, 0.0, lerp_at(S, y, 2), lerp_at(S, y, 3), S["W"], band) for y in ys]
    ps.solid(B, rings, lambda k, i: None if i == 0 else (TRIM if i in (1, 5) else GLASS if k in glass and i in (2, 3, 4)
                                                         else paint), caps=(True, True))
    if "cabin" in S:
        c0, c1 = S["cabin"][0], S["cabin"][-1]
        ps.solid(B, cab or [rect(*c0), rect(*c1)], lambda k, i: paint if i == -1 else GLASS)


def car(P, S, lo=True):
    """The whole standard car into its tiers; returns (body rings, cabin rings) for kind extras."""
    if lo:
        lo_block(P.lo_only, S)
    rings = body(P.md, S)
    cab = cabin(P.md, S, S.get("cabin_look")) if "cabin" in S else None
    wheels(P.md_only, S, 8, 3, hub=False, full=S.get("md_full"))
    wheels(P.hi, S, 12, 5)
    lamps(P.hi, S, rings)
    mirrors(P.hi, S)
    if cab:
        pillars(P.hi, S, cab)
    rockers(P.hi, S)
    return rings, cab
