"""DTC (Downtown Campus, 906 8 Ave SW) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/DTC/build.py")["main"]()
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_far"))
import farkit as fk  # noqa: E402
from farkit import mk  # noqa: E402

# heights from the fitted street photo [seen, approx]; roofs from NRCan HRDEM 2020 LiDAR
SHOP, BAND, F3 = 3.8, 5.0, 8.3      # storefront head, top of the white fascia, bottom of the zinc
E_ROOF, E_TOP = 23.0, 23.6          # east block roof and parapet [LiDAR 23.0]
W_GLASS = 23.6                      # top of the wing's curtain wall, level with the east block [seen]
W_ROOF, W_TOP = 27.6, 28.2          # wing roof over its louvred top storey [LiDAR 27.6, 99th pct 28.2]
LOW = 8.5                           # two-storey north part (plan F02 vs F03, aerial)
ROWS = (10.9, 14.5, 18.2, 21.7)     # window centres of floors 3-6

ZINC = (0.36, 0.37, 0.39)           # dark zinc shingles [seen]
ZINC_FLAT = (0.31, 0.32, 0.34)
STONE = (0.80, 0.79, 0.75)          # light fascia and piers [seen]
PANEL = (0.62, 0.62, 0.61)          # rear walls [inferred]
GLASS = (0.92, 0.95, 0.97)


def _west_edge(y):
    """x of the east block's west face (the line (11.4, -15.7) to (13, 22.4))."""
    return 11.4 + (y + 15.7) / 38.1 * 1.6


A, B_ = (_west_edge(-11.2), -11.2), (_west_edge(4.8), 4.8)
# OSM outline split into the plan's three parts
EAST = [(11.4, -15.7), (11.92, -16.07), (16.73, -15.21), (21.11, -15.34), (29.0, -16.53), (30.09, -16.67),
        (31.2, -16.24), (32.61, 21.5), (13.0, 22.4), B_, A]
WING = [(-44.31, -12.46), (-0.6, -13.9), (-0.6, -11.2), A, B_, (2.0, 5.1), (-31.1, 7.1), (-31.0, 9.7),
        (-37.9, 9.9), (-38.0, 7.4), (-43.7, 7.6)]
NORTH = [(-43.7, 7.6), (-38.0, 7.4), (-37.9, 9.9), (-31.0, 9.7), (-31.1, 7.1), (2.0, 5.1), B_, (13.0, 22.4),
         (-25.47, 24.08), (-25.66, 19.6), (-30.77, 19.84), (-30.63, 23.57), (-34.17, 23.71),
         (-34.31, 19.99), (-42.82, 20.34)]


def shared(W, ring):
    """Both ends of wall W are corners of the neighbouring part."""
    return all(any(math.dist(p, q) < 0.05 for q in ring) for p in (W.a, W.p(W.L, 0, 0)[:2]))


def skirt(W, *others):
    if not any(shared(W, o) for o in others):   # no skirt on a wall between two parts
        W.quad(0, None, fk.SKIRT, 0, "neutral", tint=fk.SKIRT_TINT)


def zinc(W, z0, z1):
    if z1 > z0:
        W.quad(0, None, z0, z1, "metal_panel_h", tint=ZINC, stack=True)


def window(W, u, z, w=1.2, h=1.75):
    W.quad(u - w / 2 - 0.09, u + w / 2 + 0.09, z - h / 2 - 0.09, z + h / 2 + 0.09, "neutral", off=0.04,
           tint=(0.55, 0.57, 0.60))
    W.quad(u - w / 2, u + w / 2, z - h / 2, z + h / 2, "glass_black", off=0.07)


def piers(W, u1, pitch=4.6):
    if u1 < 1.2:
        return
    n = max(1, round(u1 / pitch))
    for i in range(n + 1):
        u = min(max(u1 * i / n, 0.3), u1 - 0.3)
        W.box(u - 0.28, u + 0.28, 0, SHOP, 0.0, 0.18, "white")


def shopfront(W, u1):
    W.quad(0, u1, 0, SHOP, "storefront", tint=GLASS, fit=False)
    piers(W, u1)


def street_south(W):
    """South face of the zinc block: storefront, fascia, a glazed second floor, zinc above."""
    shopfront(W, W.L)
    W.quad(0, None, SHOP, BAND, "neutral", off=0.06, tint=STONE)
    W.quad(0, None, BAND, F3, "curtain_grey", tint=GLASS)
    zinc(W, F3, E_TOP)
    n = max(1, int(W.L // 3.6))
    if W.L > 2.5:
        for i in range(n):
            for z in ROWS:
                window(W, W.L * (i + 0.5) / n, z)


def street_east(W):
    """8 St face, u from the south-east corner: the zinc edge slopes down toward the north [seen]."""
    flat, foot, end = 21.7, 31.7, W.L          # glazing flat to here, slope foot, north corner
    drop = 4.2                                 # zinc underside north of the slope
    shopfront(W, foot)
    W.quad(foot, end, 0, drop, "neutral", tint=STONE)
    fk.wpoly(W, [(0, SHOP), (foot, SHOP), (foot, drop), (29.0, BAND), (0, BAND)], "neutral", STONE)
    fk.wpoly(W, [(0, BAND), (29.0, BAND), (flat, F3), (0, F3)], "curtain_grey", GLASS)
    fk.wpoly(W, [(29.0, BAND), (foot, drop), (end, drop), (end, F3), (flat, F3)], "metal_panel_h", ZINC)
    for i in range(1, 11):                     # mullions of the sloped glazing
        u = flat * i / 11
        W.quad(u - 0.06, u + 0.06, BAND, F3, "grey_dark", off=0.05)
    zinc(W, F3, E_TOP)
    for i in range(13):
        u = 1.5 + i * (end - 3.0) / 12
        for z in ROWS:
            window(W, u, z)
        if u > 28.9:                            # the second floor row where the zinc comes down
            window(W, u, 7.0, h=1.6)


def east_block(B):
    ring = mk.ring(EAST)
    for W in mk.walls(B, ring):
        skirt(W, WING, NORTH)
        ay, by = W.a[1], W.p(W.L, 0, 0)[1]
        if W.n[1] < -0.8:
            street_south(W)
        elif W.n[0] > 0.9:
            street_east(W)
        elif W.n[1] > 0.8:                      # alley face: dark panels, a few windows [seen]
            W.quad(0, None, 0, E_TOP, "neutral", tint=ZINC_FLAT)
            for i in range(5):
                for z in ROWS:
                    window(W, 2.0 + i * 3.6, z, 1.0, 1.5)
        elif max(ay, by) <= -11.1:              # inside the entrance recess
            W.quad(0, None, 0, E_TOP, "curtain_clear", tint=GLASS)
        elif max(ay, by) <= 4.9:                # shared with the wing: only the step shows
            zinc(W, W_ROOF, E_TOP)
        else:                                   # above the low roof [inferred]
            zinc(W, LOW - 0.1, E_TOP)
            for i in range(4):
                for z in ROWS:
                    window(W, 2.5 + i * 4.0, z)
    mk.parapet(B, ring, E_ROOF, h=E_TOP - E_ROOF, t=0.3, outer=None, inner="grey_mid", cap="grey_dark")


def wing(B):
    ring = mk.ring(WING)
    glass = mk.storeys(BAND, W_GLASS, 5, "curtain_grey", GLASS)
    for W in mk.walls(B, ring):
        mid = W.p(W.L / 2, 0, 0)
        if shared(W, EAST):                     # the seam: only the part above the east block shows
            W.quad(0, None, E_ROOF, W_TOP, "louvre_mech", tint=ZINC_FLAT)
            continue
        skirt(W, NORTH)
        W.quad(0, None, W_GLASS, W_TOP, "louvre_mech", tint=ZINC_FLAT)  # louvred top storey [seen, SV 2014]
        if mid[1] < -10.5 and W.n[1] < -0.8:    # 8 Ave curtain wall and the back of the entrance recess [seen]
            recess = mid[0] > -0.7
            shopfront(W, W.L)
            W.quad(0, None, SHOP, BAND, "neutral", off=0.06, tint=STONE)
            for z0, z1, tile, tint in glass:
                W.quad(0, None, z0, z1, "curtain_clear" if recess else tile, tint=tint)
        elif W.n[0] > 0.8:                      # recess side wall
            W.quad(0, None, 0, W_GLASS, "curtain_clear", tint=GLASS)
        elif W.n[1] > 0.7 or mid[1] > 6.0:      # above the low roof [inferred]
            for z0, z1, tile, _ in mk.storeys(LOW - 0.1, W_GLASS, 4, "ribbon_window"):
                W.quad(0, None, z0, z1, tile, tint=PANEL)
        else:                                   # west end, against the parkade [inferred]
            W.quad(0, None, 0, W_GLASS, "neutral", tint=PANEL)
    mk.parapet(B, ring, W_ROOF, h=W_TOP - W_ROOF, t=0.3, outer=None, inner="grey_mid", cap="metal_light")
    # glazed canopy over the entrance recess [seen aerial]
    mk.prism(B, mk.rect(5.3, -12.45, 11.2, 2.6), BAND - 0.3, BAND, "grey_mid", top="glass_black")
    for x, y, w, d, h in ((-14.0, -1.0, 2.2, 2.2, 1.0), (-30.0, -3.0, 5.0, 3.0, 1.5)):  # roof boxes [aerial]
        mk.prism(B, mk.rect(x, y, w, d), W_ROOF, W_ROOF + h, "louvre_mech")


def north_low(B):
    ring = mk.ring(NORTH)
    for W in mk.walls(B, ring):
        if shared(W, WING) or shared(W, EAST):
            continue                            # seams with the taller parts
        skirt(W)
        W.quad(0, None, 0, BAND, "neutral", tint=ZINC_FLAT)
        W.quad(0, None, BAND, LOW, "ribbon_window", tint=PANEL)
    mk.parapet(B, ring, LOW - 0.5, h=0.5, t=0.3, outer=None, inner="grey_mid", cap="grey_dark")


def build(B):
    east_block(B)
    wing(B)
    north_low(B)


def ref_camera():
    """Camera of refs/ref1_dtc_se.jpg (8 St, south of 8 Ave): points on the east face -> pixels."""
    x = lambda y: 31.2 + (y + 16.24) / 37.74 * 1.41
    pts = [((x(21.5), 21.5, 0.0), (185, 335)), ((x(21.5), 21.5, E_TOP), (216, 83)),
           ((x(21.5), 21.5, 4.2), (197, 298)), ((x(5.5), 5.5, F3), (118, 224)),
           ((x(-10.0), -10.0, F3), (0, 167)), ((x(15.5), 15.5, 4.2), (158, 294))]
    fit = mk.fit_camera([p for p, _ in pts], [q for _, q in pts], (768, 432),
                        guess=((47.0, -37.0, 1.5), (45.0, 13.0, 10.0), 28.0), iters=200)
    assert fit["rms_px"] < 10, fit
    return fit


def main(render=True):
    meta = fk.run(HERE, build, W_TOP + 0.02, name="Downtown Campus", refs=1, render=render,
                  cameras={"ref1_dtc_se": (ref_camera(), (768, 432)),
                           "vo_se": (((66.0, -52.0, 1.7), (4.0, -4.0, 12.0), 28.0), (900, 600)),
                           "vo_ne": (((70.0, 52.0, 22.0), (0.0, 4.0, 9.0), 30.0), (900, 600))},
                  overview=((75.0, -105.0, 95.0), (-5.0, 3.0, 8.0), 40.0),
                  notes="Downtown Campus, 906 8 Ave SW. East face from a free street photo, south face and roof from "
                        "view-only imagery; north, west and the faces above the low roof are approximate or inferred. "
                        "The parkade next door and its artwork are separate and not modelled. No lettering.")
    print(meta)
    return meta


if __name__ == "__main__":
    main()
