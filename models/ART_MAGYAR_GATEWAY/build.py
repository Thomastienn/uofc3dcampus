"""ART_MAGYAR_GATEWAY: "Magyar Centennial Gateway" (Roy J. Hamill, 1994), a Szekely-style gate in
bright and charcoal steel with copper folk-art tulips, donated by the Hungarian Veterans'
Association; on the lawn west of University CTrain station (OSM node/2762720949).
References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_MAGYAR_GATEWAY/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = centre of the gate at ground (Esri aerial:
1.9 m west and 1.3 m north of the OSM node, which marks the plaque in front of it), z = 0 = lawn.
u runs along the gate from its south end to its north end (bearing BEARING); n is the facing
direction, east-south-east (the front with the plaques).
"""

import math
import os
import sys

import bmesh
import numpy as np
from mathutils import Vector, geometry

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
from blobkit import hull  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                        # committable reference photos in refs/ (all view-only)
O = {"centroid_latlon": [51.0795598, -114.12416], "osm": {"id": "node/2762720949"}}

BEARING = 12.0          # gate axis, degrees east of north (Esri aerial) [seen]
# u, z measured on the front view (SV 2026, 9.65 mm/px over the 6.8 m panel) and the art guide photo (2020s) [seen]
W = 6.8                 # panel length between the outer post faces (aerial roof ~7.2 m) [seen]
T = 0.3                 # wall thickness (deep reveal of the round window) [seen]
POST_D = 0.5            # depth of the three posts [seen, art guide photo]
Z_DARK = 2.05           # charcoal posts below, bright steel wall above [seen]
Z_EAVE = 4.75           # underside of the roof [seen]
Z_RIDGE = 5.7
HEIGHT = 6.3            # top of the ridge birds
ROOF_U, ROOF_N = 3.95, 0.8   # eave half length and half depth [seen SV front; depth from the aerial and the overhang]
STEEL = "metal_light"    # bright brushed stainless wall and roof [seen]
COAL, COAL_T = "grey_dark", (1.05, 1.1, 1.15)       # charcoal panels and posts (57, 62, 71) [seen]
SEAM = (0.4, 0.4, 0.42)      # black ribs of the fan [seen]
FRIEZE = (0.80, 0.33, 0.20)  # orange-red wave board along both eaves [seen]
CARVED = (0.42, 0.17, 0.13)  # dark red carved boards on the post ends, ridge spires and birds [seen]
RUSTS = ((0.78, 0.40, 0.20), (0.72, 0.31, 0.16), (0.80, 0.48, 0.26))    # mottled copper of the tulips [seen]
TULIP = [(0.0, -0.62), (0.32, -0.5), (0.5, -0.15), (0.44, 0.25), (0.62, 0.62), (0.28, 0.45), (0.0, 0.85), (-0.28, 0.45),
         (-0.62, 0.62), (-0.44, 0.25), (-0.5, -0.15), (-0.32, -0.5)]     # three-petal tulip, cup up, unit size
WAVE = [(0, 0), (1, 0), (1, 0.42), (0.86, 0.42), (0.74, 0.30), (0.62, 0.36), (0.62, 0.55), (0.74, 0.70), (0.86, 0.74), (0.72, 0.92),
        (0.45, 0.95), (0.22, 0.72), (0.1, 0.42), (0, 0.42)]              # curl of the frieze

_b = math.radians(BEARING)
U = np.array([math.sin(_b), math.cos(_b), 0.0])
N = np.array([math.cos(_b), -math.sin(_b), 0.0])     # U x Z = N, so CCW in (u, z) faces +N
Z = np.array([0.0, 0.0, 1.0])


def p(u, n, z):
    return U * u + N * n + Z * z


def uv(B, tile):
    if tile in mk.TRIM["swatches"]:
        u, v = mk.TRIM["swatches"][tile]["uv"]
        return (u, 1 - v)
    b, t = B.strip(tile)
    return (0.5, (b + t) / 2)


def face(B, pts, tile=STEEL, tint=(1, 1, 1), facing=None):
    f = B.face([tuple(map(float, q)) for q in pts], [uv(B, tile)] * len(pts), tint,
               None if facing is None else tuple(map(float, facing)))
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def area(loop):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1])) / 2


def arc(cu, cz, r, a0, a1, n):
    return [(cu + r * math.cos(a0 + (a1 - a0) * i / n), cz + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def holed_plate(B, outer, holes, n0, n1, tile=STEEL, tint=(1, 1, 1)):
    """Plate in the (u, z) plane between n0 (back) and n1 (front), with holes; side faces included."""
    loops = [outer] + holes
    loops = [lp if area(lp) > 0 else lp[::-1] for lp in loops]          # all CCW
    flat = [pt for lp in loops for pt in lp]
    tris = geometry.tessellate_polygon([[Vector((u, z, 0)) for u, z in lp] for lp in loops])
    for tri in tris:
        q = [flat[i] for i in tri]
        face(B, [p(u, n1, z) for u, z in q], tile, tint, facing=N)
        face(B, [p(u, n0, z) for u, z in q], tile, tint, facing=-N)
    for k, lp in enumerate(loops):
        s = 1 if k == 0 else -1                                          # holes: sides face into the hole
        for a, b in zip(lp, lp[1:] + lp[:1]):
            du, dz = b[0] - a[0], b[1] - a[1]
            face(B, [p(a[0], n0, a[1]), p(b[0], n0, b[1]), p(b[0], n1, b[1]), p(a[0], n1, a[1])], tile, tint,
                 facing=(U * dz - Z * du) * s)


def box(B, u0, u1, n0, n1, z0, z1, tile=STEEL, tint=(1, 1, 1), bottom=False):
    c = [p(u, n, 0) for u, n in ((u0, n0), (u1, n0), (u1, n1), (u0, n1))]
    for i in range(4):
        a, b = c[i], c[(i + 1) % 4]
        face(B, [a + Z * z0, b + Z * z0, b + Z * z1, a + Z * z1], tile, tint,
             facing=(a + b) / 2 - p((u0 + u1) / 2, (n0 + n1) / 2, 0))
    face(B, [q + Z * z1 for q in c], tile, tint, facing=Z)
    if bottom:
        face(B, [q + Z * z0 for q in c], tile, tint, facing=-Z)


def accent(B, pts_uz, tint, off=0.012, n=0.0, t=T / 2, tile="neutral"):
    """Flat shape laid on both faces of a panel of half thickness t centred on n (off: standoff)."""
    for nn, f in ((n + t + off, N), (n - t - off, -N)):
        face(B, [p(u, nn, z) for u, z in pts_uz], tile, tint, facing=f)


def turned(pts, cu, cz, s, ang):
    """Shape scaled by s, its +y turned to the angle ang (radians), moved to (cu, cz)."""
    a = ang - math.pi / 2
    return [(cu + s * (x * math.cos(a) - y * math.sin(a)), cz + s * (x * math.sin(a) + y * math.cos(a))) for x, y in pts]


def tulip(B, cu, cz, s, ang, k):
    """Copper tulip pointing outwards, a long thin stem behind it and an inner petal in another shade."""
    accent(B, turned(TULIP, cu, cz, s, ang), RUSTS[k % 3], t=LEAF_T)
    with mt.tier(B, "md"):
        accent(B, turned([(-0.07, -0.6), (0.07, -0.6), (0, -1.35)], cu, cz, s, ang), RUSTS[k % 3], t=LEAF_T)
    with mt.tier(B, "hi"):
        accent(B, turned([(0, -0.45), (0.2, -0.1), (0.14, 0.3), (0, 0.62), (-0.14, 0.3), (-0.2, -0.1)], cu, cz, s, ang), RUSTS[(k + 2) % 3], 0.02, t=LEAF_T)


LEAF_T = 0.05           # half thickness of the fan and door leaves [inferred]
CU, HUB = 0.96, 2.17    # middle of the big arch, height of the fan's hub [seen]
CD = -2.25              # middle of the small door [seen]


def surf(u0, u1, z, n, h):
    """Lower edge of a leaf cut as n breaking waves of height h, from u1 back to u0 (you see the lawn through the curls)."""
    w = (u1 - u0) / n
    one = [(0, .52), (.02, .24), (.12, .06), (.3, 0), (.55, .16), (.78, .55), (.9, .85), (.99, .98), (1.08, .92), (1.12, .74), (1.05, .60)]
    pts = [(u0 + w * (k + x), z + h * y) for k in range(n) for x, y in (one if k < n - 1 else one[:8])]
    return pts[::-1]


def gate(B):
    h, m = W / 2, {"arch": 20, "door": 10}
    # bright wall above the posts: round window, and the two openings whose arches stand higher than the leaves in them,
    # so a crescent of sky shows over each [seen]
    big = arc(CU, 2.42, 2.09, 0, math.pi, m["arch"])
    door = [(u, Z_DARK + (z - Z_DARK) * 0.5) for u, z in arc(CD, Z_DARK, 0.73, 0, math.pi, m["door"])]
    outer = [(-h, Z_DARK), (-h, Z_EAVE), (h, Z_EAVE), (h, Z_DARK), (CU + 2.09, Z_DARK)] + big + [(CU - 2.09, Z_DARK)] + door
    holed_plate(B, outer, [arc(-2.26, 3.32, 0.55, 0, 2 * math.pi, 16)[:-1]], -T / 2, T / 2)
    for u0, u1 in ((-h, CD - 0.73), (CD + 0.73, CU - 2.09), (CU + 2.09, h)):          # charcoal posts
        box(B, u0, u1, -POST_D / 2, POST_D / 2, -0.1, Z_DARK, COAL, COAL_T)
    for s in (-1, 1):                                                                 # carved boards up both ends
        box(B, *sorted((s * h, s * (h + 0.05))), -0.17, 0.17, Z_DARK, Z_EAVE, "neutral", CARVED)
        with mt.tier(B, "hi"):
            for k in range(9):
                z = Z_DARK + 0.17 + 0.29 * k
                face(B, [p(s * (h + 0.056), a, z + b) for a, b in ((-0.13, 0), (0, -0.1), (0.13, 0), (0, 0.1))], "neutral", FRIEZE, facing=U * s)
    # the fan: charcoal leaf, seven black ribs from the hub, seven tulips between them, wave-cut foot
    leaf = [(CU + 2.05, 0.7)] + arc(CU, 2.05, 2.05, 0, math.pi, m["arch"]) + surf(CU - 2.05, CU + 2.05, 0.2, 4, 0.42)[::-1]
    holed_plate(B, leaf, [], -LEAF_T, LEAF_T, COAL, COAL_T)
    for a in (112, 69, 23.5, -21, 270, 205, 159):
        d = np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        L = next(t for t in np.arange(0.5, 3, 0.02) if abs(d[0] * t) > 2.03 or (HUB + d[1] * t > 2.05 and math.hypot(d[0] * t, HUB + d[1] * t - 2.05) > 2.03)
                 or HUB + d[1] * t < 0.6)
        e = np.array([-d[1], d[0]]) * 0.03
        q = [(CU + x, HUB + z) for x, z in (e, -e, d * L - e, d * L + e)]
        accent(B, q, SEAM, 0.02, t=LEAF_T, tile=COAL)
    for k, (a, r) in enumerate(((90, 1.35), (47, 1.2), (2, 1.2), (-44, 1.17), (227, 1.22), (180, 1.2), (134, 1.24))):
        a = math.radians(a)
        tulip(B, CU + r * math.cos(a), HUB + r * math.sin(a), 0.42, a, k)
    # the small door: sun disc over three little tulips
    leaf = [(CD + 0.71, 0.6)] + arc(CD, 1.48, 0.71, 0, math.pi, m["door"]) + surf(CD - 0.71, CD + 0.71, 0.25, 3, 0.26)[::-1]
    holed_plate(B, leaf, [], -LEAF_T, LEAF_T, COAL, COAL_T)
    accent(B, arc(CD, 1.79, 0.33, 0, 2 * math.pi, 14)[:-1], RUSTS[1], t=LEAF_T)
    with mt.tier(B, "md"):
        for du in (-0.36, 0.0, 0.36):
            accent(B, turned([(-0.5, -0.7), (-0.25, -0.35), (0, -0.6), (0.25, -0.35), (0.5, -0.7), (0.42, 0), (0.15, 0.3), (0.25, 0.8), (-0.25, 0.8), (-0.15, 0.3), (-0.42, 0)],
                             CD + du, 1.07, 0.24, math.pi / 2), RUSTS[0], t=LEAF_T)


def spire(B, u, n=3, h=0.42):
    """Twisted dark red post standing on the ridge."""
    for k in range(n):
        z, w, a = Z_RIDGE - 0.06 + h * k / n, 0.07, 0.6 * k
        c = [p(u, 0, 0) + (U * math.cos(a + i * math.pi / 2) + N * math.sin(a + i * math.pi / 2)) * w for i in range(4)]
        for i in range(4):
            q0, q1 = c[i], c[(i + 1) % 4]
            face(B, [q0 + Z * z, q1 + Z * z, q1 + Z * (z + h / n), q0 + Z * (z + h / n)], "neutral", CARVED, facing=(q0 + q1) / 2 - p(u, 0, 0))


def bird(B, u):
    """Cut-out bird with raised wings and fanned tail on top of a spire, wings along the ridge."""
    z = Z_RIDGE + 0.34
    body = [(-0.05, 0), (0.05, 0), (0.09, 0.12), (0.05, 0.24), (0.02, 0.30), (-0.03, 0.30), (-0.05, 0.24), (-0.09, 0.12)]
    wing = [(0.05, 0.05), (0.22, 0.12), (0.36, 0.26), (0.31, 0.29), (0.35, 0.39), (0.26, 0.37), (0.24, 0.45), (0.14, 0.31), (0.06, 0.17)]
    for shape in (body, wing, [(-x, y * 1.15) for x, y in wing]):
        for nn, f in ((0.012, N), (-0.012, -N)):
            face(B, [p(u + x, nn, z + y) for x, y in shape], "neutral", CARVED, facing=f)


def roof(B):
    ru, rn, ze, zr, r = ROOF_U, ROOF_N, Z_EAVE + 0.33, Z_RIDGE, 2.75
    face(B, [p(-ru, -rn, ze), p(ru, -rn, ze), p(ru, rn, ze), p(-ru, rn, ze)], COAL, facing=-Z)                # dark soffit
    box(B, -3.5, 3.5, -0.42, 0.42, Z_EAVE, ze, COAL, (0.5, 0.5, 0.5), bottom=True)                            # black band behind the waves
    for s in (1, -1):
        for u0, u1, a in ((-3.58, 3.58, 0.46),):
            n = 22
            w = (u1 - u0) / n
            face(B, [p(u0, s * a, Z_EAVE + 0.02), p(u1, s * a, Z_EAVE + 0.02), p(u1, s * a, Z_EAVE + 0.12), p(u0, s * a, Z_EAVE + 0.12)], "neutral", FRIEZE, facing=N * s)
            with mt.tier(B, "md"):
                for k in range(n):
                    curl = [(u0 + w * (k + x), Z_EAVE + 0.02 + 0.32 * y) for x, y in WAVE[2:]]
                    face(B, [p(u, s * (a + 0.004), z) for u, z in curl], "neutral", FRIEZE, facing=N * s)
        slope = N * s * 0.6 + Z
        face(B, [p(-ru, s * rn, ze + 0.03), p(ru, s * rn, ze + 0.03), p(r, 0, zr), p(-r, 0, zr)], STEEL, facing=slope)
        face(B, [p(-ru, s * rn, ze), p(ru, s * rn, ze), p(ru, s * rn, ze + 0.03), p(-ru, s * rn, ze + 0.03)], STEEL, facing=N * s)
        face(B, [p(s * ru, -rn, ze), p(s * ru, rn, ze), p(s * ru, rn, ze + 0.03), p(s * ru, -rn, ze + 0.03)], STEEL, facing=U * s)
        face(B, [p(s * ru, -rn, ze + 0.03), p(s * ru, rn, ze + 0.03), p(s * r, 0, zr)], STEEL, facing=U * s * 0.5 + Z)      # hipped ends
    with mt.tier(B, "md"):
        for u in (-2.7, 0.35, 2.55):
            spire(B, u)
        bird(B, -2.7)
        bird(B, 2.55)


def tulip_block(B):
    """Black tapered block with an orange tulip on each face, in front of the gate [seen]."""
    c, b, t, h = (-0.4, 4.9), 0.42, 0.33, 0.72
    lo = [p(c[0] + i * b, c[1] + j * b, -0.1) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    hi = [p(c[0] + i * t, c[1] + j * t, h) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    face(B, hi, COAL, COAL_T, facing=Z)
    for i, o in enumerate((-N, U, N, -U)):
        a0, a1, z1, z0 = lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]
        face(B, [a0, a1, z1, z0], COAL, COAL_T, facing=o)
        x, up, m = (a1 - a0) / np.linalg.norm(a1 - a0), (z0 + z1 - a0 - a1) / 2, (a0 + a1 + z0 + z1) / 4
        up = up / np.linalg.norm(up)
        with mt.tier(B, "md"):
            face(B, [m + x * u * 0.36 + up * (v * 0.36 + 0.02) + o * 0.02 for u, v in TULIP], "neutral", FRIEZE, facing=o)


def build():
    B = mk.Builder()
    gate(B)
    roof(B)
    face(B, [p(-3.8, -0.8, 0.03), p(3.8, -0.8, 0.03), p(3.8, 0.8, 0.03), p(-3.8, 0.8, 0.03)], "concrete", (0.95, 0.85, 0.8), facing=Z)  # pinkish paver strip
    tulip_block(B)
    rock = [p(0.9 + x, y, z) for x, y, z in ((-0.72, -0.2, 0), (-0.6, 0.3, 0), (0.65, 0.3, 0), (0.72, -0.2, 0), (-0.45, -0.1, 0.36), (-0.35, 0.18, 0.4),
                                             (0.1, 0.1, 0.46), (0.45, 0.15, 0.3), (0.5, -0.1, 0.27), (0, -0.2, 0.4))]
    hull(B, rock, COAL, (0.7, 0.68, 0.68))                                            # black boulder under the big arch [seen]
    box(B, 1.75, 2.2, -0.22, 0.22, 0.0, 0.46, "concrete", (0.75, 0.75, 0.74))         # plaque block beside it [seen]
    face(B, [p(u, 0.225, z) for u, z in ((1.8, 0.1), (2.15, 0.1), (2.15, 0.4), (1.8, 0.4))], COAL, facing=N)
    return B


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    obj = mk.finish(build(), CODE)
    mt.stand(obj, mt.LAWN)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         name="Magyar Centennial Gateway", artist="Roy J. Hamill", year=1994)
    if render:
        mk.render_setup()[0].location.z = mt.LAWN
        front = p(-1.0, 16.0, 2.0)
        mk.render(os.path.join(OUT, "renders", "overview.png"), (tuple(p(-9.0, 11.0, 6.0)), (0.0, 0.0, 2.4), 35.0), (960, 640))
        # roughly the view of the view-only waymarking front photo
        mk.render(os.path.join(OUT, "renders", "view_only", "wm_front.png"), (tuple(front), tuple(p(0.3, 0, 2.6)), 35.0), (700, 525))
        mk.render(os.path.join(OUT, "renders", "sv2026.png"), (tuple(p(-0.3, 12.0, 1.6)), tuple(p(-0.3, 0, 2.6)), 40.0), (600, 360))
    return meta


if __name__ == "__main__":
    main()
