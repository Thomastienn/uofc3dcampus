"""ART_PRAIRIE_CHICKEN: Untitled ("the Prairie Chicken", George A. Norris, 1975), stainless steel,
18 ft (5.5 m) tall, re-installed in 2022 on the lawn of the redeveloped Swann Mall near Hunter
Student Commons (OSM node/2762619626). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_PRAIRIE_CHICKEN/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = foot of the sculpture (1.5 m east of the OSM
node, from the Esri aerial), z = 0 = lawn. Silhouette only: three tall tapered legs, a ring on
top, and a crown (ref1): a west fan of long blades, looping crest blades, upright feathers round
the hub, an open ribbed bowl to the east and big folded plates.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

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


def leg(B, az):
    """Tall tapered leg: a fin in the radial plane at azimuth az (deg), slim shaft, flared foot (ref1)."""
    d = np.array([math.cos(math.radians(az)), math.sin(math.radians(az)), 0.0])
    prof = [(0.7, -0.1), (2.3, -0.1), (2.1, 0.04), (1.55, 0.18), (1.25, 0.5), (1.12, 1.1), (1.08, Z_RING),
            (0.82, Z_RING), (0.8, 1.0), (0.72, 0.3)]
    pts = [d * r + (0, 0, z) for r, z in prof]
    off = np.cross((0, 0, 1), d) * 0.07
    plate(B, [p + off for p in pts], t=0.14, edges=True)


def bezier(p0, p1, p2, n=9):
    p0, p1, p2 = (np.array(p, float) for p in (p0, p1, p2))
    return [(1 - t) ** 2 * p0 + 2 * t * (1 - t) * p1 + t * t * p2 for t in np.linspace(0, 1, n)]


def ribbon(B, pts, across, w, taper=0.5, tint=(1, 1, 1)):
    """Blade of width w (narrowing by `taper` to the tip) along pts, its width along `across`."""
    A = unit(across)
    ws = [w * (1 - taper * i / (len(pts) - 1)) / 2 for i in range(len(pts))]
    strip(B, [p - A * h for p, h in zip(pts, ws)], [p + A * h for p, h in zip(pts, ws)], tint)


def loop(B, c, rx, rz, psi, a0, a1, w=0.2, n=12):
    """Arched blade: part of an ellipse (rx across, rz up) centred on c, in the vertical plane at
    azimuth psi (deg), from angle a0 to a1 (deg, 0 = +u, 90 = up); its width is twisted half out of the plane, so
    the band reads broad from most views."""
    u = np.array([math.cos(math.radians(psi)), math.sin(math.radians(psi)), 0.0])
    pts = [np.asarray(c, float) + u * rx * math.cos(math.radians(a)) + np.array([0, 0, rz * math.sin(math.radians(a))])
           for a in np.linspace(a0, a1, n)]
    nrm = np.cross(u, (0, 0, 1))
    rad = [unit(u * rz * math.cos(math.radians(a)) + np.array([0, 0, rx * math.sin(math.radians(a))])) for a in np.linspace(a0, a1, n)]
    ws = [w * (1 - 0.4 * i / (n - 1)) / 2 for i in range(n)]
    A = [unit(nrm + r) for r in rad]
    strip(B, [p - a * h for p, a, h in zip(pts, A, ws)], [p + a * h for p, a, h in zip(pts, A, ws)])


def ring(B):
    n = 16
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p = lambda a, z: (0.88 * math.cos(a), 0.88 * math.sin(a), z)
        plate(B, [p(a0, Z_RING - 0.1), p(a1, Z_RING - 0.1), p(a1, Z_RING + 0.08), p(a0, Z_RING + 0.08)])


def cage(B, hub, axis, a, b, n, phi0, phi1, th0=0.2, nseg=7, width=0.24):
    """Open cage of curved blades on an ellipsoid (long radius a along axis, b across) whose pole
    sits on the hub: blade k follows the meridian at phi_k from the hub (theta = pi) outwards."""
    A = unit(axis)
    E1 = unit(np.cross(A, (0, 1, 0)) if abs(A[1]) < 0.9 else np.cross(A, (1, 0, 0)))   # phi = 0 points down: the open side
    E2 = np.cross(A, E1)
    C = np.asarray(hub, float) + A * a
    P = lambda th, ph: C + A * a * math.cos(th) + (E1 * math.cos(ph) + E2 * math.sin(ph)) * b * math.sin(th)
    for k in range(n):
        ph = phi0 + (phi1 - phi0) * k / (n - 1)
        ths = [math.pi * 0.93 - (math.pi * 0.93 - th0 * math.pi) * i / nseg for i in range(nseg + 1)]
        dph = width / b
        tint = STEEL_DARK if k % 3 == 1 else (1, 1, 1)
        strip(B, [P(t, ph) for t in ths], [P(t, ph + dph) for t in ths], tint)


def build():
    B = mk.Builder()
    for az in (190, 310, 70):          # three legs (ref1 shows three) [seen]; azimuths [inferred]
        leg(B, az)
    ring(B)
    plate(B, [(-0.12, -0.12, 2.4), (0.12, -0.12, 2.4), (0.12, 0.12, 3.3), (-0.12, 0.12, 3.3)], t=0.1)  # hub post
    hub = np.array([-0.2, 0.0, 3.0])
    # tail: fan of long blades sweeping out low to the west, tips curling up (ref1 left) [seen]
    for k in range(7):
        s = k / 6
        tip = (-3.8 + 0.9 * s, -1.2 + 2.4 * s, 3.8 - 1.5 * s)
        ctl = (-2.3, 0.5 * tip[1], 3.0 - 0.8 * s)
        ribbon(B, bezier(hub + (0, 0.1 * tip[1], 0.06 * k - 0.2), ctl, tip), (0.4, 0.3 * (s - 0.5), 1), 0.2)
    # crest: arched blades looping up from the hub, over the top (5.6 m) and down the east side [seen]
    for psi, cx, rx, rz, a0, a1 in ((0, 0.2, 1.7, 2.6, 195, 5), (-18, 0.0, 1.5, 2.3, 190, 15),
                                    (15, 0.4, 1.3, 2.1, 175, 0), (-35, -0.3, 1.8, 1.7, 205, 55),
                                    (30, 0.1, 1.1, 1.6, 160, 10), (8, -0.7, 1.4, 1.4, 215, 100)):
        loop(B, (cx, 0.0, 3.0), rx, rz, psi, a0, a1)
    # feathers: upright blades round the hub (ref1 centre) [seen]
    cage(B, (0.0, 0.0, 2.8), (0.1, 0.0, 1.0), 1.3, 0.8, 8, math.radians(0), math.radians(315),
         th0=0.5, nseg=6, width=0.2)
    # display: open ribbed bowl on the east side, opening east (ref1 right) [seen]
    cage(B, (0.8, 0.0, 3.3), (1.0, 0.0, 0.2), 1.35, 1.2, 11, math.radians(15), math.radians(345),
         th0=0.5, nseg=6, width=0.1)
    # big folded plates fanned between the hub and the bowl, darker (ref1) [seen]
    for tip, foot in (((2.0, -0.3, 4.4), (2.3, -0.5, 3.0)), ((1.6, -0.7, 4.0), (1.9, -0.9, 3.0))):
        plate(B, [(0.7, 0.0, 3.0), tip, foot], t=0.04, tint=PLATE)
    return B


# ---------------------------------------------------------------- cameras ----
# eye-matched to refs/ref1_mound2005.jpg (D'Arcy Norman 2005, on its old mound; the mound is not modelled)
CMP = {"ref1_mound2005": (((2.0, -24.0, 1.2), (0.0, 0.0, 3.6), 32.0), (768, 576))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=4000, max_bytes=250_000):
    mk.reset()
    obj = mk.finish(build(), CODE)
    mt.stand(obj, mt.LAWN)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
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
