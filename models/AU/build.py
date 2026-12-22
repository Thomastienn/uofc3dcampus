"""AU: Aurora Hall (UCalgary residence, 9 levels) on the archkit pipeline. Sources: refpack/REFS.md.

Three-pointed pinwheel (OSM way/392876765), every side the same: long face A (red tip zone with ribbon
windows, then silver panels with staggered punched windows), a stair bay with red-framed glazing (end of A,
notch and all but the last metre of the short face C) and a red tip face D in a silver frame. All three tips stand on round
columns under a silver level-2 band [seen Street View Jul-Aug 2026]; between the red ledges the sharp point is
cut back to a silver corner panel. All sides [seen]; the west one partly behind trees. The north-east long face has a
glazed ground floor with a door and two benches under its stair bay [seen sv 2026-08]. Main entrance under the east tip, in a
pocket: a long plain red wall with bench and bins, then one door pair next to the north-east corner [seen sv 2026-08];
west door under the west stair bay [seen sv 2026-07]. No OSM entrance node lies on the footprint (nearest,
node 5740242630 "exit", is 9.9 m off the west face). Roof plant and grey membrane: City aerial, Sep 2026.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/AU/build.py")["main"]()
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
REFS = 0                         # no free-licence photo exists: refs/view_only only
GREY, RED, GLASS, WHITE, CONC, MUL, MECH, FLAT = ("cf_metal_white", "red", "cf_glass_clear", "cf_trim_white",
                                                  "cf_concrete_grey", "cf_mullion_silver", "cf_rooftop_mech", "cf_roof_grey")
PANEL_TINT = (0.66, 0.72, 0.76)  # blue-grey pane that ends each ribbon on D [seen]; west door too
GREY_TINT = (0.80, 0.785, 0.775)  # pale silver panels, sunlit [seen vo_ucal_aurora_exterior; same panels sv 2026]
RED_TINT = (0.80, 0.04, 0.10)    # "red" is cf_metal_white too: build() moves its faces there with this tint [seen]
LO_MERGE = {WHITE: GREY, CONC: GREY, FLAT: GREY, MECH: GREY, MUL: GREY}      # lo tier: 2 materials

# Corner vertices of the OSM ring (raw ring has collinear extras at 1, 11, 12, 16, 17, 18) [osm]
CORNERS = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15]
# Per pinwheel side, ring-wall indices: long face A, notch walls, short face C, red tip face D
SIDES = [(0, [1], 2, 3), (4, [5, 6], 7, 8), (9, [10], 11, 12)]
WEST, EAST, NORTH = 0, 1, 2      # EAST: side whose C and D (and the next side's first 18 m) stand over the entrance

L2 = 3.2                         # level 2 floor [lidar split: DSM roof 26.8, fitted ref camera]
STOREY = 2.95                    # 8 upper storeys (9 levels, osm)
ROOF = L2 + 8 * STOREY           # 26.8
TOP = ROOF + 0.4                 # parapet
GLASS_TOP = 28.4                 # stair glazing stands above the parapet [seen]
SOFFIT = 2.75                    # grey level-2 band, underside [fit: 2.6 at the NW tip, 3.0 at the S tip, sv 2026]
BAND = L2 + 0.82                 # band top = sill of the first windows [seen sv 2026]
CROWN = L2 + 6 * STOREY + 2.5    # red ends at the head of the seventh window row; grey above [seen]
SKIRT = -0.76                    # wall foot, 0.3 m under the lowest viewer ground along the ring
A_RED = 10.6                     # length of the red zone at the start of A [fit]
A_GLASS = 2.7                    # stair glazing: end of A, the notch, most of C [fit]
C_GREY = 1.1                     # silver strip at the end of C; the rest is stair glazing [fit sv_NE 2026-08, sv_S_a 2026-07]
GRID = [13.4 + 2.7 * i for i in range(9)]       # window centres on A, even storeys; odd ones sit 0.9 m nearer the tip [fit]
NOTCH = 1.15                     # between the ledges the sharp tip is cut back to a grey corner panel [fit sv 2026-08]
CUT = 6.5                        # red ground floor starts this far from the S and NW tips on A [fit sv 2026-07/08]
TIP_COLS = [3.0, 6.3, 9.5, 12.6] # columns along D, metres from the tip: first three [fit sv 2026-08], fourth [inferred]
POCKET = (14.7, 2.5)             # inner corner under the east tip, red wall to door wall, +-1 m [fit sv_E 2026-08, vo_ucal_aurora_exterior]
COLUMNS = [(25.2, -2.35), (28.8, -0.7), (33.65, 1.95), (25.95, 4.03), (20.2, 5.58), (18.55, -0.2)]     # round, r 0.3 [fit, same photos]
# Roof plant: (x, y, width, depth, top, material), turned 12 deg [seen City aerial 2026-09]; tops 29-31 [lidar], split [inferred]
PLANT = [(-2.4, -6.2, 4.1, 7.7, 29.7, WHITE), (1.3, -3.0, 1.9, 8.0, 31.0, GREY), (-6.8, 2.1, 3.2, 1.9, 30.0, WHITE),
         (-3.8, -0.8, 4.4, 0.9, 29.0, MECH), (-2.3, 0.6, 1.0, 4.6, 29.4, MECH), (1.8, 2.8, 1.5, 3.4, 29.2, MECH),
         (3.9, -0.3, 3.2, 1.3, 29.6, MECH), (4.8, -2.1, 4.6, 0.9, 28.9, MECH), (4.6, -4.5, 3.8, 3.4, 28.6, GREY),
         (8.2, -1.4, 2.0, 1.7, 29.9, WHITE), (1.0, -8.9, 1.3, 3.2, 28.4, MECH)]

CAMERAS = {}                     # name -> ((loc, target, lens), (w, h)); committable photos
CAMERAS["ent_east"] = (((25.5, 0.5, 1.7), (16.0, 1.0, 1.5), 20.0), (1024, 640))
# Street View pano (51.074978,-114.1337429) 80y 270h and 45y 262h: position and true heading (URL - 0.5) from bearings of the corners [fit sv 2026-08]
VIEWS = {"sv_ent_east": ak.sv_cam(31.1, 5.3, 2.55, 269.5, 0, 80, (1280, 577)),
         "sv_ent_door": ak.sv_cam(31.1, 5.3, 2.55, 261.5, 0, 45, (1280, 577)),
         "sv_S": ak.sv_cam(-3.9, -53.2, 2.57, 10.4, 0, 80, (1280, 577)),               # 24 Ave NW, Jul 2026
         "sv_S_a": ak.sv_cam(-45.4, -51.0, 1.8, 45, 0, 80, (1280, 577)),            # from the south-west, Jul 2026
         "sv_NW": ak.sv_cam(-10.7, 32.8, 2.37, 232, 0, 40, (1280, 577)),             # KA sv_exitE2, Aug 2026
         "sv_NE": ak.sv_cam(-10.7, 32.8, 2.4, 136.5, 2, 35, (1280, 531)),           # north-east long face, Aug 2026 (URL heading 143)
         "vo_ext": (((41.65, -35.46, 1.6), (15.0, -10.0, 13.0), 20.0), (1500, 600)),    # near vo_ucal_aurora_exterior (cropped banner)
         "top": (((-1.0, -8.0, 300.0), (-1.0, -7.9, 0.0), 100.0), (900, 900))}


def level(k):
    return L2 + k * STOREY


def shift(k):
    return 0.9 if k % 2 else 0.0                                 # storeys are staggered in pairs [seen sv 2026-07]


def win(k, u, w=1.35):
    return (u - w / 2, u + w / 2, level(k) + 0.85, level(k) + 2.3)


def ribbon_win(k, u0, u1, *mat):
    return (u0, u1, level(k) + 0.95, level(k) + 2.4, *mat)


def patch(K, w, mat, u0, u1, z0, z1, ops=()):
    """Cladding patch u0..u1 x z0..z1 with the openings fully inside it: narrow casement on the left, wide pane
    with a pale blind [seen]. lo: one glass quad per opening, so the punched rhythm stays from afar."""
    if u1 - u0 < 0.05 or z1 - z0 < 0.05:
        return
    ins = [o for o in ops if o[0] >= u0 - 1e-6 and o[1] <= u1 + 1e-6 and o[2] >= z0 - 1e-6 and o[3] <= z1 + 1e-6]
    if not ins:
        w.quad(K, "lo", mat, u0, u1, z0, z1)
        return
    P = ak.Kit()
    ak.punched(P, w, z0, z1, mat, ins, GLASS, depth=0.12, u0=u0, u1=u1)
    for (tag, m), faces in P.parts.items():
        for f in faces if tag != "lo_only" else ():
            with K.tinted(PANEL_TINT if m == WHITE else (1, 1, 1)):
                K.face(tag, m, f)
    w.quad(K, "lo_only", mat, u0, u1, z0, z1)
    for a, b, za, zb, *m in ins:
        with K.tinted(PANEL_TINT if m else (1, 1, 1)):
            w.quad(K, "lo_only", m[0] if m else GLASS, a, b, za, zb, o=0.04)
        if m:
            continue
        n = max(1, round((b - a) / 1.45))
        for i in range(n):
            c, e = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
            w.box(K, "hi", MUL, c + 0.38, c + 0.44, za, zb, -0.12, -0.06)
            if i:
                w.box(K, "hi", MUL, c - 0.03, c + 0.03, za, zb, -0.12, -0.06)
            drop = (0.0, 1.0, 0.55, 1.0, 0.3)[round(7 * za + 3 * a) % 5]     # blinds [seen]; which one is down [inferred]
            if drop:
                with K.tinted((0.74, 0.82, 0.77)):
                    for tag, o in (("md", -0.09), ("lo_only", 0.07)):
                        w.quad(K, tag, WHITE, c + 0.46, e - 0.04, zb - drop * (zb - za), zb, o=o)


def glazing(K, w, u0, u1, foot):
    """Stair bay: tall glazing with red frame lines [seen]; over the roof it is a free-standing screen [seen aerial 2026-09]."""
    ak.curtain(K, w, foot, GLASS_TOP, GLASS, RED, u0, u1, mullion=1.5,
               transoms=[level(k) for k in range(9)] + [GLASS_TOP - 0.15], bar=(0.16, 0.07))
    for z in [level(k) for k in range(9) if level(k) > foot] + [GLASS_TOP - 0.2]:      # lo: flat red lines
        w.quad(K, "lo_only", RED, u0, u1, z - 0.1, z + 0.1, o=0.05)
    for u in (u0, (u0 + u1) / 2 - 0.08, u1 - 0.16):
        w.quad(K, "lo_only", RED, u, u + 0.16, foot, GLASS_TOP, o=0.08)
    w.quad(K, "lo", GLASS, u0, u1, ROOF, GLASS_TOP, o=-0.12, facing=-1)
    K.face("lo", RED, [w.p(u, o, GLASS_TOP) for u, o in ((u0, 0), (u1, 0), (u1, -0.12), (u0, -0.12))], (0, 0, 1))


def face_a(K, w, foot, ground):
    """Long face: red tip zone with ribbons, grey panels with punched windows, red ground floor from CUT on."""
    L, end = w.L, w.L - A_GLASS
    ops = [win(k, u - shift(k)) for k in range(8) for u in GRID]
    ops += [win(k, 9.7 if k % 2 else 7.9) for k in range(8)] + [win(7, 4.4)]
    ops += [ribbon_win(k, NOTCH, 4.1 if k % 2 else 5.5) for k in range(7)]
    if ground:
        strip = [(CUT + 1.9, CUT + 6.3, 1.0, 2.35)]             # 3-pane ribbon, then single windows [seen sv 2026-07]
        strip += [(u - 0.65, u + 0.65, 1.0, 2.35) for u in GRID if u > CUT + 8.5]
        patch(K, w, RED, CUT, end, SKIRT, SOFFIT, strip)
    patch(K, w, GREY, 0, A_RED, SOFFIT, BAND)
    patch(K, w, RED, NOTCH, A_RED, BAND, CROWN, ops)
    patch(K, w, GREY, A_RED, end, SOFFIT, CROWN, ops)
    patch(K, w, GREY, 0, end, CROWN, TOP, ops)
    glazing(K, w, end, L, foot)


def face_c(K, w, foot):
    patch(K, w, GREY, w.L - C_GREY, w.L, SOFFIT, TOP)
    glazing(K, w, 0, w.L - C_GREY, foot)


def face_d(K, w):
    """Red tip face in a grey frame: small windows, ribbons that end in a pale panel at the tip [seen]."""
    L = w.L
    ops = [win(k, 1.9 if k % 2 else 2.9) for k in range(8)] + [win(k, L - 5.4) for k in (0, 2, 4, 6, 7)]
    for k in range(7):
        ops += [ribbon_win(k, L - (5.6 if k % 2 else 3.8), L - 2.45), ribbon_win(k, L - 2.4, L - NOTCH, WHITE)]
    patch(K, w, GREY, 0, 1.1, SOFFIT, CROWN)
    patch(K, w, GREY, 1.1, L, SOFFIT, BAND)
    patch(K, w, RED, 1.1, L - NOTCH, BAND, CROWN, ops)
    patch(K, w, GREY, 0, L, CROWN, TOP, ops)


def tip(K, d, a):
    """Tip between red face d and the next long face a: grey band, red ledges round the point, grey corner between them."""
    def wedge(mat, sd, sa, cut, off, z0, z1):
        ring = [d.p(d.L - sd, 0, 0), d.p(d.L - cut, 0, 0), a.p(cut, 0, 0), a.p(sa, 0, 0)]
        ak.slab(K, ak.offset_ring([p[:2] for p in ring], off), z0, z1, mat)
    corner = ak.Wall(d.p(d.L - NOTCH, 0, 0)[:2], a.p(NOTCH, 0, 0)[:2])
    corner.quad(K, "lo", GREY, 0, corner.L, BAND, CROWN)
    wedge(GREY, d.L - 1.1, A_RED, 0.2, 0.15, SOFFIT - 0.03, BAND)
    wedge(GREY, d.L - 1.1, A_RED, 0.2, 0.15, CROWN, CROWN + 0.2)
    for k in range(1, 7):
        wedge(RED, 5.7, 5.6, 0.5, 0.05, level(k - 1) + 2.4, level(k) + 0.95)


def column(K, x, y):
    ak.prism(K, [(x + 0.3 * math.cos(i * math.pi / 6), y + 0.3 * math.sin(i * math.pi / 6)) for i in range(12)],
             SKIRT, SOFFIT, CONC, tag="md")
    with K.tinted((0.95, 0.95, 0.95)):                        # lo: square posts, so the tips do not float from afar
        ak.prism(K, mk.rect(x, y, 0.55, 0.55, 12), SKIRT, SOFFIT, GREY, tag="lo_only")


def bench(K, w, u0, u1):
    """Concrete bench on two legs, 0.35 m in front of wall w [seen sv 2026-08]."""
    for a in (u0, u1 - 0.25):
        w.box(K, "md", CONC, a, a + 0.25, SKIRT, 0.36, 0.38, 0.77)
    w.box(K, "md", CONC, u0, u1, 0.36, 0.5, 0.35, 0.8)


def undercroft(K, d, a):
    """S and NW tips: red wall set back from the C/D corner to face a, soffit, round columns along d [seen sv 2026-07/08]."""
    back = ak.Wall(d.a, a.p(CUT, 0, 0)[:2])
    back.quad(K, "lo", RED, 0, back.L, SKIRT, SOFFIT)
    K.poly("lo", GREY, [d.a, a.a, a.p(CUT, 0, 0)[:2]], SOFFIT, up=False)
    for s in TIP_COLS:
        column(K, *d.p(d.L - s, -0.55, 0)[:2])
    return back


def lounge(K, a, c, cut):
    """Ground floor of the north-east face: storefront with silver piers from the entrance corner to a door that stands
    back under the stair bay, then the red wall of face c [seen sv_NE 2026-08]."""
    end = a.L - cut                                              # u on g of the notch corner
    g = ak.Wall(a.p(cut, 0, 0)[:2], a.p(a.L + 2.9, 0, 0)[:2])
    g.quad(K, "lo", CONC, 0, g.L, SKIRT, 0.05)
    ak.curtain(K, g, 0.05, SOFFIT, GLASS, MUL, 0, end + 0.9, mullion=1.0, transoms=[1.0], bar=(0.06, 0.08))
    ak.piers(K, g, [end - 16.2, end - 11.0, end - 5.0, end + 0.7], 0.4, 0.05, SOFFIT, 0.15, GREY)
    ak.entrance(K, g, end + 0.9, g.L, z=0.05, doors=1, at=end + 1.6, head=2.15, top=2.65, recess=0.1, glass=GLASS,
                frame=MUL, wall=GREY, stone=CONC)
    g.quad(K, "lo", GREY, end + 0.9, g.L, 2.65, SOFFIT)
    step = c.p(3.55, 0, 0)[:2]                                   # the red wall starts here, 1.4 m in front of the door
    side = ak.Wall(a.p(a.L + 2.9, 0, 0)[:2], step)
    side.quad(K, "lo", RED, 0, side.L, SKIRT, SOFFIT)
    K.poly("lo", GREY, [a.p(a.L, 0, 0)[:2], c.a, step, side.a], SOFFIT, up=False)
    c.quad(K, "lo", RED, 3.55, c.L, SKIRT, SOFFIT)
    bench(K, c, 3.95, 5.6)
    bench(K, c, 5.95, 7.6)                                       # [fit sv_NE_ground 2026-08]


def build():
    K = ak.Kit()
    K.tint[GLASS] = (0.94, 1.0, 0.95)                        # pale grey-green [seen sv 2026]
    raw = [tuple(p) for p in O["osm_footprint"]]
    ring = mk.ring([raw[i] for i in CORNERS])                # 13 corners, CCW, same order as CORNERS
    w = ak.walls(ring)
    east_cut = math.dist(ring[9], raw[12])                    # east tip to where the entrance wall meets A of side N
    for s, (a, notch, c, d) in enumerate(SIDES):
        nxt = w[SIDES[(s + 1) % 3][0]]
        foot = SKIRT if s == EAST else SOFFIT                # west and north stair glazing stop at the soffit [seen sv 2026]
        face_a(K, w[a], foot, ground=s != NORTH)
        for i in notch:
            glazing(K, w[i], 0, w[i].L, foot)
        face_c(K, w[c], foot)
        face_d(K, w[d])
        tip(K, w[d], nxt)
        if s != EAST:
            back = undercroft(K, w[d], nxt)
            if s == NORTH:
                with K.tinted((0.6, 0.6, 0.6)):
                    back.box(K, "hi", RED, back.L - 4.1, back.L - 3.0, 1.45, 2.0, 0, 0.04)      # louvre [seen sv 2026-08]
    patch(K, w[2], RED, 0, w[2].L, SKIRT, SOFFIT, [(0.3, 2.8, 0.9, 2.3), (3.5, 4.4, -0.3, 1.9, WHITE)])     # west window, door [seen sv_S_a]
    lounge(K, w[SIDES[NORTH][0]], w[SIDES[NORTH][2]], east_cut)
    west = SIDES[WEST]
    w[west[0]].quad(K, "lo", RED, w[west[0]].L - A_GLASS, w[west[0]].L, SKIRT, SOFFIT)
    w[west[1][0]].quad(K, "lo", RED, 0, w[west[1][0]].L, SKIRT, SOFFIT)
    ak.parapet(K, ring, ROOF, TOP - ROOF, GREY, GREY, FLAT)
    entrance(K, w[SIDES[EAST][2]], ring[9], raw[12])
    for x, y, ww, dd, top, mat in PLANT:
        with K.tinted((0.88, 0.89, 0.88) if mat == WHITE else (1, 1, 1)):
            ak.prism(K, mk.rect(x, y, ww, dd, 12), ROOF, top, mat, mat, tag="lo" if ww * dd > 15 else "md")
    paint(K)
    return K


def paint(K):
    """Grey and red panels are one material (one draw call): give each face its colour."""
    for (tag, m), cols in list(K.cols.items()):
        if m in (GREY, RED):
            tint = RED_TINT if m == RED else GREY_TINT
            cols = [tuple(a * b for a, b in zip(c, tint)) for c in cols]
            K.cols[(tag, m)] = cols
    for tag, m in [k for k in K.parts if k[1] == RED]:
        K.parts[(tag, GREY)] += K.parts.pop((tag, m))
        K.cols[(tag, GREY)] += K.cols.pop((tag, m))


def entrance(K, c, tip_pt, corner):
    """East tip on columns: the glazing of face c ends in a red post; from there a plain red wall runs back to POCKET,
    where the door wall (narrow lights, one pale door pair, silver post) turns out to the north-east corner. The tip
    stands over both [seen sv_E 2026-08, vo_ucal_aurora_exterior]."""
    foot = c.p(c.L - C_GREY + 0.4, 0, 0)[:2]
    c.quad(K, "lo", RED, c.L - C_GREY, c.L - C_GREY + 0.4, SKIRT, SOFFIT)
    R, E = ak.Wall(foot, POCKET), ak.Wall(POCKET, corner)
    R.quad(K, "lo", RED, 0, R.L, SKIRT, SOFFIT)
    bench(K, R, 2.8, 4.95)
    with K.tinted((0.12, 0.12, 0.13)):
        R.box(K, "md", CONC, 5.25, 7.35, SKIRT, 1.2, 0.0, 0.6)   # black bin cabinet with a pale top [seen]
    R.box(K, "md", CONC, 5.2, 7.4, 1.2, 1.27, 0.0, 0.65)
    e1 = E.L - 0.55
    ak.entrance(K, E, 0, e1, z=0.05, doors=2, at=2.5, head=2.25, top=2.65, recess=0, glass=GLASS,
                frame=(WHITE, (0.95, 0.94, 0.91)), transom=(0.5, 0.55, 0.6))
    with K.tinted((0.95, 0.94, 0.91)):
        for u in (0.5, 0.95):                                    # narrow lights south of the doors [seen]
            E.box(K, "hi", WHITE, u - 0.03, u + 0.03, 0.12, 2.58, 0, 0.05)
    E.quad(K, "lo", CONC, 0, e1, SKIRT, 0.05)
    E.quad(K, "lo", GREY, 0, e1, 2.65, SOFFIT)
    E.quad(K, "lo", GREY, e1, E.L, SKIRT, SOFFIT)                # silver corner post
    K.poly("lo", GREY, mk.ring([foot, c.p(c.L, 0, 0)[:2], tip_pt, corner, POCKET]), SOFFIT, up=False)
    for x, y in COLUMNS:
        column(K, x, y)


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Aurora Hall", storeys=9,
                  notes="All sides [seen 2026]; west ground floor partly hidden. Footprint OSM way/392876765; "
                        "roof levels NRCan HRDEM DSM (26.8, 29.5, 31).")


if __name__ == "__main__":
    main()
