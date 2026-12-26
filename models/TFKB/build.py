"""TFKB (Taylor Family Kinesiology Building) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Sources and [seen]/[render]/[inferred] tags: refpack/REFS.md. Not in OpenStreetMap, no floor plans, no LiDAR (built 2025-26).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/TFKB/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Frame: z = 0 is the ground floor. The footprint ring is the outer line of the upper-storey cladding.
Look [architect renders]: folded bronze metal over a set-back ground storey; glazed corners, light panel walls with a strip
window over them, a full-height glass corner with the main doors where the west wing meets the east block.
Entrances: main, double door in the east side of the glass corner; brown single door on the west face [both render].

Two looks of one building: build() is the finished one, build(site=True) the building site of September 2026, sheathed but not
clad (TFKB_site*.glb, `site` in meta.json, collection SITE in the .blend).
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
from lettering import Pen, letters  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0
OX, OY = 254.93, -133.71         # world (x, -z) -> model frame

# The two architect renders, solved from building corners (refpack/REFS.md). Both have a shifted lens: the frame is centred on
# the horizon here, crop it to 1024 x 605 (gec2) and 1024 x 448 (gec5) from the top to match the picture.
VIEWS = {
    "gec2": (((-252.33 + OX, 101.96 + OY, 1.36), (-252.33 + OX - 28.6, 101.96 + OY + 95.8, 1.36), 20.66), (1024, 782)),
    "gec5": (((-293.49 + OX, 111.95 + OY, 1.75), (-293.49 + OX + 80.76, 111.95 + OY + 58.97, 1.75), 16.49), (1024, 549)),
    "top": (((2.5, 4.5, 700.0), (2.5, 4.6, 0.0), 360.0), (1000, 800)),
    "north": (((60.0, 75.0, 30.0), (4.0, 8.0, 3.0), 35.0), (1024, 640)),
    "door": (((8.0, -22.0, 1.7), (-5.0, -12.6, 3.0), 28.0), (1024, 782)),
}
LO_MERGE = {"cf_glass_dark": "cf_glass_clear", "cf_mullion_black": "cf_trim_white", "cf_concrete_grey": "cf_trim_white"}

# -------------------------------------------------------------------- BUILD ----
TOP = 9.8                        # top of the coping; [shadow] 9.8, [render] 9.7
CLAD = 3.7                       # underside of the upper-storey cladding
PANEL = 2.25                     # top of the light panels and of the door heads
ROOF = 9.45
DECK, UNIT = 5.3, 8.3            # rooftop yard floor and units, from their shadows
SET = 0.35                       # ground storey set back behind the cladding
MOD = 1.219                      # 4 ft grid of the glazing; three folds, three panels
CORNER = 1.25                    # the south cladding stops this far before the footprint's corner
FOLD = 0.2                       # depth of the folds
W, GD, GC, MU = "cf_trim_white", "cf_glass_dark", "cf_glass_clear", "cf_mullion_black"
BRONZE, COPING, CREAM, BROWN = (0.58, 0.42, 0.3), (0.66, 0.5, 0.37), (0.93, 0.92, 0.88), (0.36, 0.2, 0.13)
SMOKE = (0.72, 0.72, 0.72)      # the ground-floor glass is a shade darker than the corner's
SW, SE, EI, ES, NE, NW = mk.ring(O["footprint"])
# the building site: blue-grey sheathing [seen: the west wall on the aerial; guess on the others], bare metal, plywood, plastic sheet [guess]
SHEATH, GALV, PLY, PLASTIC = (0.57, 0.63, 0.66), (0.74, 0.75, 0.75), (0.74, 0.61, 0.43), (0.86, 0.9, 0.91)
BOARD = 2.4, 1.2                 # sheathing boards, laid flat
YARD = 6.6                       # depth of the plant yard
YARD_WALL = 6.5                  # its solid wall in September, an open steel frame above it up to the roof [shadow]


def folded(K, w, z0, z1):
    """Folded metal: vertical creases half a fold apart that swap between proud and set back at mid height, so every
    face splits into two long triangles. The wall's ends stay proud and close against the next wall."""
    n = 2 * round(w.L / (MOD / 3))
    zs = (z0, (z0 + z1) / 2, z1)
    P = [[w.p(i * w.L / n, -FOLD if (i + j) % 2 and 0 < i < n else 0.0, z) for i in range(n + 1)] for j, z in enumerate(zs)]
    f = (*w.n, 0)
    for lo, hi in zip(P, P[1:]):
        for i in range(n):
            a, b, c, d = lo[i], lo[i + 1], hi[i + 1], hi[i]
            for tri in ([a, b, c], [a, c, d]) if (lo is P[0]) == (i % 2 == 0) else ([a, b, d], [b, c, d]):
                K.face("md", W, tri, f)
    K.face("md", W, [w.p(u, o, z1) for u, o in ((0, 0), (w.L, 0), (w.L - 0.3, -0.3), (0.3, -0.3))], (0, 0, -1))   # lid under the coping
    w.quad(K, "lo_only", W, 0, w.L, z0, z1)


def ledge(K, out, inn, z0, z1, mat, tag="lo"):
    """Mitred strip between two matching open lines: underside, outer edge and top."""
    for a, b, c, d in zip(out, out[1:], inn[1:], inn):
        w = ak.Wall(a, b)
        w.quad(K, tag, mat, 0, w.L, z0, z1)
        K.poly(tag, mat, [a, b, c, d], z0, up=False)
        K.poly(tag, mat, [a, b, c, d], z1)


def glazing(K, w, u0, u1, z0, z1, glass, transoms=(), mullion=MOD):
    """ak.curtain, with the mullions 5 mm shorter and the transoms 5 mm narrower so that no two bars end in one plane."""
    w.quad(K, "lo", glass, u0, u1, z0, z1)
    n = max(1, round((u1 - u0) / mullion))
    for i in range(n + 1):
        u = min(max(u0 + i * (u1 - u0) / n, u0 + 0.035), u1 - 0.035)
        w.box(K, "md", MU, u - 0.035, u + 0.035, z0 + 0.005, z1 - 0.005, 0, 0.1)
    for z in (z0 + 0.035, *transoms, z1 - 0.035):
        w.box(K, "md", MU, u0 + 0.005, u1 - 0.005, z - 0.035, z + 0.035, 0, 0.08)


def sheathing(K, w, u0, u1, z0, z1):
    """Flat boards laid in staggered rows (an upright grid reads as a glass wall), each a shade apart, with dark tape on the joints."""
    def cuts(a, b, step, first):
        n = max(0, math.ceil((b - a - first) / step - 0.1))
        return [a] + [a + first + i * step for i in range(n)] + [b]

    zs = cuts(z0, z1, BOARD[1], BOARD[1])
    with K.tinted(SHEATH):
        w.quad(K, "lo_only", W, u0, u1, z0, z1)
        for j, (c, d) in enumerate(zip(zs, zs[1:])):
            us = cuts(u0, u1, BOARD[0], BOARD[0] / (1 + j % 2))
            for i, (a, b) in enumerate(zip(us, us[1:])):
                with K.tinted((1 - 0.01 * ((i * 3 + j * 2) % 5),) * 3):
                    w.quad(K, "md", W, a, b, c, d)
            with K.tinted((0.76, 0.76, 0.76)):
                for u in us[1:-1]:
                    w.quad(K, "hi", W, u - 0.03, u + 0.03, c, d, 0.006)
                if j:
                    w.quad(K, "hi", W, u0, u1, c - 0.03, c + 0.03, 0.012)


def sheet(K, w, u0, u1, first, last, z0, z1, mullion=MOD):
    """Plastic sheet over the bays first..last of glazing(u0, u1), between its bars."""
    n = max(1, round((u1 - u0) / mullion))
    with K.tinted(PLASTIC):
        w.quad(K, "lo", W, u0 + first * (u1 - u0) / n, u0 + (last + 1) * (u1 - u0) / n, z0, z1, 0.05)


def panels(K, w, u0, u1, joints=True, site=False):
    """Light standing-seam panels under a strip window; on the building site, the bare sheathing behind them."""
    if site:
        sheathing(K, w, u0, u1, 0, PANEL)
    else:
        with K.tinted(CREAM):
            w.box(K, "lo", W, u0, u1, 0, PANEL, 0, 0.12)
    if joints and not site:
        n = round((u1 - u0) / (MOD / 3))
        with K.tinted((0.72, 0.71, 0.68)):
            for i in range(1, n):
                u = u0 + i * (u1 - u0) / n
                w.box(K, "hi", W, u - 0.012, u + 0.012, 0.0, PANEL - 0.02, 0.12, 0.14)
    glazing(K, w, u0, u1, PANEL, CLAD - 0.08, GD)


def build(site=False):
    K = ak.Kit()
    skin, cap, foot, door = (SHEATH, GALV, (0.4, 0.42, 0.43), PLY) if site else (BRONZE, COPING, (0.3, 0.22, 0.17), BROWN)
    K.tint["cf_roof_white"] = (0.8, 0.82, 0.81)
    south = ak.Wall(SW, SE)
    P1, P2 = south.p(south.L - CORNER, 0, 0)[:2], south.p(south.L - CORNER, -SET, 0)[:2]     # cladding stops short of the glass corner
    g_sw, g_se, g_ei, g_es, g_ne, g_nw = ground = ak.offset_ring([SW, SE, EI, ES, NE, NW], -SET)
    J = (g_se[0], EI[1])                                                             # glass corner meets the east block's cladding
    s, tower_s, tower_e = ak.Wall(SW, P1), ak.Wall(P2, g_se), ak.Wall(g_se, J)
    e_s, east, north, west = ak.Wall(J, ES), ak.Wall(ES, NE), ak.Wall(NE, NW), ak.Wall(NW, SW)

    # upper storey: folded metal on the three faces the renders show, plain metal on the others
    # (on the building site flat sheathing on the same planes, with the first girts for the metal)
    if site:
        yard_e, yard_n = east.L - YARD, NE[0] - EI[0]
        for w, u0, u1, z1 in ((s, 0, s.L, TOP - 0.1), (e_s, 0, e_s.L, TOP - 0.1), (west, 0, west.L, TOP - 0.1),
                              (east, 0, yard_e, TOP - 0.1), (east, yard_e, east.L, YARD_WALL),
                              (north, 0, yard_n, YARD_WALL), (north, yard_n, north.L, TOP - 0.1)):
            sheathing(K, w, u0, u1, CLAD, z1)
        with K.tinted(GALV):
            for w, u1 in ((s, s.L), (west, west.L), (e_s, e_s.L / 2)):
                for z in (4.3, 6.8, 9.2):
                    w.box(K, "hi", W, 0.1, u1 - 0.1, z - 0.04, z + 0.04, 0, 0.06)
    with K.tinted(skin):
        for w in () if site else (s, e_s, west):
            folded(K, w, CLAD, TOP - 0.1)
        for w in () if site else (east, north):
            w.quad(K, "lo", W, 0, w.L, CLAD, TOP)
        ak.Wall(P1, P2).quad(K, "lo", W, 0, SET, CLAD - 0.08, TOP - 0.1)
    with K.tinted(foot):
        ledge(K, [J, ES, NE, NW, SW, P1], [g_ei, g_es, g_ne, g_nw, g_sw, P2], CLAD - 0.08, CLAD, W)

    # ground storey
    gs, gt, ge, gE, gN, gW = ak.walls(ground)
    for w in (gs, gt, ge, gE, gN, gW):
        w.quad(K, "lo", "cf_concrete_grey", 0, w.L, -0.5, 0)
    with K.tinted(SMOKE):
        glazing(K, gs, 0, gs.L - tower_s.L, 0, CLAD - 0.08, GC, [PANEL])
    panels(K, ge, 0, ge.L, site=site)
    if not site:
        letters(Pen(K, MU, "hi"), "Taylor Family Kinesiology Building", ge.p(5.6, 0.15, 1.5), 0.46, right=ge.t, max_w=9.6)
    bay = 4 * MOD
    with K.tinted(SMOKE):
        glazing(K, gW, 0, bay, 0, CLAD - 0.08, GC, [PANEL])
        glazing(K, gW, gW.L - bay, gW.L, 0, CLAD - 0.08, GC, [PANEL])
    panels(K, gW, bay, gW.L - bay - MOD, site=site)
    d0, d1 = gW.L - bay - MOD, gW.L - bay
    glazing(K, gW, d0, d1, PANEL, CLAD - 0.08, GD)
    with K.tinted(door):
        gW.quad(K, "lo", W, d0, d1, 0, PANEL)
        gW.box(K, "hi", W, d0 + 0.12, d1 - 0.12, 0.01, PANEL - 0.1, 0, 0.05)
    if not site:
        gW.box(K, "hi", GD, d1 - 0.5, d1 - 0.25, 1.2, 1.85, 0.05, 0.06)
    gW.box(K, "hi", MU, d1 - 0.24, d1 - 0.2, 0.85, 1.25, 0.05, 0.1)
    with K.tinted(CREAM):
        for w in () if site else (gE, gN):
            w.quad(K, "lo", W, 0, w.L, 0, CLAD - 0.08)

    if site:
        for w in (gE, gN):
            sheathing(K, w, 0, w.L, 0, CLAD - 0.08)

    # glass corner, full height; main doors in its east side
    rows = [CLAD, 4.7, 7.2, 8.7]
    a, b = 0.85, 2.55
    glazing(K, tower_s, 0, tower_s.L, 0, TOP - 0.1, GC, [PANEL, *rows])
    for u0, u1, z0 in ((0, a, 0), (a, b, PANEL), (b, tower_e.L, 0)):
        glazing(K, tower_e, u0, u1, z0, TOP - 0.1, GC, [t for t in (PANEL, *rows) if t > z0], mullion=2.0)
    ak.entrance(K, tower_e, a, b, 0.0, doors=2, leaf=0.75, head=2.1, top=PANEL if site else PANEL - 0.04, recess=0.0,
                glass=(W, PLY) if site else GC, frame=(W, door))
    ge_end = ak.Wall(J, g_ei)                                                        # the corner's side under the cladding
    ge_end.quad(K, "lo", GC, 0, ge_end.L, 0, CLAD - 0.08)
    if site:                                                                         # openings not glazed yet [guess: which]
        for w, u0, u1, i, j, z0, z1 in ((gs, 0, gs.L - tower_s.L, 4, 5, 0, CLAD - 0.08), (gs, 0, gs.L - tower_s.L, 9, 9, PANEL, CLAD - 0.08),
                                        (ge, 0, ge.L, 12, 14, PANEL, CLAD - 0.08), (gW, 0, bay, 1, 1, 0, CLAD - 0.08),
                                        (gW, bay, gW.L - bay - MOD, 8, 9, PANEL, CLAD - 0.08)):
            sheet(K, w, u0, u1, i, j, z0, z1)
        sheet(K, tower_e, b, tower_e.L, 0, 0, 4.7, 7.2, mullion=2.0)

    # roofs: one level over both wings, a sunken plant yard on the north side behind a screen
    yard_s, yard_w = EI[0], NE[1] - YARD
    main_ring = [SW, P1, P2, g_se, J, ES, (ES[0], yard_w), (yard_s, yard_w), (yard_s, NW[1]), NW]
    m = len(main_ring)
    with K.tinted(cap):
        ak.parapet(K, main_ring, ROOF, TOP - ROOF, W, W, "cf_roof_white")
    K.cols[("lo", "cf_roof_white")][-1] = (1, 1, 1)                                    # the roof itself is not bronze
    for i in (6, 7):
        w = ak.Wall(main_ring[i], main_ring[(i + 1) % m])
        with K.tinted((0.75, 0.75, 0.74)):
            w.quad(K, "lo", W, 0, w.L, DECK, TOP)
    x0, x1, y0, y1, t = yard_s, NE[0], yard_w, NE[1], 0.25
    top = YARD_WALL if site else TOP
    with K.tinted(skin):                                                             # screen: inner faces and cap
        for w in (ak.Wall((x1 - t, y1 - t), (x1 - t, y0)), ak.Wall((x0, y1 - t), (x1 - t, y1 - t))):
            w.quad(K, "lo", W, 0, w.L, DECK, top)
        K.poly("lo", W, [(x1 - t, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y1 - t), (x1 - t, y1 - t)], top)
    if site:                                                                         # open steel frame over it: posts where their shadows fall
        with K.tinted((0.42, 0.4, 0.39)):
            for w, us, u0, u1 in ((north, (0.05, 9.7, 18.3, 27.0), 0.1, yard_n), (east, (yard_e + 0.1,), yard_e, east.L - 0.2)):
                for u in us:
                    w.box(K, "md", W, u, u + 0.15, top, TOP, -0.2, -0.05, back=True)
                for z in (7.9, TOP - 0.01):
                    w.box(K, "md", W, u0, u1, z - 0.14, z, -0.19, -0.06, back=True)
    K.poly("lo", "cf_roof_white", [(x0, y0), (x1 - t, y0), (x1 - t, y1 - t), (x0, y1 - t)], DECK)
    for bx in ((-252.25, 152.3, -247.0, 155.8), (-236.6, 152.8, -227.8, 154.9)):
        a, b, c, d = bx[0] + OX, bx[1] + OY, bx[2] + OX, bx[3] + OY
        ak.prism(K, [(a, b), (c, b), (c, d), (a, d)], DECK, UNIT, "cf_rooftop_mech", "cf_roof_white", "hi")
    a, b = -254.15 + OX, 152.3 + OY
    ak.prism(K, [(a, b), (a + 1.9, b), (a + 1.9, b + 1.6), (a, b + 1.6)], DECK, UNIT - 0.6, "cf_rooftop_mech", "cf_roof_white", "hi")
    joint = ak.Wall((EI[0] - 0.7, EI[1] + 0.35), (EI[0] - 0.7, NW[1] - 7.0))              # raised joint between the two roofs
    joint.box(K, "hi", "cf_rooftop_mech", 0, joint.L, ROOF, ROOF + 0.1, 0, 0.15, back=True)
    for x, y in ((-258.3, 137.3), (-258.7, 133.3), (-260.1, 131.7), (-259.4, 125.8), (-248.1, 147.9), (-245.2, 147.8), (-246.2, 143.9), (-250.8, 141.5)):
        ak.prism(K, ak.circle((x + OX, y + OY), 0.1, 6), ROOF, ROOF + 1.2, "cf_rooftop_mech", "cf_rooftop_mech", "hi")   # vent pipes
    return K


def main(render=True):
    meta = finished(render)
    K = build(site=True)
    ak.reset()
    ak.to_blender(K)
    buds = {}
    for tier, end in (("hi", ""), ("md", "_md"), ("lo", "_lo")):
        f = os.path.join(OUT, f"{CODE}_site{end}.glb")
        buds[tier] = {"file": os.path.basename(f), **ak.budget(ak.export_tier(tier, f, LO_MERGE), tier)}
    meta["site"] = {**buds["hi"], "height_m": round(K.top(ak.TIERS["hi"]), 2), "lods": {t: buds[t] for t in ("md", "lo")}, "notes": SITE_NOTES}
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)

    # one .blend with both looks: the finished one in the LOD_* collections as always, the building site in SITE (hidden)
    top = ak.bpy.context.scene.collection
    both = ak.bpy.data.collections.new("SITE")
    top.children.link(both)
    for c in [c for c in top.children if c.name.startswith("LOD_")]:
        top.children.unlink(c)
        both.children.link(c)
        c.name = "SITE_" + c.name[4:]
        for o in c.objects:
            o.name = o.data.name = "site." + o.name
    ak.to_blender(build())
    ak.show_tier("hi")
    ak.bpy.context.view_layer.layer_collection.children["SITE"].children["SITE_lo_only"].exclude = True
    both.hide_viewport = both.hide_render = True
    ak.save_blend(os.path.join(OUT, f"{CODE}.blend"))
    return meta


SITE_NOTES = ("The building site of September 2026: the same footprint, heights, roof and openings, without cladding, light panels and wall "
              "sign. Seen on the City aerial of 16-18 Sep 2026 (view-only): roofed, sheathed, not clad; the west wall blue-grey; from its "
              "shadow, a solid wall 6.5 m high round the plant yard with an open steel frame over it. "
              "[guess]: the sheathing's exact colour and that all walls have it, the 1.2 x 2.4 m boards, their staggered rows and taped joints, the girts, "
              "which openings are closed with plastic sheet, the plywood doors.")


def finished(render):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, None, render, views=VIEWS, name="Taylor Family Kinesiology Building",
                  storeys=2,
                  notes="Not in OpenStreetMap on 2026-12-26 (no osm id), no floor plans, no LiDAR: built after the 2020 survey. Seen on the "
                        "City aerial of 16-18 Sep 2026 (view-only): plan, light grey roofs, plant yard with two units; cladding was not up yet. "
                        "From two architect renders (planned, not photographed): folded bronze metal, glazed corners, light panels with the "
                        "strip window, wall sign, both doors. Height 9.8 m is a guess from the renders (9.7) and the aerial shadow (9.8). "
                        "Inferred: the north and east faces (plain), the screen round the plant yard, the middle of the south glazing. "
                        "z=0 is the ground floor.")


if __name__ == "__main__":
    main()
