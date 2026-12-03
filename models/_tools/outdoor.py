"""Shared helpers for the merged outdoor-detail models (STR_EEEL_ARCHES, STR_ENG_COURT, STR_MFH_COURT):
tinted solids on the trim's neutral tile, terrain heights as viewer/src/map/terrain.ts, and the build pipeline."""

import json
import math
import os

import modelkit as mk

_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R
_T = json.load(open(os.path.join(mk.MODELS, "..", "data", "terrain.json")))


def offset(origin, ref):
    """Metres east, north of `ref` (lat, lon) from `origin`."""
    return (ref[1] - origin[1]) * KX, (ref[0] - origin[0]) * KY


def ground(origin, x, y):
    """Terrain height at model (x, y) relative to the ground at the model origin."""
    def h(x_, y_):
        nx, s = _T["nx"], _T["step"]
        a = ((origin[1] + 114.13) * KX + x_ - _T["x0"]) / s - 0.5
        b = (-(origin[0] - 51.078) * KY - y_ - _T["z0"]) / s - 0.5
        i, j = int(a), int(b)
        u, v = a - i, b - j
        g = lambda i, j: _T["heights"][j * nx + i] / 10
        p, q = g(i, j), g(i + 1, j + 1)
        return p + u * (g(i + 1, j) - p) + v * (q - g(i + 1, j)) if u >= v else p + v * (g(i, j + 1) - p) + u * (q - g(i, j + 1))
    return h(x, y) - h(0, 0)


def face(B, pts, tint, out):
    B.face(pts, B.uv_flat("neutral", pts) or [(0.5, sum(B.strip("neutral")) / 2)] * len(pts), tint, out)


def prism(B, ring, z0, z1, tint, top=True, bottom=False, under=None):
    """Convex footprint `ring` from z0 to z1 (numbers, or one per corner)."""
    n = len(ring)
    lo = z0 if isinstance(z0, (list, tuple)) else [z0] * n
    hi = z1 if isinstance(z1, (list, tuple)) else [z1] * n
    cx, cy = sum(p[0] for p in ring) / n, sum(p[1] for p in ring) / n
    for i in range(n):
        j = (i + 1) % n
        a, b = ring[i], ring[j]
        pts = [(*a, lo[i]), (*b, lo[j]), (*b, hi[j]), (*a, hi[i])]
        face(B, pts, tint, ((a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy, 0))
    if top:
        face(B, [(*p, z) for p, z in zip(ring, hi)], tint, (0, 0, 1))
    if bottom:
        face(B, [(*p, z) for p, z in zip(ring, lo)], under or tint, (0, 0, -1))


def hexa(B, lo, hi, tint):
    """Convex block between two quads with matching corners."""
    c = [sum(p[i] for p in lo + hi) / 8 for i in range(3)]
    for q in [lo, hi] + [[lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]] for i in range(4)]:
        face(B, q, tint, tuple(sum(p[i] for p in q) / 4 - c[i] for i in range(3)))


def box(B, x0, x1, y0, y1, z0, z1, tint, **kw):
    prism(B, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1, tint, **kw)


def bar(B, a, b, w, h, tint):
    """Beam of section w (level) x h from point a to point b (x, y, z of its underside centre)."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy)
    sx, sy = (-dy / L * w / 2, dx / L * w / 2) if L > 1e-6 else (w / 2, 0)
    if L <= 1e-6:                       # upright post: h is its depth
        box(B, a[0] - w / 2, a[0] + w / 2, a[1] - h / 2, a[1] + h / 2, a[2], b[2], tint, bottom=True)
        return
    ring = [(a[0] + sx, a[1] + sy), (b[0] + sx, b[1] + sy), (b[0] - sx, b[1] - sy), (a[0] - sx, a[1] - sy)]
    lo = [a[2], b[2], b[2], a[2]]
    prism(B, ring, lo, [z + h for z in lo], tint, bottom=True)


def pipeline(code, here, origin, osm, build, height, views, extra, render=True, max_tris=6000, max_bytes=250_000):
    out = os.environ.get("MK_OUT") or here
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, code)
    path = mk.export_glb(obj, os.path.join(out, f"{code}.glb"))
    meta = mk.write_meta(out, code, {"centroid_latlon": list(origin), "osm": {"id": osm}}, height,
                         mk.budget(path, max_tris, max_bytes), 0, **extra)
    mk.bpy.context.preferences.filepaths.save_version = 0
    blend = os.path.join(out, f"{code}.blend")
    mk.bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
    mk.bpy.ops.file.make_paths_relative()
    mk.bpy.ops.wm.save_mainfile(compress=True)
    if render:
        mk.render_setup()
        for name, cam in views.items():
            mk.render(os.path.join(out, "renders", f"{name}.png"), cam, (960, 640))
    print("MODEL", meta)
    return meta
