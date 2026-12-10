"""EDC (Education Classroom Block) exterior on archkit (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/EDC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Sources and tags: refpack/REFS.md. Marks: [lidar] NRCan HRDEM 2020, [seen] photo, [plan] UCalgary
floor plans (data/EDC.json), [osm] OSM way/4973050 entrance nodes (osm_paths.json, node ids unknown:
Overpass blocked), [inferred] guess. z = 0 is the ground floor (LiDAR ground +0.1 m all round).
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
REFS = 1                         # committable reference photos in refs/
LO_MERGE = {"cf_brick_brown": "cf_glass_dark", "cf_sandstone": "cf_precast_cream",
            "cf_mullion_black": "cf_glass_dark", "cf_mullion_silver": "cf_glass_dark", "cf_glass_clear": "cf_glass_dark"}   # lo tier: 3 materials

CREAM, BRICK, GLASS, MULL, GRAVEL, STONE = ("cf_precast_cream", "cf_brick_brown", "cf_glass_dark",
                                            "cf_mullion_black", "cf_roof_gravel", "cf_sandstone")
BRASS = ("cf_mullion_silver", (0.85, 0.62, 0.25))   # brass-tone door frames [seen sv 2026-07 sv_N]

# Education Classroom Block: 3 storeys above grade on a recessed, colonnaded ground floor; cream
# precast upper box; one mechanical penthouse.
Z1 = 4.5                         # top of recessed ground floor = soffit of the upper box [inferred]
ZR = 13.4                        # main roof surface [lidar] 13.5 above datum, ground +0.1 (2472 m2)
PAR = 0.6                        # parapet [inferred], Esri shadow ratio vs penthouse (REFS.md)
TOP = ZR + PAR
ZP = 16.4                        # penthouse roof [lidar] 16.5 above datum (131 m2)
HEIGHT = ZP
# F04 outline matches the penthouse in the Esri image in size and angle; its vertex mean is ~2.9 m E
# of the roof box seen there, so the ring is recentred on (4.6, -31.6) (roof-box centre (4.4, -29.3)).
PH_CENTRE = (4.6, -31.6)
FIN = 3.0                        # precast pilaster spacing on the upper box [seen] vo drone + flickr
LINK_D = 8.0                     # link to the Education Tower, depth out of the NE face: outer face at the sv_N door (OSM (10.8, 22.3)) [seen sv 2026-07 sv_N] +-2 m
LINK_H = Z1 - 0.3                # link roof [inferred]
DOOR_SW = (-30.7, -6.6)          # OSM entrance, door=hinged, wheelchair=yes, level 0 [osm]
DOOR_LINK = (10.8, 22.3)         # OSM entrance, door=double, wheelchair=yes, level 0 [osm]; brass link door of sv_N [seen sv 2026-07]
# OSM (10.5, 11.6) (on the EDC face, inside the link) and (20.0, 16.8) (EDT yard) are not modelled
# separately; the SE side of the link has two door sets instead [seen sv 2026-07 sv_link_E].


def ring_of(level):
    return mk.ring(O["floors"][level]["polygons"][0]["exterior"])


def uo(w, pt):
    """(u, o) of pt in wall w."""
    d = (pt[0] - w.a[0], pt[1] - w.a[1])
    return d[0] * w.t[0] + d[1] * w.t[1], d[0] * w.n[0] + d[1] * w.n[1]


def locate(ws, pt):
    """(wall, u) of the wall whose plane is nearest to pt, among those pt projects onto."""
    c = [(abs(uo(w, pt)[1]), i) for i, w in enumerate(ws) if 0 < uo(w, pt)[0] < w.L]
    w = ws[min(c)[1]]
    return w, uo(w, pt)[0]


def geom():
    up, g = ring_of("02"), ring_of("01")
    ph = ring_of("04")
    cx, cy = sum(p[0] for p in ph) / len(ph), sum(p[1] for p in ph) / len(ph)
    ph = [(x - cx + PH_CENTRE[0], y - cy + PH_CENTRE[1]) for x, y in ph]
    uw = ak.walls(up)
    ne = next(w for w in uw if w.n[0] > 0.5 and w.n[1] > 0.2)
    u0, u1 = sorted(uo(ne, p)[0] for p in ((7.78, 6.51), (3.63, 18.94)))
    link = [ne.p(u0, 0.05, 0)[:2], ne.p(u0, LINK_D, 0)[:2], ne.p(u1, LINK_D, 0)[:2], ne.p(u1, 0.05, 0)[:2]]
    return up, g, ph, uw, link


UP, G, PH, UW, LINK = geom()
LW = ak.walls(LINK)[1]                                   # outer (NE) face of the link
LU = min(uo(LW, DOOR_LINK)[0], LW.L - 1.6)
SW_G, SW_U = locate(ak.walls(G), DOOR_SW)
SW_N = (-0.867, -0.497)
SE_G = ak.walls(G)[9]            # 4.8 m alcove in the SE face: glazed double door [seen sv 2026-07 sv_SEface], pos +-4 m
SV_G = ak.walls(G)[11]           # SE face east of the alcove: ramp + dark service door [seen sv 2026-07 sv_SEface]
SV = (3.6, 38.0, 2.5)            # Street View pano of sv_N [seen]
VIEWS = {"sv_N": ak.sv_cam(*SV, 155, 0, 80, (768, 346))}

CAMERAS = {}
# ref1 (Qyd aerial crop, 750 x 550): roof corners W, S, E (parapet top), soffit S, E, penthouse
# roof centre. Nearly affine view, so distance/lens is weakly determined; guess fixes it.
CAMERAS["ref1_aerial_qyd"] = (mk.fit_camera(
    [(-38.52, 7.53, TOP), (-3.32, -53.92, TOP), (33.5, -33.13, TOP), (-3.32, -53.92, Z1),
     (33.5, -33.13, Z1), (4.4, -29.3, ZP)],
    [(108, 155), (378, 388), (565, 318), (378, 425), (548, 358), (410, 272)],
    (750, 550), guess=((-100, -1500, 1200), (0, -15, 5), 300)), (750, 550))
# eye-level views of the two entrances: SW (main), 12 m out along the face normal; link, 11 m out
CAMERAS["ent_sw"] = (((DOOR_SW[0] + SW_N[0] * 12, DOOR_SW[1] + SW_N[1] * 12, 1.7),
                      (DOOR_SW[0], DOOR_SW[1], 1.6), 28.0), (1024, 640))
CAMERAS["ent_se"] = ((SE_G.p(SE_G.L / 2 + 1, 11, 1.7), SE_G.p(SE_G.L / 2, 0, 1.6), 24.0), (1024, 640))
CAMERAS["ent_link"] =((LW.p(LU + 3, 11, 1.7), LW.p(LU, 0, 1.6), 24.0), (1024, 640))


# -------------------------------------------------------------------- BUILD ----
def ground(K, w, hole=None, mat=BRICK):
    """Dark-brown solid ground storey with narrow slit windows [seen sv 2026-07 sv_SEface, sv_Eface];
    hole=(a, b, top) left empty for an entrance."""
    n = max(1, round(w.L / FIN))
    sl = [((k + 0.5) * w.L / n - 0.25, (k + 0.5) * w.L / n + 0.25, 1.0, Z1 - 0.9) for k in range(n)] if w.L > 4 else []
    if not hole:
        return ak.punched(K, w, 0, Z1, mat, sl, GLASS, depth=0.2)
    a, b, top = hole
    ak.punched(K, w, 0, Z1, mat, [o for o in sl if o[1] < a], GLASS, depth=0.2, u0=0, u1=a)
    ak.punched(K, w, 0, Z1, mat, [o for o in sl if o[0] > b], GLASS, depth=0.2, u0=b, u1=w.L)
    w.quad(K, "md", mat, a, b, top, Z1)
    w.quad(K, "lo_only", mat, a, b, top, Z1)


def storefront(K, w, u, width, top):
    """Main SW entrance (look [inferred]): hole `width` wide at u in the dark ground storey."""
    a, b = u - width / 2, u + width / 2
    ground(K, w, (a, b, top))
    ak.entrance(K, w, a, b, z=0.0, doors=2, leaf=0.95, head=2.4, top=top, recess=0.3, glass="cf_glass_clear",
                frame="cf_mullion_silver", wall=BRICK, stone=STONE)


def link_face(K, w, u, wide):
    """Link outer face: brass double door, dark fixed glass above, brick-tile piers, thin flat canopy,
    low black-framed glazing beside [seen sv 2026-07 sv_N]."""
    a, b = u - 1.2, u + 1.2
    for p0, p1 in ((a - 2.5, a), (b, b + 2.5)):                      # tile piers 2.5 m wide
        w.quad(K, "lo", BRICK, max(p0, 0), min(p1, w.L), 0, LINK_H)
    ak.curtain(K, w, 0, 2.6, GLASS, MULL, u0=0, u1=max(a - 2.5, 0), mullion=1.8)
    ak.curtain(K, w, 0, 2.6, GLASS, MULL, u0=min(b + 2.5, w.L), u1=w.L, mullion=1.8)
    for u0, u1 in ((0, max(a - 2.5, 0)), (min(b + 2.5, w.L), w.L)):
        if u1 > u0:
            w.quad(K, "lo", BRICK, u0, u1, 2.6, LINK_H)
    w.quad(K, "lo", BRICK, a, b, 3.0, LINK_H)
    ak.entrance(K, w, a, b, z=0.0, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3, glass="cf_glass_clear",
                frame=BRASS, wall=BRICK, stone=STONE, transom=(0.25, 0.25, 0.3),
                canopy=dict(out=1.2, z=3.3, thick=0.12, u=(a - 0.6, b + 0.6), mat=CREAM))


def link_side(K, w):
    """SE side of the link: two glass door sets flanking a wood-slat screen [seen sv 2026-07 sv_link_E]."""
    L = w.L
    d0, d1 = 0.35, L - 0.35 - 1.2
    for d in (d0, d1):
        ak.curtain(K, w, 3.0, LINK_H, GLASS, MULL, u0=d, u1=d + 1.2, mullion=1.8)
    w.quad(K, "lo", BRICK, 0, d0, 0, LINK_H)
    w.quad(K, "lo", BRICK, d1 + 1.2, L, 0, LINK_H)
    with K.tinted((0.6, 0.4, 0.2)):                                     # wood slats (tinted cream) between the doors
        w.quad(K, "lo", CREAM, d0 + 1.2, d1, 0, LINK_H)
    for d in (d0, d1):
        ak.entrance(K, w, d, d + 1.2, z=0.0, doors=1, leaf=0.9, head=2.4, top=3.0, recess=0.3,
                    glass="cf_glass_clear", frame=MULL, wall=BRICK, stone=STONE)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.86, 0.82, 0.72)        # tan/beige precast [seen sv 2026-07 sv_SEface, sv_N]
    K.tint[BRICK] = (0.55, 0.5, 0.45)         # dark recessed ground storey [seen sv 2026-07 sv_Eface]
    # ground floor: dark solid recess on the F01 outline [plan][seen sv sv_Eface, sv_SEface]
    for w in ak.walls(G):
        if w.L < 0.8:
            w.quad(K, "lo", BRICK, 0, w.L, 0, Z1)
        elif w.a == SW_G.a:
            storefront(K, w, SW_U, 3.2, 3.9)           # main entrance, look [inferred] (trees block sv_SW)
        elif w.a == SE_G.a:
            u = w.L / 2                                # glazed double door, silver frames, side lights [seen sv sv_SEface]
            ground(K, w, (u - 1.3, u + 1.3, 3.0))
            ak.entrance(K, w, u - 1.3, u + 1.3, z=0.0, doors=2, leaf=0.95, head=2.4, top=3.0, recess=0.3,
                        glass="cf_glass_clear", frame="cf_mullion_silver", wall=BRICK, stone=STONE)
        elif w.a == SV_G.a:
            # ramp with dark rail beside a dark service door [seen sv sv_SEface], position [inferred] +-3 m
            ground(K, w, (6.0, 7.4, 2.4))
            ak.entrance(K, w, 6.0, 7.4, z=0.0, doors=1, leaf=1.0, head=2.3, top=2.4, recess=0.3,
                        glass=MULL, frame=MULL, wall=BRICK, stone=STONE)
            K.face("md", STONE, [w.p(1.2, 0, 0.45), w.p(1.2, 1.5, 0.45), w.p(5.4, 1.5, 0.0), w.p(5.4, 0, 0.0)], (0, 0, 1))
            K.face("md", STONE, [w.p(1.2, 1.5, 0.45), w.p(1.2, 1.5, -0.3), w.p(5.4, 1.5, -0.3), w.p(5.4, 1.5, 0.0)], (*w.n, 0))
            ak.rod(K, "hi", MULL, w.p(1.2, 1.4, 1.35), w.p(5.4, 1.4, 0.9), 0.03)
            for uu in (1.2, 3.3, 5.4):
                h = 0.45 * (1 - (uu - 1.2) / 4.2)
                ak.rod(K, "hi", MULL, w.p(uu, 1.4, h - 0.1), w.p(uu, 1.4, h + 0.9), 0.03)
            # fieldstone retaining wall in front [seen sv sv_SEface], position [inferred]
            w.box(K, "md", STONE, 8.0, w.L - 0.5, 0, 1.0, 6.0, 6.8)
            w.box(K, "md", STONE, 8.0, 10.6, -1.0, 0, 6.0, 6.8)    # wall runs down to grade where the ground dips 0.9 m [lidar]
        else:
            ground(K, w)
    # upper box: cream precast, soffit, parapet, gravel roof
    K.poly("lo", BRICK, UP, Z1, up=False)
    for w in UW:
        n = round(w.L / FIN)
        step = w.L / n
        if w.n[0] < -0.5 and w.n[1] < -0.2:
            # SW face: groups of 4 tall slot windows (one per pilaster bay), a group every 6 bays [seen] vo flickr
            slots = [((k + j + 0.5) * step - 0.3, (k + j + 0.5) * step + 0.3, Z1 + 0.6, ZR - 0.6)
                     for k in range(2, n - 2, 6) for j in range(4)]
            ak.punched(K, w, Z1, TOP, CREAM, slots, GLASS, depth=0.2)
        elif w.n[0] > 0.2 and w.n[1] < -0.5:
            # SE face: groups of 3 narrow slit windows in the fin bays, 3 m bays [seen sv 2026-07 sv_SEface]
            slots = [((k + j + 0.5) * step - 0.2, (k + j + 0.5) * step + 0.2, Z1 + 0.8, ZR - 0.8)
                     for k in range(1, n - 2, 5) for j in range(3)]
            ak.punched(K, w, Z1, TOP, CREAM, slots, GLASS, depth=0.2)
        else:
            w.quad(K, "lo", CREAM, 0, w.L, Z1, TOP)     # NE face blank [seen] vo drone; SE, NW [inferred]
        ak.piers(K, w, [min(max(k * step, 0.2), w.L - 0.2) for k in range(n + 1)], 0.45, Z1, TOP - 0.1, 0.4, CREAM)   # deep fins [seen sv 2026-07 sv_Eface]
        # columns where the ground floor is recessed
        m = int(w.L // 7.0)
        for k in range(m + 1):
            u = 0.4 + k * (w.L - 0.8) / m
            if not ak.inside(w.p(u, -1.0, 0)[:2], G):
                w.box(K, "md", CREAM, u - 0.3, u + 0.3, 0, Z1 - 0.01, -0.7, -0.1)
    ak.parapet(K, UP, ZR, PAR, CREAM, CREAM, GRAVEL)
    # half of the ground-floor link to the Education Tower on the NE face; entrance on its outer face
    lw = ak.walls(LINK)
    link_side(K, lw[0])
    lw[2].quad(K, "lo", BRICK, 0, lw[2].L, 0, LINK_H)
    link_face(K, lw[1], LU, 3.0)
    K.poly("lo", GRAVEL, LINK, LINK_H)
    ak.prism(K, PH, ZR, ZP, CREAM, GRAVEL)              # white walls [seen] ref1 (cream, no lighter library material)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Education Classroom Block", storeys=3,
                  notes="LiDAR roof 13.4 / penthouse 16.4 above z0; F04 penthouse placed on the Esri roof box; "
                        "3 m pilasters; ground floor recess from F01; entrances: SW main (OSM door), NE link (OSM door, brass) + 2 on its SE side, SE alcove door, SE service door")


if __name__ == "__main__":
    main()
