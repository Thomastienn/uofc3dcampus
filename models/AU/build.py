"""AU: Aurora Hall mobile exterior on the shared trim sheet. References in refpack/REFS.md.
Uses frame() and run() from models/KA/build.py (same OSM-only residence pipeline).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/AU/build.py"); result = ns["main"]()
"""

import math
import os
import runpy

HERE = os.path.dirname(os.path.abspath(__file__))
KA = runpy.run_path(os.path.join(HERE, "..", "KA", "build.py"))
mk = KA["mk"]

CODE = "AU"
NAME = "Aurora Hall"
O, PTS, SKIRT = KA["frame"](HERE, 392876765)

# Heights above z = 0 [DSM roof 26.8; split by the fitted ref camera, refpack/REFS.md]
L2 = 3.2                        # level 2 floor
STOREY = 2.95                   # 8 upper storeys (9 levels, osm)
ROOF = L2 + 8 * STOREY          # 26.8
TOP = ROOF + 0.4                # parapet
GLASS_TOP = 28.4                # stair glazing stands above the parapet [seen]
SOFFIT = 3.0                    # east tip stands on columns over the entrance [seen]

GREY = (0.80, 0.81, 0.84)
RED = (0.70, 0.05, 0.09)
# One pinwheel side, three times (CCW): long face A, notch, short grey face C, red tip face D
SIDES = [((0, 2), [2, 3], (3, 4), (4, 5)),
         ((5, 6), [6, 7, 8], (8, 9), (9, 10)),
         ((10, 13), [13, 14], (14, 15), (15, 0))]
EAST = 1                        # side whose C and D (and the next side's tip) are open at ground
A_RED = 10.2                    # length of the red zone at the start of A [fit]
A_GLASS = 2.7                   # stair glazing: end of A, the notch, start of C [fit]
C_GLASS = 4.4
A_COLS = [11.3, 14.1, 16.8, 19.5, 22.3, 25.1, 28.0, 31.0, 34.2]     # punched window centres on A [fit]


def level(k):
    """z of upper floor k (0 = level 2)."""
    return L2 + k * STOREY


def window(W, u0, u1, z0, z1):
    W.quad(u0, u1, z0, z1, "glass_pale", off=0.04, tint=(0.72, 0.82, 0.82), fit=True)


def punched(W, u, k, w=1.2):
    window(W, u - w / 2, u + w / 2, level(k) + 0.85, level(k) + 2.3)


def grey(W, u0, u1, z0, z1):
    W.quad(u0, u1, z0, z1, "metal_panel_h", tint=GREY, stack=True)


def red(W, u0, u1, z0, z1, off=0.0):
    W.quad(u0, u1, z0, z1, "neutral", tint=RED, off=off)


def shelf(B, W, u0, u1, z0, z1, depth=0.35):
    """Red box standing out under a ribbon window [seen]."""
    W.quad(u0, u1, z0, z1, "neutral", off=depth, tint=RED)
    for u, flip in ((u0, False), (u1, True)):
        a, b = W.p(u, 0, 0)[:2], W.p(u, depth, 0)[:2]
        mk.Wall(B, *((b, a) if flip else (a, b))).quad(0, None, z0, z1, "neutral", tint=RED)
    ring = mk.ring([W.p(u, o, 0)[:2] for u, o in ((u0, 0), (u1, 0), (u1, depth), (u0, depth))])
    B.poly(ring, z1, "neutral", tint=RED)
    B.poly(ring, z0, "neutral", up=False, tint=RED)


def face_a(B, W, foot):
    """Long face: red tip zone with ribbon windows, then grey with punched windows.
    foot: wall bottom (the skirt, or SOFFIT where this face stands over the open entrance)."""
    end = W.L - A_GLASS
    ground = foot < L2 - 1
    if ground:
        red(W, 0, end, foot, L2)
    else:
        grey(W, 0, end, foot, L2)
    red(W, 0, A_RED, L2, level(7))
    grey(W, 0, A_RED, level(7), TOP)
    grey(W, A_RED, end, L2, TOP)
    for k in range(7):
        window(W, 1.1, 5.0, level(k) + 0.95, level(k) + 2.4)
        shelf(B, W, 0.7, 5.6, level(k) + 0.25, level(k) + 0.9)
        punched(W, 7.2, k)
    punched(W, 7.2, 7)
    for u in A_COLS:
        for k in range(8):
            punched(W, u, k)
    if ground:
        for u in A_COLS:
            window(W, u - 0.6, u + 0.6, 1.1, 2.3)


def face_c(W, foot):
    grey(W, C_GLASS, W.L, foot, TOP)
    punched(W, (C_GLASS + W.L) / 2, 7)


def face_d(B, W, foot):
    """Red tip face: grey level 2 band and top storey, small windows, ribbon windows at the tip."""
    L = W.L
    if foot < L2 - 1:
        red(W, 0, L, foot, L2)
    grey(W, 0, L, max(foot, L2), level(1))
    grey(W, 0, 1.0, level(1), TOP)
    red(W, 1.0, L, level(1), level(7))
    grey(W, 1.0, L, level(7), TOP)
    for k in range(8):
        punched(W, 2.2, k)
    for k in (2, 4, 6, 7):
        punched(W, 8.2, k)
    for k in range(1, 8):
        window(W, 9.6, L - 0.5, level(k) + 0.95, level(k) + 2.4)
        if k < 7:
            shelf(B, W, 9.3, L - 0.05, level(k) + 0.25, level(k) + 0.9)


def glazing(W, u0, u1, foot):
    """Stair bay: tall glazing with red frame lines [seen]."""
    W.quad(u0, u1, foot, GLASS_TOP, "curtain_clear", off=0.0)
    n = max(1, round((u1 - u0) / 1.5))
    for i in range(n + 1):
        u = min(max(u0 + (u1 - u0) * i / n, u0 + 0.08), u1 - 0.08)
        red(W, u - 0.08, u + 0.08, foot, GLASS_TOP, off=0.07)
    for z in [L2 + k * STOREY for k in range(9)] + [GLASS_TOP - 0.15]:
        if z > foot:
            red(W, u0, u1, z - 0.07, z + 0.07, off=0.045)


def along(a, b, d):
    L = math.dist(a, b)
    return a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L


def build():
    B = mk.Builder()
    P = PTS
    tip, back = 10, 12                                   # east tip and where the entrance wall meets side N
    for s, (a, notch, c, d) in enumerate(SIDES):
        A, C, D = mk.Wall(B, P[a[0]], P[a[1]]), mk.Wall(B, P[c[0]], P[c[1]]), mk.Wall(B, P[d[0]], P[d[1]])
        over = s == EAST
        foot = SOFFIT if over else SKIRT
        if s == EAST + 1:                                # side N: its first part is over the entrance
            cut = math.dist(P[tip], P[back])
            mid = along(P[a[0]], P[a[1]], cut)
            H = mk.Wall(B, P[a[0]], mid)
            grey(H, 0, None, SOFFIT, L2)
            red(H, 0, A_RED, L2, level(7))
            grey(H, 0, A_RED, level(7), TOP)
            grey(H, A_RED, None, L2, TOP)
            for k in range(7):
                window(H, 1.1, 5.0, level(k) + 0.95, level(k) + 2.4)
                shelf(B, H, 0.7, 5.6, level(k) + 0.25, level(k) + 0.9)
                punched(H, 7.2, k)
            punched(H, 7.2, 7)
            for u in A_COLS:
                if u + 0.6 <= cut:
                    for k in range(8):
                        punched(H, u, k)
            R = mk.Wall(B, mid, P[a[1]])                 # rest of the face, down to the ground
            end = R.L - A_GLASS
            red(R, 0, end, SKIRT, L2)
            grey(R, 0, end, L2, TOP)
            for u in A_COLS:
                if u - 0.6 >= cut:
                    for k in range(8):
                        punched(R, u - cut, k)
                    window(R, u - cut - 0.6, u - cut + 0.6, 1.1, 2.3)
            glazing(R, end, R.L, SKIRT)
        else:
            face_a(B, A, SKIRT)
            glazing(A, A.L - A_GLASS, A.L, SKIRT)
        for i, j in zip(notch, notch[1:]):
            glazing(mk.Wall(B, P[i], P[j]), 0, math.dist(P[i], P[j]), SKIRT)
        glazing(C, 0, C_GLASS, SKIRT)
        face_c(C, foot)
        face_d(B, D, foot)

    ring = mk.ring([P[i] for i in (0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15)])
    mk.parapet(B, ring, ROOF, h=TOP - ROOF, t=0.35, outer=None, inner="metal_light", cap="metal_light",
               roof="roof_membrane")

    # stair bays above the roof
    cx, cy = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)
    for a, notch, c, d in SIDES:
        face = [along(P[a[1]], P[a[0]], A_GLASS)] + [P[i] for i in notch] + [along(P[c[0]], P[c[1]], C_GLASS)]
        inner = [(x + (cx - x) * 0.18, y + (cy - y) * 0.18) for x, y in (face[-1], face[0])]
        bay = face + inner
        for i in range(len(face) - 1, len(bay)):         # sides and back; the front is glazing() above
            mk.Wall(B, bay[i], bay[(i + 1) % len(bay)]).quad(0, None, ROOF, GLASS_TOP, "metal_panel_h", tint=GREY)
        B.poly(bay, GLASS_TOP, "roof_membrane")

    # east tip: entrance wall, soffit, columns [seen]
    E = mk.Wall(B, P[8], P[back])
    red(E, 0, None, SKIRT, SOFFIT)
    E.quad(1.0, E.L - 5.0, 0.0, SOFFIT - 0.2, "storefront", off=0.04)
    B.poly(mk.ring([P[8], P[9], P[tip], P[back]]), SOFFIT, "concrete", up=False)
    for x, y in ((21.6, -3.2), (27.2, -0.4), (31.9, 1.8), (26.5, 3.2), (21.0, 4.6)):
        mk.prism(B, [(x + 0.35 * math.cos(i * math.pi / 4), y + 0.35 * math.sin(i * math.pi / 4)) for i in range(8)],
                 SKIRT, SOFFIT, "concrete", "concrete")

    # roof plant [DSM 29.6 and 31; Esri aerial]
    pent = mk.ring([(-2.6, -11.5), (-7.0, -8.3), (-8.0, 3.4), (-0.4, 4.5), (9.0, -1.2), (6.9, -8.3), (2.7, -11.5)])
    mk.prism(B, pent, ROOF, 29.5, "louvre_mech", "roof_gravel")
    mk.prism(B, mk.rect(-2.6, -4.8, 6.0, 6.5), 29.5, 31.0, "metal_panel_h", "grey_mid")
    return mk.finish(B, CODE)


# Fitted to refs/view_only/vo_ucal_aurora_exterior.jpg (a cropped banner, so no committed camera or cmp)
VIEW_ONLY = {"loc": [41.65, -35.46, 1.6], "euler": [1.838, 0.015, 0.83], "lens": 16.24}


def main(render=True):
    return KA["run"](CODE, HERE, O, build, 31.0, 0, {}, render, name=NAME,
                     levels={"level2_z": L2, "roof_z": round(ROOF, 2), "plant_z": 31.0, "skirt_z": SKIRT})


if __name__ == "__main__":
    main()
