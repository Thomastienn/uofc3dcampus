"""CHE (Craigie Hall Block E) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHE/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHE.blend, CHE.glb (hi), CHE_md.glb, CHE_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/ (ref1_qyd_aerial.jpg)

# Street View (UC Geospatial, Jul 2026) screenshots 1280 x 577 in refs/view_only/. Pano xy from the URL
# lat/lon, z = LiDAR ground at the pano + 2.5 m (REMODEL.md).
SV = (1280, 577)
VIEWS = {
    "vo_sv1": ak.sv_cam(-17.16, -7.44, 2.44, 45, 5, 90, SV),       # SW face from the RT lawn
    "vo_sv1b": ak.sv_cam(-17.16, -7.44, 2.44, 340, 10, 90, SV),    # SW face NW half, RT link
    "vo_sv6b": ak.sv_cam(9.93, -36.57, 0.87, 10, 15, 90, SV),      # SE end and bridge from the SE
    "vo_ent_S": ak.sv_cam(-5.62, -23.84, 1.3, 61, 0, 60, SV),     # S entrance from ~8 m SW (sv_S_close)
    "vo_top": (((-5.6, 2.35, 700.0), (-5.6, 2.351, 0.0), 350.0), (768, 768)),   # vs the Esri z20 mosaic
}
CAMERAS = {
    # Qyd aerial crop from the S (refs/ref1_qyd_aerial.jpg, 768 x 512): main roof W and N corners and the
    # penthouse roof corners, as fitted for the old model (rms 7.3 px), z moved to the LiDAR levels.
    "ref1_qyd_aerial": (mk.fit_camera(
        [(-21.64, 19.47, 9.3), (-3.83, 25.6, 9.3), (-5.67, 6.11, 13.25), (3.47, 11.28, 13.25),
         (17.84, -12.85, 13.25), (8.34, -18.33, 13.25)],
        [(148, 190), (268, 163), (262, 205), (330, 188), (430, 300), (360, 328)], (768, 512)), (768, 512)),
}
LO_MERGE = {"cf_trim_white": "cf_stucco", "cf_precast_cream": "cf_stucco", "cf_roof_gravel": "cf_roof_white",
            "cf_ribbed_dark": "cf_glass_clear", "cf_mullion_black": "cf_glass_clear"}

# -------------------------------------------------------------------- BUILD ----
# Frame: no per-block OSM ring; origin = centroid of the CHE plan outlines. z = 0 is floor 01, taken
# 1.45 m over the LiDAR datum (1107.22 m asl), the NE/SW lawn level [lidar]. The bar is laid out on its
# own grid: a along the long axis (bearing 151 deg, towards the SE end), o across it (+o = NE face).
AX, NX = (0.483, -0.876), (0.876, 0.483)
DEG = -61.1                       # bearing of +a as a CCW angle from +x


def P(a, o):
    return (a * AX[0] + o * NX[0], a * AX[1] + o * NX[1])


Z_BASE = -1.5        # walls run below the lowest ground (S end lawn -1.2) [lidar]
TOP_ROOF = 8.85      # main roof membrane, LiDAR peak 10.3 m over datum [lidar]
TOP = TOP_ROOF + 0.45            # parapet / fin tops [seen sv1d]
Z_PH, PH_TOP = 12.9, 13.25       # penthouse roof, LiDAR peak 14.7 m [lidar]
WIN = [(1.4, 3.0), (5.7, 7.3)]   # window sill/head per storey [seen sv1, scaled to the LiDAR height]

# Sawtooth long walls [plan F02, seen sv1]: 3.04 m bays. From the bay start a_k the wall steps in 0.35 m,
# angles back out over 1.40 m (blank bay), then runs flat 1.64 m (window bay). White fins at the fold
# and at the step frame every bay, so windows alternate with blank panels.
PITCH, ANG, DEEP = 3.04, 1.40, 0.35
O_SW, O_NE = -9.45, 9.45          # outer (flat-bay) lines of the long walls [plan]
A_NW, A_NW2, A_NWJ, A_SE = -27.5, -24.2, -28.37, 20.2   # NW end steps (party walls with CHF), SE end [plan]
O_S = -8.98                       # S end recess under the bridge landing [plan, seen sv3b]
SW_BAYS = [-25.34 + PITCH * k for k in range(13)]       # a_k, last bay ends 14.18 [plan phase]
NE_BAYS = [-22.30 + PITCH * k for k in range(9)]        # last ends 5.06; CHD abuts from a ~8.4 [plan]
SE_BAYS = [-7.6 + PITCH * k for k in range(5)]          # along o on the SE end [seen sv6b; count inferred]
FINNED = ("win", "flat", "grille")


def saw(bays, outer, inner, kinds=("step", "ang", "win")):
    """Sawtooth run in increasing a: [(point, kind of the edge leaving it)]."""
    out = []
    for a in bays:
        out += [((a, outer), kinds[0]), ((a, inner), kinds[1]), ((a + ANG, outer), kinds[2])]
    return out


def footprint():
    """CCW ring in (a, o) as [(point, kind of the edge leaving it)]."""
    E = [((A_NW, O_SW), "plain")]                                    # NW stretch behind the RT link
    E += saw(SW_BAYS, O_SW, O_SW + DEEP)
    end = SW_BAYS[-1] + PITCH
    E += [((end, O_SW), "step"), ((end, O_S), "door"), ((A_SE, O_S), "plain")]
    for i, o in enumerate(SE_BAYS):                                  # SE end along +o, blank bays [seen sv6b]
        E += [((A_SE, o), "step"), ((A_SE - DEEP, o), "grille" if i == 2 else "ang"),
              ((A_SE + 0.0, o + ANG), "grille" if i == 1 else "flat")]
    E += [((A_SE, SE_BAYS[-1] + PITCH), "plain")]
    # NE: built in increasing a, then walked backwards (CCW goes towards -a on this side)
    pts = [(A_NW2, O_NE)] + [p for p, _ in saw(NE_BAYS, O_NE, O_NE - DEEP)] + [(NE_BAYS[-1] + PITCH, O_NE),
                                                                                (A_SE, O_NE)]
    kinds = ["plain"] + [k for _, k in saw(NE_BAYS, O_NE, O_NE - DEEP)] + ["plain"]
    pts, kinds = pts[::-1], kinds[::-1]
    E += list(zip(pts[:-1], kinds))
    E += [((A_NW2, O_NE), "party"), ((A_NW2, 1.13), "party"), ((A_NWJ, 1.13), "party"),
          ((A_NWJ, -1.49), "party"), ((A_NW, -1.49), "party")]
    return E


def south_entrance(K, w):
    """S entrance under the bridge landing [position and recess seen sv3b, from the old model's 1.8 m
    opening; no OSM node within 30 m]. Recess ~2 m wide, cream thick jambs, flat lintel, 4 light concrete
    steps inside, no handrails, bridge landing above as canopy [seen sv_S_close, sv_S_under 2026-07]. Door
    leaves (2, dark frames, clear glass) [inferred: dark recess hides them; sv_S_under shows a large pane and mid rail]."""
    a, b = 1.4, 3.6
    for u0, u1, z0, z1 in ((0, a, Z_BASE, TOP), (b, w.L, Z_BASE, TOP), (a, b, Z_BASE, 0.0), (a, b, 2.3, TOP)):
        w.quad(K, "lo", "cf_stucco", u0, u1, z0, z1)
    ak.entrance(K, w, a, b, doors=2, head=2.2, top=2.3, recess=0.6, glass="cf_glass_clear",
                frame="cf_mullion_black", wall="cf_stucco", stone="cf_precast_cream",
                steps=dict(ground=-0.9, n=4, run=0.3, landing=1.2, u=(a - 0.2, b + 0.2), rails=[]))


_RING = [P(a, o) for (a, o), _ in footprint()]
_DOOR = ak.walls(_RING)[[k for _, k in footprint()].index("door")]
CAMERAS["ent_S"] = ((_DOOR.p(4.5, 9.0, 1.0), _DOOR.p(2.5, 0, 0.8), 24.0), (1024, 640))


def build():
    K = ak.Kit()
    K.tint["cf_stucco"] = (1.0, 0.97, 0.87)        # pale yellow pebble-dash panels [seen sv1]
    K.tint["cf_roof_white"] = (0.86, 0.81, 0.72)   # tan membrane [Esri]
    K.tint["cf_ribbed_dark"] = (0.85, 0.78, 0.7)   # brownish ribbed soffits and fascias [seen sv3]
    E = footprint()
    ring = [P(a, o) for (a, o), _ in E]
    for w, (_, kind) in zip(ak.walls(ring), E):
        if kind == "win":
            ops = [(0.3, 1.35, z0, z1) for z0, z1 in WIN]
            ak.punched(K, w, Z_BASE, TOP, "cf_stucco", ops, "cf_glass_clear", depth=0.12, sill="cf_trim_white")
            for u0, u1, z0, z1 in ops:                    # sash meeting rail, double-hung [seen sv_S_close, sv_SW]
                zm = (z0 + z1) / 2
                w.box(K, "hi", "cf_trim_white", u0, u1, zm - 0.03, zm + 0.03, -0.12, -0.07)
        elif kind == "door":                                             # S entrance under the landing
            south_entrance(K, w)
        elif kind == "step":
            w.quad(K, "lo", "cf_trim_white", 0, w.L, Z_BASE, TOP)
        elif kind == "grille":                                           # dark mesh screens [seen sv6]
            w.quad(K, "lo", "cf_stucco", 0, w.L, Z_BASE, 0.4)
            w.quad(K, "lo", "cf_ribbed_dark", 0, w.L, 0.4, 8.2)
            w.quad(K, "lo", "cf_stucco", 0, w.L, 8.2, TOP)
        else:                                                            # ang, flat, plain, party
            w.quad(K, "lo", "cf_stucco", 0, w.L, Z_BASE, TOP)
        if kind in ("win", "ang", "flat"):                               # low plinth band ~0.7 m [seen sv_S_close]
            w.box(K, "hi", "cf_precast_cream", 0, w.L, Z_BASE, 0.7, 0.0, 0.04)
        if kind in FINNED:                                               # white fins at fold and step
            ak.piers(K, w, [0.13, w.L - 0.13], 0.26, Z_BASE, TOP - 0.03, 0.15, "cf_trim_white")
    ak.parapet(K, ring, TOP_ROOF, TOP - TOP_ROOF, "cf_stucco", "cf_trim_white", "cf_roof_white", t=0.25)

    # Penthouse on the NE half [plan P1, lidar], walls kept clear of the main parapet [inferred finish]
    ph = [P(a, o) for a, o in [(-8.1, -1.8), (19.3, -1.8), (19.3, 8.6), (-8.1, 8.6)]]
    pw = ak.walls(ph)
    for i, w in enumerate(pw):
        if i == 3:                                                       # NW wall with a roof door [inferred]
            ak.punched(K, w, TOP_ROOF, PH_TOP, "cf_stucco", [(4.0, 5.0, TOP_ROOF, TOP_ROOF + 2.1)],
                       "cf_ribbed_dark", depth=0.1)
        else:
            w.quad(K, "lo", "cf_stucco", 0, w.L, TOP_ROOF, PH_TOP)
    ak.parapet(K, ph, Z_PH, PH_TOP - Z_PH, "cf_stucco", "cf_trim_white", "cf_roof_white", t=0.2)
    for a, o in ((-14.0, -4.0), (-20.0, 3.0), (2.0, -5.0)):                      # roof hatches [Esri dots]
        ak.prism(K, mk.rect(*P(a, o), 1.2, 1.2, DEG), TOP_ROOF, TOP_ROOF + 0.5, "cf_trim_white", "cf_trim_white",
                 tag="hi")
    link(K)
    bridge(K)
    return K


# Link to Reeve Theatre, CHE half (OSM way/35961860): glazed one-storey corridor under a dark ribbed fascia
# [seen sv1b]. Ring from the old model: 5 cm past RT's cut edge, its back 0-0.5 m inside the CHE wall.
LINK = [(-25.42, 10.95), (-22.08, 4.77), (-20.6, 5.58), (-15.36, 8.46), (-21.5, 19.3), (-24.51, 17.79),
        (-24.49, 11.49)]
# Bridge to the Art Building, CHE half (OSM way/1323994778): landing over the S entrance plus the deck,
# cut halfway to AB. Cream fascias, glass ribbon with dark mullions, ribbed soffit, square columns [seen sv6].
BRIDGE = [(-11.09, -20.07), (-8.46, -18.59), (-6.64, -17.82), (-1.94, -15.08), (-1.72, -14.26),
          (2.48, -21.56), (-1.67, -23.95), (6.67, -38.56), (0.58, -40.49)]
Z_LINK = 3.85        # link roof, LiDAR 5.3 m over datum [lidar]
Z_BR0, Z_BRG0, Z_BRG1, Z_BR1 = 3.0, 4.9, 6.9, 7.9   # soffit, glass sill/head, roof (LiDAR 9.4 m) [lidar; bands seen sv6]


def link(K):
    ring = mk.ring(LINK)
    for w in ak.walls(ring):
        ak.curtain(K, w, -0.3, 2.7, "cf_glass_clear", "cf_mullion_black", mullion=1.6, transoms=[2.3])
        w.quad(K, "lo", "cf_ribbed_dark", 0, w.L, 2.7, Z_LINK + 0.35)
    ak.parapet(K, ring, Z_LINK, 0.35, "cf_ribbed_dark", "cf_ribbed_dark", "cf_roof_gravel", t=0.2)


def bridge(K):
    ring = mk.ring(BRIDGE)
    for w in ak.walls(ring):
        w.quad(K, "lo", "cf_precast_cream", 0, w.L, Z_BR0, Z_BRG0)
        ak.curtain(K, w, Z_BRG0, Z_BRG1, "cf_glass_clear", "cf_mullion_black", mullion=1.5)
        w.quad(K, "lo", "cf_precast_cream", 0, w.L, Z_BRG1, Z_BR1)
    ak.parapet(K, ring, Z_BR1 - 0.3, 0.3, "cf_precast_cream", "cf_precast_cream", "cf_roof_gravel", t=0.2)
    K.poly("lo", "cf_ribbed_dark", ring, Z_BR0, up=False)
    for a, o in ((12.8, -18.8), (19.6, -18.8), (27.3, -13.4), (27.3, -18.5), (34.5, -13.4), (34.5, -18.5)):
        ak.prism(K, mk.rect(*P(a, o), 0.5, 0.5, DEG), Z_BASE, Z_BR0, "cf_precast_cream", tag="md")


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Craigie Hall Block E", storeys=2, osm_link="way/35961860 (CHE half)",
                  osm_bridge="way/1323994778 (CHE half)",
                  notes="No per-block OSM ring: footprint from the F02 plan sawtooth (layout.json) regularised to "
                        "3.04 m bays; heights from NRCan HRDEM LiDAR (2020); facades from UC Geospatial Street "
                        "View (Jul 2026). Party walls with CHD (NE wall, S part) and CHF (NW end).")


if __name__ == "__main__":
    main()
