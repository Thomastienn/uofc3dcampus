"""BR_BI_ST: Science Theatres - Biological Sciences pedway 103Z (OSM way/35961877, building=bridge), archkit tiers.
Remodelled 2026-12-21 on the Street View of Jun-Jul 2026. References in refpack/REFS.md; frame and helpers in models/_tools/bridgekit.py.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BR_BI_ST/build.py")["main"]()
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import bridgekit as bk  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
F = bk.Frame(HERE, 35961877)

# ------------------------------------------------------------- BUILD ----
NAME = "Science Theatres - Biological Sciences pedway"
JOINS = {"BI": "01", "ST": "01 (corridor 103Z; ST F01 is 0.7 m higher in the viewer, step hidden in ST)"}
# OSM ring: ST end (W, nodes 0/6/5), bend (1/4), BI end (ENE, 2/3). Both OSM ends lie on the neighbour
# walls, so each end runs 0.15 m on.
ST_N, BEND_N, BI_N, BI_S, BEND_S, ST_S = F.pts[:6]
INTO = 0.15
DECK = F.floor("BI/F01")        # UCalgary detour notice: pedway 103Z, BI floor 01 [web]
# Deck-relative levels: soffit, top of the pale deck band, glazing head, roof. Band : glazing : edge read off
# models/BI/refs/view_only/sv_sw_s.png (Jul 2026), camera fitted on the BI rows: 0.85 : 3.0 : 0.5 m.
Z = (-0.5, 0.33, 3.2, 3.7)
CREAM, GLASS, FRAME, SOFFIT, ROOF = ("cf_precast_cream", "cf_glass_clear", "cf_metal_white", "cf_trim_dark",
                                     "cf_pavement")
LO_MERGE = {SOFFIT: GLASS, FRAME: GLASS, ROOF: CREAM}
# Portals: two square posts and a deep cross beam under the deck. Metres from the bend along the S and N edges.
# Bend and BI end [seen models/ST/refs/view_only/sv_E.png, Jun 2026; sv_sw_s.png, Jul 2026: rays from the fitted
# cameras]; middle pair [seen SV May 2023 only, no newer view of it].
PORTALS = [(0.9, 0.1), (19.0, 16.3), (43.6, 41.6)]
PW = 0.5                        # post and beam width
AXIS_DEG = 29.5                 # long leg bearing (x axis) for the column faces


def build():
    K = ak.Kit()
    sn, ss = bk.push(ST_N, BEND_N, INTO), bk.push(ST_S, BEND_S, INTO)
    bn, bs = bk.push(BI_N, BEND_N, INTO), bk.push(BI_S, BEND_S, INTO)
    K.tint[GLASS], K.tint[ROOF] = (0.55, 0.47, 0.38), (1.0, 0.98, 0.91)
    K.tint[FRAME] = (0.45, 0.42, 0.36)                                    # taupe posts [seen sv_sw_s]
    ring = mk.ring([sn, BEND_N, bn, bs, BEND_S, ss])
    soffit, sill, head, roof = Z
    for i, w in enumerate(ak.walls(ring)):
        if {ring[i], ring[(i + 1) % len(ring)]} in ({sn, ss}, {bn, bs}):
            continue                                                      # open ends inside the buildings
        w.quad(K, "lo", CREAM, 0, w.L, soffit, sill)
        w.quad(K, "md", CREAM, 0, w.L, soffit, soffit + 0.12, -0.25, facing=-1)
        K.face("md", CREAM, [w.p(u, o, soffit) for u, o in ((0, 0), (w.L, 0), (w.L, -0.25), (0, -0.25))], (0, 0, -1))
        ak.curtain(K, w, sill, head, GLASS, FRAME, mullion=2.0, bar=(0.2, 0.1))
        with K.tinted((0.72, 0.69, 0.64)):                                # low stepped edge in two courses
            w.quad(K, "lo", CREAM, 0, w.L, head, roof)
            w.box(K, "md", CREAM, 0, w.L, roof - 0.27, roof + 0.05, 0, 0.12)
    K.poly("lo", ROOF, ring, roof)
    K.poly("lo", SOFFIT, ring, soffit + 0.12, up=False)

    def across(ds, dn, inset=0.0):
        """Points on the S and N deck edges, ds and dn metres from the bend, moved `inset` inward."""
        p, q = (tuple(a + (b - a) * d / math.dist(A, B) for a, b in zip(A, B))
                for A, B, d in ((BEND_S, BI_S, ds), (BEND_N, BI_N, dn)))
        return bk.push(p, q, -inset), bk.push(q, p, -inset)

    for d in range(4, 45, 4):                                             # pale ribs between the dark panels
        bk.beam(K, *across(d + 1.0, d - 1.0, 0.24), soffit + 0.12, 0.09, 0.15, CREAM, tag="hi")
    for ds, dn in PORTALS:
        bk.beam(K, *across(ds, dn, 0.02), soffit + 0.02, 0.55, PW - 0.04, CREAM)
    bk.tilt(K, sn, DECK, bn, DECK)
    clear = [bk.post(F, K, c, PW, DECK + Z[0], CREAM, AXIS_DEG)
             for ds, dn in PORTALS for c in across(ds, dn, PW / 2 + 0.01)]
    print("BR_BI_ST clear heights under the soffit at the posts:", clear)
    return K


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((22.0, -38.0, 14.0), (2.0, 0.0, DECK), 30.0)
SV = (800, 450)
_PANO = F.osm(51.07932, -114.12644)
_E, _S = F.osm(51.0794072, -114.1264176), F.osm(51.0794181, -114.1260358)
CAMERAS = {"sv_s": ak.sv_cam(*_PANO, F.ground(*_PANO) + 2.5, 330, 0, 75, SV),                 # view only, May 2023
           "sv_E": ak.sv_cam(*_E, F.ground(*_E) + 2.5, 302, 0, 80, (1280, 577)),              # view only, Jun 2026
           "sv_sw_s": ak.sv_cam(*_S, F.ground(*_S) + 2.5, 20, 0, 80, (1280, 577))}            # view only, Jul 2026


def main(render=True):
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("ST", "BI"), OVERVIEW, CAMERAS, render, name=NAME,
                  joins=JOINS, levels={"soffit_z": round(DECK + Z[0], 2), "deck_z": round(DECK, 2),
                                       "roof_z": round(DECK + Z[3], 2), "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
