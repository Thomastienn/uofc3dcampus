"""STR_TFDL_POND: the two ponds west of the Taylor Family Digital Library (OSM way/469597839 east pond,
way/469597838 west pond). The water itself is drawn by the viewer from OSM; this adds what people find it by:
- the timber deck along the east pond's west side, with its dark fascia down to the water, a white concrete
  bench block and grey planters at both ends;
- the timber strip along the pond's south-east (diagonal) edge;
- the steel post railings with cable infill round the west pond (walkway side, with a fascia, and path side);
- a grey planter at the path's north end.
Geometry from Apple Look Around panoramas (view only, nothing stored), Esri imagery aligned to OSM, about 0.5-1 m.
See refpack/REFS.md.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/models/STR_TFDL_POND/build.py

Frame: +X east, +Y north, +Z up, metres; origin = centroid_latlon in the east pond; every piece stands on the
terrain where it is (od.ground).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import outdoor as od  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
ORIGIN = (51.07730, -114.13085)
# colours sampled from the Look Around photos (sRGB)
DECK, FASCIA, STEEL = (0.62, 0.60, 0.57), (0.24, 0.23, 0.21), (0.55, 0.54, 0.52)
PLANTER, BENCH, PLANT = (0.45, 0.46, 0.48), (0.74, 0.72, 0.69), (0.33, 0.40, 0.20)
# metres from ORIGIN. East pond west edge (OSM way/469597839, matches Esri within ~0.6 m), deck 2.3 m wide [sat]
POND_W = ((-8.0, -7.3), (-4.75, 7.4))
POND_SE = ((-8.0, -7.3), (8.2, 1.9))
DECK_W, STRIP_W = 2.3, 1.8
RAIL_WEST = ((-12.7, -7.0), (-9.6, 9.5))  # walkway's west edge, along the west pond [sat + seen pw_0]
RAIL_PATH = ((-13.6, -7.3), (-21.6, 8.6))  # diagonal path's east edge, the west pond's west side [sat + seen wk_0]
RAIL_PATH_W = ((-16.3, -8.6), (-20.6, 0.0))  # its west edge by the planted bank, south half only [seen wk_0]
WATER = 0.9                               # fascia depth: well under the water, drawn 0.17 m below the ground there


def g(x, y):
    return od.ground(ORIGIN, x, y)


def side(a, b, w):
    """Quad from the edge a-b out w metres to its left (looking from a to b)."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy)
    nx, ny = -dy / L * w, dx / L * w
    return [a, b, (b[0] + nx, b[1] + ny), (a[0] + nx, a[1] + ny)]


def boards(B, ring, top):
    """Timber surface 0.08 thick, ring[0]-ring[1] its water edge with the dark fascia below."""
    a, b = ring[0], ring[1]
    od.prism(B, ring, top - 0.08, top, DECK)
    od.prism(B, [a, b, _in(b, ring[2], 0.25), _in(a, ring[3], 0.25)], top - WATER, top - 0.08, FASCIA, top=False)


def _in(a, b, d):
    """Point d metres from a toward b."""
    L = math.dist(a, b)
    return (a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L)


def railing(B, a, b):
    """Square steel posts ~1.5 m apart, 1.05 m tall, flat top rail; four cables on md/hi. Rails run straight
    between the end heights; posts stand on the ground."""
    n = max(1, round(math.dist(a, b) / 1.5))
    za, zb = g(*a), g(*b)
    for i in range(n + 1):
        t = i / n
        x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        od.box(B, x - 0.03, x + 0.03, y - 0.03, y + 0.03, g(x, y) - 0.05, za + (zb - za) * t + 1.02, STEEL)  # top inside the rail
    od.bar(B, (*a, za + 1.0), (*b, zb + 1.0), 0.07, 0.04, STEEL)
    with mt.tier(B, "md"):
        for h in (0.2, 0.4, 0.6, 0.8):
            od.bar(B, (*a, za + h), (*b, zb + h), 0.012, 0.012, STEEL)


def block(B, c, u, ln, wd, z0, h, tint):
    """Box ln along unit u by wd across, centred on c, from z0 up h."""
    ring = [(c[0] + u[0] * s - u[1] * t, c[1] + u[1] * s + u[0] * t)
            for s, t in ((-ln / 2, -wd / 2), (ln / 2, -wd / 2), (ln / 2, wd / 2), (-ln / 2, wd / 2))]
    od.prism(B, ring, z0, z0 + h, tint)
    return ring


def planter(B, c, u, ln, wd, z0, h=0.6):
    block(B, c, u, ln, wd, z0, h, PLANTER)
    with mt.tier(B, "md"):
        block(B, c, u, ln - 0.16, wd - 0.16, z0 + h, 0.3, PLANT)


def build(B):
    a, b = POND_W
    u = ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b))
    # west deck: 2.3 m west of the pond edge, level with the higher end of the walkway [sat, seen]
    deck = side(a, b, DECK_W)
    top = max(g(*p) for p in deck)
    boards(B, deck, top)
    # bench block midway along the deck [seen pw_0, sat], planter at its south end [seen tfdl_w_0, sat]
    block(B, (-7.6, -0.3), u, 1.8, 0.56, top, 0.45, BENCH)
    planter(B, (-9.0, -5.8), u, 1.5, 0.6, top)
    # south-east timber strip, 1.8 m wide on the dry side of the diagonal edge [seen pse_3, pn_0, sat]
    strip = side(*POND_SE, -STRIP_W)
    boards(B, strip, max(g(*r) for r in strip))
    planter(B, (-5.8, 7.0), u, 1.5, 0.6, top)
    # west pond: railing and fascia on the walkway's west edge [seen pw_0, tfdl_w_0, sat], railing on the
    # diagonal path's pond side with a planter at its north end [seen wk_0, tfdl_w_1, sat]
    railing(B, *RAIL_WEST)
    p, q = RAIL_WEST
    od.prism(B, side(p, q, -0.2), [g(*p) - WATER, g(*q) - WATER] * 2, [g(*p), g(*q), g(*q), g(*p)], FASCIA)
    railing(B, *RAIL_PATH)
    railing(B, *RAIL_PATH_W)
    planter(B, (-22.2, 8.3), (0.45, -0.89), 0.9, 0.9, g(-22.2, 8.3))


def main(render=True):
    return od.pipeline(
        CODE, HERE, ORIGIN, "way/469597839", build, 1.5,
        {"overview": ((-26.0, -22.0, 12.0), (-3.0, 1.0, 0.0), 30.0),
         "path_N": ((-14.5, -8.9, 1.7), (-22.9, 7.9, 0.9), 16.0),     # Look Around near 51.07723,-114.13106 heading N
         "deck_E": ((-19.0, -2.2, 2.0), (-4.0, 0.0, 0.0), 18.0)},       # Look Around 51.07728,-114.13112 heading E
        {"name": "TFDL ponds: timber deck and strip, west-pond railings, planters, bench block",
         "osm_ways": {"east_pond": "way/469597839", "west_pond": "way/469597838"},
         "note": "Apple Look Around (view only), Esri imagery aligned to OSM, about 0.5-1 m; water, reeds, "
                 "the bubbler and OSM benches are drawn elsewhere or not modelled"},
        render=render)


if __name__ == "__main__":
    main()
