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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # committable reference photos in refs/
# Heights in this file are above grade (LiDAR datum + 0.15 = 1111.15 m asl). build() lowers the model by F01
# so z 0 = floor 01 = 1115.5 m asl, the datum of ENA, ENC, ENG (data/terrain.json places all EN* there).
F01 = 4.35
CAMERAS = {}                     # overview set in main() (from the NE: the S and W faces are party walls); ent_E in build
# view-only Street View (UC Geospatial photo spheres, Jul 2026), refs/view_only/sv_ne2.png; vo_top vs vo_esri_top.jpg
VIEWS = {"vo_sv_ne": ak.sv_cam(30.76, 36.78, 1.92 - F01, 225.96, 7.25, 47.5, (1280, 720)),   # fitted, rms 2.8 px
         # E doors close-up, pano @51.0805999,-114.131038 t85 vfov30, heading 286 (URL h322 puts the doors off-frame; fitted so the double door sits where the photo has it) (refs/view_only/sv_E_doors_zoom.png)
         "vo_E_doors": ak.sv_cam(29.9, -9.44, 0.0, 286.0, -5.0, 30.0, (1280, 577)),
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.01, 0.0), 485.0), (512, 512))}
LO_MERGE = {"cf_stucco": "cf_aggregate", "cf_precast_cream": "cf_aggregate", "cf_concrete_grey": "cf_aggregate",
            "cf_ribbed_silver": "cf_roof_white", "cf_rooftop_mech": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Engineering Block B (1960s precast block, reclad E face). Footprint: OSM way/270493216 squared
# off, 5 cm inside ENC's E wall (x -23.4) and ENA's N wall (y -11.3). Heights: NRCan HRDEM LiDAR
# (2020), datum + 0.15 m = z 0 (grade on the E and N sides). Faces: Street View photo spheres
# (UC Geospatial, Jul 2026): E face tan stucco/EIFS, nearly blank; N face (plaza) exposed-aggregate
# precast with staggered tall windows and broken vertical pilasters; F04 set back, light ribbed metal.
XW, XE, YS, YN = -23.35, 15.25, -11.25, 12.12
ROOF, PTOP = 17.6, 18.3          # E half (F01-F03) roof / parapet top [lidar 17.8 / 18.2-18.4]
F4X, F4Y = -4.2, 6.8             # F04 block: x XW..F4X, y YS..F4Y [lidar; plan says -5.2, 6.05]
ROOF4, PTOP4 = 23.2, 24.1        # [lidar 23.3 / 24.0-24.4]
# plant penthouse x XW..PHX, y PHS..PHY, top (26.0 above F01, as ENC's part) [lidar shoulders]: one box with
# ENC's part W of XW; its S strip stands on ENG's roof (18.6 above F01)
PHX, PHS, PHY, PH = -12.63, -13.43, 0.92, 30.35
ENG_ROOF = 18.6 + F01
TIERS = (5.3, 9.4, 13.6)          # N-face window sills [seen sv, fitted camera]
CORNER = 0.8                     # cream corner pilaster at the NE corner [seen]
TAN = (0.75, 0.73, 0.67)         # E-face stucco, grey-tan in the 2026 photos [seen sv_E_doors_zoom 2026-05]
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


def east_face(K, w):
    """Stucco, near blank: 4 small windows high up, two doors, louvres, concrete plinth [seen sv].
    Doors [seen sv_E_doors_zoom 2026-05 + sv_c250/sv_c310, position seen, exact u not measured; OSM node (15.3, 1.4) entrance=yes access=permissive lies
    ~3 m N of the double door]: single at u 4.15..5.45 (head 2.3), double at u 7.3..9.5 (head 2.5). Solid grey
    leaves, the double with one small square vision panel each [seen sv 2026-05]; no canopy [seen sv: only a flat
    sign plate + camera], flush with the forecourt, no steps. Wall N of the double door is blank [seen sv]. Frame
    colour grey [seen]; transom none."""
    wins = [(11.6 + 1.75 * i, 12.6 + 1.75 * i, 10.5, 12.8) for i in range(4)]
    h1, h2, t1, t2 = (4.15, 5.45), (7.3, 9.5), 2.4, 2.6               # facade holes at floor 0
    with K.tinted(TAN):
        for u0, u1, z0, ops in ((0, h1[0], 0, []), (h1[1], h2[0], 0, []), (h2[1], w.L - CORNER, 0, wins),
                                (*h1, t1, []), (*h2, t2, [])):
            punched_lo(K, w, z0, PTOP, "cf_stucco", ops, "cf_glass_dark", depth=0.12, u0=u0, u1=u1)
    door = ("cf_precast_cream", (0.42, 0.43, 0.45))                 # flat mid-grey leaf, no ribs [seen sv_E_doors_zoom]
    ak.entrance(K, w, *h1, doors=1, head=2.3, top=t1, recess=0.12, glass=door, frame="cf_concrete_grey", wall="cf_stucco")
    ak.entrance(K, w, *h2, doors=2, head=2.5, top=t2, recess=0.12, glass=door, frame="cf_concrete_grey", wall="cf_stucco")
    for c in (7.925, 8.875):                                        # small square vision panel per leaf [seen sv_E_doors_zoom 2026-05]
        w.quad(K, "md", "cf_glass_dark", c - 0.125, c + 0.125, 1.55, 1.8, o=-0.105)
    for a, b in ((0, h1[0]), (h1[1], h2[0]), (h2[1], w.L - CORNER)):  # plinth stops at the doors
        ak.band(K, w, 0, 0.7, 0.04, "cf_concrete_grey", a, b)
    for u, z in ((9.0, 6.5), (19.3, 8.6)):                          # louvres
        w.box(K, "hi", "cf_rooftop_mech", u, u + 0.9, z, z + 0.6, 0, 0.05)


def north_face(K, w):
    """Exposed-aggregate precast [seen sv]: plinth with a few small windows under a ledge, then bays
    of 1.55 m with tall windows in a checkerboard (rows 1 + 3, then row 2), pilasters broken and
    shifted at each tier, plain parapet. Its W part rises behind ENC's entrance and E strip (models/ENC)."""
    n = int((w.L - CORNER) // 1.55)
    pitch = (w.L - CORNER) / n
    ops = [(CORNER + pitch * k + 0.3, CORNER + pitch * k + 1.25, 1.4, 2.4) for k in range(2, 13, 4)]
    for k in range(n):
        a = CORNER + pitch * k + (pitch - 1.05) / 2
        for z in (TIERS if k == 0 else TIERS[::2] if k % 2 else TIERS[1:2]):
            ops.append((a, a + 1.05, z, z + 2.7))
    punched_lo(K, w, 0, PTOP, "cf_aggregate", ops, "cf_glass_dark", depth=0.25, u0=CORNER)
    ak.band(K, w, 3.5, 3.8, 0.32, "cf_aggregate", CORNER, w.L)
    for k in range(1, n):
        for s, (z0, z1) in enumerate(((3.81, 8.6), (8.62, 12.8), (12.82, 17.5))):
            u = CORNER + pitch * k + (0.15 if (k + s) % 2 else -0.15)
            w.box(K, "md", "cf_aggregate", u - 0.24, u + 0.24, z0, z1, 0, 0.3)


def corner(K, we, wn):
    """Smooth cream precast pilaster wrapping the NE corner [seen sv]."""
    we.box(K, "md", "cf_precast_cream", we.L - CORNER, we.L, 0, PTOP + 0.05, 0, 0.15)   # tops clear the coping
    wn.box(K, "md", "cf_precast_cream", -0.15, CORNER, 0, PTOP + 0.05, 0, 0.15)
    we.quad(K, "lo_only", "cf_precast_cream", we.L - CORNER, we.L, 0, PTOP)
    wn.quad(K, "lo_only", "cf_precast_cream", 0, CORNER, 0, PTOP)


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
    low = [(XE, YS), (XE, YN), (XW, YN), (XW, YS)]
    we, wn, ww, ws = ak.walls(low)
    east_face(K, we)
    north_face(K, wn)
    corner(K, we, wn)
    for w in (ww, ws):                                # party walls (ENC, ENA, ENG); exposed only high up
        w.quad(K, "lo", "cf_aggregate", 0, w.L, 0, PTOP)
    ak.parapet(K, low, ROOF, PTOP - ROOF, "cf_aggregate", "cf_precast_cream", "cf_roof_white")

    # F04 [lidar, plan]: light ribbed metal with a row of small windows under the top [seen sv]
    f4 = [(F4X, YS), (F4X, F4Y), (XW, F4Y), (XW, YS)]
    f4e, f4n, f4w, f4s = ak.walls(f4)
    wins = lambda w: [(a, b, 21.4, 22.4) for a, b in ak.spaced(w.L, 0.8, 1.6, 0.8)]
    punched_lo(K, f4e, ROOF, PTOP4, "cf_ribbed_silver", wins(f4e), "cf_glass_dark", depth=0.1)
    punched_lo(K, f4n, ROOF, PTOP4, "cf_ribbed_silver", wins(f4n), "cf_glass_dark", depth=0.1)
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
