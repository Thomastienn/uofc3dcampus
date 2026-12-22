"""CCIT (Calgary Centre for Innovative Technology) exterior on archkit (models/_tools/REMODEL.md).
Copy of archkit_template.py with the BUILD section edited; facts and sources in refpack/REFS.md.
2026-12 remodel: facades, N and E faces and the neck redone from Street View of 2023-05 and 2026-07 (S face: KartaView 2017,
same look in 2023-05).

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
from lettering import Pen, letters  # noqa: E402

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
# Google Street View, view-only (refs/view_only/SHOTS.md). sv_W solved from the glass wing's corner and the NW block's
# corner; sv_N (May 2023) is the pano point; sv_farW (Jul 2026) solved from the two ends of the glass wing.
VIEWS = {
    "sv_W": ak.sv_cam(-44.92, -0.37, -0.3, 90, 0, 80, (1463, 674)),
    "sv_W30": ak.sv_cam(-44.92, -0.37, -0.3, 90, 5, 30, (1463, 674)),
    "sv_N": ak.sv_cam(54.9, 52.4, -2.3, 200, 0, 80, (1463, 674)),
    "sv_farW": ak.sv_cam(-61.3, -32.7, 0.75, 90, 0, 80, (1280, 577)),
    "close": (((-46.0, -66.0, 2.0), (-24.0, -46.0, 7.0), 30.0), (1024, 768)),
}
LO_MERGE = {"cf_mullion_silver": "cf_glass_blue", "cf_glass_clear": "cf_glass_blue", "cf_trim_white": "cf_metal_white",
            "cf_roof_grey": "cf_concrete_grey", "cf_rooftop_mech": "cf_concrete_grey"}

# -------------------------------------------------------------------- BUILD ----
# Massing (refpack/REFS.md): OSM footprint (way/270493215, ODbL), corrected where the plans, LiDAR and photos agree against it:
#   WS    glazed west strip, S end 4.9 m wide and 3 m proud (OSM: 6.6 m) [plan 01, seen ref2]
#   TALL  rest of the wing + neck + NW block, B1 + 3 storeys. Neck W wall on the penthouse edge x -25.6 (OSM traces the
#         portal), blue recess N of it [plan 01, LiDAR, seen sv_W]
#   EB    east block: B1 + 2 storeys, W edge of the high bay at x 10.8 [plan 01, LiDAR]
#   P1    4th-level penthouse strip on the wing + box on the NW block [plan P1 shifted +0.9, -0.25 m]
#   ANNEX B1 plant box E of the high bay, not in OSM [plan B1, LiDAR, seen sv_N]
# z = 0 is floor 01 (data/floor_levels.json 5.9). Heights from LiDAR (NRCan HRDEM 2020 DSM, datum
# 1110.74 m = z -4.46). B1 is exposed on the S, W and N sides (DTM -3.6..-4.6).
ZB, ZG = -4.5, -5.0              # B1 floor; wall bottom (concrete plinth 0.5 m under the lowest ground)
S = 4.7                          # storey 01..03: roof 14.1 (DSM wing roof 18.6 above datum)
H = S / 2                        # every white line of the blue cladding is a multiple of H [seen ref2, sv_N, sv_W]
HEADS = [H + S * k for k in (-1, 0, 1, 2)]   # window heads and ledges of all faces [seen ref2, sv_N, sv_W]
Z3, PAR = 3 * S, 0.4             # wing parapet top 14.5 (DSM edges 18.9-19.1)
ZT = Z3 + PAR
Z_WS = 14.6                      # glazed west strip top (DSM 19.1)
Z4, ZP = 18.9, 19.7              # penthouse roof (DSM 23.3) and parapet top (DSM edges 24.3)
Z_FIN = 20.4                     # white fin, just above the penthouse parapet [seen ref2/ref3]
ZE = 7.8                         # E block roof (DSM 12.2-12.3 over the whole block)
YS = -48.95                      # wing S face

TALL = [(-23.67, 29.72), (-2.55, 29.66), (-2.55, 19.12), (-2.55, 2.4), (-7.0, 2.4), (-7.0, -1.52), (-7.3, -1.52),
        (-7.46, YS), (-25.6, YS), (-25.6, -10.8), (-25.6, 5.4), (-21.8, 5.4), (-21.8, 7.87), (-23.73, 7.87)]
WS = [(-31.51, -52.05), (-26.66, -52.06), (-26.66, -48.6), (-25.6, -48.6), (-25.6, -10.8), (-31.38, -10.79)]
EB = [(10.8, 29.1), (24.6, 29.07), (24.6, 30.81), (32.08, 30.81), (32.04, 17.44), (45.79, 17.4), (45.78, 13.7),
      (37.34, 13.72), (37.28, -1.67), (-7.0, -1.52), (-7.0, 2.4), (-2.55, 2.4), (-2.55, 19.12), (10.8, 19.1)]
P1 = [(-25.6, YS), (-14.9, YS), (-14.9, 2.7), (-3.5, 2.7), (-3.5, 17.35), (-17.0, 17.35), (-17.0, 5.4), (-25.6, 5.4)]
# the wing roof that P1 leaves open; y 2.75, not 2.7: else the 0.3 m parapet's inner face lies in the wall plane y 2.4
ROOF3 = [(-14.9, YS), (-7.46, YS), (-7.3, -1.52), (-7.0, -1.52), (-7.0, 2.4), (-2.55, 2.4), (-2.55, 29.66), (-23.67, 29.72),
         (-23.73, 7.87), (-21.8, 7.87), (-21.8, 5.4), (-17.0, 5.4), (-17.0, 17.35), (-3.5, 17.35), (-3.5, 2.75), (-14.9, 2.75)]
ANNEX = [(32.06, 17.42), (36.4, 17.42), (36.4, 30.9), (32.06, 30.9)]

GLASS, MUL, WHITE, TRIM = "cf_glass_blue", "cf_mullion_silver", "cf_metal_white", "cf_trim_white"
CONC, ROOF, MECH, CLEAR = "cf_concrete_grey", "cf_roof_grey", "cf_rooftop_mech", "cf_glass_clear"
BLUE = (0.22, 0.38, 0.62)        # blue lap cladding [seen ref2, sv_S, sv_N]
GREY = (0.82, 0.845, 0.89)       # silver-grey panels next to the white ones [seen ref2, sv_W]
RAIL = (0.30, 0.45, 0.68)        # blue handrails [seen sv_W30]
PALE = (0.72, 0.75, 0.79)        # panels under the NW block's ribbon windows [seen sv_W, sv_N]
DARKG = (0.6, 0.72, 0.85)        # glass of the lower rows and the punched windows [seen sv_W, sv_W_road]
SHADE = (0.35, 0.38, 0.42)       # joints and slots that read black [seen ref2]


def u_of(w, p):
    return (p[0] - w.a[0]) * w.t[0] + (p[1] - w.a[1]) * w.t[1]


def span(w, p, q):
    return sorted((u_of(w, p), u_of(w, q)))


def line(K, w, z, u0, u1, h=0.12, depth=0.09, mat=TRIM):
    """White horizontal bar centred on z; lo keeps it as a flat strip so the banding reads from afar."""
    ak.band(K, w, z - h / 2, z + h / 2, depth, mat, u0, u1)
    w.quad(K, "lo_only", mat, u0, u1, z - h / 2, z + h / 2, 0.05)


def blue(K, w, u0, u1, z0, z1, wins=(), lines=True):
    """Blue lap cladding with a white line every H. wins = (u0, u1, head, glass u0, glass u1, height): white box
    hung under a line, with a flush window in part of it. hi: nine laps between two lines."""
    with K.tinted(BLUE):
        w.quad(K, "lo", TRIM, u0, u1, z0, z1)
        p = H / 9
        for i in range(int(z0 // p) + 1, int(z1 // p)):
            za, cuts = i * p, [u0]
            for a, b, head, _, _, ht in sorted(wins):
                if za + p > head - ht and za < head:
                    cuts += [a, b]
            cuts.append(u1)
            for a, b in zip(cuts[::2], cuts[1::2]):
                P = w.p
                K.face("hi", TRIM, [P(a, 0.055, za), P(b, 0.055, za), P(b, 0.015, za + p), P(a, 0.015, za + p)], (*w.n, 0))
                K.face("hi", TRIM, [P(a, 0.055, za), P(b, 0.055, za), P(b, 0.015, za), P(a, 0.015, za)], (0, 0, -1))
    if lines:
        for k in range(int((z0 + 0.3) // H) + 1, int((z1 - 0.1) // H) + 1):
            line(K, w, k * H, u0, u1)
    for a, b, head, ga, gb, ht in wins:
        w.box(K, "md", TRIM, a, b, head - ht, head - 0.07, 0, 0.08)
        w.quad(K, "lo_only", TRIM, a, b, head - ht, head - 0.07, 0.05)
        with K.tinted(DARKG):
            w.quad(K, "lo", GLASS, ga, gb, head - ht + 0.1, head - 0.15, 0.1)


def grey(K, w, u0, u1, z0, z1, wins=()):
    """Silver-grey panel wall with white-framed slot windows (all openings recessed)."""
    with K.tinted(GREY):
        if wins:
            ak.punched(K, w, z0, z1, WHITE, wins, GLASS, depth=0.15, u0=u0, u1=u1)
        else:
            w.quad(K, "lo", WHITE, u0, u1, z0, z1)
    for a, b, za, zb in wins:
        for p, q, r, s in ((a, b, zb, zb + 0.06), (a, b, za - 0.06, za)):
            w.box(K, "hi", TRIM, p, q, r, s, 0, 0.04)


def white(K, w, c0, c1, e0=0.0, e1=0.0, u0=0.0, tall=None):
    """NW block: white panels, a white column c0 / c1 wide at each end, and per floor a dark ribbon window under a ledge
    with a pale panel below it. e0, e1: how far the ledges run past the wall ends. tall: extra height of the 01 window."""
    a, b = u0 + c0, w.L - c1
    w.quad(K, "lo", WHITE, u0, w.L, HEADS[-1], ZT)
    for p, q in ((u0, a), (b, w.L)):
        w.quad(K, "lo", WHITE, p, q, ZB, HEADS[-1])
    if b > a:
        bands = [(a, b, h - 1.0 - (tall if tall and h == H else 0), h - 0.05) for h in HEADS]
        with K.tinted(PALE):
            ak.punched(K, w, ZB, HEADS[-1], WHITE, bands, GLASS, depth=0.2, u0=a, u1=b)
        for _, _, za, zb in bands:                            # thin joints every 1.5 m
            for i in range(1, round((b - a) / 1.5)):
                u = a + i * (b - a) / round((b - a) / 1.5)
                w.quad(K, "hi", MUL, u - 0.025, u + 0.025, za, zb, -0.18)
    for h in HEADS:
        w.box(K, "md", TRIM, u0 - e0, w.L + e1, h - 0.05, h + 0.1, 0, 0.35)
        w.quad(K, "lo_only", TRIM, u0, w.L, h - 0.05, h + 0.12, 0.05)


def build():
    K = ak.Kit()
    tall, ws, eb, p1 = (mk.ring(r) for r in (TALL, WS, EB, P1))

    # ---- wing + neck + NW block
    for w in ak.walls(tall):
        x, y = w.p(w.L / 2, 0, 0)[:2]
        if x < -25.5 and y < -10.8:                                  # behind the glazed strip: only its top shows
            with K.tinted(GREY):
                w.quad(K, "lo", WHITE, 0, w.L, Z_WS - 0.5, ZP)
        elif x < -25.5:
            neck(K, w)
        elif ak.on_ring((x, y), eb, 0.15):                            # above the E block roof
            if x > -3:
                blue(K, w, 0, w.L, ZE, ZT)
            else:
                grey(K, w, 0, w.L, ZE, ZT)
        else:
            w.quad(K, "lo", CONC, 0, w.L, ZG, ZB)
            if y < -48:
                south(K, w)
            elif y > 29:
                north(K, w)
            elif x > -3:                                              # NW block E face [seen sv_N]
                a, b = span(w, (-2.55, 29.66), (-2.55, 23.5))
                g = span(w, (-2.55, 28.7), (-2.55, 23.7))
                blue(K, w, 0, w.L, ZB, ZT, [(a, b, h, *g, 1.25) for h in HEADS[1:]])
                for h in HEADS[1:]:
                    line(K, w, h - 1.25, 0, w.L)
            elif abs(w.n[1] - 1) < 0.01:                              # N side of the neck
                grey(K, w, 0, w.L, ZB, ZT)
            elif x < -23:                                             # NW block W face, N column [inferred]
                white(K, w, 1.0, 1.9, 0.35, 0.35)
            elif x < -21.9:
                white(K, w, w.L, 0.0)                                 # S return of the NW block
            elif y > 5.5:
                blue(K, w, 0, w.L, ZB, ZT)                            # recess between neck and NW block [seen sv_W]
            else:                                                     # wing E face: slots as on the S face [inferred N of y -45]
                grey(K, w, 0, w.L, ZB, ZT, ak.grid(ak.spaced(w.L, 2.9, 7.0, 1.5), [(h - 0.95, h - 0.05) for h in HEADS]))
    ak.parapet(K, mk.ring(ROOF3), Z3, PAR, WHITE, TRIM, ROOF, t=0.3)

    # ---- east block (EB): blue cladding; the high bay is grey concrete [seen sv_N, sv_S]
    ze = ZE + PAR
    for w in ak.walls(eb):
        x, y = w.p(w.L / 2, 0, 0)[:2]
        if ak.on_ring((x, y), tall, 0.15):
            continue
        w.quad(K, "lo", CONC, 0, w.L, ZG, ZB)
        if x < 32.5 and y > 20:
            if y > 29 and x < 20:
                bay(K, w, ze)
            else:
                w.quad(K, "lo", CONC, 0, w.L, ZB, ze)
            for u in [i * w.L / round(w.L / 4.6) for i in range(1, round(w.L / 4.6))] if w.L > 5 else ():   # panel joints
                with K.tinted((0.7, 0.7, 0.7)):
                    w.quad(K, "hi", CONC, u - 0.02, u + 0.02, ZB, ze - 0.12, 0.02)
        elif abs(w.t[0]) > 0.99 and abs(w.a[1] - 13.7) < 0.1:
            ZD = -3.3                                            # grade at the door (DTM +1.16 above datum)
            u = u_of(w, (44.4, 13.7))
            blue(K, w, 0, u - 1.1, ZB, ze)
            blue(K, w, u + 1.1, w.L, ZB, ze)
            blue(K, w, u - 1.1, u + 1.1, ZD + 2.6, ze)
            w.quad(K, "lo", CONC, u - 1.1, u + 1.1, ZB, ZD)
            ak.entrance(K, w, u - 1.1, u + 1.1, z=ZD, doors=2, leaf=0.9, head=2.3, top=ZD + 2.6, recess=0.3, glass=CLEAR,
                        frame=MUL, wall=WHITE, stone=CONC)
            CAMERAS["ent_E"] = ((w.p(u + 0.6, 9.0, ZD + 1.7), w.p(u, 0, ZD + 1.2), 24.0), (1024, 640))
        else:
            blue(K, w, 0, w.L, ZB, ze)
            if y < -1 and x > 10:                                 # stair glazing with a white pier [seen sv_S, x +-5 m]
                a, b = span(w, (22.4, -1.6), (24.0, -1.6))
                strip(K, w, a, b, ZB, ze)
                w.box(K, "md", WHITE, b, b + 0.8, ZB, ze - 0.12, 0, 0.5)
    ak.parapet(K, eb, ZE, PAR, CONC, TRIM, ROOF, t=0.3)
    for w in ak.walls(mk.ring(ANNEX)):
        if w.n[0] > 0.9 or w.n[1] > 0.9:
            w.quad(K, "lo", CONC, 0, w.L, ZG, 0.9)
    ak.parapet(K, mk.ring(ANNEX), 0.4, 0.5, CONC, CONC, ROOF, t=0.25)

    # ---- glazed west strip (WS)
    zc = Z_WS - 0.4
    for w in ak.walls(ws):
        x, y = w.p(w.L / 2, 0, 0)[:2]
        if x > -25.7:
            continue
        w.quad(K, "lo", CONC, 0, w.L, ZG, ZB)
        w.quad(K, "lo", TRIM, 0, w.L, zc, Z_WS)
        if y > -51 and x > -27:                                   # dark slot between the strip and the fin [seen ref2]
            with K.tinted(SHADE):
                w.quad(K, "lo", GLASS, 0, w.L, ZB, zc)
        else:
            glazing(K, w, zc)
    ak.parapet(K, ws, zc, 0.4, WHITE, TRIM, ROOF, t=0.2)

    # ---- penthouse (P1): grey over the wing, blue box over the NW block [seen sv_W, sv_N, sv_farW]
    for w in ak.walls(p1):
        x, y = w.p(w.L / 2, 0, 0)[:2]
        if y < -48 or x < -25:                                    # drawn with the faces below
            continue
        if x > -17.1 and y > 2.6:
            blue(K, w, 0, w.L, Z3, ZP)
            k = round(w.L / 3.9)
            for i in range(1, k):                                 # white vertical bars every ~3.9 m
                u = i * w.L / k
                w.box(K, "md", TRIM, u - 0.06, u + 0.06, Z3 + 0.5, ZP - 0.12, 0, 0.11)
        else:
            grey(K, w, 0, w.L, ZT if y > 5 else Z3, ZP)
    ak.parapet(K, p1, Z4, ZP - Z4, WHITE, TRIM, ROOF, t=0.25)

    # ---- rooftop units: louvre screen on the NW block, exhaust stacks on the penthouse box [seen sv_N], unit on the
    # wing penthouse [LiDAR]
    for cx, cy, wd, d, z0, z1 in ((-12.8, 22.4, 9.5, 6.4, Z3, 16.6), (-6.0, 7.9, 3.8, 1.8, Z4, 22.4), (-16.7, -17.0, 2.8, 8.0, Z4, 21.9)):
        ak.prism(K, mk.rect(cx, cy, wd, d), z0, z1, MECH, MECH, tag="lo")
    return K


def strip(K, w, a, b, z0, z1, step=H / 2):
    """Narrow stair glazing with a white transom every `step`."""
    with K.tinted(DARKG):
        w.quad(K, "lo", GLASS, a, b, z0, z1 - 0.12, 0.1)
    for i in range(int(z0 // step) + 1, int((z1 - 0.2) // step) + 1):
        line(K, w, i * step, a, b, 0.07, 0.15)


def bay(K, w, ze):
    """High bay N face [seen sv_N]: concrete fin at the NW corner, stair glazing beside it, big blue-clad door panel."""
    a, b = span(w, (10.8, 29.1), (11.6, 29.1))
    w.box(K, "md", CONC, a, b, ZG, ze - 0.12, 0, 0.9)
    a, b = span(w, (11.7, 29.1), (13.2, 29.1))
    strip(K, w, a, b, ZB, ze)
    a, b = span(w, (16.0, 29.1), (22.8, 29.1))
    for p, q, z in ((0, a, ZB), (b, w.L, ZB), (a, b, 5.2)):
        w.quad(K, "lo", CONC, p, q, z, ze)
    blue(K, w, a, b, ZB, 5.2, lines=False)
    m = (a + b) / 2
    with K.tinted((0.16, 0.24, 0.38)):                            # the overhead door, darker
        w.quad(K, "lo", TRIM, m - 1.7, m + 1.7, ZB, 0.0, 0.07)


def north(K, w):
    """NW block N face [seen sv_N]: blue part with small windows in white boxes, dark glass slot, white part."""
    X = lambda x: u_of(w, (x, 29.7))   # noqa: E731
    e = X(-15.4)
    blue(K, w, 0, e, ZB, ZT, [(0, X(-9.7), h, X(-3.6), X(-8.4), 1.25) for h in HEADS[1:]])
    for h in HEADS[1:]:
        line(K, w, h - 1.25, 0, e)
    w.box(K, "md", TRIM, X(-9.88) - 0.06, X(-9.88) + 0.06, ZB, ZT - 0.12, 0, 0.11)
    with K.tinted(SHADE):
        w.quad(K, "lo", GLASS, e, X(-16.4), ZB, ZT)
    white(K, w, 1.3, 1.55, 0.35, 0.0, u0=X(-16.4), tall=1.0)


def glazing(K, w, zc):
    """Glass wing [seen sv_W, sv_W_road 2023-05; ref2]: per storey a white band at H + k S, thin white bars 1.55 and 3.05 m
    above it, joints every 1.5 m that hardly show. On the S face and the last 7 m of the W face the band opens into two
    thin bars, and so does the bar at 3.05. The rows below 01's band are darker."""
    for a, b, t in ((ZB, H, DARKG), (H, zc, (1, 1, 1))):
        with K.tinted(t):
            w.quad(K, "lo", GLASS, 0, w.L, a, b)
    south_end = w.p(w.L / 2, 0, 0)[1] < -51
    us = u_of(w, (-31.5, -45.0)) if w.L > 30 else (w.L if not south_end else 0.0)
    for h in HEADS:
        for a, b, pair in ((0.0, us, False), (us, w.L, True)):
            if b - a < 0.1:
                continue
            if pair:
                bars = [(h - 0.2, 0.09), (h + 0.2, 0.09), (h + 1.55, 0.09), (h + 2.9, 0.09), (h + 3.2, 0.09)]
            else:
                bars = [(h, 0.46), (h + 1.55, 0.09), (h + 3.05, 0.09)]
            for z, t in bars:
                if z < zc - 0.2:
                    line(K, w, z, a, b, t, 0.14)
    n = round(w.L / 1.5)
    with K.tinted((0.55, 0.6, 0.65)):
        for i in range(1, n):
            w.quad(K, "md", MUL, i * w.L / n - 0.025, i * w.L / n + 0.025, ZB, zc, 0.03)


def neck(K, w):
    """W face of the neck up to the penthouse parapet [seen sv_W, sv_farW]: silver-grey panels, a 9 m wide block of five glass
    rows between thin white bars over the white portal box, louvres near the top. The portal stands 2.7 m clear of the
    wall and takes the main door: pair in the N part of the opening, white frames, transom, sidelights; stair down to
    the plaza (-2.5) with blue rails. Door centre y -0.55, solved from sv_W30 with the camera fixed on two OSM corners
    (OSM node 0.75 m N of it). Engraved school name over the door, two lines and a rule [seen sv_W30, May 2023]."""
    U = lambda y: u_of(w, (-25.6, y))   # noqa: E731
    uc, u0, u1, ub0, ub1, zb, D, top = U(-0.55), U(0.8), U(-3.47), U(2.2), U(-7.0), 6.2, 2.73, 2.65
    w.quad(K, "lo", CONC, 0, w.L, ZG, ZB)
    a, b, za, z1 = U(0.75), U(-8.35), 5.9, 13.2
    with K.tinted(GREY):
        ak.punched(K, w, ZB, ZP, WHITE, [(a, b, za, z1)], GLASS, depth=0.15)
    for z in (z1 - 0.05, *(5 * H - H / 2 * i for i in range(5))):
        w.box(K, "md", TRIM, a, b, z - 0.05, z + 0.05, -0.15, 0.03)
        w.quad(K, "lo_only", TRIM, a, b, z - 0.05, z + 0.05, 0.05)
    with K.tinted((0.6, 0.65, 0.7)):
        for i in range(1, 6):
            u = a + i * (b - a) / 6
            w.quad(K, "hi", MUL, u - 0.025, u + 0.025, za, z1, -0.13)
    for a, b in ((U(1.2), U(-4.7)), (U(-5.2), U(-10.7))):          # louvres [seen sv_farW, 2026-07]
        with K.tinted((0.75, 0.75, 0.75)):
            w.quad(K, "lo", MECH, a, b, 16.5, 17.4, 0.05)

    w2 = archgeo.Wall(w.p(0, D, 0)[:2], w.p(w.L, D, 0)[:2])
    for a, b, z0, z1 in ((ub0, u0, 0, zb), (u1, ub1, 0, zb), (u0, u1, top, zb)):
        w2.quad(K, "lo", WHITE, a, b, z0, z1)
    um, grey_ink = (u0 + u1) / 2, (0.35, 0.36, 0.36)
    for text, z, max_w in (("SCHULICH SCHOOL", 4.39, 3.05), ("OF ENGINEERING", 4.02, 2.92)):
        letters(Pen(K, WHITE), text, w2.p(um, 0.04, z), 0.27, right=w2.t, tint=grey_ink, max_w=max_w)
    with K.tinted(grey_ink):
        w2.quad(K, "md", WHITE, um - 1.52, um + 1.52, 4.325, 4.355, 0.04)
    t = (*w.t, 0)
    for u, f in ((ub0, tuple(-c for c in t)), (ub1, t)):
        K.face("lo", WHITE, [w.p(u, 0, 0), w.p(u, D, 0), w.p(u, D, zb), w.p(u, 0, zb)], f)
    K.face("lo", WHITE, [w.p(ub0, 0, zb), w.p(ub1, 0, zb), w.p(ub1, D, zb), w.p(ub0, D, zb)], (0, 0, 1))
    w.box(K, "lo", CONC, ub0, ub1, -2.6, 0.0, 0, D)
    sa, sb, L, run, n = U(1.8), U(-5.0), 0.6, 0.45, 14
    ak.entrance(K, w2, u0, u1, z=0.05, doors=2, leaf=0.87, at=uc, head=2.15, top=top, recess=0.3, glass=CLEAR,
                frame=TRIM, wall=WHITE, stone=CONC, transom=(0.5, 0.6, 0.75),
                steps=dict(ground=-2.5, n=n, run=run, landing=L, u=(sa, sb)))
    oe = L + (n - 1) * run
    with K.tinted(RAIL):                                          # blue handrails (outer + two inner)
        for u in (sa, uc - 0.45, uc + 3.0, sb):
            zr = lambda o: 0.95 - (min(max(o, L), oe) - L) * (2.55 - 2.55 / n) / (oe - L)   # noqa: E731
            pts = [w2.p(u, L - 0.3, 0.95), w2.p(u, L, 0.95), w2.p(u, oe, zr(oe)), w2.p(u, oe + 0.3, zr(oe))]
            for p, q in zip(pts, pts[1:]):
                ak.rod(K, "hi", TRIM, p, q, 0.025)
            for o in (L - 0.25, L + (oe - L) / 3, L + 2 * (oe - L) / 3, oe + 0.25):
                w2.box(K, "hi", TRIM, u - 0.025, u + 0.025, zr(o) - 1.0, zr(o), o - 0.025, o + 0.025, back=True)


def south(K, w):
    """Wing S face [seen ref2/ref3 2017, sv_S 2023-05]: white fin, glazed column with white bars, blue tower with a white
    line every half storey and four small windows at its W edge, dark joint, grey part with three slot windows."""
    X = lambda x: u_of(w, (x, YS))   # noqa: E731
    w.box(K, "lo", WHITE, X(-25.6), X(-25.05), ZG, Z_FIN, 0, 1.0, back=True)
    with K.tinted(DARKG):
        w.quad(K, "lo", GLASS, X(-25.05), X(-22.4), ZB, ZP)
    for i in range(-3, 17):
        line(K, w, i * H / 2, X(-25.05), X(-22.4), 0.08, 0.12)
    a = X(-22.4)
    blue(K, w, a, X(-14.9), ZB, ZP, [(a, a + 1.75, h, a + 0.75, a + 1.65, 0.95) for h in (*HEADS[1:], HEADS[-1] + S)])
    w.box(K, "md", TRIM, a - 0.1, a, ZB, ZP - 0.12, 0, 0.14)
    with K.tinted(SHADE):
        w.quad(K, "lo", GLASS, X(-14.9), X(-14.5), ZB, ZT)
    grey(K, w, X(-14.5), w.L, ZB, ZT, [(X(-12.55), X(-9.65), h - 0.95, h - 0.05) for h in HEADS[1:]])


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
