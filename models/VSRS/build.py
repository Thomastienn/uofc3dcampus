"""VSRS (Veterinary Science Research Station, Spy Hill campus, 11481 85 St NW) on archkit
(models/_tools/REMODEL.md). One storey, white ribbed-metal rotunda, tan ribbed-metal wings, low-pitch grey metal gables over the
west and north wings, a low conical roof over the SE rotunda (entrance), and a red barn-style monitor
(F02 room 201V) running diagonally over the wing junction. Facts and tags: refpack/REFS.md.

Run inside Blender: import runpy; meta = runpy.run_path("/abs/models/VSRS/build.py")["main"]()
Env overrides: MK_CODE, MK_OUT, MK_OUTLINES. OSM way/307470166 (ODbL).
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
REFS = 0                         # no committable photo exists (refs/SOURCES.md)
LO_MERGE = {"cf_concrete_grey": "cf_metal_white", "cf_metal_silver": "cf_roof_grey", "cf_glass_dark": "cf_roof_grey"}

# -------------------------------------------------------------------- BUILD ----
EAVE = 4.3          # wall top [seen] entrance photo, 2.3 m storefront scale, camera 1.5 m
RIDGE = 7.2         # wing ridges [seen] shadow in Bing aerial (6.2-8.0 m)
BARN_EAVE, BARN_RIDGE = 8.45, 11.2   # red monitor [seen] full-res hero photo (10.4 m width scale)
CUP_EAVE, CUP_RIDGE, CUP_HW = 11.1, 11.9, 1.45   # ridge cupola [seen] photo + aerials
HEIGHT = CUP_RIDGE
ROT = math.radians(-4.2)         # wing grid vs model frame (OSM edges, aerials)
WALL, ROOF, MET, GREY, GLASS = "cf_metal_white", "cf_roof_grey", "cf_metal_silver", "cf_concrete_grey", "cf_glass_dark"
RED = (0.80, 0.17, 0.15)
TAN = (0.70, 0.66, 0.54)         # wings: tan ribbed metal [seen sv Jul 2026 rot_S, rot_E, westwing_S/W]; N wing [inferred]
RUST, SALMON = (0.50, 0.22, 0.18), (0.70, 0.40, 0.35)   # door frames and leaves [seen sv Jul 2026 door_close, rot_E]
TAN_EDGES = {0, 1, 2, 3, 4, *range(14, 28)}              # OSM ring edges; 5-13 rotunda arc stays white [seen]
# Service doors per ring edge: (u, steps?) [seen sv Jul 2026]: 4 on W wing S face (u inferred +-3 m from
# pano ~20 deg), 1 on rotunda E facet at the seam, 1 on E wing E face with steel steps, 1 at W gable end.
DOORS = {4: [7.0, 8.8, 10.6, 14.0], 13: [3.1], 14: [5.6], 27: [5.0]}
NO_WIN = {0, 1, 2, 3, 4, 13, 14, 27}                     # no windows seen on these faces
ROOF_T, CONE_T = (0.7, 0.71, 0.72), (0.6, 0.61, 0.63)   # cone: dark in photo, light in aerials, so mid
GREY_T = (0.92, 0.92, 0.91)
DOOR = (16.55, -22.7)            # entrance facet midpoint (OSM edge 19.1,-20.46 -> 13.96,-24.92)
ENT = 1.45                       # entrance half width: red storefront 2.9 m [seen]


def to_model(x, y):
    c, s = math.cos(ROT), math.sin(ROT)
    return (c * x - s * y, s * x + c * y)


def gable(K, x0, x1, y0, y1, axis, r, ze, zr, ends=(True, True), rot=to_model, mat=ROOF, tint=ROOF_T):
    """Gable roof over a local rect; axis 'x' = ridge along x at y=r, 'y' = along y at x=r."""
    if axis == "x":
        P, (u0, u1, v0, v1) = (lambda u, v: rot(u, v)), (x0, x1, y0, y1)
    else:
        P, (u0, u1, v0, v1) = (lambda u, v: rot(v, u)), (y0, y1, x0, x1)
    Z = lambda p, z: (*p, z)  # noqa: E731
    with K.tinted(tint):
        K.face("lo", mat, [Z(P(u0, v0), ze), Z(P(u1, v0), ze), Z(P(u1, r), zr), Z(P(u0, r), zr)], (0, 0, 1))
        K.face("lo", mat, [Z(P(u1, v1), ze), Z(P(u0, v1), ze), Z(P(u0, r), zr), Z(P(u1, r), zr)], (0, 0, 1))
    for u, d, on in ((u0, -1, ends[0]), (u1, 1, ends[1])):
        if on:
            c, m = P(u, r), P(u + d, r)
            with K.tinted(TAN):                                 # wing gable ends tan [seen W end]
                K.face("lo", WALL, [Z(P(u, v0), ze), Z(P(u, v1), ze), Z(c, zr)], (m[0] - c[0], m[1] - c[1], 0))


def window(K, w, u):
    """1.2 m punched window with grey surround [seen rotunda photo; other walls inferred]."""
    ak.punched(K, w, 1.1, 2.3, WALL, [(u - 0.6, u + 0.6, 1.1, 2.3)], GLASS, depth=0.1, u0=u - 0.6, u1=u + 0.6)
    with K.tinted(GREY_T):
        for a, b, z0, z1 in ((u - 0.8, u - 0.6, 0.9, 2.5), (u + 0.6, u + 0.8, 0.9, 2.5),
                             (u - 0.6, u + 0.6, 0.9, 1.1), (u - 0.6, u + 0.6, 2.3, 2.5)):
            w.box(K, "md", GREY, a, b, z0, z1, 0, 0.03)


def service_door(K, w, u, steps=False):
    """Single rust-red steel door [seen sv Jul 2026]; steps = steel stairs and rail (E wing)."""
    z = 0.6 if steps else 0.0
    ak.entrance(K, w, u - 0.6, u + 0.6, z=z, doors=1, leaf=0.9, head=2.1 + z, top=2.2 + z, recess=0.1,
                glass=("cf_metal_white", SALMON), frame=("cf_metal_white", RUST), wall=("cf_metal_white", TAN),
                stone=("cf_metal_silver", (0.5, 0.5, 0.5)),
                steps=dict(ground=0.0, n=3, landing=0.9, run=0.28, u=(u - 0.6, u + 0.6), rails=[u - 0.55, u + 0.55])
                if steps else None)


def facade(K, w, i, is_door):
    if is_door:
        m = w.L / 2
        a, b = m - ENT, m + ENT
        ak.punched(K, w, 0, EAVE, WALL, [], GLASS, u0=0, u1=m - 2.2)
        ak.punched(K, w, 0, EAVE, WALL, [], GLASS, u0=m + 2.2, u1=w.L)
        w.quad(K, "lo", WALL, m - 2.2, a, 0, EAVE)
        w.quad(K, "lo", WALL, b, m + 2.2, 0, EAVE)
        w.quad(K, "lo", WALL, a, b, 2.3, EAVE)
        with K.tinted(GREY_T):                                  # grey surround 4.4 x 2.55 m, cap [seen]
            w.box(K, "md", GREY, m - 2.2, a, 0, 2.55, 0.0, 0.04)
            w.box(K, "md", GREY, b, m + 2.2, 0, 2.55, 0.0, 0.04)
            w.box(K, "md", GREY, a, b, 2.3, 2.55, 0.0, 0.04)
            w.box(K, "hi", GREY, m - 2.3, m + 2.3, 2.55, 2.75, 0, 0.35)
            w.box(K, "hi", GREY, m - 2.0, m + 2.0, 0.0, 0.04, 0.04, 3.0)   # concrete apron, no steps [seen]
        # one rust-framed leaf with sidelights and dark transom [seen sv door_close]
        ak.entrance(K, w, a, b, z=0.0, doors=1, leaf=1.0, head=2.1, top=2.3, recess=0.35, glass=GLASS,
                    frame=("cf_metal_white", RUST), wall=("cf_concrete_grey", GREY_T), stone=GREY)
        with K.tinted(SALMON):                                  # solid salmon leaf with a small window
            w.box(K, "hi", WALL, m - 0.46, m + 0.46, 0.04, 2.08, -0.34, -0.30)
        with K.tinted((0.1, 0.12, 0.14)):
            w.box(K, "hi", GLASS, m - 0.18, m + 0.18, 1.25, 1.85, -0.30, -0.285)
            w.box(K, "hi", GLASS, m - 0.6, m + 0.6, 0.04, 0.06, 0.1, 0.9)   # doormat [seen]
        return
    tan = i in TAN_EDGES
    if 5 <= i <= 13:                                            # rotunda fascia [seen]
        ak.band(K, w, EAVE - 0.3, EAVE + 0.05, 0.06, WALL)
    holes = [(u - 0.6, u + 0.6, 0.6 if i == 14 else 0.0, 2.2 + (0.6 if i == 14 else 0.0)) for u in DOORS.get(i, [])]
    roll = (1.4, 3.7)                                           # roll-up dock door in a dark recess [seen rot_E]
    with K.tinted(TAN if tan else (1, 1, 1)):
        prev = 0.0
        for u0, u1, z0, zt in sorted(holes + ([(*roll, 0.0, 2.6)] if i == 14 else []), key=lambda h: h[0]):
            w.quad(K, "lo", WALL, prev, u0, 0, EAVE)
            w.quad(K, "lo", WALL, u0, u1, zt, EAVE)
            if z0:
                w.quad(K, "lo", WALL, u0, u1, 0, z0)
            prev = u1
        if i == 14:
            with K.tinted((0.12, 0.12, 0.13)):
                w.box(K, "md", WALL, roll[0], roll[1], 0, 2.6, -0.3, -0.25)
            w.box(K, "md", WALL, roll[0] + 0.1, roll[1] - 0.1, 0.1, 2.5, -0.2, -0.15)
        if (w.L >= 5.0 or 5 <= i <= 12) and i not in NO_WIN:
            for k in range(n := max(1, int(w.L // 9))):
                window(K, w, w.L * (k + 0.5) / n)
        w.quad(K, "lo", WALL, prev, w.L, 0, EAVE)
    for u in DOORS.get(i, []):
        service_door(K, w, u, steps=i == 14)


def monitor(K):
    nw0, nw1, se0, se1 = (-19.0, 12.2), (-11.1, 18.9), (-0.8, -9.1), (7.2, -2.4)
    ax = math.atan2(se0[1] - nw0[1], se0[0] - nw0[0])
    o = ((nw0[0] + nw1[0]) / 2, (nw0[1] + nw1[1]) / 2)
    ln = math.dist(o, ((se0[0] + se1[0]) / 2, (se0[1] + se1[1]) / 2))
    hw = math.dist(nw0, nw1) / 2

    def brot(u, v):
        return (o[0] + u * math.cos(ax) - v * math.sin(ax), o[1] + u * math.sin(ax) + v * math.cos(ax))

    def box(c0, c1, hw_, z0, z1, roof_z):
        with K.tinted(RED):
            ak.prism(K, [brot(c0, -hw_), brot(c1, -hw_), brot(c1, hw_), brot(c0, hw_)], z0, z1, WALL)
            for u, d in ((c0, -1), (c1, 1)):                    # red gable-end triangles
                c, m = brot(u, 0), brot(u + d, 0)
                K.face("lo", WALL, [(*brot(u, -hw_), z1), (*brot(u, hw_), z1), (*c, roof_z)],
                       (m[0] - c[0], m[1] - c[1], 0))
        gable(K, c0 - 0.3, c1 + 0.3, -hw_ - 0.3, hw_ + 0.3, "x", 0, z1 - 0.1, roof_z, ends=(False, False),
              rot=brot, mat=MET, tint=(1, 1, 1))

    box(0, ln, hw, 5.0, BARN_EAVE, BARN_RIDGE)
    gv = ak.Wall(brot(ln, -hw), brot(ln, hw))                    # SE gable louvres [seen]
    for a, b, z0, z1 in ((hw - 0.88, hw + 0.88, 7.2, 8.3), (hw - 0.33, hw + 0.33, 9.25, 10.3)):
        gv.box(K, "md", "cf_ribbed_dark", a, b, z0, z1, 0, 0.04)
    box(2.5, ln - 1.0, CUP_HW, 10.3, CUP_EAVE, CUP_RIDGE)        # ridge cupola [seen SE end + aerials]


def build():
    K = ak.Kit()
    ring = mk.ring(O["osm_footprint"])
    for i, w in enumerate(ak.walls(ring)):
        facade(K, w, i, math.dist(w.p(w.L / 2, 0, 0)[:2], DOOR) < 1.0)
    K.poly("lo", ROOF, ring, EAVE)                              # flat fill under the gables
    # West wing: ridge E-W; east end runs into the monitor / rotunda.
    gable(K, -55.7, -4.0, -20.8, 10.9, "x", -3.9, EAVE, RIDGE, ends=(True, False))
    # North wing: ridge N-S; one ridge line at local x -0.2 over both parts (aerial).
    gable(K, -14.7, 16.8, -4.8, 31.3, "y", -0.2, EAVE, RIDGE, ends=(False, False))
    gable(K, -15.4, 12.5, 31.3, 52.1, "y", -0.2, EAVE, RIDGE, ends=(False, True))
    # East cross gable, steep [seen aerial valleys], drawn on model axes as in OSM.
    gable(K, 4.0, 24.6, 8.5, 14.5, "x", 11.5, EAVE, 6.4, ends=(False, True), rot=lambda u, v: (u, v))
    # Rotunda: low 24-facet cone, apex = circle fit of the OSM arc.
    cx, cy, R, n = 6.97, -12.29, 14.6, 24
    apex = (cx, cy, EAVE + R * 0.12)                            # photo: apex ~6.05 m
    with K.tinted(CONE_T):
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            K.face("lo", ROOF, [(cx + R * math.cos(a0), cy + R * math.sin(a0), EAVE - 0.05),
                                (cx + R * math.cos(a1), cy + R * math.sin(a1), EAVE - 0.05), apex], (0, 0, 1))
    monitor(K)
    return K


def _cams():
    w = next(w for w in ak.walls(mk.ring(O["osm_footprint"])) if math.dist(w.p(w.L / 2, 0, 0)[:2], DOOR) < 1.0)
    m = w.L / 2
    return {"ent_se": ((w.p(m + 1.5, 11.0, 1.7), w.p(m, 0, 1.6), 24.0), (1024, 640))}


CAMERAS = _cams()
# view-only: hero photo camera (UCalgary), Bing z20 top-down
PANO = (24.12, -35.23, 2.0)      # SV photo sphere SE of the entrance (51.1579557,-114.2143466), eye ~2 m
VIEWS = {"vo_sv_door": ((*ak.sv_cam(*PANO, 330, 0, 45, (1024, 462))[0],), (1024, 462)),
         "vo_sv_ent": ((*ak.sv_cam(*PANO, 330, 0, 80, (1024, 462))[0],), (1024, 462)),
         "vo1_hero": (((36.8, -46.2, 1.6), (16.55, -22.7, 6.2), 28.0), (768, 432)),
         "vo_b20": (((-14.3, 8.899, 1000.0), (-14.3, 8.9, 0.0), 375.4), (512, 640))}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  osm="way/307470166", storeys=1)


if __name__ == "__main__":
    main()
