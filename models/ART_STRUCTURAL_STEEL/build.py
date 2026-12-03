"""ART_STRUCTURAL_STEEL: "Structural Steel", the yellow steel-connection teaching sculpture beside
Engineering Block F (OSM node/2762720966); a CISC Alberta teaching aid of 1997 in the style of
Duane Ellifritt's steel sculpture. References in refpack/REFS.md. The origin is the centre of the
yellow frame on the Esri aerial, 2.7 m WNW of the OSM node.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_STRUCTURAL_STEEL/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below.
"""

import math
import os
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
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


O = {"centroid_latlon": [51.0792513, -114.1323288], "osm": {"id": "node/2762720966"}}
REFS = 0                        # committable reference photos in refs/ (none found)
EXTRA = {"name": "Structural Steel", "note": "placed on the Esri aerial position, 2.7 m WNW of the OSM node"}

# ---------------------------------------------------------------- BUILD ----
YELLOW = (1.0, 0.78, 0.12)      # sRGB tint on `neutral`: safety yellow [seen, Esri aerial, SV 2026]
DARK = (0.22, 0.22, 0.24)       # plaque lectern [seen, SV 2026]
HEIGHT = 3.3                    # top of the truss [seen, SV 2026 scale: column ~0.3 m]
SPAN = 2.7                      # E-W reach of the beams [seen, SV 2026]
YAW = -8.0                      # beam plane, degrees CCW from east [seen, aerial]


def ibeam(B, a, b, d=0.3, w=0.2, t=0.03):
    """Wide-flange member a->b: two flanges (w wide) and a web, depth d; web vertical for level members."""
    a, b = np.array(P(*a), float), np.array(P(*b), float)
    u = (b - a) / np.linalg.norm(b - a)
    side = np.cross((0, 0, 1), u) if abs(u[2]) < 0.9 else np.array(P(1.0, 0, 0))
    side /= np.linalg.norm(side)
    up = np.cross(u, side)
    for o, hw, hd in ((up * (d - t) / 2, w / 2, t / 2), (-up * (d - t) / 2, w / 2, t / 2), (0 * up, t / 2, d / 2 - t)):
        hull(B, [p + o + sw * side * hw + su * up * hd for p in (a, b) for sw in (-1, 1) for su in (-1, 1)],
             "neutral", YELLOW)


def P(x, y, z):
    """(x along the beam plane, y toward its back (north), z) -> model."""
    a = math.radians(YAW)
    return (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z)


def build(B):
    """Central column with a deep girder and stubs at ~1.1 m, a beam at ~2.1 m and a truss on top
    [seen, UC Geospatial SV Jul 2026 from the south; x measured against the 0.3 m column]."""
    hull(B, box(P(0, 0, -0.1), (1.6, 1.4, 0.24), YAW), "concrete")                      # paving pad
    hull(B, box(P(0, 0, 0.04), (0.6, 0.6, 0.04), YAW), "neutral", YELLOW)               # base plate
    ibeam(B, (0, 0, 0.06), (0, 0, 3.05), 0.3, 0.3)                                       # column
    hull(B, box(P(0, 0, 3.06), (0.4, 0.4, 0.03), YAW), "neutral", YELLOW)               # cap plate
    ibeam(B, (-1.42, 0.3, 1.12), (1.27, 0.3, 1.12), 0.5, 0.25)                           # level 1 girder
    ibeam(B, (-0.5, -0.8, 0.96), (-0.5, 0.18, 0.96), 0.22, 0.15)                         # stub toward the walk
    hull(B, box(P(0, -0.22, 1.1), (0.4, 0.15, 0.35), YAW), "neutral", YELLOW)           # connection plates
    ibeam(B, (-0.3, -0.15, 1.15), (-0.12, -0.15, 2.0), 0.15, 0.12)                       # brace
    ibeam(B, (-1.3, 0.22, 2.08), (1.24, 0.22, 2.08), 0.25, 0.18)                         # level 2 beam
    hull(B, box(P(0.07, -0.2, 2.33), (0.4, 0.25, 0.3), YAW), "neutral", YELLOW)         # level 2 bracket
    for a, b in (((-0.95, 0.22, 2.2), (-0.95, 0.22, 3.0)), ((0.65, 0.22, 2.2), (0.65, 0.22, 3.2)),
                 ((0.0, 0.22, 2.2), (-1.2, 0.22, 3.3)), ((0.1, 0.22, 2.2), (1.17, 0.22, 2.65)),
                 ((-0.3, 0.22, 2.95), (1.17, 0.22, 3.25))):
        ibeam(B, a, b, 0.15, 0.12)                                                       # truss on top
    hull(B, box(P(-0.6, -1.3, 0.45), (0.06, 0.06, 0.9), YAW), "grey_dark", DARK)        # lectern post
    hull(B, [P(-0.6 + dx, -1.3 + dy, 0.9 + 0.35 * dy) for dx in (-0.25, 0.25) for dy in (-0.17, 0.17)] +
         [P(-0.6 + dx, -1.3 + dy, 0.93 + 0.35 * dy) for dx in (-0.25, 0.25) for dy in (-0.17, 0.17)],
         "grey_dark", DARK)                                                              # plaque, no text


CAMERAS = {"sv2026": (((0.85, -14.4, 1.9), (0.0, 0.0, 1.65), 90.0), (900, 632))}     # UC Geospatial pano


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=3000, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods, **EXTRA)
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
