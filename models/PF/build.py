"""PF (Professional Faculties) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/PF/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: PF.blend, PF.glb (hi), PF_md.glb, PF_lo.glb, meta.json, renders/.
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
REFS = 1                        # committable reference photos in refs/

# -------------------------------------------------------------------- BUILD ----
# PF (1994): 2-storey parallelogram podium (OSM way/4976658), a third storey on the F03 outline and
# a 4-storey bar (F04 rectangle, 44 deg) corner to corner on top. Salmon brick with punched blue-green
# windows; light precast F01-F02 base where the 4-storey walls rise flush from grade [seen SV 2014 SW,
# SV 2026 SE/NW, hero]. Heights: NRCan HRDEM 1 m LiDAR (2020), z = 0 is floor 01 at 1107.6 m asl (viewer base,
# data/terrain.json PF -1.7): with it the roofs fall on a 4.48 m storey pitch (podium = 03, F03 roof = 04).
Z0 = 1.86                                          # floor 01 above the SW court grade (1105.74 m asl) [lidar]
POD, F3R, BAR_SW, BAR_NE = (h - Z0 for h in (10.8, 15.2, 19.6, 21.0))  # roofs [lidar 10.9, 15.3, 19.7, 21.1 over the court]
PAR = 0.6                                          # parapet [inferred]
F2 = POD / 2                                       # F02 floor, half the podium [inferred; pedway roof lidar 8.7-9.2]
ZB = -2.0                                          # podium wall foot: SW court / MFH forecourt -1.9 [lidar], buried elsewhere
STEP = 74.0                                        # bar roof steps up NE of this, m along the bar [lidar]
BRICK, PRE, GLASS, FRAME = "cf_brick_buff", "cf_precast_cream", "cf_glass_green", "cf_mullion_silver"
ROOFG, SKY, MECH = "cf_roof_grey", "cf_glass_skylight", "cf_rooftop_mech"
LO_MERGE = {ROOFG: PRE, MECH: PRE, SKY: GLASS, FRAME: GLASS}
SALMON = (1.0, 0.9, 0.97)                          # buff brick toward the salmon-pink seen [SV, hero]
WIN, PITCH = 1.9, 2.95                             # brick windows: 8 per row on the 23.7 m SW end [hero]
ENTRY_Z = -1.6                                     # SW/W entrance floors: court ground at the doors -1.8..-1.5 [lidar]

# Bar frame: A = S corner, AB the SE face (116 m), AD the SW end (23.7 m) [plan F04].
A, B, C, D = (-30.7, -52.2), (52.7, 28.4), (36.1, 45.3), (-47.4, -35.2)
_d, _n = (0.719, 0.695), (-0.695, 0.719)


def P(along, perp):
    return (A[0] + _d[0] * along + _n[0] * perp, A[1] + _d[1] * along + _n[1] * perp)


def lerp(p, q, t):
    return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)


# ref1_aerial (CC BY 2.5): winter oblique from the SSW; fitted on the bar's roof corners + S corner at grade.
_A_W = [(*A, BAR_SW + PAR), (*D, BAR_SW + PAR), (*B, BAR_NE + PAR), (*C, BAR_NE + PAR), (*A, 0.2 - Z0)]
_A_PX = [(120, 180), (80, 150), (276, 75), (245, 55), (122, 218)]
CAMERAS = {"ref1_aerial": (mk.fit_camera(_A_W, _A_PX, (400, 260), guess=(
    (-252.9, -1105.5, 826.1 - Z0), (-243.5, -1066.0, 796.8 - Z0), 280.0), iters=8), (400, 260))}
# Street View, view only: 2014 SW plaza looking NE at the SW end; 2026 UC Geospatial at the SE base.
VIEWS = {"vo_sv_swmain": ak.sv_cam(-53.0, -47.0, 0.6, 45, 0, 80, (1280, 577)),   # sv 2026-09 [seen]
         "vo_sv_s": ak.sv_cam(15.0, -25.0, 2.2, 300, 0, 80, (1280, 577)),         # sv 2026-07 [seen]
        
         "vo_sv_sw": ak.sv_cam(-55.4, -68.2, 4.9 - Z0, 35, 5, 75, (800, 562)),
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 150.0), (768, 768))}


def _seg_d(p, a, b):
    L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 or 1e-9
    t = max(0.0, min(1.0, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2))
    return ((p[0] - a[0] - t * (b[0] - a[0])) ** 2 + (p[1] - a[1] - t * (b[1] - a[1])) ** 2) ** 0.5


def free_spans(w, rings, tol=0.8, step=0.25):
    """u-intervals of wall w NOT lying on an edge of any of `rings` (where its parapet goes)."""
    def on(u):
        p = w.p(u, 0, 0)[:2]
        return any(_seg_d(p, r[i], r[(i + 1) % len(r)]) < tol for r in rings for i in range(len(r)))
    n = max(int(w.L / step), 1)
    us = [w.L * k / n for k in range(n + 1)]
    spans, start = [], None
    for u in us:
        if not on(u) and start is None:
            start = u
        elif on(u) and start is not None:
            spans.append((start, u))
            start = None
    if start is not None:
        spans.append((start, w.L))
    return [(a, b) for a, b in spans if b - a > 0.5]


# Entrances: wall start vertex (OSM ring) -> opening u0..u1, floor z, ak.entrance kwargs; `glaze` = top of a
# curtain-wall run over the doors (the 2-storey SW front). Floors: SW/W on the court [lidar]; NE and NW notch at
# floor 01 [inferred]. SW main: pair of doors in the glazed 2-storey bay [seen sv 2026-09, hero]; S pair under the
# pedway bridge, dark transom, light frames, S grade [seen sv 2026-07, position +-2 m inferred]. W, NE, NW: OSM nodes
# (REFS.md), look [inferred]; W seen only glimpsed in a sunken court [seen sv 2026-09, level unverified].
ENT = {
    (-43.0, -39.3): dict(u=(12.0, 16.5), z=ENTRY_Z, doors=2, head=2.4, top=3.4, recess=0.3, glaze=POD - 1.2),
    (1.4, -29.0): dict(u=(8.2, 10.6), z=-0.3, doors=2, head=2.3, top=3.0, recess=0.3,
                       transom=(0.12, 0.14, 0.17)),
    (-49.4, -8.8): dict(u=(1.45, 3.7), z=ENTRY_Z, doors=2, head=2.4, top=3.0, recess=0.3),
    (46.2, 35.6): dict(u=(0.3, 2.6), z=0.0, doors=2, head=2.4, top=3.0, recess=0.3),
    (-0.6, 10.1): dict(u=(0.1, 2.3), z=0.0, doors=2, leaf=0.9, head=2.3, top=2.7, recess=0.25),
}


def ent_for(w):
    p = w.p(0, 0, 0)
    return next((e for k, e in ENT.items() if abs(p[0] - k[0]) + abs(p[1] - k[1]) < 0.15), None)


def punch(K, w, z0, z1, mat, ops, e, **kw):
    """ak.punched over wall w, leaving the entrance hole e (if any) empty for ak.entrance."""
    if e is None:
        return ak.punched(K, w, z0, z1, mat, ops, GLASS, **kw)
    a, b = e["u"]
    for lo, hi in ((0.0, a), (b, w.L)):
        if hi - lo > 0.05:
            ak.punched(K, w, z0, z1, mat, [o for o in ops if lo - 1e-6 <= o[0] and o[1] <= hi + 1e-6], GLASS,
                       u0=lo, u1=hi, **kw)
    z, top, gl = e["z"], e["top"], e.get("glaze")
    ak.entrance(K, w, a, b, z=z, glass=GLASS, frame=FRAME, wall=mat, stone=(PRE, (0.8, 0.8, 0.8)),
                **{k: v for k, v in e.items() if k in ("doors", "leaf", "head", "top", "recess", "transom")})
    w.quad(K, "lo", mat, a, b, z0, z)
    if gl:
        ak.curtain(K, w, top, gl, GLASS, FRAME, a, b, mullion=1.5)
    w.quad(K, "lo", mat, a, b, gl or top, z1)


def brick_wall(K, w, z0, z1, floors):
    ops = [(a, b, f + 0.9, f + 3.1) for f in floors for a, b in ak.spaced(w.L, WIN, PITCH, 0.5)]
    punch(K, w, z0, z1, BRICK, ops, ent_for(w), depth=0.15)


def parapet(K, w, z, spans):
    """Parapet band z..z+PAR on the uncovered spans: outer face, inner face, cap."""
    for a, b in spans:
        w.quad(K, "lo", BRICK, a, b, z, z + PAR)
        w.quad(K, "lo", BRICK, a, b, z, z + PAR, o=-0.3, facing=-1)
        K.face("lo", PRE, [w.p(a, 0, z + PAR), w.p(b, 0, z + PAR), w.p(b, -0.3, z + PAR), w.p(a, -0.3, z + PAR)],
               (0, 0, 1))


def podium(K, fp, uppers):
    for w in ak.walls(fp):
        spans = free_spans(w, uppers)
        if ent_for(w) is ENT[(-43.0, -39.3)]:   # SW end: brick tower and wing down to a pink precast plinth [seen sv 2026-09]
            brick_wall(K, w, ZB, POD, (0.0, F2))
        elif sum(b - a for a, b in spans) < 0.5 * w.L:
            # light precast base under the flush 4-storey walls: big recessed windows, 2 rows [seen SV SE, hero]
            ops = [(a, b, f + 0.8, f + 3.6) for a, b in ak.spaced(w.L, 2.6, 3.2, 0.6) for f in (0.0, F2)]
            e = ent_for(w)
            punch(K, w, ZB, POD, PRE, ops, e, depth=0.3, mullion=1.3, frame=FRAME)
            for a, b in ak.spaced(w.L, 2.6, 3.2, 0.6):      # orange brick sill band under the ground windows [seen SV SE]
                if not e or b < e["u"][0] or a > e["u"][1]:
                    w.quad(K, "md", BRICK, a, b, -0.5, 0.8, o=0.03)
        else:                       # free-standing podium under a terrace: brick, punched [seen SV NW, hero right]
            brick_wall(K, w, ZB, POD, (0.0, F2))
        parapet(K, w, POD, spans)
    K.poly("lo", ROOFG, fp, POD)


def upper(K, ring, z0, z1, floors, taller, skip=()):
    """Walls z0..z1 on the lower roof, parapet where no taller wall rises flush; `skip`: walls inside a taller part."""
    for w in ak.walls(ring):
        if skip and not free_spans(w, skip):
            continue
        brick_wall(K, w, z0, z1, floors)
        parapet(K, w, z1, free_spans(w, taller))
    K.poly("lo", ROOFG, ring, z1)


def skylights(K):
    # NW atrium: sloped green glazing from the F03 roof up over the bar's NW edge, along 20-43 m [ref1, lidar 16-24.3]
    foot, head, ztop = 28.0, 16.0, 24.3 - Z0
    a0, a1 = 20.0, 43.0
    pts = lambda al: [(*P(al, foot), F3R), (*P(al, 23.7), F3R), (*P(al, 23.7), BAR_SW), (*P(al, head), BAR_SW),
                      (*P(al, head), ztop)]
    K.face("hi", SKY, [(*P(a0, foot), F3R), (*P(a1, foot), F3R), (*P(a1, head), ztop), (*P(a0, head), ztop)], (*_n, 1))
    K.face("hi", SKY, pts(a0), (-_d[0], -_d[1], 0))
    K.face("hi", SKY, pts(a1), (*_d, 0))
    K.face("hi", SKY, [(*P(a0, head), BAR_SW), (*P(a1, head), BAR_SW), (*P(a1, head), ztop), (*P(a0, head), ztop)],
           (-_n[0], -_n[1], 0))
    # NE: gabled glazed roof light on the high bar roof, along 74-95 m by the SE edge [Esri, ref1, lidar 22-25.4]
    ak.prism(K, [P(75, 0.6), P(95, 0.6), P(95, 8.6), P(75, 8.6)], BAR_NE, BAR_NE + 0.6, PRE, tag="hi")
    ak.pitched(K, [P(75, 0.6), P(95, 0.6), P(95, 8.6), P(75, 8.6)], BAR_NE + 0.6, 3.6, SKY, tag="hi")
    # round rooftop units on the SW half [ref1, lidar 21.3-22.0]
    ak.cylinder(K, P(65, 12.5), 1.8, BAR_SW, 22.0 - Z0, MECH, MECH, n=10, tag="md")
    ak.cylinder(K, P(57, 7.7), 1.2, BAR_SW, 21.3 - Z0, MECH, MECH, n=8, tag="md")


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u; z over the entrance floor."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


def _wall(k):
    fp = mk.ring(O["osm_footprint"])
    return next(w for w in ak.walls(fp) if ent_for(w) is ENT[k])


_EC = {"ent_SW": ((-43.0, -39.3), 14.25, 11.0, 2.0, ENTRY_Z + 1.7, ENTRY_Z + 1.5),
       "ent_W": ((-49.4, -8.8), 2.6, 8.0, 1.5, ENTRY_Z + 1.7, ENTRY_Z + 1.5),
       "ent_NE": ((46.2, 35.6), 1.45, 9.0, 2.0, 1.7, 1.5),
       "ent_NW": ((-0.6, 10.1), 1.2, 2.6, 1.5, 1.7, 1.5),
       "ent_S": ((1.4, -29.0), 9.4, 6.0, 1.0, 1.4, 1.2)}
CAMERAS |= {n: eye(_wall(k), u, o, du, z, tz) for n, (k, u, o, du, z, tz) in _EC.items()}

_render_setup = mk.render_setup


def render_setup(*a, **kw):
    """shortcut: the SW/W doors stand on the sunken court; lower the render ground there (MK_CAMS runs only)."""
    objs = _render_setup(*a, **kw)
    if set(os.environ.get("MK_CAMS", "-").split(",")) <= {"ent_SW", "ent_W", "vo_sv_swmain"}:
        objs[0].location.z = -1.9
    return objs


mk.render_setup = render_setup


def build():
    K = ak.Kit()
    K.tint[BRICK], K.tint[ROOFG], K.tint[PRE] = SALMON, (0.86, 0.86, 0.86), (0.97, 0.95, 0.9)
    fp = mk.ring(O["osm_footprint"])
    f3 = mk.ring(O["floors"]["03"]["polygons"][0]["exterior"])
    t = STEP / 116.0
    E, F = lerp(A, B, t), lerp(D, C, t)
    sw, ne = mk.ring([A, E, F, D]), mk.ring([E, B, C, F])
    podium(K, fp, [f3, sw, ne])
    upper(K, f3, POD, F3R, (POD,), [sw, ne])
    upper(K, sw, F3R, BAR_SW, (F3R,), [ne], skip=[ne])
    upper(K, ne, F3R, BAR_NE, (F3R,), [])
    skylights(K)
    # level-02 pedway S to the Education Classroom Block [plan F02, Esri roof]; cladding unseen
    ak.prism(K, mk.ring([(13.3, -22.4), (22.8, -39.0), (25.8, -37.3), (16.3, -20.7)]), F2, F2 + 4.4, PRE, ROOFG)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Professional Faculties",
                  storeys=4, notes="z0 = floor 01 (1107.6 m asl, viewer base); SW court -1.9, S/E grade -0.3, N +2.8")


if __name__ == "__main__":
    main()
