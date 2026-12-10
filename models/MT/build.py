"""MT (MacKimmie Tower) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MT/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MT.blend, MT.glb (hi), MT_md.glb, MT_lo.glb, meta.json, renders/.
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
REFS = 0                         # no free-licence photo of the re-clad tower (refs/SOURCES.md)
DZ = 0.36                        # viewer base - height datum below (m)
CAMERAS = {}
# View-only (Google Street View, UC Geospatial, Jul 2026): 1280x800 screenshots in refs/view_only/.
# Camera z = LiDAR ground at the pano + 2.5 m - 2.0 m (heights here: 0 = datum + 2.0), then - DZ.
VIEWS = {
    "vo_svC": ak.sv_cam(64.6, -131.6, 1.1 - DZ, 330.0, 15.0, 45.0, (1280, 800)),
    # Sep 2026 pano 51.0770279,-114.1288399 (S door bay), eye = plaza 0 + 2.5 m [refs/view_only/sv_S_door.png, sv_S_zoom.png]
    "vo_S_door": ak.sv_cam(4.6, -52.1, 2.5, 354.0, 0.0, 80.0, (1280, 577)),
    "vo_S_zoom": ak.sv_cam(4.6, -52.1, 2.5, 321.0, 0.0, 45.0, (1280, 577)),
    "vo_svA": ak.sv_cam(58.0, 124.6, 3.6 - DZ, 190.0, 22.0, 75.0, (1280, 800)),
    # Knippers Helbig photo (all rights reserved), long lens from the ENE; hand-set camera from the old model
    "vo_kh_142621": (((166.3, 35.3, 1.6 - DZ), (-3.3, 47.2, 34.0 - DZ), 25.0), (1920, 810)),
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 262.0), (512, 512)),
}
LO_MERGE = {"cf_glass_dark": "cf_glass_blue", "cf_mullion_silver": "cf_concrete_grey",
            "cf_metal_white": "cf_roof_grey", "cf_rooftop_mech": "cf_roof_grey"}

# -------------------------------------------------------------------- BUILD ----
# MacKimmie Tower after the 2017-2019 DIALOG deep retrofit: 1972 concrete tower kept, two floors
# added (16), re-clad in a double skin whose outer layer is pleated blue glass: each storey-high
# panel kinks out at its bottom centre ("beak"), rows staggered by half a panel (diamond lattice).
# Footprint: rounded square fitted to OSM way/4973052 in the tower axes. Heights: NRCan LiDAR 2020,
# in this file above datum + 2.0 m = 1108.44 m asl (ground on the E, S and W sides). build() lowers the
# model by DZ so z 0 = 1108.8 m asl, the viewer base (F01 flush with HNSC F1, data/floor_levels.json).
ANG = math.radians(29.8)         # tower axes (OSM NW face)
U_EXT, V_EXT = (-19.0, 21.04), (-22.26, 17.44)   # OSM extents along / across the axes
F1 = 5.0                         # recessed ground storey (colonnade)
Z_DECK = 63.6                    # roof deck inside the skin parapet [lidar 63.3-64.0]
TOP = 65.8                       # top of the skin parapet [lidar rim 65.5-65.9]
ROWS = [F1 + 3.9 * k for k in range(16)] + [TOP]   # 15 storeys F02-F16 + parapet row
R0, Z_RND = 3.5, 40.0          # corner radius below Z_RND; it grows (quadratic) to R_TOP at the top
R_TOP = (4.5, 9.0, 4.5, 9.0)     # E, N, W, S corners [lidar: N/S rims cut ~3 m, E ~1.4 m; W hidden by a crane]
NP = 92                          # pleated panels per row (~1.67 m) [seen: beaks every ~3.3 m per row, two rows]
BEAK = 0.5                       # outward kink of each panel
KINK = 0.85                      # odd panels kink this far above the storey line [seen]
RECESS = 1.5                     # ground-storey glazing behind the skin line
NPIER, PIER_W = 8, 1.0           # piers per face (pitch ~3.6 m) and width [seen sv_S_zoom: ~1 m square, ~3-4 m apart]
PIER_TINT = (0.62, 0.63, 0.65)   # piers read mid grey, not beige [seen sv_S_zoom]
GLASS_TINT = (0.7, 0.95, 0.95)   # skin glass reads teal/grey-green, less saturated blue [seen sv_S_zoom, sv_S_door]
SE_STEP = 0.45                   # SE door floor above the plaza: 3 steps [seen sv_S_zoom]
RECESS_NE = 3.5                  # NE face: deep colonnade over the covered walk (OSM way/1323366080) [SV Jul 2026: tables between piers and glass]
# HNSC wing on the NW face. models/HNSC parapet is 20.5 above the shared viewer base, so 20.5 + DZ here;
# HNSC_TOP is 0.1 over it. Skin rows up to the storey line 20.6 here (20.24 after the shift) are left
# out over HNSC; the next row overlaps its parapet. The 2020 LiDAR predates HNSC (cleared site, crane).
HNSC_U, HNSC_TOP = (-10.4, 11.94), 20.6 + DZ


# Sunken well in the notch between HNSC and MT's W corner: the 2020 LiDAR ground drops to 2.4 m under base around world
# (59, 46). The ground storey (piers, glazing) is carried down into it [lidar]; the real lower-storey facade is
# not photographed, so the dark glazing and piers of the storey above are continued [inferred].
# Depth under the viewer base (m), 2 m grid, world x 50..68 east, z 40..54 south; MT origin is world (76.44, 56.08).
PIT_W, PIT_X0, PIT_Z0 = (76.44, 56.08), 50.0, 40.0
PIT = [[0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.6, 1.4, 1.2, 1.0, 0.4, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.8, 2.0, 2.4, 2.2, 1.6, 0.6, 0.0, 0.0],
       [0.0, 0.0, 0.4, 1.5, 2.2, 2.0, 0.9, 0.0, 0.0, 0.0],
       [0.0, 0.0, 0.0, 0.8, 1.4, 1.0, 0.4, 0.0, 0.0, 0.0],
       [0.4, 0.0, 0.0, 0.4, 0.4, 0.0, 0.0, 0.0, 0.0, 0.0],
       [0.4, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]]


def pit(x, y):
    """Ground depth under the viewer base at model (x, y), bilinear on PIT."""
    fx, fz = (PIT_W[0] + x - PIT_X0) / 2, (PIT_W[1] - y - PIT_Z0) / 2
    if not (0 <= fx < 9 and 0 <= fz < 7):
        return 0.0
    i, j = int(fx), int(fz)
    tx, tz = fx - i, fz - j
    top = PIT[j][i] * (1 - tx) + PIT[j][i + 1] * tx
    bot = PIT[j + 1][i] * (1 - tx) + PIT[j + 1][i + 1] * tx
    return top * (1 - tz) + bot * tz


def radius(z):
    t = max(0.0, (z - Z_RND) / (TOP - Z_RND))
    return tuple(R0 + (r - R0) * t * t for r in R_TOP)


def xy(u, v):
    return (u * math.cos(ANG) - v * math.sin(ANG), u * math.sin(ANG) + v * math.cos(ANG))


# Entrance review camera: eye level 11 m out from the NE face centre, offset 3 m along the face
CAMERAS["ent_SE"] = (((*xy(-12.7, V_EXT[0] - 11.0), 1.7 - DZ), (*xy(-12.7, V_EXT[0] + 1.5), 1.2 - DZ), 26.0), (1024, 640))
CAMERAS["ent_NE"] = (((*xy(U_EXT[1] + 9.0, -2.4 - 4.5), 1.7 - DZ), (*xy(U_EXT[1] - 3.5, -2.4), 1.5 - DZ), 30.0), (1024, 640))


def uv(p):
    return (p[0] * math.cos(ANG) + p[1] * math.sin(ANG), -p[0] * math.sin(ANG) + p[1] * math.cos(ANG))


def rr_point(f, r, ue=U_EXT, ve=V_EXT):
    """Point at perimeter fraction f (CCW from the S end of the SE side) of a rounded rectangle in the
    tower axes; r = corner radii (E, N, W, S) or one radius."""
    e, n, w, s_ = (r,) * 4 if isinstance(r, (int, float)) else r
    (u0, u1), (v0, v1) = ue, ve
    q = [math.pi * c / 2 for c in (e, n, w, s_)]
    segs = [((u0 + s_, v0), (1, 0), u1 - u0 - s_ - e), ((u1 - e, v0 + e), -90, q[0], e),
            ((u1, v0 + e), (0, 1), v1 - v0 - e - n), ((u1 - n, v1 - n), 0, q[1], n),
            ((u1 - n, v1), (-1, 0), u1 - u0 - n - w), ((u0 + w, v1 - w), 90, q[2], w),
            ((u0, v1 - w), (0, -1), v1 - v0 - w - s_), ((u0 + s_, v0 + s_), 180, q[3], s_)]
    s = (f % 1.0) * sum(g[2] for g in segs)
    for k, g in enumerate(segs):
        p, d, L = g[:3]
        if s <= L or k == 7:
            if k % 2 == 0:
                return xy(p[0] + d[0] * s, p[1] + d[1] * s)
            t = math.radians(d + 90 * min(s / L, 1.0))
            return xy(p[0] + g[3] * math.cos(t), p[1] + g[3] * math.sin(t))
        s -= L


def rr_ring(r, n=NP, ue=U_EXT, ve=V_EXT):
    return [rr_point(i / n, r, ue, ve) for i in range(n)]


def in_hnsc(p):
    u, v = uv(p)
    return HNSC_U[0] < u < HNSC_U[1] and v > V_EXT[1] - 1.0


def uv_rect(u0, u1, v0, v1):
    return [xy(u0, v0), xy(u1, v0), xy(u1, v1), xy(u0, v1)]


def out(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy)
    return (dy / L, -dx / L, 0.0)


def skin(K):
    """Pleated outer skin, one row of NP panels per storey. Each panel kinks out to a point on its centre
    line (at the storey line, or KINK higher on odd panels); the white underside of the kink shows as a
    staggered double row of light marks per storey."""
    for z0, z1 in zip(ROWS, ROWS[1:]):
        lo, hi = rr_ring(radius(z0)), rr_ring(radius(z1))
        for i in range(NP):
            j = (i + 1) % NP
            bl, br, tl, tr = lo[i], lo[j], hi[i], hi[j]
            mid = ((bl[0] + br[0]) / 2, (bl[1] + br[1]) / 2)
            if z1 <= HNSC_TOP + 0.05 and in_hnsc(mid):
                continue
            n = out(bl, br)
            bc = (mid[0] + n[0] * BEAK, mid[1] + n[1] * BEAK, z0 + KINK * (i % 2))
            BL, BR, TL, TR = (*bl, z0), (*br, z0), (*tl, z1), (*tr, z1)
            with K.tinted(GLASS_TINT):
                K.face("md", "cf_glass_blue", [TL, BL, bc], n)
                K.face("md", "cf_glass_blue", [TL, bc, TR], n)
                K.face("md", "cf_glass_blue", [TR, bc, BR], n)
            with K.tinted((0.8, 0.82, 0.85)):                                    # in shade: never as bright as the penthouse
                K.face("md", "cf_metal_white", [BL, BR, bc], (n[0], n[1], -1))  # white kink underside
    # lo: the same surface without the kinks
    levels = [F1, HNSC_TOP, Z_RND, 52.0, 57.0, 61.0, TOP]
    for z0, z1 in zip(levels, levels[1:]):
        a, b = rr_ring(radius(z0)), rr_ring(radius(z1))
        for i in range(NP):
            j = (i + 1) % NP
            if z1 <= HNSC_TOP + 0.05 and in_hnsc(((a[i][0] + a[j][0]) / 2, (a[i][1] + a[j][1]) / 2)):
                continue
            with K.tinted(GLASS_TINT):
                K.face("lo_only", "cf_glass_blue", [(*a[i], z0), (*a[j], z0), (*b[j], z1), (*b[i], z1)], out(a[i], a[j]))
    # HNSC wing span: recessed dark wall behind the skin gap, soffit over it
    w = ak.Wall(xy(14.4, V_EXT[1]), xy(-12.9, V_EXT[1]))
    w.quad(K, "lo", "cf_glass_dark", 0, w.L, 0, HNSC_TOP, o=-RECESS - 0.1)
    for i in range(int(w.L / 1.5) + 1):       # continued down into the well
        a, b = i * 1.5, min(w.L, (i + 1) * 1.5)
        d = max(pit(*w.p(t, -RECESS - 0.1, 0)[:2]) for t in (a, (a + b) / 2, b)) - DZ
        if d > 0.1 and b > a:
            w.quad(K, "lo", "cf_glass_dark", a, b, -d, 0, o=-RECESS - 0.1)
    K.face("lo", "cf_concrete_grey", [w.p(0, 0, HNSC_TOP), w.p(w.L, 0, HNSC_TOP),
                                      w.p(w.L, -RECESS - 0.1, HNSC_TOP), w.p(0, -RECESS - 0.1, HNSC_TOP)], (0, 0, -1))


def ground(K):
    """Recessed glazed ground storey, skin soffit, posts on the skin line."""
    outer = rr_ring(R0)
    (u0, u1), (v0, v1) = U_EXT, V_EXT
    inner = rr_ring(R0 - RECESS, ue=(u0 + RECESS, u1 - RECESS_NE), ve=(v0 + RECESS, v1 - RECESS))
    for i in range(NP):
        j = (i + 1) % NP
        K.face("lo", "cf_concrete_grey", [(*outer[i], F1), (*outer[j], F1), (*inner[j], F1), (*inner[i], F1)], (0, 0, -1))
    # NE face (+u) entrance: the two middle straight facets of the inner glazing become one hole
    ne = [w for w in ak.walls(inner) if w.n[0] * math.cos(ANG) + w.n[1] * math.sin(ANG) > 0.999 and w.L > 1]
    h0 = len(ne) // 2 - 1
    hole = ne[h0:h0 + 2]
    # SE face (-v) door bay between piers 0 and 1 [seen sv_S_zoom Sep 2026]: inner facets whose centre u lies in it
    pu = [u0 + R0 + 1.0 + (u1 - u0 - 2 * R0 - 2.0) * i / NPIER for i in (0, 1)]
    se_hole = [w for w in ak.walls(inner) if w.n[0] * math.sin(ANG) - w.n[1] * math.cos(ANG) > 0.999 and w.L > 1
               and pu[0] + PIER_W / 2 < uv(w.p(w.L / 2, 0, 0))[0] < pu[1] - PIER_W / 2]
    for w in ak.walls(inner):
        if in_hnsc(w.p(w.L / 2, RECESS, 0)) or any(w is h for h in hole + se_hole):
            continue
        w.quad(K, "lo", "cf_glass_dark", 0, w.L, 0, F1)
        d = max(pit(*w.p(t * w.L, 0, 0)[:2]) for t in (0, 0.5, 1)) - DZ   # glazing continued down into the well
        if d > 0.1:
            w.quad(K, "lo", "cf_glass_dark", 0, w.L, -d, 0)
        w.box(K, "md", "cf_mullion_silver", 0.0, 0.08, 0, F1, 0, 0.1)
        w.box(K, "md", "cf_mullion_silver", w.L / 2 - 0.04, w.L / 2 + 0.04, 0, F1, 0, 0.1)
        w.box(K, "md", "cf_mullion_silver", 0.1, w.L - 0.02, 2.95, 3.05, 0, 0.08)
    for a, b in (((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u1, v1), (u0, v1)), ((u0, v1), (u0, v0))):
        w = ak.Wall(xy(*a), xy(*b))
        for i in range(NPIER + 1):
            u = R0 + 1.0 + (w.L - 2 * R0 - 2.0) * i / NPIER
            if in_hnsc(w.p(u, 0, 0)):
                continue
            with K.tinted(PIER_TINT):
                w.box(K, "md", "cf_concrete_grey", u - PIER_W / 2, u + PIER_W / 2, min(0.0, DZ - pit(*w.p(u, 0, 0)[:2])), F1, -1.0, -0.3, back=True)
    ne_entrance(K, hole)
    se_entrance(K, se_hole)


def ne_entrance(K, hole):
    """Main entrance on the NE face, under the covered walk: pair of leaves with sidelights and a transom in
    the dark glazing plane, behind the skin posts. Position and look [inferred]: no OSM entrance node lies on
    the tower (nearest 11-18 m away) and no photo shows the NE face (no outdoor Street View pano there, Jul 2026)."""
    w = ak.Wall(hole[0].a, hole[1].p(hole[1].L, 0, 0)[:2])
    ak.entrance(K, w, 0.1, w.L - 0.1, doors=2, leaf=0.95, head=3.0, top=4.4, recess=0.15, glass="cf_glass_dark",
                frame="cf_mullion_silver", wall="cf_concrete_grey")
    w.quad(K, "lo", "cf_glass_dark", 0.1, w.L - 0.1, 4.4, F1)
    w.box(K, "md", "cf_mullion_silver", 0.1, w.L - 0.1, 4.375, 4.425, 0, 0.08)


def se_entrance(K, hole):
    """SE face door bay [seen sv_S_zoom, sv_S_door, Street View Sep 2026]: between the first two concrete piers
    from the S corner, near OSM node (7.0,-34.2) entrance=yes. Dark glazed double door with dark frame, 3 low
    grey steps up (SE_STEP m) from the plaza, no rail visible, glazing set back behind the pier line. Leaf
    width, transom height and exact step depth [inferred]: door count/leaves not clearly visible."""
    w = ak.Wall(hole[0].a, hole[-1].p(hole[-1].L, 0, 0)[:2])
    dark = ("cf_mullion_silver", (0.22, 0.23, 0.25))
    ak.entrance(K, w, 0.1, w.L - 0.1, z=SE_STEP, doors=2, leaf=0.95, head=2.6, top=4.4, recess=0.15,
                glass="cf_glass_dark", frame=dark, wall="cf_concrete_grey", stone="cf_concrete_grey",
                steps=dict(ground=0.0, n=3, run=0.3, landing=1.0))
    w.quad(K, "lo", "cf_glass_dark", 0.1, w.L - 0.1, 4.4, F1)
    w.box(K, "md", "cf_mullion_silver", 0.1, w.L - 0.1, 4.375, 4.425, 0, 0.08)
    w.quad(K, "lo", "cf_concrete_grey", 0, w.L, 0, SE_STEP, o=0.0)      # plinth under the raised door floor


def roof(K):
    top = rr_ring(radius(TOP))
    ak.parapet(K, top, Z_DECK, TOP - Z_DECK, "cf_concrete_grey", "cf_mullion_silver", "cf_roof_grey", t=1.2)
    # PV modules on the parapet cap, tilted up toward the roof [sat]
    a, b = ak.offset_ring(top, -0.15), ak.offset_ring(top, -1.05)
    for i in range(NP):
        j = (i + 1) % NP
        K.face("hi", "cf_glass_dark", [(*a[i], TOP + 0.05), (*a[j], TOP + 0.05), (*b[j], TOP + 0.35), (*b[i], TOP + 0.35)], (0, 0, 1))
        n = out(b[i], b[j])
        K.face("hi", "cf_mullion_silver", [(*b[i], TOP), (*b[j], TOP), (*b[j], TOP + 0.35), (*b[i], TOP + 0.35)], (-n[0], -n[1], 0))
    # raised PV field over the deck [lidar 67.3, sat], on posts
    pv = rr_ring(3.0, 40, ue=(-11.0, 15.5), ve=(-16.0, 9.5))
    ak.prism(K, pv, 66.9, 67.3, "cf_mullion_silver", "cf_glass_dark")
    K.poly("lo", "cf_mullion_silver", pv, 66.9, up=False)
    for p in pv[::4]:
        ak.prism(K, mk.rect(p[0], p[1], 0.25, 0.25), Z_DECK, 66.9, "cf_mullion_silver", tag="md")
    # white penthouse through the PV field [lidar 69.0, sat] and a service bulkhead on the NW side [lidar]
    ph = uv_rect(1.0, 6.0, -10.5, 4.5)
    ak.prism(K, ph, Z_DECK, 69.0, "cf_metal_white", "cf_metal_white")
    ak.prism(K, uv_rect(0.5, 9.5, 11.0, 14.0), Z_DECK, 68.4, "cf_rooftop_mech", "cf_rooftop_mech")
    for w in ak.walls(ph)[1::2]:          # louvre bands on the penthouse long sides
        for d in (2.0, 6.5, 11.0):
            ak.band(K, w, 67.6, 68.4, 0.05, "cf_rooftop_mech", d, d + 2.0, tag="hi")


def build():
    K = ak.Kit()
    skin(K)
    ground(K)
    roof(K)
    for fs in K.parts.values():                       # z 0 = viewer base (see DZ)
        fs[:] = [[(x, y, z - DZ) for x, y, z in f] for f in fs]
    return K


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so its old z 0 meets it (as ENB)."""
    obj.location.z += DZ
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= DZ


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = -DZ                     # render ground at the old z 0
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="MacKimmie Tower", storeys=16,
                  notes="2019 double-skin re-clad (DIALOG); heights NRCan HRDEM LiDAR 2020, z 0 = 1108.8 m asl (viewer base)")


if __name__ == "__main__":
    main()
