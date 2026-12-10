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
VIEWS = {}
LO_MERGE = {"cf_concrete_grey": "cf_precast_cream", "cf_trim_white": "cf_precast_cream",
            "cf_mullion_black": "cf_glass_dark", "cf_mullion_silver": "cf_glass_dark", "cf_glass_clear": "cf_glass_dark"}   # lo tier: 3 materials

CREAM, CONC, GLASS, MULL, TRIM, GRAVEL = ("cf_precast_cream", "cf_concrete_grey", "cf_glass_dark",
                                                  "cf_mullion_black", "cf_trim_white", "cf_roof_gravel")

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
LINK_D = 4.0                     # ground-floor link to the Education Tower, depth out of the NE face [inferred]
LINK_H = Z1 - 0.3                # link roof [inferred]
DOOR_SW = (-30.7, -6.6)          # OSM entrance, door=hinged, wheelchair=yes, level 0 [osm]
DOOR_LINK = (10.5, 11.6)         # OSM entrance, door=double, wheelchair=limited, level 0 [osm]
# Two more OSM doors, (10.8, 22.3) and (20.0, 16.8), stand 8 and 14 m off the footprint in the
# Education Tower yard: EDT doors, not modelled here.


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
LU = uo(LW, DOOR_LINK)[0]
SW_G, SW_U = locate(ak.walls(G), DOOR_SW)
SW_N = (-0.867, -0.497)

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
CAMERAS["ent_link"] = ((LW.p(LU + 3, 11, 1.7), LW.p(LU, 0, 1.6), 24.0), (1024, 640))


# -------------------------------------------------------------------- BUILD ----
def storefront(K, w, u, width, top, h):
    """Curtain wall of w from z 0 to h with an entrance (hole `width` wide at u, opening to `top`)."""
    a, b = u - width / 2, u + width / 2
    ak.curtain(K, w, 0, h, GLASS, MULL, u0=0, u1=a, mullion=1.8)
    ak.curtain(K, w, 0, h, GLASS, MULL, u0=b, u1=w.L, mullion=1.8)
    ak.curtain(K, w, top, h, GLASS, MULL, u0=a, u1=b, mullion=1.8)
    ak.entrance(K, w, a, b, z=0.0, doors=2, leaf=0.95, head=2.4, top=top, recess=0.3, glass="cf_glass_clear",
                frame="cf_mullion_silver", wall=CONC, stone=CONC)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.93, 0.92, 0.88)
    # ground floor: dark glazing on the F01 outline [plan]; main (SW) entrance in its colonnaded recess
    for w in ak.walls(G):
        if w.L < 0.8:
            w.quad(K, "lo", GLASS, 0, w.L, 0, Z1)
        elif w is SW_G:
            storefront(K, w, SW_U, 3.2, 3.9, Z1)
        else:
            ak.curtain(K, w, 0, Z1, GLASS, MULL, mullion=1.8)
    # upper box: cream precast, soffit, parapet, gravel roof
    K.poly("lo", CONC, UP, Z1, up=False)
    for w in UW:
        n = round(w.L / FIN)
        step = w.L / n
        if w.n[0] < -0.5 and w.n[1] < -0.2:
            # SW face: groups of 4 tall slot windows (one per pilaster bay), a group every 6 bays [seen] vo flickr
            slots = [((k + j + 0.5) * step - 0.3, (k + j + 0.5) * step + 0.3, Z1 + 0.6, ZR - 0.6)
                     for k in range(2, n - 2, 6) for j in range(4)]
            ak.punched(K, w, Z1, TOP, CREAM, slots, GLASS, depth=0.2)
        else:
            w.quad(K, "lo", CREAM, 0, w.L, Z1, TOP)     # NE face blank [seen] vo drone; SE, NW [inferred]
        ak.piers(K, w, [min(max(k * step, 0.2), w.L - 0.2) for k in range(n + 1)], 0.4, Z1, TOP - 0.1, 0.3, CREAM)
        # columns where the ground floor is recessed
        m = int(w.L // 7.0)
        for k in range(m + 1):
            u = 0.4 + k * (w.L - 0.8) / m
            if not ak.inside(w.p(u, -1.0, 0)[:2], G):
                w.box(K, "md", CREAM, u - 0.3, u + 0.3, 0, Z1 - 0.01, -0.7, -0.1)
    ak.parapet(K, UP, ZR, PAR, CREAM, TRIM, GRAVEL)
    # half of the ground-floor link to the Education Tower on the NE face; entrance on its outer face
    lw = ak.walls(LINK)
    for i in (0, 2):
        ak.curtain(K, lw[i], 0, LINK_H, GLASS, MULL, mullion=1.8)
    storefront(K, lw[1], LU, 3.0, 3.6, LINK_H)
    K.poly("lo", GRAVEL, LINK, LINK_H)
    ak.prism(K, PH, ZR, ZP, CREAM, GRAVEL)              # white walls [seen] ref1 (cream, no lighter library material)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Education Classroom Block", storeys=3,
                  notes="LiDAR roof 13.4 / penthouse 16.4 above z0; F04 penthouse placed on the Esri roof box; "
                        "3 m pilasters; ground floor recess from F01; entrances: SW main (OSM door), NE link")


if __name__ == "__main__":
    main()
