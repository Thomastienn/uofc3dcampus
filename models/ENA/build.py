"""ENA exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ENA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ENA.blend, ENA.glb (hi), ENA_md.glb, ENA_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/
# ref1 (Jgcab, SE, Dec 2016, also ENG's ref1): ENG's fitted camera (rms 7.6 px) moved into this frame
# by the ENG origin offset (-46.35, -11.29), z lowered 0.5 m for this model's floor-01 datum.
CAMERAS = {"ref1_jgcab_se": (((67.05, -110.89, 1.2), (-9.15, -84.19, 19.3), 21.5), (768, 469))}
# View-only (UC Geospatial photo spheres in Google Street View, Jul 2026): refs/view_only/vo_sv*.png,
# screenshots 1280 x 800. x, y from the pano URL; z = LiDAR ground at the pano + 2.5 m.
VIEWS = {"vo_sv0": ak.sv_cam(4.91, -46.5, 1.87, 10, 10, 90, (768, 480)),
         "vo_sv7": ak.sv_cam(30.88, -15.13, 0.11, 280, 15, 90, (768, 480)),
         "vo_sv11": ak.sv_cam(18.2, 31.1, 0.4, 215, 25, 110, (768, 480)),
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 500.0), (480, 864))}
LO_MERGE = {"cf_concrete_ribbed": "cf_aggregate", "cf_precast_cream": "cf_aggregate",
            "cf_trim_dark": "cf_glass_clear", "cf_roof_gravel": "cf_roof_white", "cf_rooftop_mech": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Engineering Block A (1960s, Schulich School of Engineering), the east block of the engineering
# complex. Block G (ENG) stands against its whole west side, Block B (ENB) against the north wing's
# north side, the ICT glass link at the NE corner of the south block. See refpack/REFS.md.
# z 0 = floor 01 = 1115.5 m asl (LiDAR datum 1111.79 + 3.7); heights from NRCan HRDEM 2020 [lidar].
AGG, RIB, CREAM = "cf_aggregate", "cf_concrete_ribbed", "cf_precast_cream"
GLASS, DARK, MECH = "cf_glass_clear", "cf_trim_dark", "cf_rooftop_mech"
GRAVEL, MEMB = "cf_roof_gravel", "cf_roof_white"
KHAKI = (0.8, 0.78, 0.68)        # north wing panels, greyer than the aggregate [seen sv9/sv11]

H = 4.3                          # storey F01-F03 [lidar roof / 3]
ROOF, TOP = 13.3, 13.7           # south block roof, parapet coping [lidar 1128.8 / 1129.2]
PH_TOP = 17.9                    # F04 penthouse parapet top [lidar 1133.0 + 0.4]
NW_ROOF, NE_ROOF = 11.5, 10.4    # north wing roof, west / east of the diagonal step [lidar]
E_BOT, S_BOT = -3.0, -0.6        # wall bottoms: east grade -1.4..-2.9, south plaza -0.4..+0.3 [lidar]
W_BOT = -4.4                     # W party wall bottom = ENG GR (B1 court); dtm at x0 is -3.2..-4.1

X0 = -9.9                        # west clip: ENG's east face (models/ENG) is x -9.95 here
SB = [(X0, -29.17), (0.1, -29.12), (3.66, -29.09), (3.74, -35.24), (11.6, -35.34), (11.88, 10.05),
      (9.12, 10.06), (X0, 10.06)]                                  # south block, OSM way/270493217
ROOF_SB = [(0.1, -29.12), (3.66, -29.09), (3.74, -35.24), (11.6, -35.34), (11.88, 10.05), (9.12, 10.06),
           (X0, 10.06), (X0, -15.8), (0.1, -15.8)]                 # south block roof minus the penthouse
PH = [(X0, -29.17), (0.1, -29.12), (0.1, -15.8), (X0, -15.8)]     # F04 penthouse [plan F04, lidar]
NW = [(X0, 10.06), (5.8, 10.06), (0.6, 35.98), (X0, 35.98)]       # north wing, high roof [lidar]
NE = [(5.8, 10.06), (9.12, 10.06), (9.24, 35.98), (0.6, 35.98)]   # north wing, low roof [lidar]
STAIR = [(4.2, 30.0), (8.85, 30.0), (8.85, 35.75), (4.2, 35.75)]   # NE roof box [sat]
_S = ak.walls(SB)[0]
CAMERAS["ent_S_sv"] = ak.sv_cam(-2.0, -45.0, 2.0, 5, 0, 80, (768, 346))   # view-only: renders/view_only/
CAMERAS["ent_S"] = ((_S.p(5.0, 9.0, 1.7), _S.p(7.0, 0, 1.6), 24.0), (1024, 640))   # eye level, door pair


def shifted(w, o):
    """Wall parallel to w, o metres out."""
    return ak.Wall(w.p(0, o, 0)[:2], w.p(w.L, o, 0)[:2])


def punched_lo(K, w, z0, z1, mat, ops, glass, lo=None, **kw):
    """ak.punched without its lo stand-in (one glass band across each window row): the lo tier gets
    one dark quad per window on the flat wall `lo` (default w). shortcut: kit gap (1), drop once the kit fixes it."""
    T = ak.Kit()
    T.shade = K.shade
    ak.punched(T, w, z0, z1, mat, ops, glass, **kw)
    for key, fs in T.parts.items():
        if key[0] != "lo_only":
            K.parts[key] += fs
            K.cols[key] += T.cols[key]
    for a, b, za, zb, *_ in ops:
        (lo or w).quad(K, "lo_only", glass, a, b, za, zb, o=0.03)


def east_face(K, w):
    """E face: exposed-aggregate pillow panels between deep fins, 15 bays, F01/F03 with a window pair
    in every other bay, F02 one window per bay [seen sv7]."""
    n, fin = 15, 0.3
    p = w.L / n
    w.quad(K, "lo_only", AGG, 0, w.L, E_BOT, TOP + 0.1)
    w.quad(K, "md", AGG, 0, w.L, E_BOT, TOP)                         # wall behind panels and fins
    front = shifted(w, 0.3)
    for k in range(3):
        zf = k * H
        ops = []
        for i in range(n):
            c = (i + 0.5) * p
            if k == 1:
                ops.append((c - 0.45, c + 0.45, zf + 0.8, zf + 3.5))
            elif i % 2 == 0:
                ops += [(c - 1.1, c - 0.25, zf + 0.8, zf + 3.5), (c + 0.25, c + 1.1, zf + 0.8, zf + 3.5)]
        z1 = TOP - 0.15 if k == 2 else zf + H - 0.2
        punched_lo(K, front, zf + 0.3, z1, AGG, ops, GLASS, lo=w, depth=0.2, frame=DARK, sill=DARK)
        # sloped underside of the panel row: wall (o 0) at zf - 0.2 out to the panel face at zf + 0.3
        K.face("md", AGG, [w.p(0, 0, zf - 0.2), w.p(w.L, 0, zf - 0.2), w.p(w.L, 0.3, zf + 0.3),
                           w.p(0, 0.3, zf + 0.3)], (w.n[0], w.n[1], -1))
    us = [fin / 2] + [i * p for i in range(1, n)] + [w.L - fin / 2]
    ak.piers(K, w, us, fin, E_BOT, TOP - 0.1, 0.6, AGG)
    with K.tinted((0.92, 0.91, 0.88)):
        ak.band(K, w, -0.75, -0.25, 0.35, AGG)                       # plinth band under F01
    ak.band(K, w, TOP - 0.15, TOP + 0.1, 0.65, AGG, -0.05, w.L + 0.05)   # coping over fins and panels


def ribbed_face(K, w, z1):
    """SE projection S/W faces: blank fluted precast with deep vertical ribs [seen sv0]."""
    w.quad(K, "lo", RIB, 0, w.L, S_BOT, z1)
    k = max(2, round(w.L / 1.6))
    ak.piers(K, w, [(i + 0.5) * w.L / k for i in range(k)], 0.2, S_BOT, z1 - 0.25, 0.12, RIB)
    ak.band(K, w, z1 - 0.15, z1 + 0.1, 0.3, AGG, -0.05, w.L + 0.05)


def south_face(K, w_ph, w_lo):
    """SW part S face: smooth cream panels, penthouse flush above; one door pair, two louvres [seen sv0, sv2].
    Door pair at u 5.9..8.1 (x -4.0..-1.8) [seen sv0]; OSM entrance node (-2.1, -29.1): entrance=yes,
    door=double, locked=yes, access=permissive [OSM]. Two near-black solid leaves, flush dark frame, no
    transom, no canopy, steps, ramp or opener (only a small wall light, not modelled) [seen sv S Jun 2026].
    The Schulich logo is not modelled (signage)."""
    d0, d1, top = 5.9, 8.1, 2.6                                     # facade hole d0..d1 x 0..top
    for u0, u1, z0, z1 in ((0, d0, S_BOT, PH_TOP), (d1, w_ph.L, S_BOT, PH_TOP), (d0, d1, S_BOT, 0.0), (d0, d1, top, PH_TOP)):
        w_ph.quad(K, "lo", CREAM, u0, u1, z0, z1)
    w_lo.quad(K, "lo", CREAM, 0, w_lo.L, S_BOT, TOP)
    w_ph.box(K, "hi", MECH, 1.0, 2.2, 1.0, 2.0, 0, 0.05)
    w_lo.box(K, "hi", MECH, 1.5, 2.5, 10.4, 11.2, 0, 0.05)
    ak.entrance(K, w_ph, d0, d1, z=0.0, doors=2, leaf=0.95, head=2.4, top=top, recess=0.2, glass=DARK,
                frame=DARK, wall=CREAM)


def north_wing_east(K, w):
    """N wing E face: blank khaki precast panels (lecture theatre) with dark joints, ICT link over
    u < 4.4 [seen sv9, sv11]."""
    u0, top = 4.4, NE_ROOF + 0.5
    with K.tinted(KHAKI):
        w.quad(K, "lo", CREAM, u0, w.L, E_BOT, top)
    with K.tinted((0.6, 0.6, 0.6)):
        for z in (0.2, 3.7, 7.2):
            ak.band(K, w, z - 0.015, z + 0.015, 0.012, DARK, u0, w.L, tag="hi")
        ak.piers(K, w, [u0 + 3.0 * i for i in range(1, int((w.L - u0) / 3.0) + 1)], 0.03, E_BOT, top - 0.1,
                 0.012, DARK, tag="hi")
    for u in (12.0, 15.0):                                           # small wall vents near grade
        w.box(K, "hi", MECH, u, u + 0.4, -1.8, -1.4, 0, 0.25)


def build():
    K = ak.Kit()
    K.tint[AGG] = (0.86, 0.85, 0.85)                                  # warm beige aggregate
    K.tint[RIB] = (0.84, 0.83, 0.82)
    K.tint[CREAM] = (0.84, 0.83, 0.86)
    K.tint[MEMB] = (0.8, 0.8, 0.8)
    for r in (SB, ROOF_SB, PH, NW, NE, STAIR):
        assert mk.area(r) > 0, "rings are CCW"

    w = ak.walls(SB)       # 0 S (penthouse part) 1 S 2 W of SE projection 3 S of SE projection 4 E 5 N (ICT) 6 N 7 W
    south_face(K, w[0], w[1])
    ribbed_face(K, w[2], TOP)
    ribbed_face(K, w[3], TOP)
    east_face(K, w[4])
    w[5].quad(K, "lo", AGG, 0, w[5].L, NW_ROOF, TOP)                 # above the ICT link (its roof ~11)
    w[6].quad(K, "lo", AGG, 0, w[6].L, NW_ROOF, TOP)                 # above the north wing roof
    with K.tinted((0.85, 0.85, 0.85)):                               # party walls (ENG, ENB): plain
        w[7].quad(K, "lo", AGG, 0, w[7].L, W_BOT, TOP)              # down to ENG's sunken court, hidden by ENG
        for r in (NW, NE):
            ak.walls(r)[2].quad(K, "lo", AGG, 0, ak.walls(r)[2].L, E_BOT, NW_ROOF + 0.4 if r is NW else NE_ROOF + 0.5)
        nwest = ak.walls(NW)[3]
        nwest.quad(K, "lo", AGG, 0, nwest.L, E_BOT, NW_ROOF + 0.4)
    ak.parapet(K, ROOF_SB, ROOF, TOP - ROOF, AGG, AGG, MEMB)

    # F04 penthouse: S face is the S facade above; E and N faces smooth cream [inferred], W on ENG.
    pw = ak.walls(PH)
    for i in (1, 2, 3):
        pw[i].quad(K, "lo", CREAM, 0, pw[i].L, TOP if i == 3 else ROOF, PH_TOP)
    pw[1].box(K, "hi", MECH, 3.0, 6.0, ROOF + 1.0, ROOF + 3.0, 0, 0.05)   # louvre [inferred]
    ak.parapet(K, PH, PH_TOP - 0.4, 0.4, CREAM, AGG, MEMB)

    # north wing (F01-F02 lecture theatre): two roof levels split by a diagonal step [lidar, sat]
    nw, ne = ak.walls(NW), ak.walls(NE)
    north_wing_east(K, ne[1])
    with K.tinted(KHAKI):
        nw[1].quad(K, "lo", CREAM, 0, nw[1].L, NE_ROOF, NW_ROOF + 0.4)   # step wall over the low roof
    ak.parapet(K, NW, NW_ROOF, 0.4, CREAM, AGG, GRAVEL)
    ak.parapet(K, NE, NE_ROOF, 0.5, CREAM, AGG, GRAVEL)
    with K.tinted(KHAKI):
        ak.prism(K, mk.ring(STAIR), NE_ROOF, 12.6, CREAM, MEMB)

    # rooftop units [lidar 1.4-1.6 m above the roof, sat]
    ak.prism(K, mk.rect(-5.5, -7.5, 4.0, 13.0), ROOF, ROOF + 1.6, MECH, MECH, tag="hi")
    ak.prism(K, mk.rect(-0.5, 6.2, 5.0, 5.0), ROOF, ROOF + 1.4, MECH, MECH, tag="hi")
    ak.prism(K, mk.rect(-4.5, -22.0, 3.0, 4.0), PH_TOP - 0.4, PH_TOP + 0.8, MECH, MECH, tag="hi")

    # NE ramp landing with blue railing at the E face's north end [seen sv6, sv7]; 2 m deep: dsm
    # landing ends ~2 m past the dsm roof edge, the OSM ramp (way 1174102423) runs just east of it
    land = shifted(ak.Wall((11.9, 1.5), (11.9, 8.5)), 0.65)
    with K.tinted((0.98, 0.97, 0.95)):
        land.box(K, "hi", AGG, 0, 7.0, E_BOT, -1.4, 0, 2.0)
    with K.tinted((0.45, 0.7, 0.95)):
        ak.railing(K, [land.p(0, 2.0, 0)[:2], land.p(7.0, 2.0, 0)[:2]], -1.4, MECH)
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 125, 32), (640, 480)), **CAMERAS}   # from the SE: the E face
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Engineering Block A", storeys=3,
                  notes="z 0 = floor 01 (1115.5 m asl); west side clipped at x -9.9 against ENG")


if __name__ == "__main__":
    main()
