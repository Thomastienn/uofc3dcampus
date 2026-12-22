"""ENB (Engineering Block B) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ENB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ENB.blend, ENB.glb (hi), ENB_md.glb, ENB_lo.glb, meta.json, renders/.
"""

import math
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
REFS = 0                         # committable reference photos in refs/
# Heights in this file are above grade (LiDAR datum + 0.15 = 1111.15 m asl). build() lowers the model by F01
# so z 0 = floor 01 = 1115.5 m asl, the datum of ENA, ENC, ENG (data/terrain.json places all EN* there).
F01 = 4.35
CAMERAS = {}                     # overview set in main() (from the NE: the S and W faces are party walls); ent_E in build
# view-only Street View (UC Geospatial photo spheres, Jul 2026), refs/view_only/sv_ne2.png; vo_top vs vo_esri_top.jpg
VIEWS = {"vo_N_225": ak.sv_cam(27.12, 30.54, 3.06 - F01, 228.3, 0.7, 80, (1024, 462)),   # sv_N_225.png, fitted, rms 1.5 px
         "vo_sv_sign": ak.sv_cam(27.13, 30.87, 2.93 - F01, 217.96, 18.89, 40, (1280, 800)),   # the E-face sign
         "vo_sv_ne": ak.sv_cam(30.76, 36.78, 1.92 - F01, 225.96, 7.25, 47.5, (1280, 720)),   # fitted, rms 2.8 px
         # E doors close-up, pano @51.0805999,-114.131038 t85 vfov30, heading 286 (URL h322 puts the doors off-frame; fitted so the double door sits where the photo has it) (refs/view_only/sv_E_doors_zoom.png)
         "vo_E_doors": ak.sv_cam(29.9, -9.44, 0.0, 286.0, -5.0, 30.0, (1280, 577)),
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.01, 0.0), 485.0), (512, 512))}
LO_MERGE = {"cf_aggregate": "cf_stucco", "cf_precast_cream": "cf_stucco", "cf_concrete_board": "cf_stucco",
            "cf_ribbed_silver": "cf_roof_white", "cf_rooftop_mech": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Engineering Block B (1960s precast block, reclad E face). Footprint: OSM way/270493216 squared
# off, 5 cm inside ENC's E wall (x -23.4) and ENA's N wall (y -11.3). Heights: NRCan HRDEM LiDAR
# (2020), datum + 0.15 m = z 0 (grade on the E and N sides). Faces: Street View photo spheres
# (UC Geospatial, Jul 2026): E face grey-tan stucco, nearly blank; N face (plaza) folded exposed-aggregate
# panels, shifted by half a bay per row, between bold smooth fins; F04 set back, light ribbed metal.
XW, XE, YS, YN = -23.35, 15.25, -11.25, 12.12
ROOF, PTOP = 17.6, 18.3          # E half (F01-F03) roof / parapet top [lidar 17.8 / 18.2-18.4]
F4X, F4Y = -4.2, 6.8             # F04 block: x XW..F4X, y YS..F4Y [lidar; plan says -5.2, 6.05]
ROOF4, PTOP4 = 23.2, 24.1        # [lidar 23.3 / 24.0-24.4]
# plant penthouse x XW..PHX, y PHS..PHY, top (26.0 above F01, as ENC's part) [lidar shoulders]: one box with
# ENC's part W of XW; its S strip stands on ENG's roof (18.6 above F01)
PHX, PHS, PHY, PH = -12.63, -13.43, 0.92, 30.35
ENG_ROOF = 18.6 + F01
# N face, all from sv_N_225 through a fitted camera (rms 1.5 px): fins every BAY m, storey rows of panels
BAY, FIN0 = 3.145, 0.27
PB, PT = (4.55, 8.87, 13.05), (8.05, 12.25, 16.4)      # bottom / top of each row
LEDGE, CORNICE = 3.75, 17.15
STUCCO, AGG, SMOOTH = "cf_stucco", "cf_aggregate", "cf_precast_cream"
GLASS, BASE = "cf_glass_clear", "cf_concrete_board"
TAN = (0.87, 0.865, 0.835)       # E-face stucco, grey-tan (190, 183, 165) in the 2026 photos [seen sv_N_225, sv_E_double]
TEAL = (0.62, 0.72, 0.68)        # green-grey panes [seen sv_N_225, sv_entE]
PANEL = (0.98, 0.98, 0.93)        # N-face aggregate, brown-tan [seen sv_entE]
LO_PANEL = (0.7, 0.66, 0.6)      # the same colour on lo's stucco
FRAME = (0.3, 0.29, 0.28)        # near-black window frames [seen sv_N_225]
SHED = (0.92, 0.93, 0.95)
_E = ak.walls([(XE, YS), (XE, YN), (XW, YN), (XW, YS)])[0]
CAMERAS["ent_E"] = ((_E.p(6.5, 10.0, 1.7 - F01), _E.p(7.0, 0, 1.2 - F01), 24.0), (1024, 640))   # eye level, doors


def punched_lo(K, w, z0, z1, mat, openings, glass, **kw):
    """ak.punched, but the lo stand-in is the plain wall with each opening as a flat patch just in
    front (the kit's stand-in fills a whole row band with glass, wrong for staggered windows)."""
    n0 = {k: len(v) for k, v in K.parts.items() if k[0] == "lo_only"}
    ak.punched(K, w, z0, z1, mat, openings, glass, **kw)
    for k in [k for k in K.parts if k[0] == "lo_only"]:
        del K.parts[k][n0.get(k, 0):]
        del K.cols[k][n0.get(k, 0):]
    w.quad(K, "lo_only", mat, kw.get("u0", 0.0), kw.get("u1") or w.L, z0, z1)
    for o in openings:
        w.quad(K, "lo_only", o[4] if len(o) > 4 else glass, o[0], o[1], o[2], o[3], o=0.02)


def pillows(K, w, ms, half, z0, z1, mat, valley, ridge, wins=(), glass=GLASS, frame=BASE, cap=None):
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
            T.cols[("md", frame)] = [FRAME] * len(ops)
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


def east_face(K, w):
    """Stucco, near blank: 4 small windows high up, two doors, two louvres, hairline joints, concrete plinth,
    paler strip at the S end [seen sv_N_225, sv_E_double, Jul 2026].
    Doors [seen sv_E_doors_zoom 2026-05 + sv_c250/sv_c310, position seen, exact u not measured; OSM node (15.3, 1.4) entrance=yes access=permissive lies
    ~3 m N of the double door]: single at u 4.15..5.45 (head 2.3), double at u 7.3..9.5 (head 2.5). Solid grey
    leaves, the double with one small square vision panel each [seen sv 2026-05]; no canopy [seen sv: only a flat
    sign plate + camera], flush with the forecourt, no steps. Wall N of the double door is blank [seen sv]. Frame
    colour grey [seen]; transom none.
    Schulich School of Engineering name and gear high at the N end [seen sv_N_225 pano, vfov 40 h215 t108, Jul 2026],
    u and z from a camera fitted on the windows and louvres (rms 4 px)."""
    wins = [(12.95 + 1.62 * i, 13.85 + 1.62 * i, 10.0, 12.05) for i in range(4)]
    h1, h2, t1, t2 = (4.15, 5.45), (7.3, 9.5), 2.4, 2.6               # facade holes at floor 0
    with K.tinted(TAN):
        for u0, u1, z0, ops in ((0, h1[0], 0, []), (h1[1], h2[0], 0, []), (h2[1], w.L, 0, wins),
                                (*h1, t1, []), (*h2, t2, [])):
            punched_lo(K, w, z0, PTOP, STUCCO, ops, GLASS, depth=0.12, u0=u0, u1=u1)
    door = ("cf_precast_cream", (0.42, 0.43, 0.45))                 # flat mid-grey leaf, no ribs [seen sv_E_doors_zoom]
    ak.entrance(K, w, *h1, doors=1, head=2.3, top=t1, recess=0.12, glass=door, frame=BASE, wall=(STUCCO, TAN))
    ak.entrance(K, w, *h2, doors=2, head=2.5, top=t2, recess=0.12, glass=door, frame=BASE, wall=(STUCCO, TAN))
    for c in (7.925, 8.875):                                        # small square vision panel per leaf [seen sv_E_doors_zoom 2026-05]
        w.quad(K, "md", GLASS, c - 0.125, c + 0.125, 1.55, 1.8, o=-0.105)
    for a, b in ((0, h1[0]), (h1[1], h2[0]), (h2[1], w.L)):         # plinth stops at the doors
        ak.band(K, w, 0, 1.3, 0.04, BASE, a, b)
    with K.tinted((0.62, 0.6, 0.56)):                               # louvres
        for u, z in ((16.05, 7.0), (20.95, 7.1)):
            w.box(K, "hi", "cf_rooftop_mech", u, u + 0.9, z, z + 0.8, 0, 0.05)
    with K.tinted((0.6, 0.58, 0.54)):                               # joints
        for z in (6.5, 12.7):
            ak.band(K, w, z - 0.0125, z + 0.0125, 0.012, STUCCO, 0.9, w.L, tag="hi")
        w.box(K, "hi", STUCCO, 0.9, 0.95, 1.31, PTOP - 0.11, 0, 0.012)
    with K.tinted((0.94, 0.93, 0.92)):
        w.box(K, "md", STUCCO, 0, 0.9, 1.31, PTOP - 0.11, 0, 0.03)
    schulich(K, w, 15.8, 19.3, 16.15, 0.66, (20.65, 16.0, 1.55), mat=SMOOTH)
    with K.tinted(FRAME):                                           # dark flashing along the roof edge
        ak.band(K, w, PTOP - 0.1, PTOP + 0.02, 0.08, BASE)


def north_face(K, w):
    """Aggregate panels that fold out in a flat V, three rows, the middle one shifted by half a bay; smooth
    fins one row high between them, down over the ledge as brackets and up over the roof edge as teeth; pale
    board-marked base with small windows. Windows in two widths [seen sv_N_225, ENC sv_E_LT_S, sv_entE, Jul
    2026]: the first six bays are as in the photos, the rest (behind ENC's glass) repeats them [inferred]."""
    whole = [FIN0 + BAY * i for i in range(13)]                      # brackets, middle fins, teeth
    mid = [u + BAY / 2 - 0.04 for u in whole[:-1]]                   # lower and upper fins
    wide, slim = (0.42, 1.42), (2.05, 2.67)
    wins = [[], [], []]
    for j, u in enumerate(mid):
        for a, b in {0: (wide,), 2: (slim,)}.get(j % 4, ()):
            wins[0].append((u + a, u + b, PB[0] + 0.6, PT[0] - 0.35))
            wins[2].append((u + a, u + b, PB[2] + 0.6, PT[2] - 0.35))
    wins[2].append((mid[0] + slim[0], mid[0] + slim[1], PB[2] + 0.6, PT[2] - 0.35))   # the corner bay has both
    wins[1] = [(u + 2.15, u + 2.8, PB[1] + 0.6, PT[1] - 0.25) for u in whole[:-1]]
    small = [(4.92 + 2 * BAY * i, 5.84 + 2 * BAY * i, 1.25, 2.35) for i in range(6)]
    split = [mid[0] - BAY / 2, *(u + BAY / 2 for u in mid)]          # ridges of the bays between mid fins
    punched_lo(K, w, 0, LEDGE - 0.1, BASE, small, GLASS, depth=0.2)
    with K.tinted(PANEL):
        w.quad(K, "md", AGG, 0, w.L, LEDGE - 0.1, PTOP)              # wall behind panels and fins
        for k in range(3):
            pillows(K, w, [u + BAY / 2 for u in whole] if k == 1 else split, BAY / 2, PB[k], PT[k], AGG, 0.12, 0.52, wins[k])
    pillows(K, w, split, BAY / 2, CORNICE, PTOP - 0.02, SMOOTH, 0.3, 0.5, cap=BASE)
    pillows(K, w, split, BAY / 2, LEDGE - 0.35, LEDGE, SMOOTH, 0.3, 0.6)
    e = [0.41, *whole[1:]]                                           # the first stands clear of the corner strip
    for us, z0, z1, d in ((mid, LEDGE, PB[1], 0.62), (e, PT[0], PB[2], 0.62), (mid, PT[1], CORNICE, 0.62), (e, 2.68, PB[0], 0.72)):
        ak.piers(K, w, us, 0.32, z0, z1, d, SMOOTH)
        for u in us:
            w.quad(K, "lo_only", SMOOTH, u - 0.17, u + 0.17, z0, z1, o=0.06)
    for u in e:
        w.box(K, "md", SMOOTH, u - 0.16, u + 0.16, PT[2], PTOP + 0.15, 0, 0.66, back=True)
    with K.tinted(LO_PANEL):
        w.quad(K, "lo_only", STUCCO, 0, w.L, LEDGE - 0.1, PTOP)
    w.quad(K, "lo_only", SMOOTH, 0, w.L, CORNICE, PTOP, o=0.09)
    with K.tinted((0.45, 0.43, 0.4)):                                # lo: the shadow under each row
        for z1 in (*PB, CORNICE):
            w.quad(K, "lo_only", STUCCO, 0, w.L, z1 - 0.35, z1, o=0.03)
    for a, b, z0, z1 in sum(wins, []):
        w.quad(K, "lo_only", GLASS, a, b, z0, z1, o=0.05)


def corner(K, wn):
    """Plain strip closing the folded N face at the NE corner, same tone as the E wall [seen ENC sv_E_LT_S]."""
    with K.tinted(TAN):
        wn.box(K, "md", STUCCO, -0.01, 0.24, LEDGE - 0.4, PTOP - 0.03, 0, 0.7)
        wn.quad(K, "lo_only", STUCCO, 0, 0.24, 0, PTOP, o=0.1)


def parapet_open(K, ring, z_roof, h, mat, coping, roof, skip, t=0.3):
    """ak.parapet with no parapet on edge `skip` (the roof runs on into the neighbour's model) and no
    lip. Rectangles only. shortcut: kit gap (no open edges), drop if ak.parapet gains them."""
    n, zt = len(ring), z_roof + h
    a, b = ring[skip], ring[(skip + 1) % n]
    d = ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b))
    inner = list(mk.offset_ring(ring, -t))
    inner[skip] = (a[0] + d[0] * t, a[1] + d[1] * t)
    inner[(skip + 1) % n] = (b[0] - d[0] * t, b[1] - d[1] * t)
    for i in range(n):
        if i != skip:
            j = (i + 1) % n
            ak.Wall(inner[i], inner[j]).quad(K, "lo", mat, 0, math.dist(inner[i], inner[j]), z_roof, zt, facing=-1)
            K.face("lo", coping, [(*ring[i], zt), (*ring[j], zt), (*inner[j], zt), (*inner[i], zt)], (0, 0, 1))
    K.poly("lo", roof, inner, z_roof)


def build():
    K = ak.Kit()
    K.tint["cf_rooftop_mech"] = SHED
    K.tint[SMOOTH] = (0.8, 0.795, 0.8)                # fins, ledge, cornice: a shade paler than the panels
    K.tint[GLASS] = TEAL
    low = [(XE, YS), (XE, YN), (XW, YN), (XW, YS)]
    we, wn, ww, ws = ak.walls(low)
    east_face(K, we)
    north_face(K, wn)
    corner(K, wn)
    with K.tinted(TAN):
        for w in (ww, ws):                            # party walls (ENC, ENA, ENG); exposed only high up and at the SE corner
            w.quad(K, "lo", STUCCO, 0, w.L, 0, PTOP)
    ak.parapet(K, low, ROOF, PTOP - ROOF, SMOOTH, SMOOTH, "cf_roof_white")

    # F04 [lidar, plan]: light ribbed metal with a row of small windows under the top [seen sv]
    f4 = [(F4X, YS), (F4X, F4Y), (XW, F4Y), (XW, YS)]
    f4e, f4n, f4w, f4s = ak.walls(f4)
    wins = lambda w: [(a, b, 21.4, 22.4) for a, b in ak.spaced(w.L, 0.8, 1.6, 0.8)]
    punched_lo(K, f4e, ROOF, PTOP4, "cf_ribbed_silver", wins(f4e), GLASS, depth=0.1)
    punched_lo(K, f4n, ROOF, PTOP4, "cf_ribbed_silver", wins(f4n), GLASS, depth=0.1)
    for w in (f4w, f4s):
        w.quad(K, "lo", "cf_ribbed_silver", 0, w.L, PTOP, PTOP4)
    ak.parapet(K, f4, ROOF4, PTOP4 - ROOF4, "cf_ribbed_silver", "cf_precast_cream", "cf_roof_white")

    # plant penthouse on F04, louvred metal [lidar]; open to ENC's part on its W edge
    ph = [(PHX, PHS), (PHX, PHY), (XW, PHY), (XW, PHS)]
    pe, pn, pw, ps = ak.walls(ph)
    for w in (pe, pn, ps):
        w.quad(K, "lo", "cf_rooftop_mech", 0, w.L, ENG_ROOF - 0.1, PH)
    pw.quad(K, "lo", "cf_rooftop_mech", 0, PHY - YS, PTOP4, PH)              # above F04's W wall, same plane
    pw.quad(K, "lo", "cf_rooftop_mech", PHY - YS, pw.L, ENG_ROOF - 0.1, PH)  # over ENG's roof
    K.poly("lo", "cf_rooftop_mech", [(PHX, PHS), (PHX, YS), (XW, YS), (XW, PHS)], ENG_ROOF - 0.1, up=False)
    with K.tinted((0.86, 0.86, 0.85)):                  # roof shade of ENC's part
        parapet_open(K, ph, PH - 0.4, 0.4, "cf_rooftop_mech", "cf_rooftop_mech", "cf_roof_white", skip=2)

    # rooftop units and ducts [lidar; Esri]
    for r, z0, z1 in ((mk.rect(-10.1, 7.8, 11.8, 1.2), ROOF, 19.6),        # duct along F04's N wall
                      (mk.rect(-2.0, 4.0, 1.0, 10.0), ROOF, 18.8),
                      (mk.rect(6.1, 4.0, 1.0, 6.0), ROOF, 18.8),
                      (mk.rect(4.0, 0.7, 12.0, 1.0), ROOF, 18.6),
                      (mk.rect(12.0, -7.0, 1.0, 8.0), ROOF, 18.6),
                      (mk.rect(9.75, -2.0, 2.5, 8.0), ROOF, 19.4),          # air handler
                      (mk.rect(2.0, -3.5, 2.0, 5.0), ROOF, 18.6),
                      (mk.rect(-18.0, -6.0, 4.0, 4.0), PH - 0.4, 31.75)):  # unit on the penthouse
        ak.prism(K, mk.ring(r), z0, z1, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    ak.cylinder(K, (10.0, 0.5), 0.6, 19.4, 21.6, "cf_rooftop_mech", top="cf_rooftop_mech", n=10, tag="hi")
    for fs in K.parts.values():                       # z 0 = F01 (see F01)
        fs[:] = [[(x, y, z - F01) for x, y, z in f] for f in fs]
    return K


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so it sits at grade (-F01), as ENG does."""
    obj.location.z += F01
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= F01


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = -F01                     # render ground at grade
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, bearing=40.0, elev=30.0), (640, 480)), **CAMERAS}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Engineering Block B", storeys=4,
                  notes="E and N faces from UC Geospatial Street View photo spheres (Jul 2026); heights NRCan LiDAR; S, W faces are party walls")


if __name__ == "__main__":
    main()
