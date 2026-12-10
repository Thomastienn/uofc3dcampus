"""CC (University Child Care Centre) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Copy to models/<CODE>/build.py and edit the BUILD section.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/<CODE>/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.blend, <CODE>.glb (hi), <CODE>_md.glb, <CODE>_lo.glb, meta.json, renders/.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
import math  # noqa: E402

REFS = 0                         # no committable photos (see refs/SOURCES.md)
CAMERAS = {}                     # filled below
VIEWS = {
    "vo_top": (((0.0, 0.0, 400.0), (0.0, 0.001, 0.0), 205.7), (640, 640)),       # vs Esri tile, 70 m square
    "vo_entry": (((-26.2, 67.2, 1.7), (-7.25, 26.05, 3.0), 42.0), (900, 360)),   # vs UCalgary facilities photo
}
LO_MERGE = {"cf_trim_white": "cf_stucco", "cf_mullion_silver": "cf_glass_blue",
            "cf_glass_green": "cf_roof_grey", "cf_metal_silver": "cf_roof_grey"}

# -------------------------------------------------------------------- BUILD ----
# CC, University Child Care Centre (1993, Goodfellow Savill Goss; Imperial Oil Child Care Building,
# 450 Campus Place NW, UCalgary building 43). One storey, beige EIFS with teal trim, hipped metal
# roof over the central playroom, arched entry gable at the NNW end, two barrel-vault skylights on
# the flat roofs. Footprint: OSM way/4976775 (ODbL; plan IoU 0.93). Not geo-registered beyond OSM.
# Building grid axis A points SSE (bearing ~150 deg), BV points ENE. refpack/REFS.md has sources.
# z = 0: entry floor = ground (LiDAR ground by side: N/NE/E +0.2, rest 0.0 above its datum).
A = (0.497, -0.868)
BV = (0.868, 0.497)
ROOF_Z = 3.8                    # flat roof surface [seen: photo proportions; lidar flat roofs 4.1 incl. coping]
PAR_Z = 4.1                     # top of teal coping band [lidar 4.1 (345 m2 level)]
HIP_C, HIP_HA, HIP_HB = (-4.88, 1.96), 8.2, 5.45   # hip eave rectangle, long axis A [seen: Esri]
HIP_EAVE, HIP_RIDGE = 5.0, 9.3  # ridge [lidar 9.3; City 3D Buildings 1115.79 - 1106.5]; eave, drum [inferred]
GABLE_APEX = 8.0                # entry gable apex [seen: photo proportions vs 6.2 m porch]
HEIGHT = HIP_RIDGE
F1, F2 = (-11.47, 23.59), (-16.92, 20.56)   # OSM entry-porch front wall (faces NNW); OSM vertex between is collinear
PORCH_D, OV = 4.6, 0.3                      # gable depth along A, eave overhang
VAULTS = [((-9.77, 14.35), 4.2, 8.4), ((5.3, -9.85), 4.8, 9.0)]   # centre, width, length along A [seen: Esri; rise inferred]
STUCCO, TEAL = (0.96, 0.87, 0.72), (0.30, 0.58, 0.55)
GREY, RED = (0.62, 0.64, 0.66), (0.75, 0.38, 0.30)
S, TR, GL, MU = "cf_stucco", "cf_trim_white", "cf_glass_blue", "cf_mullion_silver"
ARC = 12


def P(c, a, b, z=None):
    x, y = c[0] + A[0] * a + BV[0] * b, c[1] + A[1] * a + BV[1] * b
    return (x, y) if z is None else (x, y, z)


def arc(w, uc, half, spring, o, n=ARC):
    """Semicircle on wall w, centre u uc, from left to right, plane offset o."""
    return [w.p(uc - half * math.cos(math.pi * i / n), o, spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)]


def front_wall(K, w, h, hole):
    """Entry front wall [seen]: full height to the gable apex with a semicircular portal cut out.
    The portal is a hole u0..u1 below the spring; entrance() and the fan glass fill it."""
    u0, u1, spring = hole
    uc, half = (u0 + u1) / 2, (u1 - u0) / 2
    pts = [w.p(0, 0, 0), w.p(u0, 0, 0), w.p(u0, 0, spring)] + arc(w, uc, half, spring, 0)[1:-1] + \
          [w.p(u1, 0, spring), w.p(u1, 0, 0), w.p(w.L, 0, 0), w.p(w.L, 0, PAR_Z), w.p(w.L / 2, 0, GABLE_APEX), w.p(0, 0, PAR_Z)]
    K.face("lo", S, pts, (*w.n, 0))
    with K.tinted(RED):                                              # red-brown arched surround [seen]
        for i in range(ARC):
            a, b = arc(w, uc, half + 0.3, spring, 0.03), arc(w, uc, half, spring, 0.03)
            K.face("md", S, [a[i], a[i + 1], b[i + 1], b[i]], (*w.n, 0))
        for u in (u0 - 0.3, u1):
            w.box(K, "md", S, u, u + 0.3, 0, spring, 0, 0.03)
    fan = arc(w, uc, half, spring, -0.8)                             # fan transom at the door plane
    K.face("lo_only", GL, arc(w, uc, half, spring, 0), (*w.n, 0))
    K.face("md", GL, fan, (*w.n, 0))
    with K.tinted((0.85, 0.7, 0.6)):                                 # arched reveal / soffit [seen: ribbed]
        o = arc(w, uc, half, spring, 0)
        for i in range(ARC):
            K.face("md", S, [o[i], o[i + 1], fan[i + 1], fan[i]], (0, 0, -1))


def gable(K, w):
    """Entry gable roof: ridge along A, slopes in metal, back gable wall [inferred]."""
    m = ((F1[0] + F2[0]) / 2, (F1[1] + F2[1]) / 2)
    hw = math.dist(F1, F2) / 2
    z_ov = PAR_Z - (GABLE_APEX - PAR_Z) / hw * OV
    fr, bk = -OV, PORCH_D
    L = [P(m, fr, -hw - OV, z_ov), P(m, bk, -hw - OV, z_ov)]
    R = [P(m, fr, hw + OV, z_ov), P(m, bk, hw + OV, z_ov)]
    rg = [P(m, fr, 0, GABLE_APEX), P(m, bk, 0, GABLE_APEX)]
    with K.tinted(GREY):
        K.face("lo", "cf_metal_silver", [L[0], L[1], rg[1], rg[0]], (0, 0, 1))
        K.face("lo", "cf_metal_silver", [R[1], R[0], rg[0], rg[1]], (0, 0, 1))
    b = ak.Wall(P(m, bk, hw), P(m, bk, -hw))
    K.face("lo", S, [b.p(0, 0, PAR_Z), b.p(b.L, 0, PAR_Z), b.p(b.L / 2, 0, GABLE_APEX)], (*b.n, 0))


def hip(K):
    c = HIP_C
    ak.prism(K, mk.ring([P(c, s * (HIP_HA - 0.5), t * (HIP_HB - 0.5)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]),
             ROOF_Z, HIP_EAVE, S)                                    # clerestory drum [inferred]
    ring4 = [P(c, s * HIP_HA, t * HIP_HB) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    with K.tinted(GREY):                                            # standing-seam grey metal [seen: Esri]
        ak.pitched(K, ring4, HIP_EAVE, HIP_RIDGE - HIP_EAVE, "cf_metal_silver", hip=True)
    K.poly("lo", S, ring4, HIP_EAVE - 0.01, up=False)               # soffit


def vault(K, c, width, length):
    """Barrel-vault skylight on a 0.3 m curb, axis along A [seen: Esri]."""
    ring = mk.ring([P(c, s * length / 2, t * width / 2) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    ak.prism(K, ring, ROOF_Z, ROOF_Z + 0.3, "cf_roof_grey")
    ak.vault(K, P(c, -length / 2, 0), P(c, length / 2, 0), width, ROOF_Z + 0.3, width / 2 * 0.75, "cf_glass_green")


def build():
    K = ak.Kit()
    K.tint[S], K.tint[TR] = STUCCO, TEAL
    ring = mk.ring(O["osm_footprint"])
    ring = [p for p in ring if math.dist(p, (-14.21, 22.06)) > 0.05]    # collinear vertex mid-porch front
    W = ak.walls(ring)
    front = next(w for w in W if math.dist(w.a, F1) < 0.05)
    porch = {id(front)}
    for w in W:
        if id(w) in porch:
            continue
        if w.L >= 5.0:
            ak.ribbon(K, w, 0, ROOF_Z, S, [(0.9, 2.5)], GL, margin=0.6, mullion=1.5, frame=MU, sill=TR)   # [inferred]
        else:
            w.quad(K, "lo", S, 0, w.L, 0, ROOF_Z)
        w.quad(K, "lo", TR, 0, w.L, ROOF_Z, PAR_Z)                  # teal coping band [seen]
    # OSM entrance node (14.9, 0.6) sits on a corner: door moved onto edge 4 [inferred]
    ed = W[4]
    d0, d1 = 1.3, 2.5
    ed.quad(K, "lo", S, 0, d0, 0, ROOF_Z)
    ed.quad(K, "lo", S, d1, ed.L, 0, ROOF_Z)
    ed.quad(K, "lo", S, d0, d1, 2.4, ROOF_Z)
    ak.entrance(K, ed, d0, d1, doors=1, leaf=0.9, head=2.1, top=2.4, recess=0.15, glass=GL, frame=MU, wall=S)
    hole = (front.L / 2 - 1.45, front.L / 2 + 1.45, 3.85)
    front_wall(K, front, 0, hole)
    ak.entrance(K, front, hole[0], hole[1], doors=2, leaf=0.9, head=2.4, top=hole[2], recess=0.8, glass=GL, frame=MU,
                wall=S)
    ak.parapet(K, ring, ROOF_Z, PAR_Z - ROOF_Z, S, TR, "cf_roof_grey", t=0.25)
    near = lambda q: (-0.5 <= ((q[0] - front.a[0]) * front.t[0] + (q[1] - front.a[1]) * front.t[1]) <= front.L + 0.5 and ROOF_Z - 0.01 <= q[2] <= PAR_Z + 0.01
                      and -0.3 <= (q[0] - front.a[0]) * front.n[0] + (q[1] - front.a[1]) * front.n[1] <= 0.2)
    for key in (("lo", S), ("lo", TR)):                              # parapet must not cross the open gable front
        keep = [i for i, f in enumerate(K.parts.get(key, [])) if not all(near(q) for q in f)]
        K.parts[key], K.cols[key] = [K.parts[key][i] for i in keep], [K.cols[key][i] for i in keep]
    hip(K)
    gable(K, front)
    for c, wd, L in VAULTS:
        vault(K, c, wd, L)
    return K


def eye(w, u, du, out, z=1.7, tz=1.6, lens=24.0, size=(1024, 640)):
    return ((w.p(u + du, out, z), w.p(u, 0, tz), lens), size)


_ring = [p for p in mk.ring(O["osm_footprint"]) if math.dist(p, (-14.21, 22.06)) > 0.05]
_W = ak.walls(_ring)
_F = next(w for w in _W if math.dist(w.a, F1) < 0.05)
CAMERAS["ent_NNW"] = eye(_F, _F.L / 2, 2.5, 11.0, tz=2.2)
CAMERAS["ent_E"] = eye(_W[4], 1.9, 1.0, 5.0, tz=1.2, lens=20.0)


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, osm="way/4976775",
                  name="Child Care Centre", storeys=1,
                  notes="OSM way/4976775 (unnamed; matched by address/footprint, confirmed with Esri roof and UCalgary photos). "
                        "Ridge 9.3 m [lidar + City of Calgary 3D Buildings struct 1382987]. No committable photos; faces other "
                        "than the NNW entry are inferred.")
