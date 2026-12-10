"""SB (Science B) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/SB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: SB.blend, SB.glb (hi), SB_md.glb, SB_lo.glb, meta.json, renders/.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/

# ref1_daderot (CC0, 2013): S plaza looking NNW at the tower's S face and the glazed lobby. Lens 31 mm
# (EXIF 35 mm equivalent); placed ~6 m behind the 2026 Street View pano vo_sv_s (-3.3, -63.6).
CAMERAS = {"ref1_daderot": (((-1.5, -69.3, 1.0), (-15.7, -22.8, 12.6), 31.0), (768, 512))}
# Street View 2026 (UC Geospatial), view only: N face from the NW lawn, W face from the W lot.
VIEWS = {"vo_sv_s": ak.sv_cam(-3.3, -63.6, 1.8, 340, 5, 60, (768, 539)),
         "vo_sv_n": ak.sv_cam(-17.0, 41.6, 3.3, 150, 0, 50, (768, 432)),
         "vo_sv_w": ak.sv_cam(-65.2, -13.1, 3.5, 95, 0, 75, (768, 432)),
         "vo_sv_lobby": ak.sv_cam(-7.3, -54.3, 1.8, 356, 0, 40, (768, 346)),   # [seen sv Jun 2026] sv_lobby_z
         "vo_sv_sw": ak.sv_cam(-41.0, -50.8, 1.8, 20, 0, 80, (768, 346)),      # [seen sv Jul 2026] sv_sw2
         "vo_sv_edoor": ak.sv_cam(18.3, -49.6, 1.8, 7, 0, 40, (768, 346)),     # [seen sv Nov 2024] sv_edoorS_z
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 150.0), (768, 768))}
BRICK, CREAM, GLASS, CONC = "cf_brick_red", "cf_precast_cream", "cf_glass_dark", "cf_concrete_grey"
FRAME, ROOFG, GRAVEL, MECH = "cf_mullion_black", "cf_roof_grey", "cf_roof_gravel", "cf_rooftop_mech"
LO_MERGE = {ROOFG: CREAM, GRAVEL: CREAM, CONC: CREAM, MECH: CREAM, FRAME: GLASS}

# -------------------------------------------------------------------- BUILD ----
# Science B (1971): 6-storey cream ribbed-precast lab tower on a one-storey brick podium
# (OSM way/539325875; plan F01 IoU 0.844, so OSM is the footprint). Main entrance: the S plaza
# lobby, a glazed front under a grey fascia in front of the tower's S face. See refpack/REFS.md.
# Heights: NRCan HRDEM 1 m LiDAR (2020); z = 0 is the S lobby floor (1111.2 m asl) [lidar].
ROOF, CAP = 24.8, 1.1            # tower roof (DSM 29.0 over the datum), plain cap band above the top windows
STOREY, N = 3.9, 5               # 5 window rows over the ground storey [seen N, S]
BASE = 3.6                       # tower precast starts here; brick ground storey below on the N [seen SV N]
POD, POD_TOP = 4.2, 4.7          # podium roof and parapet top [lidar 8.4-8.9 over the datum]
LOW_TOP = 6.5                    # low block N of the tower [lidar 10.7]
PLINTH = -6.2                    # grade falls to the SE (lowest at the SE tip) [lidar]
PH, HOUSING, STACK_TOP = 3.7, 1.8, 31.8   # penthouse, duct housings, exhaust stack tops [lidar 32.7, 30.9, max 36.0]
RIB_PITCH, RIB_W, RIB_D = 1.25, 0.3, 0.3  # vertical precast ribs on the N/S faces [seen]
WIN_W, SILL, HEAD = 0.75, 1.0, 2.7        # narrow slit windows between ribs [seen]
CREAMT = (0.86, 0.84, 0.78)       # pale tan-grey precast, less yellow than before [seen ref1, SV S, SV W]
BRICKT = (0.62, 0.5, 0.45)      # dark red-brown brick [seen]
STACKS = [(-43.4, -2.5), (-26.0, -3.5), (-22.5, -3.5)]   # [drone count; positions inferred]
E_SLOTS = [3.5, 7.0, 10.0, 12.8, 15.8, 18.8]            # E/W end-bay slot windows, u in m of 22 [drone, SV W]
LOWBLK = [(-4.7, 14.6), (-0.9, 14.6), (-0.9, 32.8), (-6.5, 32.7), (-6.5, 27.2), (-8.8, 27.1), (-8.8, 20.0),
          (-4.8, 20.0)]
# Podium edges by midpoint: what stands there [seen SV S/SE 2024-26, ref1].
LOBBY = [(-5.2, -33.4), (-14.8, -35.3)]                  # lobby front: storefront under a grey fascia
SW_GLASS = [(-20.0, -41.1), (-23.4, -48.8), (-26.0, -49.1)]   # SW wing E face + entrance corner: glazed
E_DOOR = (16.85, -31.0)                                   # E wing S face wall (7.3 m), midpoint
# Entrances, OSM nodes on the podium footprint; positions along the walls [inferred] (nodes sit on wall vertices):
#   (20.5, -31.0) door=double wheelchair=yes level 0 -> E wing S face; (-22.9, -47.6) door=double wheelchair=yes
#   level 1 -> the SW wing entrance corner; (0.2, 11.5) hinged and (0.3, 35.5) -> the N tab W face; (27.0, -18.0)
#   hinged wheelchair=limited -> E wing E end. The S lobby front has no node: its door bay is [inferred] from
#   "main entrance" in REFS.md and the glazed front [seen ref1].
LOBBY_DOOR = (5.5, 9.7)                                   # wall 31 (15.2 m), 4 leaves
# (wall midpoint, u0, u1, leaf) single glazed doors on brick walls
W_ENT = (-51.75, -22.9)                                   # W end wall midpoint: glazed entrance, OSM (-48.8,-20.6) [seen sv_W]
SINGLES = [((0.15, 13.05), 1.0, 2.8, 0.95), ((0.2, 37.35), 1.6, 3.4, 0.95), ((26.75, -17.25), 0.3, 1.4, 0.9)]


def near(w, pts, tol=1.0):
    m = w.p(w.L / 2, 0, 0)
    return any(abs(m[0] - x) + abs(m[1] - y) < tol for x, y in pts)


def rib_windows(rng, n_bays, rows):
    """Columns of single and paired slit windows, one per rib bay, a few rows left blank per column
    [seen ref1, SV S: the same columns repeat up the face]."""
    cols, b = [], 0
    while b < n_bays:
        r = rng.random()
        k = 2 if r < 0.5 else 1 if r < 0.8 else 0
        cols.append(list(range(b, min(b + k, n_bays))))
        b += max(k, 1) + 1
    return [(c, z0, z1) for col in cols for z0, z1 in rows if rng.random() < 0.8 for c in col]


def tower(K, ring, rng):
    rows = [(ROOF - (N - i) * STOREY + SILL, ROOF - (N - i) * STOREY + HEAD) for i in range(N)]
    for w in ak.walls(ring):
        if w.L < 1.0:
            w.quad(K, "lo", CREAM, 0, w.L, BASE, ROOF + CAP)
            continue
        if abs(w.n[1]) > 0.7 and w.L > 20:                 # long N and S faces: ribs + slit windows
            n_b = int((w.L - RIB_W) // RIB_PITCH)
            u0 = (w.L - n_b * RIB_PITCH) / 2               # first rib's left edge
            ops = [(u0 + RIB_W + b * RIB_PITCH, u0 + (b + 1) * RIB_PITCH, z0, z1)
                   for b, z0, z1 in rib_windows(rng, n_b, rows)]
            ak.punched(K, w, BASE, ROOF + CAP, CREAM, ops, GLASS, depth=0.12)
            for b in range(n_b + 1):
                u = u0 + b * RIB_PITCH
                w.box(K, "md", CREAM, u, u + RIB_W, BASE, ROOF - 0.05, 0, RIB_D)
            if w.n[1] > 0:                                 # N: brick ground storey with small windows [seen]
                ak.punched(K, w, PLINTH, BASE, BRICK, [(a, b, 0.9, 1.8) for a, b in ak.spaced(w.L, 0.9, 2.5, 1.0)],
                           GLASS, sill=CONC)
            continue
        # E/W end bays and recessed corners: staggered plain panels, narrow slots [seen SV W, drone E]
        z_low = PLINTH if w.n[0] < -0.7 else BASE
        if abs(w.n[0]) > 0.7 and w.L > 2.0:
            us = [u * w.L / 22.0 for u in E_SLOTS] if w.L > 15 else [w.L / 2 - 0.8, w.L / 2 + 0.8]
            ops = [(u - 0.3, u + 0.3, z0, z1) for u in us for z0, z1 in rows if rng.random() > 0.12]
            ak.punched(K, w, z_low, ROOF + CAP, CREAM, ops, GLASS, depth=0.12)
        else:
            w.quad(K, "lo", CREAM, 0, w.L, z_low, ROOF + CAP)
    ak.parapet(K, ring, ROOF, CAP, CREAM, CREAM, ROOFG)


def holed(K, w, u0, u1, zf, zt):
    """Brick podium wall PLINTH..POD_TOP with the entrance hole u0..u1 x zf..zt left empty."""
    for a, b, z0, z1 in ((0, u0, PLINTH, POD_TOP), (u1, w.L, PLINTH, POD_TOP), (u0, u1, PLINTH, zf), (u0, u1, zt, POD_TOP)):
        if b - a > 0.01 and z1 - z0 > 0.01:
            w.quad(K, "lo", BRICK, a, b, z0, z1)


def glazed_front(K, w, u0, u1, doors, leaf=0.95):
    """Lobby storefront 0..3.4 [seen ref1, sv_lobby_z]: door hole u0..u1 left to ak.entrance, brick piers at both
    ends, deep grey fascia on 6 slender columns, no steps (paving level into the bay)."""
    w.quad(K, "lo", BRICK, 0, w.L, PLINTH, 0)
    for a, b in ((0.9, u0), (u1, w.L - 0.9)):
        ak.curtain(K, w, 0, 3.4, GLASS, FRAME, a, b, mullion=1.6, transoms=[2.6])
    for a, b in ((0, 0.9), (w.L - 0.9, w.L)):             # dark red-brown piers frame the glazed bay [seen]
        w.box(K, "md", BRICK, a, b, 0, 3.4, 0, 0.35)
        w.quad(K, "lo", BRICK, a, b, 0, 3.4)
    w.quad(K, "lo", CONC, 0, w.L, 3.4, POD_TOP)
    cols = [1.6 + i * (w.L - 3.2) / 5 for i in range(6)]
    ak.entrance(K, w, u0, u1, doors=doors, leaf=leaf, head=2.6, top=3.4, recess=0.4, glass=GLASS, frame=FRAME,
                wall=CONC, stone=CONC, canopy=dict(out=2.4, z=4.2, thick=0.2, fascia=0.8, u=(0, w.L), cols=cols, mat=CONC))


def sw_doors(K, w, leaves=3, leaf=0.66):
    """SW wing entrance [seen commons ref1_daderot]: cream solid leaves with a small square vision panel each,
    cream frame, no canopy, level with the plaza."""
    u0, u1 = 0.05, w.L - 0.05
    w.quad(K, "lo", CREAM, 0, w.L, PLINTH, 0)
    w.quad(K, "lo", CREAM, 0, w.L, 2.5, POD_TOP)
    for a, b in ((0, u0), (u1, w.L)):
        w.quad(K, "lo", CREAM, a, b, 0, 2.5)
    ak.entrance(K, w, u0, u1, doors=leaves, leaf=leaf, head=2.3, top=2.5, recess=0.15, glass=CREAM, frame=CREAM,
                wall=CREAM, stone=CONC)
    for i in range(leaves):
        c = w.L / 2 + (i + 0.5 - leaves / 2) * leaf
        w.box(K, "hi", GLASS, c - 0.1, c + 0.1, 1.35, 1.7, -0.15 + 0.07, -0.15 + 0.09, back=True)


def sw_glass(K, w):
    """SW wing glazing [seen sv_sw2, commons ref1_daderot]: cream stone plinth ~1 m under a 3-row dark glass grid
    (mullions 1.3 m, 2 transoms) under a grey fascia."""
    w.quad(K, "lo", CREAM, 0, w.L, PLINTH, 1.0)
    ak.curtain(K, w, 1.0, 3.9, GLASS, FRAME, mullion=1.3, transoms=[1.97, 2.93])
    w.quad(K, "lo", CONC, 0, w.L, 3.9, POD_TOP)


def podium(K, pod, tw):
    skin = ak.offset_ring(tw, 0.6)
    for w in ak.walls(pod):
        mid = w.p(w.L / 2, 0, 0)
        if ak.inside(mid[:2], skin):                       # under/inside the tower's own walls
            continue
        if near(w, LOBBY[:1]):                             # S lobby front: the main entrance [door bay inferred]
            glazed_front(K, w, *LOBBY_DOOR, doors=4)
            continue
        if near(w, [(-23.4, -48.8)], 0.5):                 # SW wing entrance corner, OSM node at its E end
            sw_doors(K, w)
            continue
        if near(w, LOBBY) or near(w, SW_GLASS):
            if near(w, SW_GLASS):                          # cream stone plinth under a 3-row dark glass grid [seen sv_sw2]
                sw_glass(K, w)
                continue
            w.quad(K, "lo", BRICK, 0, w.L, PLINTH, 0)
            ak.curtain(K, w, 0, 3.4, GLASS, FRAME, mullion=1.6, transoms=[2.6])
            w.quad(K, "lo", CONC, 0, w.L, 3.4, POD_TOP)    # grey fascia [seen]
            continue
        if near(w, [E_DOOR], 0.5):                         # E wing S face: level-0 glazed pair at the OSM node (20.5, -31.0)
            u0, u1 = 4.6, 7.0
            holed(K, w, u0, u1, -0.7, 2.9)
            ak.entrance(K, w, u0, u1, z=-0.7, doors=2, head=2.3, top=2.9, recess=0.3, glass=GLASS, frame=FRAME,
                        wall=BRICK, stone=CONC, canopy=dict(out=1.2, z=3.3, thick=0.2, u=(u0 - 0.5, u1 + 0.5), mat=CONC),
                        opener=(u1 - 2.5, 1.0))
            for o in (0.15, 1.1, 2.0):                     # thin dark handrail left of the doors, ~1 m [seen sv_edoorS_z]
                w.box(K, "hi", FRAME, u0 - 1.35, u0 - 1.3, -0.7, 0.25, o, o + 0.05, back=True)
            w.box(K, "hi", FRAME, u0 - 1.35, u0 - 1.3, 0.2, 0.25, 0.15, 2.05, back=True)
            continue
        if near(w, [W_ENT], 0.5):
            u0, u1 = 0.7, 3.9                              # W end: glazed entrance under a flat grey canopy [seen sv_W]
            holed(K, w, u0, u1, 0.0, 2.9)
            ak.entrance(K, w, u0, u1, doors=4, leaf=0.7, head=2.3, top=2.9, recess=0.3, glass=GLASS, frame=FRAME,
                        wall=BRICK, stone=CONC, canopy=dict(out=2.0, z=3.4, thick=0.25, u=(u0 - 0.6, u1 + 0.6), mat=CONC))
            continue
        hit = next((d for d in SINGLES if near(w, [d[0]], 0.6)), None)
        if hit:                                            # single glazed doors on brick walls [look inferred]
            _, u0, u1, leaf = hit
            holed(K, w, u0, u1, 0.0, 2.9)
            ak.entrance(K, w, u0, u1, doors=1, leaf=leaf, head=2.3, top=2.9, recess=0.2, glass=GLASS, frame=FRAME,
                        wall=BRICK, stone=CONC)
            continue
        if ak.inside(mid[:2], ak.offset_ring(tw, 1.5)):    # W foot of the tower: cream louvre boxes [seen SV W]
            w.quad(K, "lo", CREAM, 0, w.L, PLINTH, POD_TOP)
            continue
        if w.L > 15 and w.n[1] < -0.7:                     # SW wing long S face: plinth + glass grid [seen sv_sw2]
            sw_glass(K, w)
            continue
        w.quad(K, "lo", BRICK, 0, w.L, PLINTH, POD_TOP)    # plain brick [seen SE/W; E and N inferred]
    ak.parapet(K, pod, POD, POD_TOP - POD, BRICK, CONC, GRAVEL)
    # stone pier at the SW wing's SE tip, between its glazed E face and the doors [seen ref1, SV S 2026]
    w = ak.Wall((-17.1, -34.6), (-22.9, -47.6))
    w.box(K, "hi", CREAM, w.L - 2.0, w.L, -0.7, POD_TOP + 1.2, 0, 0.9, back=True)   # battered block taller than the glass [seen]


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


def ent_cams():
    ws = ak.walls(mk.ring(O["osm_footprint"]))
    g = lambda p, tol=0.5: next(w for w in ws if near(w, [p], tol))
    lobby, sw, e = g(LOBBY[0]), g((-23.4, -48.8)), g(E_DOOR)
    n1, n2, ee = g(SINGLES[0][0], 0.6), g(SINGLES[1][0], 0.6), g(SINGLES[2][0], 0.6)
    return {"ent_lobby": eye(lobby, sum(LOBBY_DOOR) / 2, 12.0, 3.0), "ent_SW": eye(sw, 1.25, 9.0, 2.0),
            "ent_E": eye(e, 5.8, 10.0, 3.0), "ent_N1": eye(n1, 1.9, 8.0, 2.0), "ent_N2": eye(n2, 2.5, 8.0, 2.0),
            "ent_EE": eye(ee, 0.85, 7.0, 1.5), "ent_W": eye(g(W_ENT), 2.3, 10.0, 2.0)}


def build():
    K = ak.Kit()
    K.tint[CREAM], K.tint[BRICK], K.tint[ROOFG] = CREAMT, BRICKT, (0.85, 0.86, 0.88)
    rng = random.Random(3)
    pod = mk.ring(O["osm_footprint"])
    tw = mk.ring(O["floors"]["02"]["polygons"][0]["exterior"])
    tower(K, tw, rng)
    podium(K, pod, tw)
    # low block N of the tower, above the podium parapet; cladding unseen [lidar height, brick inferred]
    ak.prism(K, LOWBLK, POD_TOP, LOW_TOP, BRICK)
    ak.parapet(K, LOWBLK, LOW_TOP - 0.4, 0.4, BRICK, CONC, GRAVEL)
    # P1 penthouse (light grey cladding) and duct housings [plan P1, drone colour, lidar heights]
    for i, poly in enumerate(O["floors"]["P1"]["polygons"]):
        r = mk.ring(poly["exterior"])
        ak.prism(K, r, ROOF, ROOF + (PH if i == 2 else HOUSING), MECH, ROOFG)
    for x, y in STACKS:
        ak.prism(K, mk.rect(x, y, 1.2, 1.2), ROOF + PH, STACK_TOP, MECH, CONC, tag="hi")
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, {**CAMERAS, **ent_cams()}, render, views=VIEWS, name="Science B",
                  storeys=6, notes="z0 = S plaza lobby floor (HRDEM 1111.2 m asl); N grade +0.8, SE tip -6")


if __name__ == "__main__":
    main()
