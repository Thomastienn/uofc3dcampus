"""CHG (Craigie Hall Block G, University Theatre) exterior with real depth and library PBR
materials (models/_tools/REMODEL.md). Sources and marks: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHG/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHG.blend, CHG.glb (hi), CHG_md.glb, CHG_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/
DZ = -0.62                       # viewer base - height datum below (m)
CAMERAS = {
    # Qyd aerial crop, oblique from the SSW; too blurry for point picking, so a manual camera.
    "ref1_qyd_aerial": (((-119.0, -444.0, 386.0), (2.0, 0.0, 5.0), 250.0), (750, 475)),
}
VIEWS = {
    # Street View pano NW of the N arm (Jul 2019, TFDL "Choose UCalgary" set; listed at (0.9, 45.1),
    # placed by eye ~22 m W from the wall-top elevation angle), screenshots 1280 x 577
    "vo_sv_n_170": ak.sv_cam(-19.3, 36.4, 2.6 - DZ, 170, 10, 60, (1280, 577)),
    "vo_sv_n_160z": ak.sv_cam(-19.3, 36.4, 2.6 - DZ, 160, 12, 40, (1280, 577)),
    # N door, UC Geospatial pano May/Jun 2026 at (-37.5, 23.2), heading 82, vfov 24 (view-only)
    "vo_sv_n_door": ak.sv_cam(-37.5, 23.2, 2.6 - DZ, 82, 0, 24, (1280, 577)),
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 36.0 * 700 / 90), (768, 768)),
}
LO_MERGE = {"cf_concrete_grey": "cf_concrete_board", "cf_ribbed_dark": "cf_metal_dark", "cf_glass_dark": "cf_metal_dark", "cf_mullion_bronze": "cf_metal_dark"}

# -------------------------------------------------------------------- BUILD ----
# Plan floor 01 outline (data/layout.json placement), 0.5 m plan notches dropped, split by the
# LiDAR roof steps: HALL = auditorium + W lobby (one 10 m volume), LOW = N office arm + stage
# and backstage (E), LINK = SW corridor to CHF. NE faces abut TFDL (built against them).
HALL = [(-16.1, 2.1), (-15.8, -0.9), (-10.16, -11.81), (-6.42, -14.81), (-7.0, -15.88), (-1.27, -16.58),
        (-1.54, -17.8), (4.17, -16.89), (4.26, -18.15), (9.59, -15.66), (10.5, -17.25), (12.6, -8.0),
        (13.0, -3.0), (11.0, 3.0), (6.0, 11.0), (-8.68, 16.21), (-13.54, 12.92), (-12.5, 12.21),
        (-16.2, 7.8), (-15.0, 7.41), (-17.34, 2.16)]
LOW = [(-13.5, 24.0), (-8.68, 16.21), (6.0, 11.0), (11.0, 3.0), (13.0, -3.0), (12.6, -8.0), (10.5, -17.25),
       (13.84, -24.02), (28.41, -15.79), (17.66, 2.07), (19.45, 3.06), (15.39, 8.77), (12.67, 15.11),
       (10.79, 14.07), (0.85, 32.34)]
LINK = [(-10.16, -11.81), (-15.8, -0.9), (-29.61, -8.69), (-23.65, -19.43)]

# Heights in this file are above 1109.02 m asl (LiDAR datum + 0.4, N plaza floor level); ground +0.4 N to
# -0.5 E. build() lowers the model by DZ so z 0 = 1108.4 m asl, the viewer base (data/terrain.json).
Z_G = -0.7                        # walls start below the lowest grade
Z_LOW, Z_LINK = 7.8, 8.1          # parapet tops [lidar 8.2 / 8.5 above datum]
Z_FLARE, Z_HALL = 8.8, 9.7        # hall wall top / flared fascia top [lidar 10.1]
FLARE = 0.5                       # flare reach [inferred from vo_sv_n_160z]
ARC_C, ARC_R = (2.14, 1.28), 19.5  # hall facets: least-squares circle R 18.7, outer steps at 19.5 [plan]
CONC, COPE, ROOF = "cf_concrete_board", "cf_concrete_grey", "cf_roof_grey"
TONE = (0.93, 0.91, 0.87)          # tan-grey board-formed concrete [seen sv 2026-06, 2019]

# Doors: name, point on an outer wall, opening width, floor z, ak.entrance kwargs. No OSM entrance node
# lies on or within 30 m of the footprint (nearest public-looking ones belong to TFDL); no photo shows
# the W/N/S doors, so positions come from the plan [plan] and the W lobby [inferred]; the SE loading door
# is [seen 2008]. Solid leaves (glass=metal) on the exits; the lobby pair is glazed with a transom.
_EXIT = dict(doors=2, head=2.3, top=2.4, recess=0.2, glass="cf_metal_dark", frame="cf_metal_dark", stone="cf_concrete_grey")
DOORS = [
    ("N", (-9.9, 18.18), 1.2, 0.0,                           # N arm W face: position [plan] (stair 127Y)
     dict(doors=1, leaf=0.9, head=2.1, top=2.2, recess=0.05, glass="cf_mullion_bronze", frame="cf_mullion_bronze",
          stone="cf_concrete_grey")),                        # look [seen sv 2026-06]: one flush dark brown solid leaf
    ("S", (8.4, -16.22), 2.2, 0.0, _EXIT),                  # S face, exit stair 105Y [plan]
    ("Wlobby", (-16.17, 4.79), 3.4, 0.0,                     # W lobby face [inferred]: glazed pair, transom
     dict(doors=2, head=2.4, top=3.0, recess=0.3, glass="cf_glass_dark", frame="cf_metal_dark",
          stone="cf_concrete_grey")),
    ("SE", (25.16, -17.63), 2.8, -0.4,                       # SE stage end, loading door [seen 2008]
     dict(doors=1, leaf=2.6, head=3.6, top=3.6, recess=0.1, glass="cf_ribbed_dark", frame="cf_metal_dark",
          stone="cf_concrete_grey")),
]


def _door_u(w, pt):
    if ak.on_ring(pt, [w.a, w.p(w.L, 0, 0)[:2]], 0.1, closed=False):
        return (pt[0] - w.a[0]) * w.t[0] + (pt[1] - w.a[1]) * w.t[1]


for _n, _pt, *_ in DOORS:                                  # eye-level camera per door
    for _r in (HALL, LOW):
        for _w in ak.walls(mk.ring(_r)):
            _u = _door_u(_w, _pt)
            if _u is not None:
                CAMERAS.setdefault("ent_" + _n, ((_w.p(_u - (1.5 if _n == "S" else -2), 6.0 if _n == "S" else 9.0, 1.7 - DZ), _w.p(_u, 0, 1.4 - DZ), 24.0), (1024, 640)))


def flared(ring, d, cap=2.0):
    """Fascia rim: the stepped W/S facets (> 17.5 m from ARC_C) meet one smooth arc [sat];
    elsewhere offset_ring with mitres capped at cap * d, so acute plan corners do not spike."""
    out = []
    for p, q in zip(ring, ak.offset_ring(ring, d)):
        dx, dy = q[0] - p[0], q[1] - p[1]
        r = ((p[0] - ARC_C[0]) ** 2 + (p[1] - ARC_C[1]) ** 2) ** 0.5
        if r > 17.5:
            k = max(ARC_R, r + 0.3) / r
            out.append((ARC_C[0] + (p[0] - ARC_C[0]) * k, ARC_C[1] + (p[1] - ARC_C[1]) * k))
            continue
        k = min(1.0, cap * d / max((dx * dx + dy * dy) ** 0.5, 1e-9))
        out.append((p[0] + dx * k, p[1] + dy * k))
    return out


def outer_wall(K, w, z0, z1):
    """Blank board-formed wall, with any DOORS on it punched in; construction joint at 6 m [seen]."""
    holes = []
    for _n, pt, wd, zf, kw in DOORS:
        u = _door_u(w, pt)
        if u is not None:
            holes.append((u - wd / 2, u + wd / 2, zf, kw))
    u = 0.0
    for a, b, zf, kw in holes:                         # wall around each hole, entrance() fills it
        top = kw["top"]
        w.quad(K, "lo", CONC, u, a, z0, z1)
        w.quad(K, "lo", CONC, a, b, z0, zf)
        w.quad(K, "lo", CONC, a, b, top, z1)
        ak.entrance(K, w, a, b, z=zf, wall=CONC, **kw)
        u = b
    w.quad(K, "lo", CONC, u, w.L, z0, z1)
    if w.L > 2.0:
        ak.band(K, w, 5.95, 6.05, 0.02, CONC, 0.05, w.L - 0.05)


def build():
    K = ak.Kit()
    K.tint[CONC] = TONE
    K.tint[COPE] = (0.9, 0.88, 0.85)
    hall, low, link = mk.ring(HALL), mk.ring(LOW), mk.ring(LINK)
    # low volumes: walls except where the hall rises from them, parapet + roof
    for ring, top in ((low, Z_LOW), (link, Z_LINK)):
        for w in ak.walls(ring):
            if not ak.on_ring(w.p(w.L / 2, 0, 0)[:2], hall):
                outer_wall(K, w, Z_G, top)
        ak.parapet(K, ring, top - 0.4, 0.4, CONC, COPE, ROOF)
    # hall: full-height walls outside, upper walls over the low roofs, flared fascia all round
    for w in ak.walls(hall):
        mid = w.p(w.L / 2, 0, 0)[:2]
        if ak.on_ring(mid, low):
            w.quad(K, "lo", CONC, 0, w.L, Z_LOW, Z_FLARE)
        elif ak.on_ring(mid, link):
            w.quad(K, "lo", CONC, 0, w.L, Z_LINK, Z_FLARE)
        else:
            outer_wall(K, w, Z_G, Z_FLARE)
    rim = flared(hall, FLARE)
    ak.loft(K, "lo", CONC, hall, Z_FLARE, rim, Z_HALL)
    # coping from the rim back over the wall line (ak.parapet's fixed t leaves gaps over the steps)
    inner, lip, zr = ak.offset_ring(hall, -0.3), ak.offset_ring(rim, 0.04), Z_HALL - 0.3
    for w in ak.walls(inner):
        w.quad(K, "lo", CONC, 0, w.L, zr, Z_HALL, facing=-1)
    for w in ak.walls(lip):
        w.quad(K, "lo", COPE, 0, w.L, Z_HALL - 0.1, Z_HALL)
    for i in range(len(hall)):
        j = (i + 1) % len(hall)
        K.face("lo", COPE, [(*lip[i], Z_HALL), (*lip[j], Z_HALL), (*inner[j], Z_HALL), (*inner[i], Z_HALL)], (0, 0, 1))
        K.face("lo", COPE, [(*lip[i], Z_HALL - 0.1), (*lip[j], Z_HALL - 0.1), (*rim[j], Z_HALL - 0.1),
                            (*rim[i], Z_HALL - 0.1)], (0, 0, -1))
    K.poly("lo", ROOF, inner, zr)
    # roof hardware [sat]: hatches, exhaust fans, a vent box on the stage roof
    for x, y in ((-4.0, 2.0), (4.0, -9.0)):
        ak.prism(K, mk.rect(x, y, 1.0, 1.0), Z_HALL - 0.3, Z_HALL + 0.35, COPE, "cf_metal_dark", tag="hi")
    for x, y in ((-8.0, -6.0), (2.0, 6.0), (6.0, -3.0)):
        ak.prism(K, ak.circle((x, y), 0.45, 8), Z_HALL - 0.3, Z_HALL + 0.5, "cf_rooftop_mech",
                 "cf_rooftop_mech", tag="hi")
    ak.prism(K, mk.rect(18.5, -17.0, 1.6, 1.2, 30), Z_LOW - 0.4, Z_LOW + 0.5, "cf_rooftop_mech",
             "cf_rooftop_mech", tag="hi")
    ak.prism(K, mk.rect(-2.0, 24.0, 1.0, 1.0), Z_LOW - 0.4, Z_LOW + 0.25, COPE, "cf_metal_dark", tag="hi")
    for fs in K.parts.values():                       # z 0 = viewer base (see DZ)
        fs[:] = [[(x, y, z - DZ) for x, y, z in f] for f in fs]
    return K


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so its old z 0 meets it (as ENB)."""
    obj.location.z += DZ
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= DZ


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = -DZ                     # render ground at the old z 0
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Craigie Hall Block G (University Theatre)", storeys=2,
                  footprint="plan floor 01 outline (data/layout.json); OSM way/4976659 University Theatre (ODbL) cross-check, IoU ~0.88",
                  notes="NE faces abut TFDL, SW link wall abuts CHF; roof levels from NRCan HRDEM 2020 LiDAR; z 0 = 1108.4 m asl (viewer base)")


if __name__ == "__main__":
    main()
