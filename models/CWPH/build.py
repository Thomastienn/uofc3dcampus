"""CWPH exterior on archkit (models/_tools/REMODEL.md). Remodel of the old modelkit build (git history).

Cal Wenzel Precision Health Building (formerly TRW), Foothills campus. 8-storey glass slab
(G1 + 01..07) on OSM way/487856209; long axis 63.3 deg from east (NNE), gently bowed W face.
Heights [lidar] NRCan HRDEM 2020: roof canopy top 33.1 m, rooftop boxes 36.7 m above the ground
datum (z = 0 here); the old build had 35.1 / 39.6 (guessed too high). Storey 3.94 m, G1 4.8 m [inferred].
Entrance: OSM node, entrance=main, door=hinged, wheelchair=yes, level 0, at x -13.6 y 5.7 (bend
between the two W segments; node id not looked up, offline). Position [seen: OSM]; look [inferred]
(no eye-level ref; uc_hero [seen] shows only colonnade/canopy): recessed glazed double door under the colonnade, small canopy, opener post.
Footprint: OSM ring minus the east link stub (the stub is half of the one-storey HRIC link).
Roof boxes: slab frame s along the E face (NNE), origin mid S end, read from the Esri aerial [sat].
Marks: [lidar] [seen] [sat] [plan] [inferred], details in refpack/REFS.md.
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
REFS = 2                         # committable reference photos in refs/
VIEWS = {}


# ref1: Qyd, Foothills from Cougar Ridge (~5 km due W), crop 760x330. W face corners only
# (coplanar), so the fit starts from a guess; the far view is near-orthographic, so the fitted
# camera is pulled in to 1.5 km (lens scaled to match) to stay inside the render clip range.
def _far_fit(world, px, size, guess, dist=1500.0):
    import numpy as np
    f = mk.fit_camera(world, px, size, guess=guess)
    loc, tgt = np.array(f["loc"]), np.array(f["target"])
    fwd = (tgt - loc) / np.linalg.norm(tgt - loc)
    c = np.mean(np.asarray(world, float), 0)
    d0 = float((c - loc) @ fwd)
    f["loc"] = (loc + fwd * (d0 - dist)).tolist()
    f["target"] = (np.array(f["loc"]) + fwd * 50).tolist()
    f["lens"] *= dist / d0
    return f


CAMERAS = {
    "ref1_qyd": (_far_fit(
        [(7.3, 41.0, 32.4), (7.3, 41.0, 0.0), (-29.7, -32.8, 32.4), (-29.7, -32.8, 0.0)],
        [(120, 153), (120, 290), (437, 146), (437, 289)], (760, 330),
        guess=((-5000.0, 175.0, 150.0), (0.0, 0.0, 15.0), 300.0)), (760, 330)),
}
LO_MERGE = {"cf_mullion_silver": "cf_glass_green", "cf_metal_silver": "cf_trim_white",
            "cf_trim_dark": "cf_glass_green"}

# -------------------------------------------------------------------- BUILD ----
G1 = 4.8                         # ground colonnade storey [inferred]
N_UP = 7
Z_ROOF = 32.4                    # underside of roof canopy [lidar: top 33.1 minus slab]
STOREY = (Z_ROOF - G1) / N_UP    # 3.94 [inferred from lidar top and 8 bands]
CANOPY, OVER = 0.7, 1.2          # roof slab thickness and overhang [seen ref2]
PH = 3.6                         # rooftop boxes above the canopy top [lidar 36.7]
HEIGHT = Z_ROOF + CANOPY + PH

FP = [(14.1, -5.5), (30.5, 28.1), (18.5, 34.0), (7.3, 41.0), (2.4, 33.1), (1.3, 34.0),
      (-5.8, 20.8), (-11.4, 10.2), (-13.6, 5.7), (-17.4, -2.2), (-23.6, -16.1), (-29.7, -32.8),
      (-16.1, -37.7), (-15.5, -36.2), (-4.1, -42.0), (12.6, -8.8)]
# Half of the one-storey glazed link east to HRIC: OSM stub cut at its midpoint [plan].
LINK = [(10.34, -7.73), (18.65, -11.65), (19.95, -8.35), (11.84, -4.43)]
RECESS = (19.0, 52.0)            # level-02 recess, metres along the W face from SW [seen]
RECESS_D = 1.5
SOLID_FROM = [(30.5, 28.1), (-15.5, -36.2)]   # east half of each end: white panel [seen S; N inferred]
INSET = 2.5                      # G1 glazing set back behind the colonnade [seen W, S]
ENT_WALL, ENT = 8, (0.5, 4.5)    # FP edge 8 (starts at the OSM node), entrance span u0..u1
GLASS, MUL, WHITE = "cf_glass_green", "cf_mullion_silver", "cf_trim_white"

# Roof boxes: bar on the east half with a wider middle.
S0, AX, AC, ANG = (-16.9, -37.4), (0.449, 0.893), (0.893, -0.449), 63.3


def box_st(s0, s1, t0, t1):
    s, t = (s0 + s1) / 2, (t0 + t1) / 2
    return mk.rect(S0[0] + s * AX[0] + t * AC[0], S0[1] + s * AX[1] + t * AC[1], s1 - s0, t1 - t0, ANG)


PENTHOUSES = [box_st(10, 36, 1, 11), box_st(36, 46, -4, 12), box_st(46, 72, 1, 11)]


_V = ak.walls(mk.offset_ring(mk.ring(FP), -INSET))[ENT_WALL]
CAMERAS["ent_W"] = (((*_V.p(2.5 + 2.0, 12.0, 1.7)[:2], 1.7), (*_V.p(2.5, 0, 0)[:2], 1.6), 24.0), (1024, 640))


def face_of(w):
    nx, ny = w.n
    return "W" if nx < -0.75 else "E" if nx > 0.75 else "N" if ny > 0 else "S"


def horiz(K, w, r0, r1, z, up):
    pts = [(*w.p(r0, 0, 0)[:2], z), (*w.p(r1, 0, 0)[:2], z), (*w.p(r1, -RECESS_D, 0)[:2], z),
           (*w.p(r0, -RECESS_D, 0)[:2], z)]
    K.face("md", WHITE, pts, (0, 0, up))


def upper(K, w, f, s_acc, floors):
    """Levels 01-07 of one outer wall: green curtain wall, white panel on the east half of the ends."""
    zb, zt = floors[0], floors[-1]
    if f in ("N", "S") and min(math.dist(w.a, q) for q in SOLID_FROM) < 0.1:
        w.quad(K, "lo", WHITE, 0, w.L, zb, zt)
        w.box(K, "md", "cf_metal_silver", 0.5, 0.9, zb + 0.01, zt - 0.01, 0, 0.05)     # vertical slot
        return
    r0, r1 = (max(RECESS[0] - s_acc, 0.0), min(RECESS[1] - s_acc, w.L)) if f == "W" else (0, 0)
    z1, z2 = floors[1], floors[2]                                # level 02
    if r1 - r0 < 0.5:
        ak.curtain(K, w, zb, zt, GLASS, MUL, mullion=1.8, transoms=floors[1:-1])
    else:
        ak.curtain(K, w, zb, z1, GLASS, MUL, mullion=1.8)
        ak.curtain(K, w, z2, zt, GLASS, MUL, mullion=1.8, transoms=floors[3:-1])
        for a, b in ((0, r0), (r1, w.L)):
            if b - a > 0.05:
                ak.curtain(K, w, z1, z2, GLASS, MUL, a, b, mullion=1.8)
        ak.curtain(K, ak.Wall(w.p(r0, -RECESS_D, 0), w.p(r1, -RECESS_D, 0)), z1, z2, GLASS, MUL, mullion=1.8)
        horiz(K, w, r0, r1, z2, -1)
        horiz(K, w, r0, r1, z1, 1)
        for u, o, t in ((r0, 0, w.t), (r1, 0, (-w.t[0], -w.t[1]))):
            if u > 0.01 and u < w.L - 0.01:
                (ax, ay), (bx, by) = w.p(u, 0, 0)[:2], w.p(u, -RECESS_D, 0)[:2]
                K.face("md", WHITE, [(ax, ay, z1), (bx, by, z1), (bx, by, z2), (ax, ay, z2)], (*t, 0))
        n = max(1, round((r1 - r0) / 8.4))
        for i in range(n + 1):
            u = r0 + 0.4 + (r1 - r0 - 0.8) * i / n
            ak.cylinder(K, w.p(u, -0.5, 0)[:2], 0.28, z1 + 0.02, z2 - 0.02, WHITE, n=8, tag="md")   # round [seen uc_hero]
    for z in floors[1:-1]:                                       # light cap at every floor line [seen]
        w.box(K, "md", "cf_metal_silver", 0, w.L, z - 0.15, z + 0.3, 0.0, 0.05)


def entrance(K, w):
    """Main entrance, OSM entrance=main (hinged, wheelchair) on the inset G1 glazing of the W bend [inferred look]."""
    ak.entrance(K, w, ENT[0], ENT[1], z=0.0, doors=2, leaf=1.0, head=2.4, top=3.2, recess=0.4,
                glass=GLASS, frame=MUL, wall=WHITE, stone=WHITE,
                canopy=dict(out=2.3, z=3.6, fascia=0.3, u=(ENT[0] - 0.3, ENT[1] + 0.3), mat=WHITE),
                opener=(ENT[1] + 0.3, 1.0))


def build():
    K = ak.Kit()
    K.tint[GLASS] = (0.8, 0.9, 0.95)                             # pull toward teal [seen]
    fp = mk.ring(FP)
    inner = mk.offset_ring(fp, -INSET)
    floors = [G1 + i * STOREY for i in range(N_UP + 1)]
    s_acc = 0.0
    for i, (w, v) in enumerate(zip(ak.walls(fp), ak.walls(inner))):
        f = face_of(w)
        # G1: glazing behind a colonnade of round white columns [seen uc_hero W, S; inferred N, E]
        if i == ENT_WALL:
            ak.curtain(K, v, 0, G1, GLASS, MUL, 0, ENT[0], mullion=2.0)
            ak.curtain(K, v, 0, G1, GLASS, MUL, ENT[1], v.L, mullion=2.0)
            ak.curtain(K, v, 3.2, G1, GLASS, MUL, ENT[0], ENT[1], mullion=2.0)
            entrance(K, v)
        else:
            ak.curtain(K, v, 0, G1, GLASS, MUL, mullion=2.0)
        if w.L > 6:
            n = max(1, round((w.L - 1.0) / 8.4))
            for k in range(n + 1):
                u = 0.5 + (w.L - 1.0) * k / n
                ak.cylinder(K, w.p(u, -0.5, 0)[:2], 0.28, 0.0, G1 - 0.1, WHITE, n=8, tag="md")   # round [seen uc_hero]
        K.face("md", WHITE, [(*w.p(0, 0, 0)[:2], G1), (*w.p(w.L, 0, 0)[:2], G1),
                             (*v.p(v.L, 0, 0)[:2], G1), (*v.p(0, 0, 0)[:2], G1)], (0, 0, -1))
        upper(K, w, f, s_acc, floors)
        if f == "W":
            s_acc += w.L
    # roof canopy: thin white slab overhanging all round, dark soffit [seen ref2]
    ak.slab(K, mk.offset_ring(fp, OVER), Z_ROOF, Z_ROOF + CANOPY, WHITE, "cf_trim_dark")
    K.poly("lo", "cf_rooftop_mech", fp, Z_ROOF + CANOPY + 0.01)
    with K.tinted((0.86, 0.87, 0.88)):
        for pr in PENTHOUSES:
            ak.prism(K, mk.ring(pr), Z_ROOF + CANOPY, Z_ROOF + CANOPY + PH, "cf_metal_silver", "cf_rooftop_mech")
    ak.prism(K, mk.ring(LINK), 0.0, 4.5, GLASS, "cf_rooftop_mech")   # glazed link [inferred materials]
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Cal Wenzel Precision Health Building", storeys="G1+7")


if __name__ == "__main__":
    main()
