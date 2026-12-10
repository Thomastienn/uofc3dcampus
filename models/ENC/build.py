"""ENC (Engineering Block C) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Massing from NRCan 2020 LiDAR + OSM way/1174097740 + plans; facades from UC Geospatial Street View
photo spheres (Jul 2026, view only). See refpack/REFS.md.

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
# Street View photo spheres (UC Geospatial, Jul 2026; view only): ak.sv_cam from the pano URLs,
# z = LiDAR ground at the pano - 6.2 (F01) + 2.5.
VIEWS = {
    "vo_sv_n1": ak.sv_cam(-5.35, 45.08, -3.5, 185, 7, 45),
    "vo_sv_w7": ak.sv_cam(-25.57, 43.54, -3.4, 165, 7, 40),
    "vo_sv_w10": ak.sv_cam(-45.25, 39.5, -3.45, 172, 6, 50),
    "vo_sv_e": ak.sv_cam(45.38, -3.3, -2.07, 310, 5, 60),
    "vo_sv_entE": ak.sv_cam(45.0, -3.0, -2.1, 279, 0, 80, size=(768, 346)),   # sv_entE (URL h279 f80 = vertical fov)
    "vo_top": (((-5.0, 0.0, 700.0), (-5.0, 0.01, 0.0), 210.0), (600, 550)),     # vs refs/view_only/vo_esri_top.jpg
}
LO_MERGE = {"cf_glass_skylight": "cf_glass_clear", "cf_mullion_silver": "cf_concrete_grey",
            "cf_trim_dark": "cf_concrete_grey", "cf_brick_brown": "cf_concrete_grey",
            "cf_metal_silver": "cf_concrete_grey"}

# -------------------------------------------------------------------- BUILD ----
# z = 0 is floor 01 = 1115.5 m asl (data/floor_levels.json: 6.2 m above the 1109.3 datum).
# LiDAR (NRCan HRDEM 2020, datum 1109.27) minus 6.2 gives every level below.
G_N = -6.6                       # wall foot on the north (grade 0.0..0.2 datum = z -6.2..-6.0)
G_S = -4.6                       # wall foot on the S/E/W (grade +1.6..2.1 datum = z -4.6..-4.1)
FLOORS = [0.0, 4.7, 9.4, 14.1]   # F01-F04 [plan count; LiDAR roof / 4]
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
LT_DOOR, LT_DZ = (2.3, 3.5), -4.5   # LT E-face ground-storey door: u range, floor z
SPANDREL_TINT = (0.78, 0.84, 0.86)
DARK_GLASS = (0.3, 0.32, 0.35)   # glass_clear darkened: deep-set lab glazing, recessed storeys


def cwall(K, w, z0, z1, u0=0.0, u1=None, pitch=1.6, bands=(), frame="cf_mullion_silver", vents=()):
    """Curtain wall with spandrel bands in tinted glass_clear (ak.curtain hard-codes cf_glass_spandrel):
    lo glass, md mullion fins + transoms, hi dark vent panes at `vents` (z0, z1) every 3rd bay."""
    u1 = w.L if u1 is None else u1
    zs = sorted({z0, z1, *(z for b in bands for z in b if z0 < z < z1)})
    for za, zb in zip(zs, zs[1:]):
        with K.tinted(SPANDREL_TINT if any(a <= za and b >= zb for a, b in bands) else (1, 1, 1)):
            w.quad(K, "lo", GLASS, u0, u1, za, zb)
    k = max(1, round((u1 - u0) / pitch))
    us = [u0 + i * (u1 - u0) / k for i in range(k + 1)]
    for u in us:
        uc = min(max(u, u0 + 0.04), u1 - 0.04)
        w.box(K, "md", frame, uc - 0.04, uc + 0.04, z0, z1, 0, 0.22)
    for z in sorted({z for b in bands for z in b if z0 < z < z1}):
        w.box(K, "md", frame, u0, u1, z - 0.03, z + 0.03, 0, 0.12)
    with K.tinted(DARK_GLASS):
        for a, b in vents:
            for i in range(1, k - 1, 3):
                w.quad(K, "hi", GLASS, us[i] + 0.15, us[i + 1] - 0.15, a, b, o=0.02)


def sawtooth(K, w, u0, u1, z0, z1, bay=2.2, out=0.55):
    """2016 lecture-theatre skin: glass panels angled in plan between silver fins (lo_only: flat glass)."""
    w.quad(K, "lo_only", "cf_glass_skylight", u0, u1, z0, z1)
    k = max(1, round((u1 - u0) / bay))
    us = [u0 + i * (u1 - u0) / k for i in range(k + 1)]
    for a, b in zip(us, us[1:]):
        K.face("md", "cf_glass_skylight", [w.p(a, 0.05, z0), w.p(b, out, z0), w.p(b, out, z1), w.p(a, 0.05, z1)],
               (w.n[0], w.n[1], 0))
    ak.piers(K, w, us[1:-1], 0.12, z0, z1, out + 0.15, "cf_mullion_silver")
    for za, zb in ((z0 - 0.15, z0), (z1, z1 + 0.15)):        # sill and head plates over the panel ends
        w.box(K, "md", "cf_mullion_silver", u0, u1, za, zb, 0, out + 0.15)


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
    """1960s block re-clad in a full-height curtain wall (2016 CNRL complex) [seen SV N, NW, W]."""
    w = ak.walls(S_BLK)
    bands = [(f - 0.9, f + 0.15) for f in FLOORS[1:]] + [(ROOF - 0.9, ROOF + 0.6)]
    vents = [(f + 2.0, f + 2.8) for f in [-4.3] + FLOORS]
    # N face: from grade W of the middle, above the middle roof E of it (u from x -1.6 westwards)
    um = -1.6 - (-21.5)
    cwall(K, w[2], MID, ROOF + 0.6, 0, um, bands=bands, vents=vents[2:])
    cwall(K, w[2], G_S, ROOF + 0.6, um, w[2].L, bands=[(-0.9, 0.15)] + bands, vents=vents)
    # W face (u from y -14.1 southwards): END (roof z 13.34, parapet 13.94) covers y -25.1..-31.8 below 13.4
    ue = -14.1 - (-25.1)
    cwall(K, w[3], G_S, ROOF + 0.6, 0, ue, bands=[(-0.9, 0.15)] + bands, vents=vents)
    cwall(K, w[3], 13.4, ROOF + 0.6, ue, w[3].L, bands=bands[-2:])
    w[3].quad(K, "lo", GLASS, ue, w[3].L, G_S, 13.4)              # behind END: flat
    for i in (0, 1):                                              # S (ENG) and E (ENB) faces: hidden, flat
        with K.tinted(SPANDREL_TINT):
            w[i].quad(K, "lo", GLASS, 0, w[i].L, G_S, ROOF + 0.6)
    ak.parapet(K, S_BLK, ROOF, 0.6, "cf_metal_silver", "cf_trim_dark", "cf_roof_white")
    # plant penthouse (continues into ENB and ENG) [lidar 32.2, SV: light grey panels, louvre]
    with K.tinted((0.92, 0.92, 0.92)):
        ak.prism(K, PENT, ENG_ROOF - 0.1, PH, "cf_metal_silver")
    parapet_open(K, PENT, PH - 0.4, 0.4, "cf_metal_silver", "cf_trim_dark", "cf_roof_white", skip=1)
    K.poly("lo", "cf_metal_silver", [(x, min(y, -31.75)) for x, y in PENT], ENG_ROOF - 0.1, up=False)  # S overhang
    pn = ak.walls(PENT)[2]                                        # N face, u from x -1.5 westwards
    pn.quad(K, "hi", "cf_trim_dark", 8.0, 14.0, 22.6, 24.6, o=0.03)
    for z in (22.8, 23.2, 23.6, 24.0, 24.4):
        ak.band(K, pn, z, z + 0.08, 0.12, "cf_metal_silver", 8.0, 14.0, tag="hi")
    # two exhaust stacks on a plant box W of the penthouse [aerial, lidar 35.3]
    ak.prism(K, mk.rect(-27.2, -27.6, 4.6, 7.2), ROOF, ROOF + 2.4, "cf_metal_silver", "cf_metal_silver", tag="md")
    for y in (-26.0, -29.2):
        ak.cylinder(K, (-27.2, y), 1.25, ROOF + 2.4, 29.0, "cf_metal_silver", "cf_trim_dark", n=12, tag="md")
    ak.prism(K, mk.rect(-34.5, -25.5, 6.0, 3.0), ROOF, ROOF + 1.8, "cf_metal_silver", "cf_metal_silver", tag="hi")
    ak.prism(K, mk.rect(-38.5, -29.5, 3.0, 3.0), ROOF, ROOF + 1.2, "cf_metal_silver", "cf_metal_silver", tag="hi")
    ak.prism(K, mk.rect(-5.5, -24.5, 2.5, 5.0), PH - 0.4, PH + 1.3, "cf_metal_silver", "cf_metal_silver", tag="hi")


def middle(K):
    """B1 hall on the N lawn: concrete piers and fins, tall deep-set glazing, fascia [seen SV N, NW]."""
    w = ak.walls(MIDDLE)
    for side in (w[4], w[5]):                                    # N and W faces
        with K.tinted(DARK_GLASS):
            side.quad(K, "lo", GLASS, 0, side.L, G_N, -0.3)
        side.quad(K, "lo", "cf_concrete_grey", 0, side.L, -0.3, MID + 0.7)
        n = max(2, round(side.L / 7.5))
        big = [0.9 + i * (side.L - 1.8) / n for i in range(n + 1)]
        ak.piers(K, side, big, 1.8, G_N, -0.4, 0.6, "cf_concrete_grey")
        fins = [a + (b - a) * k / 4 for a, b in zip(big, big[1:]) for k in (1, 2, 3)]
        ak.piers(K, side, fins, 0.3, G_N, -0.4, 0.9, "cf_concrete_grey", tag="hi")
        ak.band(K, side, -3.05, -2.95, 0.1, "cf_trim_dark")                       # transom
        with K.tinted((0.8, 0.8, 0.8)):
            ak.band(K, side, -0.3, MID + 0.7, 0.75, "cf_concrete_grey")           # fascia
        rim(K, side, MID, MID + 0.7, "cf_concrete_grey")
    K.poly("lo", "cf_roof_white", MIDDLE, MID)
    ak.prism(K, mk.rect(-1.0, 16.0, 3.0, 4.0), MID, MID + 1.5, "cf_metal_silver", "cf_metal_silver", tag="hi")
    ak.prism(K, mk.rect(-3.0, 6.0, 2.0, 2.0), MID, MID + 1.4, "cf_metal_silver", "cf_metal_silver", tag="hi")


def dock(K):
    """Loading-dock canopy with a sawtooth W edge on columns, over an enclosed service strip [SV NW]."""
    ak.slab(K, DOCK, -1.2, -0.2, "cf_concrete_grey", soffit="cf_concrete_grey")
    core = [(-24.5, -14.0), (-21.6, -14.0), (-21.6, 26.9), (-24.5, 26.9)]
    with K.tinted((0.85, 0.85, 0.85)):
        ak.prism(K, core, G_N, -1.21, "cf_concrete_grey")
    for x, y in [(-31.3, 21.5), (-27.5, 15.0), (-31.3, 5.0), (-27.0, -1.0), (-26.7, -13.6), (-26.6, 29.1)]:
        ak.prism(K, mk.rect(x, y, 0.5, 0.5), G_N, -1.21, "cf_concrete_grey", tag="md")


def east(K):
    """Glazed E entrance: two storeys of curtain wall in dark frames, glass cube with 2 pairs of double
    doors in its E face (u 1.1..3.1 and 4.0..6.0) and a 3rd pair in the E strip's E face (u 2.9..4.9)
    [seen SV 2026-05 sv_entE, sv_entE_zoom, sv_E_cube_N]. OSM node (20.2, 0.8) entrance=yes access=permissive
    is the cube's E face. Doors: light grey/silver frames, one large pane per leaf, flush plaza, no recess,
    canopy or steps [seen]; door height 2.2 m with the transom line at 2.5 m [seen, ~]; leaf width 0.9 m
    [inferred from the pair width]. The pair on the E strip face [position seen, u inferred]."""
    w = ak.walls(E_STRIP)
    kw = dict(pitch=1.5, frame="cf_trim_dark")
    bands = [(-0.5, 0.3), (EAST - 0.2, EAST + 0.5)]
    for i in (2, 4, 5):
        cwall(K, w[i], G_S, EAST + 0.5, bands=bands, **kw)
    zf, top = -4.1, 2.5                                           # door floor = grade [lidar]
    door = dict(z=zf, doors=2, leaf=0.9, head=2.2, top=top, recess=0, glass=GLASS,
                frame="cf_mullion_silver", wall="cf_mullion_silver", stone="cf_concrete_grey")
    for i, holes in ((3, [(1.1, 3.1), (4.0, 6.0)]), (1, [(2.9, 4.9)])):
        pts = [0.0] + [u for h in holes for u in h] + [w[i].L]
        for a, b in zip(pts[::2], pts[1::2]):
            cwall(K, w[i], G_S, EAST + 0.5, a, b, bands=bands, **kw)
        cwall(K, w[i], zf + top, EAST + 0.5, holes[0][0], holes[-1][1], bands=bands, **kw)
        for h0, h1 in holes:
            w[i].quad(K, "lo", "cf_concrete_grey", h0, h1, G_S, zf)               # sill under the doors
            ak.entrance(K, w[i], h0, h1, **door)
    w[7].quad(K, "lo", "cf_concrete_grey", 0, w[7].L, MID, EAST + 0.5)             # above the middle roof
    ak.parapet(K, E_STRIP, EAST, 0.5, "cf_concrete_grey", "cf_trim_dark", "cf_roof_white")


def box(K):
    """2016 north lecture theatre: dark brick, angled glass skin on silver fins over a recessed
    glazed ground storey on the E and S [seen SV N, E]."""
    w = ak.walls(BOX)
    top = BOXR + 0.6
    zf = -1.8                                                   # underside of the glass skin (E, S)
    brick = "cf_brick_brown"
    K.tint[brick] = (0.42, 0.42, 0.46)
    us = 17.28 - 8.45                                           # S face: E strip covers u 0..us below 4.4
    w[0].quad(K, "lo", brick, 0, us, EAST + 0.5, top)
    for side, a in ((w[0], us), (w[1], 0.0)):
        sawtooth(K, side, a, side.L, zf, top)
        with K.tinted(DARK_GLASS):
            u1 = side.L - (1.5 if side is w[0] else 0)
            if side is w[1]:                                    # hole for the single door (below)
                side.quad(K, "lo", GLASS, a, LT_DOOR[0], G_N, zf, o=-1.5)
                side.quad(K, "lo", GLASS, LT_DOOR[1], u1, G_N, zf, o=-1.5)
                side.quad(K, "lo", GLASS, LT_DOOR[0], LT_DOOR[1], G_N, LT_DZ, o=-1.5)
                side.quad(K, "lo", GLASS, LT_DOOR[0], LT_DOOR[1], LT_DZ + 2.6, zf, o=-1.5)
            else:
                side.quad(K, "lo", GLASS, a, u1, G_N, zf, o=-1.5)
        K.face("lo", "cf_trim_dark", [side.p(a, -1.5, zf), side.p(side.L, -1.5, zf), side.p(side.L, 0, zf),
                                      side.p(a, 0, zf)], (0, 0, -1))
        for c0, c1 in ak.spaced(side.L - a, 0.5, 6.0, 1.0):
            side.box(K, "md", "cf_concrete_grey", a + c0, a + c1, G_N, zf, -1.0, -0.5)
    # single glazed door in the recessed E ground storey near its S end [seen SV sv_E_cube_N, sv_E_LT;
    # u 2.3..3.5 and light frame seen, leaf width inferred]
    rw = ak.Wall(w[1].p(0, -1.5, 0)[:2], w[1].p(w[1].L, -1.5, 0)[:2])
    ak.entrance(K, rw, *LT_DOOR, z=LT_DZ, doors=1, leaf=1.0, head=2.2, top=2.6, recess=0, glass=GLASS,
                frame="cf_mullion_silver", wall="cf_mullion_silver", stone="cf_concrete_grey")
    # recess returns: S face at the E strip, E face at the N end (brick base on the N face)
    K.face("lo", brick, [w[0].p(us, -1.5, G_N), w[0].p(us, 0, G_N), w[0].p(us, 0, zf), w[0].p(us, -1.5, zf)],
           (1, 0, 0))
    L1 = w[1].L
    K.face("lo", brick, [w[1].p(L1, 0, G_N), w[1].p(L1, -1.5, G_N), w[1].p(L1, -1.5, zf), w[1].p(L1, 0, zf)],
           (0, -1, 0))
    # N face: brick base, glass skin band on the E 3/4 [SV N]
    n = w[2]
    zb = 0.3
    n.quad(K, "lo", brick, 0, n.L, G_N, zb)
    sawtooth(K, n, 0, 17.5, zb, top)
    n.quad(K, "lo", brick, 17.5, n.L, zb, top)
    # W face: brick to grade N of the middle, a tall glazed slot by the corner [SV N]
    wv = w[3]
    ak.punched(K, wv, G_N, top, brick, [(6.5, 8.5, -6.2, 3.0)], GLASS, depth=0.3, mullion=1.0,
               frame="cf_trim_dark", u0=0, u1=10.0)
    wv.quad(K, "lo", brick, 10.0, wv.L, MID, top)
    ak.parapet(K, BOX, BOXR, 0.6, brick, "cf_trim_dark", "cf_roof_white")
    ak.prism(K, mk.rect(22.4, 17.7, 5.5, 5.0), BOXR, BOXR + 1.3, "cf_metal_silver", "cf_metal_silver", tag="hi")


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
