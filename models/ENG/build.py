"""ENG exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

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
         "vo_c330": ak.sv_cam(4.49, -24.76, -1.5, 330, 25, 100, (768, 480)),
         "vo_c040": ak.sv_cam(4.49, -24.76, -1.5, 40, 20, 100, (768, 480)),
         "vo_w1": ak.sv_cam(-13.2, -35.8, 2.5, 30, 15, 90, (768, 480)),
         "vo_top": (((5.0, 7.5, 700.0), (5.0, 7.501, 0.0), 240.0), (731, 768))}
LO_MERGE = {"cf_mullion_silver": "cf_metal_white", "cf_concrete_grey": "cf_metal_white",
            "cf_glass_skylight": "cf_glass_clear", "cf_glass_dark": "cf_glass_clear",
            "cf_rooftop_mech": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Engineering Block G (2016, Diamond Schmitt + Gibbs Gage), the infill of the old courtyard.
# z 0 = floor 01 = 1115.5 m asl = LiDAR datum (1111.13) + 4.37, as ENA-ENF. Heights [lidar]
# (NRCan HRDEM 2020) unless marked; see refpack/REFS.md.
GR = -4.4                        # sunken south court (B1 walks out onto it)
ROOF, TOP = 18.6, 19.8           # main roof, glass/coping top
PH = 27.0                        # mustard penthouse top (solar array on it)
YS, YN, XE = -8.9, 47.1, 36.4    # S face; N wall (OSM; ENC's S face 47.19, ENB's 47.24); E party wall (ENA from 36.45)
XWN = -23.0                      # W wall north of the lean (END from -23.08)
PH_S, PH_N, PH_E = -3.4, 17.4, 29.35  # penthouse S, N, E faces [lidar shoulders; sat roofs lean ~5 m E]
LEAN_N = 21.0                    # N end of the W lean; it runs on past the penthouse to the main roof [lidar]
XL = -17.5                       # SW link E face = W end of the court
XP = 25.6                        # SE pavilion W face = E end of the court
PAV_TOP, LINK_TOP = 14.7, 13.4
L0 = 12.0                        # the W lean starts above ENE's roof (ENE parapet 12.0-12.6)
GLASS = "cf_glass_clear"
YELLOW = (0.86, 0.7, 0.17)       # cf_metal_white tinted to the mustard penthouse cladding [seen]
STONE = (0.42, 0.42, 0.43)       # dark grey stone walls in the court [seen]


def eye(w, u, out, du, zg):
    """Eye-level camera 1.7 m over ground zg, `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, zg + 1.7), w.p(u, 0, zg + 1.5), 24.0), (1024, 640))


# Entrance cameras. The render ground sits at the court (GR): render ent_Spav with MK_GROUND=-0.02 (plaza)
# and ent_Lplaza with MK_GROUND=-1.6 (foot of the steps), see render_setup.
CAMERAS |= {"ent_Spav": eye(ak.Wall((XP, -27.3), (35.0, -27.3)), 5.2, 11.0, 3.0, 0.0),
            "ent_Wpav": eye(ak.Wall((XP, YS), (XP, -27.3)), 2.6, 10.0, 3.0, GR),
            "ent_Lcourt": eye(ak.Wall((XL, -25.2), (XL, YS)), 13.7, 10.0, 3.0, GR),
            "ent_Lplaza": eye(ak.Wall((XL, -25.2), (XL, YS)), 3.0, 10.0, 3.0, -1.6)}


def xlean(z):
    """W face y YS..LEAN_N: one glass plane leaning in, x -26.7 at z 9.7 to x -18.9 at z 27 [lidar]."""
    return -26.7 + 0.451 * (z - 9.7)


def strip(K, tag, mat, p, q, side, nrm, width, proud=0.04):
    """Flat bar `width` wide from p to q, `proud` in front of a plane with unit normal nrm;
    side = unit vector across the bar. Glazing bars on the sloped faces (archkit has none)."""
    pts = [[e[d] + nrm[d] * proud + s * side[d] * width / 2 for d in range(3)]
           for e, s in ((p, -1), (p, 1), (q, 1), (q, -1))]
    K.face(tag, mat, pts, nrm)


def lean_face(K):
    """W face y YS..LEAN_N: leaning glass, mustard top over the penthouse, glazing bars."""
    zg = 22.6                                     # mustard band above (sat: 2 m wide strip)
    m = (1 + 0.451 ** 2) ** 0.5
    n = (-1 / m, 0.0, 0.451 / m)
    for y0, y1, zt in ((YS, PH_S, TOP), (PH_S, PH_N, PH), (PH_N, LEAN_N, TOP)):
        zb = min(zg, zt)
        K.face("lo", GLASS, [(xlean(L0), y1, L0), (xlean(L0), y0, L0), (xlean(zb), y0, zb), (xlean(zb), y1, zb)], n)
        if zt > zg:
            with K.tinted(YELLOW):
                K.face("lo", "cf_metal_white", [(xlean(zg), y1, zg), (xlean(zg), y0, zg),
                                                (xlean(zt), y0, zt), (xlean(zt), y1, zt)], n)
        k = int((y1 - y0) / 1.6) + 1
        for i in range(1, k):                     # mullions up the slope
            y = y0 + (y1 - y0) * i / k
            strip(K, "md", "cf_mullion_silver", (xlean(L0), y, L0), (xlean(zb), y, zb), (0, 1, 0), n, 0.08)
        for z in (13.8, 18.4):                    # floor lines
            if z < zb:
                strip(K, "md", "cf_mullion_silver", (xlean(z), y0, z), (xlean(z), y1, z), (0, 0, 1), n, 0.1, 0.03)
    # wall below the lean (inside ENE) and the end caps
    ak.Wall((xlean(L0), LEAN_N), (xlean(L0), YS)).quad(K, "lo", "cf_concrete_grey", 0, LEAN_N - YS, GR, L0)
    zx = 9.7 + (XWN + 26.7) / 0.451               # where the lean passes x -23
    K.face("lo", GLASS, [(xlean(L0), LEAN_N, L0), (XWN, LEAN_N, L0), (XWN, LEAN_N, zx)], (0, 1, 0))


def blade(K, w, u, z0, z1, phase, width=0.6, out=0.36, n=6):
    """Twisting white fin: a 2-sided blade centred `out` m off the glass, turning +-35 deg up the
    facade [seen sv: the fins twist; the exact pattern is inferred]."""
    def edge(z, side):
        a = math.radians(35) * math.sin(math.pi * (z - z0) / (z1 - z0) * 1.5 + phase)
        h = [(math.cos(a) * w.n[d] + math.sin(a) * w.t[d]) * width / 2 for d in range(2)]
        c = w.p(u, out, z)
        c = (c[0] - h[1] / width * 0.03 * side, c[1] + h[0] / width * 0.03 * side)   # 3 cm thick
        return (c[0] - h[0], c[1] - h[1], z), (c[0] + h[0], c[1] + h[1], z)
    zs = [z0 + (z1 - z0) * j / n for j in range(n + 1)]
    for za, zb in zip(zs, zs[1:]):
        for side in (1, -1):
            (a0, a1), (b0, b1) = edge(za, side), edge(zb, side)
            pts = [a0, a1, b1, b0]
            K.face("md", "cf_metal_white", pts[::-1] if side > 0 else pts)


def south_face(K):
    """S face over the court: 4 glazed storeys with white fins over a B1 colonnade set back 1.5 m."""
    w = ak.Wall((-26.0, YS), (XE, YS))           # u = x + 26
    u = lambda x: x + 26.0
    ak.curtain(K, w, 0, TOP, GLASS, "cf_mullion_silver", u(XL), u(XP), mullion=99, transoms=[4.6, 9.2, 13.8, 18.4])
    ak.curtain(K, w, PAV_TOP, TOP, GLASS, "cf_mullion_silver", u(XP), u(XE), mullion=1.5, transoms=[18.4])
    K.face("lo", GLASS, [(xlean(L0), YS, L0), (XL, YS, L0), (XL, YS, TOP), (xlean(TOP), YS, TOP),
                         (xlean(LINK_TOP), YS, LINK_TOP)], (0, -1, 0))   # W end over the link
    # white fins every 1.5 m (they twist in reality; straight here) [seen]
    k = int((XP - XL) / 1.5)
    for i in range(1, k):
        blade(K, w, u(XL) + (XP - XL) * i / k, 0.05, TOP - 0.15, 0.9 * i)
    ak.band(K, w, TOP - 0.15, TOP + 0.02, 0.6, "cf_metal_white", u(XL), u(XP))   # cap over the fins
    # B1 colonnade: storefront 1.5 m back, soffit, round columns on the face line [seen]
    wb = ak.Wall((XL, YS + 1.5), (XP, YS + 1.5))
    ak.curtain(K, wb, GR, 0, GLASS, "cf_mullion_silver", 0, wb.L, mullion=1.8, transoms=[GR + 2.8])
    K.poly("lo", "cf_metal_white", [(XL, YS), (XP, YS), (XP, YS + 1.5), (XL, YS + 1.5)], 0.0, up=False)
    ak.Wall((XL, YS), (XL, YS + 1.5)).quad(K, "lo", "cf_concrete_grey", 0, 1.5, GR, 0, facing=-1)
    ak.Wall((XP, YS + 1.5), (XP, YS)).quad(K, "lo", "cf_concrete_grey", 0, 1.5, GR, 0, facing=-1)
    for i in range(1, 6):
        ak.cylinder(K, (XL + (XP - XL) * i / 6, YS + 0.45), 0.3, GR, -0.01, "cf_metal_white", n=8, tag="md")


def main_block(K):
    # E party wall (ENA) and N party wall (ENC): plain, mostly hidden [inferred]
    with K.tinted((0.85, 0.85, 0.83)):
        ak.Wall((XE, YS), (XE, YN)).quad(K, "lo", "cf_concrete_grey", 0, YN - YS, GR, TOP)
        ak.Wall((XE, YN), (XWN, YN)).quad(K, "lo", "cf_concrete_grey", 0, XE - XWN, GR, TOP)
        ak.Wall((XWN, YN), (XWN, LEAN_N)).quad(K, "lo", "cf_concrete_grey", 0, YN - LEAN_N, GR, 13.2)
    # W face north of the lean, above END/ENE: glazed like the lean [inferred]
    wn = ak.Wall((XWN, YN), (XWN, LEAN_N))
    ak.curtain(K, wn, 13.2, TOP, GLASS, "cf_mullion_silver", 0, wn.L, mullion=1.6, transoms=[18.4])
    roof = [(-22.0, YS), (XE, YS), (XE, YN), (XWN, YN), (XWN, LEAN_N), (-22.0, LEAN_N)]
    ak.parapet(K, roof, ROOF, TOP - ROOF, "cf_metal_white", "cf_metal_white", "cf_roof_white")


def penthouse(K):
    """Mustard metal box over the S half, solar array on top [seen sv, sat; lidar]."""
    xw = lambda z: xlean(z) + 0.02
    with K.tinted(YELLOW):
        K.face("lo", "cf_metal_white", [(xw(ROOF), PH_S, ROOF), (PH_E, PH_S, ROOF), (PH_E, PH_S, PH), (xw(PH), PH_S, PH)], (0, -1, 0))
        K.face("lo", "cf_metal_white", [(PH_E, PH_N, ROOF), (xw(ROOF), PH_N, ROOF), (xw(PH), PH_N, PH), (PH_E, PH_N, PH)], (0, 1, 0))
        we = ak.Wall((PH_E, PH_S), (PH_E, PH_N))
        we.quad(K, "lo", "cf_metal_white", 0, we.L, ROOF, PH)
        ws = ak.Wall((xw(ROOF), PH_S), (PH_E, PH_S))
        with K.tinted((0.85, 0.85, 0.85)):        # panel seams every 3 m
            ak.piers(K, ws, [3.0 * i for i in range(2, int(ws.L / 3))], 0.08, ROOF, PH - 0.7, 0.04, "cf_metal_white")
            ak.piers(K, we, [3.0 * i for i in range(1, int(we.L / 3))], 0.08, ROOF, PH - 0.7, 0.04, "cf_metal_white")
        top = [(xw(PH), PH_S), (PH_E, PH_S), (PH_E, PH_N), (xw(PH), PH_N)]
        ak.parapet(K, top, PH - 0.6, 0.6, "cf_metal_white", "cf_metal_white", "cf_roof_white")
    K.cols[("lo", "cf_roof_white")][-1] = (1.0, 1.0, 1.0)   # the roof inside stays white [sat]
    # solar array: rows of panels tilted to the south (hi) [seen sat]
    for x0, x1 in ((-15.0, 5.0), (7.0, 28.5)):
        for j in range(6):
            y, z = PH_S + 2.0 + j * 2.9, PH - 0.3
            K.face("hi", "cf_glass_dark", [(x0, y, z), (x1, y, z), (x1, y + 1.7, z + 0.7), (x0, y + 1.7, z + 0.7)], (0, -0.4, 1))
    for cx, cy, a, b in ((-12.0, PH_N - 3.5, 3.0, 2.0), (22.0, PH_N - 3.5, 4.0, 2.5)):
        ak.prism(K, mk.rect(cx, cy, a, b), PH - 0.6, PH + 1.2, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")


def atrium(K):
    """Mono-pitch glass roof over the atrium, high on the S (24.0), low on the N (22.2) [lidar, sat]."""
    x0, x1, y0, y1, zs, zn = -14.5, 32.5, 31.5, 43.5, 24.0, 22.2
    K.face("lo", GLASS, [(x0, y0, ROOF), (x1, y0, ROOF), (x1, y0, zs), (x0, y0, zs)], (0, -1, 0))
    K.face("lo", GLASS, [(x1, y1, ROOF), (x0, y1, ROOF), (x0, y1, zn), (x1, y1, zn)], (0, 1, 0))
    K.face("lo", GLASS, [(x1, y0, ROOF), (x1, y1, ROOF), (x1, y1, zn), (x1, y0, zs)], (1, 0, 0))
    K.face("lo", GLASS, [(x0, y1, ROOF), (x0, y0, ROOF), (x0, y0, zs), (x0, y1, zn)], (-1, 0, 0))
    m = (1 + ((zs - zn) / (y1 - y0)) ** 2) ** 0.5
    n = (0.0, (zs - zn) / (y1 - y0) / m, 1 / m)
    K.face("lo", "cf_glass_skylight", [(x0, y0, zs), (x1, y0, zs), (x1, y1, zn), (x0, y1, zn)], n)
    z = lambda y: zs + (zn - zs) * (y - y0) / (y1 - y0)
    for i in range(1, 16):                         # rafters
        x = x0 + (x1 - x0) * i / 16
        strip(K, "md", "cf_mullion_silver", (x, y0, zs), (x, y1, zn), (1, 0, 0), n, 0.12)
    for y in (y0 + 4, y0 + 8):                     # purlins
        strip(K, "md", "cf_mullion_silver", (x0, y, z(y)), (x1, y, z(y)), (0, 1, 0), n, 0.1, 0.03)
    for wall in (ak.Wall((x0, y0), (x1, y0)), ak.Wall((x1, y1), (x0, y1))):    # clerestory mullions
        k = int(wall.L / 2.9)
        ak.piers(K, wall, [wall.L * i / k for i in range(1, k)], 0.08, ROOF, zn - 0.05, 0.1, "cf_mullion_silver")


def roof_units(K):
    """Main-roof plant between the penthouse and the atrium [sat; heights lidar]."""
    for cx, z1 in ((-1.0, 30.0), (12.5, 24.0)):    # exhaust fan stacks
        for dx in (-1.8, 0.0, 1.8):
            ak.cylinder(K, (cx + dx, 22.8), 0.75, ROOF, z1, "cf_rooftop_mech", top="cf_rooftop_mech", n=10, tag="hi")
    for cx in (-10.0, 1.0, 16.0, 26.0):
        ak.prism(K, mk.rect(cx, 28.0, 3.0, 2.2), ROOF, ROOF + 1.8, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")


def pavilion(K):
    """SE glass pavilion over the sunken theatre stair; court-side B1 wall in dark stone [seen sv]."""
    ring = [(XP, -27.3), (35.0, -27.3), (35.0, -17.95), (XE, -17.95), (XE, YS), (XP, YS)]
    for i, w in enumerate(ak.walls(ring)):
        if i == 4:                                 # against the main S face
            continue
        z0 = 0.0
        if i == 5:                                 # W face on the court: B1 doors (N) and stone (S)
            with K.tinted(STONE):
                w.quad(K, "lo", "cf_concrete_grey", 6.0, w.L, GR, 0)
            a, b, c = 1.5, 3.7, GR + 2.7                   # court door [OSM node (25.2, -11.5), level 0; seen sv May 2026]
            ak.curtain(K, w, GR, 0, GLASS, "cf_mullion_silver", 0, a, mullion=1.8, transoms=[GR + 2.8])
            ak.curtain(K, w, GR, 0, GLASS, "cf_mullion_silver", b, 6.0, mullion=1.8, transoms=[GR + 2.8])
            ak.curtain(K, w, c, 0, GLASS, "cf_mullion_silver", a, b, mullion=1.8)
            ak.entrance(K, w, a, b, z=GR, doors=2, leaf=0.9, head=GR + 2.3, top=c, recess=0.3, glass=GLASS,
                        frame="cf_mullion_silver", wall="cf_mullion_silver", stone="cf_concrete_grey")
        else:                                      # plaza sides: grade 0 to -2; plinth below [inferred]
            w.quad(K, "lo", "cf_concrete_grey", 0, w.L, GR, 0)
        if i == 0:                                 # main entrance [OSM node (30.8, -27.2), entrance=main, level 1]
            # [seen sv Jun 2026 mainDoors/mainClose] 3 door pairs (6 leaves) with grey piers/sidelights, flat threshold,
            # transom band, cantilevered glass box over it as canopy; opener post E. Opening ~7 m [approx from proportions].
            a, b, c = 1.7, 8.7, 4.5
            ak.curtain(K, w, z0, PAV_TOP, GLASS, "cf_mullion_silver", 0, a, mullion=1.5, transoms=[4.6, 9.2])
            ak.curtain(K, w, z0, PAV_TOP, GLASS, "cf_mullion_silver", b, w.L, mullion=1.5, transoms=[4.6, 9.2])
            ak.curtain(K, w, c, PAV_TOP, GLASS, "cf_mullion_silver", a, b, mullion=1.5, transoms=[9.2])
            ak.entrance(K, w, a, b, z=0.0, doors=6, leaf=0.95, at=5.2, head=2.6, top=c, recess=0.6, glass=GLASS,
                        frame=("cf_mullion_silver", (0.72, 0.73, 0.75)), wall="cf_mullion_silver", stone="cf_concrete_grey",
                        opener=(9.0, 0.9))
            # glass box cantilevered ~1.2 m over the doors, 4.5..13.5 [seen sv mainS; depth/height inferred]
            with K.tinted(K.tint[GLASS]):
                w.box(K, "md", GLASS, a - 0.4, b + 0.4, c, 13.5, 0, 1.2, back=False)
            ak.band(K, w, c - 0.02, c + 0.25, 1.25, "cf_mullion_silver", a - 0.4, b + 0.4)
        else:
            ak.curtain(K, w, z0, PAV_TOP, GLASS, "cf_mullion_silver", mullion=1.5, transoms=[4.6, 9.2])
    ak.parapet(K, ring, PAV_TOP - 0.6, 0.6, "cf_metal_white", "cf_metal_white", "cf_roof_white")
    # stair up along the W face from the court (N) to the plaza (S), dark stone guard wall [seen sv]
    y0, y1, xo = -13.0, -27.3, XP - 2.6
    K.face("hi", "cf_concrete_grey", [(xo, y0, GR), (XP - 0.02, y0, GR), (XP - 0.02, y1, 0.0), (xo, y1, 0.0)], (0, -0.3, 1))
    with K.tinted(STONE):
        K.face("hi", "cf_concrete_grey", [(xo - 0.02, y1, GR), (xo - 0.02, y0, GR), (xo - 0.02, y1, 1.0)], (-1, 0, 0))


def link(K):
    """SW glass link to Block E, B1 to F03, dark stone base on the court side [seen sv; lidar]."""
    ring = [(-26.0, -25.2), (XL, -25.2), (XL, YS), (-23.3, YS), (-26.0, -22.0)]
    ws = ak.walls(ring)
    w, L = ws[1], ws[1].L
    a, b, c = 12.7, 14.7, GR + 2.7                 # court-level door [seen sv Jun 2026; OSM node (-19.3, -11.5), level 0; x 1.8 m off the face]
    with K.tinted(STONE):
        for u0, u1, z0, z1 in ((0, a, GR, 0), (b, L, GR, 0), (a, b, c, 0)):
            w.quad(K, "lo", "cf_concrete_grey", u0, u1, z0, z1)
    ak.entrance(K, w, a, b, z=GR, doors=2, leaf=0.9, head=GR + 2.3, top=c, recess=0.3, glass=GLASS,
                frame="cf_mullion_silver", wall=("cf_concrete_grey", STONE), stone=("cf_concrete_grey", STONE))
    d, e = 2.0, 4.0                                # plaza-level door [inferred, no photo; OSM node (-19.2, -22.2), level 1], steps down to the court
    ak.curtain(K, w, 0, LINK_TOP, GLASS, "cf_mullion_silver", 0, d, mullion=1.6, transoms=[4.6, 9.2])
    ak.curtain(K, w, 0, LINK_TOP, GLASS, "cf_mullion_silver", e, L, mullion=1.6, transoms=[4.6, 9.2])
    ak.curtain(K, w, 3.0, LINK_TOP, GLASS, "cf_mullion_silver", d, e, mullion=1.6, transoms=[4.6, 9.2])
    ak.entrance(K, w, d, e, z=0.0, doors=2, leaf=0.9, head=2.4, top=3.0, recess=0.3, glass=GLASS,
                frame="cf_mullion_silver", wall="cf_mullion_silver", stone="cf_concrete_grey",
                steps=dict(ground=-1.6, n=8, run=0.3, landing=2.0, u=(d - 0.1, e + 0.1), rails=[d - 0.05, e + 0.05]))
    ws[0].quad(K, "lo", "cf_concrete_grey", 0, ws[0].L, GR, LINK_TOP)       # on ENE's S part
    for w in ws[3:]:
        w.quad(K, "lo", GLASS, 0, w.L, 9.0, LINK_TOP)                         # over ENE's N wing roof
    ak.parapet(K, ring, LINK_TOP - 0.6, 0.6, "cf_metal_white", "cf_metal_white", "cf_roof_white")


def build():
    K = ak.Kit()
    K.tint[GLASS] = (0.68, 0.82, 0.74)             # greener, darker than the library clear glass [seen]
    south_face(K)
    lean_face(K)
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
