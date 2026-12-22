"""ENC (Engineering Block C) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Massing from NRCan 2020 LiDAR + OSM way/1174097740 + plans; facades from UC Geospatial Street View
photo spheres (Jul 2026, view only); tower W face and W entrance from Google Street View (May 2023,
models/END/refs/view_only). See refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ENC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ENC.blend, ENC.glb (hi), ENC_md.glb, ENC_lo.glb, meta.json, renders/.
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
REFS = 0                         # no free-licence photo of ENC exists (refs/SOURCES.md)
CAMERAS = {"ent_E": ((( 33.0, 0.8, -2.4), (20.2, 0.8, -3.0), 24.0), (1024, 640))}   # eye level (grade -4.1 + 1.7)
# Street View, view only: one camera per photo in refs/view_only/ (and END's two of 2023-05), same name,
# heading, vertical fov and aspect. Positions fitted to building corners in the photo (the URL's are up to
# 7 m off); z = LiDAR ground at the pano - 6.2 (F01) + 2.5.
VIEWS = {
    "vo_sv_N_LT_brick": ak.sv_cam(-5.5, 48.7, -3.4, 150, 0, 80, (768, 346)),
    "vo_sv_NW_dock": ak.sv_cam(-26.0, 46.0, -3.4, 165, 0, 70, (768, 346)),
    "vo_sv_W_mid": ak.sv_cam(-45.7, 39.5, -3.4, 172, 0, 60, (768, 346)),
    "vo_sv_E_cube_N": ak.sv_cam(44.6, 3.4, -1.7, 300, 0, 40, (768, 346)),
    "vo_sv_entE_zoom": ak.sv_cam(44.6, 3.4, -1.7, 279, 0, 35, (768, 346)),
    "vo_sv_gpu_W_h95_fov30": ak.sv_cam(-82.2, -6.9, -2.5, 95, 0, 30, (768, 354)),   # models/END/refs/view_only
    "vo_sv_gpu_W_h90": ak.sv_cam(-82.2, -6.9, -2.5, 90, 0, 80, (768, 354)),
    "vo_top": (((-5.0, 0.0, 700.0), (-5.0, 0.01, 0.0), 210.0), (600, 550)),     # vs refs/view_only/vo_esri_top.jpg
}
LO_MERGE = {"cf_glass_skylight": "cf_glass_clear", "cf_trim_dark": "cf_concrete_grey",
            "cf_metal_white": "cf_concrete_grey"}

# -------------------------------------------------------------------- BUILD ----
# z = 0 is floor 01 = 1115.5 m asl (data/floor_levels.json: 6.2 m above the 1109.3 datum).
# LiDAR (NRCan HRDEM 2020, datum 1109.27) minus 6.2 gives every level below.
G_N = -6.6                       # wall foot on the north (grade 0.0..0.2 datum = z -6.2..-6.0)
G_S = -4.6                       # wall foot on the S/E/W (grade +1.6..2.1 datum = z -4.6..-4.1)
FLOORS = [0.0, 4.35, 8.7, 13.05]  # F01-F04 [glass rows of sv_gpu_W_h90 2023-05, same 4.35 as ENB]; F04 is taller
ROOF = 18.8                      # S block roof [lidar 25.0]
PH = 26.0                        # penthouse roof [lidar 32.2]
MID = 0.5                        # middle (B1 hall) roof [lidar 6.7]
EAST = 3.9                       # E strip / entrance roof [lidar 10.1]
BOXR = 5.1                       # 2016 lecture theatre roof [lidar 11.3]

# Rings in the model frame (CCW), from OSM way/1174097740; LiDAR for the penthouse.
S_BLK = [(-42.2, -31.8), (-1.6, -31.75), (-1.6, -14.1), (-42.2, -14.1)]
MIDDLE = [(-21.5, -14.1), (-1.6, -14.1), (-1.6, -8.38), (8.45, -8.36), (8.45, 26.98), (-21.55, 26.96)]
E_STRIP = [(8.45, -8.36), (17.19, -8.35), (17.17, -2.47), (20.21, -2.47), (20.2, 4.28), (17.29, 4.28),
           (17.28, 8.68), (8.45, 8.69)]
BOX = [(8.45, 8.71), (31.78, 8.71), (31.73, 36.99), (8.45, 36.95)]
# Plant penthouse, one box with ENB's part E of x -1.5 (ENB's W wall, 1 cm off): its S face stands 2.1 m
# out over ENG's roof [lidar shoulders, merged ENA-ENG-ENB-ENC DSM]
PENT = [(-22.57, -33.93), (-1.5, -33.93), (-1.5, -19.58), (-22.57, -19.58)]
ENG_ROOF = 18.6                  # ENG's main roof under the penthouse's S strip (models/ENG)
# Loading-dock canopy W of the middle: not in OSM or the plans [aerial outline, lidar 6.0, SV]
DOCK = [(-27.0, -14.0), (-21.55, -14.0), (-21.55, 29.5), (-27.0, 29.5), (-32.0, 21.5), (-27.5, 15.0),
        (-32.0, 5.0), (-27.0, -1.0)]

GLASS = "cf_glass_clear"
WHITE = "cf_metal_white"         # all light metal, tinted: tower fins, theatre fins, door frames, penthouse
BRICK, BEIGE = "cf_brick_brown", "cf_precast_cream"
LO_SOLID = {BRICK: (0.37, 0.38, 0.38), BEIGE: (1.0, 0.92, 0.86)}   # the same colours as tinted concrete (lo has 3 materials)
LT_DOOR, LT_DZ = (11.9, 13.9), -4.3   # LT door in the recessed S ground storey: u range, floor z
CUBE_GLASS = "cf_glass_skylight"  # the palest library glass: E entrance and lecture theatre
CUBE_TINT, CUBE_BAND = (0.92, 0.87, 0.78), (0.78, 0.74, 0.66)        # clear, pale grey-green [seen sv_entE_zoom 2026-07]
# Tower tints keep one hue (the library glass is bluish, the photos neutral grey-green) and differ little per row
SPANDREL_TINT, WINDOW_TINT = (0.74, 0.735, 0.66), (0.65, 0.64, 0.58)
DARK_GLASS = (0.3, 0.34, 0.33)   # glass_clear darkened: recessed storeys

# Tower glass, bottom to top: per floor a sill row, a clear window row, a clear strip, an opaque spandrel
# [seen sv_gpu_W_h95_fov30 2023-05, sv_W_mid 2026-07]. Row heights measured in the 2023 photos.
BASE = -0.45                     # underside of the glass box, on the beige ground storey
TOWER = [(BASE, 0.2, SPANDREL_TINT)]
for _f, _n in zip(FLOORS, FLOORS[1:] + [17.65]):
    TOWER += [(_f + 0.2, _f + 1.2, (0.81, 0.81, 0.72)), (_f + 1.2, _f + 2.35, WINDOW_TINT),
              (_f + 2.35, _f + 2.87, (0.78, 0.78, 0.69)), (_f + 2.87, _n + 0.2, SPANDREL_TINT)]
TOWER += [(17.85, ROOF + 0.6, SPANDREL_TINT)]


def solid(K, w, mat, *a, **kw):
    """Flat wall patch: the material in md/hi, its LO_SOLID colour in lo."""
    w.quad(K, "md", mat, *a, **kw)
    with K.tinted(LO_SOLID[mat]):
        w.quad(K, "lo_only", "cf_concrete_grey", *a, **kw)


def rows(K, w, u0, u1, z0, spec, mat=GLASS, o=0.0):
    """Glass in horizontal rows (za, zb, tint) from z0 up, a thin dark line at each joint (md)."""
    for za, zb, tint in spec:
        if zb > z0 + 0.05:
            with K.tinted(tint):
                w.quad(K, "lo", mat, u0, u1, max(za, z0), zb, o=o)
            if za > z0:
                w.quad(K, "md", "cf_trim_dark", u0, u1, za - 0.03, za + 0.03, o=o + 0.02)


def cwall(K, w, z0, z1, u0=0.0, u1=None, pitch=1.6, bands=(), frame="cf_trim_dark"):
    """Curtain wall in dark frames: lo glass, md mullions + transoms (E entrance)."""
    u1 = w.L if u1 is None else u1
    zs = sorted({z0, z1, *(z for b in bands for z in b if z0 < z < z1)})
    for za, zb in zip(zs, zs[1:]):
        with K.tinted(CUBE_BAND if any(a <= za and b >= zb for a, b in bands) else CUBE_TINT):
            w.quad(K, "lo", CUBE_GLASS, u0, u1, za, zb)
    k = max(1, round((u1 - u0) / pitch))
    us = [u0 + i * (u1 - u0) / k for i in range(k + 1)]
    for u in us:
        uc = min(max(u, u0 + 0.04), u1 - 0.04)
        w.box(K, "md", frame, uc - 0.04, uc + 0.04, z0, z1, 0, 0.22)
    for z in sorted({z for b in bands for z in b if z0 < z < z1}):
        w.box(K, "md", frame, u0, u1, z - 0.03, z + 0.03, 0, 0.12)


LT_Z0, LT_TOP, LT_O = -1.6, BOXR + 0.6, 0.1   # lecture-theatre glass box: underside, top, glass plane out of the wall
LT_ROWS = [(LT_Z0, -0.73, (0.68, 0.67, 0.56)), (-0.73, 2.2, (1.0, 0.95, 0.86)), (2.2, 4.9, (1.0, 0.95, 0.86)),
           (4.9, LT_TOP - 0.3, (1.0, 0.97, 0.88))]


def skin(K, w, u0, u1, first=True, last=True, pitch=1.7):
    """2016 lecture-theatre skin: flat green glass in rows, a dark head, pale blades 0.4 m deep every
    1.7 m that rise over the head [seen sv_N_LT_brick, sv_E_cube_N 2026-07]."""
    rows(K, w, u0, u1, LT_Z0, LT_ROWS, CUBE_GLASS, LT_O)
    w.box(K, "lo", "cf_trim_dark", u0, u1, LT_TOP - 0.3, LT_TOP + 0.01, 0, LT_O + 0.03)
    k = round((u1 - u0) / pitch)
    with K.tinted((0.86, 0.89, 0.86)):
        for i in range(0 if first else 1, k + 1 if last else k):
            u = min(max(u0 + i * (u1 - u0) / k, u0 + 0.07), u1 - 0.07)
            w.box(K, "lo", WHITE, u - 0.06, u + 0.06, LT_Z0 - 0.06, LT_TOP + 0.2, LT_O, LT_O + 0.4)


def rim(K, w, z_roof, top, mat, t=0.3):
    """Parapet inner face and top on one wall (lower roofs abutting taller blocks get no parapet)."""
    w.quad(K, "lo", mat, 0, w.L, z_roof, top, o=-t, facing=-1)
    K.face("lo", mat, [w.p(0, -t, top), w.p(w.L, -t, top), w.p(w.L, 0, top), w.p(0, 0, top)], (0, 0, 1))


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


def s_block(K):
    """1960s block re-clad in 2016 (CNRL complex): a glass box with silver fins on a beige ground storey
    [seen SV N, NW, W 2026-07; W 2023-05]."""
    w = ak.walls(S_BLK)
    top = ROOF + 0.6
    # N face: glass down to the middle roof E of um, to BASE W of it (u from x -1.6 westwards)
    # W face: END (parapet 13.94) covers it S of ue below 13.4 (u from y -14.1 southwards)
    um, ue = -1.6 - (-21.5), -14.1 - (-25.1)
    for side, cut, low, high in ((w[2], um, MID, BASE), (w[3], ue, BASE, 13.4)):
        rows(K, side, 0, cut, low, TOWER)
        rows(K, side, cut, side.L, high, TOWER)
        k = round(side.L / 1.6)
        us = [i * side.L / k for i in range(k + 1)]
        with K.tinted((0.8, 0.82, 0.82)):
            for u in us:                                          # fins stand 0.3 m out: solid grey from the side
                u = min(max(u, 0.06), side.L - 0.06)
                side.box(K, "lo", WHITE, u - 0.06, u + 0.06, low if u < cut else high, top + 0.1, 0, 0.3)
        for i in range(1, k, 2):                                  # opening vents: dark frames in every 2nd bay
            for z in (f + 1.24 for f in FLOORS if f > (low if us[i + 1] <= cut else high) - 1):
                a, b = us[i] + 0.8, us[i + 1] - 0.08
                side.quad(K, "hi", "cf_trim_dark", a, b, z, z + 1.06, o=0.03)
                with K.tinted(SPANDREL_TINT):
                    side.quad(K, "hi", GLASS, a + 0.08, b - 0.08, z + 0.08, z + 0.98, o=0.05)
    w[3].quad(K, "lo", GLASS, ue, w[3].L, G_S, 13.4)              # behind END: flat
    tower_base(K)
    for i in (0, 1):                                              # S (ENG) and E (ENB) faces: hidden, flat
        with K.tinted(SPANDREL_TINT):
            w[i].quad(K, "lo", GLASS, 0, w[i].L, G_S, ROOF + 0.6)
    ak.parapet(K, S_BLK, ROOF, 0.6, WHITE, "cf_trim_dark", "cf_roof_white")
    # plant penthouse (continues into ENB and ENG) [lidar 32.2, SV: light grey panels, louvre]
    with K.tinted((0.8, 0.82, 0.82)):
        ak.prism(K, PENT, ENG_ROOF - 0.1, PH, WHITE)
        parapet_open(K, PENT, PH - 0.4, 0.4, WHITE, "cf_trim_dark", "cf_roof_white", skip=1)
        K.poly("lo", WHITE, [(x, min(y, -31.75)) for x, y in PENT], ENG_ROOF - 0.1, up=False)  # S overhang
        pn = ak.walls(PENT)[2]                                    # N face, u from x -1.5 westwards
        pn.quad(K, "hi", "cf_trim_dark", 8.0, 14.0, 22.6, 24.6, o=0.03)
        for z in (22.8, 23.2, 23.6, 24.0, 24.4):
            ak.band(K, pn, z, z + 0.08, 0.12, WHITE, 8.0, 14.0, tag="hi")
    with K.tinted((0.72, 0.74, 0.76)):
        # two exhaust stacks on a plant box W of the penthouse [aerial, lidar 35.3]
        ak.prism(K, mk.rect(-27.2, -27.6, 4.6, 7.2), ROOF, ROOF + 2.4, WHITE, WHITE, tag="md")
        for y in (-26.0, -29.2):
            ak.cylinder(K, (-27.2, y), 1.25, ROOF + 2.4, 29.0, WHITE, "cf_trim_dark", n=12, tag="md")
        ak.prism(K, mk.rect(-34.5, -25.5, 6.0, 3.0), ROOF, ROOF + 1.8, WHITE, WHITE, tag="hi")
        ak.prism(K, mk.rect(-38.5, -29.5, 3.0, 3.0), ROOF, ROOF + 1.2, WHITE, WHITE, tag="hi")
        ak.prism(K, mk.rect(-5.5, -24.5, 2.5, 5.0), PH - 0.4, PH + 1.3, WHITE, WHITE, tag="hi")


def tower_base(K):
    """Beige ground storey under the glass box, set back 0.5 m on the N and 0.15 m on the W, with the W
    entrance: three glazed doors in white frames under a dark brown canopy that swoops down to END
    [seen sv_gpu_W_h95_fov30 2023-05]. Depth of the canopy (2.6 m) and its posts' line [inferred]."""
    xw, yn, zf = -42.05, -14.6, -4.25
    n, w = ak.Wall((-21.5, yn), (xw, yn)), ak.Wall((xw, yn), (xw, -25.1))
    K.poly("lo", "cf_trim_dark", [(-42.2, -25.1), (xw + 0.3, -25.1), (xw + 0.3, yn - 0.3), (-21.5, yn - 0.3),
                                  (-21.5, -14.1), (-42.2, -14.1)], BASE, up=False)
    for side, b, (a0, a1, z0, z1) in ((n, n.L, (8.1, 10.3, -3.0, -1.3)), (w, 4.1, (1.4, 3.0, -3.2, -1.5))):
        solid(K, side, BEIGE, 0, b, G_S, BASE)
        side.quad(K, "md", "cf_trim_dark", a0, a1, z0, z1, o=0.02)              # window: two panes in a dark frame
        with K.tinted(WINDOW_TINT):
            side.quad(K, "lo_only", GLASS, a0, a1, z0, z1, o=0.03)
            for c0, c1 in ((a0, (a0 + a1) / 2), ((a0 + a1) / 2, a1)):
                side.quad(K, "md", GLASS, c0 + 0.08, c1 - 0.05, z0 + 0.08, z1 - 0.08, o=0.04)
    # entrance: brown surround, three doors 0.9 m wide between dark glass (u from y -14.6 southwards)
    brown, d0, d1, zt = (1.0, 0.8, 0.72), 4.85, 9.0, -1.97
    solid(K, w, BEIGE, 4.1, w.L, zt, BASE)
    solid(K, w, BEIGE, 9.7, w.L, G_S, zt)
    w.quad(K, "lo", "cf_concrete_grey", d0, d1, G_S, zf)
    with K.tinted(brown):
        w.quad(K, "lo", "cf_trim_dark", 4.1, d0, G_S, zt)
        w.quad(K, "lo", "cf_trim_dark", d1, 9.7, G_S, zt)
    for a, b in ((d0, 6.22), (6.22, 7.57), (7.57, d1)):
        ak.entrance(K, w, a, b, z=zf, doors=1, leaf=0.92, head=zf + 2.15, top=zt, recess=0.2, glass=(GLASS, DARK_GLASS),
                    frame=WHITE, wall=("cf_trim_dark", brown), stone="cf_concrete_grey")
    # canopy: (u, top z, underside z), measured on the photo
    prof = [(2.7, -0.86, -1.03), (3.0, -0.84, -1.5), (3.4, -0.82, zt), (5.2, -0.74, zt), (6.3, -1.1, zt),
            (7.5, -1.36, zt), (9.4, -1.52, zt), (10.4, -1.6, -1.72)]
    out, P = 2.6, w.p
    with K.tinted(brown):
        K.face("md", "cf_trim_dark", [P(2.7, 0, -1.03), P(2.7, out, -1.03), P(2.7, out, -0.86), P(2.7, 0, -0.86)],
               tuple(-c for c in (*w.t, 0)))
        for (a, ta, ba), (b, tb, bb) in zip(prof, prof[1:]):
            K.face("md", "cf_trim_dark", [P(a, out, ba), P(b, out, bb), P(b, out, tb), P(a, out, ta)], (*w.n, 0))
            K.face("md", "cf_trim_dark", [P(a, 0, ta), P(b, 0, tb), P(b, out, tb), P(a, out, ta)], (0, 0, 1))
            K.face("md", "cf_trim_dark", [P(a, 0, ba), P(b, 0, bb), P(b, out, bb), P(a, out, ba)], (0, 0, -1))
        for u in (3.5, 9.2):
            w.box(K, "md", "cf_trim_dark", u - 0.07, u + 0.07, G_S, zt, 2.2, 2.34, back=True)


def middle(K):
    """B1 hall on the N lawn. The whole N wall leans back 13 degrees, foot 1.6 m N of the roof edge: blank
    concrete panels, slim concrete piers between them, blue glass, a thin dark roof edge
    [seen sv_N_LT_brick, sv_N_S_curtain, sv_NW_dock 2026-07; lean also in the LiDAR]."""
    n, w = ak.walls(MIDDLE)[4:6]
    top, lean = MID + 0.35, 1.6

    def P(x, o, z):                                              # o metres out of the leaning glass plane
        return (x, 26.96 + o + lean * (top - z) / (top - G_N), z)

    def leaning(tag, mat, x0, x1, z0, z1, o=0.0):
        K.face(tag, mat, [P(x0, o, z0), P(x1, o, z0), P(x1, o, z1), P(x0, o, z1)], (0, 1, 0))

    def pier(tag, x0, x1, o):
        leaning(tag, "cf_concrete_grey", x0, x1, G_N, top, o)
        for x, s in ((x0, -1), (x1, 1)):
            K.face(tag, "cf_concrete_grey", [P(x, 0, G_N), P(x, o, G_N), P(x, o, top), P(x, 0, top)], (s, 0, 0))
        K.face(tag, "cf_concrete_grey", [P(x0, -0.05, top), P(x1, -0.05, top), P(x1, o, top), P(x0, o, top)], (0, 0, 1))

    for z0, z1, tint in ((G_N, -4.6, (0.3, 0.38, 0.45)), (-4.6, -0.5, (0.42, 0.54, 0.64)), (-0.5, top, (0.2, 0.2, 0.2))):
        with K.tinted(tint):
            leaning("lo", GLASS, -21.55, 8.45, z0, z1)
    leaning("md", "cf_trim_dark", -21.55, 8.45, -4.66, -4.54, 0.03)
    n.box(K, "lo", "cf_trim_dark", 0.02, n.L - 0.02, top - 0.3, top - 0.03, 0, 0.35)                 # roof edge
    rim(K, n, MID, top - 0.03, "cf_trim_dark")
    panels = [(-21.55, -20.1), (-15.2, -13.6), (-8.7, -7.1), (-1.7, -0.1), (6.9, 8.45)]   # measured on sv_N_LT_brick
    for x0, x1 in panels:
        pier("lo", x0, x1, 0.55)
    for (_, a), (b, _) in zip(panels, panels[1:]):
        k = round((b - a) / 1.25)
        for i in range(1, k):
            x = a + i * (b - a) / k
            pier("lo", x - 0.16, x + 0.16, 0.6)
    # W face: plain concrete, under the dock canopy [unseen: inferred]
    w.quad(K, "lo", "cf_concrete_grey", 0, w.L, G_N, top)
    K.face("lo", "cf_concrete_grey", [P(-21.55, 0, G_N), (-21.55, 26.96, G_N), (-21.55, 26.96, top)], (-1, 0, 0))
    rim(K, w, MID, top, "cf_concrete_grey")
    K.poly("lo", "cf_roof_white", MIDDLE, MID)
    with K.tinted((0.72, 0.74, 0.76)):
        ak.prism(K, mk.rect(-1.0, 16.0, 3.0, 4.0), MID, MID + 1.5, WHITE, WHITE, tag="hi")
        ak.prism(K, mk.rect(-3.0, 6.0, 2.0, 2.0), MID, MID + 1.4, WHITE, WHITE, tag="hi")


def dock(K):
    """Loading-dock canopy with a sawtooth W edge: a thin light grey metal fascia, dark underside, slim
    dark steel posts, over an enclosed concrete service strip [seen sv_NW_dock, sv_W_mid 2026-07]."""
    with K.tinted((0.76, 0.78, 0.79)):
        ak.prism(K, DOCK, -0.85, -0.2, WHITE)
    K.poly("lo", "cf_roof_white", DOCK, -0.2)
    K.poly("lo", "cf_trim_dark", DOCK, -0.85, up=False)
    core = [(-24.5, -14.6), (-21.6, -14.6), (-21.6, 26.9), (-24.5, 26.9)]
    with K.tinted((0.85, 0.85, 0.85)):
        ak.prism(K, core, G_N, -0.86, "cf_concrete_grey")
    for x, y in [(-31.3, 21.5), (-27.4, 15.0), (-31.3, 5.0), (-26.9, -1.0), (-26.7, -13.0), (-26.6, 29.1)]:
        ak.prism(K, mk.rect(x, y, 0.22, 0.22), G_N, -0.86, "cf_trim_dark", tag="md")


def wide_frames(K, w, mid, z, head, leaf=0.9, rail=True, o=0.07):
    """White leaf faces over ak.entrance's thin ones, for a pair meeting at u `mid`: wide stiles and
    bottom rail, a middle rail [seen sv_entE_zoom 2026-07]."""
    for a in (mid - leaf, mid):
        a, b = a + 0.02, a + leaf - 0.02
        for z0, z1 in ((z + 0.02, z + 0.36), (head - 0.24, head - 0.02)) + (((z + 1.0, z + 1.12),) if rail else ()):
            w.quad(K, "md", WHITE, a + 0.18, b - 0.18, z0, z1, o=o)
        for c in (a, b - 0.18):
            w.quad(K, "md", WHITE, c, c + 0.18, z + 0.02, head - 0.02, o=o)


def east(K):
    """Glazed E entrance: two storeys of curtain wall in dark frames, glass cube with 2 pairs of double
    doors in its E face (u 1.1..3.1 and 4.0..6.0) and a 3rd pair in the E strip's E face (u 1.6..3.6)
    [seen SV 2026-07 sv_entE, sv_entE_zoom, sv_E_cube_N]. OSM node (20.2, 0.8) entrance=yes access=permissive
    is the cube's E face. Doors: wide white frames, each leaf split by a middle rail, flush plaza, no recess,
    canopy or steps [seen]; door height 2.2 m with the transom line at 2.5 m [seen, ~]; leaf width 0.9 m
    [inferred from the pair width]."""
    w = ak.walls(E_STRIP)
    kw = dict(pitch=1.5, frame="cf_trim_dark")
    bands = [(-0.5, 0.3), (EAST - 0.2, EAST + 0.5)]
    for i in (2, 4, 5):
        cwall(K, w[i], G_S, EAST + 0.5, bands=bands, **kw)
    zf, top = -4.1, 2.5                                           # door floor = grade [lidar]
    door = dict(z=zf, doors=2, leaf=0.9, head=zf + 2.2, top=zf + top, recess=0, glass=(CUBE_GLASS, CUBE_BAND),
                frame=WHITE, stone="cf_concrete_grey")
    for i, holes in ((3, [(1.1, 3.1), (4.0, 6.0)]), (1, [(1.6, 3.6)])):
        pts = [0.0] + [u for h in holes for u in h] + [w[i].L]
        for a, b in zip(pts[::2], pts[1::2]):
            cwall(K, w[i], G_S, EAST + 0.5, a, b, bands=bands, **kw)
        cwall(K, w[i], zf + top, EAST + 0.5, holes[0][0], holes[-1][1], bands=bands, **kw)
        for h0, h1 in holes:
            w[i].quad(K, "lo", "cf_concrete_grey", h0, h1, G_S, zf)               # sill under the doors
            ak.entrance(K, w[i], h0, h1, **door)
            wide_frames(K, w[i], (h0 + h1) / 2, zf, zf + 2.2)
    w[7].quad(K, "lo", "cf_concrete_grey", 0, w[7].L, MID, EAST + 0.5)             # above the middle roof
    ak.parapet(K, E_STRIP, EAST, 0.5, "cf_concrete_grey", "cf_trim_dark", "cf_roof_white")


def box(K):
    """2016 north lecture theatre: a glass box with pale blades that wraps the S, E and N faces and the
    first 4 m of the W face, over a recessed glazed ground storey on round columns (S, E) and a charcoal
    brick base (N, W) [seen sv_N_LT_brick, sv_E_cube_N, sv_entE_zoom 2026-07]."""
    s, e, n, wv = ak.walls(BOX)
    K.tint[BRICK] = (0.6, 0.84, 1.0)                            # the library brick is brown, this one neutral charcoal
    us, g, nb = 17.28 - 8.45, 1.5, 0.7                          # E strip covers S face u 0..us below 4.4; set-backs S/E, N
    solid(K, s, BRICK, 0, us, EAST + 0.5, LT_TOP)
    skin(K, s, us, s.L + LT_O, last=False)
    skin(K, e, -LT_O, e.L + LT_O, last=False)
    skin(K, n, -LT_O, n.L + LT_O)
    skin(K, wv, -LT_O, 4.0, first=False)
    K.poly("lo", "cf_trim_dark", mk.offset_ring(BOX, LT_O), LT_Z0, up=False)
    # recessed ground storey: dark glass with a double door on the S, round columns every 6 m
    with K.tinted(DARK_GLASS):
        s.quad(K, "lo", GLASS, us, LT_DOOR[0], G_S, LT_Z0, o=-g)
        s.quad(K, "lo", GLASS, LT_DOOR[1], s.L - g, G_S, LT_Z0, o=-g)
        e.quad(K, "lo", GLASS, g, e.L - nb, G_N, LT_Z0, o=-g)
    for u in range(5):
        s.quad(K, "hi", "cf_trim_dark", 14.9 + 1.7 * u, 14.98 + 1.7 * u, G_S, LT_Z0, o=-g + 0.02)
    for u in range(13):
        e.quad(K, "hi", "cf_trim_dark", 3.5 + 1.9 * u, 3.58 + 1.9 * u, G_N, LT_Z0, o=-g + 0.02)
    with K.tinted((0.9, 0.91, 0.88)):
        for x, y in [(19.2, 9.45), (25.1, 9.45)] + [(31.0, 9.45 + 6 * i) for i in range(5)]:
            ak.cylinder(K, (x, y), 0.18, G_N, LT_Z0, WHITE, n=8, tag="md")
    rw = ak.Wall(s.p(0, -g, 0)[:2], s.p(s.L, -g, 0)[:2])
    s.quad(K, "lo", "cf_concrete_grey", *LT_DOOR, G_S, LT_DZ, o=-g)
    ak.entrance(K, rw, *LT_DOOR, z=LT_DZ, doors=2, leaf=0.9, head=LT_DZ + 2.2, top=LT_Z0, recess=0,
                glass=(GLASS, DARK_GLASS), frame=WHITE, stone="cf_concrete_grey")
    wide_frames(K, rw, sum(LT_DOOR) / 2, LT_DZ, LT_DZ + 2.2, rail=False)
    K.face("lo", "cf_trim_dark", [s.p(us, -g, G_S), s.p(us, 0, G_S), s.p(us, 0, LT_Z0), s.p(us, -g, LT_Z0)], (1, 0, 0))
    # brick: base set back under the glass box on the N, the whole W face S of the glass (nothing else on it)
    solid(K, n, BRICK, g, n.L, G_N, LT_Z0, o=-nb)
    solid(K, wv, BRICK, nb, 11.7, G_N, LT_Z0)                   # 11.7: past the leaning wall of the middle
    solid(K, wv, BRICK, 4.0, 11.7, LT_Z0, LT_TOP)
    solid(K, wv, BRICK, 11.7, wv.L, MID, LT_TOP)
    ak.parapet(K, BOX, BOXR, 0.6, "cf_trim_dark", "cf_trim_dark", "cf_roof_white")
    with K.tinted((0.72, 0.74, 0.76)):
        ak.prism(K, mk.rect(22.4, 17.7, 5.5, 5.0), BOXR, BOXR + 1.3, WHITE, WHITE, tag="hi")


def build():
    K = ak.Kit()
    K.tint["cf_roof_white"] = (0.86, 0.86, 0.85)
    K.tint["cf_concrete_grey"] = (0.95, 0.94, 0.92)
    s_block(K)
    middle(K)
    dock(K)
    east(K)
    box(K)
    return K


def render_all(K):
    """ak.run's render loop, but on a ground plane tilted to the LiDAR grade (z -6.2 N .. -4.1 S):
    the kit's flat ground at z 0 (= F01 here) would hide the B1 storey."""
    import bpy
    want = set(filter(None, os.environ.get("MK_CAMS", "").split(","))) or None
    cams = {"overview": (ak.overview(K, bearing=320, elev=30), (640, 480)), **CAMERAS}   # NW: the S/E faces are party walls
    todo = [(n, c, "overview.jpg" if n == "overview" else f"{n}.png") for n, c in cams.items() if not want or n in want]
    todo += [(n, c, f"view_only/{n}.png") for n, c in VIEWS.items() if want and n in want]
    ak.show_tier("hi")
    ground = mk.render_setup()[0]
    for v in ground.data.vertices:                 # plane fit to 12 DTM samples, residuals <= 0.7 m
        v.co.z = -4.54 + 0.0159 * v.co.x - 0.0434 * v.co.y - 0.02
    fmt = bpy.context.scene.render.image_settings
    for name, (cam, size), f in todo:
        fmt.file_format, fmt.quality = ("JPEG", 85) if f.endswith(".jpg") else ("PNG", fmt.quality)
        mk.render(os.path.join(OUT, "renders", f), cam, size)


def main(render=True):
    K = build()
    meta = ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, False, views=VIEWS,
                  name="Engineering Block C", storeys=6,
                  notes="B1 + F01-F04 curtain-wall block, B1 hall, 2016 lecture theatre; z 0 = F01")
    if render:
        render_all(K)
    return meta


if __name__ == "__main__":
    main()
