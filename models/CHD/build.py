"""CHD (Craigie Hall Block D) exterior with real depth and library PBR materials
(models/_tools/REMODEL.md). References and [seen]/[plan]/[lidar]/[inferred] notes: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHD/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHD.blend, CHD.glb (hi), CHD_md.glb, CHD_lo.glb, meta.json, renders/.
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

# Frame: no OSM ring for the block, so the origin is the centroid of the CHD plan outlines.
# z 0 = F01 floor = 1108.7 m asl (data/floor_levels.json), 1.6 m above the LiDAR datum.
# Geometry is laid out in slab coordinates: u along the slab (29.5 deg north of east, SW -> NE),
# v across it (towards NNW). The rotation keeps CCW rings CCW.
AXIS = math.radians(29.5)
_C, _S = math.cos(AXIS), math.sin(AXIS)


def xy(u, v):
    return (u * _C - v * _S, u * _S + v * _C)


def W(a, b):
    return ak.Wall(xy(*a), xy(*b))


def R(pts):
    return [xy(*p) for p in pts]


# ------------------------------------------------------------------ cameras ----
# ref1_jgcab: CHC's SE-face window columns at its coping (13.4 m) and at grade, shifted into the
# CHD frame, plus the P1 top corners and the slab's east fascia corner. mk.fit_camera on the
# coplanar CHC points alone lands too far SW (P1 too small); this is a local scipy fit
# (yaw/pitch/lens, roll 0) over all 13 points, rms 3.3 px. Extra points (u, v, z) -> px:
# P1 (19.8, -1, 30.2) -> (310, 437), (28.1, -1, 30.2) -> (400, 424); fascia (20.1, -8.15, 26.2) -> (306, 447).
CHC_D = (34.11, 27.93)
_CS, _CAX = (-8.027, -23.755), (0.869, 0.495)
_CU = [2.355 + 3.05 * k for k in range(5)]
_REF1_PX = [(369.5, 566.5), (404, 567.5), (436.5, 567), (475.5, 566.5), (511.5, 565.5),
            (373, 745), (411.5, 745), (452, 746.5), (491.5, 748), (537.5, 750)]
_REF1_W = [(_CS[0] + _CAX[0] * u + CHC_D[0], _CS[1] + _CAX[1] * u + CHC_D[1], z)
           for z in (13.4, 0.0) for u in _CU]
CAMERAS = {
    "ref1_jgcab": (((70.97, -37.91, 3.33), (36.34, -8.68, 24.45), 39.6), (614, 768)),
}
# Street View (UC Geospatial photospheres, May 2026), 1280 x 800 screenshots; z = LiDAR ground + 2.5.
VIEWS = {
    "sv_se": ak.sv_cam(-1.48, -28.8, 1.1, 345, 10, 75, (1280, 800)),
    "sv_east": ak.sv_cam(55.1, -8.8, 1.1, 289, 10, 80, (1280, 800)),   # pano yaw off ~11 deg
    "sv_door": ak.sv_cam(30.19, -3.44, 1.1, 330, -5, 40, (1280, 800)),   # @51.0764172,-114.1291866,40y,330h,85t
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 280.0), (768, 768)),   # 90 m square, Esri crop
}
LO_MERGE = {"cf_aggregate": "cf_precast_cream", "cf_sandstone": "cf_precast_cream",
            "cf_mullion_black": "cf_glass_dark", "cf_mullion_silver": "cf_glass_dark",
            "cf_rooftop_mech": "cf_roof_gravel"}

# -------------------------------------------------------------------- BUILD ----
AGG, CREAM, STONE = "cf_aggregate", "cf_precast_cream", "cf_sandstone"
GLASS, BLACK, SILVER = "cf_glass_dark", "cf_mullion_black", "cf_mullion_silver"
GRAVEL, MECH = "cf_roof_gravel", "cf_rooftop_mech"

ST = 4.35                        # storey: roof deck 26.0 / 6 [lidar]; CHC uses the same 4.35 [CHC fit]
ZF = [ST * i for i in range(7)]
ROOF = 26.0                      # gravel roof deck [lidar 27.6 above datum]
TOP = 26.6                       # parapet / tooth tops [inferred]
FASCIA = (25.4, 26.2, 0.5)       # projecting fascia: bottom, top, depth [seen SV, fl]
BELOW = -1.8                     # SE ground is 1.6 m under F01 [lidar]; walls run a little lower
WIN = (2.1, 3.5)                 # window sill/head above each floor in the slots [seen SV detail]

# Slab: slot plane v -7.65 (SE) / 5.95 (NW), piers 0.4 proud; 1.4 m slots on a 3.05 m bay [plan]
U_W, U_E = -21.3, 20.1
V_S, V_N = -7.65, 5.95
PIER_D, SLOT_W = 0.4, 1.4
SE_SLOTS = [-18.85 + 3.05 * k for k in range(12)]      # slot centres [plan F01 saw-tooth]
NW_SLOTS = [-15.8 + 3.05 * k for k in range(12)]       # [plan F04 saw-tooth, approx.]

# West core (glass stair on its SE face) [plan F04, seen SV]; west face 5 cm short of CHE.
U_WW, V_WS, V_WN, U_WB = -25.65, -4.3, 9.3, -18.6
U_VEST, V_VEST = -21.1, 12.3     # F01 vestibule NW of the core [plan F01]

# East core: glass stair on the SE face, stone behind; F04-F06 overhang over the CHC roof and the
# P1 stone tower above [plan F04/P1, seen SV, ref1, fl]. East line stays 5+ cm off CHC.
E_SE, E_NE = (24.66, -7.1), (24.30, 7.65)
V_STAIR, V_P1S, V_CORE_N = -7.1, -1.0, 7.65
U_CORE_W, U_P1E = 19.8, 28.1
OVER_Z0 = 13.02                  # overhang walls start on the CHC roof (13.0): no gap under it [seen SV east]
P1_ROOF, P1_TOP = 29.9, 30.2     # [lidar 31.8-31.9 above datum]

PIER = (0.93, 0.92, 0.88)        # light grey-beige precast piers and fascia [seen SV, ref1]
PANEL = (0.76, 0.8, 0.84)         # aggregate spandrel panels: grey-beige, less orange than the texture [seen SV]
STONE_T = (0.62, 0.56, 0.5)      # brown-grey split-face stone [seen]
LIGHT = (0.9, 0.9, 0.88)         # light panels of the overhang [seen SV east]


# Entrances (OSM nodes in data/osm_paths.json, within ~3 m of the plan walls; no photo shows a door):
#  ent_NW: F01 vestibule NW front, OSM node (-24.8, -3.2) {entrance: yes} [position inferred: the node
#          sits on the core line, the vestibule front is the only F01 wall facing out; look inferred]:
#          2 leaves + sidelights, transom, silver frames, cream piers.
#  ent_SE: east glass stair SE face, OSM node (22.8, 4.8) {permissive, hinged, level 0} [seen sv 2026-07
#          sv_stair_door_zoom]: 3 leaves (single + pair), silver/grey frames, sidelights both sides, 3-pane
#          transom, flat grey lintel then dark glazing, stone jambs, low black rails both sides [seen sv 2026-07].
#          Sloped paved landing and rail run lengths [inferred]; the ground plane hides the 1.6 m drop.
#  ent_NE: NE F01 bump NW face, OSM node (15.3, 18.4) {permissive, hinged, level 0} [look inferred]:
#          single leaf, stone surround.
# Other OSM nodes within 60 m belong to CHE/CHC/CHF.
_VW = ak.walls(R([(-25.65, 9.3), (-21.1, 9.3), (-21.1, 12.3), (-25.65, 12.3)]))[2]
_ST = W((20.1, -7.1), (24.66, -7.1))
_NB = ak.walls(R([(19.9, 7.65), (24.3, 7.65), (24.3, 8.9), (19.9, 8.9)]))[2]


def eye(w, u, out, du, z=1.7):
    return ((w.p(u + du, out, z), w.p(u, 0, 1.6), 24.0), (1024, 640))


CAMERAS |= {"ent_NW": eye(_VW, 2.275, 10.0, -2.0), "ent_SE": eye(_ST, 2.28, 10.0, 2.0),
            "ent_NE": eye(_NB, 2.4, 8.0, 2.0)}

HALVES = sorted(ZF[1:6] + [z + ST / 2 for z in ZF[:6]])   # transoms: floors and mid-storeys


def e_at(v):
    return E_SE[0] + (E_NE[0] - E_SE[0]) * (v - E_SE[1]) / (E_NE[1] - E_SE[1])


def within(zs, z0, z1):
    return [z for z in zs if z0 + 0.1 < z < z1 - 0.1]


def slab_face(K, w, centres, b1, tall_top):
    """Pier/slot facade on the slot plane: piers (lo), panels + recessed windows per storey,
    fascia with a tooth over every pier, wall line up to TOP between the teeth."""
    slots = sorted((c - SLOT_W / 2, c + SLOT_W / 2) for c in centres)
    edges = [0.0] + [x for s in slots for x in s] + [w.L]
    z_pier = FASCIA[0] + 0.1                                   # into the fascia (no shared plane)
    with K.tinted(PIER):
        for a, b in zip(edges[::2], edges[1::2]):
            w.box(K, "lo", CREAM, a, b, BELOW, z_pier, 0, PIER_D)
            w.box(K, "lo", CREAM, a, b, FASCIA[1] - 0.01, TOP - 0.02, 0, FASCIA[2])   # tooth
        w.box(K, "lo", CREAM, 0, w.L, FASCIA[0], FASCIA[1], 0, FASCIA[2])
        for a, b in zip(edges[1::2], edges[2::2]):             # wall line between the teeth
            w.quad(K, "lo", CREAM, a, b, FASCIA[1], TOP)
    for i, (a, b) in enumerate(slots):
        rows = [(z + WIN[0], z + WIN[1]) for z in ZF[:6]]
        if tall_top:
            rows[-1] = (ZF[5] + 1.5, ZF[5] + WIN[1])           # taller F06 windows [seen fl, ref1]
        if b1 and 2 <= i <= 9:
            rows.insert(0, (-1.25, -0.45))                     # B1 windows over the low SE grade [seen SV]
        with K.tinted(PANEL):
            ak.punched(K, w, BELOW, z_pier, AGG, [(a + 0.08, b - 0.08, z0, z1) for z0, z1 in rows], GLASS,
                       depth=0.15, mullion=0.7, frame=BLACK, sill=AGG, u0=a, u1=b, mtag="hi")


def stone_wall(K, w, z0, z1, u0=0.0, u1=None):
    with K.tinted(STONE_T):
        w.quad(K, "lo", STONE, u0, w.L if u1 is None else u1, z0, z1)


def glazed(K, w, z0, z1, frame, jamb, mat, tint, transoms, mullion=1.3, door=None):
    """Full-height glazed stair: curtain between solid jambs, solid band above and below.
    door: opening top; the curtain starts there and entrance() fills 0..door between the jambs."""
    zc = z0 if door is None else door
    with K.tinted(tint):
        w.quad(K, "lo", mat, 0, jamb, BELOW, TOP)
        w.quad(K, "lo", mat, w.L - jamb, w.L, BELOW, TOP)
        w.quad(K, "lo", mat, jamb, w.L - jamb, BELOW, z0)
        w.quad(K, "lo", mat, jamb, w.L - jamb, z1, TOP)
    ak.curtain(K, w, zc, z1, GLASS, frame, jamb, w.L - jamb, mullion=mullion, transoms=within(transoms, zc, z1))
    if door is not None:
        ak.entrance(K, w, jamb, w.L - jamb, doors=3, head=2.4, top=door, recess=0.3, glass=GLASS, frame=frame,
                    wall=(STONE, STONE_T), stone=(STONE, STONE_T))
        for u in (jamb + 0.1, w.L - jamb - 0.1):                # low black rails each side of the landing [seen sv]
            w.box(K, "hi", BLACK, u - 0.025, u + 0.025, 0.85, 0.9, 0.5, 2.5)
            for o in (0.5, 1.5, 2.45):
                w.box(K, "hi", BLACK, u - 0.025, u + 0.025, 0.0, 0.9, o, o + 0.05)


def build():
    K = ak.Kit()
    K.tint[GRAVEL] = (0.85, 0.84, 0.82)
    floors, halves = ZF[1:6], HALVES

    # Slab faces [plan, seen SV 2026-05 (SE), fl 2011 (NW)].
    slab_face(K, W((U_W, V_S), (U_E, V_S)), [c - U_W for c in SE_SLOTS], True, True)
    slab_face(K, W((U_CORE_W, V_N), (U_WB, V_N)), [U_CORE_W - c for c in NW_SLOTS], False, True)
    with K.tinted(PIER):                                        # slab ends, NW bump of the west core
        W((U_W, V_WS), (U_W, V_S)).quad(K, "lo", CREAM, 0, V_WS - V_S, BELOW, TOP)
        W((U_E, V_S), (U_E, V_STAIR)).quad(K, "lo", CREAM, 0, V_STAIR - V_S, BELOW, TOP)
        W((U_WB, V_N), (U_WB, V_WN)).quad(K, "lo", CREAM, 0, V_WN - V_N, BELOW, TOP)

    # West core: glass stair on the SE face (silver frames), cream precast elsewhere [seen SV, inferred].
    glazed(K, W((U_WW, V_WS), (U_W, V_WS)), 0.0, 25.2, SILVER, 0.45, CREAM, (1, 1, 1), halves, 1.4)
    W((U_WW, V_WN), (U_WW, V_WS)).quad(K, "lo", CREAM, 0, V_WN - V_WS, BELOW, TOP)
    wn = W((U_WB, V_WN), (U_WW, V_WN))
    wn.quad(K, "lo", CREAM, 0, wn.L, BELOW, TOP)
    # F01 vestibule [plan F01]: glazed NW front [inferred].
    vest = R([(U_WW, V_WN), (U_VEST, V_WN), (U_VEST, V_VEST), (U_WW, V_VEST)])
    vw = ak.walls(vest)
    vw[1].quad(K, "lo", CREAM, 0, vw[1].L, BELOW, 4.0)
    vw[3].quad(K, "lo", CREAM, 0, vw[3].L, BELOW, 4.0)
    vw[2].quad(K, "lo", CREAM, 0, vw[2].L, BELOW, 0.0)
    vw[2].quad(K, "lo", CREAM, 0, vw[2].L, 3.3, 4.0)
    with K.tinted(PIER):                                        # piers either side of the entrance hole
        vw[2].quad(K, "lo", CREAM, 0, 0.35, 0.0, 3.3)
        vw[2].quad(K, "lo", CREAM, vw[2].L - 0.35, vw[2].L, 0.0, 3.3)
    ak.entrance(K, vw[2], 0.35, vw[2].L - 0.35, doors=2, head=2.4, top=3.3, recess=0.3, glass=GLASS,
                frame=SILVER, wall=(CREAM, PIER), stone=(CREAM, PIER))
    ak.parapet(K, vest, 3.7, 0.3, CREAM, CREAM, GRAVEL)

    # East glass stair on the SE face (silver/grey frames [seen sv 2026-07 stair_a]) between stone jambs [seen ref1, SV].
    glazed(K, W((U_E, V_STAIR), E_SE), 0.0, 25.4, SILVER, 0.5, STONE, STONE_T, halves, 1.15, door=3.0)
    ov_s = (e_at(V_P1S), V_P1S)
    stone_wall(K, W(E_SE, ov_s), BELOW, TOP)                    # east face of the stair [seen SV]
    stone_wall(K, W(ov_s, E_NE), BELOW, OVER_Z0 + 0.3)          # behind CHC (hidden)
    # Overhang over CHC: light panels SE/E [seen SV east], stone on the NW [seen fl].
    for w in (W(ov_s, (U_P1E, V_P1S)), W((U_P1E, V_P1S), (U_P1E, V_CORE_N))):
        with K.tinted(LIGHT):
            w.quad(K, "lo", CREAM, 0, w.L, OVER_Z0, ROOF)
            for z in floors[3:]:
                ak.band(K, w, z - 0.05, z + 0.05, 0.04, CREAM, 0.02, w.L - 0.02)
        stone_wall(K, w, ROOF, P1_TOP)
    # NW face of the east core and P1: stone with a full-height glass strip [seen fl].
    wcn = W((U_P1E, V_CORE_N), (U_CORE_W, V_CORE_N))
    g0, g1, gz0, gz1 = wcn.L - 3.8, wcn.L - 0.8, 4.4, 29.0      # strip at u 20.6..23.6
    stone_wall(K, wcn, OVER_Z0, P1_TOP, 0, U_P1E - E_NE[0])
    stone_wall(K, wcn, BELOW, P1_TOP, U_P1E - E_NE[0], g0)
    stone_wall(K, wcn, BELOW, P1_TOP, g1, wcn.L)
    stone_wall(K, wcn, BELOW, gz0, g0, g1)
    stone_wall(K, wcn, gz1, P1_TOP, g0, g1)
    ak.curtain(K, wcn, gz0, gz1, GLASS, BLACK, g0, g1, mullion=1.5, transoms=within(halves + [27.5], gz0, gz1))
    stone_wall(K, W((U_CORE_W, V_CORE_N), (U_CORE_W, V_N)), BELOW, P1_TOP)
    # P1 above the roof: west and SE faces, louvred plant panel at its SW corner [seen ref1, SV].
    stone_wall(K, W((U_CORE_W, V_N), (U_CORE_W, V_P1S)), ROOF, P1_TOP)
    p1s = W((U_CORE_W, V_P1S), ov_s)
    stone_wall(K, p1s, ROOF, P1_TOP)
    with K.tinted((0.55, 0.5, 0.45)):
        p1s.box(K, "md", MECH, 0.4, 3.4, ROOF + 0.6, P1_TOP - 0.6, 0, 0.05)
        for z in [ROOF + 0.8 + 0.25 * i for i in range(10)]:
            p1s.box(K, "hi", MECH, 0.4, 3.4, z, z + 0.04, 0.05, 0.14)
    p1 = R([(U_CORE_W, V_P1S), (U_P1E, V_P1S), (U_P1E, V_CORE_N), (U_CORE_W, V_CORE_N)])
    ak.parapet(K, p1, P1_ROOF, P1_TOP - P1_ROOF, STONE, STONE, GRAVEL, t=0.25)

    # Main roof: gravel inside a cream coping [seen Esri]; one ring for slab, cores and stair.
    roof = R([(U_W, V_S), (U_E, V_S), (U_E, V_STAIR), E_SE, ov_s, (U_CORE_W, V_P1S), (U_CORE_W, V_N),
              (U_WB, V_N), (U_WB, V_WN), (U_WW, V_WN), (U_WW, V_WS), (U_W, V_WS)])
    ak.parapet(K, roof, ROOF, TOP - ROOF, CREAM, CREAM, GRAVEL)
    # Long glazed ridge strip on the slab roof, SE of the centre line, framed by cross bars [seen Esri].
    ak.skylight(K, R([(-13.0, -2.7), (16.5, -2.7), (16.5, -1.3), (-13.0, -1.3)]), ROOF, 0.45, GLASS, CREAM)
    sw = W((-13.0, -2.7), (16.5, -2.7))
    for k in range(1, 20):
        u = k * sw.L / 20
        sw.box(K, "hi", CREAM, u - 0.12, u + 0.12, ROOF + 0.44, ROOF + 0.52, -1.4, 0, back=True)
    # NE F01 bump on the east core [plan F01].
    nb = R([(U_CORE_W + 0.1, V_CORE_N), (E_NE[0], V_CORE_N), (E_NE[0], 8.9), (U_CORE_W + 0.1, 8.9)])
    for i, w in enumerate(ak.walls(nb)[1:]):
        if i != 1:
            stone_wall(K, w, BELOW, 4.2)
            continue
        a, b = 1.1, 2.7                                         # entrance hole in the NW face
        stone_wall(K, w, BELOW, 4.2, 0, a)
        stone_wall(K, w, BELOW, 4.2, b, w.L)
        stone_wall(K, w, BELOW, 0.0, a, b)
        stone_wall(K, w, 2.5, 4.2, a, b)
        ak.entrance(K, w, a, b, doors=1, head=2.3, top=2.5, recess=0.2, glass=GLASS, frame=BLACK,
                    wall=(STONE, STONE_T), stone=(STONE, STONE_T))
    K.poly("lo", GRAVEL, nb, 4.2)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Craigie Hall Block D", storeys=6,
                  osm_crosscheck="way/4973053 (Craigie Hall, whole complex)",
                  footprint="UCalgary plan outlines CHD F01-F06, P1 placed by data/layout.json",
                  notes="Block D only; ends 5 cm short of CHE (W) and CHC (E); the F04-F06 "
                        "overhang and P1 stand on the CHC roof (walls from 13.02 m, no soffit).")


if __name__ == "__main__":
    main()
