"""ART_PRAIRIE_CHICKEN: Untitled ("the Prairie Chicken", George A. Norris, 1975), stainless steel,
18 ft (5.5 m) tall, re-installed in 2022 on the lawn of the redeveloped Swann Mall near Hunter
Student Commons (OSM node/2762619626). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_PRAIRIE_CHICKEN/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = foot of the sculpture (1.5 m east of the OSM
node, from the Esri aerial), z = 0 = lawn. Four flared legs, a ring, and a
crown of rolled blades: a hoop with crescent plumes over the west, a bowl of plumes with pointed scales
in the east, a long wing low in the west (build()).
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
from blobkit import pipe  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 1                        # committable reference photos in refs/
O = {"centroid_latlon": [51.0783399, -114.1281177], "osm": {"id": "node/2762619626"}}

HEIGHT = 5.6            # 18 ft (sources) [seen]
Z_RING = 2.8            # top of the legs, ring (ref1: about half the height) [seen]
STEEL = "metal_light"
STEEL_DARK = (0.78, 0.78, 0.8)   # shaded inner faces
PLATE = (0.62, 0.62, 0.64)       # the big folded plates read dark in ref1
T = 0.03                # blade thickness (both faces, so back-face culling never hides a blade)


def uv(B, tile):
    u, v = mk.TRIM["swatches"][tile]["uv"]
    return (u, 1 - v)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def face(B, pts, tint=(1, 1, 1), facing=None, tile=STEEL):
    f = B.face([tuple(map(float, p)) for p in pts], [uv(B, tile)] * len(pts), tint, facing)
    if len(pts) > 4:
        import bmesh
        bmesh.ops.triangulate(B.bm, faces=[f])


def plate(B, pts, t=T, tint=(1, 1, 1), edges=False):
    """Planar polygon as a thin plate: front, back (offset t), optional edge strips."""
    P = np.array(pts, float)
    n = unit(sum(np.cross(P[i], P[(i + 1) % len(P)]) for i in range(len(P))))   # Newell: follows the winding
    Q = P - n * t
    face(B, P, tint, tuple(n))
    face(B, Q[::-1], tint, tuple(-n))
    if edges:
        for i in range(len(P)):
            j = (i + 1) % len(P)
            face(B, [P[i], P[j], Q[j], Q[i]], tint, tuple(np.cross(P[j] - P[i], n)))


def strip(B, left, right, tint=(1, 1, 1)):
    """Thin curved blade between two polylines (same length), both faces."""
    for a0, a1, b0, b1 in zip(left[:-1], left[1:], right[:-1], right[1:]):
        q = np.array([a0, a1, b1, b0])
        n = unit(np.cross(q[1] - q[0], q[3] - q[0]))
        face(B, q, tint, tuple(n))
        face(B, (q - n * T)[::-1], tint, tuple(-n))


def smooth(B, n0):
    """Smooth-shade the four-sided faces made since face count n0 (rolled sheet and tube)."""
    B.bm.faces.ensure_lookup_table()
    for f in B.bm.faces[n0:]:
        f.smooth = len(f.verts) == 4


def leg(B, az):
    """Leg of rolled plate: slim shaft under the ring, sweeping out and widening into a long foot; three creased
    faces outside, two side plates back to the shaft [seen]."""
    d = np.array([math.cos(math.radians(az)), math.sin(math.radians(az)), 0.0])
    w = np.cross((0, 0, 1), d)
    prof = [(0.98, Z_RING + 0.05, 0.17), (1.00, 2.2, 0.18), (1.06, 1.6, 0.21), (1.20, 1.1, 0.27), (1.50, 0.66, 0.38), (2.00, 0.30, 0.52), (2.60, 0.11, 0.66), (3.15, -0.02, 0.76)]
    n0 = len(B.bm.faces)
    for (r0, z0, h0), (r1, z1, h1) in zip(prof, prof[1:]):
        at = lambda r, z, h, c, k: d * (r + c) + w * h * k + (0, 0, z)
        for k0, k1, c0, c1 in ((-1, -0.35, -0.10, 0), (-0.35, 0.35, 0, 0), (0.35, 1, 0, -0.10)):    # outer skin, edges set back
            q = [at(r0, z0, h0, c0, k0), at(r1, z1, h1, c0, k0), at(r1, z1, h1, c1, k1), at(r0, z0, h0, c1, k1)]
            face(B, q, facing=tuple(d + (0, 0, 0.4) + w * (k0 + k1) * 0.3))
        for s in (-1, 1):                                                                          # side plates
            q = [at(r0, z0, h0, -0.10, s), at(r1, z1, h1, -0.10, s), d * 0.78 + w * 0.12 * s + (0, 0, max(z1, -0.02)), d * 0.78 + w * 0.12 * s + (0, 0, z0)]
            face(B, q, STEEL_DARK, facing=tuple(w * s))
    smooth(B, n0)
    face(B, [d * 0.78 + w * 0.12 * i + (0, 0, z) for i, z in ((-1, -0.02), (1, -0.02), (1, Z_RING + 0.05), (-1, Z_RING + 0.05))], STEEL_DARK, tuple(-d))


def spline(pts, n):
    """n + 1 points of a Catmull-Rom curve through pts."""
    p = [np.array(q, float) for q in pts]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(n + 1):
        t = i / n * (len(p) - 3)
        k = min(int(t), len(p) - 4)
        t -= k
        a, b, c, d = p[k:k + 4]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t ** 3))
    return out


def blade(B, base, tip, bulge, wide, w, n=7, tint=(1, 1, 1)):
    """Crescent of thin plate from base to tip: `bulge` pushes its middle, `wide` = direction of its width w (widest in the middle)."""
    base, tip, bulge = (np.array(q, float) for q in (base, tip, bulge))
    A = unit(wide)
    ts = np.linspace(0, 1, n + 1)
    mid = [base + (tip - base) * t + bulge * 4 * t * (1 - t) for t in ts]
    ws = [w * (0.25 + 0.75 * math.sin(math.pi * min(1, 0.18 + 0.82 * t))) * (1 if t < 1 else 0.08) / 2 for t in ts]
    n0 = len(B.bm.faces)
    strip(B, [m - A * h for m, h in zip(mid, ws)], [m + A * h for m, h in zip(mid, ws)], tint)
    smooth(B, n0)


def tube(B, pts, r=0.04, n=6):
    n0 = len(B.bm.faces)
    pipe(B, pts, r, STEEL, n=n)
    smooth(B, n0)


def build(B, tier):
    """Read off the art guide photo (2022, taken from the south, 1 px = 6.1 mm at the ring) and the Everyday Tourist one (from
    the other side): four legs and a ring; a round tube sweeping over the west side as a big hoop with crescent plumes fanned
    to it; a second tube round the east side as the rim of a bowl of plumes with dark pointed scales on its near half; ribbed
    crescents under the ring and a long pointed wing low in the west [seen]. Depths, y, are [inferred] from the two views."""
    fine = {"hi": 1.0, "md": 0.6, "lo": 0.35}[tier]
    seg = lambda n: max(2, round(n * fine))
    thin = 1 if tier == "hi" else 2 if tier == "md" else 3
    for az in (208, 298, 28, 118):                        # four legs [seen, art guide photo]; azimuths [inferred]
        leg(B, az)
    for z in (Z_RING - 0.08, Z_RING + 0.12):              # the ring: two tubes
        tube(B, [(0.98 * math.cos(q), 0.98 * math.sin(q), z) for q in np.linspace(0, 2 * math.pi, seg(20) + 4)], 0.045, 6 if tier == "hi" else 4)
    for x, y in ((-0.32, 0.15), (0.05, -0.12)):            # two flat masts up through the middle
        plate(B, [(x - 0.09, y, Z_RING - 0.4), (x + 0.09, y, Z_RING - 0.4), (x + 0.09, y, 4.0), (x - 0.09, y, 4.0)], t=0.03, edges=True)
    hoop = spline([(-2.25, -0.5, 3.62), (-2.42, -0.1, 4.2), (-2.15, 0.35, 4.95), (-1.6, 0.65, 5.32), (-0.75, 0.85, 5.52), (0.1, 0.85, 5.42),
                   (0.75, 0.7, 5.05), (1.3, 0.45, 4.45), (1.65, 0.2, 3.95), (1.9, 0.0, 3.5)], seg(26))
    tube(B, hoop, 0.042, 6 if tier == "hi" else 4)
    rim = spline([(-0.75, -0.75, 4.42), (-0.1, -1.1, 3.95), (0.55, -1.3, 3.58), (1.35, -1.3, 3.42), (2.05, -1.0, 3.62), (2.5, -0.45, 3.98), (2.62, 0.15, 4.4),
                  (2.42, 0.7, 4.75), (1.95, 1.0, 4.95), (1.55, 1.0, 4.75), (1.2, 0.85, 4.1), (0.95, 0.6, 3.6)], seg(30))
    tube(B, rim, 0.038, 6 if tier == "hi" else 4)
    on = lambda c, t: np.array(c[min(len(c) - 1, round(t * (len(c) - 1)))])
    # plumes from the hub to the big hoop: broad crescents, bowed up in the west and over to the right further round
    for i, t in enumerate(np.linspace(0.03, 0.86, 12)):
        if i % thin and tier == "lo":
            continue
        tip = on(hoop, t)
        base = np.array([-0.45 + 0.75 * t, 0.12, 3.25 + 0.25 * math.sin(math.pi * t)])
        side = np.cross(tip - base, (0, 1, 0))
        blade(B, base, tip, unit(side) * (-0.42 if t < 0.55 else 0.45) * np.sign(side[2] if t < 0.55 else side[0]) * -1, (0.25, 0.75, 0.5), 0.42 - 0.12 * t, seg(8),
              (1, 1, 1) if i % 3 else STEEL_DARK)
    # plumes from the hub round the far and east side of the bowl, bowed out and down
    for i, t in enumerate(np.linspace(0.50, 0.97, 9)):
        if i % thin and tier == "lo":
            continue
        tip = on(rim, t)
        base = np.array([0.45, 0.05, 3.15])
        out = np.array([tip[0] - 0.4, tip[1], 0.0])
        blade(B, base, tip, unit(out) * 0.30 + (0, 0, -0.42), np.cross(out, (0, 0, 1)) + (0, 0, 0.3), 0.26, seg(8), (1, 1, 1) if i % 2 else STEEL_DARK)
    # dark pointed scales along the near rim, their feet on the bowl under it
    for i, t in enumerate(np.linspace(0.02, 0.62, 8)):
        a, c = on(rim, t), on(rim, min(1, t + 0.10))
        foot = a * 0.62 + np.array([0.32, 0.0, 0.38 * Z_RING]) + (0, 0, -0.60)
        foot2 = c * 0.62 + np.array([0.32, 0.0, 0.38 * Z_RING]) + (0, 0, -0.60)
        mid, mid2 = (a * 0.6 + foot * 0.4) + (0, -0.12, -0.12), (c * 0.55 + foot2 * 0.45) + (0, -0.12, -0.14)
        for q in ([a, mid, mid2], [mid, foot, foot2, mid2]):
            nrm = np.cross(q[1] - q[0], q[2] - q[0])
            q = q if nrm[1] < 0 else q[::-1]
            strip3(B, q, PLATE)
    # ribbed crescents under the ring on the east, nested, and three on the west
    for i in range(7):
        y = -1.05 + 0.28 * i
        blade(B, (0.35, y * 0.6, Z_RING - 0.15), (2.25 - 0.10 * abs(i - 2), y, 3.12 - 0.03 * i), (0.05, 0, -0.42), (0, 1, 0.35), 0.40, seg(8), PLATE if i % 2 else STEEL_DARK)
    for i in range(3):
        blade(B, (0.1, -0.5 + 0.5 * i, Z_RING - 0.1), (-1.15, -0.55 + 0.5 * i, Z_RING - 0.05), (0, 0, -0.34), (0, 1, 0.3), 0.36, seg(6), STEEL_DARK)
    # the wing: two creased halves running out to one point, low in the west
    wing = [(-0.55, 0.55), (-1.25, 0.52), (-1.95, 0.36), (-2.35, 0.16), (-2.62, 0.02)]
    line = [(-0.55, -0.35, Z_RING - 0.22), (-1.25, -0.5, 2.62), (-1.95, -0.62, 2.80), (-2.35, -0.66, 3.05), (-2.62, -0.68, 3.32)]
    n0 = len(B.bm.faces)
    strip(B, [np.array(p) + (0, -w * 0.35, w * 0.45) for p, (_, w) in zip(line, wing)], [np.array(p) for p in line], (1, 1, 1))
    strip(B, [np.array(p) for p in line], [np.array(p) + (0, w * 0.55, w * 0.25) for p, (_, w) in zip(line, wing)], STEEL_DARK)
    smooth(B, n0)
    for i in range(3 if tier != "lo" else 0):              # thin curved rods over the wing
        tube(B, spline([(-0.75, -0.3 + 0.2 * i, Z_RING), (-1.0, -0.35 + 0.2 * i, 3.3), (-1.5, -0.4 + 0.2 * i, 3.62), (-2.0 + 0.1 * i, -0.4 + 0.2 * i, 3.66 + 0.08 * i)], seg(7)), 0.022, 4)


def strip3(B, q, tint):
    """Flat thin plate of 3 or 4 corners, both faces."""
    q = np.array(q)
    n = unit(np.cross(q[1] - q[0], q[2] - q[0])) * T
    face(B, q, tint, tuple(n))
    face(B, (q - n)[::-1], tint, tuple(-n))


# ---------------------------------------------------------------- cameras ----
# eye-matched to refs/ref1_mound2005.jpg (D'Arcy Norman 2005, on its old mound; the mound is not modelled)
CMP = {"cpag2022": (((-0.4, -11.0, 1.5), (0.0, 0.0, 2.95), 38.0), (768, 768)), "north": (((2.5, 13.0, 1.5), (0.0, 0.0, 3.2), 38.0), (900, 640)),
       "ref1_mound2005": (((2.0, -24.0, 1.2), (0.0, 0.0, 3.6), 32.0), (768, 576))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    bud, lods = bk.export(build, CODE, OUT, max_tris, max_bytes, post=mt.stand)      # hi/md/lo glbs + <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         name="Prairie Chicken (Untitled, George Norris)", artist="George A. Norris", year=1975)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-11.0, -12.0, 7.0), (0.0, 0.0, 2.8), 35.0), (960, 640))
        for name, (cam, size) in CMP.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
