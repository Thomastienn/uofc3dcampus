"""Street furniture on the main campus: one tiny model per kind, drawn by the viewer as instanced copies.

    flatpak run org.blender.Blender -b --factory-startup --python models/_props/build_props.py

Writes models/_props/<kind>.glb (modelkit: one mesh, the shared trim material, swatches tinted by
vertex colour, Draco) and renders/overview.png. Kinds are the ones scripts/fetch_osm.py prop() emits, plus the two
shelters viewer/src/map/outdoor.ts places by hand.
Blender frame: +X right, +Y back, +Z up, origin on the ground at the footprint centre. The front
(a sitter's view, a lamp arm, a board face) points -Y, which the glTF export turns into three.js +z,
the way main.ts turns stops and props. Sizes and looks: refpack/REFS.md.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

# sRGB tints over the near-white `white` swatch (236): a tint only darkens
BLACK = (0.25, 0.25, 0.26)       # powder-coated black, over grey_dark it is too dark to read
WOOD = (0.77, 0.56, 0.38)        # #b5835a on the picnic tables (OSM colour), benches too
YELLOW = (0.97, 0.80, 0.18)      # bollards, hydrants (OSM colour=yellow)
RED = (0.82, 0.07, 0.17)         # UCalgary red: wayfinding headers, flag
BLUE = (0.35, 0.55, 0.98)        # emergency phone light
MAP = (0.93, 0.92, 0.86)         # map face of a directory board
ONE = (1, 1, 1)


def solid(B, rings, sw, tint=ONE, caps=(False, True)):
    """Solid through stacked loops of 3D points (same count, convex sections): side quads, then bottom/top caps.
    Every face turns away from the middle of its own pair of loops, so tapered, bent and slanted parts work."""
    mid = lambda pts: [sum(c) / len(pts) for c in zip(*pts)]
    for a, b in zip(rings, rings[1:]):
        m = mid(a + b)
        for i in range(len(a)):
            q = [a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]]
            B.face(q, B.uv_flat(sw, q), tint, facing=[c - mc for c, mc in zip(mid(q), m)])
    for ring, near, on in ((rings[0], rings[1], caps[0]), (rings[-1], rings[-2], caps[1])):
        if on:
            f = B.face(ring, B.uv_flat(sw, ring), tint, facing=[c - n for c, n in zip(mid(ring), mid(near))])
            mk.bmesh.ops.triangulate(B.bm, faces=[f])


def box(B, x0, x1, y0, y1, z0, z1, sw, tint=ONE, bottom=False):
    sq = lambda z: [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    solid(B, [sq(z0), sq(z1)], sw, tint, (bottom, True))


def cyl(B, cx, cy, rz, sw, tint=ONE, n=8, caps=(False, True)):
    """Stacked circles: rz = [(r, z), ...] bottom to top (a tapered pole, a dome, a bowl)."""
    solid(B, [[(cx + r * math.cos(2 * math.pi * (k + 0.5) / n), cy + r * math.sin(2 * math.pi * (k + 0.5) / n), z)
               for k in range(n)] for r, z in rz], sw, tint, caps)


def tube(B, path, t, sw, tint=ONE, x=0.0, caps=(False, False)):
    """Square tube (side t) along a polyline in the plane at x: path = [(y, z), ...]; corners mitred."""
    rings = []
    for i, (y, z) in enumerate(path):
        ns = []
        segs = [(path[j], path[j + 1]) for j in (i - 1, i) if 0 <= j < len(path) - 1]
        for (ay, az), (by, bz) in segs:
            l = math.hypot(by - ay, bz - az)
            ns.append((-(bz - az) / l, (by - ay) / l))
        ny, nz = sum(n[0] for n in ns) / len(ns), sum(n[1] for n in ns) / len(ns)
        k = t / 2 / (ny * ns[0][0] + nz * ns[0][1])          # mitre: stretch so both sides keep thickness t
        rings.append([(x + sx * t / 2, y + sn * ny * k, z + sn * nz * k) for sx, sn in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    solid(B, rings, sw, tint, caps)


# ------------------------------------------------------------------- props ----
def lamp(B):
    """Campus post-top lamp: slim black pole, flat round 'mushroom' head (TFDL quad, Swann Mall). OSM height 3.5 m."""
    cyl(B, 0, 0, [(0.11, 0), (0.11, 0.45)], "grey_dark", BLACK, n=6)
    cyl(B, 0, 0, [(0.06, 0.45), (0.045, 3.35)], "grey_dark", BLACK, n=6, caps=(False, False))
    cyl(B, 0, 0, [(0.17, 3.3), (0.17, 3.4)], "white", ONE, n=6, caps=(True, False))      # diffuser under the cap
    cyl(B, 0, 0, [(0.38, 3.4), (0.12, 3.55)], "grey_dark", BLACK, n=8, caps=(True, True))


def road_lamp(B):
    """Galvanized road light on a bent mast, ~8 m, arm and cobra head over the road (front, -Y)."""
    cyl(B, 0, 0, [(0.12, 0), (0.07, 7.4)], "metal_light", ONE, n=6)
    tube(B, [(0.0, 7.2), (-0.6, 7.9), (-2.0, 8.05)], 0.09, "metal_light")
    box(B, -0.18, 0.18, -2.75, -1.95, 7.9, 8.12, "metal_light", ONE, bottom=False)
    box(B, -0.15, 0.15, -2.7, -2.0, 7.85, 7.9, "white", ONE, bottom=True)                # lens


def bench(B, back=True):
    """Campus bench: 1.8 m wooden seat on two black steel frames, seat 0.45 m, optional slatted back (south courtyard)."""
    for x in (-0.7, 0.7):
        box(B, x - 0.03, x + 0.03, -0.2, -0.14, 0, 0.42, "grey_dark", BLACK)
        box(B, x - 0.03, x + 0.03, 0.14, 0.2, 0, 0.42, "grey_dark", BLACK)
        if back:
            tube(B, [(0.2, 0.42), (0.28, 0.85)], 0.05, "grey_dark", BLACK, x=x, caps=(False, True))
    box(B, -0.9, 0.9, -0.24, 0.22, 0.42, 0.47, "white", WOOD, bottom=True)
    if back:                                                                              # back board leaning 10 degrees
        q = [(-0.9, 0.23, 0.55), (0.9, 0.23, 0.55), (0.9, 0.3, 0.85), (-0.9, 0.3, 0.85)]
        solid(B, [q, [(x, y + 0.04, z) for x, y, z in q]], "white", WOOD, caps=(True, True))


def bike_rack(B):
    """Row of five galvanized inverted-U stands, 0.85 m tall and 0.75 m deep, 0.8 m apart (OSM bicycle_parking=stands)."""
    for k in range(5):
        tube(B, [(-0.38, 0), (-0.38, 0.85), (0.38, 0.85), (0.38, 0)], 0.05,
             "metal_light", x=(k - 2) * 0.8)


def picnic_table(B):
    """Wooden picnic table: 1.8 m top at 0.75 m, a bench board each side at 0.45 m, A-frame legs."""
    box(B, -0.9, 0.9, -0.38, 0.38, 0.71, 0.76, "white", WOOD, bottom=True)
    for s in (-1, 1):
        box(B, -0.9, 0.9, s * 0.58 - 0.13, s * 0.58 + 0.13, 0.42, 0.46, "white", WOOD, bottom=True)
    for x in (-0.65, 0.65):
        for s in (-1, 1):
            tube(B, [(s * 0.72, 0), (s * 0.12, 0.71)], 0.07, "white", WOOD, x=x)
        box(B, x - 0.035, x + 0.035, -0.75, 0.75, 0.36, 0.42, "white", WOOD, bottom=True)


def bollard(B):
    """Yellow concrete bollard, 0.3 m across, 0.9 m tall (OSM material=concrete, colour=yellow)."""
    cyl(B, 0, 0, [(0.15, 0), (0.15, 0.85), (0.1, 0.92)], "white", YELLOW, n=8)


def waste_basket(B):
    """Black steel bin, 0.5 m across, 0.95 m tall, lid slightly wider."""
    cyl(B, 0, 0, [(0.24, 0), (0.24, 0.85)], "grey_dark", BLACK, n=8, caps=(False, False))
    cyl(B, 0, 0, [(0.27, 0.85), (0.27, 0.9), (0.18, 0.95)], "grey_dark", BLACK, n=8, caps=(True, True))


def hydrant(B):
    """Yellow pillar hydrant, 0.8 m: barrel, bonnet, two hose nozzles and a pumper nozzle to the front."""
    cyl(B, 0, 0, [(0.16, 0), (0.12, 0.1), (0.13, 0.64), (0.04, 0.8)], "white", YELLOW, n=8)
    box(B, -0.24, 0.24, -0.05, 0.05, 0.42, 0.52, "white", YELLOW, bottom=True)
    box(B, -0.07, 0.07, -0.22, 0.0, 0.38, 0.52, "white", YELLOW, bottom=True)


def info_board(B):
    """Campus directory board: map face 1.2 x 1.4 m under a red header, on two dark posts, 2.3 m overall."""
    for x in (-0.66, 0.66):
        box(B, x - 0.05, x + 0.05, -0.05, 0.05, 0, 2.3, "grey_dark", BLACK)
    box(B, -0.62, 0.62, -0.04, 0.04, 0.6, 2.0, "grey_dark", BLACK, bottom=True)
    box(B, -0.62, 0.62, -0.04, 0.04, 2.0, 2.3, "white", RED, bottom=False)
    for s in (-1, 1):                                                                     # map on both faces
        y = s * 0.045
        q = [(-0.57, y, 0.65), (0.57, y, 0.65), (0.57, y, 1.95), (-0.57, y, 1.95)]
        B.face(q, B.uv_flat("white", q), MAP, facing=(0, s, 0))


def guidepost(B):
    """Wayfinding pylon: dark, 0.4 x 0.2 m, 2.4 m tall, red cap band, light sign panels front and back."""
    box(B, -0.2, 0.2, -0.1, 0.1, 0, 2.1, "grey_dark", BLACK)
    box(B, -0.2, 0.2, -0.1, 0.1, 2.1, 2.4, "white", RED)
    for s in (-1, 1):
        y = s * 0.105
        q = [(-0.16, y, 1.1), (0.16, y, 1.1), (0.16, y, 2.0), (-0.16, y, 2.0)]
        B.face(q, B.uv_flat("white", q), MAP, facing=(0, s, 0))


def flagpole(B):
    """Aluminium flagpole, 10 m, ball finial, a 1.8 x 0.9 m flag (red: Canada; OSM tags one Canada, one Alberta)."""
    cyl(B, 0, 0, [(0.08, 0), (0.04, 10)], "metal_light", ONE, n=6)
    cyl(B, 0, 0, [(0.07, 10), (0.07, 10.12), (0.0, 10.18)], "metal_light", ONE, n=6, caps=(True, False))
    for s in (-1, 1):
        q = [(0.05, s * 0.01, 8.95), (1.85, s * 0.01, 8.95), (1.85, s * 0.01, 9.85), (0.05, s * 0.01, 9.85)]
        B.face(q, B.uv_flat("white", q), RED, facing=(0, s, 0))


def firepit(B):
    """Round concrete fire pit, 1.4 m across, 0.4 m tall, dark burnt bowl inside."""
    n = 10
    ring = lambda r, z: [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for k in range(n)]
    solid(B, [ring(0.7, 0), ring(0.7, 0.4), ring(0.52, 0.4)], "concrete", ONE, caps=(False, False))
    cyl(B, 0, 0, [(0.52, 0.37), (0.52, 0.38)], "grey_dark", ONE, n=n, caps=(False, True))  # burnt bowl just under the rim


def bbq(B):
    """Pedestal charcoal grill: black box grill 0.6 x 0.4 m at 0.8 m on a steel post."""
    box(B, -0.05, 0.05, -0.05, 0.05, 0, 0.62, "grey_dark", BLACK)
    cyl(B, 0, 0, [(0.2, 0.62), (0.3, 0.88)], "grey_dark", BLACK, n=6, caps=(True, False))
    cyl(B, 0, 0, [(0.31, 0.88), (0.31, 0.92)], "grey_dark", BLACK, n=6, caps=(True, True))


def bike_repair(B):
    """Bike repair stand (Dero Fixit type): 1.6 m post, top arm with two hangers, pump beside it."""
    box(B, -0.07, 0.07, -0.07, 0.07, 0, 1.55, "grey_dark", BLACK)
    tube(B, [(0.0, 1.5), (-0.45, 1.6)], 0.05, "grey_dark", BLACK, caps=(False, True))
    box(B, -0.2, 0.2, -0.5, -0.42, 1.48, 1.6, "grey_dark", BLACK, bottom=True)
    cyl(B, 0.35, 0, [(0.06, 0), (0.05, 0.85)], "metal_light", ONE, n=6)


def drinking_water(B):
    """Outdoor pedestal drinking fountain: steel column 0.3 m square, basin at 0.9 m."""
    box(B, -0.15, 0.15, -0.15, 0.15, 0, 0.8, "metal_light", ONE)
    box(B, -0.22, 0.22, -0.25, 0.2, 0.8, 0.92, "metal_light", ONE, bottom=True)


def help_phone(B):
    """Emergency (blue-light) phone pylon, 2.7 m: dark column, red call panel to the front, blue light on top."""
    box(B, -0.17, 0.17, -0.13, 0.13, 0, 2.45, "grey_dark", BLACK)
    box(B, -0.14, 0.14, -0.15, -0.13, 1.05, 1.65, "white", RED, bottom=True)
    cyl(B, 0, 0, [(0.11, 2.45), (0.11, 2.7)], "white", BLUE, n=8)


GLASS = (0.68, 0.8, 0.86)       # pale blue panes (opaque: the props share one material)
FRAME = (0.45, 0.47, 0.5)       # grey shelter frames
BROWN = (0.36, 0.28, 0.22)      # dark brown roof and fascia


def pay_shelter(B):
    """Parking pay shelter (Lot 32): glass booth 3 x 2 m, curved grey roof, red 'pay here' band both sides, grey pay
    cabinet and two yellow bollards in front. No lettering."""
    for x in (-1.45, 1.45):
        for y in (-0.95, 0.95):
            box(B, x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0, 2.2, "white", FRAME)
    box(B, -1.41, 1.41, 0.93, 0.97, 0.15, 2.02, "white", GLASS, bottom=True)                # back pane
    for x in (-1.45, 1.45):
        box(B, x - 0.02, x + 0.02, -0.91, 0.91, 0.15, 2.03, "white", GLASS, bottom=True)
    for y in (-0.99, 0.99):
        box(B, -1.53, 1.53, y - 0.03, y + 0.03, 2.0, 2.29, "white", RED, bottom=True)
    arc = lambda x: [(x, -1.15, 2.27), (x, -0.55, 2.55), (x, 0.55, 2.55), (x, 1.15, 2.27)]
    solid(B, [arc(-1.6), arc(1.6)], "white", FRAME, caps=(True, True))
    box(B, -0.35, 0.35, 0.35, 0.75, 0, 1.6, "metal_light", ONE)                           # pay cabinet
    for x in (-1.2, 1.2):
        cyl(B, x, -1.5, [(0.09, 0), (0.09, 0.9)], "white", YELLOW, n=6)


def brown_shelter(B):
    """Solid shelter by Collegiate Blvd: 7.5 x 3.8 m (OSM way/272968617), glass long sides, grey end walls, flat dark brown
    roof with a deep fascia, about 3 m tall."""
    for x in (-3.55, 3.55):
        box(B, x - 0.1, x + 0.1, -1.7, 1.7, 0, 2.47, "concrete", ONE)
    for y in (-1.65, 1.65):
        box(B, -3.47, 3.47, y - 0.03, y + 0.03, 0.2, 2.46, "white", GLASS, bottom=True)
        for x in (-1.75, 0.0, 1.75):
            box(B, x - 0.05, x + 0.05, y - 0.06, y + 0.06, 0, 2.49, "white", BROWN)
    box(B, -3.75, 3.75, -1.9, 1.9, 2.45, 3.0, "white", BROWN, bottom=True)


KINDS = {"lamp": lamp, "road_lamp": road_lamp, "bench": bench, "bench_backless": lambda B: bench(B, back=False),
         "bike_rack": bike_rack, "picnic_table": picnic_table, "bollard": bollard, "waste_basket": waste_basket,
         "hydrant": hydrant, "info_board": info_board, "guidepost": guidepost, "flagpole": flagpole, "firepit": firepit,
         "bbq": bbq, "bike_repair": bike_repair, "drinking_water": drinking_water, "help_phone": help_phone,
         "pay_shelter": pay_shelter, "brown_shelter": brown_shelter}
MAX_TRIS = 160


def main():
    mk.reset()
    report, objs = {}, []
    for kind, build in KINDS.items():
        B = mk.Builder()
        build(B)
        obj = mk.finish(B, kind)
        b = mk.budget(mk.export_glb(obj, os.path.join(HERE, f"{kind}.glb")), max_tris=MAX_TRIS, max_bytes=20_000)
        report[kind] = (b["triangles"], b["bytes"])
        objs.append(obj)
    # overview: all kinds in two rows, front (-Y) towards the camera
    for i, obj in enumerate(objs):
        obj.location = ((i % 9) * 3.2 - 12.8, (i // 9) * 4.0, 0)
    mk.render_setup()
    mk.render(os.path.join(HERE, "renders", "overview.png"), ((0.0, -34.0, 11.0), (0.0, 2.0, 3.2), 35.0), (1280, 640))
    print("PROPS", report)


if __name__ == "__main__":
    main()
