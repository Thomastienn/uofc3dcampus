"""CHG (Craigie Hall Block G, University Theatre) exterior with real depth and library PBR
materials (models/_tools/REMODEL.md). Sources and marks: refpack/REFS.md.

Board-formed concrete: smooth end walls, square vertical fins on a low base along the W, S and SW faces
(Look Around 2025, Street View Jun 2026), one round overhanging hall roof with raised joints, a lower stage
roof beside it (City aerial Sep 2026) and tall lobby windows between piers in the link to CHF (photo 2011).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHG/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHG.blend, CHG.glb (hi), CHG_md.glb, CHG_lo.glb, meta.json, renders/.
"""

import math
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
    # Look Around pano 51.077198,-114.130400 (2025), 4 m from the N arm W face, looking E
    "vo_la_fins": ak.sv_cam(-13.6, 17.6, 1.9 - DZ, 62, -8, 55, (768, 525)),
    # Flickr 5858426605 (May 2011; 8 points, rms 7 px) and 2400495490 (Apr 2008; 7 points, rms 5 px)
    "vo_fl_2011": (((-64.9, 103.6, 2.4 - DZ), (-35.7, 52.7, 14.9 - DZ), 42.7), (1024, 768)),
    "vo_fl_2008": (((18.4, -76.6, 26.1 - DZ), (25.9, -17.9, 16.3 - DZ), 42.5), (1024, 768)),
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 36.0 * 700 / 90), (768, 768)),
}
LO_MERGE = {"cf_concrete_grey": "cf_concrete_board", "cf_trim_white": "cf_concrete_board", "cf_glass_dark": "cf_metal_dark", "cf_mullion_bronze": "cf_metal_dark"}

# -------------------------------------------------------------------- BUILD ----
# Walls: plan floor 01 / 02 outlines (data/layout.json placement), 0.5 m plan notches dropped, split by the
# LiDAR roof steps. HALL = auditorium behind stepped W/S facets, STAGE = room 100 E of it, NARM and BACK =
# the low office arm and backstage, LINK = lobby 101Z / 201Y to CHF (its floor 02 stands 1.9 m further out SE).
# The NE faces abut TFDL, built against them in 2011.
HALL = [(-16.1, 2.1), (-15.8, -0.9), (-10.16, -11.81), (-6.42, -14.81), (-7.0, -15.88), (-1.27, -16.58),
        (-1.54, -17.8), (4.17, -16.89), (4.26, -18.15), (9.59, -15.66), (9.75, -3.1), (1.9, 10.2),
        (-8.68, 16.21), (-13.54, 12.92), (-12.5, 12.21), (-16.2, 7.8), (-15.0, 7.41), (-17.34, 2.16)]
NARM = [(-13.5, 24.0), (-8.68, 16.21), (1.9, 10.2), (10.79, 14.07), (0.85, 32.34)]
BACK = [(9.75, -3.1), (9.59, -15.66), (13.84, -24.02), (28.41, -15.79), (17.66, 2.07)]
STAGE = [(1.9, 10.2), (9.75, -3.1), (17.66, 2.07), (19.45, 3.06), (15.39, 8.77), (12.67, 15.11), (10.79, 14.07)]
LINK = [(-10.16, -11.81), (-15.8, -0.9), (-29.61, -8.69), (-23.65, -19.43)]
LINK2 = [(-8.59, -13.25), (-10.16, -11.81), (-15.8, -0.9), (-29.61, -8.69), (-22.69, -21.12)]
# Roof edges [City aerial Sep 2026, fitted to four plan corners within 0.12 m]: the hall roof is one smooth arc
# (fit rms 0.16 m) between two straight edges, 1.3-2.6 m outside the stepped walls.
ARC_C, ARC_R = (1.8, 1.1), 20.8
EAVE = [(10.65, -2.74), (2.55, 10.94)] + [
    (ARC_C[0] + ARC_R * math.cos(math.radians(a)), ARC_C[1] + ARC_R * math.sin(math.radians(a)))
    for a in [124.0 + i * (294.8 - 124.0) / 22 for i in range(23)]]
STAGE_EAVE = [(1.62, 10.84), (10.13, -3.69), (19.75, 2.6), (19.45, 3.06), (15.39, 8.77), (12.67, 15.11), (10.44, 14.68)]
SEAMS = [((-18.69, -2.08), (2.3, 10.8)), ((-11.64, -14.59), (10.5, -2.8)), ((-7.95, 3.89), (-0.9, -8.48))]

# Heights in this file are above 1109.02 m asl (LiDAR datum + 0.4, N plaza floor level); ground +0.4 N to
# -0.5 E. build() lowers the model by DZ so z 0 = 1108.4 m asl, the viewer base (data/terrain.json).
Z_G = -0.7                        # walls start below the lowest grade
Z_LOW, Z_LINK = 7.8, 8.1          # parapet tops [lidar 8.2 / 8.5 above datum]
Z_STAGE, Z_HALL = 9.2, 9.7        # roof edge tops [lidar 9.6 / 10.1]
FASCIA = 0.65                     # roof edge height; the hall soffit slopes in and down from it [seen 2008, 2011]
Z_F2 = 3.9                        # underside of the link's floor 02 [inferred, half the height]
FIN, Z_BASE = 0.15, 0.35          # fin width = depth = gap; top of the smooth base under them [seen 2025]
CONC, COPE, ROOF = "cf_concrete_board", "cf_concrete_grey", "cf_roof_grey"
TONE = (0.93, 0.925, 0.9)         # weathered grey board-formed concrete [seen sv 2026-06, Look Around 2025]
SLOT = (0.6, 0.6, 0.62)           # the shaded wall between the fins
FAR = (0.78, 0.78, 0.78)          # fins and slots merged, for lo

# Doors: name, point on an outer wall, opening width, floor z, ak.entrance kwargs. No OSM entrance node
# lies on or within 30 m of the footprint (nearest public-looking ones belong to TFDL). No photo shows the
# W and S doors: positions come from the plan [plan] and the W lobby [inferred]. Solid leaves (glass=metal)
# on the exits; the lobby pair is glazed with a transom.
_EXIT = dict(doors=2, head=2.3, top=2.4, recess=0.2, glass="cf_metal_dark", frame="cf_metal_dark", stone="cf_concrete_grey")
DOORS = [
    ("N", (-3.04, 30.08), 1.96, 0.24,                        # N arm end wall, corridor 126Z [seen sv 2026-06][plan]
     dict(doors=2, leaf=0.88, head=2.75, top=2.8, recess=0.05, glass="cf_mullion_bronze", frame="cf_mullion_bronze",
          stone="cf_concrete_grey")),                        # flush dark brown solid pair
    ("S", (8.4, -16.22), 2.2, 0.0, _EXIT),                  # S face, exit stair 105Y [plan]
    ("Wlobby", (-16.17, 4.79), 3.4, 0.0,                     # W lobby face [inferred]: glazed pair, transom
     dict(doors=2, head=2.4, top=3.0, recess=0.3, glass="cf_glass_dark", frame="cf_metal_dark",
          stone="cf_concrete_grey")),
    ("SE", (25.16, -17.63), 2.8, 0.35,                       # loading door on its dock [seen 2008][lidar]
     dict(doors=1, leaf=2.6, head=3.6, top=3.6, recess=0.1, glass="cf_trim_white", frame="cf_trim_white",
          stone="cf_concrete_grey")),
]


def _door_u(w, pt):
    if ak.on_ring(pt, [w.a, w.p(w.L, 0, 0)[:2]], 0.1, closed=False):
        return (pt[0] - w.a[0]) * w.t[0] + (pt[1] - w.a[1]) * w.t[1]


for _n, _pt, *_ in DOORS:                                  # eye-level camera per door
    for _w in ak.walls(HALL) + ak.walls(NARM) + ak.walls(BACK):
        _u = _door_u(_w, _pt)
        if _u is not None:
            CAMERAS.setdefault("ent_" + _n, ((_w.p(_u - (1.5 if _n == "S" else -2), 6.0 if _n == "S" else 9.0, 1.7 - DZ), _w.p(_u, 0, 1.4 - DZ), 24.0), (1024, 640)))


def holes(w):
    return [(u - wd / 2, u + wd / 2, zf, kw) for _n, pt, wd, zf, kw in DOORS for u in [_door_u(w, pt)] if u is not None]


def smooth(K, w, z0, z1):
    """Blank board-formed wall with any DOORS on it punched in."""
    u = 0.0
    for a, b, zf, kw in holes(w):                      # wall around each hole, entrance() fills it
        w.quad(K, "lo", CONC, u, a, z0, z1)
        w.quad(K, "lo", CONC, a, b, z0, zf)
        w.quad(K, "lo", CONC, a, b, kw["top"], z1)
        ak.entrance(K, w, a, b, z=zf, wall=CONC, **kw)
        u = b
    w.quad(K, "lo", CONC, u, w.L, z0, z1)


def finned(K, w, z1):
    """Square vertical fins, front on the plan line, on a smooth base that stands 0.1 m further out."""
    n = max(1, round((w.L - FIN) / (2 * FIN)))
    fins = [(i * (w.L - FIN) / n, i * (w.L - FIN) / n + FIN) for i in range(n + 1)]
    u, zb = 0.0, Z_BASE
    for a, b, zf, kw in holes(w) + [(w.L, w.L, 0, None)]:
        w.box(K, "lo", COPE, u, a, Z_G, zb, -FIN, 0.1)
        with K.tinted(SLOT):
            w.quad(K, "md", CONC, u, a, zb, z1, -FIN)
        with K.tinted(FAR):
            w.quad(K, "lo_only", CONC, u, a, zb, z1, 0)
        if kw:                                         # smooth concrete surround, entrance() inside it
            top = kw["top"]
            w.quad(K, "lo", CONC, a, b, Z_G, zf)
            for p, q in ((a - FIN, a), (b, w.L if w.L - b < 2 * FIN else b + FIN)):   # no slit at a corner
                w.box(K, "md", CONC, p, q, zb, top + FIN, -FIN, 0.02)
            w.box(K, "md", CONC, a, b, top, top + FIN, -FIN, 0.02)
            with K.tinted(SLOT):
                w.quad(K, "md", CONC, a, b, top, z1, -FIN)
            with K.tinted(FAR):
                w.quad(K, "lo_only", CONC, a, b, top, z1, 0)
            ak.entrance(K, w, a, b, z=zf, wall=CONC, **kw)
        u = b
    t = (*w.t, 0)
    for p, q in fins:                                  # front and two sides: the ends are never seen
        z = next((kw["top"] + FIN for a, b, _z, kw in holes(w) if q > a - FIN and p < b + FIN), zb)
        w.quad(K, "md", CONC, p, q, z, z1)
        K.face("md", CONC, [w.p(p, -FIN, z), w.p(p, 0, z), w.p(p, 0, z1), w.p(p, -FIN, z1)], [-c for c in t])
        K.face("md", CONC, [w.p(q, -FIN, z), w.p(q, 0, z), w.p(q, 0, z1), w.p(q, -FIN, z1)], t)


def roof_edge(K, ring, z, soffit_in, drop):
    """Overhanging roof: fascia with coping, upstand, membrane, soffit sloping in and down by `drop`."""
    with K.tinted((0.92, 0.92, 0.92)):
        for w in ak.walls(ring):
            w.quad(K, "lo", COPE, 0, w.L, z - FASCIA, z - 0.1)
        ak.loft(K, "lo", COPE, ak.offset_ring(ring, -soffit_in), z - FASCIA - drop, ring, z - FASCIA)
    ak.parapet(K, ring, z - 0.2, 0.2, COPE, COPE, ROOF)


def link_front(K, w):
    """Lobby front to the plaza: tall dark windows between wide concrete piers [seen 2011; piers plan 2020]."""
    piers = [3.67, 7.99, 12.29]
    edges = [0.35] + [e for c in piers for e in (c - 0.75, c + 0.75)] + [w.L - 0.35]
    ak.punched(K, w, Z_G, Z_LINK, CONC, [(a, b, 0.1, 6.65) for a, b in zip(edges[::2], edges[1::2])],
               "cf_glass_dark", depth=0.35, mullion=1.0, frame="cf_metal_dark")
    ak.piers(K, w, piers, 1.3, Z_G, Z_LINK - 0.2, 0.25, CONC)


def build():
    K = ak.Kit()
    K.tint[CONC] = TONE
    K.tint[COPE] = (0.9, 0.89, 0.87)
    K.tint[ROOF] = (1.0, 0.98, 0.93)              # neutral grey [aerial 2026]
    # low volumes: ring edge -> wall type; edges not listed stand against the hall, the stage or CHF
    n, b, l1, l2 = (ak.walls(r) for r in (NARM, BACK, LINK, LINK2))
    finned(K, n[0], Z_LOW)
    finned(K, b[1], Z_LOW)
    for w in (n[3], n[4], b[2], b[3]):
        smooth(K, w, Z_G, Z_LOW)
    link_front(K, l1[1])
    l1[2].quad(K, "lo", CONC, 0, l1[2].L, Z_G, Z_LINK)
    l1[3].quad(K, "lo", CONC, 0, l1[3].L, Z_G, Z_F2)
    for w in (l2[3], l2[4]):                          # floor 02 stands out over the SE walk [plan]
        w.quad(K, "lo", CONC, l1[2].L if w is l2[3] else 0, w.L, Z_F2, Z_LINK)
    K.poly("lo", COPE, [LINK[3], LINK2[4], LINK2[0], LINK[0]], Z_F2, up=False)
    for ring, top in ((NARM, Z_LOW), (BACK, Z_LOW), (LINK2, Z_LINK)):
        ak.parapet(K, ring, top - 0.4, 0.4, CONC, COPE, ROOF)
    # hall and stage: walls run up into the roof slab, which hides their tops
    for i, w in enumerate(ak.walls(HALL)):
        if i == 1:                                    # over the link roof
            w.quad(K, "lo", CONC, 0, w.L, Z_LINK - 0.5, Z_HALL - 0.4)
        elif i in (9, 10, 11):                        # over the low roofs and the stage
            w.quad(K, "lo", CONC, 0, w.L, Z_LOW - 0.5, Z_HALL - 0.4)
        else:
            finned(K, w, Z_HALL - 0.4)
    s = ak.walls(STAGE)
    for w in (s[1], s[6]):
        w.quad(K, "lo", CONC, 0, w.L, Z_LOW - 0.5, Z_STAGE - 0.3)
    for w in s[2:6]:
        w.quad(K, "lo", CONC, 0, w.L, Z_G, Z_STAGE - 0.3)
    roof_edge(K, EAVE, Z_HALL, 2.8, 0.9)
    roof_edge(K, STAGE_EAVE, Z_STAGE, 0.75, 0.0)
    K.tint["cf_trim_white"] = (0.78, 0.78, 0.77)
    for p, q in SEAMS:                                # raised joints that divide the hall roof [aerial 2026]
        w = ak.Wall(p, q)
        w.box(K, "md", "cf_trim_white", 0.35, w.L - 0.35, Z_HALL - 0.2, Z_HALL - 0.05, -0.12, 0.12, back=True)
    # rooftop units [aerial 2026; the cowls and the gooseneck also seen 2008]
    for x, y in ((11.4, -2.4), (11.3, -8.8), (11.3, -14.9)):
        ak.prism(K, ak.circle((x, y), 0.35, 8), Z_LOW - 0.4, Z_LOW + 0.6, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    ak.prism(K, mk.rect(14.7, -19.0, 1.0, 0.8, 30), Z_LOW - 0.4, Z_LOW + 0.5, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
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
