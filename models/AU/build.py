"""AU: Aurora Hall (UCalgary residence, 9 levels) on the archkit pipeline. Sources: refpack/REFS.md.

Three-pointed pinwheel (OSM way/392876765), every side the same: long face A (red tip zone with ribbon
windows on red ledges, then grey panels with punched windows), a stair bay with red-framed glazing
(end of A, notch, start of C), a short grey face C and a red tip face D. The east tip stands on columns
over the main entrance [seen]. The other two sides are rotated copies [inferred]. Entrance: no OSM
entrance node lies on the footprint (nearest, node 5740242630 "exit", is 9.9 m off the west face);
look of the east entrance [seen sv 2026-08] (Street View, refs/view_only); position along the tip [inferred] from the covered tip seen in the UCalgary photos.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/AU/build.py")["main"]()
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
REFS = 0                         # no free-licence photo exists: refs/view_only only
GREY, RED, GLASS, CLEAR, CONC, MUL, MECH, GRAVEL = ("cf_metal_silver", "cf_metal_white", "cf_glass_blue", "cf_glass_clear",
                                                     "cf_concrete_grey", "cf_mullion_silver", "cf_rooftop_mech", "cf_roof_gravel")
LO_MERGE = {CLEAR: GLASS, CONC: GREY, GRAVEL: GREY, MECH: GREY, MUL: GREY}      # lo tier: 3 materials

# Corner vertices of the OSM ring (raw ring has collinear extras at 1, 11, 12, 16, 17, 18) [osm]
CORNERS = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15]
# Per pinwheel side, ring-wall indices: long face A, notch walls, short face C, red tip face D
SIDES = [(0, [1], 2, 3), (4, [5, 6], 7, 8), (9, [10], 11, 12)]
EAST = 1                         # side whose C and D (and the next side's first 18 m) stand over the entrance

L2 = 3.2                         # level 2 floor [lidar split: DSM roof 26.8, fitted ref camera]
STOREY = 2.95                    # 8 upper storeys (9 levels, osm)
ROOF = L2 + 8 * STOREY           # 26.8
TOP = ROOF + 0.4                 # parapet
GLASS_TOP = 28.4                 # stair glazing stands above the parapet [seen]
SOFFIT = 3.0                     # east tip stands on columns over the entrance [seen]
SKIRT = -0.76                    # wall foot, 0.3 m under the lowest viewer ground along the ring
A_RED = 10.2                     # length of the red zone at the start of A [fit]
A_GLASS = 2.7                    # stair glazing: end of A, the notch, start of C [fit]
C_GLASS = 4.4
A_COLS = [11.3, 14.1, 16.8, 19.5, 22.3, 25.1, 28.0, 31.0, 34.2]      # punched window centres on A [fit]
ENT = (4.2, 17.5)                # entrance hole on the back wall of the covered tip: red wall u 0..4.2 (south), one door pair + storefront to the north end [seen sv 2026-08]
COLUMNS = [(21.6, -3.2), (27.2, -0.4), (31.9, 1.8), (26.5, 3.2), (21.0, 4.6)]     # [seen sv 2026-08] round r 0.3; count/positions [inferred]

CAMERAS = {}                     # name -> ((loc, target, lens), (w, h)); committable photos
CAMERAS["ent_east"] = (((25.5, 1.2, 1.7), (17.5, -4.0, 1.6), 20.0), (1024, 640))
# Street View pano (51.074978,-114.1337429) 80y 270h 90t (URL heading is unreliable: rendered at 252 from (30, 3.8) to centre the doors), in the model frame; view-only render [seen sv 2026-08]
VIEWS = {"sv_ent_east": ak.sv_cam(30.0, 3.8, 1.8, 252, 0, 80, (1280, 577))}


def level(k):
    return L2 + k * STOREY


def win(k, u, w=1.2):
    return (u - w / 2, u + w / 2, level(k) + 0.85, level(k) + 2.3)


def ribbon_win(k, u0, u1):
    return (u0, u1, level(k) + 0.95, level(k) + 2.4)


def patch(K, w, mat, u0, u1, z0, z1, ops=()):
    """Cladding patch u0..u1 x z0..z1 with the openings fully inside it."""
    if u1 - u0 < 0.05 or z1 - z0 < 0.05:
        return
    ins = [o for o in ops if o[0] >= u0 - 1e-6 and o[1] <= u1 + 1e-6 and o[2] >= z0 - 1e-6 and o[3] <= z1 + 1e-6]
    if ins:
        ak.punched(K, w, z0, z1, mat, ins, GLASS, depth=0.12, mullion=1.3, frame=MUL, u0=u0, u1=u1, mtag="hi")
    else:
        w.quad(K, "lo", mat, u0, u1, z0, z1)


def shelf(K, w, u0, u1, z0, z1, depth=0.35):
    """Red box standing out under a ribbon window [seen]."""
    w.box(K, "hi", RED, u0, u1, z0, z1, 0.0, depth)


def glazing(K, w, u0, u1, foot):
    """Stair bay: tall glazing with red frame lines [seen]."""
    ak.curtain(K, w, foot, GLASS_TOP, CLEAR, RED, u0, u1, mullion=1.5,
               transoms=[level(k) for k in range(9)] + [GLASS_TOP - 0.15], bar=(0.16, 0.07))


def face_a(K, w, cut=0.0):
    """Long face. cut: first metres stand over the open entrance (grey from SOFFIT, no ground floor)."""
    L, end = w.L, w.L - A_GLASS
    ops = [win(k, u) for k in range(8) for u in A_COLS if u - 0.6 >= cut] + [win(k, 7.2) for k in range(8)]
    ops += [ribbon_win(k, 1.1, 5.0) for k in range(7)]
    ops += [(max(cut, A_RED) + 0.9, end - 0.6, 1.1, 2.3)]          # ground-floor ribbon strip [seen sv 2026-07]
    if cut:
        patch(K, w, GREY, 0, cut, SOFFIT, L2)
    patch(K, w, RED, cut, end, SKIRT, L2, ops)
    patch(K, w, RED, 0, A_RED, L2, level(7), ops)
    patch(K, w, GREY, 0, A_RED, level(7), TOP, ops)
    patch(K, w, GREY, A_RED, end, L2, TOP, ops)
    for k in range(7):
        shelf(K, w, 0.7, 5.6, level(k) + 0.25, level(k) + 0.9)
    glazing(K, w, end, L, SKIRT)


def face_c(K, w, foot):
    patch(K, w, GREY, C_GLASS, w.L, foot, TOP, [win(7, (C_GLASS + w.L) / 2)])
    glazing(K, w, 0, C_GLASS, SKIRT)


def face_d(K, w, foot):
    """Red tip face: grey level 2 band and top storey, small windows, ribbon windows at the tip."""
    L = w.L
    ops = [win(k, 2.2) for k in range(8)] + [win(k, 8.2) for k in (2, 4, 6, 7)]
    ops += [ribbon_win(k, 9.6, L - 0.5) for k in range(1, 8)]
    if foot < L2 - 1:
        patch(K, w, RED, 0, L, foot, L2)
    patch(K, w, GREY, 0, L, L2 if foot < L2 - 1 else foot, level(1), ops)
    patch(K, w, GREY, 0, 1.0, level(1), TOP)
    patch(K, w, RED, 1.0, L, level(1), level(7), ops)
    patch(K, w, GREY, 1.0, L, level(7), TOP, ops)
    for k in range(1, 7):
        shelf(K, w, 9.3, L - 0.05, level(k) + 0.25, level(k) + 0.9)


def along(a, b, d):
    L = math.dist(a, b)
    return a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L


def build():
    K = ak.Kit()
    K.tint[RED] = (0.70, 0.05, 0.09)                         # red panels: the white metal darkened to Aurora red
    K.tint[GREY] = (0.88, 0.89, 0.92)
    raw = [tuple(p) for p in O["osm_footprint"]]
    ring = mk.ring([raw[i] for i in CORNERS])                # 13 corners, CCW, same order as CORNERS
    w = ak.walls(ring)
    cut = math.dist(ring[9], raw[12])                         # east tip to where the entrance wall meets A of side N
    for s, (a, notch, c, d) in enumerate(SIDES):
        foot = SOFFIT if s == EAST else SKIRT
        face_a(K, w[a], cut if s == EAST + 1 else 0.0)
        for i in notch:
            glazing(K, w[i], 0, w[i].L, SKIRT)
        face_c(K, w[c], foot)
        face_d(K, w[d], foot)
    ak.parapet(K, ring, ROOF, TOP - ROOF, GREY, GREY, GRAVEL)

    # stair bays above the roof
    cx, cy = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)
    for a, notch, c, d in SIDES:
        end = w[notch[0]].a
        face = [along(end, w[a].a, A_GLASS)] + [w[i].a for i in notch] + [w[c].a, along(w[c].a, w[d].a, C_GLASS)]
        inner = [(x + (cx - x) * 0.18, y + (cy - y) * 0.18) for x, y in (face[-1], face[0])]
        bay = face + inner
        for i in range(len(face) - 1, len(bay)):             # sides and back; the front is glazing() above
            ak.walls([bay[i], bay[(i + 1) % len(bay)]])[0].quad(K, "lo", GREY, 0, math.dist(bay[i], bay[(i + 1) % len(bay)]),
                                                               ROOF, GLASS_TOP)
        K.poly("lo", GRAVEL, bay, GLASS_TOP)

    entrance(K, ring, raw)
    # roof plant [DSM 29.6 and 31; Esri aerial]
    pent = mk.ring([(-2.6, -11.5), (-7.0, -8.3), (-8.0, 3.4), (-0.4, 4.5), (9.0, -1.2), (6.9, -8.3), (2.7, -11.5)])
    ak.prism(K, pent, ROOF, 29.5, MECH, GRAVEL)
    ak.prism(K, mk.rect(-2.6, -4.8, 6.0, 6.5), 29.5, 31.0, GREY, GRAVEL)
    return K


def entrance(K, ring, raw):
    """East tip on columns [seen]: back wall P8 -> P12 (red) with a lobby storefront, soffit and columns.
    Red wall u 0..4.2, one door pair + storefront u 4.2-17.5, round columns, grey soffit [seen sv 2026-08]."""
    E = ak.Wall(ring[7], raw[12])
    e0, e1 = ENT
    ak.entrance(K, E, e0, e1, z=0.05, doors=2, at=6.0, head=2.4, top=2.8, recess=1.0, glass=CLEAR, frame=MUL, wall=GREY,
                stone=CONC, transom=(0.5, 0.55, 0.6))      # one pair [seen sv 2026-08]; opener post not seen, dropped
    E.quad(K, "lo", RED, 0, e0, SKIRT, SOFFIT)
    E.quad(K, "lo", RED, e1, E.L, SKIRT, SOFFIT)
    E.quad(K, "lo", RED, e0, e1, SKIRT, 0.05)
    E.quad(K, "lo", GREY, e0, e1, 2.8, SOFFIT)
    E.box(K, "md", CONC, 0.6, 2.4, 0.05, 0.5, 0.0, 0.5)      # bench at the red wall foot [seen sv 2026-08]
    E.box(K, "md", MECH, 3.0, 3.5, 0.05, 1.0, 0.0, 0.5)      # 2 dark bins [seen sv 2026-08]
    E.box(K, "md", MECH, 3.6, 4.1, 0.05, 1.0, 0.0, 0.5)
    K.poly("lo", GREY, mk.ring([ring[7], ring[8], ring[9], raw[12]]), SOFFIT, up=False)     # flat pale grey soffit [seen sv 2026-08]
    for x, y in COLUMNS:
        ak.prism(K, [(x + 0.3 * math.cos(i * math.pi / 6), y + 0.3 * math.sin(i * math.pi / 6)) for i in range(12)],
                 SKIRT, SOFFIT, CONC, CONC, tag="md")


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Aurora Hall", storeys=9,
                  notes="Pinwheel: east side [seen], west/north sides rotated copies [inferred]. Footprint OSM way/392876765; "
                        "roof levels NRCan HRDEM DSM (26.8, 29.5, 31).")


if __name__ == "__main__":
    main()
