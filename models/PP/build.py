"""PP (Physical Plant, UCalgary building 17) exterior on archkit (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/PP/build.py")["main"]()
Outputs in OUT: PP.blend, PP.glb (hi), PP_md.glb, PP_lo.glb, meta.json, renders/.
Source facts and tags ([seen] [lidar] [plan] [inferred]) are in refpack/REFS.md; the old modelkit
build is in git history.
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
REFS = 2                        # committable reference photos in refs/ (KartaView, CC BY-SA 4.0)

AGGR, CREAM, GLASS, ROOF = "cf_aggregate", "cf_precast_cream", "cf_glass_dark", "cf_roof_grey"   # dark glazing [seen sv Sep 2026]
CONC, DARK, DOOR, BRICK = "cf_concrete_grey", "cf_metal_dark", "cf_ribbed_silver", "cf_brick_brown"
MECH = CONC                     # rooftop units in grey concrete (material slot given to the paver brick)
LO_MERGE = {CREAM: AGGR, DARK: AGGR, DOOR: AGGR, CONC: ROOF, BRICK: ROOF}   # lo tier: 3 materials

# Footprint: UCalgary plan 01 outline moved by SHIFT onto OSM way/25619408 (plan/OSM IoU 0.855, 0.860
# shifted). OSM cuts the south wing ~4 m short of the roof seen in imagery: the plan shape is used.
SHIFT = (-1.17, 0.28)
# Heights: City of Calgary 3D Buildings struct 1401353 [lidar]: roof max 1123.28 m, ground 1115.41 m at
# the south entrance (= floor 01, z 0) and 1111.40 m at the north block's south-east corner (B1 floor).
N_ROOF, S_ROOF, PAR = 7.3, 4.5, 0.5   # high-bay north block [lidar], office wing [inferred], parapet
B1 = -4.1                             # B1 floor / east-lot grade [lidar]
NT, ST = N_ROOF + PAR, S_ROOF + PAR
S_BASE = -0.6                         # wing south side and vestibule grade
AGG_TINT = (0.64, 0.62, 0.60)         # warm grey exposed aggregate [seen: dock and north-face photos]

NORTH = [(14.64, 42.08), (-32.26, 42.85), (-32.91, 4.15), (-1.62, 3.80), (8.03, 3.44), (13.99, 3.39)]
# connector + office wing; first point pushed 0.3 m into the north block (no shared wall)
SOUTH = [(-1.62, 4.12), (-1.65, 2.55), (-2.61, 2.56), (-2.72, -3.81), (-1.75, -3.83), (-1.77, -5.03),
         (-3.91, -5.00), (-3.97, -8.29), (-5.14, -8.26), (-5.29, -17.66), (-2.59, -17.71),
         (-2.65, -21.09), (5.43, -21.21), (9.82, -21.30), (40.78, -21.80), (40.84, -18.42),
         (43.54, -18.46), (43.70, -9.37), (42.52, -9.36), (42.58, -5.97), (7.89, -5.40), (8.03, 3.77)]

# openings: u ranges on the named walls (u = metres along the wall)
DOCKS = [(6.0, 9.0), (10.0, 13.0), (14.0, 17.0), (18.0, 21.0)]   # west overhead doors [seen], count [inferred]
SHOP = (30.0, 34.0)                                               # north service door [inferred]
STAIR = (0.7, 2.0)                                                # wing stair-bump exit, wall 16 [seen sv Sep 2026: ground-level door]
MAIN = (1.0, 3.4)                                                 # 100Z entry on wing wall 12 [seen sv Sep 2026]


def rings():
    sh = lambda pts: mk.ring([(x + SHIFT[0], y + SHIFT[1]) for x, y in pts])
    return sh(NORTH), sh(SOUTH)


def cams():
    n, s = rings()
    wn, ws = ak.walls(n), ak.walls(s)
    return {
        "ent_s": ((ws[12].p(3.4, 9.0, 1.7), ws[12].p(2.2, 0, 1.6), 24.0), (1024, 640)),
        "ent_w": ((wn[1].p(12.0, 12.0, 1.0), wn[1].p(8.0, 0, 1.6), 24.0), (1024, 640)),
        "ent_n": ((wn[0].p(30.0, 11.0, 1.7), wn[0].p(32.0, 0, 1.4), 24.0), (1024, 640)),
        "ent_e": ((ws[16].p(2.2, 9.0, 1.7), ws[16].p(1.35, 0, 1.6), 24.0), (1024, 640)),
        "view_ne": (((70.0, 75.0, 30.0), (0.0, 8.0, 2.0), 35.0), (800, 520)),   # check view, no photo
        # hand-set from the KartaView GPS fix plus the photo's wall vanishing point (dashcam pitched up);
        # render with the ground plane at -3.2 / -1.2 m (local grade) to match the photos
        "ref1_n": (((40.0, 56.5, -2.0), (-8.9, 66.7, 4.05), 27.7), (768, 432)),
        "ref2_nw": (((-109.8, 31.6, 0.2), (-63.5, 50.5, 12.0), 27.7), (768, 432)),
    }


CAMERAS = cams()
# View-only Street View checks (UC Geospatial, Sep 2026): renders/view_only/. lat/lon -> model m: x = dlon*70060, y = dlat*111200.
VIEWS = {"sv_main_s": ak.sv_cam(6.0, -37.0, 1.6, 0, 0, 80, (768, 346)),
         "sv_main_s_close": ak.sv_cam(6.9, -36.0, 1.6, 0, 0, 80, (768, 346))}


def facade(K, w, z0, z1, mat, openings=(), holes=(), **kw):
    """Punched wall z0..z1; holes (u0, u1, z_floor, z_top) stay empty for ak.entrance."""
    u = 0.0
    for a, b, zf, zt in sorted(holes) + [(w.L, w.L, z1, z1)]:
        if a > u:
            ak.punched(K, w, z0, z1, mat, [o for o in openings if o[0] >= u and o[1] <= a], GLASS,
                       u0=u, u1=a, **kw)
        if b > a:
            w.quad(K, "lo", mat, a, b, z0, zf)
            w.quad(K, "lo", mat, a, b, zt, z1)
        u = b


def door(K, w, a, b, z, top, leaf, recess=0.15, glass=DOOR, **kw):
    ak.entrance(K, w, a, b, z=z, doors=1, leaf=leaf, head=top - 0.1, top=top, recess=recess, glass=glass,
                frame=DARK, wall=AGGR, stone=CONC, **kw)


def build():
    K = ak.Kit()
    K.tint[AGGR] = AGG_TINT
    K.tint[CREAM] = AGG_TINT
    north, south = rings()
    wn, ws = ak.walls(north), ak.walls(south)
    nw, ww, ew = wn[0], wn[1], wn[5]

    # North block: high-bay shops/stores on floor 01 over B1. Blank aggregate panels between
    # full-height pilasters (~5.8 m bays), projecting fascia band at the top [seen: north, west faces].
    b1_n = [(a, b, -3.4, -1.4) for a, b in ak.spaced(nw.L, 3.4, 5.8, 1.0)]    # B1 windows behind a fence [seen]
    offices = [(a, b, 0.6, 3.6) for a, b in ak.spaced(36.0, 2.2, 3.2, 2.0)]   # offices 120A-K [plan], windows [inferred]
    facade(K, nw, B1, NT, AGGR, b1_n, holes=[(*SHOP, -1.2, 3.6)])
    facade(K, ww, B1, NT, AGGR, holes=[(a, b, 0.0, 3.6) for a, b in DOCKS])
    facade(K, ew, B1, NT, AGGR, [(1.0, 37.5, -3.4, -1.4)] + offices)          # B1 rooms along the east wall [plan]
    for i in (2, 3, 4):                                                       # south side: plain precast [inferred]
        facade(K, wn[i], B1, NT, AGGR)
    for w in wn:
        ak.band(K, w, NT - 1.0, NT, 0.35, CREAM, -0.3, w.L + 0.3)
    ak.piers(K, nw, [5.8 * i for i in range(1, 8)], 0.5, B1, NT - 1.0, 0.3, CREAM)
    ak.piers(K, ww, [25.0, 31.0], 0.5, -1.2, NT - 1.0, 0.3, CREAM)
    ak.parapet(K, north, N_ROOF, PAR, AGGR, CONC, ROOF)
    # West loading dock [OSM bump / dark canopy in imagery]: platform 1.2 m above the lot [seen], 4 doors, canopy on struts
    ww.box(K, "md", CONC, 5.0, 21.0, -1.2, 0.0, 0.0, 3.0)
    for a, b in DOCKS:
        door(K, ww, a, b, 0.0, 3.6, 2.7)
    ak.canopy(K, ww, 4.0, 22.0, 5.0, 4.5, DARK, thick=0.8, soffit=DARK)
    for u in (4.3, 13.0, 21.7):
        ak.rod(K, "hi", DARK, ww.p(u, 0.1, 3.7), ww.p(u, 4.2, 4.3), 0.12)
    door(K, nw, *SHOP, -1.2, 3.6, 3.0)
    for cx, cy, w_, d in ((-23.2, 20.9, 2.4, 2.0), (-22.6, 13.7, 2.0, 2.0)):   # rooftop units [seen in imagery]
        ak.prism(K, mk.rect(cx + SHIFT[0], cy + SHIFT[1], w_, d), N_ROOF, N_ROOF + 0.5, MECH, ROOF)

    # Connector + office wing: one storey of punched windows on floor 01; on the north side the ground
    # drops to the east lot, which exposes B1 (offices 010A-N in the plan) [windows inferred].
    for i, w in enumerate(ws[:-1]):     # last edge runs inside the north block
        if w.L < 1.5:
            continue
        rows = ak.grid(ak.spaced(w.L, 1.6, 3.2, 1.2), ak.rows(0, 1, 3.8, sill=0.9, head=2.7))
        if i == 19:                     # north face of the wing: B1 windows
            rows += [(a, b, -3.4, -1.0) for a, b in ak.spaced(w.L, 2.0, 3.2, 1.0)]
        holes = [(*STAIR, 0.0, 2.3)] if i == 16 else [(*MAIN, 0.0, 2.8)] if i == 12 else []
        if i in (11, 12, 13):           # south face [seen sv Sep 2026]: ~2 m pilaster bays, tall narrow upper windows, small low ones
            bays = ak.spaced(w.L, 1.0, 2.0, 0.8)
            rows = [(a, b, 1.1, 3.4) for a, b in bays] + [(a, b, -0.4, 0.3) for a, b in bays]
            rows = [o for o in rows if not (i == 12 and o[1] > MAIN[0] - 0.1 and o[0] < MAIN[1] + 0.1)]
            ak.piers(K, w, [(a + b) / 2 + 1.0 for (a, b) in bays[:-1]], 0.35, S_BASE, ST - 0.2, 0.12, CREAM)
        facade(K, w, B1, ST, AGGR, [] if i == 16 else rows, holes=holes)
    door(K, ws[16], *STAIR, 0.0, 2.3, 0.9, recess=0.5, glass=DARK)      # ground-level door in a shadowed recess, no steps [seen sv]
    ak.parapet(K, south, S_ROOF, PAR, AGGR, CONC, ROOF)
    for cx, cy, w_, d, h in ((0.3, -10.7, 3.3, 2.5, 1.5), (-2.5, -8.6, 2.0, 1.8, 1.0)):   # [seen in imagery, heights inferred]
        ak.prism(K, mk.rect(cx + SHIFT[0], cy + SHIFT[1], w_, d), S_ROOF, S_ROOF + h, MECH, ROOF)

    # Main entrance 100Z [seen sv Sep 2026]: pair of dark-framed glazed leaves, no transom, entry recessed one
    # leaf deep under a flat slab with a thin pale fascia, straight concrete ramp with pipe rails, brick paver apron.
    w, uc = ws[12], sum(MAIN) / 2
    ak.entrance(K, w, *MAIN, z=0.0, doors=2, leaf=1.1, at=uc, head=2.3, top=2.3, recess=0.9, glass=GLASS,
                frame=DARK, wall=AGGR, stone=CONC, canopy=dict(out=1.4, z=2.8, thick=0.25, fascia=0.25, mat=CREAM, soffit=CONC))
    RW, RL, RD = 0.8, 7.0, 0.6                      # half width, length, drop to the lot
    ua, ub, o1 = uc - RW, uc + RW, 1.4 + RL
    P = w.p
    K.face("md", CONC, [P(ua, 0, 0), P(ub, 0, 0), P(ub, 1.4, 0), P(ua, 1.4, 0)], (0, 0, 1))
    K.face("md", CONC, [P(ua, 1.4, 0), P(ub, 1.4, 0), P(ub, o1, -RD), P(ua, o1, -RD)], (0, 0, 1))
    for u, f in ((ua, (-w.t[0], -w.t[1], 0)), (ub, (w.t[0], w.t[1], 0))):
        K.face("md", CONC, [P(u, 0, -RD - 0.3), P(u, o1, -RD - 0.3), P(u, o1, -RD), P(u, 1.4, 0), P(u, 0, 0)], f)
    w.box(K, "md", BRICK, uc - 1.6, uc + 1.6, -RD - 0.05, -RD + 0.03, o1, o1 + 2.5)    # paver apron
    for u in (ua + 0.06, ub - 0.06):
        ak.rod(K, "hi", DARK, P(u, 0.1, 0.95), P(u, 1.4, 0.95), 0.022)
        ak.rod(K, "hi", DARK, P(u, 1.4, 0.95), P(u, o1, 0.95 - RD), 0.022)
        for d in (0.3, 1.4, 3.0, 4.6, 6.2, o1 - 0.1):
            h = 0.0 if d <= 1.4 else -RD * (d - 1.4) / RL
            w.box(K, "hi", DARK, u - 0.025, u + 0.025, h - 0.05, h + 0.95, d - 0.025, d + 0.025, back=True)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Physical Plant", storeys="B1 + 1",
                  notes="footprint = UCalgary plan 01 outline shifted (-1.17, +0.28) m onto OSM way/25619408 (ODbL); "
                        "north block parapet 7.8 m [lidar, City of Calgary struct 1401353]; office wing 5.0 m [inferred]")


if __name__ == "__main__":
    main()
