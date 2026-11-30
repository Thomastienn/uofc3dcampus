"""ART_OLYMPIC_ARCH: the Olympic Arch (TransCanada PipeLines Arch), Colette Whiten, Paul Kipps and
Jack Diamond, 1988: a bowed weathering-steel plate arching over the walk, pushed up by four
life-size bronze figures at its feet, on a concrete pad; in front of the Kinesiology complex
(OSM way/1303614748, tourism=artwork, area 10 x 6 m = the pad). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_OLYMPIC_ARCH/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import random
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE


# -------------------------------------------------------------- helpers ----
def face(B, pts, sw, tint=(1, 1, 1), out=None):
    """Planar polygon on a swatch, or anywhere inside a plain strip (neutral) for tinting."""
    pts = [tuple(float(c) for c in p) for p in pts]
    uv = B.uv_flat(sw, pts) or [(0.5, sum(B.strip(sw)) / 2)] * len(pts)
    f = B.face(pts, uv, tint, out)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def hull(B, pts, sw, tint=(1, 1, 1)):
    """Closed convex solid: the convex hull of 3D points (boxes, plinths, rocks, body parts)."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new([float(c) for c in p])
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(np.array(pts, float), 0)
    for f in bm.faces:
        q = [v.co[:] for v in f.verts]
        face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    bm.free()


def box(c, size, yaw=0.0):
    """8 corners of a box centred on c, size (x, y, z) before a yaw (degrees, CCW) about z."""
    a = math.radians(yaw)
    ca, sa = math.cos(a), math.sin(a)
    out = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                x, y = sx * size[0] / 2, sy * size[1] / 2
                out.append((c[0] + ca * x - sa * y, c[1] + sa * x + ca * y, c[2] + sz * size[2] / 2))
    return out


def ring(c, r, z, n=8, rot=0.0):
    """n points of a horizontal circle; r may be (rx, ry)."""
    rx, ry = (r, r) if np.isscalar(r) else r
    return [(c[0] + rx * math.cos(rot + 2 * math.pi * k / n), c[1] + ry * math.sin(rot + 2 * math.pi * k / n), z)
            for k in range(n)]


def pipe(B, pts, r, sw, tint=(1, 1, 1), n=6, caps=True):
    """Round pipe of n sides along a 3D polyline (parallel-transport frames, no twist)."""
    P = np.array(pts, float)
    m = len(P)
    T = [P[min(i + 1, m - 1)] - P[max(i - 1, 0)] for i in range(m)]
    T = [t / np.linalg.norm(t) for t in T]
    U = np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < 0.9 else (1, 0, 0))
    rings = []
    for i in range(m):
        U = U - np.dot(U, T[i]) * T[i]
        U /= np.linalg.norm(U)
        V = np.cross(T[i], U)
        rings.append([P[i] + r * (math.cos(2 * math.pi * k / n) * U + math.sin(2 * math.pi * k / n) * V) for k in range(n)])
    for i in range(m - 1):
        c = (P[i] + P[i + 1]) / 2
        for k in range(n):
            q = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]]
            face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    if caps:
        face(B, rings[0], sw, tint, out=tuple(-T[0]))
        face(B, rings[-1], sw, tint, out=tuple(T[-1]))


_PAD = ((-2.92, 4.77), (-2.29, -5.1), (2.92, -4.77), (2.29, 5.1))   # way/1303614748 in this frame [osm]
O = {"centroid_latlon": [51.0773785, -114.1319095], "osm": {"id": "way/1303614748"}}
REFS = 0                        # committable reference photos in refs/ (all photos are view-only)
EXTRA = {"name": "Olympic Arch", "artist": "Colette Whiten, Paul Kipps, Jack Diamond"}

# ---------------------------------------------------------------- BUILD ----
CORTEN = (0.42, 0.29, 0.23)     # sRGB tint on `neutral`: rusted weathering steel [seen]
BRONZE = (0.5, 0.55, 0.45)      # sRGB tint on `metal_light`: green-grey bronze figures [seen]
HEIGHT = 4.5                    # apex [seen, ref arch1, people for scale]
SPAN = 10.0
HALF = 3.0                      # feet +-3.0 m along the pad axis [seen, aerials]
DEPTH = 4.0                     # plate width along the walk [seen: 4.3-4.7 m on Esri and Bing; ref arch1
                                # has ~15 people standing under it]
T = 0.06                        # plate thickness [inferred]
AX = np.array([-0.0637, 0.998])          # pad long axis (N-S, 3.7 deg west of north) [osm]
AC = np.array([AX[1], -AX[0]])           # across: along the E-W walk


def P(s, w, z):
    """(s along the pad axis, w across it, z) -> model."""
    return (*(s * AX + w * AC), z)


def build(B):
    hull(B, [P(*p, z) for p in ((-4.95, -2.92), (4.95, -2.92), (4.95, 2.92), (-4.95, 2.92)) for z in (0, 0.1)], "concrete")
    n = 12
    curve = []                                         # bow: round crown, straight splayed legs [seen, ref arch1]
    for i in range(n + 1):
        t = -1 + 2 * i / n
        curve.append((HALF * t, 0.1 + (HEIGHT - 0.1) * (1 - abs(t) ** 2.5)))
    for (s0, z0), (s1, z1) in zip(curve[:-1], curve[1:]):
        d = np.array([s1 - s0, z1 - z0]) / math.hypot(s1 - s0, z1 - z0)
        nrm = np.array([-d[1], d[0]])                  # outward (up / away from the opening)
        outer = [(s0 + nrm[0] * T / 2, z0 + nrm[1] * T / 2), (s1 + nrm[0] * T / 2, z1 + nrm[1] * T / 2)]
        inner = [(s0 - nrm[0] * T / 2, z0 - nrm[1] * T / 2), (s1 - nrm[0] * T / 2, z1 - nrm[1] * T / 2)]
        on = tuple(nrm[0] * AX) + (nrm[1],)
        face(B, [P(s, -DEPTH / 2, z) for s, z in outer] + [P(s, DEPTH / 2, z) for s, z in outer[::-1]], "neutral", CORTEN, out=on)
        face(B, [P(s, -DEPTH / 2, z) for s, z in inner] + [P(s, DEPTH / 2, z) for s, z in inner[::-1]], "neutral", CORTEN,
             out=tuple(-c for c in on))
        for w in (-DEPTH / 2, DEPTH / 2):              # plate edges
            face(B, [P(*outer[0][:1], w, outer[0][1]), P(outer[1][0], w, outer[1][1]), P(inner[1][0], w, inner[1][1]),
                     P(inner[0][0], w, inner[0][1])], "neutral", CORTEN, out=(*(np.sign(w) * AC), 0))
    for s in (-1, 1):                                  # four crouching figures pushing the feet [seen]
        for w in (-1.1, 1.1):
            f = s * (HALF + 0.55)                      # hips, outside the foot
            hull(B, [P(f + s * dx, w + dw, z) for dx in (-0.2, 0.2) for dw in (-0.2, 0.2) for z in (0.1, 0.5)],
                 "metal_light", BRONZE)                # legs, folded
            hull(B, [P(f + s * 0.05 + s * dx, w + dw, 0.45) for dx in (-0.18, 0.18) for dw in (-0.22, 0.22)] +
                 [P(s * (HALF - 0.05) + s * dx, w + dw, 0.95) for dx in (-0.12, 0.12) for dw in (-0.24, 0.24)],
                 "metal_light", BRONZE)                # torso leaning into the plate
            hull(B, [P(s * (HALF - 0.15), w + dw, z) for dw in (-0.1, 0.1) for z in (0.95, 1.17)] +
                 [P(s * (HALF + 0.05), w, 1.07)], "metal_light", BRONZE)   # head
            pipe(B, [P(s * (HALF + 0.05), w + 0.2 * np.sign(w), 0.9), P(s * (HALF - 0.35), w + 0.25 * np.sign(w), 1.35)],
                 0.06, "metal_light", BRONZE, n=5)     # arm on the plate


CAMERAS = {"walk_e": (((10.0, 0.6, 1.6), (0.0, 0.0, 2.2), 30.0), (960, 640))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS, **EXTRA)
    if render:
        mk.render_setup()
        r = max(HEIGHT, SPAN) * 2.2
        mk.render(os.path.join(OUT, "renders", "overview.png"),
                  ((-r * 0.75, -r * 0.95, r * 0.6), (0.0, 0.0, HEIGHT * 0.4), 35.0), (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
