"""CD (Cascade Hall) exterior on archkit. Sources, tags and gaps: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/<CODE>/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.blend, <CODE>.glb (hi), <CODE>_md.glb, <CODE>_lo.glb, meta.json, renders/.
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
REFS = 2                         # ref1_cd_s (S front), ref2_cd_e (E wing)
BRICK, GLASS, GREEN, WHITE = "cf_brick_buff", "cf_glass_blue", "cf_glass_green", "cf_trim_white"
SILVER, CONC, GRAVEL = "cf_metal_silver", "cf_concrete_grey", "cf_roof_gravel"
LO_MERGE = {CONC: BRICK, WHITE: BRICK, SILVER: GLASS, GREEN: GLASS}   # 8 library materials in hi/md, 3 in lo
ST, N = 2.95, 5                  # storey height, storeys [lidar: roof 15.5 m over datum, floor 0 = datum + 0.4]
ROOF, PAR = ST * N, 0.4          # main roof deck / parapet [lidar peak 15.5]
TOP = ROOF + PAR
LOW = ST * (N - 1)               # the two south end blocks are one storey lower [lidar 12.1 m]
LTOP = LOW + PAR
PENT = 19.5                      # entrance stair penthouse [lidar 19.9 m, osm 20 m]
SIDE_V = (-9.5, -4.4)            # main entrance bay: OSM edges 39+40 merged (node main at -6.0, -4.5)
BUFF = (0.9, 0.88, 0.82)         # buff brick a shade darker [seen ref1]

SV = {"ent_s": ((-6.2, -14.5, 1.7), (-6.2, -4.5, 1.6), 24.0),     # main entrance [OSM node main, -6.0 -4.5]
      "ent_ne": ((43.4, -4.5, 1.7), (39.7, 0.0, 1.6), 24.0),      # east wing chamfer [OSM node main, 39.0 0.1]
      "ent_n": ((44.8, 47.0, 1.7), (44.8, 36.9, 1.6), 24.0)}      # north [OSM node entrance=yes, 44.8 36.7]
CAMERAS = {"ref1_cd_s": (((1.0, -48.0, 1.7), (5.5, -7.0, 11.0), 31.0), (592, 400)),
           "ref2_cd_e": (((50.7, -26.7, 1.7), (64.4, 10.9, 10.7), 28.0), (768, 432)),
           **{k: (v, (1024, 640)) for k, v in SV.items()}}
VIEWS = {"sv_main": ak.sv_cam(-9.0, -8.5, 1.8, 40, 0, 80, (1280, 577))}   # Street View Jun 2026, view-only


def merged(pts, drop):
    """Ring without the near-collinear vertices in `drop` (two OSM edges that are one wall)."""
    return [p for p in pts if all(abs(p[0] - d[0]) > 0.3 or abs(p[1] - d[1]) > 0.3 for d in drop)]


def windows(K, w, z1, bay=None, skip=()):
    """Punched windows per storey; none left of `skip` (u0, u1) spans and the bay."""
    nst = round(z1 / ST)
    cols = [c for c in ak.spaced(w.L, 1.3, 3.3, 1.0)
            if not any(c[0] < b and c[1] > a for a, b in skip)]
    ops = ak.grid(cols, ak.rows(0, nst, ST, sill=0.9, head=2.4))
    ak.punched(K, w, 0, z1 + PAR, BRICK, ops, GLASS, depth=0.12, frame=WHITE, sill=CONC)
    with K.tinted((0.25, 0.5, 0.5)):                         # dark-teal window heads [seen sv_chamfer, sv_w_c]
        for a, b, _, z, *_ in ops:
            w.box(K, "hi", GREEN, a, b, z, z + 0.15, 0.0, 0.05)


def awning(K, w, u0, u1, z, out=1.0, drop=0.35):
    """Sloped louvre awning: top rises to the wall, tip `drop` lower, 0.6 m deep wedge [seen sv_main, sv_s_a]."""
    P = w.p
    n, d = (*w.n, 0), (0, 0, -1)
    K.face("md", WHITE, [P(u0, 0.6, z), P(u1, 0.6, z), P(u1, 0.6 + out, z - drop), P(u0, 0.6 + out, z - drop)], (0, 0, 1))
    K.face("md", WHITE, [P(u0, 0.6, z - 0.05), P(u1, 0.6, z - 0.05), P(u1, 0.6 + out, z - drop - 0.05),
                         P(u0, 0.6 + out, z - drop - 0.05)], d)
    K.face("md", WHITE, [P(u0, 0.6 + out, z - drop - 0.05), P(u1, 0.6 + out, z - drop - 0.05),
                         P(u1, 0.6 + out, z - drop), P(u0, 0.6 + out, z - drop)], n)


def bay_stack(K, w, c, z1):
    """Projecting glazed bay stack with grey-white sloped awnings at the storey lines [seen sv_main, sv_s_a]."""
    u0, u1 = c - 1.6, c + 1.6
    w.box(K, "md", GLASS, u0, u1, 0, z1 - 0.2, 0.0, 0.6)
    for s in range(1, round(z1 / ST)):
        awning(K, w, u0 - 0.1, u1 + 0.1, s * ST + 0.2)
    w.box(K, "md", WHITE, u0 - 0.15, u1 + 0.15, z1 - 0.2, z1 - 0.05, 0.0, 1.2)


def facade(K, w, z1):
    """Brick wall of height z1 + parapet: bay stack on ~9.4 m walls, punched windows elsewhere [inferred
    from the sawtooth plan; ref1 shows the S front]."""
    if w.L < 2.9:
        w.quad(K, "lo", BRICK, 0, w.L, 0, z1 + PAR)
        return
    if 8.5 < w.L < 10.5:
        bay_stack(K, w, w.L / 2, z1)
        windows(K, w, z1, skip=[(w.L / 2 - 1.6, w.L / 2 + 1.6)])
    else:
        windows(K, w, z1)


def door_wall(K, w, u0, u1, **kw):
    """Brick wall with an empty hole u0..u1 x 0..3 for ak.entrance."""
    w.quad(K, "lo", BRICK, 0, u0, 0, TOP)
    w.quad(K, "lo", BRICK, u1, w.L, 0, TOP)
    w.quad(K, "lo", BRICK, u0, u1, 3.0, TOP)


def main_entrance(K, w):
    """Two pairs of glass doors (4 leaves, pale silver frames, no transom, flush landing) between white panel
    walls, under a deep grey slab canopy, grey-green stair grid above [seen sv 2026-06 sv_main; canopy
    column at the E end seen commons ref1_cd_s.jpg; canopy depth and opener post inferred; the narrow fixed
    panel between the pairs is a 0.1 m mullion]."""
    ak.curtain(K, w, 3.0, ROOF, GREEN, SILVER, mullion=1.2, transoms=[s * ST + 1.0 for s in range(1, N)])
    w.quad(K, "lo", WHITE, 0, 1.2, 0, 3.0)                  # plain white panel walls beside the doors [seen sv_main]
    w.quad(K, "lo", WHITE, 4.9, w.L, 0, 3.0)
    w.quad(K, "lo", BRICK, 0, w.L, ROOF, TOP)
    ak.entrance(K, w, 1.2, 4.9, z=0.0, doors=4, leaf=0.82, head=3.0, top=3.0, recess=0.5, glass=GLASS,
                frame=SILVER, wall=SILVER, stone=CONC, opener=(5.4, 0.6),
                canopy=dict(out=2.8, z=3.4, thick=0.3, fascia=0.5, u=(-0.1, w.L + 0.1), cols=[w.L - 0.3],
                            mat=WHITE, soffit=CONC))   # white-grey fascia, grey soffit [seen sv_main]


def side_entrance(K, w, u, wide=2.2, canopy=True):
    """Plain recessed double glass door under a white soffit; canopy only where `canopy` [inferred for N;
    the chamfer door has none, seen sv 2026-08 sv_chamfer]."""
    u0, u1 = u - wide / 2, u + wide / 2
    door_wall(K, w, u0, u1)
    ak.entrance(K, w, u0, u1, z=0.0, doors=2, leaf=0.85, head=2.4, top=3.0, recess=0.4, glass=GLASS,
                frame=SILVER, wall=WHITE, stone=CONC,
                canopy=dict(out=1.8, z=3.3, thick=0.25, mat=CONC, soffit=CONC) if canopy else None)


def build():
    K = ak.Kit()
    K.tint[BRICK] = BUFF
    K.tint[GREEN] = (0.85, 0.9, 0.88)
    osm = mk.ring(O["osm_footprint"])
    # low end blocks: OSM vertices 13..21 (W) and 61..68 (E), roof one storey down
    west, east = osm[13:22], osm[61:69]
    tall = osm[:14] + osm[21:61] + osm[69:]
    tall = merged(tall, [osm[40], osm[77], osm[96]])
    for lo_ring in (west, east):
        for w in ak.walls(lo_ring):
            if w.n[1] > 0.7:                                 # shared with the tall slab: no wall
                continue
            facade(K, w, LOW)
        ak.parapet(K, lo_ring, LOW, PAR, BRICK, WHITE, GRAVEL)
    for w in ak.walls(tall):
        mx, my = w.p(w.L / 2, 0, 0)[:2]
        if w.n[1] < -0.7 and abs(my + 24.3) < 0.4 and w.L > 10:      # south face above the low blocks
            w.quad(K, "lo", BRICK, 0, w.L, LOW, TOP)
        elif w.n[1] < -0.7 and abs(my - SIDE_V[1]) < 0.3 and SIDE_V[0] < mx < -3.4:
            main_entrance(K, w)
        elif abs(mx - 39.5) < 1.2 and abs(my - 0.2) < 1.2 and w.L < 3.5:
            side_entrance(K, w, 1.3, canopy=False)
        elif abs(my - 36.9) < 0.3 and 41 < mx < 47 and w.n[1] > 0.7:
            side_entrance(K, w, 1.9)
        else:
            facade(K, w, ROOF)
    ak.parapet(K, tall, ROOF, PAR, BRICK, WHITE, GRAVEL)
    ak.prism(K, mk.rect(-6.4, 4.4, 6.6, 9.0), ROOF, PENT, GREEN, GRAVEL)          # entrance stair [seen aerial]
    ak.prism(K, mk.rect(30.9, 6.0, 4.2, 5.0, -45.0), ROOF, PENT - 0.8, GREEN, GRAVEL)   # east stair [seen aerial]
    ak.skylight(K, mk.rect(35.2, -2.2, 2.6, 2.6), ROOF, 0.2, GLASS, SILVER, rise=1.3)   # pyramid [seen aerial]
    for x, y in ((-45.0, 8.0), (-45.0, -14.0), (-30.0, 1.0), (14.0, 1.0), (32.0, -15.0), (47.0, 27.0)):
        ak.prism(K, mk.rect(x, y, 0.8, 0.8), ROOF, ROOF + 0.9, SILVER, SILVER, tag="hi")   # vents [inferred]
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Cascade Hall", storeys=N,
                  notes="Upper-year residence, built 1999. z=0 = main entrance floor (datum + 0.4 m). Heights [lidar]; "
                        "facade pattern other than the S front is [inferred].")


if __name__ == "__main__":
    main()
