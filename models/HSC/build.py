"""HSC (Health Sciences Centre, Foothills campus) on the archkit pipeline (models/_tools/REMODEL.md).
References and every [seen]/[lidar]/[inferred] tag: refpack/REFS.md. Footprint: OSM way/487856206 (ODbL).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/HSC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: HSC.blend, HSC.glb (hi), HSC_md.glb, HSC_lo.glb, meta.json, renders/.

Heights: LiDAR (NRCan HRDEM 2020) read above its ground datum, minus 0.4 m (E-side ground, main
entrance floor = z 0). Roof 16.3 m -> 15.9, NE pier tops 19.5 -> 19.1, NE yard levels
21.9 / 24.7 -> 21.5 / 24.3. The earlier 18.5 m body and 29.5 m grey top were photo guesses and are
wrong against LiDAR (it shows no level above 16.3 m outside the NE block).
Entrances (OSM nodes, ids not retrievable: Overpass blocked; positions from osm_paths.json via
osm_doors.py): ent_E (edge 10 jog), ent_E9 (edge 9 N end), ent_E1 (edge 1 N end), ent_bridge (level-1
node 7 m off edge 12, skywalk), ent_svc (service node, edge 1).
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
REFS = 0                         # committable photos in refs/ (none found)
LO_MERGE = {"cf_glass_green": "cf_glass_dark", "cf_mullion_black": "cf_metal_dark",
            "cf_metal_silver": "cf_precast_cream", "cf_roof_grey": "cf_metal_dark",
            "cf_concrete_grey": "cf_precast_cream"}

CREAM, GLASS, DARKG, MUL = "cf_precast_cream", "cf_glass_green", "cf_glass_dark", "cf_mullion_black"
MDARK, MSIL, ROOFG, CONC = "cf_metal_dark", "cf_metal_silver", "cf_roof_grey", "cf_concrete_grey"

# -------------------------------------------------------------------- BUILD ----
Z_B = 11.5                      # top of the beige precast body (photo proportions, [seen] hero/KartaView)
ROOF = 15.9                     # [lidar] 16.3 above datum, 7004 m2
Z_PIER = 19.1                   # [lidar] NE corner and HMRB-junction pier tops (19.3-19.5 above datum)
Z_SCREEN = 21.5                 # [lidar] 21.9 level, 362 m2: NE yard block
Z_MECH = 24.3                   # [lidar] 24.7 level, 226 m2: white penthouse with four fans
HEIGHT = Z_MECH
BEIGE = (0.80, 0.77, 0.73)      # cream precast tinted to the grey-tan beige in the photos
ZB = 0.05                       # entrance floor
WIN_ROWS = [(0.9, 3.1), (4.7, 6.9)]    # [seen KartaView] two window rows, green glass
LOUVRE = (7.6, 10.6)            # [seen KartaView] dark louvre band (interstitial intakes)
NE_EDGES = (10, 11, 12)         # NE block: beige to the roof, rib screen above (aerial, hero)
RECESS = 12                     # NNE face: deep recessed bays between piers [seen hero]

# P1 top level ring: OSM ring inset 2 m minus the atrium strip and the NE block (aerial), simplified.
GREY_RING = [(-95.5, -30.3), (-66.7, 29.2), (-75.3, 33.3), (-59.8, 65.5), (25.2, 26.5),
             (27.8, 21.4), (57.6, 33.1), (30.5, -17.5), (20.2, -13.1), (-8.2, -72.2)]
ATRIUM = [(-61.4, 66.8), (-57.1, 75.8), (19.7, 39.2), (38.3, 77.7), (47.3, 73.3), (24.4, 25.9)]  # [aerial]
NE_YARD = [(57.6, 33.1), (27.8, 21.4), (25.2, 26.5), (19.7, 39.2), (38.3, 77.7), (73.4, 60.9),
           (63.9, 41.3), (60.8, 34.9)]
MECH_BOX = (43.0, 36.5, 20.0, 12.0, -26.0)     # cx, cy, w, d, angle: 24.7 m level [lidar]
YARD_BOX = (47.0, 49.0, 22.0, 16.5, -26.0)     # 21.9 m level [lidar]
DUCT = [(-3.5, -34.6), (33.7, 20.2), (43.4, 26.1)]     # silver duct to the NE yard [aerial], 1.6 m
# OSM ring vertex -> (m along next edge, m along previous edge, top z). 12 (NE corner, UCalgary sign)
# and 13 (HMRB junction tower) [seen hero]; 11 jog [seen KartaView]; 0, 20, 15, 8 [inferred, plan stair cores].
PIERS = {0: (8.0, 14.0, Z_PIER), 20: (9.0, 9.0, Z_PIER), 15: (9.0, 9.0, Z_PIER),
         13: (9.0, 9.0, Z_PIER), 12: (9.0, 9.0, Z_PIER), 8: (9.0, 9.0, Z_PIER),
         11: (8.0, 2.0, Z_B + 0.5)}
BAY_PIERS = [6.0, 15.0, 24.0]   # edge 12 bay piers (5 m wide, 2.5 m proud) [seen hero]

# Entrances: key -> (edge, u0, u1). Positions snapped from OSM nodes; looks [inferred].
ENT = {"E": (10, 1.4, 5.7), "E9": (9, 53.0, 57.0), "E1": (1, 52.0, 56.0), "bridge": (12, 20.3, 23.7),
       "svc": (1, 12.6, 16.6)}
Z_BR = 4.4                      # level-1 skywalk floor [inferred]


def eye(w, u, out, du, z=1.7, tz=1.6):
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


_W = ak.walls(mk.ring(O["osm_footprint"]))
CAMERAS = {"ent_E": eye(_W[10], 3.55, 10.0, -3.0), "ent_E9": eye(_W[9], 55.0, 10.0, -3.0),
           "ent_E1": eye(_W[1], 54.0, 10.0, -3.0), "ent_bridge": eye(_W[12], 22.0, 14.0, -3.0, tz=3.5),
           "ent_svc": eye(_W[1], 14.6, 9.0, -3.0, tz=1.4)}
# View-only photos (not committable): vo_hero = UCalgary hero (NE corner from the road south of Parking
# Lot 6), vo_kv_e = KartaView 34613666 (E face N part), vo_top = Esri aerial.
VIEWS = {"vo_hero": (((116.0, 77.0, 1.6), (66.8, 68.3, 10.4), 22.0), (1500, 600)),
         "vo_kv_e": (((125.0, 15.0, 1.5), (79.7, 36.1, 4.1), 26.0), (1280, 720)),
         "vo_top": (((0.0, 0.0, 800.0), (0.0, 0.5, 0.0), 96.0), (1024, 1024))}


def unit(a, b):
    d = (b[0] - a[0], b[1] - a[1])
    n = math.hypot(*d)
    return (d[0] / n, d[1] / n)


def pier_zones(i, L, n):
    """u ranges of the piers standing on wall i (pier at vertex i, pier at vertex i+1)."""
    z = []
    if i in PIERS:
        z.append((0.0, PIERS[i][0] + 0.3))
    j = (i + 1) % n
    if j in PIERS:
        z.append((L - PIERS[j][1] - 0.3, L))
    return z


def segments(L, holes):
    """Wall pieces between entrance holes -> [(a, b)]."""
    out, a = [], 0.0
    for h0, h1 in sorted((h[0], h[1]) for h in holes):
        out.append((a, h0))
        a = h1
    return out + [(a, L)]


def facade(K, w, i, n, holes, ztop):
    zones = pier_zones(i, w.L, n)
    for a, b in segments(w.L, holes):
        cols = [(a + c0, a + c1) for c0, c1 in ak.spaced(b - a, 1.4, 3.0, 1.2)]
        cols = [c for c in cols if not any(c[1] > z0 - 0.3 and c[0] < z1 + 0.3 for z0, z1 in zones)]
        with K.tinted(BEIGE):
            ak.punched(K, w, 0, ztop, CREAM, ak.grid(cols, WIN_ROWS), GLASS, depth=0.2, mullion=0.7, sill=CONC, u0=a, u1=b)
        lo_a = max([z1 for z0, z1 in zones if z0 <= a + 0.1] + [a]) + 0.2
        lo_b = min([z0 for z0, z1 in zones if z1 >= b - 0.1] + [b]) - 0.2
        if lo_b - lo_a > 2:
            with K.tinted((0.5, 0.5, 0.52)):
                ak.band(K, w, *LOUVRE, 0.02, MDARK, lo_a, lo_b)
                for z in [LOUVRE[0] + 0.5 * k for k in range(6)]:      # louvre slats
                    ak.band(K, w, z, z + 0.3, 0.08, MDARK, lo_a, lo_b)
    for h in holes:                                         # wall over the entrance hole
        with K.tinted(BEIGE):
            w.quad(K, "lo", CREAM, h[0], h[1], h[2], ztop)


def recessed_face(K, w, holes):
    """NNE face: dark glazed bays between 5 m piers 2.5 m proud [seen hero]."""
    for a, b in segments(w.L, holes):
        ak.curtain(K, w, 0, ROOF, DARKG, MUL, a, b, mullion=1.5, transoms=[4.2, 8.4, 12.6])
    for h in holes:
        ak.curtain(K, w, h[2], ROOF, DARKG, MUL, h[0], h[1], mullion=1.7)
    with K.tinted(BEIGE):
        for u in BAY_PIERS:
            w.box(K, "lo", CREAM, u, u + 5.0, 0.0, ROOF, 0.0, 2.5)


def entrances(K, W):
    """OSM entrance nodes (ids unavailable); doors [inferred] storefronts, no entrance photo found.
    E: edge 10 jog (OSM nodes at both jog ends, vertices 10/11), main entrance: 2 leaves, canopy on
    two columns. E9: edge 9 N end, E1: edge 1 N end ({"door": "hinged"}): 2 leaves, flat canopy.
    bridge: level-1 node 7.2 m off edge 12 = skywalk to HMRB/Lot 6 [seen hero, aerial], placed in the
    bay between the NNE piers, glazed tube out 7 m. svc: service node (level 2): solid dark leaves."""
    kw = dict(z=ZB, doors=2, leaf=0.95, head=2.4, top=3.0, glass=GLASS, frame=MUL, wall=CONC, stone=CONC)
    _, u0, u1 = ENT["E"]
    ak.entrance(K, W[10], u0, u1, recess=0.35, canopy=dict(out=2.2, z=3.6, fascia=0.3, u=(0.9, 6.2),
                cols=[1.1, 6.0], mat=CREAM), **kw)
    _, u0, u1 = ENT["E9"]
    ak.entrance(K, W[9], u0, u1, recess=0.35, canopy=dict(out=1.8, z=3.5, fascia=0.25, mat=CREAM), **kw)
    _, u0, u1 = ENT["E1"]
    ak.entrance(K, W[1], u0, u1, recess=0.3, canopy=dict(out=1.8, z=3.5, fascia=0.25, mat=CREAM), **kw)
    _, u0, u1 = ENT["bridge"]
    ak.entrance(K, W[12], u0, u1, **{**kw, "z": Z_BR, "top": Z_BR + 2.9, "recess": 0.3})
    w = W[12]
    w.box(K, "md", CONC, u0, u1, Z_BR - 0.4, Z_BR - 0.02, 0.0, 7.0, bottom=CONC)     # skywalk floor
    w.box(K, "md", MDARK, u0 - 0.1, u1 + 0.1, Z_BR + 3.0, Z_BR + 3.4, 0.0, 7.1)      # roof
    for a, b in ((u0 - 0.1, u0), (u1, u1 + 0.1)):
        w.box(K, "md", DARKG, a, b, Z_BR, Z_BR + 3.0, 0.3, 7.0)
    for u in (u0 + 0.2, u1 - 0.5):
        w.box(K, "hi", MDARK, u, u + 0.3, ZB, Z_BR - 0.42, 6.4, 6.7)                # column pair
    _, u0, u1 = ENT["svc"]
    ak.entrance(K, W[1], u0, u1, **{**kw, "top": 2.5, "recess": 0.15, "glass": (MDARK, (0.7, 0.7, 0.72))})


def build():
    K = ak.Kit()
    fp = mk.ring(O["osm_footprint"])
    assert len(fp) == 22, len(fp)               # edge numbers in REFS.md assume the 22-edge ring
    n = len(fp)
    W = ak.walls(fp)
    holes = {}
    for key, (e, a, b) in ENT.items():
        top = Z_BR + 2.9 if key == "bridge" else (2.5 if key == "svc" else 3.0)
        holes.setdefault(e, []).append((a, b, top))
    for i, w in enumerate(W):
        if i == RECESS:
            recessed_face(K, w, holes.get(i, []))
        else:
            facade(K, w, i, n, holes.get(i, []), ROOF if i in NE_EDGES else Z_B)
    for i in NE_EDGES:                           # rib screen on the parapet line [seen hero, aerial]
        with K.tinted((0.85, 0.86, 0.88)):
            W[i].box(K, "lo", MSIL, 0.0, W[i].L, ROOF, Z_SCREEN, -0.3, 0.0)
            ak.piers(K, W[i], [0.45 + 0.9 * k for k in range(int(W[i].L / 0.9))], 0.15, ROOF + 0.1,
                     Z_SCREEN - 0.1, 0.1, MSIL, tag="hi")                       # ribs
    K.poly("lo", ROOFG, fp, Z_B)                 # ledge round the top level
    K.poly("lo", ROOFG, mk.ring(NE_YARD), ROOF)
    K.poly("lo", DARKG, mk.ring(ATRIUM), Z_B + 0.05)
    g = mk.ring(GREY_RING)
    with K.tinted((0.85, 0.86, 0.88)):
        ak.prism(K, g, Z_B, Z_B + 1.6, MSIL)     # light band at the base [seen KartaView]
    with K.tinted((0.5, 0.5, 0.53)):
        ak.prism(K, g, Z_B + 1.6, ROOF, MDARK, ROOFG)
    for (cx, cy, w_, d_, ang), z1 in ((MECH_BOX, Z_MECH), (YARD_BOX, Z_SCREEN)):
        with K.tinted((0.95, 0.95, 0.95)):
            ak.prism(K, mk.rect(cx, cy, w_, d_, ang), ROOF, z1, MSIL, ROOFG)
    cx, cy, w_, d_, ang = MECH_BOX               # four fans on the penthouse [seen hero]
    for k in range(4):
        du = (k - 1.5) * 4.6
        c = (cx + du * math.cos(math.radians(ang)), cy + du * math.sin(math.radians(ang)))
        ak.prism(K, mk.rect(c[0], c[1], 2.4, 2.4, ang), Z_MECH, Z_MECH + 0.9, MDARK, MDARK, tag="hi")
    for a, b in zip(DUCT, DUCT[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
        ak.prism(K, mk.rect(m[0], m[1], math.dist(a, b), 1.6, ang), ROOF, ROOF + 1.6, MSIL, MSIL, tag="hi")
    for i, (wb, wa, zt) in PIERS.items():        # stair-tower piers, 0.5 m proud of both faces
        v, a, b = fp[i], fp[i - 1], fp[(i + 1) % n]
        ua, ub = unit(v, a), unit(v, b)
        c = (v[0] + (wb / 2 - 0.5) * ub[0] + (wa / 2 - 0.5) * ua[0],
             v[1] + (wb / 2 - 0.5) * ub[1] + (wa / 2 - 0.5) * ua[1])
        ang = math.degrees(math.atan2(ub[1], ub[0]))
        with K.tinted(BEIGE):
            ak.prism(K, mk.rect(c[0], c[1], wb, wa, ang), 0.0, zt, CREAM, ROOFG)
    entrances(K, W)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Health Sciences Centre", storeys=3,
                  notes="LiDAR heights (roof 16.3 m above datum); two window rows + louvre band [seen]; "
                        "piers, NE yard [seen hero/aerial]; entrance looks [inferred]")


if __name__ == "__main__":
    main()
