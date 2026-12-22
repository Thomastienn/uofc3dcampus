"""CHF (Craigie Hall Block F) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHF/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Remodelled 2026-12-21: pale precast bays with thin ribs (as CHE), W entrance under a cast screen, fieldstone SE end,
roof joints and stair head from the 2026 aerial.
Outputs in OUT: CHF.blend, CHF.glb (hi), CHF_md.glb, CHF_lo.glb, meta.json, renders/.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                         # committable reference photos in refs/


def _kv(x, y, heading, pitch, lens, h=1.5):
    """Camera from a KartaView GPS position and heading (model frame), pitched up."""
    hd, pt = math.radians(heading), math.radians(pitch)
    tgt = (x + 30 * math.sin(hd) * math.cos(pt), y + 30 * math.cos(hd) * math.cos(pt), h + 30 * math.sin(pt))
    return ((x, y, h), tgt, lens)


CAMERAS = {
    "ref1_kv_131271777": (_kv(-20.0, -23.0, 87.0, 15.0, 26.5), (768, 576)),
    "ref2_kv_225111615": (_kv(-13.5, -6.0, 329.0, 8.0, 26.0), (768, 432)),
}
VIEWS = {
    "vo_kv611": (_kv(-16.3, -26.3, 71.3, 8.0, 26.0), (768, 432)),
    # top-down against refs/view_only/vo_esri.jpg (x -30..28, y -36..36 m, 580 x 720 px)
    # Street View eQrdQ_h69Of1vdAI6QuJYQ, 2014-05, h150 vfov80 (screenshot 1463x674; z = ground + 2.5 m)
    "vo_sv_NW": (ak.sv_cam(-22.16, 42.0, 2.5, 150, 1, 80, (1086, 500))),
    # UC Geospatial sphere E, 2026-05 (RT sv_E_far, 1280x720), pose as fitted in CHE: SE end over the RT link
    "vo_sv_SE": ak.sv_cam(16.05, -51.77, 2.44, 0, 0, 80, (1280, 720)),
    # Street View car, 2023-05 (sv_W_office, sv_W_hall, 1280x720), poses fitted to the ribs
    "vo_sv_W_office": ak.sv_cam(-30.4, 5.7, 2.9, 60.4, -1.3, 80, (1280, 720)),
    "vo_sv_W_hall": ak.sv_cam(-14.9, -21.1, 1.6, 58.2, 3, 80, (1280, 720)),
    "vo_top": (((-1.0, 0.0, 400.0), (-1.0, 0.001, 0.0), 200.0), (580, 720)),
}
LO_MERGE = {"cf_trim_white": "cf_stucco", "cf_precast_cream": "cf_stucco", "cf_aggregate": "cf_stucco",
            "cf_mullion_silver": "cf_stucco"}

# -------------------------------------------------------------------- BUILD ----
# Craigie Hall Block F (1966): long two-storey bar on the W side of the Craigie Hall complex, NW part offices,
# SE part room 101 under the raked hall 202. CHG links to the E face, CHE abuts most of the SE end.
# Footprint: plan floor 01 outline (data/layout.json placement); the plan's zigzag is the precast ribs, so the
# faces run straight [aerial 2026-09]. Ring CCW from the N corner.
A, B = (-10.35, 30.66), (-23.78, 23.08)              # N and W corners
AX, AV = (0.4887, -0.8724), (0.8724, 0.4887)          # along the bar (NW->SE), across it (W->E)


def Q(u, v):
    return (B[0] + u * AX[0] + v * AV[0], B[1] + u * AX[1] + v * AV[1])


RING = [A, B, Q(29.0, 0.0), (-8.71, -1.76), (-6.35, -5.88), (-7.12, -6.53), (7.5, -31.53), (18.51, -25.43),
        (18.09, -24.69), (20.56, -23.31), (9.48, -4.18), (0.43, 12.35)]

# Entrances (OSM nodes in data/osm_paths.json, entrance=yes, no door tags):
#  ent_NW: NW end, node (-14.2, 28.1) 0.4 m from the wall at u 4.6 [OSM position]. Look [seen sv 2014-05,
#          pano eQrdQ_h69Of1vdAI6QuJYQ h150]: ONE single steel door ~1.1 m wide x 2.1 m, light grey frame, two
#          dark lites (tall upper, small lower), no transom, ~0.1 m reveal, short landing + 2 low steps
#          to the plaza, no canopy, no rails. Replaces the inferred 2-leaf storefront.
#  ent_W: junction recess back wall, node (-7.4, -4.2) at the wall midpoint [OSM position]. Look [seen sv_W_hall
#          2023-05]: glazed doors in light metal frames (3 leaves show, a tree hides the rest: 4 taken), sidelights,
#          transom, thin light canopy out to the ribs, fieldstone returns, cast screen and a wide window above.
# Not modelled: (-49.8, -29.1) entrance=main is >30 m from this footprint; (13.3, -1.0) and (17.6, 1.3) are
# access=private; (7.5, -38.3), (11.3, -44.2), (21.9, -25.4) lie off the footprint (CHE/CHG side).
_W = ak.walls(mk.ring(RING))
CAMERAS |= {"ent_NW": ((_W[0].p(5.5, 9.0, 1.7), _W[0].p(4.7, 0, 1.2), 24.0), (1024, 640)),
            "ent_W": ((_W[3].p(3.5, 8.0, 1.7), _W[3].p(2.4, 0, 1.4), 24.0), (1024, 640))}
VIEWS["vo_close"] = (((4.0, -46.0, 6.5), (8.6, -30.9, 5.5), 30.0), (1024, 640))   # stone SE end and W corner

Z0 = -0.3            # plinth below the walk (ground +-0.1 m around the building) [lidar]
ROOF = 8.7           # roof membrane, DSM peak 8.9 m above datum, floor 01 ~0.15 m over it [lidar]
TOP = 9.15           # parapet top [lidar, seen: thin coping flush with the ribs]
HEIGHT = TOP
STONE = (0.76, 0.71, 0.62)                           # brown fieldstone [seen RT sv_E_far 2026: 115,102,76]

# Craigie Hall precast system, same code in CHE and CHF: smooth cream ribs every ~1.525 m, exposed-aggregate strips
# between them. Heights fitted to sv_SW (2026-05) and CHF sv_W_* (2023-05), +-0.1 m.
RIB_W, RIB_D = 0.24, 0.26
Z_FOOT, Z_LEDGE = 0.15, 4.45                         # panel foot; joint between the storey panels
ROWS = [(1.38, 3.10), (5.65, 7.38)]                  # window sill / head per storey
BLIND = (0.5, 0.5, 0.85, 0.4, 0.5, 0.0)              # drawn part of the window, varied along the wall [seen]
METAL = (0.82, 0.84, 0.84)                           # thin light grey coping and roof joints
MESH = (0.50, 0.545, 0.55)                            # grey-green cast screens


def strip(K, w, a, b, kind, i=0):
    """One bay between rib centres a..b. c: panel per storey flaring out at its foot (ledge); w / u / l: windows on
    both, the upper, the lower storey; j: flat with joints; m: cast screen; p: plain."""
    ST, WH, P, n = "cf_stucco", "cf_trim_white", w.p, (*w.n, 0)
    rows = [r for r, ok in zip(ROWS, (kind in "wl", kind in "wu")) if ok]
    if kind == "m":
        with K.tinted(MESH):
            w.quad(K, "lo", ST, a, b, Z0, TOP)
    elif not rows:
        w.quad(K, "lo", ST, a, b, Z0, TOP)
    if kind == "c":
        for z in (Z_FOOT, Z_LEDGE):
            K.face("md", ST, [P(a, 0.1, z), P(b, 0.1, z), P(b, 0, z + 0.5), P(a, 0, z + 0.5)], n)
            K.face("md", ST, [P(a, 0, z), P(b, 0, z), P(b, 0.1, z), P(a, 0.1, z)], (0, 0, -1))
    joints = {"j": (ROWS[0][1], ROWS[1][1] + 0.2), "u": (ROWS[0][1],)}.get(kind, ())
    with K.tinted((0.45, 0.43, 0.4)):
        for z in joints:
            w.box(K, "hi", ST, a + 0.1, b - 0.1, z - 0.02, z + 0.02, 0, 0.02)
    if not rows:
        return
    c, zs = (a + b) / 2, [Z0, *(z for r in rows for z in r), TOP]
    u0, u1 = c - 0.55, c + 0.55
    for z0, z1 in zip(zs[::2], zs[1::2]):                                  # wall below, between and above
        w.quad(K, "lo", ST, a, b, z0, z1)
    for k, (z0, z1) in enumerate(rows):
        w.quad(K, "lo_only", "cf_glass_clear", a, b, z0, z1)
        w.quad(K, "md", ST, a, u0, z0, z1)
        w.quad(K, "md", ST, u1, b, z0, z1)
        for u, f in ((u0, 1), (u1, -1)):
            K.face("md", WH, [P(u, 0, z0), P(u, -0.1, z0), P(u, -0.1, z1), P(u, 0, z1)], (w.t[0] * f, w.t[1] * f, 0))
        for z, f in ((z0, 1), (z1, -1)):
            K.face("md", WH, [P(u0, 0, z), P(u1, 0, z), P(u1, -0.1, z), P(u0, -0.1, z)], (0, 0, f))
        zb = z1 - (z1 - z0) * BLIND[(i * 2 + k) % len(BLIND)]
        w.quad(K, "md", "cf_glass_clear", u0, u1, z0, zb, o=-0.1)
        with K.tinted((0.78, 0.8, 0.78)):                                 # pale blind behind the glass
            w.quad(K, "md", WH, u0, u1, zb, z1, o=-0.1)
        zm = (z0 + z1) / 2
        for f in ((u0, u0 + 0.09, z0, z1), (u1 - 0.09, u1, z0, z1), (u0 + 0.09, u1 - 0.09, z0, z0 + 0.09),
                  (u0 + 0.09, u1 - 0.09, z1 - 0.09, z1), (u0 + 0.09, u1 - 0.09, zm - 0.035, zm + 0.035)):
            w.quad(K, "md", WH, *f, o=-0.03)                             # white sash frame and meeting rail
        w.box(K, "hi", WH, u0 - 0.03, u1 + 0.03, z0 - 0.06, z0, 0, 0.06)


def rib(K, w, u, z0=None, width=RIB_W):
    a, b, z0, z1, P = u - width / 2, u + width / 2, Z0 if z0 is None else z0, TOP - 0.02, w.p
    t = (*w.t, 0)
    w.quad(K, "lo", "cf_trim_white", a, b, z0, z1, o=RIB_D)
    for s, f in ((a, tuple(-x for x in t)), (b, t)):
        K.face("lo", "cf_trim_white", [P(s, 0, z0), P(s, RIB_D, z0), P(s, RIB_D, z1), P(s, 0, z1)], f)
    K.face("md", "cf_trim_white", [P(a, 0, z1), P(b, 0, z1), P(b, RIB_D, z1), P(a, RIB_D, z1)], (0, 0, 1))


def trims(K, w, u0, u1, foot_end=None):
    """Cream head band under the coping and cream foot, both set behind the rib fronts."""
    w.box(K, "md", "cf_trim_white", u0, u1, TOP - 0.38, TOP - 0.11, 0, 0.05)
    w.box(K, "md", "cf_trim_white", u0, foot_end or u1, Z0, Z_FOOT - 0.01, 0, 0.15)


def flat_roof(K, ring, z, h, roof, tint, t=0.25):
    """Parapet with a thin metal coping round a roof in its own tint."""
    with K.tinted(METAL):
        ak.parapet(K, ring, z, h, "cf_stucco", "cf_trim_white", roof, t=t)
    K.cols[("lo", roof)][-1] = tint                  # parapet() draws the roof last


def roof_joint(K, p, q, z, h=0.12, half=0.13):
    """Raised metal joint between roof areas, from p to q [aerial 2026-09]."""
    j = ak.walls([p, q])[0]
    with K.tinted(METAL):
        j.box(K, "md", "cf_trim_white", 0, j.L, z, z + h, -half, half, back=True)


def ribbed(K, w, kinds):
    """Whole wall in equal bays, one letter each (see strip), ribs between them and at both ends."""
    p = w.L / len(kinds)
    for i, kind in enumerate(kinds):
        strip(K, w, i * p, (i + 1) * p, kind, i // 2)
    for i in range(len(kinds) + 1):
        rib(K, w, min(max(i * p, RIB_W / 2), w.L - RIB_W / 2))
    trims(K, w, 0, w.L)


def blank_hole(K, w, a, b, top, spec):
    """Blank wall in `spec` (material, tint) with an empty hole a..b up to `top` for ak.entrance."""
    with K.tinted(spec[1]):
        for u0, u1, z0 in ((0, a, Z0), (b, w.L, Z0), (a, b, top)):
            w.quad(K, "lo", spec[0], u0, u1, z0, TOP)
        w.quad(K, "md", spec[0], a, b, Z0, 0.0)
        w.quad(K, "lo_only", spec[0], a, b, Z0, 0.0)


def rubble(K, w, u0, u1, z0, z1, size=0.55):
    """Random fieldstone: Voronoi cells of a jittered grid as flat stones 3 cm in front of the pale mortar."""
    rng = random.Random(7)
    with K.tinted((0.48, 0.45, 0.39)):
        w.quad(K, "lo_only", "cf_stucco", u0, u1, z0, z1)
    with K.tinted((0.95, 0.9, 0.82)):
        w.quad(K, "md", "cf_aggregate", u0, u1, z0, z1)
    nu, nz = math.ceil((u1 - u0) / size) + 2, math.ceil((z1 - z0) / size) + 2
    seeds = {(i, j): (u0 + (i - 0.5 + rng.uniform(-0.42, 0.42)) * size, z0 + (j - 0.5 + rng.uniform(-0.42, 0.42)) * size)
             for i in range(nu) for j in range(nz)}
    for (i, j), (x, y) in seeds.items():
        cell = [(u0, z0), (u1, z0), (u1, z1), (u0, z1)]
        for di in range(-2, 3):
            for dj in range(-2, 3):
                o = seeds.get((i + di, j + dj))
                if (di or dj) and o:
                    nx, ny = o[0] - x, o[1] - y
                    d = math.hypot(nx, ny)
                    cell = clip(cell, nx / d, ny / d, (nx * (x + o[0]) + ny * (y + o[1])) / 2 / d - 0.018)
        if len(cell) > 2 and abs(mk.area(cell)) > 0.01:
            v = rng.uniform(0.78, 1.0)
            with K.tinted(tuple(v * c * rng.uniform(0.985, 1.015) for c in STONE)):
                K.face("md", "cf_aggregate", [w.p(a, 0.03, b) for a, b in cell], (*w.n, 0))


def clip(poly, nx, ny, d):
    """Part of a convex polygon where nx * x + ny * y <= d."""
    out = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        a, b = nx * p[0] + ny * p[1] - d, nx * q[0] + ny * q[1] - d
        if a <= 0:
            out.append(p)
        if a * b < 0:
            t = a / (a - b)
            out.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
    return out


def west_entrance(K, left, w, right):
    """W junction recess: screen wall with a window over the canopy, glazed doors below [seen sv_W_hall 2023-05]."""
    a, b, zc = 0.35, 4.4, 3.1
    for r in (left, right):                                                # returns: stone below, aggregate above
        rubble(K, r, 0, r.L, Z0, zc, 0.45)
        with K.tinted((0.8, 0.78, 0.76)):
            r.quad(K, "lo", "cf_stucco", 0, r.L, zc, TOP)
    u0, u1, z0, z1 = 0.55, 3.95, 5.05, 6.8
    with K.tinted(MESH):
        for q in ((0, w.L, 2.75, z0), (0, w.L, z1, TOP), (0, u0, z0, z1), (u1, w.L, z0, z1)):
            w.quad(K, "lo", "cf_stucco", *q)
    w.quad(K, "lo", "cf_glass_clear", u0, u1, z0, z1, o=-0.06)
    for f in ((u0, u0 + 0.1, z0, z1), (u1 - 0.1, u1, z0, z1), (u0 + 0.95, u0 + 1.07, z0, z1), (u0, u1, z0, z0 + 0.1),
              (u0, u1, z1 - 0.1, z1), (u0, u0 + 1.0, z0 + 0.55, z0 + 0.65)):  # narrow sash over an awning, wide pane
        w.box(K, "md", "cf_trim_white", *f, -0.06, 0.04 if f[1] - f[0] < 0.2 else 0.035)
    for q in ((0, a, Z0, 2.75), (b, w.L, Z0, 2.75), (a, b, Z0, 0.0)):
        w.quad(K, "lo", "cf_stucco", *q)
    ak.entrance(K, w, a, b, doors=4, leaf=0.88, head=2.1, top=2.75, recess=0.12, glass="cf_glass_clear",
                frame="cf_mullion_silver", wall="cf_stucco", stone="cf_trim_white",
                canopy=dict(out=1.35, z=zc, thick=0.14, u=(0.02, w.L - 0.02), mat="cf_trim_white"))


def build():
    K = ak.Kit()
    K.tint["cf_stucco"] = (0.95, 0.905, 0.84)             # pale beige exposed aggregate [seen sv_W_* 2023-05]
    K.tint["cf_trim_white"] = (1.0, 0.98, 0.92)          # smooth cream precast ribs [same]
    ring = mk.ring(RING)
    nw, office, ret0, junction, ret1, hall, se, n0, n1, e_hall, link, e_office = ak.walls(ring)
    # NW end (plaza): blank painted grey block wall, no windows or pilasters, one single door [seen sv 2014-05]
    GREY = ("cf_precast_cream", (0.84, 0.84, 0.86))
    blank_hole(K, nw, 4.1, 5.3, 2.2, GREY)
    ak.entrance(K, nw, 4.1, 5.3, doors=1, leaf=1.0, at=4.7, head=2.1, top=2.2, recess=0.1, glass="cf_glass_clear",
                frame=("cf_precast_cream", (0.85, 0.87, 0.9)), wall=GREY, stone=("cf_precast_cream", (0.8, 0.8, 0.8)),
                steps=dict(ground=-0.3, n=2, run=0.35, landing=0.9, u=(3.6, 5.8)))
    ribbed(K, office, "cu" * 9 + "c")                    # 9 windows on floor 02, none below [seen sv_W_office 2023-05]
    west_entrance(K, ret0, junction, ret1)
    ribbed(K, hall, "cj" * 9 + "c")                      # windowless [seen sv_W_hall 2023-05]
    # SE end: fieldstone W of CHE between a cream corner rib and the CHE wall [seen RT sv_E_far, sv_E_NE 2026-05]
    rubble(K, se, 0.3, 5.0, Z0, TOP - 0.11)
    se.quad(K, "lo", "cf_stucco", 0, 0.3, Z0, TOP)
    with K.tinted((0.48, 0.45, 0.39)):
        se.quad(K, "lo", "cf_stucco", 5.0, se.L, Z0, TOP)
        for w in (n0, n1):
            w.quad(K, "lo", "cf_stucco", 0, w.L, Z0, TOP)
    rib(K, se, 0.025, width=0.55)                        # solid corner with the last W rib
    ribbed(K, e_hall, "cj" * 7)                          # E hall face [ribs in the aerial; pattern inferred from the W face]
    link.quad(K, "lo", "cf_stucco", 0, link.L, Z0, TOP)  # E face at the CHG link
    ribbed(K, e_office, "cw" * 7)                        # E office wing to the courtyard [inferred]
    flat_roof(K, ring, ROOF, TOP - ROOF, "cf_roof_grey", (1.0, 1.0, 0.98), t=0.3)
    for u, h in ((17.0, 0.12), (28.3, 0.12), (33.7, 0.35), (48.1, 0.12)):   # joints; the third is a low wall [aerial]
        vs = [v / 10 for v in range(0, 200) if ak.inside(Q(u, v / 10), RING)]
        roof_joint(K, Q(u, vs[0] + 0.4), Q(u, vs[-1] - 0.4), ROOF, h)
    for c in ((-1.7, 6.6), (-2.7, 0.2), (10.6, -21.9)):  # roof hatches [sat, aerial]
        with K.tinted((0.6, 0.6, 0.58)):
            ak.prism(K, mk.rect(*c, 0.9, 0.9, -60.7), ROOF, ROOF + 0.5, "cf_trim_white", "cf_trim_white", tag="hi")
    with K.tinted((0.55, 0.52, 0.47)):                   # stair head by the E corner [aerial; 2.2 m high, LiDAR]
        ak.prism(K, mk.rect(16.55, -24.75, 2.7, 2.9, -60.7), ROOF, ROOF + 2.2, "cf_stucco", "cf_stucco")
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 240, 28), (640, 480)), **CAMERAS}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Craigie Hall Block F",
                  osm_context="way/4973053 (Craigie Hall, all blocks; cross-check)",
                  footprint="plan floor 01 outline (layout.json); party walls with CHG (E link) and CHE (SE end)",
                  storeys=2,
                  notes="W face from Street View (May 2023), SE end from a 2026 photo sphere, roof from the City aerial (Sep 2026), NW end from Street View 2014; E face inferred; heights from NRCan LiDAR")


if __name__ == "__main__":
    main()
