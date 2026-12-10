"""LSIH exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Life Sciences Innovation Hub (former Shell Technology Centre Calgary), University Research Park.
Sources and marks ([seen] / [lidar] / [plan] / [sat] / [inferred]) in refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/LSIH/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: LSIH.blend, LSIH.glb (hi), LSIH_md.glb, LSIH_lo.glb, meta.json, renders/.
"""

import json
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
REFS = 0                         # no free-licence photo exists (refs/SOURCES.md)
CAMERAS = {}  # filled below once the entrance wall exists
# Street View panos (Jul 2026, view-only): x, y from the pano lat/lon; z = LiDAR ground - 1.0 + 2.5.
VIEWS = {
    "sv_ne_z": ak.sv_cam(72.6, 69.3, 1.2, 232, 3, 30, (1880, 785)),
    "sv_ne": ak.sv_cam(72.6, 69.3, 1.2, 225, 3, 75, (1880, 785)),
    "sv_e_265": ak.sv_cam(72.1, 0.4, 0.6, 265, 5, 60, (1880, 785)),
    "sv_N_h175": ak.sv_cam(-5, 149, 1.2, 175, 5, 25, (1280, 577)),   # Oct 2025 TMC path pano, trees in front
    "vo_top": (((0.0, -3.0, 700.0), (0.0, -2.999, 0.0), 180.0), (768, 768)),
}
BRICK, GLASS, FRAME = "cf_brick_red", "cf_glass_clear", "cf_mullion_black"
ROOF, GRAVEL, SCREEN, MECH = "cf_roof_grey", "cf_roof_gravel", "cf_ribbed_dark", "cf_rooftop_mech"
LO_MERGE = {FRAME: BRICK, GRAVEL: ROOF, SCREEN: GLASS, MECH: ROOF, "cf_glass_spandrel": GLASS}

# -------------------------------------------------------------------- BUILD ----
# z = 0 = floor 01 = LiDAR datum + 1.0 m (ground +0.5..+1.2 around the walls).
FLOORS = (0.0, 4.6, 9.2)          # floor-to-floor 4.6 m: decks 4.5 / 9.2 / 13.9 [lidar]
SILL, HEAD = 1.0, 2.7             # ribbon window per storey [seen sv_e_z: 10.2-11.9 on floor 3]
PLINTH = -0.6                     # walls start below z = 0 (ground falls to the S) [lidar]
PT = 0.3                          # parapet thickness
DECK3, PH_TOP = 13.9, 18.3        # bar roof; mechanical screen top: DSM ridge 18.9, cut to the band seen in sv_ne_z

# Massing partition of OSM way/33531167 (CCW; shared edges reuse the same vertices). Bar and E block
# from the F03 plan trace snapped to OSM and LiDAR; N wing / W lobe = F02 minus the bar.
BAR = [(-23.9, 2.1), (-23.3, 1.0), (9.1, -10.2), (11.8, -13.35), (18.8, -9.7), (21.3, -9.8), (23.0, -12.6),
       (24.3, -12.6), (24.3, -23.4), (29.3, -23.7), (41.3, -23.6), (41.5, -11.4), (40.0, -9.6), (40.0, 0.16),
       (38.4, 0.2), (38.4, 4.6), (36.6, 7.1), (32.2, 8.7), (31.6, 7.2), (29.4, 7.8), (31.1, 12.5),
       (-0.6, 24.1), (-6.0, 26.0), (-7.44, 27.35), (-6.54, 30.77), (-8.23, 32.91), (-14.71, 30.05),
       (-18.6, 26.9), (-27.4, 20.2), (-31.17, 18.28), (-28.94, 12.12), (-30.74, 4.67)]
N_WING = [(-0.6, 24.1), (0.6, 27.6), (4.4, 26.2), (7.5, 34.8), (1.0, 44.2), (-8.5, 44.3), (-8.6, 40.7),
          (-18.7, 40.5), (-18.6, 26.9), (-14.71, 30.05), (-8.23, 32.91), (-6.54, 30.77), (-7.44, 27.35),
          (-6.0, 26.0)]
W_LOBE = [(-27.4, 20.2), (-40.2, 20.2), (-40.2, 16.8), (-48.0, 17.0), (-47.2, 12.2), (-45.8, 7.8),
          (-42.9, 3.8), (-39.7, 1.1), (-35.1, -1.0), (-32.7, 5.4), (-30.74, 4.67), (-28.94, 12.12),
          (-31.17, 18.28)]
S_BLOCK = [(-33.4, -24.0), (-16.9, -29.6), (-15.1, -32.8), (-15.0, -36.4), (-10.8, -36.4), (12.4, -36.6),
           (12.4, -27.5), (24.24, -27.5), (24.3, -23.4), (24.3, -12.6), (23.0, -12.6), (21.3, -9.8),
           (18.8, -9.7), (11.8, -13.35), (9.1, -10.2), (-23.3, 1.0), (-23.9, 2.1)]
HIGHBAY = [(12.4, -36.6), (19.2, -36.8), (24.1, -36.9), (24.24, -27.5), (12.4, -27.5)]
DOCK = [(12.6, -49.8), (19.2, -49.9), (19.2, -36.8), (12.4, -36.6)]
E_STRIP = [(40.0, -9.6), (41.5, -11.4), (46.8, -11.6), (47.3, 0.0), (40.0, 0.16)]
# name: ring, roof deck, parapet top, facade, roof material
PIECES = {
    "bar": (BAR, DECK3, 14.9, "ribbon", ROOF),
    "n_wing": (N_WING, 9.2, 9.6, "ribbon", ROOF),
    "w_lobe": (W_LOBE, 9.2, 9.9, "ribbon", ROOF),
    "s_block": (S_BLOCK, 4.5, 5.1, "ribbon", GRAVEL),
    "e_strip": (E_STRIP, 4.5, 5.1, "ribbon", GRAVEL),
    "highbay": (HIGHBAY, 9.9, 10.4, "blank", ROOF),
    "dock": (DOCK, 3.0, 3.3, "blank", GRAVEL),
}
# N wing faces with the two-storey colonnade: start vertices of those edges [seen sv_ne_z]
MAIN_WALL, ENT_Z = (7.5, 34.8), 0.0     # NE face of the N wing, floor 01
COLONNADE = {(-0.6, 24.1), (0.6, 27.6), (4.4, 26.2), (7.5, 34.8), (1.0, 44.2), (-8.6, 40.7)}
_w = ak.Wall(MAIN_WALL, (1.0, 44.2))
CAMERAS["ent_ne"] = ((_w.p(2.2 + 6, 16, 1.7), _w.p(2.2, 0, 2.5), 20.0), (1024, 640))
UPF = json.load(open(os.path.join(HERE, "refpack", "plans", "upper_rings.json")))


def exposed(name):
    """Facade intervals of one piece: [(wall, u0, u1, z_from)] where the neighbour is lower or absent.
    shortcut: neighbours found by collinear opposite edges (tol 0.15 m); fine for this hand partition."""
    ring, deck = PIECES[name][0], PIECES[name][1]
    out = []
    for w in ak.walls(ring):
        cover = []                                     # (u0, u1, neighbour deck)
        for other, (r2, d2, *_rest) in PIECES.items():
            if other == name:
                continue
            for f in ak.walls(r2):
                if f.t[0] * w.t[0] + f.t[1] * w.t[1] > -0.99:
                    continue
                us = []
                for p in (f.a, f.p(f.L, 0, 0)[:2]):
                    dx, dy = p[0] - w.a[0], p[1] - w.a[1]
                    if abs(dx * w.n[0] + dy * w.n[1]) > 0.15:
                        break
                    us.append(dx * w.t[0] + dy * w.t[1])
                else:
                    a, b = max(0.0, min(us)), min(w.L, max(us))
                    if b - a > 0.05:
                        cover.append((a, b, d2))
        cover.sort()
        u = 0.0
        for a, b, d2 in cover + [(w.L, w.L, None)]:
            if a - u > 0.05:
                out.append((w, u, a, PLINTH))
            if d2 is not None and d2 < deck and b - a > 0.05:
                out.append((w, a, b, d2))
            u = max(u, b)
    return out


def reflex(ring, i):
    """Is the corner at ring[i] reflex (interior angle > 180 on a CCW ring)?"""
    a, b, c = ring[i - 1], ring[i], ring[(i + 1) % len(ring)]
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0


def parapet_run(K, ring, w, u0, u1, deck, top):
    """Inner parapet face + coping along one exposed interval; stretched across reflex corners."""
    i = next(k for k, p in enumerate(ring) if math.dist(p, w.a) < 1e-6)
    e0 = PT if u0 < 0.01 and reflex(ring, i) else 0.0
    e1 = PT if u1 > w.L - 0.01 and reflex(ring, (i + 1) % len(ring)) else 0.0
    w.quad(K, "lo", BRICK, u0 - e0, u1 + e1, deck, top, o=-PT, facing=-1)
    w.box(K, "lo", FRAME, u0 - e0, u1 + e1, top - 0.08, top, -PT, 0.04)


def colonnade(K, w, u0, u1, z0, top):
    """N wing: glass recessed 1.2 m behind brick piers, dark floor band, brick fascia [seen sv_ne_z].
    Dark projecting fascia under the upper ribbon [seen uc_2645, uc_2634b]. Main entrance (Shell Atrium
    doors, no OSM entrance node near): corner bay of the NE face next to the E face, under the
    projecting fascia, dark glass [seen uc_2645, uc_2638], bay +-1 [inferred]; pair of glass doors with
    dark transom, 0.3 m recess [inferred, leaves not visible in any photo]."""
    R, ZF, PW = 1.2, 7.0, 1.0
    g = ak.Wall(w.p(0, -R, 0)[:2], w.p(w.L, -R, 0)[:2])
    n = max(1, round((u1 - u0 - PW) / 3.8))
    pier = [u0 + PW / 2 + k * (u1 - u0 - PW) / n for k in range(n + 1)]
    hole = None
    if w.a == MAIN_WALL:                               # Shell Atrium doors in the corner bay [seen uc_2645]
        hole = (pier[0] + PW / 2, pier[1] - PW / 2)
        ak.entrance(K, g, *hole, z=ENT_Z, doors=2, head=2.4, top=3.9, recess=0.3, glass=GLASS, frame=FRAME,
                    wall=FRAME, stone=BRICK, transom=(0.7, 0.7, 0.7), opener=(hole[1] - 0.25, 0.9))
    runs = [(u0 + PW / 2, u1 - PW / 2)] if not hole else [(u0 + PW / 2, hole[0]), (hole[1], u1 - PW / 2)]
    for a, b in runs:
        ak.curtain(K, g, z0, ZF, GLASS, FRAME, a, b, mullion=1.6, transoms=[2.8], spandrels=[(3.9, 5.1)])
    if hole:
        ak.curtain(K, g, 3.9, ZF, GLASS, FRAME, *hole, mullion=1.6, spandrels=[(3.9, 5.1)])
    for a, b in zip(pier, pier[1:]):                   # dark fascia projecting under the upper ribbon [seen uc_2645]
        w.box(K, "md", FRAME, a + PW / 2, b - PW / 2, 4.0, 4.8, -R, -0.5)
    w.quad(K, "lo", BRICK, u0, u1, ZF, top)
    K.face("lo", BRICK, [w.p(u0, -R, ZF), w.p(u1, -R, ZF), w.p(u1, 0, ZF), w.p(u0, 0, ZF)], (0, 0, -1))
    for uc in pier:
        w.box(K, "lo", BRICK, uc - PW / 2, uc + PW / 2, z0, ZF, -R, 0.0)
    ak.railing(K, [w.p(u0, -0.25, 0)[:2], w.p(u1, -0.25, 0)[:2]], top, FRAME)


def ribbon_wall(K, w, u0, u1, z0, deck, top):
    """Brick with one recessed dark-framed strip window per storey [seen sv_e_z, sv_ne_z]."""
    ops = [(u0 + 0.6, u1 - 0.6, f + SILL, f + HEAD) for f in FLOORS
           if f + SILL >= z0 + 0.3 and f + HEAD <= deck - 0.5] if u1 - u0 > 2.6 else []
    ak.punched(K, w, z0, top, BRICK, ops, GLASS, depth=0.2, mullion=1.5, frame=FRAME, u0=u0, u1=u1,
               mtag="hi")


def blank_wall(K, w, u0, u1, z0, top, door=None):
    w.quad(K, "lo", BRICK, u0, u1, z0, top)
    if door:                                           # overhead door standing proud of the brick
        w.box(K, "md", SCREEN, door[0], door[1], z0, door[2], 0.0, 0.06)


def penthouse(K):
    """Open mechanical well on the bar: dark ribbed screen (F04 outline), units and three exhaust
    stacks inside [plan F04, lidar, sat, seen sv_ne_z]."""
    ring = mk.ring(UPF["F04"])
    for w in ak.walls(ring):
        w.quad(K, "lo", SCREEN, 0, w.L, DECK3, PH_TOP)
    ak.parapet(K, ring, DECK3 + 0.03, PH_TOP - DECK3 - 0.03, SCREEN, FRAME, ROOF, t=0.2)
    c0, d = (0.0, 8.2), (math.cos(math.radians(-20)), math.sin(math.radians(-20)))
    inner = [tuple(p) for p in mk.offset_ring(ring, -2.6)]
    for s in range(-24, 30, 4):
        c = (c0[0] + s * d[0], c0[1] + s * d[1])
        if abs(s) < 4 or not ak.inside(c, inner):
            continue
        ak.prism(K, mk.rect(*c, 3.0, 4.6, -20), DECK3, 17.4, MECH, MECH, tag="hi")  # DSM peak 18.5 [lidar]
    for s in (-2.4, 0.0, 2.4):
        c = (c0[0] + s * d[0], c0[1] + s * d[1])
        ak.cylinder(K, c, 1.0, DECK3, 21.0, MECH, top=FRAME, n=12, tag="md")  # ~2.4 m over the screen [seen]; hollow, LiDAR misses them


def roof_units(K):
    """Small vents and fans on the gravel lab roof [sat]."""
    inner = [tuple(q) for q in mk.offset_ring(S_BLOCK, -2.0)]
    for x in range(-20, 22, 6):
        for y in range(-32, 0, 6):
            p = (x + (y % 4), y)
            if ak.inside(p, inner):
                ak.prism(K, mk.rect(*p, 1.2, 1.2, -20), 4.5, 5.3, MECH, MECH, tag="hi")


def build():
    K = ak.Kit()
    K.tint[BRICK] = (0.75, 0.62, 0.58)                # muted red-brown brick [seen sv_ne_z]
    K.tint[GLASS] = (0.62, 0.64, 0.66)                # ribbons read dark grey [seen]
    K.tint[ROOF] = K.tint[GRAVEL] = (0.9, 0.93, 0.97)  # light cool grey roofs [sat]
    for name, (ring, deck, top, kind, roof) in PIECES.items():
        K.poly("lo", roof, ring, deck)
        for w, u0, u1, z0 in exposed(name):
            if name == "n_wing" and w.a in COLONNADE:
                colonnade(K, w, u0, u1, z0, top)
            elif kind == "ribbon":
                ribbon_wall(K, w, u0, u1, z0, deck, top)
            else:
                door = (w.L / 2 - 2.0, w.L / 2 + 2.0, 4.2) if name == "highbay" and z0 == PLINTH \
                    and w.t[0] > 0.9 else None
                blank_wall(K, w, u0, u1, z0, top, door)
            parapet_run(K, ring, w, u0, u1, deck, top)
    penthouse(K)
    roof_units(K)
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 40, 30), (640, 480)), **CAMERAS}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Life Sciences Innovation Hub", storeys=3,
                  notes="former Shell Technology Centre Calgary; heights from NRCan HRDEM LiDAR")


if __name__ == "__main__":
    main()
