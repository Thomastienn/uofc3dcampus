"""CCIT (Calgary Centre for Innovative Technology) exterior on archkit (models/_tools/REMODEL.md).
Copy of archkit_template.py with the BUILD section edited; facts and sources in refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CCIT/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Extra: MK_GROUND = z of the render ground plane (default -0.02), for cameras below floor 01.
Outputs in OUT: CCIT.blend, CCIT.glb (hi), CCIT_md.glb, CCIT_lo.glb, meta.json, renders/.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archgeo  # noqa: E402
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 3                         # committable reference photos in refs/
CAMERAS = {
    # before/after of the main entrance: same camera as the old modelkit render (renders/ent_old.jpg)
    "ent_W": (((-40.0, -2.0, -0.8), (-28.3, -2.5, 1.2), 24.0), (1024, 640)),   # run with MK_GROUND=-2.5
    "ent_E": (((44.0, 5.0, -1.6), (44.4, 13.7, -2.2), 24.0), (1024, 640)),   # run with MK_GROUND=-3.3
    # KartaView (CC BY-SA 4.0) from the S lot at B1 level, hand-set cameras (run with MK_GROUND=-4.5):
    # ref2 eye 1.7 m over the DTM (-3.5) at (-39, -96); ref3 from GPS (-40, -128), 32 mm, pitched up 13 deg
    "ref2_kv_s": (((-39.0, -96.0, -1.8), (-18.0, -50.0, 3.9), 26.0), (768, 576)),
    "ref3_kv_ssw": (((-40.0, -128.0, -2.3), (-28.3, -48.9, 16.8), 32.0), (768, 576)),
}
# Google Street View, view-only (refs/view_only/sv_gpu_W_*.jpg, May 2023): the pano URL point is ~2 m off, so the
# camera is solved from the glass wing's corner and the portal [x -43.3, y -1.6, eye -0.3 over the plaza at -2.5]
VIEWS = {
    "sv_W": ak.sv_cam(-43.3, -1.6, -0.3, 90, 0, 80, (1463, 674)),
    "sv_W30": ak.sv_cam(-43.3, -1.6, -0.3, 90, 5, 30, (1463, 674)),
}
LO_MERGE = {"cf_mullion_silver": "cf_glass_blue", "cf_glass_clear": "cf_glass_blue", "cf_concrete_grey": "cf_metal_white",
            "cf_roof_grey": "cf_metal_white", "cf_rooftop_mech": "cf_metal_white", "cf_ribbed_silver": "cf_metal_white"}

# -------------------------------------------------------------------- BUILD ----
# Massing (refpack/REFS.md): OSM footprint (way/270493215, ODbL) split into
#   WS    glazed west strip (x < -24.9, S end juts 3 m, neck 2.4 m wide), 0.1 m over the wing
#   TALL  rest of the wing + neck + NW block, B1 + 3 storeys [plan 03 shifted +0.9, -0.27 m onto OSM]
#   EB    east block: B1 + 2 storeys; LiDAR roof level over the whole block (high bay not taller)
#   P1    4th-level penthouse strip on the wing + box on the NW block [plan P1 shifted +0.9, -0.25 m]
# z = 0 is floor 01 (data/floor_levels.json 5.9). Heights from LiDAR (NRCan HRDEM 2020 DSM, datum
# 1110.74 m = z -4.46). B1 is exposed on the S, W and N sides (DTM -3.6..-4.6).
ZB, ZG = -4.5, -5.0              # B1 floor; wall bottom (concrete plinth 0.5 m under the lowest ground)
S = 4.7                          # storey 01..03: roof 14.1 (DSM wing roof 18.6 above datum)
Z3, PAR = 3 * S, 0.4             # wing parapet top 14.5 (DSM edges 18.9-19.1)
Z_WS = 14.6                      # glazed west strip top (DSM 19.1)
Z4 = 18.9                        # penthouse roof (DSM 23.3); + 0.8 parapet = 19.7 (DSM edges 24.3)
Z_FIN = 20.3                     # white fin, just above the penthouse parapet [seen ref2/ref3]
SE = 3.9                         # E block storeys 01-02: roof 7.8 (DSM 12.2-12.3 over the whole block)
ZE = 2 * SE

TALL = [(-23.67, 29.72), (-2.55, 29.66), (-2.55, 2.4), (-7.0, 2.4), (-7.0, -1.52), (-7.3, -1.52),
        (-7.46, -48.98), (-24.91, -48.92), (-24.91, 4.75), (-23.76, 4.74)]
WS = [(-31.51, -52.05), (-24.93, -52.06), (-24.91, -48.92), (-24.91, 4.75), (-27.33, 4.77),
      (-27.37, -10.81), (-31.38, -10.79)]
EB = [(8.0, 29.13), (11.2, 29.12), (22.33, 29.07), (22.33, 30.81), (32.08, 30.81), (32.04, 17.44),
      (33.4, 17.44), (45.79, 17.4), (45.78, 13.7), (37.34, 13.72), (37.28, -1.67), (-7.0, -1.52),
      (-7.0, 2.4), (-2.55, 2.4), (-2.55, 19.12), (7.97, 19.08)]
# S edge moved from -48.6 to -48.93: ref2/ref3 show the blue strip flush with the wing's S face
P1 = [(-25.6, -48.93), (-14.9, -48.93), (-14.9, 2.7), (-3.5, 2.7), (-3.5, 17.35), (-17.0, 17.35),
      (-17.0, 5.4), (-25.6, 5.4)]

GLASS, MUL, RIB, PANEL = "cf_glass_blue", "cf_mullion_silver", "cf_ribbed_silver", "cf_metal_white"
CONC, ROOF, WHITE, MECH = "cf_concrete_grey", "cf_roof_grey", PANEL, "cf_rooftop_mech"
CLEAR = "cf_glass_clear"
BLUE = (0.30, 0.45, 0.85)        # blue ribbed metal of the S strip [seen ref2, ref3]
DARKG = (0.6, 0.7, 0.9)          # the W strip's glass is darker blue [seen ref2]


def u_of(w, p):
    return (p[0] - w.a[0]) * w.t[0] + (p[1] - w.a[1]) * w.t[1]


def near(ring, p, q):
    """Wall of `ring` whose ends are nearest p and q (either order)."""
    def d(a, b):
        return abs(a[0] - b[0]) + abs(a[1] - b[1])
    return min(ak.walls(ring), key=lambda w: min(d(w.a, p) + d(w.p(w.L, 0, 0), q), d(w.a, q) + d(w.p(w.L, 0, 0), p)))


def holed(K, w, z0, z1, wins, hole, top):
    """Punched grey-panel wall with an empty hole (u range, up to z `top`) for ak.entrance."""
    for a, b in ((0.0, hole[0]), (hole[1], w.L)):
        ak.punched(K, w, z0, z1, PANEL, [o for o in wins if o[0] >= a and o[1] <= b], GLASS,
                   depth=0.2, frame=MUL, sill=CONC, u0=a, u1=b)
    w.quad(K, "lo", PANEL, hole[0], hole[1], top, z1)


def build():
    K = ak.Kit()
    K.tint[PANEL] = (0.9, 0.92, 0.95)         # light grey panels; the white trim shares the material
    K.tint[GLASS] = (0.8, 0.85, 0.95)
    osm = mk.ring(O["osm_footprint"])
    tall, ws, eb, p1 = (mk.ring(r) for r in (TALL, WS, EB, P1))
    outer = lambda w: ak.on_ring(w.p(w.L / 2, 0, 0)[:2], osm, 0.15)   # noqa: E731  wall on the OSM outline

    # ---- wing + neck + NW block (TALL): punched grey panels
    zt = Z3 + PAR
    rows = ak.rows(ZB, 1, 4.5, 0.9, 3.2) + ak.rows(0, 3, S, 1.2, 3.0)
    for w in ak.walls(tall):
        if not outer(w):
            if ak.on_ring(w.p(w.L / 2, 0, 0)[:2], eb, 0.15):        # above the E block roof
                w.quad(K, "lo", PANEL, 0, w.L, ZE + PAR, zt)
            continue
        w.quad(K, "lo", CONC, 0, w.L, ZG, ZB)
        if w.a[1] < -48 and w.p(w.L, 0, 0)[1] < -48:
            south(K, w, zt)
        else:
            ak.punched(K, w, ZB, zt, PANEL, ak.grid(ak.spaced(w.L, 1.8, 6.0, 1.5), rows), GLASS,
                       depth=0.2, frame=MUL, sill=CONC)
    ak.parapet(K, tall, Z3, PAR, PANEL, WHITE, ROOF, t=0.3)

    # ---- east block (EB): entrance on its S face near the E end [OSM node, snapped]
    ze = ZE + PAR
    rows = ak.rows(ZB, 1, 4.5, 0.9, 3.2) + ak.rows(0, 2, SE, 1.2, 2.9)
    for w in ak.walls(eb):
        if not outer(w):
            continue
        w.quad(K, "lo", CONC, 0, w.L, ZG, ZB)
        wins = ak.grid(ak.spaced(w.L, 1.8, 6.0, 1.5), rows)
        if abs(w.t[0]) > 0.99 and abs(w.a[1] - 13.7) < 0.1 and w.L > 8:
            ZD = -3.3                                            # grade at the door (DTM +1.16 above datum)
            u = u_of(w, (44.4, 13.7))
            hole = (u - 1.1, u + 1.1)
            holed(K, w, ZB, ze, [o for o in wins if o[2] > ZD + 3.0], hole, ZD + 2.6)
            ak.entrance(K, w, *hole, z=ZD, doors=2, leaf=0.9, head=2.3, top=ZD + 2.6, recess=0.3, glass=CLEAR,
                        frame=MUL, wall=PANEL, stone=CONC)
            CAMERAS["ent_E"] = ((w.p(u + 0.6, 9.0, ZD + 1.7), w.p(u, 0, ZD + 1.2), 24.0), (1024, 640))
        else:
            ak.punched(K, w, ZB, ze, PANEL, wins, GLASS, depth=0.2, frame=MUL, sill=CONC)
    ak.parapet(K, eb, ZE, PAR, PANEL, WHITE, ROOF, t=0.3)

    # ---- glazed west strip (WS): curtain on every outer face [seen ref2/ref3, kv 201/203, sv 2023-05]
    zc = Z_WS - 0.4
    # glass wing [seen sv 2023-05]: thin bars every ~1.17 m, ~1.4 m mullions, thick white band at each floor line
    trans = [ZB + 1.125 * k for k in (1, 2, 3)] + [i * S + 1.175 * k for i in range(3) for k in (1, 2, 3)]
    for w in ak.walls(ws):
        if not outer(w):
            continue
        w.quad(K, "lo", CONC, 0, w.L, ZG, ZB)
        w.quad(K, "lo", RIB, 0, w.L, zc, Z_WS)
        if w.L > 15 and abs(w.a[0] + 27.35) < 0.5:               # neck W face: main entrance
            neck(K, w, zc)
        else:
            with K.tinted(DARKG):
                ak.curtain(K, w, ZB, zc, GLASS, MUL, mullion=1.4, transoms=trans)
            for z in (0.0, S, 2 * S):
                ak.band(K, w, z - 0.14, z + 0.14, 0.06, WHITE)
    ak.parapet(K, ws, zc, 0.4, RIB, WHITE, ROOF, t=0.2)

    # ---- penthouse (P1): light panels, S end blue; flush with the wing face below
    with K.tinted((0.95, 0.95, 0.95)):
        ak.prism(K, p1, Z3, Z4 + 0.8, PANEL)
    ak.parapet(K, p1, Z4, 0.8, PANEL, WHITE, ROOF, t=0.25)
    w = near(p1, (-25.6, -48.93), (-14.9, -48.93))
    ua, ub, uc = (u_of(w, (x, -48.93)) for x in (-25.6, -22.4, -14.9))
    with K.tinted(DARKG):
        w.quad(K, "lo", GLASS, min(ua, ub), max(ua, ub), Z3, Z4 + 0.8, 0.04)
    with K.tinted(BLUE):
        w.quad(K, "lo", RIB, min(ub, uc), max(ub, uc), Z3, Z4 + 0.8, 0.04)

    # ---- rooftop mechanical units on the NW block [seen Esri vertical; DSM 20.5-21]
    for cx, cy, wd, d in ((-15.0, 25.0, 9.0, 4.5), (-7.5, 24.0, 4.0, 6.0)):
        ak.prism(K, mk.rect(cx, cy, wd, d), Z3, Z3 + 2.2, MECH, MECH, tag="md")
    return K


def neck(K, w, zc):
    """Main entrance, W face of the neck [seen sv 2023-05, refs/view_only/sv_gpu_W_*]: light grey panel wall, a 5-row
    navy ribbon-window block above a white portal box (1 m proud) with a wide stair down to the plaza (-2.5) with
    blue rails; door pair (white frames, 0.4 m transom, sidelights) in the left part of the opening. The OSM node
    (-27.35, 0.2) is 2.7 m off: door centre solved from the glass wing's corner in the photo [seen]. No canopy,
    no opener post (none seen). Engraved name and 1.5 m panel joints not modelled."""
    uc = u_of(w, (-27.35, -2.5))
    u0, u1, ub0, ub1, zb, D, top = uc - 1.9, uc + 1.9, uc - 3.2, uc + 5.1, 5.5, 1.0, 2.5
    wins = [(uc - 1.8, uc + 5.3, 5.57 + 0.84 * i, 6.27 + 0.84 * i) for i in range(5)]
    g = K.tint[GLASS]
    K.tint[GLASS] = DARKG
    ak.punched(K, w, ZB, zc, PANEL, wins, GLASS, depth=0.2, frame=MUL, sill=WHITE)
    K.tint[GLASS] = g
    w2 = archgeo.Wall(w.p(0, D, 0)[:2], w.p(w.L, D, 0)[:2])
    for a, b, z0, z1 in ((ub0, u0, 0, zb), (u1, ub1, 0, zb), (u0, u1, top, zb)):
        w2.quad(K, "lo", WHITE, a, b, z0, z1)
    t = (*w.t, 0)
    for u, f in ((ub0, tuple(-c for c in t)), (ub1, t)):
        K.face("md", WHITE, [w.p(u, 0, 0), w.p(u, D, 0), w.p(u, D, zb), w.p(u, 0, zb)], f)
    K.face("md", WHITE, [w.p(ub0, 0, zb), w.p(ub1, 0, zb), w.p(ub1, D, zb), w.p(ub0, D, zb)], (0, 0, 1))
    w.box(K, "md", CONC, ub0, ub1, -2.6, 0.0, 0, D)
    sa, sb, L, run, n = uc - 2.8, uc + 3.5, 0.6, 0.45, 14
    ak.entrance(K, w2, u0, u1, z=0.05, doors=2, leaf=0.82, at=u0 + 1.28, head=2.1, top=top, recess=0.3, glass=CLEAR,
                frame=WHITE, wall=WHITE, stone=CONC, transom=(0.5, 0.6, 0.75),
                steps=dict(ground=-2.5, n=n, run=run, landing=L, u=(sa, sb)))
    oe = L + (n - 1) * run
    with K.tinted(BLUE):                                          # blue handrails (outer + two inner)
        for u in (sa, uc - 1.1, uc + 2.1, sb):
            zr = lambda o: 0.95 - (min(max(o, L), oe) - L) * (2.55 - 2.55 / n) / (oe - L)   # noqa: E731
            pts = [w2.p(u, L - 0.3, 0.95), w2.p(u, L, 0.95), w2.p(u, oe, zr(oe)), w2.p(u, oe + 0.3, zr(oe))]
            for p, q in zip(pts, pts[1:]):
                ak.rod(K, "hi", RIB, p, q, 0.025)
            for o in (L - 0.25, L + (oe - L) / 3, L + 2 * (oe - L) / 3, oe + 0.25):
                w2.box(K, "hi", RIB, u - 0.025, u + 0.025, zr(o) - 1.0, zr(o), o - 0.025, o + 0.025, back=True)


def south(K, w, zt):
    """Wing S face [seen ref2/ref3]: 2.5 m glazed column, blue ribbed strip, grey panels with one
    window stack, white fin at the W end."""
    ug, ub, ue = (u_of(w, (x, -48.95)) for x in (-24.91, -22.4, -14.9))
    (g0, g1), (b0, b1), (p0, p1) = sorted((ug, ub)), sorted((ub, ue)), sorted((ue, u_of(w, (-7.46, -48.95))))
    with K.tinted(DARKG):
        ak.curtain(K, w, ZB, zt, GLASS, MUL, u0=g0, u1=g1, mullion=1.25, transoms=[ZB + 1.6 * k for k in range(1, 12)])
    with K.tinted(BLUE):
        w.quad(K, "lo", RIB, b0, b1, ZB, zt)
    for z in (0.0, S, 2 * S, Z3):                                 # white joints between storeys
        ak.band(K, w, z - 0.04, z + 0.04, 0.03, WHITE, b0, b1)
    um = u_of(w, (-12.2, -48.95))
    for z in (0.0, S, 2 * S):                                     # a few small windows in the strip
        w.box(K, "md", GLASS, b0 + 0.6, b0 + 1.4, z + 1.6, z + 2.2, 0.0, 0.03)
    ak.punched(K, w, ZB, zt, PANEL, [(um - 0.6, um + 0.6, z + 1.5, z + 2.5) for z in (0.0, S, 2 * S)], GLASS,
               depth=0.2, frame=MUL, sill=CONC, u0=p0, u1=p1)
    uf = u_of(w, (-24.7, -48.95))
    w.box(K, "md", WHITE, min(uf, ug), max(uf, ug), ZG, Z_FIN, 0.0, 0.4)   # white fin [seen ref2/ref3]


_render_setup = mk.render_setup


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    if os.environ.get("MK_GROUND"):
        objs[0].location.z = float(os.environ["MK_GROUND"])
    return objs


mk.render_setup = render_setup


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  osm="way/270493215", name="Calgary Centre for Innovative Technology", storeys="B1 + 3 (E block B1 + 2)",
                  notes="Rebuilt on archkit. Plan sheets 03 and P1 nudged ~0.9 m onto OSM; z 0 = floor 01; exposed B1 + plinth "
                        "down to the LiDAR ground; heights from LiDAR DSM 2020; S-face details from KartaView photos; "
                        "N and E faces inferred; entrances: main (W face of the neck) and one E-block S door, both snapped "
                        "from OSM nodes (see refpack/REFS.md).")


if __name__ == "__main__":
    main()
