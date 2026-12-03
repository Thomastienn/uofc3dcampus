"""YA (Yamnuska Hall) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/YA/build.py")["main"]()

Frame and terrain: models/_residence/reskit.py.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_residence"))
import reskit as rk  # noqa: E402
from reskit import mk  # noqa: E402

GROUND_H, STOREY, N, PAR = 3.9, 2.85, 6, 0.7
Z_ROOF = GROUND_H + N * STOREY
TOP_WALL = Z_ROOF + PAR
WING_H = 7.5                    # low north wing [OSM outline; height from its aerial shadow]
PEN_H = 2.4                     # roof plant

# OSM way/165680964, the H without the low north wing
MAIN = [(-53.9, 22.7), (-53.8, 6.5), (-6.45, 6.6), (-6.6, -18.1), (-32.9, -18.0), (-33.0, -19.1),
        (-36.0, -19.1), (-35.8, -33.6), (-35.6, -35.2), (46.8, -35.3), (46.7, -19.1), (44.0, -19.1),
        (44.0, -18.0), (2.7, -18.1), (2.85, 6.5), (32.2, 6.6), (32.15, 22.8), (29.0, 22.8),
        (29.0, 23.75), (-50.6, 23.75), (-50.6, 22.7)]
WING = [(-11.85, 23.75), (0.6, 23.75), (0.4, 48.2), (-12.0, 48.2)]
CANOPY_X = (0.9, 17.0)          # entrance canopy on the north face, east of the wing [seen news photo]

PANEL = (0.90, 0.93, 0.99)      # metal_panel_h: pale blue-grey metal panels [seen]
PALE = (0.76, 0.84, 0.79)       # metal_light: pale blinds-down glass [seen]
DARKP = (0.25, 0.27, 0.31)
RED = (0.74, 0.10, 0.12)        # small red squares [seen]
TAN = (0.80, 0.71, 0.55)        # bar ends [seen news photo, one end]
ENTRY_RED = (0.45, 0.08, 0.11)
PAVER = (0.56, 0.45, 0.41)


def unit(W, u, z):
    """One window unit: tall pale pane over a dark panel, narrow vent over a red square."""
    W.quad(u, u + 0.85, z + 0.8, z + 2.6, "metal_light", off=0.08, tint=PALE)
    with rk.mt.tier(W.B, "md"):                          # lo keeps only the pale pane
        W.quad(u, u + 0.85, z + 0.15, z + 0.8, "neutral", off=0.08, tint=DARKP)
        W.quad(u + 0.97, u + 1.37, z + 0.6, z + 2.6, "glass_black", off=0.08)
        W.quad(u + 0.97, u + 1.37, z + 0.15, z + 0.6, "neutral", off=0.08, tint=RED)


def panel_face(W, rng, z_from=lambda x: 0.0):
    """Grey panel facade with staggered single or paired units; z_from(x): nothing starts below it."""
    W.quad(0, None, 0, 3.55, "curtain_grey")
    W.quad(0, None, 3.55, GROUND_H, "neutral", tint=DARKP)
    W.quad(0, None, GROUND_H, TOP_WALL, "metal_panel_h", tint=PANEL, stack=True)
    for s in range(N):
        z = GROUND_H + s * STOREY
        for c in rk.bays(W.L, 3.9, 0.3):
            pair = rng.random() < 0.45
            width = 2.9 if pair else 1.37
            u = c - width / 2 + rng.uniform(-0.45, 0.45)
            u = min(max(u, 0.15), W.L - width - 0.15)
            if z + 0.15 < z_from(W.p(u + width / 2, 0, 0)[0]):
                continue
            unit(W, u, z)
            if pair:
                unit(W, u + 1.53, z)


def curtain_face(W):
    """Courtyard glass wall: glazed ground floor, banded curtain wall above [seen hero photo]."""
    W.quad(0, None, 0, GROUND_H, "curtain_clear", tint=(0.75, 0.8, 0.82))
    for s in range(N):
        z = GROUND_H + s * STOREY
        W.quad(0, None, z, z + STOREY, "spandrel_band", tint=(0.90, 0.96, 1.0))
    W.quad(0, None, Z_ROOF, TOP_WALL, "neutral", tint=(0.55, 0.57, 0.60))
    with rk.mt.tier(W.B, "md"):
        for u in rk.bays(W.L, 6.0):
            W.box(u - 0.2, u + 0.2, 0.0, GROUND_H - 0.2, 0.0, 0.45, "concrete")


def end_face(W):
    """Bar end: tan cladding with one dark glazed strip [seen news photo; other ends inferred]."""
    W.quad(0, None, 0, TOP_WALL, "metal_panel_h", tint=TAN, stack=True)
    if W.L > 8:
        a = W.L / 2 - 1.5
        W.quad(a, a + 3.0, 0.4, TOP_WALL - 0.4, "neutral", off=0.04, tint=DARKP)
        for s in range(N + 1):
            z = 0.9 if s == 0 else GROUND_H + (s - 1) * STOREY + 0.7
            rk.window(W, a + 0.3, z, 2.4, 1.7, off=0.04)
        for u in (a / 2 - 0.3, W.L - a / 2 - 0.3):
            for s in range(N):
                rk.window(W, u, GROUND_H + s * STOREY + 0.5, 0.6, 1.8, frame=DARKP, off=0.0)


def column(B, x, y, r, z0, z1):
    ring = [(x + r * math.cos(i * math.pi / 4), y + r * math.sin(i * math.pi / 4)) for i in range(8)]
    for W in mk.walls(B, ring):
        W.quad(0, None, z0, z1, "concrete")


def entrance(B, site, W):
    """North entrance at the uphill ground: glazing, red entry box, flat canopy on round columns."""
    g = site.ground(9.0, 27.0)
    u = lambda x: W.u_of((x, 23.75))                     # this wall runs east to west
    span = lambda a, b: sorted((u(a), u(b)))
    W.quad(*span(1.0, 16.5), g, g + 3.5, "storefront", off=0.10, tint=(0.8, 0.82, 0.85))
    W.box(*span(4.5, 10.0), g, g + 3.1, 0.0, 0.6, "brick")
    W.quad(*span(5.0, 9.5), g, g + 2.7, "glass_black", off=0.65)
    W.quad(*span(4.5, 10.0), g + 2.75, g + 3.1, "neutral", off=0.65, tint=ENTRY_RED)
    x0, x1 = CANOPY_X
    deck = [(x0, 23.75), (x1, 23.75), (x1, 30.5), (x0, 30.5)]
    mk.extrude(B, deck, [(g + 3.6, g + 4.15, "neutral", (0.82, 0.82, 0.80))], roof="roof_membrane")
    B.poly(deck, g + 3.6, "concrete", up=False)
    for x in (x0 + 2.2, x1 - 1.2):
        column(B, x, 29.6, 0.32, -site.drop, g + 3.6)
    return g + 4.2


def build(B, site):
    rng = random.Random(3)
    site.plinth(B, MAIN)
    site.plinth(B, WING)
    canopy_top = site.ground(9.0, 27.0) + 4.2
    for W in mk.walls(B, mk.ring(MAIN)):
        f, mid = rk.facing(W), W.p(W.L / 2, 0, 0)
        if f in "EW":
            if 20 < W.L < 30:                            # the link's two faces
                curtain_face(W)                          # W [seen hero], E [inferred]
            else:
                end_face(W)
        elif f == "N" and abs(mid[1] + 18.05) < 0.3:     # south bar, courtyard side
            curtain_face(W)
        elif f == "N" and abs(mid[1] - 23.75) < 0.3:     # north face with the entrance
            panel_face(W, rng, lambda x: canopy_top if CANOPY_X[0] - 1 < x < CANOPY_X[1] + 1
                       else WING_H if -13 < x < 1.7 else 0.0)
            entrance(B, site, W)
        elif W.L > 4:
            panel_face(W, rng)
        else:
            end_face(W)
    inner = mk.parapet(B, mk.ring(MAIN), Z_ROOF, h=PAR, t=0.35, outer=None, inner="metal_light",
                       cap="metal_light", roof="roof_membrane")
    assert len(inner) == len(MAIN)
    # brown walkway pavers round each bar roof and the plant at the two junctions [seen satellite]
    for cx, cy, w, d in ((-10.8, 15.1, 78.0, 11.6), (5.4, -26.7, 76.0, 11.6)):
        for sx, sy, sw, sd in ((0, d / 2, w, 0.8), (0, -d / 2, w, 0.8), (-w / 2, 0, 0.8, d - 0.8), (w / 2, 0, 0.8, d - 0.8)):
            with rk.mt.tier(B, "md"):
                B.poly(mk.rect(cx + sx, cy + sy, sw, sd), Z_ROOF + 0.06, "neutral", tint=PAVER)
    for cx, cy, w, d, h in ((-1.8, 15.0, 7.0, 3.0, 1.8), (2.0, 9.0, 3.0, 8.0, PEN_H),
                            (-1.8, -21.0, 3.0, 8.0, PEN_H), (-1.8, -27.5, 6.5, 3.0, 1.6)):
        mk.prism(B, mk.rect(cx, cy, w, d), Z_ROOF, Z_ROOF + h, "ribbed_metal", top="metal_light")
    # low north wing: glazed upper level over a concrete base [inferred]
    g = site.ground(-6.0, 48.0)
    for W in mk.walls(B, mk.ring(WING)):
        if rk.facing(W) == "S":
            continue
        W.quad(0, None, 0, g + 0.6, "neutral", tint=(0.66, 0.65, 0.63))
        W.quad(0, None, g + 0.6, WING_H - 1.3, "curtain_grey")
        W.quad(0, None, WING_H - 1.3, WING_H, "metal_panel_h", tint=PANEL)
    mk.parapet(B, mk.ring(WING), WING_H - 0.4, h=0.4, t=0.3, outer=None, inner="metal_light", cap="metal_light")


TOP = Z_ROOF + PEN_H
NOTES = ("OSM: 7 levels, 18 m; modelled 21.7 m parapet from 7 storeys in photos. North wing, courtyard "
         "faces and most heights are inferred. The north entrance is set at the uphill ground. "
         "z=0 is the terrain under the origin; the ground floor is at ground_floor_z.")


def main(render=True):
    meta = rk.run(rk.Site(HERE), build, TOP, name="Yamnuska Hall", notes=NOTES, render=render)
    print(meta)
    return meta


if __name__ == "__main__":
    main()
