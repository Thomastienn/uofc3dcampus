"""CD (Cascade Hall) mobile exterior on the shared trim sheet. Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/CD/build.py")["main"]()

Frame and terrain: models/_residence/reskit.py.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_residence"))
import reskit as rk  # noqa: E402
from reskit import mk, mt  # noqa: E402

GROUND_H, STOREY, N, PAR = 3.8, 3.3, 5, 0.5          # 5 storeys [osm, seen]
Z_ROOF = GROUND_H + (N - 1) * STOREY
TOP_WALL = Z_ROOF + PAR
TOP = 20.0                                            # stair penthouse [osm height]

BUFF = (0.86, 0.90, 1.0)            # brick_buff: light tan brick [seen]
WHITE = (0.94, 0.95, 0.95)
BLUE = (0.33, 0.47, 0.57)           # window heads [seen]
SAGE = (0.58, 0.65, 0.61)           # stair grid and penthouse panels [seen]
GLASS = (0.46, 0.55, 0.64)          # metal_light: sky-reflecting glass [seen]
DEEP = (0.34, 0.43, 0.41)           # metal_light: tall stair glazing
GREY = (0.75, 0.77, 0.79)
ENTRY_X = (-9.5, -3.4)              # entrance recess on the south face [seen]

# hand-placed to the committed photos: entrance drive; KartaView GPS east of the east wing
CAMERAS = {"ref1_cd_s": (((1.0, -48.0, 1.7), (5.5, -7.0, 11.0), 31.0), (592, 400)),
           "ref2_cd_e": (((50.7, -26.7, 1.7), (64.4, 10.9, 10.7), 28.0), (768, 432))}


def level(s):
    return 0.0 if s == 0 else GROUND_H + (s - 1) * STOREY


def window(W, u, s, w=1.5):
    """Punched window with a white frame and a blue head."""
    z, a, h, rim = level(s) + 0.95, u - w / 2, 1.65, 0.08
    with mt.tier(W.B, "md"):                   # LOD: lo keeps the glass only (frame as rk.window draws it)
        W.quad(a - rim, a + w + rim, z - rim, z + h + rim, "neutral", off=0.04, tint=WHITE)
    W.quad(a, a + w, z, z + h, "metal_light", off=0.08, tint=GLASS)
    with mt.tier(W.B, "md"):
        W.quad(u - w / 2 - 0.12, u + w / 2 + 0.12, z + 1.73, z + 1.98, "neutral", off=0.04, tint=BLUE)
        W.quad(u - 0.035, u + 0.035, z, z + 1.65, "neutral", off=0.11, tint=WHITE)


def bay(W, c, w=3.2):
    """Projecting glazed bay stack with white slab edges and a sunshade on top [seen]."""
    u0, u1 = c - w / 2, c + w / 2
    top = Z_ROOF - 0.2
    W.box(u0, u1, 0.0, top, 0.0, 0.6, "metal_light")
    for s in range(N):
        z0 = level(s) + (0.5 if s == 0 else 0.75)
        z1 = min(level(s + 1) - 0.25, top - 0.25)
        W.quad(u0 + 0.15, u1 - 0.15, z0, z1, "metal_light", off=0.64, tint=GLASS)
        with mt.tier(W.B, "md"):               # LOD: lo drops bay mullions and slab edges
            for k in (-0.55, 0.55):
                W.quad(c + k - 0.04, c + k + 0.04, z0, z1, "neutral", off=0.68, tint=WHITE)
            if s:
                W.box(u0 - 0.12, u1 + 0.12, level(s) - 0.1, level(s) + 0.12, 0.6, 0.85, "white")
    W.box(u0 - 0.2, u1 + 0.2, top, top + 0.15, 0.0, 1.35, "metal_light")


def stair_grid(W):
    """Grey-green panel grid over the entrance: tall glazing on the left, small windows right [seen]."""
    W.quad(0, None, 0, TOP_WALL, "neutral", tint=SAGE)
    W.quad(0.4, 2.8, 4.8, TOP_WALL - 0.8, "metal_light", off=0.04, tint=DEEP)
    for s in range(1, N):
        rk.window(W, W.L - 2.0, level(s) + 1.0, 1.1, 1.2, frame=WHITE, rim=0.06, swatch="metal_light", glass=GLASS)
    for z in [level(s) + k for s in range(1, N) for k in (0.0, STOREY / 2)]:
        W.quad(0, 3.2, z, z + 0.07, "neutral", off=0.08, tint=GREY)
    for u in (0.4, 1.2, 2.0, 2.8):
        W.quad(u - 0.03, u + 0.03, 0, TOP_WALL, "neutral", off=0.11, tint=GREY)


def face(W):
    """One OSM wall: brick, with a bay stack on the ~9.4 m projections and punched windows."""
    mid = W.p(W.L / 2, 0, 0)
    if rk.facing(W) == "S" and ENTRY_X[0] < mid[0] < ENTRY_X[1] and -5 < mid[1] < -4:
        stair_grid(W)
        return
    with mt.tier(W.B, "md"):                   # LOD: lo has one flat brick-coloured quad per wall
        W.quad(0, None, 0, TOP_WALL, "brick_buff", tint=BUFF, stack=True)
    with mt.tier(W.B, "lo_only"):
        W.quad(0, None, 0, TOP_WALL, "neutral", tint=(0.73, 0.67, 0.57))    # mean of brick_buff x BUFF
    W.quad(0, None, TOP_WALL - 0.3, TOP_WALL, "neutral", off=0.04, tint=WHITE)
    if 8.5 < W.L < 10.5:
        # bay stack: middle of most projections, to one side west of the entrance [seen]
        west_of_door = rk.facing(W) == "S" and -19 < mid[0] < -9.5
        c = 2.2 if west_of_door else W.L / 2
        bay(W, c)
        cols = [W.L - 2.4] if west_of_door else [1.35, W.L - 1.35]
        width = 1.5
    else:
        cols = rk.bays(W.L, 3.3) if W.L >= 2.9 else []
        width = 1.5 if W.L >= 3.2 else 1.2
    for u in cols:
        for s in range(N):
            window(W, u, s, width)


def entrance(B, site):
    """Glazed vestibule under a deep grey box canopy [seen]."""
    x0, x1 = -9.4, -3.5
    hall = [(x0 + 0.5, -9.8), (x1 - 0.5, -9.8), (x1 - 0.5, -4.5), (x0 + 0.5, -4.5)]
    for W in mk.walls(B, mk.ring(hall)):
        if rk.facing(W) == "N":
            continue
        W.quad(0, None, -site.drop, 0, "neutral", tint=GREY)
        W.quad(0, None, 0, 3.2, "storefront", tint=(0.85, 0.87, 0.9))
    deck = [(x0 - 1.2, -11.8), (x1 + 0.4, -11.8), (x1 + 0.4, -4.5), (x0 - 1.2, -4.5)]
    mk.extrude(B, deck, [(3.2, 4.6, "neutral", (0.68, 0.70, 0.72))], roof="roof_membrane")
    B.poly(deck, 3.2, "grey_mid", up=False)
    for W in mk.walls(B, mk.rect(x0 - 0.9, -10.6, 0.35, 1.8)):
        W.quad(0, None, -site.drop, 3.2, "neutral", tint=GREY)


def penthouse(B, ring, z1):
    """Sage glass-and-panel roof box with a wider cap."""
    mk.extrude(B, ring, [(Z_ROOF, z1 - 0.9, "curtain_green", (0.9, 0.95, 0.9))], roof=None)
    cap = mk.offset_ring(ring, 0.35)
    mk.extrude(B, cap, [(z1 - 0.9, z1, "neutral", SAGE)], roof="roof_membrane")
    B.ribbon(cap, ring, z1 - 0.9, "grey_mid", up=False)


def build(B, site):
    rng = random.Random(5)
    site.plinth(B)
    # the entrance recess is two OSM edges: drop the middle vertex so the stair grid is one wall
    ring = [p for p in site.ring if math.dist(p, (-5.98, -4.5)) > 0.3]
    assert len(ring) == len(site.ring) - 1
    for W in mk.walls(B, ring):
        face(W)
    mk.parapet(B, ring, Z_ROOF, h=PAR, t=0.3, outer=None, inner="metal_light", cap="white",
               roof="roof_gravel")
    entrance(B, site)
    penthouse(B, mk.rect(-6.4, 4.4, 6.6, 9.0), TOP)                    # entrance stair [seen]
    penthouse(B, mk.rect(30.9, 6.0, 4.2, 5.0, -45.0), TOP - 0.8)       # east stair [seen aerial]
    apex = (35.2, -2.2, Z_ROOF + 1.3)                                  # pyramid skylight [seen aerial]
    base = mk.rect(35.2, -2.2, 2.6, 2.6, 0.0)
    for a, b in zip(base, base[1:] + base[:1]):
        pts = [(*a, Z_ROOF), (*b, Z_ROOF), apex]
        B.face(pts, B.uv_flat("glass_black", pts))
    for x, y in ((-45.0, 8.0), (-45.0, -14.0), (-30.0, 1.0), (14.0, 1.0), (32.0, -15.0), (47.0, 27.0)):
        k = rng.uniform(0.6, 0.9)
        with mt.tier(B, "md"):
            mk.prism(B, mk.rect(x, y, k, k), Z_ROOF, Z_ROOF + 0.9, "ribbed_metal", top="metal_light")


NOTES = ("OSM: 5 levels, 20 m. Faces other than the south entrance front are partly inferred. "
         "z=0 is the terrain under the origin; the ground floor is at ground_floor_z.")


def main(render=True):
    meta = rk.run(rk.Site(HERE), build, TOP, cameras=CAMERAS, refs=2, name="Cascade Hall", notes=NOTES,
                  render=render)
    print(meta)
    return meta


if __name__ == "__main__":
    main()
