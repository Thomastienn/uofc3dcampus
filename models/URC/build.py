"""URC exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
University Research Centre, ex Esso / Imperial Oil Research Centre (CANA, 1990). Notes: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/URC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: URC.blend, URC.glb (hi), URC_md.glb, URC_lo.glb, meta.json, renders/.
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
CREAM, GLASS, DARK, MULL, ROOF, METAL, MECH = ("cf_precast_cream", "cf_glass_green", "cf_glass_dark",
                                                "cf_mullion_silver", "cf_roof_grey", "cf_metal_white", "cf_rooftop_mech")
RED = (0.85, 0.13, 0.12)         # metal_white x RED: the red portal frames [seen]
LO_MERGE = {ROOF: CREAM, MECH: CREAM, DARK: GLASS, MULL: GLASS}   # lo tier: cream, green glass, red metal

# -------------------------------------------------------------------- BUILD ----
# Footprint: OSM way/23647430 (refpack/plans/outlines.json). z = 0 is the N entrance floor, about 0.3 m above
# the LiDAR ground datum (NRCan HRDEM 2020, lidar_heights.py): all heights below are LiDAR DSM (6 m cell
# medians, parapets and plant included) minus 0.3, within about 0.5 m, except where marked.
# Floor lines [seen] on the CANA photo (view-only): F2 5.0, F3 9.0, F4 13.2, tall top storey above it.
# Roof levels: refpack/zones.py clips level rectangles to the OSM ring; the main block (old MAIN ring), S annex
# and SW shed are separate areas (the plan sheets are stretched ~7 % in y against OSM, see REFS.md). Annex and
# shed heights are LiDAR, their cladding is [inferred]. kind "glass": glazed atrium roof (LiDAR level 18-19 m in
# the plan F02-F04 voids; the Esri/Bing strips line up) with a pyramid skylight on the inset rectangle.
# Zone tuple: (top, kind, ring, skylight ring or None).
ZONES = [
    (16.0, '', [(-8.4, -9.0), (-8.7, -9.0), (-8.7, -9.3), (1.5, -9.3), (1.5, -12.1), (12.0, -12.1), (12.0, 15.0), (15.0, 15.0), (15.0, 22.0), (-21.0, 22.0), (-21.0, -3.92), (-20.7, -3.91), (-20.7, 2.0), (-18.1, 2.0), (-18.1, -0.3), (-17.8, -0.3), (-17.8, 0.0), (-8.4, 0.0)], None),
    (17.3, '', [(-27.0, 14.0), (-48.0, 14.0), (-48.0, 24.5), (-51.72, 24.5), (-51.96, -4.44), (-51.11, -4.48), (-51.11, -4.7), (-48.5, -4.7), (-48.46, -4.38), (-27.0, -4.02)], None),
    (18.5, 'glass', [(-51.72, 24.5), (-27.0, 24.5), (-27.0, 34.0), (-51.65, 34.0)], [(-50.9, 25.3), (-27.8, 25.3), (-27.8, 33.2), (-50.9, 33.2)]),
    (19.1, '', [(-21.0, 34.0), (-27.0, 34.0), (-27.0, 24.5), (-21.0, 24.5)], None),
    (19.1, '', [(-21.0, -3.92), (-21.0, 14.0), (-27.0, 14.0), (-27.0, -4.02)], None),
    (21.2, '', [(-21.0, 51.0), (-51.51, 50.97), (-51.65, 34.0), (-21.0, 34.0)], None),
    (21.9, '', [(-48.0, 24.5), (-48.0, 14.0), (-21.0, 14.0), (-21.0, 24.5)], None),
    (21.2, '', [(-20.96, 45.82), (-21.0, 46.0), (-21.0, 28.0), (15.0, 28.0), (15.0, 39.0), (20.64, 39.0), (20.64, 45.84)], None),
    (17.9, 'glass', [(15.0, 28.0), (-21.0, 28.0), (-21.0, 22.0), (15.0, 22.0)], [(-20.2, 22.8), (14.2, 22.8), (14.2, 27.2), (-20.2, 27.2)]),
    (17.3, '', [(17.64, -9.3), (17.64, -8.97), (21.47, -8.95), (21.47, -7.54), (40.0, -7.52), (40.0, -6.0), (41.0, -6.0), (41.0, 3.0), (12.5, 3.0), (12.5, 15.0), (12.0, 15.0), (12.0, -12.1), (12.5, -12.1), (12.5, -9.3)], None),
    (17.3, '', [(45.0, 15.0), (41.0, 15.0), (41.0, 7.5), (45.0, 7.5)], None),
    (19.0, 'glass', [(15.0, 22.0), (15.0, 15.0), (45.0, 15.0), (45.0, 22.0)], [(15.8, 15.8), (44.2, 15.8), (44.2, 21.2), (15.8, 21.2)]),
    (21.2, '', [(45.0, 33.43), (44.54, 33.43), (44.54, 38.91), (20.64, 38.9), (20.64, 39.0), (15.0, 39.0), (15.0, 22.0), (45.0, 22.0)], None),
    (21.8, '', [(12.5, 3.0), (41.0, 3.0), (41.0, 15.0), (12.5, 15.0)], None),
    (21.9, '', [(68.24, 7.5), (41.0, 7.5), (41.0, -6.0), (68.25, -6.0)], None),
    (17.7, '', [(68.25, -12.35), (68.25, -6.0), (40.0, -6.0), (40.0, -7.52), (40.35, -7.52), (40.36, -14.19), (45.2, -14.19), (45.2, -12.36)], None),
    (18.4, 'glass', [(68.24, 18.0), (45.0, 18.0), (45.0, 7.5), (68.24, 7.5)], [(45.8, 8.3), (67.4, 8.3), (67.4, 17.2), (45.8, 17.2)]),
    (21.2, '', [(45.0, 18.0), (68.24, 18.0), (68.23, 33.44), (45.0, 33.43)], None),
    (8.4, '', [(-8.7, -9.0), (-8.4, -9.0), (-8.4, 0.0), (-17.8, 0.0), (-17.8, -0.3), (-8.7, -0.3)], None),
    (4.8, '', [(-51.11, -4.7), (-51.16, -7.1), (-56.87, -7.08), (-56.79, -27.53), (-48.42, -27.69), (-48.46, -4.7)], None),
    (5.7, '', [(-8.7, -0.3), (-18.1, -0.3), (-18.1, 2.0), (-20.7, 2.0), (-20.7, -3.91), (-19.88, -3.9), (-20.0, -3.9), (-20.0, -3.0), (-8.7, -3.0)], None),
    (5.7, '', [(17.67, -34.46), (17.64, -9.3), (17.65, -16.0), (-4.1, -16.0), (-4.09, -34.48)], None),
    (8.4, '', [(-8.4, -16.0), (-8.4, -9.3), (-8.7, -9.3), (-8.7, -3.0), (-20.0, -3.0), (-20.0, -3.9), (-19.88, -3.9), (-19.87, -15.84), (-13.86, -15.83), (-13.86, -16.0)], None),
    (7.5, '', [(1.5, -12.1), (1.5, -9.3), (-8.4, -9.3), (-8.4, -16.0), (17.65, -16.0), (17.64, -9.3), (12.5, -9.3), (12.5, -12.1)], None),
    (6.6, '', [(-13.85, -23.38), (-4.1, -23.37), (-4.1, -16.0), (-13.86, -16.0)], None),
]
# Roof plant on the raised blocks [lidar]: x0, x1, y0, y1, z0, top (the old City-data heights were ~2 m lower).
PLANT = [(-33, -21, 13.5, 22, 21.9, 24.0), (-21, -15, 4, 10, 16.0, 25.8),
         (12.5, 30, 4, 11, 21.8, 25.0), (42, 56, -6, 3, 21.9, 24.8)]
# Sloped glazing over the B1 areaway along each N face segment [seen Bing/Esri]: x0, x1, y_face, depth.
N_GLAZING = [(-48.8, -23.8, 51.0, 6.0), (-19.7, 3.8, 45.8, 5.6), (21.6, 42.0, 38.9, 5.4), (46.0, 66.6, 33.4, 5.4)]
BANDS = [(1.0, 3.4), (6.0, 8.2), (10.0, 12.2)]       # ribbon windows, storeys 1-3 [seen N, W]
CAP = 0.6                                            # parapet height under each zone top [inferred]
VESTIBULE_TOP = 10.7                                 # [lidar] (12, 48) DSM 11.0
PORTAL_TOP = 22.0                                    # red portal frames: roof 21.2 + 0.8 as in the photo
W_WALL = ak.Wall((-51.5, 51.0), (-52.0, -4.4))       # main block W end wall (OSM ring)
E_WALL = ak.Wall((68.2, -12.3), (68.2, 33.4))

CAMERAS = {
    "ent_N": (((0.5, 62.0, 1.7), (11.7, 49.5, 2.2), 24.0), (1024, 640)),
}
VIEWS = {
    "chk_NE": (((130.0, 110.0, 75.0), (5.0, 5.0, 8.0), 35.0), (768, 576)),
    "chk_NW": (((-110.0, 120.0, 60.0), (-10.0, 10.0, 8.0), 35.0), (768, 576)),   # view-only CANA photo (refs/view_only/vo_cana_15-0001.jpg), fit from the old build: 12 points, rms 12.5 px
    "vo_cana": (((-72.77, 139.68, 1.56), (-47.12, 97.12, 7.07), 42.81), (1084, 450)),
    "vo_top": (((6.0, 8.0, 900.0), (6.0, 8.01, 0.0), 216.0), (900, 760)),   # roof check against Bing / Esri
}


def zone_top(x, y):
    for top, _, ring, _ in ZONES:
        if ak.inside((x, y), ring):
            return top


def runs(w):
    """Split wall w into runs by the zone 0.6-1.2 m outside it: [u0, u1, neighbour top or None]."""
    out, n = [], max(1, round(w.L / 0.5))
    for i in range(n):
        nb = None
        for o in (0.6, 1.2):
            nb = zone_top(*w.p((i + 0.5) * w.L / n, o, 0)[:2])
            if nb is not None:
                break
        if out and out[-1][2] == nb:
            out[-1][1] = (i + 1) * w.L / n
        else:
            out.append([i * w.L / n, (i + 1) * w.L / n, nb])
    return out


def cap(K, w, u0, u1, T):
    """Parapet inner face and coping top over u0..u1, flat roof behind."""
    w.quad(K, "lo", CREAM, u0, u1, T - CAP, T, o=-0.25, facing=-1)
    K.face("lo", CREAM, [w.p(u0, 0, T), w.p(u1, 0, T), w.p(u1, -0.25, T), w.p(u0, -0.25, T)], (0, 0, 1))


def facade(K, w, u0, u1, T):
    """Facade run on an outer edge: ribbon storeys, a tall-window row in the top storey, punched in precast."""
    L = u1 - u0
    if L < 2.0:
        w.quad(K, "lo", CREAM, u0, u1, 0, T)
        return
    ops = [(u0 + 0.6, u1 - 0.6, a, b) for a, b in BANDS if b <= T - 0.9]
    if T - 13.2 >= 3.0:
        ops += [(u0 + a, u0 + b, 14.6, T - 1.4, DARK) for a, b in ak.spaced(L, 3.0, 4.5, 1.2)]
    ak.punched(K, w, 0, T, CREAM, ops, GLASS, depth=0.12, mullion=3.0, frame=MULL, sill=CREAM, u0=u0, u1=u1, mtag="hi")


def zone(K, top, kind, pts, sky):
    ring = mk.ring(pts)
    K.poly("lo", ROOF, ring, top - CAP)
    if kind:
        ak.skylight(K, mk.ring(sky), top - CAP, 0.3, GLASS, MULL, rise=0.8)
    for w in ak.walls(ring):
        for u0, u1, nb in runs(w):
            if nb is None:
                facade(K, w, u0, u1, top)
                cap(K, w, u0, u1, top)
            elif nb < top - 0.05:
                w.quad(K, "lo", CREAM, u0, u1, nb, top)
                cap(K, w, u0, u1, top)


def sloped_glazing(K, x0, x1, y_face, depth, z_hi=1.6, z_lo=0.4):
    """Glass slope falling N from the wall, with low end walls and kerb [seen aerials; heights inferred]."""
    yb = y_face + depth
    K.face("md", GLASS, [(x0, yb, z_lo), (x1, yb, z_lo), (x1, y_face, z_hi), (x0, y_face, z_hi)], (0, 1, 1))
    ak.Wall((x1, yb), (x0, yb)).quad(K, "lo", CREAM, 0, x1 - x0, 0, z_lo)     # N kerb
    for xa, s in ((x0, -1), (x1, 1)):
        K.face("lo", CREAM, [(xa, y_face, 0), (xa, yb, 0), (xa, yb, z_lo), (xa, y_face, z_hi)], (s, 0, 0))


def portal(K, w, y0, y1):
    """Full-height red frame round a dark glazed stair slot on an end wall w, y0..y1 [seen W, E inferred]."""
    u0, u1 = sorted(((y - w.a[1]) / w.t[1] for y in (y0, y1)))
    w.quad(K, "lo", DARK, u0, u1, 0, PORTAL_TOP - 1.2, o=0.04)
    with K.tinted(RED):
        for a, b in ((u0 - 0.9, u0), (u1, u1 + 0.9)):
            w.box(K, "lo", METAL, a, b, 0, PORTAL_TOP, 0.0, 1.6, back=True)
        w.box(K, "lo", METAL, u0, u1, PORTAL_TOP - 1.2, PORTAL_TOP, 0.0, 1.6, back=True)


def arch(K, x0, x1, y, z0, z1):
    """Red walkway portal across x0..x1 at y: two 0.6 m posts from z0 and a lintel to z1 [seen CANA photo, Bing]."""
    w = ak.Wall((x1, y + 0.3), (x0, y + 0.3))          # faces N, u runs W
    with K.tinted(RED):
        for a, b in ((0, 0.6), (x1 - x0 - 0.6, x1 - x0)):
            w.box(K, "lo", METAL, a, b, z0, z1, -0.6, 0.0, back=True)
        w.box(K, "lo", METAL, 0.6, x1 - x0 - 0.6, z1 - 0.6, z1, -0.6, 0.0, back=True)


def vestibule(K):
    """N entrance [seen CANA photo, Bing; no OSM entrance node]: glazed vestibule (plan F02 bump) in a tall red
    frame, then a glazed walkway to the berm stair with two lower red arches. Door look [inferred]."""
    ring = mk.ring([(9.4, 45.8), (14.0, 45.8), (14.0, 49.5), (9.4, 49.5)])
    top = VESTIBULE_TOP
    _, e, n, wv = ak.walls(ring)
    bars = [3.6, 7.2]
    for w in (e, wv):
        ak.curtain(K, w, 0, top, GLASS, MULL, mullion=1.5, transoms=bars)
    u0, u1 = 1.15, 3.45                                  # hole over the door pair, centred on the N face
    ak.curtain(K, n, 0, top, GLASS, MULL, 0, u0, mullion=1.2, transoms=bars)
    ak.curtain(K, n, 0, top, GLASS, MULL, u1, n.L, mullion=1.2, transoms=bars)
    ak.curtain(K, n, 3.4, top, GLASS, MULL, u0, u1, mullion=1.2, transoms=[7.2])
    ak.entrance(K, n, u0, u1, z=0.0, doors=2, leaf=1.0, head=2.5, top=3.4, recess=0.3, glass=GLASS,
                frame=MULL, wall=MULL, stone=CREAM)
    K.poly("lo", ROOF, ring, top)
    with K.tinted(RED):                                  # tall red frame, clear of the glass face
        for a, b in ((-0.8, -0.2), (n.L + 0.2, n.L + 0.8)):
            n.box(K, "lo", METAL, a, b, 0, top + 0.7, 0.1, 0.7, back=True)
        n.box(K, "lo", METAL, -0.2, n.L + 0.2, top + 0.1, top + 0.7, 0.1, 0.7, back=True)
    ak.slab(K, mk.rect(13, 57.3, 6, 15.4), 3.4, 3.8, METAL)   # walkway x 10..16, y 49.6..65
    for y in (57.0, 62.5):                               # ground rises to the berm walkway (+2.8 at y 60) [lidar]
        g = 0.33 + max(0.0, y - 52) * 0.27
        arch(K, 9.2, 16.8, y, g, g + 6.0)


def build():
    K = ak.Kit()
    for z in ZONES:
        zone(K, *z)
    for x0, x1, y0, y1, z0, z1 in PLANT:
        ak.prism(K, mk.ring([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), z0, z1, MECH, MECH)
    for g in N_GLAZING:
        sloped_glazing(K, *g)
    vestibule(K)
    portal(K, W_WALL, 29.0, 38.0)      # W end [seen CANA photo + Esri]
    portal(K, E_WALL, 11.0, 20.0)      # E end [Esri red roof edge; face inferred]
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="University Research Centre", storeys=4,
                  notes="ex Esso/Imperial Oil Research Centre (CANA, 1990); heights from NRCan LiDAR 2020 (z = 0 at the N entrance floor, about 0.3 m above the ground datum); floor lines and entrance from a view-only CANA photo; no free photos; refpack/REFS.md")


if __name__ == "__main__":
    main()
