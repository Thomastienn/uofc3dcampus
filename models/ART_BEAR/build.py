"""ART_BEAR: "Bear", Brian Cooley: an 11 ft (3.35 m) black bear standing upright on a rock slab,
one arm across the belly, its whole surface etched as fur, in a
small grove just outside the west entrance of the Taylor Family Digital Library
(OSM node/12232405960, tagged only artwork_type=sculpture; identified from its position at the TFDL
west face and the everydaytourist.ca description). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_BEAR/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import blobkit as bk  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
import rockkit as rk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE

O ={"centroid_latlon": [51.0772268, -114.1306174], "osm": {"id": "node/12232405960"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Bear", "artist": "Brian Cooley"}

# ---------------------------------------------------------------- BUILD ----
BRONZE, NOSE, CLAW = (0.2, 0.215, 0.23), (0.07, 0.07, 0.08), (0.3, 0.3, 0.3)    # near-black etched bronze [seen]
SLAB, STONE, PLATE = (0.44, 0.47, 0.49), (0.6, 0.6, 0.58), (0.74, 0.73, 0.7)     # slate, boulders, the plaque [seen]
HEIGHT = 3.35                   # 11 ft incl. the slab [seen, everydaytourist; ref bear]
SPAN = 1.8
BASE = 0.26                     # rock slab [seen]
FACING = 112.0                  # NNW, towards the walk: the plaque and the bear face the pano 51.0772921,-114.1306508 [inferred]
TRIS = {"hi": 2000, "md": 1000, "lo": 420}
TUFTS = 1450                    # locks of etched hair, one triangle each, hi only


def P(f, l, z):
    """(forward, left, z) -> model."""
    a = math.radians(FACING)
    return (f * math.cos(a) - l * math.sin(a), f * math.sin(a) + l * math.cos(a), z)


def bear_balls():
    """Metaball bear in (forward, left, z), read off the front photo [seen; depth inferred]."""
    t = bk.tube
    return (t([(0.06, -0.25, 0.42, 0.15), (-0.04, -0.23, 0.75, 0.16), (0.0, -0.22, 1.1, 0.25)])            # right leg
            + t([(0.3, -0.29, 0.34, 0.09), (0.08, -0.26, 0.36, 0.12)])                                    # right foot
            + t([(0.02, 0.32, 0.42, 0.14), (-0.06, 0.26, 0.75, 0.16), (0.0, 0.22, 1.1, 0.25)])             # left leg, stepped out
            + t([(0.28, 0.4, 0.34, 0.09), (0.05, 0.34, 0.36, 0.12)])
            + t([(-0.04, -0.13, 1.2, 0.3), (0.05, -0.12, 1.65, 0.29), (0.02, -0.11, 2.1, 0.29), (0.0, -0.08, 2.45, 0.26)])
            + t([(-0.04, 0.13, 1.2, 0.3), (0.05, 0.12, 1.65, 0.29), (0.02, 0.11, 2.1, 0.29), (0.0, 0.08, 2.45, 0.26)])
            + t([(0.0, 0.0, 2.45, 0.29), (0.02, 0.0, 2.75, 0.25), (0.04, 0.0, 2.95, 0.23)])               # thick neck
            + t([(0.02, -0.33, 2.3, 0.16), (0.08, -0.42, 1.85, 0.13), (0.3, -0.28, 1.5, 0.1), (0.4, -0.06, 1.28, 0.1)])   # right arm across the belly
            + t([(0.02, 0.33, 2.3, 0.16), (0.1, 0.44, 1.85, 0.13), (0.24, 0.42, 1.5, 0.1), (0.3, 0.38, 1.2, 0.1)])        # left arm hangs
            + bk.ball((0.05, 0.0, 3.06), 0.26)
            + t([(0.2, 0.01, 3.03, 0.13), (0.4, 0.03, 3.03, 0.085), (0.48, 0.035, 3.03, 0.07)])           # muzzle, lifted a little
            + bk.ball((0.0, -0.18, 3.28), 0.065) + bk.ball((0.0, 0.18, 3.28), 0.065))                     # ears


def fur(p):
    """Etched hair: long down the body, narrow across, about -1..1."""
    return rk.noise.fractal(rk.Vector((p[0] * 11, p[1] * 11, p[2] * 3.2)), 1.0, 2.0, 3)


def bear(B, tier):
    v, f = bk.blob(bear_balls(), TRIS[tier], res=0.03)
    tri = np.array([q[:3] for q in f])
    nrm = np.zeros_like(v)
    cr = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    for k in range(3):
        np.add.at(nrm, tri[:, k], cr)
    nrm /= np.linalg.norm(nrm, axis=1)[:, None] + 1e-9
    smooth = lambda p: min(1.0, max(0.15, (0.5 - p[0]) * 3)) if p[2] > 2.85 else 1.0        # short hair on the muzzle      # noqa: E731
    hair = [fur(p) for p in v]
    if tier != "lo":
        v = v + nrm * np.array([[0.028 * h * smooth(p)] for h, p in zip(hair, v)])
    tone = {tuple(np.round(P(*p), 4)): 1 + 0.75 * h * smooth(p) for p, h in zip(v, hair)}
    v = np.array([P(*p) for p in v])
    rk.add(B, v, f, [(None, BRONZE)], shade=lambda p: max(0.35, tone[tuple(np.round(p, 4))]))
    if tier == "hi":
        tufts(B, v, tri)
        for c, r in (((0.545, 0.038, 3.05), 0.045), ((0.262, -0.095, 3.13), 0.022), ((0.262, 0.115, 3.13), 0.022)):       # nose, eyes
            q, g = bk.blob(bk.ball(c, r), 40)
            bk.add(B, [P(*p) for p in q], g, lambda c, n: NOSE)
        for (x, l, z), down in (((0.47, -0.02, 1.2), 1), ((0.36, 0.38, 1.1), 1), ((0.38, -0.3, 0.31), 0), ((0.36, 0.42, 0.31), 0)):   # claws
            for k in range(5):
                a = np.array([x, l + (k - 2) * 0.036, z])
                tip = a + ((0.03, 0, -0.1) if down else (0.1, 0, -0.04))
                bk.hull(B, [P(*p) for p in (a + (0, 0.013, 0), a + (0, -0.013, 0), a + (-0.02, 0, 0.026), tip)], "white", CLAW)


def tufts(B, v, tri):
    """Locks of hair lying down the body, tips a little off it: they catch the light like the etching does [seen]."""
    rng = np.random.default_rng(5)
    cr = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    area = np.linalg.norm(cr, axis=1)
    face = P(1, 0, 0)
    for i in rng.choice(len(tri), TUFTS, p=area / area.sum()):
        w = rng.dirichlet((1, 1, 1))
        c, n = w @ v[tri[i]], cr[i] / area[i]
        ahead = c[0] * face[0] + c[1] * face[1]
        if c[2] < BASE + 0.18 or (c[2] > 2.9 and ahead > 0.22) or abs(n[2]) > 0.93:       # bare: feet, muzzle
            continue
        down = np.array((rng.normal(0, 0.22), rng.normal(0, 0.22), -1.0))
        down -= n * (down @ n)
        down /= np.linalg.norm(down)
        side, k = np.cross(n, down) * rng.uniform(0.014, 0.024), rng.uniform(0.09, 0.17) * (0.6 if c[2] > 2.8 else 1)
        q = [tuple(c - side + n * 0.004), tuple(c + side + n * 0.004), tuple(c + down * k + n * 0.012)]
        tone = rng.uniform(0.6, 1.6)
        B.face(q, B.uv_flat("white", q), tuple(x * tone for x in BRONZE), tuple(n))


def slate(cx, cy, rx, ry, z0, z1, seed, n=9):
    """Corners of a flat broken slab, in (forward, left)."""
    wob = lambda k: 1 + 0.16 * math.sin(k * 2.4 + seed) + 0.07 * math.sin(k * 5.1 + seed)     # noqa: E731
    return [P(cx + rx * wob(k) * s * math.cos(2 * math.pi * k / n), cy + ry * wob(k) * s * math.sin(2 * math.pi * k / n), z)
            for k in range(n) for z, s in ((z0, 1.0), (z1, 0.95))]


def build(B, tier):
    bk.hull(B, slate(0.05, 0.03, 0.72, 0.95, 0, 0.15, 1), "white", SLAB)
    bk.hull(B, slate(0.0, 0.08, 0.62, 0.8, 0.13, BASE, 4), "white", tuple(1.12 * c for c in SLAB))
    bear(B, tier)
    # the plaque stands before the right foot; boulders to the bear's left and right [seen in the photo and the pano; places and sizes inferred]
    x, l = 1.0, -0.32
    bk.hull(B, [P(x + d, l + w, z) for d, z in ((0, 0), (0.1, 0), (-0.05, 0.68), (0.0, 0.68)) for w in (-0.24, 0.24)], "white", PLATE)
    for k, (f0, l0, rf, rl, h) in enumerate(((-0.5, 1.75, 0.4, 0.6, 0.5), (0.95, 1.95, 0.5, 0.75, 0.65), (-0.6, -1.4, 0.35, 0.45, 0.45))):
        bk.hull(B, [P(f0 + rf * r * math.cos(a), l0 + rl * r * math.sin(a), z * h)
                    for i, (z, r) in enumerate([(0, 1.0)] * 7 + [(0.6, 0.9), (0.45, 1.0), (0.75, 0.8), (0.4, 0.95), (0.7, 0.85)] + [(1.0, 0.45), (0.92, 0.6), (0.85, 0.5)])
                    for a in (i * 2.4 + k,)], "white", tuple(c * (0.9 + 0.08 * k) for c in STONE))


CAMERAS = {"walk_nw": (((-2.0, 6.3, 1.6), (0.0, 0.0, 1.55), 36.0), (640, 860)), "head": ((P(3.2, 1.6, 2.6), P(0.1, 0.0, 2.6), 30.0), (640, 640))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=300_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=mt.stand)      # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
