"""ART_ROCK_W: one of "The Rocks", the limestone glacial erratics students have painted since 1968
(first outside MacEwan Hall, moved during the Swann Mall works), in the Swann Mall plaza between MacEwan Student Centre and the TFDL
(node/2762619752). References in refpack/REFS.md. An upright blunt boulder on a round concrete base, thick with
paint: white with hand-brushed bands and old colours showing through. The words painted on it are left off.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_ROCK_W/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
import rockkit as rk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0780014, -114.1306863], "osm": {"id": "node/2762619752"}}
REFS = 0                        # committable reference photos in refs/ (none found)
EXTRA = {"name": "The Rock (painted)", "note": "at the OSM node; shape and size from Street View (Jul 2026)"}

# ---------------------------------------------------------------- BUILD ----
HEIGHT = 1.35                   # [seen, UC Geospatial Jul 2026 panos, against the bike wheels]
SPAN = 1.0
BASE = 0.03                     # round concrete base, 1.8 m across, splashed with paint [seen]
WHITE, RED, BLUE, YELLOW, CHIP = (0.95, 0.95, 0.93), (0.8, 0.13, 0.12), (0.12, 0.42, 0.62), (0.93, 0.83, 0.35), (0.6, 0.62, 0.62)
TRIS = {"hi": 2300, "md": 700, "lo": 220}
# (height, east radius, north radius, east shift): steep sides, a blunt lumpy crown that leans a little [seen]
RINGS = ((-0.1, 0.5, 0.46, 0), (0.3, 0.52, 0.48, 0), (0.75, 0.48, 0.44, 0.01), (1.05, 0.41, 0.37, 0.03), (1.24, 0.3, 0.27, 0.04), (1.33, 0.17, 0.15, 0.02))


def band(z0, z1, seed):
    """A brushed band round the stone: both edges wander."""
    def field(p):
        z = p[2] + 0.035 * rk.fbm(p, 0.4, seed)
        return min(z - z0, z1 - z)
    return field


def build(B, tier="hi"):
    n = {"hi": 9, "md": 8, "lo": 7}[tier]
    pts = [(dx + rx * math.cos(t), ry * math.sin(t), z + BASE)
           for z, rx, ry, dx in RINGS for t in (2 * math.pi * (i + 0.5 * (z > 0.5)) / n for i in range(n))]
    v, f = rk.boulder(pts, TRIS[tier], rough=0.028, seed=4, edge=16)
    wear = [(lambda p: 2.5 * min(rk.fbm(p, 0.4, 11, 2) - 0.12, (0.62 - p[2]) * 3), YELLOW),      # older coats low down, bare stone on the crown
            (lambda p: 2.2 * (rk.fbm(p, 0.2, 8, 2) + 0.55 - p[2] * 4), BLUE),
            (lambda p: 2.0 * min(rk.fbm(p, 0.17, 21, 2) - 0.1, (p[2] - 1.2) * 8), CHIP)]
    rk.add(B, v, f, [(None, WHITE), (band(0.66, 0.82, 2), RED), (band(1.0, 1.14, 5), BLUE)], wear if tier == "hi" else (),
           shade=lambda p: 0.93 + 0.16 * rk.fbm(p, 0.1, 9), crisp=tier != "lo")
    sides = {"hi": 28, "md": 16, "lo": 10}[tier]
    ring = bk.ring((0, 0), 0.9, BASE, sides)
    bk.face(B, ring, "concrete", (1, 1, 1), out=(0, 0, 1))
    for a, b in zip(ring, ring[1:] + ring[:1]):
        bk.face(B, [a, b, (*b[:2], 0), (*a[:2], 0)], "concrete", (0.9, 0.9, 0.9), out=(a[0] + b[0], a[1] + b[1], 0))
    if tier == "hi":                                            # spilt paint on the base [seen: pale blue and white]
        for k in range(16):
            t, r, d = 2 * math.pi * (k * 0.618), 0.62 + 0.13 * math.sin(k * 5.1), 0.05 + 0.09 * math.sin(k * 2.3) ** 2
            q = [(r * math.cos(t) + d * (1 + 0.4 * math.sin(k + 3 * a)) * math.cos(a), r * math.sin(t) + d * math.sin(a), BASE + 0.01)
                 for a in (2 * math.pi * i / 9 for i in range(9))]
            bk.face(B, q, "white", ((0.4, 0.62, 0.8), (0.95, 0.95, 0.93), (0.55, 0.7, 0.8))[k % 3], out=(0, 0, 1))


CAMERAS = {"walk": (((-1.6, -2.4, 2.2), (0.0, 0.0, 0.6), 38.0), (480, 480))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=lambda ob: mt.stand(ob, mt.PATH))      # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()[0].location.z = mt.PATH
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
