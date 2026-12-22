"""ART_MAGYAR_GATEWAY: "Magyar Centennial Gateway" (Roy J. Hamill, 1994), a Szekely-style gate in
dark stainless steel with copper-orange folk-art cut-outs, donated by the Hungarian Veterans'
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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                        # committable reference photos in refs/ (all view-only)
O = {"centroid_latlon": [51.0795598, -114.12416], "osm": {"id": "node/2762720949"}}

BEARING = 12.0          # gate axis, degrees east of north (Esri aerial) [seen]
W = 6.8                 # panel length between the outer post faces (aerial roof ~7.2 m) [seen]
POST, POST_D = 0.3, 0.7 # end posts: width along u, depth along n (side photo) [inferred]
T = 0.2                 # panel thickness [inferred]
Z_EAVE = 4.85           # eave (eave / roof length ~0.67 in the front photo) [seen]
Z_RIDGE = 5.3
HEIGHT = 5.8            # top of the end ornaments
ROOF_U, ROOF_N = 3.6, 0.55   # roof half length and half depth (aerial ~7.2 x 1.1 m) [seen]
DARK = "metal_light"     # light brushed stainless in sun [seen, SV 2026]; was grey_dark from older photos
ORANGE = (0.86, 0.42, 0.24)  # neutral (236) x tint ~ sRGB (203, 99, 57), copper-orange [seen]
FAN = (0.78, 0.8, 0.83)      # fan and small door panels: a shade darker than the wall [seen, SV 2026]
RED, RED_D = (0.88, 0.36, 0.24), (0.62, 0.17, 0.12)     # eave frieze and its running waves [seen, SV 2026]
COPPER, GOLD, CREAM = (0.8, 0.45, 0.28), (0.86, 0.68, 0.36), (0.95, 0.86, 0.72)   # tulips [seen, SV 2026]
GREEN = (0.45, 0.62, 0.28)   # running waves along the bottom [seen, SV 2026]
TULIP = [(0, -0.6), (0.5, -0.35), (0.65, 0.25), (0.5, 0.75), (0.25, 0.35), (0, 0.8), (-0.25, 0.35),
         (-0.5, 0.75), (-0.65, 0.25), (-0.5, -0.35)]     # three-petal tulip, cup up, unit size
WAVE = [(0, 0), (1, 0), (0.9, 0.5), (0.65, 0.85), (0.35, 0.9), (0.15, 0.7), (0.3, 0.5), (0.5, 0.45)]   # curl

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


def face(B, pts, tile=DARK, tint=(1, 1, 1), facing=None):
    f = B.face([tuple(map(float, q)) for q in pts], [uv(B, tile)] * len(pts), tint,
               None if facing is None else tuple(map(float, facing)))
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def area(loop):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1])) / 2


def arc(cu, cz, r, a0, a1, n):
    return [(cu + r * math.cos(a0 + (a1 - a0) * i / n), cz + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def holed_plate(B, outer, holes, n0, n1, tile=DARK):
    """Plate in the (u, z) plane between n0 (back) and n1 (front), with holes; side faces included."""
    loops = [outer] + holes
    loops = [lp if area(lp) > 0 else lp[::-1] for lp in loops]          # all CCW
    flat = [pt for lp in loops for pt in lp]
    tris = geometry.tessellate_polygon([[Vector((u, z, 0)) for u, z in lp] for lp in loops])
    for tri in tris:
        q = [flat[i] for i in tri]
        face(B, [p(u, n1, z) for u, z in q], tile, facing=N)
        face(B, [p(u, n0, z) for u, z in q], tile, facing=-N)
    for k, lp in enumerate(loops):
        s = 1 if k == 0 else -1                                          # holes: sides face into the hole
        for a, b in zip(lp, lp[1:] + lp[:1]):
            du, dz = b[0] - a[0], b[1] - a[1]
            face(B, [p(a[0], n0, a[1]), p(b[0], n0, b[1]), p(b[0], n1, b[1]), p(a[0], n1, a[1])], tile,
                 facing=(U * dz - Z * du) * s)


def box(B, u0, u1, n0, n1, z0, z1, tile=DARK, tint=(1, 1, 1), bottom=False):
    c = [p(u, n, 0) for u, n in ((u0, n0), (u1, n0), (u1, n1), (u0, n1))]
    for i in range(4):
        a, b = c[i], c[(i + 1) % 4]
        face(B, [a + Z * z0, b + Z * z0, b + Z * z1, a + Z * z1], tile, tint,
             facing=(a + b) / 2 - p((u0 + u1) / 2, (n0 + n1) / 2, 0))
    face(B, [q + Z * z1 for q in c], tile, tint, facing=Z)
    if bottom:
        face(B, [q + Z * z0 for q in c], tile, tint, facing=-Z)


def accent(B, pts_uz, tint=ORANGE, off=0.016, tile="neutral"):
    """Flat shape laid on both faces of the panel (off: standoff from the face)."""
    for nn, f in ((T / 2 + off, N), (-T / 2 - off, -N)):
        face(B, [p(u, nn, z) for u, z in pts_uz], tile, tint, facing=f)


def tulip(cu, cz, s, ang):
    """Tulip of size s at (cu, cz), cup pointing at angle ang (radians), with a stem behind it."""
    a = ang - math.pi / 2
    rot = [(cu + s * (x * math.cos(a) - y * math.sin(a)), cz + s * (x * math.sin(a) + y * math.cos(a)))
           for x, y in TULIP + [(-0.06, -0.6), (0.06, -0.6), (0.06, -1.1), (-0.06, -1.1)]]
    return rot[:len(TULIP)], rot[len(TULIP):]


def waves(u0, u1, z0, w, h):
    n = max(1, round((u1 - u0) / w))
    w = (u1 - u0) / n
    return [[(u0 + w * (k + x), z0 + h * y) for x, y in WAVE] for k in range(n)]


def gate(B):
    h = W / 2
    u_in0, u_in1 = -h + POST, h - POST
    # panel between the posts: round window over the small door, and the ring gap round the big fan
    win = arc(-h + 1.15, 3.4, 0.45, 0, 2 * math.pi, 12)[:-1]                       # [seen]
    cu, cz = -h + 4.3, 2.1                                                           # big arch centre [seen]
    gap = arc(cu, cz, 2.15, 0, math.pi, 12) + arc(cu, cz, 1.95, math.pi, 0, 12)
    holed_plate(B, [(u_in0, 0.0), (u_in1, 0.0), (u_in1, Z_EAVE - 0.1), (u_in0, Z_EAVE - 0.1)], [win, gap], -T / 2, T / 2)
    # end posts, with an orange strip of symbols on their outer ends (side photo)
    for u0, u1, s in ((-h, -h + POST, -1), (h - POST, h, 1)):
        box(B, u0, u1, -POST_D / 2, POST_D / 2, -0.1, Z_EAVE - 0.1)
        ue = u0 if s < 0 else u1
        face(B, [p(ue + s * 0.01, n, z) for n, z in ((-0.15, 0.9), (0.15, 0.9), (0.15, 4.5), (-0.15, 4.5))][::(1 if s > 0 else -1)],
             "neutral", ORANGE, facing=U * s)
    # fan panel: darker, 8 radial seams from a low hub, 7 tulips pointing out [seen, SV 2026]
    r, hub = 1.95, (cu, 1.9)
    accent(B, [(cu - r, 0.05), (cu + r, 0.05)] + arc(cu, cz, r, 0, math.pi, 12), FAN, 0.006, DARK)
    for a in (185, 143, 107, 73, 40, -3, 233, 305):
        d = (math.cos(math.radians(a)), math.sin(math.radians(a)))
        t = 0.0
        while True:                                                      # march to the panel edge
            q = (hub[0] + d[0] * (t + 0.05), hub[1] + d[1] * (t + 0.05))
            if abs(q[0] - cu) > r or q[1] < 0.05 or (q[1] > cz and math.dist(q, (cu, cz)) > r):
                break
            t += 0.05
        e = (-d[1] * 0.02, d[0] * 0.02)
        accent(B, [(hub[0] + e[0], hub[1] + e[1]), (hub[0] + d[0] * t + e[0], hub[1] + d[1] * t + e[1]),
                   (hub[0] + d[0] * t - e[0], hub[1] + d[1] * t - e[1]), (hub[0] - e[0], hub[1] - e[1])],
               (0.35, 0.36, 0.38), 0.012, DARK)
    for a, col in ((209, GOLD), (162, COPPER), (124, COPPER), (90, COPPER), (56, CREAM), (23, COPPER), (-29, GOLD)):
        ar = math.radians(a)
        cup, stem = tulip(hub[0] + 1.3 * math.cos(ar), hub[1] + 1.3 * math.sin(ar), 0.42, ar)
        accent(B, cup, col)
        accent(B, stem, col)
    # small arched door panel: sun disc and three small tulips [seen, SV 2026]
    ud = -h + 1.16
    accent(B, [(ud - 0.74, 0.05), (ud + 0.74, 0.05)] + arc(ud, 1.6, 0.74, 0, math.pi, 8), FAN, 0.006, DARK)
    accent(B, arc(ud, 1.85, 0.33, 0, 2 * math.pi, 10)[:-1], GOLD)
    for du in (-0.33, 0.0, 0.33):
        cup, stem = tulip(ud + du, 1.25, 0.14, math.pi / 2)
        accent(B, cup, CREAM)
        accent(B, stem, CREAM)
    # green running waves along the bottom of both panels [seen, SV 2026]
    for wv in waves(cu - r, cu + r, 0.35, 0.45, 0.4) + waves(ud - 0.74, ud + 0.74, 0.25, 0.37, 0.3):
        accent(B, wv, GREEN)


def roof(B):
    ru, rn, ze, zr = ROOF_U, ROOF_N, Z_EAVE, Z_RIDGE
    face(B, [p(-ru, -rn, ze - 0.2), p(ru, -rn, ze - 0.2), p(ru, rn, ze - 0.2), p(-ru, rn, ze - 0.2)], facing=-Z)   # soffit
    for s in (1, -1):                                                    # red frieze with running waves front and back
        face(B, [p(-ru, s * rn, ze - 0.2), p(ru, s * rn, ze - 0.2), p(ru, s * rn, ze + 0.1), p(-ru, s * rn, ze + 0.1)],
             "neutral", RED, facing=N * s)
        for wv in waves(-ru, ru, ze - 0.16, 0.3, 0.22):
            face(B, [p(u, s * (rn + 0.01), z) for u, z in wv], "neutral", RED_D, facing=N * s)
        face(B, [p(-ru, s * rn, ze + 0.1), p(ru, s * rn, ze + 0.1), p(ru, 0, zr), p(-ru, 0, zr)], "metal_light",
             facing=N * s + Z * 2)
    for s in (1, -1):                                                    # gable ends
        face(B, [p(s * ru, -rn, ze - 0.2), p(s * ru, rn, ze - 0.2), p(s * ru, rn, ze + 0.1), p(s * ru, 0, zr),
                 p(s * ru, -rn, ze + 0.1)], facing=U * s)
        for nn, f in ((0.01, N), (-0.01, -N)):                           # crest ornaments at both ends
            face(B, [p(s * (ru - 0.35), nn, zr - 0.05), p(s * (ru - 0.05), nn, zr - 0.05), p(s * (ru - 0.2), nn, HEIGHT)],
                 "neutral", ORANGE, facing=f)


def build():
    B = mk.Builder()
    gate(B)
    roof(B)
    face(B, [p(-3.8, -0.8, 0.03), p(3.8, -0.8, 0.03), p(3.8, 0.8, 0.03), p(-3.8, 0.8, 0.03)], "concrete", (0.95, 0.85, 0.8), facing=Z)  # pinkish paver strip
    # plaque block with a red face, ~4.7 m in front of the gate (aerial, photos, SV 2026)
    box(B, -0.45, 0.0, 4.5, 4.95, -0.1, 0.45, "grey_dark")
    face(B, [p(-0.42, 4.96, 0.03), p(-0.03, 4.96, 0.03), p(-0.03, 4.96, 0.42), p(-0.42, 4.96, 0.42)], "neutral", RED, facing=N)
    return B


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=3000, max_bytes=250_000):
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
