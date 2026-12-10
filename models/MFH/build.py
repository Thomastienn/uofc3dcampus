"""MFH (Murray Fraser Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
References: refpack/REFS.md, refs/SOURCES.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MFH/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MFH.blend, MFH.glb (hi), MFH_md.glb, MFH_lo.glb, meta.json, renders/.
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
LO_MERGE = {"cf_roof_white": "cf_precast_cream", "cf_concrete_grey": "cf_precast_cream",
            "cf_pavement": "cf_precast_cream", "cf_rooftop_mech": "cf_precast_cream",
            "cf_mullion_black": "cf_glass_green"}

# -------------------------------------------------------------------- BUILD ----
# z = 0: F01 floor at the E forecourt = viewer base for MFH (data/terrain.json -3.5 -> 1105.8 m asl),
# 0.15 m above the LiDAR datum. Roof levels [lidar]: 6.35 (F01 terraces), 10.75 (F02), 15.15 (F03),
# 19.55 (F04); penthouse 22.9. Floors [inferred from the roofs, 4.4 m storeys]: F02 6.0, F03 10.4, F04 14.8.
BASE = [-0.6, 6.0, 10.4, 14.8]   # wall bottom of F01 (below grade), F02, F03, F04
ROOF = [6.35, 10.75, 15.15, 19.55]
PAR = 0.65                       # parapet above each roof
PLAZA_Z = 3.7                    # E plaza deck over the F01 rooms [lidar 3.7-4.3]
BRICK, CREAM, GLASS = "cf_brick_buff", "cf_precast_cream", "cf_glass_green"
TAN = (0.93, 0.89, 0.84)         # F01 precast walls a shade darker than the piers [seen NE pano, Swann]

# Simplified plan outlines (column notches dropped; F02 without the pedway or the E-entrance notch).
F02 = [(-10.8, 13.8), (-14.3, 19.0), (-43.3, 2.6), (-29.3, -21.7), (-26.7, -26.2), (-20.1, -22.5),
       (-10.9, -27.8), (-11.0, -35.7), (22.75, -35.7), (22.75, -11.9), (16.1, -11.5), (16.2, 7.6),
       (10.5, 9.2), (6.0, 11.4), (1.9, 14.2), (-2.3, 18.4)]
F03 = [(-19.0, 8.9), (-22.5, 14.4), (-43.2, 2.6), (-26.7, -26.2), (-19.8, -22.6), (-10.9, -27.8),
       (-11.0, -35.7), (22.75, -35.7), (22.75, -11.9), (16.1, -11.5), (16.2, -2.0), (8.8, -0.2),
       (1.2, 3.3), (-5.5, 8.1), (-10.7, 13.6)]
# Pedway to Craigie Hall C, MFH half: same outline and levels as models/BR_CHC_MFH (which continues it SW).
PED = [(-27.5, -22.5), (-33.85, -25.45), (-32.05, -28.55), (-25.7, -25.6)]
PED_Z = (5.0, 6.0, 11.1)         # soffit, deck, roof as BR_CHC_MFH [roof: lidar 11.1, City 3D 1116.89 m asl]
# Rooms under the E plaza [plan F01]; W edges 0.3 m inside the MFH walls, N tip short of the PF link.
PLAZA = [(22.2, -21.9), (27.6, -22.0), (28.0, -23.4), (27.9, -7.8), (44.6, -1.8), (47.1, -8.8),
         (51.9, -4.5), (47.2, 0.7), (38.9, 15.0), (36.1, 20.0), (30.4, 17.8), (23.5, 16.4),
         (17.1, 16.7), (15.9, 17.0), (15.9, -12.2), (22.2, -12.2)]
# Ground (x, y, model z) just outside the walls [lidar DTM]; the plaza side uses PLAZA_Z.
GROUND = [(23, -36, 1.6), (23, -22, 0.0), (21, -12, 0.0), (11, 20, 0.0), (5, 25, 0.0), (2, 30, 1.4),
          (-1, 36, 2.5), (-18, 26, 2.5), (-38, 17, 2.3), (-34, 10, 2.6), (-43, 3, 2.2), (-28, -23, 0.6),
          (-26, -26, 0.4), (-10, -36, 1.3), (16, -36, 1.4)]
S_PIERS = [-17.0, -10.5, -4.0, 2.5, 9.0, 15.5]   # F01 colonnade piers on the S face (x) [plan notches, seen]
E_PIERS = [-29.6, -23.7]                         # same on the E face (y)
PH = (-23.0, 10.5, 5.0, 4.5, 29.5, 22.9)         # stair penthouse cx, cy, w, d, angle, top [lidar, Esri]
UNITS = [(-18, -6, 2.0, 2.0, 1.2), (1, -17, 2.0, 1.5, 1.0), (4, -7, 1.5, 1.5, 1.0), (19, -22, 2.5, 3.0, 1.2)]


# Entrances [OSM nodes near the footprint, tags in refpack/REFS.md; position [seen in OSM], look [inferred]: sv_E/sv_S/sv_L1/sv_NW checked Dec 2026, trees hide every door, none resolvable]: wall start -> (u0, u1, floor z,
# top above floor, ak.entrance kwargs). Positions snapped to the nearest wall [inferred look, no photo].
ENT = {
    (47.1, -8.8): (1.58, 3.88, 0.0, 3.0, dict(doors=2, head=2.4, opener=(1.2, 0.9))),     # plaza room E, wheelchair
    (22.2, -21.9): (3.7, 5.2, 0.0, 3.0, dict(doors=1, head=2.4, opener=(1.1, 0.9))),      # plaza room S, wheelchair
    (16.2, -11.5): (0.3, 1.64, 3.7, 2.3, dict(doors=1, head=2.0)),                      # plaza level 1, notch facet
    (-33.7, 9.7): (0.2, 1.5, 2.6, 2.4, dict(doors=1, head=2.1)),                        # NW arc facet, level unknown
}


def key(w):
    return round(w.a[0], 1), round(w.a[1], 1)


def holed(K, w, tag, mat, z0, z1, holes):
    """Wall quads over u 0..L with the entrance hole (u0, u1, zbottom, ztop) left empty."""
    (a, b, zb, zt), = holes
    w.quad(K, tag, mat, 0, a, z0, z1)
    w.quad(K, tag, mat, b, w.L, z0, z1)
    w.quad(K, tag, mat, a, b, z0, zb)
    if zt < z1:
        w.quad(K, tag, mat, a, b, zt, z1)


def entrance(K, w):
    u0, u1, z, h, kw = ENT[key(w)]
    ak.entrance(K, w, u0, u1, z=z, top=z + h, glass=GLASS, frame="cf_mullion_black", wall=CREAM,
                stone="cf_concrete_grey", **kw)


def ent_hole(w):
    u0, u1, z, h, _ = ENT[key(w)]
    return [(u0, u1, z, z + h)]


def ground(p):
    if 15.5 < p[0] < 24 and -12 < p[1] < 17.5:
        return PLAZA_Z
    return min(GROUND, key=lambda g: (g[0] - p[0]) ** 2 + (g[1] - p[1]) ** 2)[2]


def _seg_dist(p, a, b):
    ax, ay = b[0] - a[0], b[1] - a[1]
    t = max(0.0, min(1.0, ((p[0] - a[0]) * ax + (p[1] - a[1]) * ay) / (ax * ax + ay * ay)))
    return math.hypot(p[0] - a[0] - t * ax, p[1] - a[1] - t * ay)


def covered(w, upper, tol=0.7):
    """True if the wall runs along the next floor's outline (flush face, no parapet there)."""
    if upper is None:
        return False
    return all(min(_seg_dist(w.p(w.L * f, 0, 0)[:2], upper[i], upper[(i + 1) % len(upper)])
                   for i in range(len(upper))) <= tol for f in (0.2, 0.5, 0.8))


def windows(K, w, z0, z1, mat, ops, glass=GLASS, **kw):
    """ak.punched, but the lo stand-in is the plain wall plus one glass quad per opening 2 cm in front
    (the kit's lo_only band fills the whole row with glass)."""
    n0 = {k: len(v) for k, v in K.parts.items() if k[0] == "lo_only"}
    ak.punched(K, w, z0, z1, mat, ops, glass, **kw)
    for k in [k for k in K.parts if k[0] == "lo_only"]:
        del K.parts[k][n0.get(k, 0):]
        del K.cols[k][n0.get(k, 0):]
    w.quad(K, "lo_only", mat, 0, w.L, z0, z1)
    for o in ops:
        w.quad(K, "lo_only", o[4] if len(o) > 4 else glass, o[0], o[1], o[2], o[3], o=0.02)


def pairs(L, z0, z1, width=1.5, gap=0.4, pitch=6.2, margin=0.7):
    """Windows in pairs (two 2-pane windows, brick mullion between) [seen hero, SE pano]."""
    out = []
    for a, b in ak.spaced(L, 2 * width + gap, pitch, margin):
        out += [(a, a + width, z0, z1), (b - width, b, z0, z1)]
    return out


def terrace(w):
    """NE-facing terrace wall over the lecture theatres (mostly blank brick) [seen Swann, NE pano]."""
    return w.n[1] > 0.3 and max(w.a[1], w.p(w.L, 0, 0)[1]) < 13.5


def nw_face(w):
    return w.n[1] > 0.8 and w.n[0] < -0.4 and w.L > 15


def parapet_edge(K, ring, i, z_roof, top, t=0.3, lip=0.04):
    """Parapet inner face and cream coping on edge i of ring only (exposed roof edge)."""
    inner, outer = ak.offset_ring(ring, -t), ak.offset_ring(ring, lip)
    j = (i + 1) % len(ring)
    ak.Wall(inner[i], inner[j]).quad(K, "lo", BRICK if z_roof > 7 else CREAM, 0,
                                     math.dist(inner[i], inner[j]), z_roof, top, facing=-1)
    ak.Wall(outer[i], outer[j]).quad(K, "lo", CREAM, 0, math.dist(outer[i], outer[j]), top - 0.12, top)
    K.face("lo", CREAM, [(*outer[i], top), (*outer[j], top), (*inner[j], top), (*inner[i], top)], (0, 0, 1))
    K.face("lo", CREAM, [(*outer[i], top - 0.12), (*outer[j], top - 0.12), (*ring[j], top - 0.12),
                         (*ring[i], top - 0.12)], (0, 0, -1))


def pier_us(w):
    """Colonnade pier positions along an F01 wall of the S or E face."""
    if w.n[1] < -0.95:
        pts = [(x, w.a[1]) for x in S_PIERS]
    elif w.n[0] > 0.95:
        pts = [(w.a[0], y) for y in E_PIERS]
    else:
        return []
    us = [(p[0] - w.a[0]) * w.t[0] + (p[1] - w.a[1]) * w.t[1] for p in pts]
    return sorted(u for u in us if 0.8 < u < w.L - 0.8)


def f01_wall(K, w, z1, exposed):
    """Light precast base: piers on the S and E faces, big windows, cream band at the top [seen hero, Swann]."""
    g = max(ground(w.p(w.L / 2, 0, 0)), 0.0)
    us = pier_us(w)
    if us:                                       # glazing between the colonnade piers
        edges = [0.0] + us + [w.L]
        ops = [(a + 0.85, b - 0.85, g + 0.3, 5.5) for a, b in zip(edges, edges[1:]) if b - a > 3.0]
        mull = 1.3
    else:
        cols = ak.spaced(w.L, 3.0, 6.0, 1.0) or ([(0.5, min(w.L - 0.5, 3.5))] if w.L > 2.4 else [])
        ops = [(a, b, g + 0.4, 5.4) for a, b in cols] if 5.0 - g > 1.2 else []   # short arc facets: one each
        mull = 1.0
    with K.tinted(TAN):
        if key(w) in ENT:
            holed(K, w, "lo", CREAM, BASE[0], z1, ent_hole(w))
            entrance(K, w)
        else:
            windows(K, w, BASE[0], z1, CREAM, ops, mullion=mull)
    if us:
        ak.piers(K, w, us, 1.2, BASE[0], 5.9, 0.4, CREAM)
    for a, b, za, zb in ops:                     # transom
        w.box(K, "hi", "cf_mullion_black", a, b, za + 2.6, za + 2.68, -0.15, -0.09)
    if not exposed:
        ak.band(K, w, 5.95, 6.5, 0.1, CREAM, 0.0, w.L)   # cream string course under the brick


def upper_wall(K, w, k, z0, z1, idx):
    """Brick storey k (1 = F02) with punched windows."""
    zs, zh = z0 + 1.0, z0 + 3.0
    if terrace(w):
        sparse = k == 1 or (k == 2 and idx % 2) or w.L < 3.5     # F04 one per facet, F03 every other [seen NE pano]
        ops = [] if sparse else [(w.L / 2 - 0.75, w.L / 2 + 0.75, zs, zh)]
    elif nw_face(w):
        ops = [(w.L - 7.5, w.L - 5.0, zs, zh)]
    else:
        ops = pairs(w.L, zs, zh)
    windows(K, w, z0, z1, BRICK, ops, depth=0.18, mullion=0.75, sill=CREAM)


def floors(K):
    rings = [mk.ring(O["osm_footprint"]), mk.ring(F02), mk.ring(F03),
             mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])]
    # F02 starts at x -11 on the S face: move the OSM vertex there so the F01 parapet ends with it
    rings[0] = [(-11.0, -35.7) if (round(x, 1), round(y, 1)) == (-10.3, -35.7) else (x, y) for x, y in rings[0]]
    for k, ring in enumerate(rings):
        upper = rings[k + 1] if k < 3 else None
        top = ROOF[k] + PAR
        for i, w in enumerate(ak.walls(ring)):
            cov = covered(w, upper)
            z1 = BASE[k + 1] if cov else top
            if k == 0:
                f01_wall(K, w, z1, not cov)
            else:
                upper_wall(K, w, k, BASE[k], z1, i)
            if not cov:
                parapet_edge(K, ring, i, ROOF[k], top)
                if k:
                    ak.band(K, w, top - 0.7, top - 0.2, 0.03, CREAM, 0.0, w.L)   # cream cap band [seen Swann]
        K.poly("lo", "cf_roof_white", ring, ROOF[k])


def pedway(K):
    ped = mk.ring(PED)
    soffit, deck, roof = PED_Z
    for w in ak.walls(ped):
        if w.L < 5:
            continue                              # SW end (BR_CHC_MFH continues) and the NE end inside MFH
        w.quad(K, "lo", "cf_concrete_grey", 0, w.L, soffit, deck)
        ops = [(a, b, deck + 1.0, roof - 1.5) for a, b in ak.spaced(w.L, 1.8, 2.6, 0.5)]   # brick above and below [seen sv_nw4]
        windows(K, w, deck, roof, BRICK, ops, mullion=0.9)
    K.poly("lo", "cf_roof_white", ped, roof)
    K.poly("lo", "cf_concrete_grey", ped, soffit, up=False)


def plaza(K):
    ring, fp = mk.ring(PLAZA), mk.ring(O["osm_footprint"])
    for w in ak.walls(ring):
        if ak.inside(w.p(w.L / 2, 1.0, 0)[:2], fp):
            continue                              # edges against MFH
        if key(w) in ENT:
            holed(K, w, "lo", "cf_concrete_grey", BASE[0], PLAZA_Z, ent_hole(w))
            entrance(K, w)
        else:
            w.quad(K, "lo", "cf_concrete_grey", 0, w.L, BASE[0], PLAZA_Z)
        ak.railing(K, [w.p(0, -0.1, 0)[:2], w.p(w.L, -0.1, 0)[:2]], PLAZA_Z, "cf_mullion_black", post=2.0)
    K.poly("lo", "cf_pavement", ring, PLAZA_Z)
    ak.prism(K, ak.circle((32.0, 6.0), 3.0, 16), PLAZA_Z, PLAZA_Z + 0.5, "cf_concrete_grey", "cf_concrete_grey",
             tag="hi")                            # round planter [seen Esri]


def roof_parts(K):
    cx, cy, w, d, a, top = PH
    r = mk.rect(cx, cy, w, d, a)
    ak.prism(K, r, ROOF[3], top, BRICK)
    ak.parapet(K, r, top - 0.4, 0.4, BRICK, CREAM, "cf_roof_white", t=0.2)
    for x, y, w_, d_, h in UNITS:
        ak.prism(K, mk.rect(x, y, w_, d_, -30), ROOF[3], ROOF[3] + h, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")


def build():
    K = ak.Kit()
    K.tint[BRICK] = (1.0, 0.9, 0.95)             # salmon brick: buff tinted, red is too orange [seen NE/NW panos 1:0.78:0.63]
    K.tint[GLASS] = (0.7, 0.8, 0.8)              # dark teal glass [seen panos]
    K.tint["cf_roof_white"] = (0.82, 0.82, 0.8)  # light grey membrane [seen Esri]
    floors(K)
    pedway(K)
    plaza(K)
    roof_parts(K)
    return K


def _aerial_cam():
    """ref1_aerial (480 x 300, near-orthographic): fit, then pull in along the ray to 1500 m."""
    world = [(22, -36, 20.2), (22, -36, 1.5), (-43, 3, 20.2), (23, -12, 20.2), (-23, 14, 20.2)]
    px = [(282, 161), (283, 201), (122, 107), (280, 148), (152, 99)]
    f = mk.fit_camera(world, px, (480, 300), guess=((0, -1400, 520), (0, -10, 10), 370.0))
    tgt = (0.0, -10.0, 10.0)
    d = [a - b for a, b in zip(f["loc"], tgt)]
    dist = math.sqrt(sum(v * v for v in d))
    f["loc"] = [b + v * 1500 / dist for b, v in zip(tgt, d)]
    f["lens"] *= 1500 / dist
    return f


CAMERAS = {"ref1_aerial": (_aerial_cam(), (480, 300)),
           "ent_e": (((53.5, -13.5, 1.7), (48.8, -6.6, 1.6), 24.0), (1024, 640)),
           "ent_s": (((29.0, -31.0, 1.7), (26.0, -22.0, 1.6), 24.0), (1024, 640)),
           "ent_plaza": (((26.0, -4.0, 5.4), (16.2, -10.0, 5.0), 24.0), (1024, 640)),
           "ent_nw": (((-41.5, 5.3, 4.3), (-34.2, 9.4, 3.4), 24.0), (1024, 640))}
# View-only (renders/view_only/): UC Geospatial photo spheres in Google Maps (Jul/Sep 2026), 1280 x 800.
# Positions moved by eye from the reported pano lat/lon (off by 8-15 m against the model).
VIEWS = {
    "sv_ne3": ak.sv_cam(14.0, 40.0, 3.5, 215, 10, 75, (1280, 800)),
    "sv_nw4": ak.sv_cam(-61.0, 12.0, 4.7, 140, 10, 80, (1280, 800)),
    "sv_se2": ak.sv_cam(30.5, -41.9, 4.0, 320, 8, 80, (1280, 800)),
    "sv_E": ak.sv_cam(43.6, -30.0, 1.7, 12, 0, 80, (1280, 800)),   # pano 51.0768267,-114.1277004 (Sep 2026) E block from the plaza; pano position off 8-15 m, no match [inferred]
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.01, 0.0), 180.0), (700, 700)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Murray Fraser Hall", storeys=4,
                  notes="F01 precast base (with mezzanine) under three brick storeys stepping back to the NE")


if __name__ == "__main__":
    main()
