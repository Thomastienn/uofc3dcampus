"""GL (Glacier Hall) exterior on archkit (models/_tools/REMODEL.md). Sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/GL/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Facts carried from the old modelkit build: 3 storeys, 11.5 m per OSM way/25619419 [osm]; eave 8.7 m;
roof ridges W wing, middle wing, NE diagonal, E wing [seen aerial]; red-brown brick ground floor, tan stucco
above, cream window surrounds and three-sided cream bays under gablets [seen UCalgary photo, OL twin];
gabled porch on two round columns [seen]; bay positions and window rhythm generated from wall length
[inferred]. New: ridge 11.3 m above ground [lidar], ground +0.3 m over the LiDAR datum [lidar].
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
REFS = 0                         # committable reference photos in refs/ (none; OL twin photo is in ../OL/refs)
VIEWS = {}
LO_MERGE = {"cf_mullion_bronze": "cf_brick_brown", "cf_concrete_grey": "cf_stucco", "cf_glass_dark": "cf_roof_grey"}

# -------------------------------------------------------------------- BUILD ----
EAVE, RIDGE_Z, F = 8.7, 11.3, 2.9        # eave [osm]; ridge [lidar]; storey height [inferred: 3 x 2.9]
HALF = 9.6                               # roof half-span incl. 0.4 m eave overhang [seen aerial]
RIDGE = [(-35.5, -23.0), (-35.5, 2.3), (3.0, 3.2), (33.0, 20.5), (46.8, -3.8)]   # [seen aerial]
BRICK, STUCCO, ROOF, GLASS, MUL = "cf_brick_brown", "cf_stucco", "cf_roof_grey", "cf_glass_dark", "cf_mullion_bronze"
CREAM = (0.95, 0.9, 0.78)
MAIN = (-20.6, -7.1)                     # OSM entrance=yes, S face [osm_paths.json position]
SERVICE = (41.2, -7.1)                   # OSM entrance=yes access=private [osm_paths.json position]


def _simplify(ring, tol=0.15):
    """Drop vertices within tol of the line through their neighbours (OSM digitising noise)."""
    pts = list(ring)
    i = 0
    while i < len(pts) and len(pts) > 4:
        a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]
        L = math.dist(a, c)
        d = abs((c[0] - a[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (c[1] - a[1])) / L if L else 0
        fwd = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0
        if d < tol and fwd:
            pts.pop(i)
            i = max(i - 1, 0)
        else:
            i += 1
    return pts


RING = _simplify(mk.ring(O["osm_footprint"]))
W = ak.walls(RING)


def _on(p):
    """(wall, u) nearest to p."""
    best = None
    for w in W:
        a, b = w.p(0, 0, 0), w.p(w.L, 0, 0)
        t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / w.L ** 2
        q = (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))
        d = math.dist(p, q)
        if 0 <= t <= 1 and (best is None or d < best[0]):
            best = (d, w, t * w.L)
    return best[1], best[2]


WM, UM = _on(MAIN)
WS, US = _on(SERVICE)
US = max(US, 1.3)                        # the node sits on a corner: door shifted onto the wall [inferred]
ENT = {id(WM): (UM - 1.7, UM + 1.7), id(WS): (US - 0.6, US + 0.6)}
CAMERAS = {"ent_s": ((WM.p(UM + 3.0, 10.0, 1.7), WM.p(UM, 0, 1.6), 24.0), (1024, 640)),
           "ent_service": ((WS.p(US + 2.0, 7.0, 1.7), WS.p(US, 0, 1.4), 24.0), (1024, 640))}


def facade(K, w):
    """Brick ground floor, stucco storeys, recessed windows, bays under gablets."""
    L = w.L
    hole = ENT.get(id(w))
    skip = hole or (-9, -9)
    cols = [c for c in ak.spaced(L, 1.3, 3.2, 0.9) if c[1] < skip[0] - 0.2 or c[0] > skip[1] + 0.2]
    bays = [L * (i + 0.5) / int(L // 9.6) for i in range(int(L // 9.6))] if L > 9.6 else []
    bays = [b for b in bays if not (skip[0] - 1.5 < b < skip[1] + 1.5)]
    up_cols = [c for c in cols if all(abs((c[0] + c[1]) / 2 - b) > 1.8 for b in bays)]
    lo_ops = ak.grid(cols, ak.rows(0, 1, F, sill=0.9, head=2.1))
    up_ops = ak.grid(up_cols, ak.rows(F, 2, F, sill=0.9, head=2.1))
    for a, b in ([(0, hole[0]), (hole[1], L)] if hole else [(0, L)]):
        ak.punched(K, w, 0, F, BRICK, [o for o in lo_ops if o[0] >= a - 1e-6 and o[1] <= b + 1e-6], GLASS,
                   depth=0.2, mullion=0.9, frame=MUL, sill="cf_concrete_grey", u0=a, u1=b)
        ak.punched(K, w, F, EAVE, STUCCO, [o for o in up_ops if o[0] >= a - 1e-6 and o[1] <= b + 1e-6], GLASS,
                   depth=0.2, mullion=0.9, frame=MUL, sill="cf_concrete_grey", u0=a, u1=b)
    if hole:
        w.quad(K, "lo", BRICK, hole[0], hole[1], hole_top(w), F)
        w.quad(K, "lo", STUCCO, hole[0], hole[1], F, EAVE)
    gz = EAVE - 0.5
    for u in bays:                                     # cream three-sided bay with glazed front [seen]
        with K.tinted(CREAM):
            w.box(K, "md", STUCCO, u - 1.4, u + 1.4, F + 0.7, gz, 0.0, 0.9)
        w.quad(K, "md", GLASS, u - 1.1, u + 1.1, F + 1.1, EAVE - 1.3, 0.92)
        pts = [w.p(u - 1.4, 0.0, 0)[:2], w.p(u - 1.4, 1.0, 0)[:2], w.p(u + 1.4, 1.0, 0)[:2], w.p(u + 1.4, 0.0, 0)[:2]]
        with K.tinted(CREAM):
            ak.pitched(K, pts, gz, 1.2, ROOF, end=STUCCO)


def hole_top(w):
    return 2.55 if w is WM else 2.2


def build():
    K = ak.Kit()
    K.tint[ROOF] = (0.62, 0.5, 0.42)                    # brown roof from the grey roof material [seen aerial]
    K.tint[BRICK] = (0.9, 0.8, 0.75)
    K.tint[STUCCO] = (0.8, 0.72, 0.62)                # tan stucco [seen]
    for w in W:
        if w.L < 1.0:
            w.quad(K, "lo", STUCCO, 0, w.L, 0, EAVE)
        else:
            facade(K, w)
    K.poly("lo", ROOF, RING, EAVE - 0.02)
    for P, Q in zip(RIDGE, RIDGE[1:]):                 # hipped roofs per wing, ridges from the aerial [seen aerial]
        L = math.dist(P, Q)
        n = (-(Q[1] - P[1]) / L * HALF, (Q[0] - P[0]) / L * HALF)
        ring4 = [(P[0] - n[0], P[1] - n[1]), (Q[0] - n[0], Q[1] - n[1]), (Q[0] + n[0], Q[1] + n[1]),
                 (P[0] + n[0], P[1] + n[1])]
        ak.pitched(K, ring4, EAVE, RIDGE_Z - EAVE, ROOF, hip=True)
    main_entrance(K, WM, ENT[id(WM)])
    service_door(K, WS, ENT[id(WS)])
    return K


def main_entrance(K, w, hole):
    """Main entrance, S face of the middle wing, OSM entrance=yes at (-20.6, -7.1) [osm; node id not
    fetched, Overpass blocked]: gabled porch on two columns over a recessed double door [seen UCalgary
    photo, OL twin KartaView ref]; 2 steps and door width [inferred]."""
    e0, e1 = hole
    ak.entrance(K, w, e0, e1, z=0.0, doors=2, leaf=0.95, head=2.2, top=2.55, recess=0.5, glass=GLASS,
                frame=MUL, wall=STUCCO, stone="cf_concrete_grey",
                canopy=dict(out=2.8, z=3.3, fascia=0.35, u=(e0 - 0.3, e1 + 0.3), cols=[e0 - 0.1, e1 + 0.1],
                            mat=STUCCO),
                steps=dict(ground=-0.4, n=2, run=0.33, landing=1.6, u=(e0 - 0.3, e1 + 0.3)))
    pts = [w.p(e0 - 0.3, 0.0, 0)[:2], w.p(e0 - 0.3, 2.8, 0)[:2], w.p(e1 + 0.3, 2.8, 0)[:2], w.p(e1 + 0.3, 0.0, 0)[:2]]
    ak.pitched(K, pts, 3.5, 0.9, ROOF, end=STUCCO)


def service_door(K, w, hole):
    """Private door, OSM entrance=yes access=private at (41.2, -7.1) [osm]; single solid leaf [inferred]."""
    e0, e1 = hole
    ak.entrance(K, w, e0, e1, z=0.0, doors=1, leaf=0.9, head=2.1, top=2.2, recess=0.15,
                glass=(STUCCO, (0.7, 0.55, 0.4)), frame=MUL, wall=MUL)


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Glacier Hall", storeys=3,
                  notes="OSM: 3 levels, 11.5 m; LiDAR ridge 11.3 m above ground. z=0 = ground floor / main "
                        "entrance, ground +0.3 m over the LiDAR datum. See refpack/REFS.md.")


if __name__ == "__main__":
    main()
