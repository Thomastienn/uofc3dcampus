"""MF (Materials Handling) gable metal shed with roof plant, on archkit. Sources: refpack/REFS.md.

Frame: z = 0 floor; x/y origin = centre of the OSM way/652311075 ring (not geo-registered: floor-plan placement).
Shell 23.1 x 22.6 m [plan, agrees with the aerial roof], shifted CX east of the OSM centre because
the aerial roof / LiDAR plant sit about 2 m east of the way [sat, lidar]. Eave 4.1, ridge 5.25 m
[seen +-0.5, lidar 4.0-4.7 / 5.3]. Ridge north-south, so gables face N and S.
Remodel 2026-12-21, from Street View N (Jun 2024) and S (May 2023) and the City aerial of Sep 2026: tan sheet with
0.305 m ribs, dark flashing along the roof edges, light grey ribbed roof, plant and stacks at their real places.
Entrances, both on the west wall [inferred]: a single door into vestibule 100Z of the floor plan (the app's entrance,
data/entrances.json), and an overhead door where the aerial shows a truck backed against the wall. The north
face has no door in the 2024 photo; it looks on a fenced strip of grass. OSM has no entrance node.
Run: runpy.run_path('/abs/models/MF/build.py')['main']()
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
REFS = 0                         # no committable photos

# -------------------------------------------------------------------- BUILD ----
W, D, CX = 23.1, 22.6, 2.4
EAVE, RIDGE, RIB = 4.1, 5.25, 0.305      # rib pitch: 0.308 m measured in the S photo
MAT = "cf_trim_white"            # painted steel sheet: one untextured material, a K.tinted colour per part, real ribs in hi
SIDING = (0.84, 0.79, 0.61)      # cream-tan [seen sv S 2023-05, sunlit #BDAE84]
TRIM = (0.36, 0.34, 0.28)        # flashing [seen sv S 2023-05, sv N 2024-06]
ROOF = (0.77, 0.77, 0.72)        # [seen aerial 2026-09, #BCBCB0]
CAP = (0.72, 0.72, 0.68)
WALK = (0.62, 0.62, 0.59)
PLANT, TANBOX, STEEL = (0.90, 0.91, 0.90), (0.80, 0.77, 0.67), (0.80, 0.79, 0.74)
DARK, WHITE = (0.24, 0.25, 0.26), (0.93, 0.93, 0.92)
# round pipes (x, y, r, top) relative to the shell centre [seen: position aerial 2026-09, height sv N 2024-06]
STACKS = ((3.75, 4.6, 0.22, 8.3), (1.5, -2.5, 0.2, 8.3), (1.5, -5.8, 0.24, 8.3), (1.5, -9.0, 0.11, 8.0))
MASTS = ((1.5, 3.4, 0.06, 8.4), (8.3, 10.3, 0.07, 5.7))
# west wall, u from the NW corner (y = 11.3 - u)
DOOR = (11.4, 12.6, 0.0, 2.3)            # y -0.7: vestibule 100Z [plan]
DOCK = (8.2, 10.9, 0.0, 3.1)             # y 1.75: truck at the wall [aerial 2026-09]; height [inferred]

WS = ak.walls([(CX - W / 2, -D / 2), (CX + W / 2, -D / 2), (CX + W / 2, D / 2), (CX - W / 2, D / 2)])   # S, E, N, W
CAMERAS = {
    "overview": (((-34.0, 40.0, 27.0), (2.4, 0.0, 2.0), 62.0), (640, 480)),       # NW: doors and roof plant
    "ent_west": ((WS[3].p(9.0, 13.0, 1.7), WS[3].p(10.6, 0, 1.9), 24.0), (1024, 640)),
}
VIEWS = {   # Street View poses (view-only); eye heights from the ridge and eave lines in the photos
    "sv_gpu_n": ak.sv_cam(21.2, 109.5, 4.95, 191, 0, 20, (1463, 674)),    # pano A9sjjczHvqE7KHnRdNqIoQ, Jun 2024
    "sv_s": ak.sv_cam(-3.9, -88.3, 3.0, 3, 0, 15, (1463, 674)),           # pano WUeIcjq4mZfChKaa7MqdGw, May 2023
    "top": (((2.4, -0.01, 400.0), (2.4, 0.0, 0.0), 500.0), (900, 900)),   # against the City aerial
}


def roof_z(x):                   # roof height at model x
    return RIDGE - (RIDGE - EAVE) * abs(x - CX) / (W / 2)


def rib(K, a, b, side, out, hw=0.045, h=0.035):
    """V-shaped rib from 3D point a to b: base half-width hw along `side`, crest h along `out` (hi)."""
    at = lambda p, s, o: tuple(p[i] + s * side[i] + o * out[i] for i in range(3))
    for s in (-hw, hw):
        K.face("hi", MAT, [at(a, s, 0), at(b, s, 0), at(b, 0, h), at(a, 0, h)], out)


def clad(K, w, top, holes=(), cuts=(), colour=lambda u: SIDING):
    """Ribbed wall up to top(u), straight between 0, L/2 and L. holes: (u0, u1, z0, z1); the colour changes only at `cuts`."""
    us = sorted({0.0, w.L / 2, w.L, *cuts, *(u for h in holes for u in h[:2])})
    for a, b in zip(us, us[1:]):
        m = (a + b) / 2
        spans, z = [], 0.0
        for h in (h for h in holes if h[0] < m < h[1]):
            spans, z = [(z, h[2])] if h[2] > z else [], h[3]
        with K.tinted(colour(m)):
            for z0, z1 in spans:
                w.quad(K, "lo", MAT, a, b, z0, z1)
            K.face("lo", MAT, [w.p(a, 0, z), w.p(b, 0, z), w.p(b, 0, top(b)), w.p(a, 0, top(a))], (*w.n, 0))
    for k in range(int(w.L / RIB)):
        u = (k + 0.5) * RIB
        z = max([h[3] for h in holes if h[0] - 0.05 < u < h[1] + 0.05], default=0.0)
        with K.tinted(colour(u)):
            rib(K, w.p(u, 0, z), w.p(u, 0, top(u)), (*w.t, 0), (*w.n, 0))


def trim(K, w, top, tag="lo"):
    """Dark flashing under the roof edge: follows the gable slope, or runs level along an eave."""
    p, h, o = w.p, 0.2, 0.06
    with K.tinted(TRIM):
        for a, b in ((-o, w.L / 2), (w.L / 2, w.L + o)):
            za, zb = top(a) + 0.02, top(b) + 0.02
            K.face(tag, MAT, [p(a, o, za - h), p(b, o, zb - h), p(b, o, zb), p(a, o, za)], (*w.n, 0))
            K.face("md", MAT, [p(a, 0, za), p(b, 0, zb), p(b, o, zb), p(a, o, za)], (0, 0, 1))
            K.face("md", MAT, [p(a, 0, za - h), p(b, 0, zb - h), p(b, o, zb - h), p(a, o, za - h)], (0, 0, -1))


def overhead(K, w, hole, side):
    """White overhead door 0.1 m behind the wall, returns in `side`; panel joints every 0.6 m [inferred]."""
    a, b, z0, z1 = hole
    p, d = w.p, -0.1
    with K.tinted(WHITE):
        w.quad(K, "lo", MAT, a, b, z0, z1, d)
    with K.tinted((0.72, 0.73, 0.73)):
        for k in range(1, int((z1 - z0) / 0.6) + 1):
            w.quad(K, "hi", MAT, a, b, z0 + 0.6 * k - 0.02, z0 + 0.6 * k + 0.02, d + 0.01)
    with K.tinted(side):
        K.face("lo", MAT, [p(a, d, z1), p(b, d, z1), p(b, 0, z1), p(a, 0, z1)], (0, 0, -1))
        for u, s in ((a, 1), (b, -1)):
            K.face("lo", MAT, [p(u, d, z0), p(u, 0, z0), p(u, 0, z1), p(u, d, z1)], [s * c for c in (*w.t, 0)])


def on_roof(K, tag, x0, x1, y0, y1, dz):
    """Sheet parallel to the roof, dz above it; x0..x1 stays on one slope."""
    K.face(tag, MAT, [(x, y, roof_z(x) + dz) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], (0, 0, 1))


def roof(K, x0, x1, y0, y1):
    """Two slopes with ribs running down them, and the slightly darker ridge cap."""
    xm, up = (x0 + x1) / 2, (0, 0, 1)
    for a, b in ((x0, xm), (xm, x1)):
        with K.tinted(ROOF):
            on_roof(K, "lo", a, b, y0, y1, 0)
            for k in range(int((y1 - y0) / (2 * RIB))):
                y = y0 + (2 * k + 1) * RIB
                rib(K, (a, y, roof_z(a)), (b, y, roof_z(b)), (0, 1, 0), up)
    with K.tinted(CAP):
        for a, b in ((xm - 0.5, xm), (xm, xm + 0.5)):
            on_roof(K, "md", a, b, y0, y1, 0.045)


def block(K, tag, x0, x1, y0, y1, top, tint):
    """Box standing on the roof; x relative to the shell centre."""
    with K.tinted(tint):
        ak.prism(K, [(CX + x0, y0), (CX + x1, y0), (CX + x1, y1), (CX + x0, y1)],
                 min(roof_z(CX + x0), roof_z(CX + x1)) - 0.05, top, MAT, MAT, tag=tag)


def build():
    K = ak.Kit()
    s, e, n, w = WS
    slope, level = (lambda u: RIDGE - (RIDGE - EAVE) * abs(u - W / 2) / (W / 2)), (lambda u: EAVE)
    for wall, top, holes in ((s, slope, ()), (e, level, ()), (n, slope, ()), (w, level, (DOCK, DOOR))):
        clad(K, wall, top, holes)
        trim(K, wall, top)
    roof(K, CX - W / 2, CX + W / 2, -D / 2, D / 2)
    paint = lambda t: (MAT, t)
    ak.entrance(K, w, *DOOR[:2], z=0.0, doors=1, leaf=1.0, head=2.2, top=DOOR[3], recess=0.1, glass=paint(DARK),
                frame=paint(TRIM), wall=paint(SIDING), stone=paint(CAP))
    overhead(K, w, DOCK, TRIM)
    u = lambda x: W / 2 - x                                                 # north wall u from a shell-relative x
    with K.tinted(DARK):
        n.box(K, "hi", MAT, u(0.15), u(-0.25), 3.5, 3.75, 0.0, 0.35)        # wall lamp [seen sv N 2024-06]
        n.box(K, "md", MAT, u(1.75), u(0.65), 1.5, 2.25, 0.0, 0.06)         # low vent [seen sv N 2024-06: its head; louvres: older pano]
        for x in (-4.15, -3.6):                                             # roof ladder [seen sv N 2024-06]
            n.box(K, "hi", MAT, u(x) - 0.03, u(x) + 0.03, 2.6, 5.0, 0.14, 0.2)
        for k in range(7):
            n.box(K, "hi", MAT, u(-3.6), u(-4.15), 2.75 + 0.33 * k, 2.79 + 0.33 * k, 0.15, 0.19)
    with K.tinted(WALK):                                                    # walkway from the ladder [seen aerial 2026-09]
        on_roof(K, "md", CX - 4.05, CX - 3.5, -3.7, 11.1, 0.07)
    # roof plant [seen: plan aerial 2026-09, heights sv N 2024-06, lidar 7.1]
    block(K, "lo", -2.95, -0.6, -2.9, 3.9, 7.1, PLANT)                      # air handler
    block(K, "md", -0.6, 0.05, 0.3, 2.6, 6.85, STEEL)                        # duct box on its east side
    for y0, y1, x1, top in ((8.5, 9.8, -1.9, 6.4), (7.4, 8.35, -1.5, 6.6), (6.3, 7.3, -1.8, 6.5)):
        block(K, "md", -3.3, x1, y0, y1, top, TANBOX)
    with K.tinted(DARK):                                                    # intake hood, north end: raked left edge, one bar
        for q in ([(-1.0, 5.75), (-1.55, 5.75), (-1.75, 6.9), (-0.8, 6.9)],
                  [(-1.63, 5.75), (-2.55, 5.75), (-2.55, 6.9), (-1.83, 6.9)]):
            K.face("md", MAT, [(CX + x, 3.93, z) for x, z in q], (0, 1, 0))
    for (x, y, r, top), tag, sides in [(p, "md", 8) for p in STACKS] + [(p, "hi", 5) for p in MASTS]:
        with K.tinted(STEEL):
            ak.cylinder(K, (CX + x, y), r, roof_z(CX + x) - 0.05, top, MAT, top=MAT, n=sides, tag=tag)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, None, CAMERAS, render, views=VIEWS,
                  name="Materials Handling", storeys=1,
                  notes="Gable metal shed with roof plant; shell 23.1 x 22.6 m from the floor plan, "
                  "~2.4 m east of the OSM way centre (aerial roof, LiDAR plant). Two west doors [inferred: plan, aerial]. "
                  "East and west walls are not visible in any photo; they carry the siding of the north and south walls.")


if __name__ == "__main__":
    main()
