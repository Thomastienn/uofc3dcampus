"""ENA exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ENA/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ENA.blend, ENA.glb (hi), ENA_md.glb, ENA_lo.glb, meta.json, renders/.
Faces follow Street View photo spheres of Jun-Jul 2026: folded aggregate bays between pale fins (E), a grooved
cream slab beside a smooth wall (S), blank khaki panels (N wing). See refpack/REFS.md.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import schulich  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/
# ref1 (Jgcab, SE, Dec 2016, also ENG's ref1): ENG's fitted camera (rms 7.6 px) moved into this frame
# by the ENG origin offset (-46.35, -11.29), z lowered 0.5 m for this model's floor-01 datum.
CAMERAS = {"ref1_jgcab_se": (((67.05, -110.89, 1.2), (-9.15, -84.19, 19.3), 21.5), (768, 469))}
# View-only: vo_E_far, vo_S_proj match refs/view_only/sv_E_far.png, sv_S_proj.png (fitted to them: Google's
# headings are 10-13 deg off here). View-only (UC Geospatial photo spheres in Google Street View, Jul 2026): refs/view_only/vo_sv*.png,
# screenshots 1280 x 800. x, y from the pano URL; z = LiDAR ground at the pano + 2.5 m.
VIEWS = {"vo_E_far": ak.sv_cam(29.91, -14.57, 1.54, 268.5, 0, 90, (1024, 462)),
         "vo_E_near": ak.sv_cam(17.1, -20.8, 0.8, 300, 0, 80, (1024, 462)),
         "vo_S_proj": ak.sv_cam(7.9, -51.7, 2.1, 349.5, 0, 80, (1024, 462)),
         "vo_sv0": ak.sv_cam(4.91, -46.5, 1.87, 10, 10, 90, (768, 480)),
         "vo_sv7": ak.sv_cam(30.88, -15.13, 0.11, 280, 15, 90, (768, 480)),
         "vo_sv11": ak.sv_cam(18.2, 31.1, 0.4, 215, 25, 110, (768, 480)),
         "vo_S_logo": ak.sv_cam(-4.87, -43.7, 1.87, 2, 22, 60, (1024, 640)),
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 500.0), (480, 864))}
LO_MERGE = {"cf_aggregate": "cf_stucco", "cf_precast_cream": "cf_stucco",
            "cf_trim_dark": "cf_glass_clear", "cf_roof_gravel": "cf_roof_white", "cf_rooftop_mech": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Engineering Block A (1960s, Schulich School of Engineering), the east block of the engineering
# complex. Block G (ENG) stands against its whole west side, Block B (ENB) against the north wing's
# north side, the ICT glass link at the NE corner of the south block. See refpack/REFS.md.
# z 0 = floor 01 = 1115.5 m asl (LiDAR datum 1111.79 + 3.7); heights from NRCan HRDEM 2020 [lidar].
AGG, CREAM, STUCCO = "cf_aggregate", "cf_precast_cream", "cf_stucco"
GLASS, DARK, MECH = "cf_glass_clear", "cf_trim_dark", "cf_rooftop_mech"
GRAVEL, MEMB = "cf_roof_gravel", "cf_roof_white"
# Shades of cf_stucco, from the sunlit parts of the 2026 photos:
PANEL = (0.89, 0.85, 0.79)       # E bays, pinkish exposed aggregate (cf_aggregate itself is far darker) [seen sv_E_near]
SMOOTH = (0.94, 0.92, 0.875)     # S wall and penthouse, cream [seen sv_S, sv_S_proj]
KHAKI = (0.8, 0.8, 0.755)        # N wing, greyer [seen sv_NE_face, sv_NE_door]

H = 4.3                          # storey F01-F03 [lidar roof / 3]
ROOF, TOP = 13.3, 13.7           # south block roof, parapet coping [lidar 1128.8 / 1129.2]
PH_TOP = 17.9                    # F04 penthouse parapet top [lidar 1133.0 + 0.4]
NW_ROOF, NE_ROOF = 11.5, 10.4    # north wing roof, west / east of the diagonal step [lidar]
E_BOT, S_BOT = -3.0, -1.2        # wall bottoms: east grade -1.4..-2.9, south plaza -0.4..+0.3 [lidar]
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


def pillows(K, w, ms, half, z0, z1, mat, valley, ridge, wins=(), glass=GLASS, frame=DARK, cap=None):
    """One storey of precast bays that fold out in a flat V: `valley` m off the wall at the bay edges
    (m -+ half), `ridge` m at the middle m; bays past the wall ends are cut there. wins: (u0, u1, z0, z1),
    each inside one half of a bay. Nothing for lo: its caller draws flat patches."""
    for m in ms:
        us = [max(m - half, 0.0)] + [m] * (0 < m < w.L) + [min(m + half, w.L)]
        o = [ridge - (ridge - valley) * abs(u - m) / half for u in us]
        for ua, ub, oa, ob in zip(us, us[1:], o, o[1:]):
            f = ak.Wall(w.p(ua, oa, 0)[:2], w.p(ub, ob, 0)[:2])
            k = f.L / (ub - ua)
            ops = [((a - ua) * k, (b - ua) * k, za, zb) for a, b, za, zb in wins if ua <= a and b <= ub]
            T = ak.Kit()
            T.shade = K.shade
            ak.punched(T, f, z0, z1, mat, ops, frame, depth=0.12)
            for key, fs in T.parts.items():
                if key[0] != "lo_only":
                    K.parts[key] += fs
                    K.cols[key] += T.cols[key]
            for a, b, za, zb in ops:                                 # pane in its frame, thick bottom rail
                f.quad(K, "md", glass, a + 0.07, b - 0.07, za + 0.2, zb - 0.07, o=-0.08)
        ring = [w.p(us[0], 0, 0)[:2], *(w.p(u, d, 0)[:2] for u, d in zip(us, o)), w.p(us[-1], 0, 0)[:2]]
        K.poly("md", mat, ring, z0, up=False)
        K.poly("md", cap or mat, ring, z1)
        for u, d, s in ((us[0], o[0], -1), (us[-1], o[-1], 1)):       # cut ends at the wall's corners
            if u in (0.0, w.L):
                K.face("md", mat, [w.p(u, 0, z0), w.p(u, d, z0), w.p(u, d, z1), w.p(u, 0, z1)],
                       (s * w.t[0], s * w.t[1], 0))


PB, PT = (0.7, 4.87, 9.02), (4.1, 8.25, 12.3)     # E bays, bottom / top per storey [seen sv_E_far, fitted camera]
CORNICE = 13.05


def east_face(K, w):
    """E face: 15 bays of folded aggregate panels per storey, F02 shifted by half a bay, with smooth pale
    fins one storey high that stand on the panels below and run up to the ones above; smooth cornice and
    foot ledge, folded too, with fins (teeth) between their bays. F01/F03: a window pair in every other
    bay, F02: one window per bay, in its N half [seen sv_E_far, sv_E_near, Jul 2026]."""
    n = 15
    p = w.L / n
    whole, mid = [i * p for i in range(n + 1)], [(i + 0.5) * p for i in range(n)]
    wins = [[], [], []]
    for i in range(n):
        for k, (a, b) in [(0, (0.13, 0.4)), (0, (0.6, 0.87)), (2, (0.13, 0.4)), (2, (0.6, 0.87))] * (i % 2 == 0) + [(1, (0.08, 0.36))]:
            wins[k].append(((i + a) * p, (i + b) * p, PB[k] + 0.53, PT[k] - 0.18))
    with K.tinted(PANEL):
        w.quad(K, "md", STUCCO, 0, w.L, -0.3, TOP)                    # wall behind panels and fins
        w.quad(K, "lo_only", STUCCO, 0, w.L, E_BOT, TOP)
        for k in range(3):
            pillows(K, w, whole if k == 1 else mid, p / 2, PB[k], PT[k], STUCCO, 0.12, 0.55, wins[k])
    w.quad(K, "md", CREAM, 0, w.L, E_BOT, -0.3)
    pillows(K, w, whole, p / 2, CORNICE, TOP - 0.02, CREAM, 0.35, 0.58, cap=DARK)
    pillows(K, w, whole, p / 2, -0.5, -0.04, CREAM, 0.32, 0.6)
    e = [0.13, *whole[1:-1], w.L - 0.13]
    for us, z0, z1, d in ((e, -0.04, PB[1], 0.62), (mid, PT[0], PB[2], 0.62), (e, PT[1], CORNICE, 0.62),
                          (mid, -0.75, PB[0], 0.64)):
        ak.piers(K, w, us, 0.25, z0, z1, d, CREAM)
        for u in us:
            w.quad(K, "lo_only", CREAM, u - 0.13, u + 0.13, z0, z1, o=0.06)
    for u in mid:
        w.box(K, "md", CREAM, u - 0.125, u + 0.125, PT[2], TOP + 0.2, 0, 0.66, back=True)
    w.quad(K, "lo_only", CREAM, 0, w.L, CORNICE, TOP, o=0.09)
    with K.tinted((0.5, 0.48, 0.46)):                                # lo: the shadow under each row
        for z0, z1 in ((-0.04, PB[0]), (PT[0], PB[1]), (PT[1], PB[2]), (PT[2], CORNICE)):
            w.quad(K, "lo_only", STUCCO, 0, w.L, z1 - 0.35, z1, o=0.03)
    for ws in wins:
        for a, b, z0, z1 in ws:
            w.quad(K, "lo_only", GLASS, a, b, z0, z1, o=0.05)


def slab_face(K, w):
    """SE projection, S face: smooth cream panels 0.79 m wide between narrow aggregate grooves; the grooves
    shift by half a panel in a short row at each floor; plain cornice that leans out [seen sv_S_proj, Jun 2026]."""
    n, g, c0 = 10, 0.065, 13.0
    p = w.L / n
    w.quad(K, "md", AGG, 0, w.L, 0.45, c0)                           # groove floor
    with K.tinted((0.6, 0.6, 0.6)):
        w.quad(K, "md", AGG, 0, w.L, S_BOT, 0.45)                    # dark foot under the panels
    w.quad(K, "lo_only", CREAM, 0, w.L, S_BOT, TOP)
    for z0, z1, half in ((0.45, 3.75, 0), (3.75, 4.7, 1), (4.7, 7.95, 0), (7.95, 8.85, 1), (8.85, 12.15, 0), (12.15, c0, 1)):
        cuts = [(i + half / 2) * p for i in range(1 - half, n)]
        for a, b in zip([-g, *cuts], [*cuts, w.L + g]):
            a, b = a + g, b - g
            w.quad(K, "md", CREAM, a, b, z0, z1, o=0.08)
            for u, s in ((a, -1), (b, 1)):
                K.face("md", CREAM, [w.p(u, 0, z0), w.p(u, 0.08, z0), w.p(u, 0.08, z1), w.p(u, 0, z1)], (s * w.t[0], s * w.t[1], 0))
        with K.tinted((0.72, 0.68, 0.64)):
            for u in cuts:
                w.quad(K, "lo_only", CREAM, u - g, u + g, z0, z1, o=0.03)
    zt = TOP - 0.02
    K.face("md", CREAM, [w.p(0, 0, 0.45), w.p(w.L, 0, 0.45), w.p(w.L, 0.08, 0.45), w.p(0, 0.08, 0.45)], (0, 0, -1))
    K.face("md", CREAM, [w.p(0, 0.08, c0), w.p(w.L, 0.08, c0), w.p(w.L, 0.32, zt), w.p(0, 0.32, zt)], (*w.n, 0))
    K.face("md", DARK, [w.p(0, 0, zt), w.p(w.L, 0, zt), w.p(w.L, 0.32, zt), w.p(0, 0.32, zt)], (0, 0, 1))
    for u, s in ((0, -1), (w.L, 1)):
        K.face("md", CREAM, [w.p(u, 0, c0), w.p(u, 0.08, c0), w.p(u, 0.32, zt), w.p(u, 0, zt)], (s * w.t[0], s * w.t[1], 0))


def south_face(K, w_ph, w_lo):
    """SW part S face: smooth cream, penthouse flush above; one door pair, two louvres [seen sv_S, sv_S_proj].
    Door pair at u 5.9..8.1 (x -4.0..-1.8) [seen sv0]; OSM entrance node (-2.1, -29.1): entrance=yes,
    door=double, locked=yes, access=permissive [OSM]. Two near-black solid leaves, flush dark frame, no
    transom, no canopy, steps, ramp or opener (only a small wall light, not modelled) [seen sv S Jun 2026].
    School name and gear high on the penthouse part [seen SV Jul 2026, 51.0798617,-114.1314731 looking up]."""
    d0, d1, top = 5.9, 8.1, 2.6                                     # facade hole d0..d1 x 0..top
    for u0, u1, z0, z1 in ((0, d0, S_BOT, PH_TOP), (d1, w_ph.L, S_BOT, PH_TOP), (d0, d1, S_BOT, 0.0), (d0, d1, top, PH_TOP)):
        with K.tinted(SMOOTH):
            w_ph.quad(K, "lo", STUCCO, u0, u1, z0, z1)
    with K.tinted(SMOOTH):
        w_lo.quad(K, "lo", STUCCO, 0, w_lo.L, S_BOT, TOP)
    with K.tinted((0.62, 0.58, 0.52)):                              # louvres
        w_ph.box(K, "md", MECH, 0.5, 1.3, 3.1, 4.3, 0, 0.05)
        w_lo.box(K, "md", MECH, 0.6, 1.6, 11.7, 12.7, 0, 0.05)
    schulich(K, w_ph, 3.0, 5.15, 15.1, 0.55, (6.2, 15.0, 1.12), mat=CREAM)
    ak.entrance(K, w_ph, d0, d1, z=0.0, doors=2, leaf=0.95, head=2.4, top=top, recess=0.2, glass=DARK,
                frame=DARK, wall=(STUCCO, SMOOTH))


def north_wing_east(K, w):
    """N wing E face: blank khaki panels (lecture theatre) with hairline joints and two pale vent hoods
    near grade; the ICT link stands against u < 4.4 [seen sv_NE_face, sv_NE_door, Jul 2026]."""
    u0, top = 4.4, NE_ROOF + 0.5
    with K.tinted(KHAKI):
        w.quad(K, "lo", STUCCO, 0, w.L, E_BOT, top)
        with K.tinted((0.5, 0.48, 0.45)):
            for z in (-0.55, 3.05, 6.65):
                ak.band(K, w, z - 0.0125, z + 0.0125, 0.012, STUCCO, u0, w.L, tag="hi")
            ak.piers(K, w, [7.7, 13.3, 18.9, 24.5], 0.025, E_BOT, top - 0.1, 0.01, STUCCO, tag="hi")
    for u in (14.55, 17.1):
        w.box(K, "hi", MECH, u, u + 0.45, -1.4, -0.95, 0, 0.3)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.945, 0.95, 0.95)                               # smooth fins, ledges, SE projection
    K.tint[MEMB] = (0.8, 0.8, 0.8)
    for r in (SB, ROOF_SB, PH, NW, NE, STAIR):
        assert mk.area(r) > 0, "rings are CCW"

    w = ak.walls(SB)       # 0 S (penthouse part) 1 S 2 W of SE projection 3 S of SE projection 4 E 5 N (ICT) 6 N 7 W
    south_face(K, w[0], w[1])
    w[2].quad(K, "lo", CREAM, 0, w[2].L, S_BOT, TOP)                 # smooth, blank [seen sv_S]
    slab_face(K, w[3])
    east_face(K, w[4])
    with K.tinted(PANEL):
        w[5].quad(K, "lo", STUCCO, 0, w[5].L, E_BOT, TOP)            # behind and under the ICT link
        w[6].quad(K, "lo", STUCCO, 0, w[6].L, NW_ROOF, TOP)          # above the north wing roof
        # party walls (ENG, ENB): plain
        w[7].quad(K, "lo", STUCCO, 0, w[7].L, W_BOT, TOP)              # down to ENG's sunken court, hidden by ENG
        for r in (NW, NE):
            ak.walls(r)[2].quad(K, "lo", STUCCO, 0, ak.walls(r)[2].L, E_BOT, NW_ROOF + 0.4 if r is NW else NE_ROOF + 0.5)
        nwest = ak.walls(NW)[3]
        nwest.quad(K, "lo", STUCCO, 0, nwest.L, E_BOT, NW_ROOF + 0.4)
    ak.parapet(K, ROOF_SB, ROOF, TOP - ROOF, CREAM, DARK, MEMB)      # dark flashing on every parapet [seen sv_S_proj]

    # F04 penthouse: S face is the S facade above; E and N faces smooth cream [inferred], W on ENG.
    pw = ak.walls(PH)
    with K.tinted(SMOOTH):
        for i in (1, 2, 3):
            pw[i].quad(K, "lo", STUCCO, 0, pw[i].L, TOP if i == 3 else ROOF, PH_TOP)
    pw[1].box(K, "hi", MECH, 3.0, 6.0, ROOF + 1.0, ROOF + 3.0, 0, 0.05)   # louvre [inferred]
    ak.parapet(K, PH, PH_TOP - 0.4, 0.4, CREAM, DARK, MEMB)

    # north wing (F01-F02 lecture theatre): two roof levels split by a diagonal step [lidar, sat]
    nw, ne = ak.walls(NW), ak.walls(NE)
    north_wing_east(K, ne[1])
    with K.tinted(KHAKI):
        nw[1].quad(K, "lo", STUCCO, 0, nw[1].L, NE_ROOF, NW_ROOF + 0.4)   # step wall over the low roof
    ak.parapet(K, NW, NW_ROOF, 0.4, CREAM, DARK, GRAVEL)
    ak.parapet(K, NE, NE_ROOF, 0.5, CREAM, DARK, GRAVEL)
    with K.tinted(KHAKI):
        ak.prism(K, mk.ring(STAIR), NE_ROOF, 12.6, STUCCO, MEMB)

    # rooftop units [lidar 1.4-1.6 m above the roof, sat]
    ak.prism(K, mk.rect(-5.5, -7.5, 4.0, 13.0), ROOF, ROOF + 1.6, MECH, MECH, tag="hi")
    ak.prism(K, mk.rect(-0.5, 6.2, 5.0, 5.0), ROOF, ROOF + 1.4, MECH, MECH, tag="hi")
    ak.prism(K, mk.rect(-4.5, -22.0, 3.0, 4.0), PH_TOP - 0.4, PH_TOP + 0.8, MECH, MECH, tag="hi")

    # ramp landing with a light blue railing at the E face [seen sv_E_far, sv_E_near: its corners meet at
    # y -6.9..-2.1, 3 m out, top -0.55]
    land = ak.Wall((11.8, -6.9), (11.8, -2.1))
    with K.tinted((0.83, 0.82, 0.8)):
        land.box(K, "hi", STUCCO, 0, land.L, E_BOT, -0.55, 0.02, 3.0)
    with K.tinted((0.5, 0.74, 1.0)):
        ak.railing(K, [land.p(u, o, 0)[:2] for u, o in ((0.1, 0.8), (0.1, 2.9), (land.L - 0.1, 2.9))], -0.55, MECH)
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 125, 32), (640, 480)), **CAMERAS}   # from the SE: the E face
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Engineering Block A", storeys=3,
                  notes="z 0 = floor 01 (1115.5 m asl); west side clipped at x -9.9 against ENG")


if __name__ == "__main__":
    main()
