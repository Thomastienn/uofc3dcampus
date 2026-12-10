"""KNB (Kinesiology Block B) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/KNB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: KNB.blend, KNB.glb (hi), KNB_md.glb, KNB_lo.glb, meta.json, renders/.

The plan is laid out on the building grid (u, v): u runs 29.7 deg CCW from east (towards the NE),
v towards the NW; `P` rotates it into the model frame. Rings are CCW in (u, v), so edge i of a
ring faces out on its right. Heights are NRCan LiDAR roof levels (refs/view_only/lidar_heights.txt);
refpack/REFS.md lists every source.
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
REFS = 2                         # committable reference photos in refs/ (both predate 2016, see REFS.md)
CAMERAS = {
    # guessed by hand: N wing from the N during the 2015 vertical expansion
    "ref1_badger_n": (((-60.0, 140.0, 1.6), (-5.0, 45.0, 8.0), 26.0), (768, 576)),
    # guessed: crop of a high oblique aerial from the SSE (pre-2015)
    "ref2_qyd_aerial_crop": (((484.0, -1196.0, 860.0), (54.0, -41.0, 5.0), 200.0), (840, 520)),
}
VIEWS = {                        # view-only Street View screenshots (refs/view_only/), ak.sv_cam from the pano URLs
    "sv_nwing_door": ak.sv_cam(-3.82, 74.49, 2.6, 195, -3, 30, (768, 321)),    # main entrance, pano HWfn1Tiv, Jun 2024
    "sv_se_door376": ak.sv_cam(76.11, -11.61, 2.4, 282, 0, 30, (768, 321)),   # door 376, trekker May 2014
    "sv_n_sw": ak.sv_cam(-3.82, 74.49, 4.3, 200, 10, 90, (768, 480)),        # Google car, Jun 2024
    "sv_n_ne": ak.sv_cam(-3.82, 74.49, 4.3, 120, 15, 90, (768, 480)),
    "sv_se_2014": ak.sv_cam(76.11, -11.61, 2.4, 270, 10, 90, (768, 480)),    # Google trekker, May 2014
    "sv_ne_wing": ak.sv_cam(59.97, 28.54, 2.5, 295, 18, 80, (768, 480)),     # UC Geospatial sphere, Jul 2026
    "sv_nwhall": ak.sv_cam(-39.56, 39.52, 1.9, 140, 8, 55, (768, 480)),     # UC Geospatial sphere, Jul 2026 (heading unreliable)
    "vo_top": (((-5.0, -12.5, 700.0), (-5.0, -12.49, 0.0), 132.0), (768, 768)),   # vs refs/view_only/sat_z20.jpg
}
LO_MERGE = {"cf_mullion_silver": "cf_precast_cream", "cf_metal_white": "cf_precast_cream",
            "cf_metal_dark": "cf_glass_dark", "cf_glass_skylight": "cf_glass_dark",
            "cf_rooftop_mech": "cf_roof_white"}

CREAM, GLASS, MULL, ROOF = "cf_precast_cream", "cf_glass_dark", "cf_mullion_silver", "cf_roof_white"
RIB, MECH, METAL, SKY = "cf_metal_dark", "cf_rooftop_mech", "cf_metal_white", "cf_glass_skylight"
HALL_TINT = (0.96, 0.97, 1.0)    # the gym hall's precast reads greyer than the N wing's
PAVERS = (0.8, 0.8, 0.78)     # paver-ballasted roofs (Esri) vs the white N wing membrane
WHITE = (1.0, 1.0, 1.0)
BLUE = (0.25, 0.45, 0.8)         # round steel columns under the N wing overhang (Street View)

# -------------------------------------------------------------------- BUILD ----
AXIS = 29.7
N_BANDS = [(1.0, 3.6), (5.2, 6.7), (10.6, 12.1), (15.0, 16.5)]   # N wing ribbons per 4.4 m storey [seen]
TWO_BANDS = [(0.9, 2.5), (5.4, 6.9)]                             # 2-storey blocks [seen 2014]


def P(p):
    return ak.rotate([p], AXIS)[0]


def ccw(xy):
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(xy, xy[1:] + xy[:1]))
    return xy if area > 0 else xy[::-1]


def R(pts):
    """uv ring -> CCW model-frame ring."""
    return ccw(ak.rotate(pts, AXIS))


def W(a, b):
    return ak.Wall(P(a), P(b))


# Entrances [osm]: the two "376 Collegiate Blvd" nodes are the SE-section door 376 (uv 59,-30.3) and the E-block
# court door (uv 58.6,-21.1) [seen sv 2014 / sv 2026]; the N wing NW front door is [seen sv 2024], the N wing NE-end door
# [seen sv 2026]. The hall NW face has NO doors [seen sv 2026]: blank grey precast. Door = (u0, u1, doors, leaf, head, top).
BRONZE = ("cf_mullion_silver", (0.28, 0.19, 0.12))      # door 376 frames [seen sv 2014]
DARK = ("cf_mullion_silver", (0.14, 0.14, 0.16))        # dark-anodised frames elsewhere [seen sv 2024/2026]
D_NWING = (19.0, 21.0, 2, 0.9, 2.2, 2.6)                # N wing front, s along edge 10 [seen sv 2024]
D_NEEND = (1.5, 3.1, 1, 0.95, 2.2, 2.6)                 # N wing NE end, edge 1 of the F03 ring [seen sv 2026]
D_COURT = (2.5, 5.5, 2, 1.0, 2.4, 3.0)                  # E-block court, edge 1 of the 1-storey ring [seen sv 2026]
D_376 = (26.2, 28.4, 2, 1.0, 2.3, 2.55)                 # SE section NE face, edge 1 [seen sv 2014]
_ENTS = {"nwing": (((28.3, 53.5), (-4.8, 53.5)), D_NWING), "ne_end": (((51.7, 27.9), (51.7, 39.8)), D_NEEND),
         "court": (((49, -21), (49, 7.6)), D_COURT), "d376": (((52.2, -57.6), (52.2, -21)), D_376)}
for _n, (_e, _d) in _ENTS.items():
    _w = W(*_e)
    _c = (_d[0] + _d[1]) / 2
    CAMERAS[f"ent_{_n}"] = ((_w.p(_c + 3.0, 11.0, 1.7), _w.p(_c, 0, 1.6), 24.0), (1024, 640))


def recess(K, w, ua, ub, zr, d, col=6.0, pier=0.6, door=None, frame=DARK):
    """Ground storey glazed `d` m behind the wall plane under the floor above: corner piers,
    returns, soffit, glass (lo), mullions (md) and columns (hi). `door`: ak.entrance in the glass plane."""
    a, b = ua + pier, ub - pier
    w.quad(K, "lo", CREAM, ua, a, 0, zr)
    w.quad(K, "lo", CREAM, b, ub, 0, zr)
    t = (*w.t, 0)
    K.face("lo", CREAM, [w.p(a, 0, 0), w.p(a, -d, 0), w.p(a, -d, zr), w.p(a, 0, zr)], t)
    K.face("lo", CREAM, [w.p(b, 0, 0), w.p(b, -d, 0), w.p(b, -d, zr), w.p(b, 0, zr)], tuple(-c for c in t))
    K.face("lo", CREAM, [w.p(a, 0, zr), w.p(b, 0, zr), w.p(b, -d, zr), w.p(a, -d, zr)], (0, 0, -1))
    g0, g1 = (door[0], door[1]) if door else (b, b)                  # door hole in the glass plane
    for x0, x1 in ((a, g0), (g1, b)):
        if x1 - x0 > 0.01:
            w.quad(K, "lo", GLASS, x0, x1, 0, zr, o=-d)
    if door:
        top = door[5]
        if top < zr:
            w.quad(K, "lo", GLASS, g0, g1, top, zr, o=-d)
        ws = ak.Wall(w.p(0, -d, 0)[:2], w.p(w.L, -d, 0)[:2])         # the glass plane as a wall
        ak.entrance(K, ws, g0, g1, doors=door[2], leaf=door[3], head=door[4], top=top, recess=0.15, glass=GLASS,
                    frame=frame, wall=CREAM, stone=CREAM, opener=(g1 + 0.35, 0.9) if door[2] == 2 and zr > 4 else None)
    n = max(1, round((b - a) / 1.8))
    for i in range(1, n):
        u = a + i * (b - a) / n
        if not (g0 - 0.1 < u < g1 + 0.1):
            w.box(K, "md", MULL, u - 0.03, u + 0.03, 0, zr, -d, -d + 0.06)
    for x0, x1 in ((a, g0), (g1, b)):
        if x1 - x0 > 0.01:
            w.box(K, "md", MULL, x0, x1, 2.6, 2.66, -d, -d + 0.05)
    with K.tinted(BLUE):
        for u0, u1 in ak.spaced(b - a, 0.36, col, 1.5):
            if not (a + u0 < g1 and a + u1 > g0):
                w.box(K, "hi", METAL, a + u0, a + u1, 0, zr, -d * 0.6 - 0.18, -d * 0.6 + 0.18, back=True)


def ribbons(K, w, ua, ub, z0, z1, bands, margin=0.8):
    """Precast wall with recessed strip windows (only the bands that fit between z0 and z1)."""
    ops = [(ua + margin, ub - margin, a, b) for a, b in bands if a > z0 + 0.3 and b < z1 - 0.3]
    ak.punched(K, w, z0, z1, CREAM, ops, GLASS, depth=0.15, mullion=1.5, frame=MULL, sill=MULL,
               u0=ua, u1=ub)


def hallwall(K, w, ua, ub, z0, z1):
    """Blank light-grey precast [seen sv_hall_nw 2026: no doors] with panel-joint pilasters every 9 m [inferred]."""
    with K.tinted(HALL_TINT):
        w.quad(K, "lo", CREAM, ua, ub, z0, z1)
        us = [ua + 4.5 + 9.0 * i for i in range(max(0, int((ub - ua - 6.5) // 9.0) + 1))]
        ak.piers(K, w, us, 0.5, z0, z1 - 0.15, 0.1, CREAM)


def face(K, a, b, spans, top):
    """Facade on the uv edge a -> b: spans (u0, u1, z0, kind[, door]), u in metres along the edge."""
    w = W(a, b)
    for ua, ub, z0, kind, *dr in spans:
        door = dr[0] if dr else None
        ub = w.L if ub is None else ub
        if kind == "plain":
            w.quad(K, "lo", CREAM, ua, ub, z0, top)
        elif kind == "hall":
            hallwall(K, w, ua, ub, z0, top)
        elif kind == "n":                       # N wing: ribbon storeys, glazed ground storey
            ribbons(K, w, ua, ub, z0, top, N_BANDS)
        elif kind == "nrec":                    # N wing NW front: ground storey recessed behind columns
            recess(K, w, ua, ub, 4.3, 1.8, door=door)
            ribbons(K, w, ua, ub, 4.3, top, N_BANDS)
        elif kind == "d376":                    # recessed bronze glazed pair, flush threshold, no canopy
            ribbons(K, w, ua, ub, 2.55, top, TWO_BANDS)
            ak.entrance(K, w, ua, ub, doors=door[2], leaf=door[3], head=door[4], top=door[5], recess=0.3,
                        glass=GLASS, frame=BRONZE, wall=CREAM, stone=CREAM)
        elif kind == "two":
            ribbons(K, w, ua, ub, z0, top, TWO_BANDS)
            if z0 == 0:
                with K.tinted((0.75, 0.74, 0.72)):          # exposed-aggregate plinth [seen 2014]
                    ak.band(K, w, 0.0, 0.75, 0.04, CREAM, ua, ub)
        elif kind == "low":                     # 1-storey block: precast fascia over recessed glazing
            recess(K, w, ua, ub, 3.0, 1.5, col=7.0, door=door)
            w.quad(K, "lo", CREAM, ua, ub, 3.0, top)
            ak.band(K, w, 3.0, 3.25, 0.05, CREAM, ua, ub)


def mass(K, ring, roof_z, par, edges, roof_tint=PAVERS):
    """Facades (edges: {edge index: spans}), parapet and roof on a uv ring."""
    for i, spans in edges.items():
        face(K, ring[i], ring[(i + 1) % len(ring)], spans, roof_z + par)
    with K.tinted(roof_tint):
        ak.parapet(K, R(ring), roof_z, par, CREAM, CREAM, ROOF, t=0.3)


def slope(K, u0, u1):
    """Gym hall NW face: dark ribbed metal curving back from the 3.6 m base wall to the 11.7 m roof."""
    prof = [(24.3, 3.6), (24.1, 6.5), (23.3, 9.0), (21.8, 10.9), (19.5, 11.7)]      # (v, z) [seen, lidar]
    up = (*P((0, 1)), 1)
    for (va, za), (vb, zb) in zip(prof, prof[1:]):
        K.face("lo", RIB, [(*P((u1, va)), za), (*P((u0, va)), za), (*P((u0, vb)), zb), (*P((u1, vb)), zb)], up)
        n = max(1, round(((va - vb) ** 2 + (zb - za) ** 2) ** 0.5 / 0.45))
        L = ((va - vb) ** 2 + (zb - za) ** 2) ** 0.5
        nv, nz = (zb - za) / L * 0.06, (va - vb) / L * 0.06                        # outward normal x 6 cm
        for i in range(n):                     # horizontal ribs: 6 cm fins (the library ribs run vertically)
            v, z = va + (vb - va) * i / n, za + (zb - za) * i / n
            K.face("hi", RIB, [(*P((u0, v)), z), (*P((u1, v)), z), (*P((u1, v + nv)), z + nz), (*P((u0, v + nv)), z + nz)],
                   (*P((0, va - vb)), -(zb - za)))
    with K.tinted(HALL_TINT):
        for u, s in ((u0, -1), (u1, 1)):       # end caps
            K.face("lo", CREAM, [(*P((u, v)), z) for v, z in [(19.5, 0.0), (24.3, 0.0)] + prof], (*P((s, 0)), 0))
    w = W((u1, 24.3), (u0, 24.3))
    hallwall(K, w, 0, w.L, 0, 3.6)
    ak.band(K, w, 3.55, 3.8, 0.12, METAL, 0, w.L)                                  # gutter


def tower(K, uc):
    """Cream precast tower at the NW end of a roof monitor; glazed half-round vestibule at its foot."""
    ring = [(uc - 3.4, 19.5), (uc + 3.4, 19.5), (uc + 3.4, 26.3), (uc - 3.4, 26.3)]
    mass(K, ring, 16.0, 0.4, {0: [(0, None, 11.7, "plain")], 1: [(0, None, 0, "plain")],
                              2: [(0, None, 0, "plain")], 3: [(0, None, 0, "plain")]})
    ak.skylight(K, R([(uc - 2, 21), (uc + 2, 21), (uc + 2, 25), (uc - 2, 25)]), 16.0, 0.3, SKY, METAL, rise=1.0)
    vest = ccw(ak.half_round(P((uc, 26.3)), 2.3, 0.5, AXIS + 90, 6))
    ak.prism(K, vest, 0, 3.0, GLASS, CREAM)
    with K.tinted(BLUE):                       # blue-steel framed [seen sv_hall_nw 2026]
        for a, b in zip(vest, vest[1:]):
            wl = ak.Wall(a, b)
            wl.box(K, "hi", METAL, 0, wl.L, 2.85, 3.0, 0, 0.08)


def monitor(K, uc):
    """Roof monitor across the gym hall (LiDAR 14.9 m), pyramid skylight at its SE end."""
    ring = [(uc - 3.0, -40.0), (uc + 3.0, -40.0), (uc + 3.0, 19.5), (uc - 3.0, 19.5)]
    with K.tinted(HALL_TINT):
        mass(K, ring, 14.9, 0.4, {0: [(0, None, 11.7, "plain")], 1: [(0, None, 11.7, "plain")],
                                  3: [(0, None, 11.7, "plain")]}, roof_tint=(0.95, 0.95, 0.95))
    ak.skylight(K, R([(uc - 2, -39), (uc + 2, -39), (uc + 2, -35), (uc - 2, -35)]), 14.9, 0.3, SKY, METAL, rise=1.0)


def rect(u0, v0, u1, v1):
    return R([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.88, 0.88, 0.9)

    # gym hall: blank precast SW/SE, curved ribbed NW face; roof 11.7 [lidar]
    hall = [(-85, -42), (13.2, -42), (13.2, 19.5), (-70.7, 19.5), (-70.7, 18), (-85, 18)]
    mass(K, hall, 11.7, 0.5, {0: [(0, 13, 0, "hall"), (13, 78, 7.9, "hall"), (78, None, 4.7, "hall")],
                              1: [(0, 21, 8.8, "hall"), (21, 50.9, 4.7, "hall")],
                              2: [(0, 14.2, 9.0, "plain"), (14.2, None, 11.7, "plain")],
                              3: [(0, None, 0, "hall")], 4: [(0, None, 0, "hall")], 5: [(0, None, 0, "hall")]})
    slope(K, -70.7, -1.0)
    for uc in (-53.5, -18.0):
        tower(K, uc)
        monitor(K, uc)
    ak.prism(K, rect(-2.0, -16, 2.5, 1), 11.7, 12.1, METAL, None, tag="hi")        # hip skylight [sat, lidar]
    ak.pitched(K, ccw(ak.rotate([(-2.0, -16), (-2.0, 1), (2.5, 1), (2.5, -16)], AXIS)), 12.1, 1.8, SKY,
               hip=True, tag="hi")
    for u, v in ((3, -33), (6, -31), (9, -36), (11, -32)):                           # small units [sat]
        ak.prism(K, rect(u, v, u + 1.6, v + 1.2), 11.7, 12.7, MECH, MECH, tag="hi")

    # link strip between the hall and the N wing (9.0) and the 1-storey court block (4.8)
    mass(K, [(-1, 19.5), (13.2, 19.5), (13.2, 24.4), (-1, 24.4)], 9.0, 0.4,
         {2: [(0, None, 4.8, "two")], 3: [(0, None, 0, "plain")]})
    mass(K, [(-1, 24.4), (13.2, 24.4), (13.2, 38.8), (-4.8, 38.8), (-4.8, 33.2), (-1, 33.2)], 4.8, 0.4,
         {3: [(0, None, 0, "low")], 4: [(0, None, 0, "low")], 5: [(0, None, 0, "low")]})

    # N wing: 3 storeys (13.3) with the 2016 4th-storey blocks (17.7) [lidar, plan F03/F04]
    nw = [(13.2, 27.9), (51.7, 27.9), (51.7, 39.8), (48.6, 39.8), (48.6, 46.3), (46.9, 48.3), (44, 48.7),
          (36.4, 48.7), (36.4, 33), (28.3, 33), (28.3, 53.5), (-4.8, 53.5), (-4.8, 38.8), (13.2, 38.8)]
    mass(K, nw, 13.3, 0.6, {1: [(0, None, 0, "nrec", D_NEEND)], 2: [(0, None, 0, "plain")], 3: [(0, None, 0, "n")],
                            4: [(0, None, 0, "plain")], 5: [(0, None, 0, "plain")],
                            10: [(0, None, 0, "nrec", D_NWING)], 11: [(0, None, 0, "n")],
                            12: [(0, None, 4.8, "n")], 13: [(0, None, 4.8, "n")]}, roof_tint=WHITE)
    e = [(13.2, 8.9), (51.7, 8.9), (51.7, 27.9), (13.2, 27.9)]
    mass(K, e, 17.7, 0.6, {0: [(0, None, 4.7, "n")], 1: [(0, None, 4.7, "n")], 2: [(0, None, 13.3, "n")],
                           3: [(0, 3.5, 4.8, "n"), (3.5, 8.4, 9.0, "n"), (8.4, None, 11.7, "n")]},
         roof_tint=WHITE)
    ne = [(28.3, 33), (36.4, 33), (36.4, 48.7), (44, 48.7), (44, 53.5), (28.3, 53.5)]
    mass(K, ne, 17.7, 0.6, {0: [(0, None, 13.3, "n")], 1: [(0, None, 13.3, "n")],
                            2: [(0, None, 13.3, "plain")], 3: [(0, None, 0, "plain")],
                            4: [(0, 5.7, 0, "plain"), (5.7, None, 0, "nrec")], 5: [(0, None, 13.3, "n")]},
         roof_tint=WHITE)
    for u, v in ((10, 47.5), (0, 45.5)):                                             # pyramid skylights [sat]
        ak.skylight(K, rect(u - 1.5, v - 1.5, u + 1.5, v + 1.5), 13.3, 0.3, SKY, METAL, rise=0.8)
    ak.prism(K, rect(30, 40, 35, 45), 17.7, 19.2, MECH, MECH, tag="hi")
    pv = [(32, 12), (46, 12), (46, 19), (32, 19)]                                   # raised PV array [sat, lidar]
    with K.tinted((0.7, 0.85, 1.0)):
        K.face("hi", GLASS, [(*P(pv[0]), 18.6), (*P(pv[1]), 18.6), (*P(pv[2]), 19.6), (*P(pv[3]), 19.6)], (0, 0, 1))
    for u in (33, 39, 45):
        for v in (12.5, 18.5):
            ak.prism(K, rect(u, v, u + 0.2, v + 0.2), 17.7, 18.6 + (v - 12) / 7.0, METAL, None, tag="hi")

    # 1-storey block E of the hall (4.7) and the 2-storey SE section (8.8) with its hip skylight
    low = [(13.2, -21), (49, -21), (49, 7.6), (55.3, 7.6), (55.3, 27.9), (51.7, 27.9), (51.7, 8.9), (13.2, 8.9)]
    mass(K, low, 4.7, 0.4, {1: [(0, None, 0, "low", D_COURT)], 2: [(0, None, 0, "low")], 3: [(0, None, 0, "low")],
                            4: [(0, None, 0, "low")]})
    se = [(13.2, -57.6), (52.2, -57.6), (52.2, -21), (13.2, -21)]
    with K.tinted((0.97, 0.94, 0.9)):           # SE section reads grey-brown [seen sv_se 2014]
        mass(K, se, 8.8, 0.5, {0: [(0, 16.9, 0, "plain"), (16.9, None, 0, "two")],
                               1: [(0, D_376[0], 0, "two"), (D_376[0], D_376[1], 0, "d376", D_376), (D_376[1], None, 0, "two")],
                               2: [(0, 3.2, 0, "two"), (3.2, None, 4.7, "two")], 3: [(21, None, 4.7, "two")]})
    ak.prism(K, rect(21, -46, 37, -35), 8.8, 9.2, METAL, None, tag="hi")
    ak.pitched(K, rect(21, -46, 37, -35), 9.2, 2.9, SKY, hip=True, tag="hi")

    # S strip (4.7) and S lobe (7.9) against KNA; its 11.6 m stair/plant box [lidar]
    mass(K, [(-7, -57.6), (13.2, -57.6), (13.2, -42), (-7, -42)], 4.7, 0.4, {0: [(0, None, 0, "plain")]})
    lobe = [(-72, -71.7), (-7, -71.7), (-7, -42), (-72, -42)]
    mass(K, lobe, 7.9, 0.5, {0: [(0, None, 0, "plain")], 1: [(0, 14.1, 0, "plain"), (14.1, None, 4.7, "two")],
                             3: [(0, None, 0, "two")]})
    mass(K, [(-58, -62), (-50, -62), (-50, -42), (-58, -42)], 11.6, 0.4,
         {0: [(0, None, 7.9, "plain")], 1: [(0, None, 7.9, "plain")], 3: [(0, None, 7.9, "plain")]})
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, bearing=300.0), (640, 480)), **CAMERAS}     # the NW side carries the character
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Kinesiology Block B", storeys=4,
                  notes="Gym hall with two roof monitors and a curved ribbed NW face; N wing 3 storeys "
                        "plus 2016 4th-storey blocks. Shares its SE walls with KNA.")


if __name__ == "__main__":
    main()
