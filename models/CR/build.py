"""CR (Crowsnest Hall) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/CR/build.py")["main"]()

Frame and terrain: models/_residence/reskit.py.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_residence"))
import reskit as rk  # noqa: E402
from reskit import mk  # noqa: E402

GROUND_H, STOREY, PAR = 4.0, 3.3, 1.0
# slabs from the OSM building:parts (way/1327696207 11 levels, way/1327696217 7 levels), simplified
NORTH = [(-29.0, 16.35), (36.7, 16.45), (36.7, 30.75), (-28.9, 30.7)]
SOUTH = [(-22.85, -21.8), (43.65, -21.9), (43.7, -7.4), (-22.7, -7.35)]
SLABS = ((NORTH, 10), (SOUTH, 6))                       # window storeys above the ground floor
CAP_H = 2.0                                             # orange east bay above the parapet

SILVER = (0.93, 0.95, 0.98)         # metal_panel_h: silver panels [seen]
RUST = (0.58, 0.25, 0.17)           # neutral: red-orange base [seen]
ACCENT = (0.68, 0.35, 0.23)         # neutral: orange-brown window bands [seen]
ORANGE = (0.88, 0.36, 0.11)         # neutral: orange end bay [seen]
TAN = (0.77, 0.68, 0.53)            # neutral: tan end volume [seen]
BUTTER = (0.90, 0.82, 0.52)         # neutral: window column spandrels [seen]
LIGHT = (0.86, 0.87, 0.88)
DARK = (0.34, 0.36, 0.38)

# accent bands as {storey: [(first bay, bays)]}, read off refs/ref1_cr_s.jpg (south slab, south face)
SEEN = {6: [(0, 3)], 5: [(0, 6)], 4: [(8, 4), (15, 2)], 3: [(0, 3)], 2: [(0, 1), (5, 4), (12, 5)]}
# the other long faces [inferred: same kit of 2-5 bay bands, shifted]
OTHER = {10: [(1, 4), (12, 3)], 9: [(7, 2)], 8: [(2, 5), (14, 4)], 6: [(9, 3)], 5: [(0, 3), (13, 5)],
         3: [(5, 4)], 2: [(0, 2), (11, 4)]}

# hand-placed to the committed photo (KartaView GPS 24 m E, 72 m S of the origin)
CAMERAS = {"ref1_cr_s": (((24.0, -72.0, 1.8), (2.0, -22.0, 14.0), 31.0), (768, 576))}


def sill(storey):
    return GROUND_H + (storey - 1) * STOREY + 0.8


def long_face(W, n, bands, rng):
    top = GROUND_H + n * STOREY + PAR
    W.quad(0, None, 0, GROUND_H, "neutral", tint=RUST)
    W.quad(0, None, GROUND_H, top, "metal_panel_h", tint=SILVER, stack=True)
    cols = rk.bays(W.L, 3.45, 0.5)
    for s, groups in bands.items():
        for first, count in groups:
            if s <= n and first + count <= len(cols):
                u0, u1 = cols[first] - 1.0, cols[first + count - 1] + 1.0
                W.quad(u0 - 0.1, u1 + 0.1, sill(s) - 0.3, sill(s) + 1.95, "neutral", off=0.03, tint=LIGHT)
                W.quad(u0, u1, sill(s) - 0.2, sill(s) + 1.85, "neutral", off=0.06, tint=ACCENT)
    for s in range(1, n + 1):
        for u in cols:
            green = rng.random() < 0.45
            rk.window(W, u - 0.75, sill(s), 1.5, 1.65, frame=DARK, off=0.04, rim=0.08,
                      swatch="metal_light" if green else "glass_black",
                      glass=(0.50, 0.66, 0.62) if green else (1, 1, 1))
    for u in cols[1::3]:                                # ground-floor glazing groups [seen S, inferred elsewhere]
        rk.window(W, u - 1.9, 0.5, 3.8, 2.9, frame=DARK, swatch="metal_light", glass=(0.60, 0.74, 0.70))
        for k in (-0.95, 0.0, 0.95):
            W.quad(u + k - 0.05, u + k + 0.05, 0.5, 3.4, "neutral", off=0.12, tint=LIGHT)


def end_face(W, n, east):
    """Slab end: orange bay on the south part, window column, tan volume with orange boxes
    [seen on both east ends; west ends inferred from the satellite red strip]."""
    top = GROUND_H + n * STOREY + PAR
    L = W.L
    u = lambda f: f * L if east else (1 - f) * L        # f: 0 at the south corner
    span = lambda a, b: sorted((u(a), u(b)))
    W.quad(0, None, 0, GROUND_H, "neutral", tint=RUST)
    for a, b, tint in ((0.0, 0.04, LIGHT), (0.04, 0.42, ORANGE), (0.42, 0.56, BUTTER), (0.56, 1.0, TAN)):
        W.quad(*span(a, b), GROUND_H, top, "metal_panel_h" if tint is TAN else "neutral", tint=tint,
               stack=tint is TAN)
    for s in range(1, n + 1):
        z = sill(s)
        rk.window(W, u(0.20) - 0.25, z - 0.2, 0.5, 2.1, frame=LIGHT, rim=0.05)
        rk.window(W, u(0.49) - 0.7, z - 0.1, 1.4, 1.9, frame=LIGHT, rim=0.06)
        rk.window(W, u(0.76) - 0.22, z, 0.45, 1.8, frame=LIGHT, rim=0.05)
        if s in (2, 3, n) and east:
            W.box(*sorted((u(0.86), u(0.99))), z - 0.2, z + 2.0, 0.0, 0.35, "brick")
    rk.window(W, u(0.49) - 0.9, 0.0, 1.8, 2.6, frame=LIGHT)     # end door [seen]


def slab(B, site, ring, n, rng):
    z_roof = GROUND_H + n * STOREY
    site.plinth(B, ring)
    for W in mk.walls(B, ring):
        f = rk.facing(W)
        if f in "NS":
            long_face(W, n, SEEN if (f == "S" and ring is SOUTH) else OTHER, rng)
        else:
            end_face(W, n, f == "E")
    mk.parapet(B, ring, z_roof, h=PAR, outer=None, inner="metal_light", cap="metal_light")
    xs, ys = [p[0] for p in ring], [p[1] for p in ring]
    x1, y0, y1 = max(xs), min(ys), max(ys)
    mid = (y0 + y1) / 2
    # orange bay with a seam-metal roof at the south part of the east end [seen satellite + photos]
    cap = [(x1 - 3.6, y0), (x1, y0), (x1, y0 + 6.0), (x1 - 3.6, y0 + 6.0)]
    mk.extrude(B, cap, [(z_roof + PAR, z_roof + PAR + CAP_H, "neutral", ORANGE)], roof=None)
    B.poly(cap, z_roof + PAR + CAP_H, "metal_seam", tint=ORANGE)
    # ducts, air handler and screen frames [seen satellite; heights inferred]
    for cx, cy, w, d, h in ((4.0, mid, 32.0, 0.9, 0.7), (16.0, mid, 7.0, 4.0, 1.6), (-6.0, mid + 0.6, 2.5, 2.5, 1.2),
                            (min(xs) + 4.0, mid, 3.0, 5.0, 1.1), (x1 - 8.0, mid - 3.5, 1.6, 1.6, 1.0)):
        mk.prism(B, mk.rect(cx, cy, w, d), z_roof, z_roof + h, "ribbed_metal", top="metal_light")


def low(B, site, ring, h, glass_h, panel):
    """One-storey link / pod [seen satellite, OSM levels=1]; edges against a slab are skipped."""
    for W in mk.walls(B, ring):
        mid = W.p(W.L / 2, 0, 0)[1]
        if rk.facing(W) in "NS" and (abs(mid - 16.4) < 0.3 or -22.0 < mid < -21.5 or abs(mid + 7.35) < 0.3):
            continue
        W.quad(0, None, -site.drop, 0, "neutral", tint=(0.62, 0.60, 0.58))
        W.quad(0, None, 0, glass_h, "curtain_grey")
        W.quad(0, None, glass_h, h, "metal_panel_h", tint=panel, stack=True)
    mk.parapet(B, ring, h - 0.4, h=0.4, t=0.25, outer=None, inner="metal_light", cap="grey_mid")


def build(B, site):
    rng = random.Random(7)
    for ring, n in SLABS:
        slab(B, site, ring, n, rng)
    parts = {k: mk.ring(v["ring"]) for k, v in site.O["parts"].items()}
    low(B, site, parts["link"], 5.0, 3.8, SILVER)
    low(B, site, parts["pod"], 4.8, 2.8, DARK)
    mk.prism(B, mk.rect(-9.0, 3.0, 1.6, 6.0), 4.6, 5.8, "ribbed_metal", top="metal_light")   # link roof unit


TOP = GROUND_H + 10 * STOREY + PAR + CAP_H
NOTES = ("OSM parts: north slab 11 levels/40 m, south slab 7 levels/25 m, link and pod 1 level. "
         "z=0 is the terrain under the origin; the ground floor is at ground_floor_z.")


def main(render=True):
    site = rk.Site(HERE)
    meta = rk.run(site, build, TOP, cameras=CAMERAS, refs=1, name="Crowsnest Hall", notes=NOTES, render=render)
    print(meta)
    return meta


if __name__ == "__main__":
    main()
