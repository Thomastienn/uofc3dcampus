"""GS (General Services Building) exterior on archkit (models/_tools/REMODEL.md). Sources: refpack/REFS.md.

Remodel 2026-12-21, from Street View N (Jun 2024) and the City aerial of Sep 2026: charcoal bay from the ground to the
ridge with the white overhead door at its west end, tan sheet with 0.305 m ribs, dark flashing that follows the
gable slope, light grey ribbed roof, stoop on the south side.
Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/GS/build.py")["main"]()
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
REFS = 0                         # no committable reference photos in refs/

# Footprint: the floor-plan outline (30.7 x 45.5 m), not the OSM way (31.4 x 49.7 m, includes the
# south doorstep strip; IoU 0.90); the aerial roof sits about 2 m west of the OSM way [sat].
# Plan centre is (1.6, -4.9) in the OSM-centroid frame: the OSM vertex mean sits 4.9 m north of it
# because the north side has an extra node. Placement is not geo-registered (approximate).
X0, X1, Y0, Y1 = -13.7, 16.92, -27.7, 17.8
EAVE, RIDGE, RIB = 4.4, 5.5, 0.305       # eave [lidar 4.3-4.5 m; panoramas 4.3 +-0.5], ridge [lidar 5.4; panoramas 5.5]
MAT = "cf_trim_white"            # painted steel sheet: one untextured material, a K.tinted colour per part, real ribs in hi
SIDING = (0.86, 0.76, 0.60)      # tan ribbed siding [seen sv 2024-06]
CHAR = (0.37, 0.39, 0.40)        # charcoal bay [seen sv 2024-06, #343D3C in shade]
TRIM = (0.27, 0.28, 0.29)        # flashing [seen sv 2024-06]
ROOF = (0.71, 0.725, 0.72)        # [seen aerial 2026-09, #ADB1B0]
CAP = (0.66, 0.675, 0.675)
DARK, WHITE = (0.22, 0.22, 0.24), (0.93, 0.94, 0.94)
# North wall runs east to west; u from the NE corner, x = 16.92 - u. All [seen sv 2024-06] unless noted.
BAY = (9.87, 18.7)               # charcoal, ground to roof
GARAGE = (15.4, 18.4, 0.0, 3.7)        # white overhead door
MAN_E = (13.95, 14.95, 0.0, 2.15)        # behind a parked truck in 2024, from an older panorama
MAN_W = (21.53, 22.53, 0.35, 2.9)        # head at 2.9 m; the yard is 0.5 m higher here [lidar], so it gets a step [inferred]
SOUTH = (13.6, 14.8, 0.45, 2.75)         # u from the SW corner, x 0.5: stoop [seen aerial 2026-09], door [inferred]

WE, WN, WW, WS = ak.walls([(X1, Y0), (X1, Y1), (X0, Y1), (X0, Y0)])


def roof_z(x):
    return RIDGE - (RIDGE - EAVE) * abs(x - (X0 + X1) / 2) / ((X1 - X0) / 2)


def ent_cam(w, u, du=0.0, out=11.0):
    return ((w.p(u + du, out, 1.7), w.p(u, 0, 1.6), 24.0), (1024, 640))


CAMERAS = {
    "overview": (((38.0, 62.0, 34.0), (1.0, -5.0, 1.5), 50.0), (640, 480)),   # NE: the charcoal bay and the roof
    "ent_north": ent_cam(WN, 16.7, 2.5),          # main entrance: bay, overhead door, east man door
    "ent_north_w": ent_cam(WN, 22.0, 1.5, 9.0),   # west man door
    "ent_south": ent_cam(WS, 14.2, 3.0, 10.0),
}
VIEWS = {   # poses of the viewed (not committed) images
    # pano A9sjjczHvqE7KHnRdNqIoQ (51.0773986,-114.1429975); the photo's h215 reads as 213.65 on the wall corners
    "sv_ent": ak.sv_cam(74.1, 124.8, 4.2, 213.65, 0, 15, (1463, 674)),
    "top": (((1.6, -4.96, 700.0), (1.6, -4.95, 0.0), 500.0), (900, 900)),     # against the City aerial
}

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


def build():
    K = ak.Kit()
    slope, level = (lambda u: RIDGE - (RIDGE - EAVE) * abs(u - WN.L / 2) / (WN.L / 2)), (lambda u: EAVE)
    in_bay = lambda u: CHAR if BAY[0] < u < BAY[1] else SIDING
    clad(K, WN, slope, (GARAGE, MAN_E, MAN_W), BAY, in_bay)
    clad(K, WS, slope, (SOUTH,))
    clad(K, WE, level)                                          # E, W: no door or window known
    clad(K, WW, level)
    for w, top in ((WN, slope), (WS, slope), (WE, level), (WW, level)):
        trim(K, w, top)
    roof(K, X0, X1, Y0, Y1)
    # OSM has no entrance node on GS
    paint = lambda t: (MAT, t)
    overhead(K, WN, GARAGE, CHAR)
    for w, (a, b, z, top), side, steps in (
            (WN, MAN_E, CHAR, None), (WN, MAN_W, SIDING, dict(ground=0.0, n=2, run=0.35, landing=0.9)),
            (WS, SOUTH, SIDING, dict(ground=0.0, n=4, run=0.95, landing=1.4, u=(13.25, 15.15)))):
        ak.entrance(K, w, a, b, z=z, doors=1, leaf=0.8, head=min(z + 2.15, top), top=top, recess=0.1, glass=paint(DARK),
                    frame=paint(TRIM), wall=paint(side), stone=paint(CAP), steps=steps)
    with K.tinted(WHITE):
        WN.box(K, "md", MAT, 14.65, 15.4, 4.65, 4.95, 0, 0.15)  # white light over the bay, near the ridge [seen sv 2024-06]
        for y in (2.2, 0.1, -0.5):                              # white straps over the ridge [seen aerial 2026-09]
            ak.prism(K, mk.rect(1.6, y, 1.0, 0.2), RIDGE - 0.05, RIDGE + 0.1, MAT, MAT, tag="hi")
    with K.tinted(DARK):
        WN.box(K, "hi", MAT, 18.95, 19.3, 3.6, 3.8, 0, 0.35)    # lamp on the tan wall west of the bay [seen sv 2024-06]
        WN.box(K, "md", MAT, 6.4, 7.4, 1.85, 4.1, 0, 0.12)      # dark panel, partly behind a post in the photo [seen sv 2024-06]
    with K.tinted(CAP):                                         # round roof vent near the south-east [seen aerial 2026-09]
        ak.cylinder(K, (6.0, -26.0), 0.35, roof_z(6.0) - 0.05, roof_z(6.0) + 0.75, MAT, top=MAT, n=8, tag="hi")
        ak.cylinder(K, (6.0, -26.0), 0.55, roof_z(6.0) + 0.75, roof_z(6.0) + 0.95, MAT, top=MAT, n=8, tag="hi")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, None, CAMERAS, render, views=VIEWS,
                  name="General Services Building", storeys=1,
                  notes="Gable metal shed; plan outline 30.7 x 45.5 m, not geo-registered. "
                  "East, south and west walls carry the siding of the north wall (hardly visible in imagery).")


if __name__ == "__main__":
    main()
