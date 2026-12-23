"""Looks and simple blocks shared by the vehicle builds (cars, campus cart, buses, plow). The cars' curved bodies are
carshape.py and their fittings cartrim.py; what is left here draws the lo tier and the open utility cart.

Frame (propkit): +X right, +Y back, +Z up, front -Y, origin on the ground at the footprint centre.
Spec keys (metres):
    W        half body width
    body     [(y, z_underside, z_top, width factor)] front bumper to rear bumper
    shoulder z where the vertical body side turns into the tumblehome (capped 0.1 under the top)
    cabin    [(z, y_front, y_back, half width)] greenhouse rings, belt to roof (lo_block)
    head     (z0, z1, x_in, x_out) headlamps on the front face; tail the same on the rear face
    grille   (z0, z1, half width) dark front opening; optional plate (z0, z1, half width) dark rear band
The paint is the near-white `white` swatch so the viewer's instance colour tints it; fixed-livery kinds
pass S["paint"] = ("white", srgb tint).
"""

import propshapes as ps

ONE = ps.ONE
PAINT = ("white", ONE)
GLASS = ("glass_black", ONE)
PANE = ("metal_light", (0.21, 0.27, 0.35))    # the cars' glass: dark blue-grey, shiny enough to take the sky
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


def lo_block(B, S, cab=None):
    """lo stand-in: three-ring body with a dark wheel band (no underside), and a glass-sided cab box."""
    st, paint = S["body"], S.get("paint", PAINT)
    band, glass, pane = S.get("band", S["r"] * 0.75), S.get("lo_glass", ()), S.get("pane", GLASS)
    ys = S.get("lo_ys") or (st[0][0], S["cabin"][0][1], st[-1][0])
    rings = [section(y, 0.0, lerp_at(S, y, 2), lerp_at(S, y, 3), S["W"], band) for y in ys]
    ps.solid(B, rings, lambda k, i: None if i == 0 else (TRIM if i in (1, 5) else pane if k in glass and i in (2, 3, 4)
                                                         else paint), caps=(True, True))
    if "cabin" in S:
        c0, c1 = S["cabin"][0], S["cabin"][-1]
        ps.solid(B, cab or [rect(*c0), rect(*c1)], lambda k, i: paint if i == -1 else pane)
