"""ES (Earth Sciences, 844 Campus Place NW, 1972) on the archkit pipeline (models/_tools/REMODEL.md).
Cream precast 10-storey tower (F03-F10 over a 2-storey podium S of it), strip-window rows between thin
fins, E/W stair ribs, N bump, S core + projecting window stack, dark mechanical penthouse P1, B1 exposed on
the E side (Campus Place). Facts and tags: refpack/REFS.md. Old modelkit build: git history.

Entrances (OSM nodes via _tools/osm_doors.py; the nodes sit on the simplified OSM footprint, the model
uses the plan outline shifted onto OSM):
  W podium, y -7.3..-2.0 [plan 01]: OSM nodes (-29.9,-7.7) and (-30.0,-1.5) bracket it [OSM position];
    look (4 leaves, flat canopy beam, 4 steps) [inferred: sv blocked by trees, no photo].
  W stair rib, y 18.2 [OSM node (-24.3,18.2)]: one pair of dark doors, flat path at grade (no steps), cream slab above,
    piers each side [seen sv 2026-07, sv_W4 / sv_W4_zoom].
  E vestibule (OSM footprint bump x 19.4..21.4, y -7.3..-2.0), bridge landing to MS [plan 01]; look [inferred: no photo].
Not modelled: OSM service node (26.0,21.9) access=no (NE areaway); node (-17,-39.4) belongs to Science B.

Run inside Blender: import runpy; meta = runpy.run_path("/abs/models/ES/build.py")["main"]()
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
REFS = 3                         # committable reference photos in refs/
CREAM, GLASS, GBLUE, DARK, TRIM = "cf_precast_cream", "cf_glass_dark", "cf_glass_blue", "cf_ribbed_dark", "cf_trim_dark"
FRAME, STONE, ROOFM = "cf_mullion_bronze", "cf_concrete_grey", "cf_roof_gravel"
LO_MERGE = {TRIM: CREAM, GBLUE: GLASS, FRAME: GLASS, STONE: CREAM, ROOFM: DARK}

# Plan outlines sit 0.6 m east of OSM way/539325873 (same size); shift them west onto OSM.
DX = -0.6
POD1, POD2 = 4.5, 4.5            # podium storeys (F01, F02); roof 9.0 [lidar 9.0, F01 at datum + 4.36]
B1, ZB = -4.4, -4.8              # B1 floor = Campus Place ground E of the tower [lidar -4.4..-4.6]; walls stop 0.4 below
TOWER_N, STOREY = 8, 3.95        # F03-F10 [plan count; height inferred from photos]
POD = POD1 + POD2
ROOF = POD + TOWER_N * STOREY    # 40.6 [lidar 40.7]
PAR = 0.8                        # tower parapet
P1_H = 5.8                       # dark mechanical penthouse [seen ref3]; roof 46.4 [lidar]
CORE_H = 6.6                     # cream stair/lift core above the roof [seen ref3]

# ref1: from Campus Place (bus stop), NE corner top + base, SE corner top, E rib and N bump tops; eye 1.6 m,
# roll 0; rms ~24 px (base and far roof picks loose). ref3: 4 tower-roof points, eye 1.7 m, lens 39 mm, roll 0
# fixed (phone, portrait); rms ~7 px.
CAMERAS = {
    "ref1_daderot152": ({"loc": (50.13, 65.361, 1.6), "euler": (1.914, 0.0, -3.963), "lens": 42.0}, (512, 768)),
    "ref3_jgcab_sw": ({"loc": (-106.782, -71.655, 1.7), "euler": (1.77, 0.0, -0.877), "lens": 39.0}, (576, 768)),
    "ent_w": (((-35.0, -8.5, 1.7), (-24.4, -4.65, 1.6), 24.0), (1024, 640)),            # podium W entrance (main)
    "ent_rib": (((-36.0, 12.0, 1.7), (-25.0, 19.5, 1.6), 24.0), (1024, 640)),           # W stair-rib entrance
    "ent_e": (((33.0, -14.0, 1.7), (21.4, -4.65, 1.6), 24.0), (1024, 640)),             # E vestibule
}
# Street View (view-only, UC Geospatial pano 51.080327,-114.1296965 -> model (-43.7, 20.8), Jul 2026): heading 90 tilt 90 vfov 80
# and heading 88 tilt 85 vfov 25 at the W rib door; z = ground -0.7 + 2.5 [inferred pano height]
VIEWS = {"sv_W4": ak.sv_cam(-43.7, 20.8, 1.8, 90, 0, 80, (768, 346)),
         "sv_W4_zoom": ak.sv_cam(-43.7, 20.8, 1.8, 88, -5, 25, (768, 346))}

TOWER = [(-23.8, -1.8), (19.5, -1.8), (19.5, 17.8), (20.8, 17.8), (20.8, 21.6), (19.5, 21.6),
         (19.5, 41.2), (-0.1, 41.2), (-0.1, 42.4), (-4.0, 42.4), (-4.0, 41.2), (-23.8, 41.2),
         (-23.8, 21.6), (-25.0, 21.6), (-25.0, 17.8), (-23.8, 17.8)]          # F03-F10 (plan 03): E/W ribs, N bump
PODIUM = [(-23.8, -28.0), (19.4, -28.0), (19.4, -1.8), (-23.8, -1.8)]         # F01-F02 (plan 02); link S of y -28 is SB
CORE_W = [(-9.9, -4.4), (5.5, -4.4), (5.5, 1.4), (-9.9, 1.4)]                 # core, wide part (P1 south)
CORE_N = [(-4.7, -8.4), (0.3, -8.4), (0.3, -4.4), (-4.7, -4.4)]               # projecting window stack
P1 = [(-13.8, 1.4), (0.8, 1.4), (0.8, 33.1), (-13.8, 33.1)]                   # mechanical penthouse
E_VEST = [(19.4, -7.3), (21.4, -7.3), (21.4, -2.0), (19.4, -2.0)]             # E entrance vestibule (OSM)


def R(pts):
    return mk.ring([(x + DX, y) for x, y in pts])


def facade(K, w, floors, z0, z1, spans=None, hole=None, zsteps=None):
    """Cream wall with a strip-window row per storey (floors = floor levels), thin fins and sill ledges
    [seen ref1, ref2]. spans: u ranges that get windows (default all); hole (u0, u1, top): left empty for an entrance.
    zsteps: [(u_from, z0)] ground steps along the wall; windows only where their sill is above that z0."""
    spans = spans or [(0.0, w.L)]
    cuts = [w.L * 0.25, w.L * 0.75] if w.L > 30 else []     # dark vertical joints at the quarter points [seen ref1, ref3]
    bays = []
    for a, b in spans:
        edges = [a] + [c for c in cuts if a + 1 < c < b - 1] + [b]
        n = len(edges) - 1
        bays += [(p + (0.3 if i else 0.6), q - (0.3 if i < n - 1 else 0.6)) for i, (p, q) in enumerate(zip(edges, edges[1:]))]
    ops, fins = [], []
    for f in floors:
        for a, b in bays:
            if hole and a < hole[1] and b > hole[0] and f < hole[2]:
                continue
            ops.append((a, b, f + 1.15, f + 2.65))
            k = max(1, round((b - a) / 1.3))      # fin pitch ~1.3 m [seen commons daderot153]
            fins += [(f + 1.15, f + 2.65, a + i * (b - a) / k) for i in range(1, k)]
            ak.band(K, w, f + 0.9, f + 1.15, 0.18, CREAM, a - 0.1, b + 0.1, tag="hi")
    segs = [(0.0, w.L, z0)] if not hole else [(0.0, hole[0], z0), (hole[1], w.L, z0), (hole[0], hole[1], hole[2])]
    if zsteps and not hole:
        us = [u for u, _ in zsteps] + [w.L]
        segs = [(us[i], us[i + 1], zsteps[i][1]) for i in range(len(zsteps))]
    for u0, u1, zb in segs:
        ak.punched(K, w, zb, z1, CREAM, [o for o in ops if o[0] >= u0 - 1e-6 and o[1] <= u1 + 1e-6 and o[2] >= zb], GLASS,
                   depth=0.18, u0=u0, u1=u1)
    with K.tinted((0.9, 0.88, 0.84)):
        for za, zb, u in fins:
            w.box(K, "hi", CREAM, u - 0.1, u + 0.1, za, zb, 0, 0.12)
    for c in cuts:
        w.box(K, "md", TRIM, c - 0.2, c + 0.2, z0, z1, 0, 0.03)


def rib_face(K, w, floors, hole=None):
    """E/W stair-rib end: per storey a projecting precast box (alternately deeper) with 3-pane blue-grey glazing and
    capped ledge, dark fluted panel between boxes [seen commons daderot153, sv 2026-07]. Hole: entrance, skip floors below."""
    fl = [f for f in floors if not (hole and f < hole[2])]
    for i, f in enumerate(fl):
        d = 0.3 if i % 2 else 0.15
        w.box(K, "hi", CREAM, 0.3, w.L - 0.3, f + 0.9, f + 2.7, 0, d)
        w.quad(K, "md", GBLUE, 0.5, w.L - 0.5, f + 1.1, f + 2.5, o=d + 0.01)
        for k in (1, 2):
            u = 0.5 + k * (w.L - 1.0) / 3
            w.box(K, "hi", FRAME, u - 0.03, u + 0.03, f + 1.1, f + 2.5, d, d + 0.04)
        w.box(K, "hi", CREAM, 0.2, w.L - 0.2, f + 2.7, f + 2.85, 0, d + 0.1)
        w.quad(K, "md", DARK, 0.3, w.L - 0.3, f + 2.85, (fl[i + 1] + 0.9) if i + 1 < len(fl) else f + 3.8, o=0.02)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.80, 0.76, 0.72)          # grey-beige precast, greyer than the old cream [seen commons daderot152/153, sv 2026-07]
    podium, tower = R(PODIUM), R(TOWER)
    pw, tw = ak.walls(podium), ak.walls(tower)
    tfl = [POD + i * STOREY for i in range(TOWER_N)]

    # ---- podium F01-F02 [seen ref3, Williams photo]; wall 0 S, 1 E, 2 N (inside tower), 3 W
    ak.parapet(K, podium, POD, 0.6, CREAM, TRIM, ROOFM)
    u_w = (0.2, 5.5)                                           # W entrance hole y -7.3..-2.0 (u runs south)
    for i, w in enumerate(pw):
        if i == 2:
            continue
        east = w.n[0] > 0.7
        spans = [(0, 20.8), (26.0, w.L)] if i == 1 else None   # E: skip the vestibule (u 20.7..26)
        hole = (u_w[0], u_w[1], 3.6) if i == 3 else None
        # S wall: Science B is not attached here; LiDAR falls from -1 (x<-13) to -4.3 at the E end, so B1 shows from u 10.8 [lidar]
        zs = [(0.0, -1.0), (10.8, ZB)] if i == 0 else None
        facade(K, w, ([B1] if east or zs else []) + [0.0, POD1], ZB if east else -1.0, POD + 0.6, spans=spans, hole=hole, zsteps=zs)
    ak.entrance(K, pw[3], u_w[0], u_w[1], z=0.0, doors=4, leaf=1.0, head=2.4, top=3.6, recess=0.9, glass=GBLUE, frame=FRAME,
                wall=TRIM, stone=STONE,
                canopy=dict(out=2.2, z=4.1, thick=0.5, fascia=0.5, u=(u_w[0] - 0.6, u_w[1] + 0.6), mat=TRIM, soffit=TRIM),
                steps=dict(ground=-0.7, n=4, landing=1.5))

    # ---- E vestibule / bridge landing [plan 01, OSM]; wall 0 S, 1 E, 2 N, 3 W (against the podium)
    vw = ak.walls(R(E_VEST))
    for i in (0, 2):
        vw[i].quad(K, "lo", CREAM, 0, vw[i].L, ZB, 3.6)
    vw[1].quad(K, "lo", CREAM, 0, vw[1].L, ZB, 0)
    ak.entrance(K, vw[1], 0.4, vw[1].L - 0.4, z=0.0, doors=2, leaf=1.0, head=2.4, top=3.6, recess=0.3, glass=GBLUE,
                frame=FRAME, wall=CREAM, stone=STONE)
    vw[1].quad(K, "lo", CREAM, 0, 0.4, 0, 3.6)
    vw[1].quad(K, "lo", CREAM, vw[1].L - 0.4, vw[1].L, 0, 3.6)
    K.poly("lo", ROOFM, R(E_VEST), 3.6)

    # ---- tower F03-F10 from the ground on W, N, E [seen ref1, ref3]; the S wall is above the podium only
    ak.parapet(K, tower, ROOF, PAR, CREAM, TRIM, ROOFM)
    top = ROOF + PAR
    for w in tw:
        mid_y = w.p(w.L / 2, 0, 0)[1]
        east = w.n[0] > 0.7
        zb = ZB if east else -1.0
        floors = ([B1] if east else []) + [0.0, POD1] + tfl
        if w.L < 5 and abs(w.n[0]) > 0.9:                      # E/W stair ribs: end faces
            if w.n[0] < 0 and abs(mid_y - 19.7) < 0.5:         # W rib: entrance
                hole = (0.5, 3.3, 2.8)
                w.quad(K, "lo", CREAM, 0, hole[0], zb, top)
                w.quad(K, "lo", CREAM, hole[1], w.L, zb, top)
                w.quad(K, "lo", CREAM, hole[0], hole[1], zb, -0.7)
                w.quad(K, "lo", CREAM, hole[0], hole[1], hole[2], top)
                rib_face(K, w, floors, hole)
                # flat path at grade -0.7, no steps or rails; dark glass pair + dark transom, shallow recess, cream slab
                # above, tall dark pier left, short beige pier right, low blocks at the base [seen sv 2026-07 W4 zoom]
                ak.entrance(K, w, hole[0], hole[1], z=-0.7, doors=2, leaf=0.95, head=1.8, top=hole[2], recess=0.3, glass=GLASS,
                            frame=DARK, wall=TRIM, stone=STONE, transom=(0.05, 0.05, 0.06),
                            canopy=dict(out=0.5, z=3.2, thick=0.4, u=(0.3, w.L - 0.3), mat=CREAM, soffit=CREAM))
                w.box(K, "hi", TRIM, 0.2, 0.5, -0.7, 4.0, 0, 0.3)
                w.box(K, "hi", CREAM, 3.3, 3.6, -0.7, 1.2, 0, 0.3)
                w.box(K, "hi", CREAM, 0.5, 0.9, -0.7, -0.2, 0, 0.8)
                w.box(K, "hi", CREAM, 2.9, 3.3, -0.7, -0.2, 0, 0.8)
            else:
                w.quad(K, "lo", CREAM, 0, w.L, zb, top)
                rib_face(K, w, floors)
        elif w.L < 5:                                           # rib sides, N bump faces: blank
            w.quad(K, "lo", CREAM, 0, w.L, zb, top)
        elif w.n[1] < -0.9:                                     # S face above the podium, W/E of the core
            facade(K, w, tfl, POD, top, spans=[(0, 13.0), (29.0, w.L)])
        else:
            facade(K, w, floors, zb, top)

    # ---- S core above the podium: blank cream block + projecting dark window stack [seen ref3]
    ak.prism(K, R(CORE_W), POD, ROOF + CORE_H, CREAM, ROOFM)
    cw = ak.walls(R(CORE_W))[0]
    cw.quad(K, "md", DARK, 0.5, cw.L - 0.5, ROOF + CORE_H - 1.6, ROOF + CORE_H - 0.4, o=0.04)
    ak.prism(K, R(CORE_N), POD, ROOF + 2.0, CREAM, ROOFM)
    for w in ak.walls(R(CORE_N)):
        if w.n[1] < 0.9:                                        # N side is inside the core
            for f in tfl:
                w.quad(K, "md", GLASS, 0.3, w.L - 0.3, f + 0.9, f + 2.7, o=0.04)
                w.box(K, "hi", CREAM, 0.0, w.L, f + 0.7, f + 0.9, 0, 0.2)
    sw = ak.walls(R(CORE_N))[0]
    sw.quad(K, "md", DARK, 0.3, sw.L - 0.3, ROOF, ROOF + 2.0, o=0.04)

    # ---- P1 mechanical penthouse [seen ref3, Esri roof]
    with K.tinted((0.5, 0.5, 0.5)):
        ak.prism(K, R(P1), ROOF, ROOF + P1_H, DARK, DARK)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Earth Sciences",
                  storeys="B1, F01-F10, P1, P2", notes="F01 floor = z 0; plan outlines shifted 0.6 m W onto OSM")


if __name__ == "__main__":
    main()
