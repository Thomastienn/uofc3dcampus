"""ART_PRAIRIE_CHICKEN: Untitled ("the Prairie Chicken", George A. Norris, 1975), stainless steel,
18 ft (5.5 m) tall, re-installed in 2022 on the lawn of the redeveloped Swann Mall near Hunter
Student Commons (OSM node/2762619626). References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_PRAIRIE_CHICKEN/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = foot of the sculpture (1.5 m east of the OSM
node, from the Esri aerial), z = 0 = lawn. Silhouette only: four flared legs, a ring at the top of
the legs, and two open cages of curved blades (the big "body" scoop and the smaller "tail").
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 1                        # committable reference photos in refs/
O = {"centroid_latlon": [51.0783399, -114.1281177], "osm": {"id": "node/2762619626"}}

HEIGHT = 5.6            # 18 ft (sources) [seen]
Z_RING = 2.7            # top of the legs, ring (cpag photo: ~half the height) [seen]
STEEL = "metal_light"
STEEL_DARK = (0.78, 0.78, 0.8)   # shaded inner faces / folded plates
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
    """Flared leg: a vertical fin in the radial plane at azimuth az (deg), wide at the foot."""
    d = np.array([math.cos(math.radians(az)), math.sin(math.radians(az)), 0.0])
    prof = [(0.45, -0.1), (2.3, -0.1), (2.2, 0.08), (1.5, 0.3), (1.1, 0.75), (0.92, 1.5), (0.85, Z_RING),
            (0.62, Z_RING), (0.55, 1.2)]
    pts = [d * r + (0, 0, z) for r, z in prof]
    off = np.cross((0, 0, 1), d) * 0.06
    plate(B, [p + off for p in pts], t=0.12, edges=True)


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
    for az in (20, 110, 200, 290):
        leg(B, az)
    ring(B)
    plate(B, [(-0.12, -0.12, 2.3), (0.12, -0.12, 2.3), (0.12, 0.12, 3.2), (-0.12, 0.12, 3.2)], t=0.1)  # hub post
    # body: big scoop leaning west and up; tail: smaller scoop leaning east (Esri aerial) [inferred]
    cage(B, (-0.3, 0.0, 3.0), (-math.cos(math.radians(22)), 0.0, math.sin(math.radians(34))), 2.1, 1.35,
         11, math.radians(35), math.radians(325))
    cage(B, (0.3, 0.0, 3.0), (math.cos(math.radians(28)), 0.0, math.sin(math.radians(28))), 1.5, 0.9,
         9, math.radians(40), math.radians(320), th0=0.25, nseg=6, width=0.2)
    # long wing blade sweeping out low to the west (ref1, cpag photo)
    plate(B, [(-0.4, 0.1, 2.9), (-3.4, 0.6, 2.4), (-0.5, -0.2, 3.3)], t=0.04)
    # folded bronze-looking plates round the hub (cpag photo)
    for az in (60, 170, 260, 340):
        d = np.array([math.cos(math.radians(az)), math.sin(math.radians(az)), 0])
        s = np.cross((0, 0, 1), d) * 0.35
        plate(B, [d * 0.6 + (0, 0, 2.9) - s, d * 0.6 + (0, 0, 2.9) + s, d * 1.5 + (0, 0, 3.5)], t=0.04, tint=STEEL_DARK)
    return B


# ---------------------------------------------------------------- cameras ----
# eye-matched to refs/ref1_mound2005.jpg (D'Arcy Norman 2005, on its old mound; the mound is not modelled)
CMP = {"ref1_mound2005": (((2.0, -24.0, 1.2), (0.0, 0.0, 3.6), 32.0), (768, 576))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    obj = mk.finish(build(), CODE)
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         name="Prairie Chicken (Untitled, George Norris)", artist="George A. Norris", year=1975)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), ((-11.0, -12.0, 7.0), (0.0, 0.0, 2.8), 35.0), (960, 640))
        for name, (cam, size) in CMP.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
