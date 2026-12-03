"""ENB (Engineering Block B) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ENB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ENB.blend, ENB.glb (hi), ENB_md.glb, ENB_lo.glb, meta.json, renders/.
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
REFS = 0                         # committable reference photos in refs/
CAMERAS = {}                     # overview set in main() (from the NE: the S and W faces are party walls)
# view-only Street View (UC Geospatial photo spheres, Jul 2026), refs/view_only/sv_ne2.png; vo_top vs vo_esri_top.jpg
VIEWS = {"vo_sv_ne": ak.sv_cam(30.76, 36.78, 1.92, 225.96, 7.25, 47.5, (1280, 720)),   # fitted, rms 2.8 px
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
PHX, PHY, PH = -11.8, 1.3, 30.2  # plant penthouse x XW..PHX, y YS..PHY, roof [lidar 30.3]; continues W into ENC
TIERS = (5.3, 9.4, 13.6)          # N-face window sills [seen sv, fitted camera]
CORNER = 0.8                     # cream corner pilaster at the NE corner [seen]
TAN = (0.80, 0.78, 0.71)         # E-face stucco [seen, sv]
SHED = (0.92, 0.93, 0.95)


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
    """Stucco, near blank: 4 small windows high up, two doors, louvres, concrete plinth [seen sv]."""
    doors = [(4.3, 5.3, 0.0, 2.3, "cf_rooftop_mech"), (7.4, 9.4, 0.0, 2.5, "cf_rooftop_mech")]
    wins = [(11.6 + 1.75 * i, 12.6 + 1.75 * i, 10.5, 12.8) for i in range(4)]
    with K.tinted(TAN):
        punched_lo(K, w, 0, PTOP, "cf_stucco", doors + wins, "cf_glass_dark", depth=0.12, u1=w.L - CORNER)
    for a, b in ((0, 4.2), (5.4, 7.3), (9.5, w.L - CORNER)):          # plinth stops at the doors
        ak.band(K, w, 0, 0.7, 0.04, "cf_concrete_grey", a, b)
    for u, z in ((9.0, 6.5), (19.3, 8.6)):                          # louvres
        w.box(K, "hi", "cf_rooftop_mech", u, u + 0.9, z, z + 0.6, 0, 0.05)
    ak.canopy(K, w, 7.2, 9.6, 2.85, 0.5, "cf_concrete_grey", thick=0.15)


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


def upper(K, ring, z_e, z_w, ztop, mat, east_x, north_y):
    """Block on a lower roof: its E and N walls start at z_e (on that roof), its S and W walls at
    z_w (on the lower parapet top, in the same planes as the walls below)."""
    for w in ak.walls(ring):
        (ax, ay, _), (bx, by, _) = w.p(0, 0, 0), w.p(w.L, 0, 0)
        on_new = abs(ax - east_x) + abs(bx - east_x) < 0.02 or abs(ay - north_y) + abs(by - north_y) < 0.02
        w.quad(K, "lo", mat, 0, w.L, z_e if on_new else z_w, ztop)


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

    # plant penthouse on F04, louvred metal [lidar]; its W part is ENC's
    ph = [(PHX, YS), (PHX, PHY), (XW, PHY), (XW, YS)]
    upper(K, ph, ROOF4, PTOP4, PH, "cf_rooftop_mech", PHX, PHY)
    K.poly("lo", "cf_roof_white", ph, PH)

    # rooftop units and ducts [lidar; Esri]
    for r, z0, z1 in ((mk.rect(-10.1, 7.8, 11.8, 1.2), ROOF, 19.6),        # duct along F04's N wall
                      (mk.rect(-2.0, 4.0, 1.0, 10.0), ROOF, 18.8),
                      (mk.rect(6.1, 4.0, 1.0, 6.0), ROOF, 18.8),
                      (mk.rect(4.0, 0.7, 12.0, 1.0), ROOF, 18.6),
                      (mk.rect(12.0, -7.0, 1.0, 8.0), ROOF, 18.6),
                      (mk.rect(9.75, -2.0, 2.5, 8.0), ROOF, 19.4),          # air handler
                      (mk.rect(2.0, -3.5, 2.0, 5.0), ROOF, 18.6),
                      (mk.rect(-18.0, -6.0, 4.0, 4.0), PH, 31.6)):         # unit on the penthouse
        ak.prism(K, mk.ring(r), z0, z1, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    ak.cylinder(K, (10.0, 0.5), 0.6, 19.4, 21.6, "cf_rooftop_mech", top="cf_rooftop_mech", n=10, tag="hi")
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, bearing=40.0, elev=30.0), (640, 480)), **CAMERAS}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Engineering Block B", storeys=4,
                  notes="E and N faces from UC Geospatial Street View photo spheres (Jul 2026); heights NRCan LiDAR; S, W faces are party walls")


if __name__ == "__main__":
    main()
