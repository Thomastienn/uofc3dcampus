"""BR_AB_CHE: Art Building (parkade N tip) - Craigie Hall E bridge, S half (OSM way/1323994778, building=bridge),
archkit tiers. References in refpack/REFS.md; frame and helpers in models/_tools/bridgekit.py.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BR_AB_CHE/build.py")["main"]()
"""

import math
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import bridgekit as bk  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
F = bk.Frame(HERE, 1323994778)
CHE = runpy.run_path(os.path.join(HERE, "..", "CHE", "build.py"))
LO_MERGE = {"cf_mullion_bronze": "cf_glass_clear"}

# ------------------------------------------------------------- BUILD ----
NAME = "Art Building - Craigie Hall E bridge"
JOINS = {"CHE": "02 (OSM level=1)", "AB": "N tip of the parkade"}
# CHE models the N half (models/CHE/build.py BRIDGE, CHE frame) and ends on a skewed cut A-B.
# This is the S half: from that cut along both long edges to the OSM end nodes shared with the Art
# Parkade (nodes 16, 17, 18, 0), moved 0.45 m on along the axis: AB.glb's N face is 0.3 m past them.
A, Bc = F.nb("CHE", 6.67, -38.56), F.nb("CHE", 0.58, -40.49)
_e = {k: F.pts[k] for k in (0, 2, 16, 17, 18)}
_d = (_e[0][0] - _e[2][0], _e[0][1] - _e[2][1])     # W edge, towards AB
AX = (_d[0] / math.hypot(*_d), _d[1] / math.hypot(*_d))
E0, E18, E17, E16 = ((_e[k][0] + AX[0] * 0.45, _e[k][1] + AX[1] * 0.45) for k in (0, 18, 17, 16))
# Soffit and roof as CHE's half [lidar]; band : glazing : fascia measured on sv_W_zoom (Jul 2026) as 57 : 93 : 35 of the
# 4.9 m. CHE's half still has 1.9 : 2.0 : 1.0; the same numbers belong there (models/CHE/build.py Z_BRG0, Z_BRG1).
_z0, _z1 = F.nbz("CHE", CHE["Z_BR0"]), F.nbz("CHE", CHE["Z_BR1"])
Z = (_z0, _z0 + 1.5, _z1 - 0.95, _z1)
# Colours [seen sv_W_zoom, sunlit W face, Jul 2026]: cream band 223,209,165 as the parkade, tan-brown fascia 200,175,135,
# brown-tinted glass in dark bronze bars with the steel truss behind it; the E photos show the same parts in shade.
BAND, GLASS, BAR, ROOF = "cf_precast_cream", "cf_glass_clear", "cf_mullion_bronze", "cf_concrete_grey"
TINT = {BAND: (0.97, 0.95, 0.90), GLASS: (0.62, 0.55, 0.48), ROOF: (0.95, 0.93, 0.85)}
TAN = (0.96, 0.89, 0.82)         # fascia, on top of the band tint
OLIVE = (0.62, 0.58, 0.46)       # slatted soffit [seen models/AB/refs/view_only/sv_main_wide.png, Jul 2026]
LANE = 1.0                       # glazing bars about 1 m apart; truss posts every 3.6 m [seen sv_W_zoom]


def side(K, w):
    """One long face: jointed cream band, brown glass with the truss just behind the bars, leaning tan fascia."""
    soffit, sill, head, roof = Z
    zm = (soffit + sill) / 2
    w.quad(K, "lo_only", BAND, 0, w.L, soffit, sill)
    for a, b in ((soffit, zm - 0.02), (zm + 0.02, sill)):
        w.quad(K, "md", BAND, 0, w.L, a, b)
    w.quad(K, "md", BAR, 0, w.L, zm - 0.08, zm + 0.08, -0.08)
    for k in range(1, round(w.L / 5)):                          # vertical panel joints, 5 m
        u = k * w.L / round(w.L / 5)
        w.quad(K, "hi", BAR, u - 0.012, u + 0.012, soffit, sill, 0.012)
    ak.curtain(K, w, sill, head, GLASS, BAR, mullion=LANE)
    n = round(w.L / 3.6)
    for k in range(n + 1):                                      # steel truss: posts, V diagonals between them
        u = min(max(k * w.L / n, 0.1), w.L - 0.1)
        ak.rod(K, "md", BAR, w.p(u, 0, sill), w.p(u, 0, head), 0.09)
        if k < n:
            top, low = (u, (k + 1) * w.L / n) if k % 2 else ((k + 1) * w.L / n, u)
            ak.rod(K, "md", BAR, w.p(top, 0, head - 0.1), w.p(low, 0, sill + 0.1), 0.075)
    P = w.p
    with K.tinted(TAN):
        K.face("lo", BAND, [P(0, 0.16, head), P(w.L, 0.16, head), P(w.L, 0.04, roof), P(0, 0.04, roof)], (*w.n, 0.1))
    K.face("lo", BAR, [P(0, 0, head), P(w.L, 0, head), P(w.L, 0.16, head), P(0, 0.16, head)], (0, 0, -1))
    K.face("lo", BAR, [P(0, 0, roof), P(w.L, 0, roof), P(w.L, 0.04, roof), P(0, 0.04, roof)], (0, 0, 1))


def build():
    K = ak.Kit()
    K.tint.update(TINT)
    # open ends: A-Bc into CHE's half, E0-E18-E17 into AB. E17-E16 stays shut: its last 0.15 m at E16 is
    # 0.14 m outside AB's side face (would show a slit)
    ring = mk.ring([Bc, E0, E18, E17, E16, A])
    for i, w in enumerate(ak.walls(ring)):
        if w.L > 8:
            side(K, w)
        elif {ring[i], ring[(i + 1) % len(ring)]} == {E17, E16}:
            w.quad(K, "lo", BAND, 0, w.L, Z[0], Z[3])
    K.poly("lo", ROOF, ring, Z[3])
    with K.tinted(OLIVE):
        K.poly("lo", BAND, ring, Z[0], up=False)
        w = next(w for w in ak.walls(ring) if w.L > 8)     # slats along the span, wide flat panel in the middle
        for o in (0.12, 0.42, 0.72, 1.02, 1.32, 1.62, 1.92, 4.3, 4.6, 4.9, 5.2, 5.5, 5.8, 6.05):
            w.box(K, "hi", BAND, 0.3, w.L - 0.2, Z[0] - 0.07, Z[0], -o - 0.12, -o)
    return K


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((-42.0, -30.0, 16.0), (0.0, -10.0, 0.0), 35.0)
_PANO = F.osm(51.0759678, -114.1304697)
CAMERAS = {"sv_w": ak.sv_cam(*_PANO, F.ground(*_PANO) + 2.5, 80, 8, 35, (800, 560))}    # sv_w view only
for _n, _lat, _lon, _h, _p, _f in (("sv_W_zoom", 51.0759413, -114.1306555, 80, 12, 40), ("sv_W_mid", 51.0759413, -114.1306555, 80, 0, 80),
                                   ("sv_E_zoom", 51.0759732, -114.129743, 262, 12, 40), ("sv_E_near2", 51.0759732, -114.129743, 235, 8, 70)):
    _P = F.osm(_lat, _lon)
    CAMERAS[f"view_only/{_n}"] = ak.sv_cam(*_P, F.ground(*_P) + 2.5, _h, _p, _f, (1280, 577))


def main(render=True):
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("CHE", "AB"), OVERVIEW, CAMERAS, render, name=NAME,
                  joins=JOINS, levels={"soffit_z": round(Z[0], 2), "deck_z": round(F.floor("CHE/F02"), 2),
                                       "roof_z": round(Z[3], 2), "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
