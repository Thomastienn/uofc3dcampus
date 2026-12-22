"""ENG exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Remodelled 2026-12-21 on Street View of Jun-Jul 2026 and the City aerial of Sep 2026: vertical W walls (the older leaning
glass was LiDAR smear), dark banded glass behind straight white fins, a glass box over the set-back main entrance with its
three door pairs, the court storey, both louvres, stacks, solar array and atrium grid. [ad 2016] = photos by the architects
(local/refs/eng-hall), used where the 2026 views show the same thing. The stone guard wall and service doors of the court
stair are models/STR_ENG_COURT.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ENG/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ENG.blend, ENG.glb (hi), ENG_md.glb, ENG_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import Pen, letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/
# ref1 (Jgcab, Dec 2016, from the SE ~140 m): fixed-height (1.7 m) LM fit on 4 penthouse/S-face
# corners (points in refpack/REFS.md), rms 3.0 px.
CAMERAS = {"ref1_jgcab": (((82.9, -101.9, 1.7), (12.1, -73.8, 26.1), 16.1), (768, 469))}
# Street View screenshots (UC Geospatial photo spheres, Jul 2026), 1280 x 800 shown at 768 x 480.
# Pano z = LiDAR ground + 2.5 m - F01 datum (court pano ground -4.0, plaza pano ground 0.0).
VIEWS = {"vo_mainDoors": ak.sv_cam(26.76, -41.59, 2.5, 0, 0, 35, (768, 346)),   # sv_mainDoors URL, Jun 2026
         "vo_mainS": ak.sv_cam(28.76, -49.0, 2.5, 0, 0, 80, (768, 346)),
         "vo_name": ak.sv_cam(28.76, -49.0, 2.5, 0, 8, 25, (1024, 640)),
         "vo_c330": ak.sv_cam(4.49, -24.76, -1.5, 330, 25, 100, (768, 480)),
         "vo_c040": ak.sv_cam(4.49, -24.76, -1.5, 40, 20, 100, (768, 480)),
         "vo_w1": ak.sv_cam(-13.2, -35.8, 2.5, 30, 15, 90, (768, 480)),
         "vo_mainClose": ak.sv_cam(27.7, -38.7, 2.5, 0, 0, 80, (768, 346)),      # sv_mainClose URL, Jun 2026
         "vo_courtW": ak.sv_cam(3.8, -14.2, -1.9, 90, 0, 80, (768, 346)),        # sv_courtW URL, Jun 2026
         "vo_courtClose": ak.sv_cam(13.9, -15.3, -1.9, 90, 0, 60, (768, 346)),   # sv_courtClose URL, Jun 2026
         "vo_linkE": ak.sv_cam(3.5, -13.0, -1.9, 270, 0, 80, (768, 346)),        # sv_linkE, Jul 2026; place fitted on the link's edges
         "vo_nw": (((-110.0, 95.0, 75.0), (0.0, 12.0, 8.0), 40.0), (768, 480)),    # no photo: check of the W wall and the roof
         "vo_top": (((5.0, 7.5, 700.0), (5.0, 7.501, 0.0), 240.0), (731, 768))}
LO_MERGE = {"cf_mullion_silver": "cf_metal_white", "cf_concrete_grey": "cf_metal_white",
            "cf_mullion_black": "cf_glass_clear", "cf_rooftop_mech": "cf_metal_white",
            "cf_trim_white": "cf_metal_white"}

# -------------------------------------------------------------------- BUILD ----
# Engineering Block G (2016, Diamond Schmitt + Gibbs Gage), the infill of the old courtyard.
# z 0 = floor 01 = 1115.5 m asl = LiDAR datum (1111.13) + 4.37, as ENA-ENF. Heights [lidar]
# (NRCan HRDEM 2020) unless marked; see refpack/REFS.md.
GR = -4.4                        # sunken south court (B1 walks out onto it)
ROOF, TOP = 18.6, 19.8           # main roof, glass/coping top
PH = 27.0                        # mustard penthouse top (solar array on it)
YS, YN, XE = -8.9, 47.1, 36.4    # S face; N wall (OSM; ENC's S face 47.19, ENB's 47.24); E party wall (ENA from 36.45)
XW = -23.0                       # W wall (END from -23.08) [aerial 2026, lidar half-height]
PH_W, PH_E, PH_S, PH_N = -20.4, 29.35, -3.4, 17.4   # penthouse, 49.7 x 21 m [aerial 2026]; walls vertical [ad 2016]
XL = -17.5                       # SW link E face = W end of the court
XP = 25.4                        # SE pavilion glass box W face = E end of the court
PAV_TOP, LINK_TOP = 14.7, 13.4
LOW = 10.0                       # low roof strip between ENE's zigzag parapet and the W wall [aerial 2026, lidar]
BOX = 3.75                       # underside of the pavilion box [sv mainDoors 2026]
PX, PY = 26.2, -27.0             # pavilion below the box: W and S glass, set back under it
FIN = 43.0 / 27                  # fin pitch [sv mainClose 2026]
GLASS, BLACK, WHITE, CONC = "cf_glass_clear", "cf_mullion_black", "cf_metal_white", "cf_concrete_grey"
YELLOW = (0.86, 0.7, 0.17)       # cf_metal_white tinted to the mustard penthouse cladding [seen]
STONE = (0.42, 0.42, 0.43)       # dark grey stone walls in the court [seen]
ROOFING = (0.86, 0.85, 0.81)     # light grey membrane [aerial 2026]
COPING = (0.38, 0.38, 0.38)      # dark grey flat coping, 1.6 m wide, along the S and W edges [aerial 2026]
CAP = (0.84, 0.78, 0.64)         # beige cap of the terrace wall [sv linkE 2026]
DOOR = ("cf_trim_white", (0.86, 0.89, 0.89))   # light grey aluminium door leaves [sv mainDoors 2026]
# Glass, all cf_glass_clear darkened, so the three tiers keep the same shades [sv 2026]
DARK, OLIVE, PALE = (0.41, 0.41, 0.36), (0.52, 0.55, 0.45), (0.62, 0.7, 0.64)
COURT = (0.66, 0.64, 0.38)       # upper court panes: the yellow walls inside show through
BLUE, BLUE_LOW = (0.74, 0.84, 0.77), (0.44, 0.5, 0.46)    # pavilion box, and the slab edge at its foot
LINK, LINK_SLAB = (0.6, 0.72, 0.7), (0.72, 0.82, 0.74)


def eye(w, u, out, du, zg):
    """Eye-level camera 1.7 m over ground zg, `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, zg + 1.7), w.p(u, 0, zg + 1.5), 24.0), (1024, 640))


# Entrance cameras. The render ground sits at the court (GR): render ent_Spav and ent_Lplaza with MK_GROUND=-0.02 (plaza),
# see render_setup.
CAMERAS |= {"ent_Spav": eye(ak.Wall((PX, PY), (34.6, PY)), 4.3, 11.0, 3.0, 0.0),
            "ent_Wpav": eye(ak.Wall((PX, YS), (PX, PY)), 2.6, 10.0, 3.0, GR),
            "ent_Lcourt": eye(ak.Wall((XL, -25.2), (XL, YS)), 13.7, 10.0, 3.0, GR),
            "ent_Lplaza": eye(ak.Wall((XL, -25.2), (XL, YS)), 3.0, 5.0, 2.0, 0.0)}


def strip(K, tag, mat, p, q, side, nrm, width, proud=0.04):
    """Flat bar `width` wide from p to q, `proud` in front of a plane with unit normal nrm;
    side = unit vector across the bar. Glazing bars on the sloped faces (archkit has none)."""
    pts = [[e[d] + nrm[d] * proud + s * side[d] * width / 2 for d in range(3)]
           for e, s in ((p, -1), (p, 1), (q, 1), (q, -1))]
    K.face(tag, mat, pts, nrm)


def glazing(K, w, u0, u1, z0, z1, bands, us=(), zs=(), bar=0.05, depth=0.07):
    """Glass (lo) in horizontal bands (za, zb, tint), cut to z0..z1, with thin black bars (md) at `us` and `zs`."""
    for za, zb, tint in bands:
        a, b = max(za, z0), min(zb, z1)
        if b > a:
            with K.tinted(tint):
                w.quad(K, "lo", GLASS, u0, u1, a, b)
    for u in us:
        w.box(K, "md", BLACK, u - bar / 2, u + bar / 2, z0, z1, 0, depth)
    for z in zs:
        if z0 < z < z1:
            w.box(K, "md", BLACK, u0, u1, z - bar / 2, z + bar / 2, 0, depth * 0.8)


def even(u0, u1, pitch):
    """Bar positions about `pitch` apart, both ends included."""
    k = round((u1 - u0) / pitch)
    return [u0 + 0.03 + (u1 - u0 - 0.06) * i / k for i in range(k + 1)]


# S and W glass: per storey a dark vision band, then a paler one at the ceiling and slab [sv mainClose 2026]
STOREYS = [b for f in (0.0, 4.6, 9.2) for b in ((f + 0.5, f + 2.7, DARK), (f + 2.7, f + 5.1, OLIVE))]
STOREYS = [(-0.1, 0.5, DARK), *STOREYS, (14.3, 16.5, DARK), (16.5, 18.9, OLIVE), (18.9, TOP, PALE)]
LINES = sorted({b[0] for b in STOREYS[2:]})


def rim(K, ring, zt, h, tint=(1.0, 1.0, 1.0), t=0.3):
    """Parapet in tinted white metal with its top at zt, and the light grey roof h below it."""
    with K.tinted(tint):
        ak.parapet(K, ring, zt - h, h, WHITE, WHITE, "cf_roof_white", t=t)
    K.cols[("lo", "cf_roof_white")][-1] = ROOFING


def south_face(K):
    """S face over the court: dark glass behind straight white fins; glazed B1 set back 1.5 m behind round columns."""
    w = ak.Wall((XW, YS), (XE, YS))
    u = lambda x: x - XW
    for x0, x1, z0 in ((XW, XL, LINK_TOP - 0.6), (XL, XP, 0.0), (XP, XE, PAV_TOP - 0.6)):
        glazing(K, w, u(x0), u(x1), z0, TOP, STOREYS, zs=LINES)
    for i in range(-3, 34):                        # fins 0.6 m deep, to just over the coping [sv linkE 2026, ad 2016]
        x = XL + FIN * i
        if x < XE - 0.2 and i not in (0, 27):      # none in the corners with the link and the pavilion
            z0 = LINK_TOP + 0.05 if x < XL else -0.1 if x < XP else PAV_TOP + 0.05
            w.box(K, "lo", WHITE, u(x) - 0.05, u(x) + 0.05, z0, TOP + 0.25, 0.07, 0.68, back=True)
    # B1 colonnade [sv linkE, courtW 2026]: panes to the soffit, one rail at door height, dark soffit, kerb
    wb = ak.Wall((XL, YS + 1.5), (PX, YS + 1.5))
    glazing(K, wb, 0, wb.L, GR, -0.4, ((GR, GR + 2.1, DARK), (GR + 2.1, 0, COURT)), even(0, wb.L, FIN), (GR + 2.1,), 0.07, 0.1)
    ak.band(K, wb, GR, GR + 0.2, 0.18, CONC, tag="hi")
    with K.tinted(COPING):
        K.poly("lo", WHITE, [(XL, YS), (PX, YS), (PX, YS + 1.5), (XL, YS + 1.5)], -0.4, up=False)
        w.quad(K, "lo", WHITE, u(XL), u(PX), -0.4, 0.0)
    ak.Wall((XL, YS), (XL, YS + 1.5)).quad(K, "lo", CONC, 0, 1.5, GR, -0.4, facing=-1)
    with K.tinted(DARK):
        ak.Wall((PX, YS + 1.5), (PX, YS)).quad(K, "lo", GLASS, 0, 1.5, GR, -0.4)
    for x in (-15.0, -8.6, -2.1, 4.3, 10.7, 17.1, 23.5):    # on the atrium's 6.42 m column grid; 6.3 m measured on sv mainClose
        ak.cylinder(K, (x, YS + 0.45), 0.35, GR, -0.39, CONC, n=12, tag="md")


def main_block(K):
    """W wall over ENE and END, low roof strip in front of it, plain party walls E and N, roof."""
    with K.tinted((0.85, 0.85, 0.83)):
        ak.Wall((XE, YS), (XE, YN)).quad(K, "lo", CONC, 0, YN - YS, GR, TOP)
        ak.Wall((XE, YN), (XW, YN)).quad(K, "lo", CONC, 0, XE - XW, GR, TOP)
        ak.Wall((XW, YN), (XW, 31.0)).quad(K, "lo", CONC, 0, YN - 31.0, GR, LOW)     # inside END
        low = [(XW, YS), (XW, 31.0), (-25.12, 31.0), (-23.31, 27.42), (-26.02, 14.03), (-23.32, 9.65), (-25.86, -3.3), (-23.31, -8.52)]
        with K.tinted(ROOFING):
            ak.prism(K, low, GR, LOW, CONC, "cf_roof_white")
    ww = ak.Wall((XW, YN), (XW, YS))               # glass on the older satellite view, pattern of the S face [inferred]
    glazing(K, ww, 0, ww.L, LOW, TOP, STOREYS, even(0, ww.L, FIN), LINES)
    ring = [(XW, YS), (XE, YS), (XE, YN), (XW, YN)]
    with K.tinted(COPING):
        for x0, y0, x1, y1 in ((XW + 0.05, YS + 0.05, XE - 0.3, YS + 1.6), (XW + 0.05, YS + 1.6, XW + 1.3, YN - 0.3)):
            ak.prism(K, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], ROOF - 0.05, TOP + 0.03, WHITE, WHITE)
    rim(K, ring, TOP, TOP - ROOF, COPING)


def penthouse(K):
    """Mustard metal box over the S half: louvres low on the S side, solar array and plant on top."""
    ring = [(PH_W, PH_S), (PH_E, PH_S), (PH_E, PH_N), (PH_W, PH_N)]
    with K.tinted(YELLOW):
        for w in ak.walls(ring):
            w.quad(K, "lo", WHITE, 0, w.L, ROOF, PH)
            with K.tinted((0.8, 0.8, 0.8)):        # panel joints [ad 2016, sv mainClose 2026]; pitch from the photo
                for i in range(1, round(w.L / 1.5)):
                    x = i * w.L / round(w.L / 1.5)
                    w.quad(K, "hi", WHITE, x - 0.02, x + 0.02, ROOF, PH - 0.12, 0.02)
        s = ak.walls(ring)[0]
        for x0, x1 in ((-11.6, -2.6), (1.0, 19.3)):    # two louvres [sv mainClose 2026; r_CAL 2016]
            a, b = x0 - PH_W, x1 - PH_W
            with K.tinted((0.45, 0.45, 0.45)):
                s.quad(K, "lo", WHITE, a, b, ROOF + 0.4, 22.8, 0.04)
            with K.tinted((0.75, 0.75, 0.75)):
                for j in range(13):
                    z = ROOF + 0.5 + j * 0.29
                    ak.band(K, s, z, z + 0.12, 0.14, WHITE, a, b, tag="hi")
    rim(K, ring, PH, 0.6, YELLOW)
    # solar array: blocks of low rows 1.5 m apart, and the plant between them [aerial 2026]
    for x0, x1, y1, n in ((-10.7, 24.5, 15.6, 2), (-12.7, 22.5, 12.5, 4), (-12.7, -0.6, 6.5, 1), (-18.0, -14.0, 10.0, 6),
                          (-6.5, 26.8, 1.8, 1), (8.2, 12.2, 4.7, 2), (20.6, 26.8, 4.7, 2)):
        for j in range(n):
            y, z = y1 - 1.5 * j, PH - 0.35
            with K.tinted((0.42, 0.42, 0.42)):
                K.face("md", GLASS, [(x0, y - 1.25, z), (x1, y - 1.25, z), (x1, y, z + 0.2), (x0, y, z + 0.2)], (0, -0.2, 1))
    for x0, x1, y0, y1, h in ((0.8, 6.2, 2.8, 5.3, 1.3), (14.2, 19.1, 2.8, 5.3, 1.3), (-11.4, -7.4, 2.3, 4.6, 1.2)):
        ak.prism(K, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], PH - 0.6, PH - 0.6 + h, WHITE, WHITE, tag="md")
    for x0, x1, y0, y1 in ((-17.2, -14.3, 13.5, 16.3), (24.0, 26.8, 8.5, 12.0)):
        ak.prism(K, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], PH - 0.6, PH + 0.9, "cf_rooftop_mech", "cf_rooftop_mech", tag="md")


def atrium(K):
    """Mono-pitch glass roof over the atrium, high on the S (24.0), low on the N (22.2): dark glass, white grid [lidar, aerial 2026]."""
    x0, x1, y0, y1, zs, zn = -14.5, 32.5, 31.5, 43.5, 24.0, 22.2
    m = (1 + ((zs - zn) / (y1 - y0)) ** 2) ** 0.5
    n = (0.0, (zs - zn) / (y1 - y0) / m, 1 / m)
    with K.tinted((0.42, 0.52, 0.47)):
        K.face("lo", GLASS, [(x0, y0, ROOF), (x1, y0, ROOF), (x1, y0, zs), (x0, y0, zs)], (0, -1, 0))
        K.face("lo", GLASS, [(x1, y1, ROOF), (x0, y1, ROOF), (x0, y1, zn), (x1, y1, zn)], (0, 1, 0))
        K.face("lo", GLASS, [(x1, y0, ROOF), (x1, y1, ROOF), (x1, y1, zn), (x1, y0, zs)], (1, 0, 0))
        K.face("lo", GLASS, [(x0, y1, ROOF), (x0, y0, ROOF), (x0, y0, zs), (x0, y1, zn)], (-1, 0, 0))
        K.face("lo", GLASS, [(x0, y0, zs), (x1, y0, zs), (x1, y1, zn), (x0, y1, zn)], n)
    z = lambda y: zs + (zn - zs) * (y - y0) / (y1 - y0)
    for i in range(16):                            # rafters
        x = x0 + 0.08 + (x1 - x0 - 0.16) * i / 15
        strip(K, "lo", WHITE, (x, y0, zs), (x, y1, zn), (1, 0, 0), n, 0.14, 0.06)
    for y in (y0 + 0.1, y0 + 3.4, y0 + 6.6, y0 + 9.8, y1 - 0.1):    # purlins
        strip(K, "md", WHITE, (x0, y, z(y)), (x1, y, z(y)), (0, 1, 0), n, 0.12, 0.04)
    for wall in (ak.Wall((x0, y0), (x1, y0)), ak.Wall((x1, y1), (x0, y1))):    # clerestory mullions
        ak.piers(K, wall, even(0, wall.L, 3.13), 0.08, ROOF, zn - 0.05, 0.1, WHITE)


def roof_units(K):
    """Main-roof plant between the penthouse and the atrium [aerial 2026; heights lidar]."""
    for x, r in ((-3.7, 1.65), (0.0, 1.65), (11.0, 1.45), (14.1, 1.45)):    # two pairs of fat ribbed exhaust stacks
        ak.cylinder(K, (x, 19.9), r, ROOF, 30.2, "cf_rooftop_mech", n=16, tag="lo")
        K.poly("lo", BLACK, ak.circle((x, 19.9), r, 16), 30.0)
    for x in (-11.2, 0.2, 14.3, 24.8):
        ak.prism(K, mk.rect(x, 28.2, 1.3, 1.6), ROOF, ROOF + 2.6, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")


def brace(K, w, p, q, tint, proud, width=0.75):
    """White steel brace seen through the glass: a dull flat strip on the pane, under the bars. p, q = (u, z)."""
    (a, za), (b, zb) = p, q
    m = math.hypot(b - a, zb - za)
    side = (*[-(zb - za) / m * w.t[d] for d in range(2)], (b - a) / m)
    with K.tinted(tint):
        strip(K, "hi", "cf_trim_white", w.p(a, 0, za), w.p(b, 0, zb), side, (*w.n, 0), width, proud)


def pair(K, w, u0, u1, z, h):
    """Glazed door pair: the kit's entrance plus the broad stiles and the mid rail of these leaves [sv mainDoors 2026]."""
    ak.entrance(K, w, u0, u1, z=z, doors=2, leaf=0.9, head=z + h, top=z + h, recess=0.1, glass=(GLASS, DARK), frame=DOOR,
                wall=BLACK, stone=CONC)
    m = (u0 + u1) / 2
    with K.tinted(DOOR[1]):
        w.box(K, "hi", DOOR[0], m - 0.88, m + 0.88, z + 0.96, z + 1.14, -0.11, -0.055)
        for a in (m - 0.81, m - 0.2, m + 0.09, m + 0.7):
            w.box(K, "hi", DOOR[0], a, a + 0.11, z + 0.2, z + h - 0.2, -0.112, -0.062)


def name_sign(K, w):
    """Building and school name in white on the lower glass of the pavilion's S face, a small red mark in front
    [seen SV Jun 2026, 51.079739,-114.1316 looking N]."""
    for text, z, h, end in (("Canadian Natural Resources Limited", 5.48, 0.29, 6.82), ("Engineering Complex", 5.1, 0.29, 4.24),
                            ("Schulich School of Engineering", 4.79, 0.22, 4.7)):
        letters(Pen(K, WHITE), text, w.p(0.66, 0.06, z), h, right=w.t, max_w=end - 0.66, align="LEFT")
    with K.tinted((0.85, 0.12, 0.12)):
        w.quad(K, "md", WHITE, 0.27, 0.48, 5.46, 5.81, 0.06)


def pavilion(K):
    """SE pavilion: a three-storey glass box over a set-back glazed base with the main entrance; dark stone
    and the stair to the plaza on the court side [sv mainS, mainDoors, courtW, courtClose 2026; ad 2016]."""
    ring = [(XP, -28.5), (35.0, -28.5), (35.0, -17.95), (XE, -17.95), (XE, YS), (XP, YS)]
    south, east, step, party, _, west = ak.walls(ring)
    top = PAV_TOP - 0.4                            # white roof edge over the glass
    rows = (7.0, 10.65)
    glazing(K, south, 0, south.L, BOX, top, ((BOX, top, BLUE),), even(0, south.L, 2.4), rows, 0.04, 0.04)
    name_sign(K, south)
    foot = ((BOX, 4.65, BLUE_LOW), (4.65, top, BLUE))
    glazing(K, west, 0, west.L, BOX, top, foot, [0.03, *(1.35 + (west.L - 1.38) * i / 7 for i in range(8))], rows, 0.05, 0.05)
    glazing(K, east, 0, east.L, BOX, top, foot, even(0, east.L, 2.6), rows, 0.05, 0.05)
    for w in (step, party):
        glazing(K, w, 0, w.L, BOX, top, foot)
    for p, q in (((0.5, 12.0), (4.7, 4.9)), ((12.9, 10.9), (8.6, 4.9))):
        brace(K, west, p, q, (0.6, 0.67, 0.62), 0.03)
    for w in (south, east, step, party, west):
        w.quad(K, "lo", WHITE, 0, w.L, top, PAV_TOP)
    rim(K, ring, PAV_TOP, 0.3, t=1.5)              # wide white roof edge [aerial 2026]
    deck = [(XP + 1.5, -27.0), (33.5, -27.0), (33.5, YS), (XP + 1.5, YS)]
    ak.railing(K, [deck[3], deck[0], deck[1], deck[2]], PAV_TOP, "cf_mullion_silver", h=0.9, post=2.0)
    K.poly("lo", WHITE, ring, BOX, up=False)       # soffit

    # base: glass to the court for 10.2 m, then dark stone behind the stair
    base = [(PX, PY), (34.6, PY), (34.6, -17.9), (XE, -17.9), (XE, YS), (PX, YS)]
    s, e, st, pt, _, w = ak.walls(base)
    a, b, g = 1.5, 3.7, 10.2                       # court door [OSM node (25.2, -11.5), level 0; sv courtClose 2026]
    head = GR + 2.1
    rows = (head, -0.45, 2.3)
    dark = ((GR, BOX, DARK),)
    glazing(K, w, 0, a, GR, BOX, dark, (0.04, a - 0.03), rows)
    glazing(K, w, a, b, head, BOX, dark, ((a + b) / 2,), rows[1:])
    glazing(K, w, b, g, GR, BOX, dark, even(b, g, 1.6), rows)
    glazing(K, w, g, w.L, 0.4, BOX, dark, even(g, w.L, 1.6)[1:], rows)
    with K.tinted(DARK):
        w.box(K, "md", BLACK, a, b, head - 0.03, head + 0.03, 0, 0.056)
    for p, q, o in (((4.8, 3.4), (9.0, GR + 0.3), 0.03), ((9.0, 3.4), (4.8, GR + 0.3), 0.045)):
        brace(K, w, p, q, (0.48, 0.5, 0.44), o)
    pair(K, w, a, b, GR, 2.1)
    with K.tinted(STONE):
        w.quad(K, "lo", CONC, g, w.L, GR, 0.4)
    for f in (s, e, st, pt):                       # below the plaza [inferred]
        f.quad(K, "lo", CONC, 0, f.L, GR, 0)
    glazing(K, e, 0, e.L, 0, BOX, dark, even(0, e.L, 1.6), (2.3,))
    for f in (st, pt):
        glazing(K, f, 0, f.L, 0, BOX, dark)

    # main entrance [OSM node (30.8, -27.2), entrance=main, level 1]: three separate pairs between dark posts
    us, h = (0.73, 3.14, 5.55), 2.3
    glazing(K, s, 0, s.L, h, BOX, dark, (0.04, us[0] - 0.05, us[2] + 2.18, s.L - 0.04), (h + 0.04, BOX - 0.06), 0.08, 0.1)
    for c0, c1 in ((0, us[0]), (us[2] + 2.13, s.L)):
        glazing(K, s, c0, c1, 0, h, dark, (c0 + 0.04, c1 - 0.05), (0.08,), 0.08, 0.1)
    for u in us:
        pair(K, s, u, u + 2.13, 0.0, h)
    with K.tinted(DOOR[1]):                        # door-opener post at the E end
        s.box(K, "hi", DOOR[0], s.L + 0.25, s.L + 0.5, 0, 1.4, 0.8, 1.0, back=True)
    for u in us[1:]:
        w0 = u - 0.28
        s.quad(K, "lo", BLACK, w0, u, 0, h)
        s.box(K, "md", BLACK, w0 + 0.05, u - 0.05, 0, BOX, 0, 0.16)

    # stair from the court (N) up to the plaza (S); its stone guard wall is STR_ENG_COURT's
    x1, x2, ya, yb, ye, n = 24.9, PX - 0.02, -18.4, -26.2, -28.4, 26
    for i in range(n):
        y0, y1 = ya + (yb - ya) * i / n, ya + (yb - ya) * (i + 1) / n
        z0, z1 = GR - GR / n * i, GR - GR / n * (i + 1)
        K.face("md", CONC, [(x1, y0, z0), (x2, y0, z0), (x2, y0, z1), (x1, y0, z1)], (0, 1, 0))
        K.face("md", CONC, [(x1, y0, z1), (x2, y0, z1), (x2, y1, z1), (x1, y1, z1)], (0, 0, 1))
    K.face("lo_only", CONC, [(x1, ya, GR), (x2, ya, GR), (x2, yb, 0), (x1, yb, 0)], (0, 0.4, 1))
    K.face("lo", CONC, [(x1, yb, 0), (x2, yb, 0), (x2, ye, 0), (x1, ye, 0)], (0, 0, 1))
    with K.tinted(STONE):                          # its side and end, behind that wall
        K.face("lo", CONC, [(x1, ya, GR), (x1, yb, -0.2), (x1, ye, -0.01), (x1, ye, GR)], (-1, 0, 0))
        K.face("lo", CONC, [(x1, ye, GR), (x2, ye, GR), (x2, ye, -0.01), (x1, ye, -0.01)], (0, -1, 0))


def link(K):
    """SW glass link to Block E, B1 to F03, dark stone base and terrace on the court side [sv linkE, linkE2 2026; lidar]."""
    ring = [(-26.0, -25.2), (XL, -25.2), (XL, YS), (-23.3, YS), (-26.0, -22.0)]
    ws = ak.walls(ring)
    w, L = ws[1], ws[1].L
    a, b, g, head = 12.7, 14.7, 11.9, GR + 2.1     # court-level door [sv linkE 2026; OSM node (-19.3, -11.5), level 0; x 1.8 m off the face]
    with K.tinted(STONE):
        w.quad(K, "lo", CONC, 0, g, GR, 0)
    low = ((GR, 0, DARK),)
    glazing(K, w, g, a, GR, 0, low, (g + 0.04, a - 0.03), (head, -0.55))
    glazing(K, w, b, L, GR, 0, low, (b + 0.03, L - 0.04), (head, -0.55))
    glazing(K, w, a, b, head, 0, low, ((a + b) / 2,), (head + 0.03, -0.55))
    ak.band(K, w, -0.12, 0.0, 0.12, WHITE)         # pale line over the stone and the court door
    pair(K, w, a, b, GR, 2.1)
    d, e = 2.0, 4.0                                # plaza-level door onto the terrace [sv linkE 2026; OSM node (-19.2, -22.2), level 1]
    zs = (1.86, 3.1, 3.74, 5.75, 7.0, 7.7, 9.85, 11.1, 12.07)
    bands = ((0, 3.1, LINK), (3.1, 3.74, LINK_SLAB), (3.74, 7.0, LINK), (7.0, 7.7, LINK_SLAB), (7.7, 11.1, LINK), (11.1, LINK_TOP, LINK_SLAB))
    us = even(0, L, 1.5)
    for u0, u1, z0 in ((0, d, 0), (d, e, 2.3), (e, L, 0)):
        glazing(K, w, u0, u1, z0, LINK_TOP, bands, [u for u in us if u0 <= u < u1], zs, 0.06, 0.08)
    pair(K, w, d, e, 0.0, 2.3)
    # terrace in front of that door, level with it: stone retaining wall, beige cap, cable rail
    t = [(XL + 0.02, -25.28), (-12.0, -25.28), (-12.0, -20.6), (XL + 0.02, -20.6)]
    with K.tinted(STONE):
        for f in ak.walls(t)[:3]:
            f.quad(K, "lo", CONC, 0, f.L, GR, -0.14)
    with K.tinted(CAP):
        ak.prism(K, t, -0.14, -0.02, WHITE, WHITE)
    ak.railing(K, [(-12.1, -20.7), (XL + 0.1, -20.7)], -0.02, "cf_mullion_silver")
    ws[0].quad(K, "lo", CONC, 0, ws[0].L, GR, LINK_TOP)       # on ENE's S part
    with K.tinted(LINK):
        for f in ws[3:]:
            f.quad(K, "lo", GLASS, 0, f.L, 9.0, LINK_TOP)      # over ENE's N wing roof
    rim(K, ring, LINK_TOP, 0.6)


def build():
    K = ak.Kit()
    south_face(K)
    main_block(K)
    penthouse(K)
    atrium(K)
    roof_units(K)
    pavilion(K)
    link(K)
    return K


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so it sits at the court (GR)."""
    obj.location.z -= GR
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z += GR


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = float(os.environ.get("MK_GROUND", GR))                       # render ground at the court, as END does
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, bearing=160, elev=30), (640, 480)), **CAMERAS}   # court side
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  osm="way/452550147", name="Engineering Block G", storeys=5,
                  notes="z 0 = floor 01 (1115.5 m asl); S face rises from the sunken court at z -4.4")


if __name__ == "__main__":
    main()
