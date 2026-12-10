"""TI exterior with real depth and library PBR materials (models/_tools/REMODEL.md):
Taylor Institute for Teaching and Learning (Diamond Schmitt / Gibbs Gage, 2016). Spec: refpack/REFS.md.
Entrances (REFS.md): A = OSM main double (NE spine end), B = OSM main hinged (SW spine end), both [seen sv 2026].

Massing: a glazed spine (storefront entrances at both ends) under a glass box that cantilevers past
both ends, between a NW block and a SE block clad in vertical taupe metal panel strips of mixed
shades with recessed windows. The SE block has a raised clerestory middle with a linear skylight.
The spine axis runs ~31 deg north of east; (u, n) below are metres along / across it.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/TI/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: TI.blend, TI.glb (hi), TI_md.glb, TI_lo.glb, meta.json, renders/.
"""

import math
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
REFS = 3                         # committable reference photos in refs/

PANEL, GLASS, BOX_GLASS = "cf_metal_silver", "cf_glass_dark", "cf_glass_skylight"
FRAME, WOOD, LIGHT, ROOF, MECH = "cf_mullion_bronze", "cf_cedar", "cf_metal_white", "cf_roof_white", "cf_rooftop_mech"
LO_MERGE = {GLASS: BOX_GLASS, FRAME: PANEL, WOOD: PANEL, MECH: PANEL, LIGHT: ROOF}   # lo: 3 materials

# -------------------------------------------------------------------- BUILD ----
# z = 0: ground-floor level = LiDAR datum + 0.4 m (1113.01 asl, the NE ground). Roofs [lidar] = DSM
# roof peak - 0.4, plus a 0.4 m parapet; ZB measured on the fitted ref1/ref2 cameras (REFS.md).
ZB = 5.2                         # glass box soffit
ZR, ZT = 14.3, 14.6              # glass box roof, coping
ZSW = 3.7                        # SW entrance head: the sloped wood soffit comes down to it
PAR = 0.4                        # block parapet height above the roof
BOX = (-27.9, 40.7, 7.6, 17.6)   # glass box u0, u1, n0, n1 [plan F02, lidar]
USW, UNE = -19.1, 27.8           # spine storefront lines [plan F01]
A = math.radians(31.0)
TAUPE = (0.8, 0.72, 0.58)       # panel base (lightest strip) on cf_metal_silver
SHADES = (1.0, 0.84, 0.7, 0.56)  # panel strip shades, mixed (ref2, sv_n)
LOWER = (0.5, 4.5)               # ground-storey window row; upper row head = top - 1.3
# window share per facing, (ground, upper): NW sv_n 2026, NE ref1 / sv_ne 2019, SW ref2 / sv_w, SE sv_se (part inferred)
WWR = {"+n": (0.35, 0.45), "+u": (0.5, 0.5), "-u": (0.1, 0.15), "-n": (0.35, 0.3)}


def xy(u, n):
    return (u * math.cos(A) - n * math.sin(A), u * math.sin(A) + n * math.cos(A))


def ring_un(pts):
    return mk.ring([xy(*p) for p in pts])


def rect(u0, u1, n0, n1):
    return ring_un([(u0, n0), (u1, n0), (u1, n1), (u0, n1)])


def walls_un(pts):
    return ak.walls(ring_un(pts))


def facing(w):
    nu = w.n[0] * math.cos(A) + w.n[1] * math.sin(A)
    nn = -w.n[0] * math.sin(A) + w.n[1] * math.cos(A)
    return ("+u" if nu > 0 else "-u") if abs(nu) > abs(nn) else ("+n" if nn > 0 else "-n")


def at(w, u, n):
    """Wall-local u of the model point (u, n) projected on wall w."""
    x, y = xy(u, n)
    return (x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1]


def clad(K, w, top, rng, rows=None, wwr=None, extra=()):
    """Panel-strip wall 0..top: ~1.2 m strips in mixed shades (md, 3 cm proud on solid parts),
    light accent bars (hi), recessed windows 1-2 strips wide (md; columns mostly shared by both
    storeys, ref1). lo: flat wall + flat glass per window, a local stand-in (kit gap 1: punched's
    lo band would glaze the whole span between the first and last window)."""
    k = max(1, round(w.L / 1.2))
    s = w.L / k
    rows = rows or [LOWER, (6.2, top - 1.3)]
    wwr = wwr or WWR[facing(w)]
    col = [0 < i < k - 1 and rng.random() < min(1.0, max(wwr) * 1.5) for i in range(k)]
    has = [[col[i] and rng.random() < r / max(wwr) for i in range(k)] for r in wwr]
    ops = list(extra)                                   # door openings (entrance() fills them)
    for (za, zb), h in zip(rows, has):
        i = 0
        while i < k:
            if h[i]:
                j = i
                while j + 1 < k and h[j + 1] and j - i < 1:
                    j += 1
                ops.append((i * s + 0.08, (j + 1) * s - 0.08, za, zb))
                i = j + 1
            else:
                i += 1
    keep = {key: len(K.parts[key]) for key in (("lo_only", PANEL), ("lo_only", GLASS))}
    ak.punched(K, w, 0, top, PANEL, ops, GLASS, depth=0.22, mullion=s, frame=FRAME)
    for key, n in keep.items():                         # drop punched's lo_only bands
        del K.parts[key][n:]
        del K.cols[key][n:]
    w.quad(K, "lo_only", PANEL, 0, w.L, 0, top)
    for a, b, za, zb in ops:
        w.quad(K, "lo_only", GLASS, a, b, za, zb, o=0.03)
    for i in range(k):                                  # shaded strips and accent bars on solid parts
        a, b = i * s + 0.04, (i + 1) * s - 0.04
        segs, z = [], 0.0
        for za, zb in sorted((o[2], o[3]) for o in ops if o[0] < b and o[1] > a):
            segs.append((z, za - 0.05))
            z = zb + 0.05
        segs.append((z, top - 0.12))
        shade = rng.choice(SHADES)
        for za, zb in segs:
            if zb - za < 0.3:
                continue
            if shade < 1.0:
                with K.tinted((shade,) * 3):
                    w.quad(K, "md", PANEL, a, b, za, zb, o=0.03)
            if zb - za > 1.5 and rng.random() < 0.5:
                z = rng.uniform(za + 0.3, zb - 0.8)
                w.box(K, "hi", LIGHT, a + 0.02, b - 0.02, z, z + 0.42, 0.03, 0.06)


def door(K, w, un, nn, z=0.0, steps=None):
    """Plain grey flush single door (opaque panel leaf, no glazing) at model (u, n); returns its clad hole."""
    c = at(w, un, nn)
    a, b = c - 0.55, c + 0.55
    ak.entrance(K, w, a, b, z=z, doors=1, leaf=0.9, head=z + 2.2, top=z + 2.2, recess=0.15, glass=PANEL,
                frame=PANEL, steps=steps and steps | dict(u=(a - 0.3, b + 0.3)))
    return (a, b, z, z + 2.3)


def storefront(K, w, z1, u0=0.0, u1=None):
    ak.curtain(K, w, 0, z1, GLASS, FRAME, u0=u0, u1=u1, mullion=1.5, transoms=[2.6] if z1 > 3 else [])


def build():
    K = ak.Kit()
    rng = random.Random(7)
    K.tint[PANEL] = TAUPE
    K.tint[ROOF] = (0.88, 0.88, 0.87)
    K.tint[BOX_GLASS] = (0.9, 0.97, 0.95)              # pale green-grey reflective glass (ref1, ref2)
    K.tint[WOOD] = (0.9, 0.62, 0.42)                    # copper-toned wood soffit (ref2)
    K.tint[LIGHT] = (0.93, 0.9, 0.84)

    # NW block [plan F02]: main block + SW wing with bronze fins, roof 11.1 [lidar]
    hnw = 11.1
    nw = [(24.0, 17.65), (23.9, 36.2), (-11.2, 36.3), (-11.2, 24.85), (-20.8, 24.9), (-20.8, 17.65)]
    for w in walls_un(nw):
        f = facing(w)
        if f == "-n":                                   # against the spine/box: only the SW sliver shows
            w.quad(K, "lo", PANEL, at(w, -20.8, 17.65), at(w, USW + 0.05, 17.65), 0, ZB)
        elif f == "-u" and w.L < 8:                     # wing SW face: dark glass behind bronze fins (sv_w)
            ak.curtain(K, w, 0, hnw, GLASS, FRAME, mullion=1.8, transoms=[ZB])
            w.quad(K, "lo", PANEL, 0, w.L, hnw, hnw + PAR)
            for i in range(11):
                u = 0.3 + i * (w.L - 0.6) / 10
                w.box(K, "md", FRAME, u - 0.07, u + 0.07, 0.15, hnw + 0.2, 0.05, 0.65)
        elif f == "+u" and w.L > 10:                    # NE face: narrow grey single door ~6 m from entrance A [seen sv 2026-05]
            clad(K, w, hnw + PAR, rng, extra=[door(K, w, 24.0, 19.6)])
        else:
            clad(K, w, hnw + PAR, rng)
    ak.parapet(K, ring_un(nw), hnw, PAR, PANEL, PANEL, ROOF)
    ak.prism(K, rect(15.5, 22.5, 18.6, 24.4), hnw, 12.5, MECH, ROOF)     # stair/lift penthouse [lidar, plan]

    # SE block: SW strip (roof 10.3), raised middle (13.1, juts 0.9 m on the SE face), NE strip (11.1) [lidar, plan]
    hsw, hhi, hne = 10.3, 13.1, 11.1
    sw = [(-11.0, -20.3), (-3.3, -20.3), (-3.3, 7.55), (-11.1, 7.55), (-11.0, -11.2), (-9.3, -11.2),
          (-9.3, -16.6), (-11.0, -16.6)]
    mid = [(-3.4, -21.2), (16.5, -21.2), (16.5, 7.55), (-3.4, 7.55)]
    ne = [(16.4, -20.4), (30.3, -20.4), (30.3, 7.55), (16.4, 7.55)]
    for pts, h in ((sw, hsw), (ne, hne)):
        for w in walls_un(pts):
            f = facing(w)
            if w.L < 2.0:                               # SW notch jambs
                w.quad(K, "lo", PANEL, 0, w.L, 0, h + PAR)
            elif f == "+n":                             # against the box; NE recess under the cantilever
                if pts is ne:
                    w.quad(K, "lo", PANEL, at(w, 30.3, 7.55), at(w, UNE - 0.05, 7.55), 0, ZB)
            elif (f == "+u") != (pts is sw):            # outer end faces; the inner ends sit in the middle
                clad(K, w, h + PAR, rng)
            elif f == "-n" and pts is sw:               # grey panel leaf + 3 concrete steps [seen sv 2026-05]
                clad(K, w, h + PAR, rng, extra=[door(K, w, -7.2, -20.3, 0.5, dict(ground=0.0, n=3, landing=1.2))])
            elif f == "-n":
                clad(K, w, h + PAR, rng)
        ak.parapet(K, ring_un(pts), h, PAR, PANEL, PANEL, ROOF)
    for w in walls_un(mid):
        f = facing(w)
        if f == "-n":
            clad(K, w, hhi + PAR, rng, rows=[LOWER, (6.2, 9.8), (11.0, 12.9)], wwr=(0.35, 0.3, 0.45))
        elif f in ("-u", "+u"):                         # clerestory ribbon above the low roofs (ref2, satellite)
            z0 = (hsw if f == "-u" else hne) + PAR
            w.quad(K, "lo", PANEL, 0, w.L, 0, z0)
            ak.punched(K, w, z0, hhi + PAR, PANEL, [(1.2, w.L - 1.0, z0 + 0.5, hhi - 0.2)], GLASS,
                       depth=0.2, mullion=1.5, frame=FRAME)
    ak.parapet(K, ring_un(mid), hhi, PAR, PANEL, PANEL, ROOF)
    ak.skylight(K, rect(5.9, 7.1, -19.0, 5.0), hhi, 0.35, BOX_GLASS, PANEL)            # linear skylight [sat]

    # spine ground storey: storefront entrances under both cantilevers [plan F01, ref1, ref2]
    for w in walls_un([(USW, 8.5), (-11.05, 8.5), (-11.05, 7.6), (UNE, 7.6), (UNE, 17.6), (USW, 17.6)]):
        f = facing(w)
        if f == "-u" and w.L > 5:                       # entrance B: door pair under the soffit [seen sv 2026-07]
            c = at(w, USW, 13.9)
            a, b = c - 1.4, c + 1.4
            a, b = min(a, b), max(a, b)
            storefront(K, w, ZSW, 0, a)
            storefront(K, w, ZSW, b)
            ak.entrance(K, w, a, b, doors=2, leaf=0.95, head=2.4, top=ZSW, recess=0.3, glass=GLASS, frame=FRAME)
        elif f == "-u":
            storefront(K, w, ZB)
        elif f == "+u":                                 # entrance A: deep recess, double leaf, sidelights, transom,
            c = at(w, UNE, 12.8)                        # glazed screen to the soffit, 2 angled rust-red posts [seen sv 2026-05]
            a, b = min(c - 1.8, c + 1.8), max(c - 1.8, c + 1.8)
            storefront(K, w, ZB, 0, a)
            storefront(K, w, ZB, b)
            ak.entrance(K, w, a, b, doors=2, leaf=0.95, head=2.4, top=ZB, recess=1.0, glass=GLASS, frame=FRAME)
            with K.tinted((0.85, 0.38, 0.3)):           # rust-red posts lean in toward the soffit
                for u in (a - 0.2, b + 0.2):
                    ak.rod(K, "md", WOOD, w.p(u, 1.0, 0.0), w.p(u, 0.05, ZB), 0.15)
        elif f == "+n":
            storefront(K, w, ZB, 0, at(w, 23.95, 17.6))
        elif w.L < 12:
            storefront(K, w, ZB)

    # glass box: curtain wall in three rows, light frame and coping, cantilevers at both ends
    u0, u1, n0, n1 = BOX
    box = rect(u0, u1, n0, n1)
    for w in ak.walls(box):
        ak.curtain(K, w, ZB, ZT - 0.3, BOX_GLASS, LIGHT, mullion=1.65, transoms=[8.3, 11.3], bar=(0.08, 0.15))
        w.quad(K, "lo", LIGHT, 0, w.L, ZT - 0.3, ZT)
    ak.parapet(K, box, ZR, ZT - ZR, LIGHT, LIGHT, ROOF, t=0.25)
    K.poly("lo", LIGHT, rect(UNE, u1, n0, n1), ZB, up=False)               # NE soffit, light (ref1)
    K.poly("lo", WOOD, rect(USW, -11.05, n0, 8.5), ZB, up=False)
    a0, a1, b0, b1 = xy(u0, n0), xy(u0, n1), xy(USW, n0), xy(USW, n1)
    K.face("lo", WOOD, [(*a0, ZB), (*b0, ZSW), (*b1, ZSW), (*a1, ZB)], (0, 0, -1))   # SW sloped soffit (ref2)
    for (p, q), sgn in (((a0, b0), -1), ((a1, b1), 1)):
        K.face("lo", WOOD, [(*p, ZB), (*q, ZB), (*q, ZSW)], (-math.sin(A) * sgn, math.cos(A) * sgn, 0))

    # rooftop units [inferred from small satellite marks]
    for (cu, cn), h in (((25.0, -6.0), hne), ((8.0, 31.0), hnw), ((-4.0, 29.0), hnw)):
        ak.prism(K, rect(cu - 1.0, cu + 1.0, cn - 0.7, cn + 0.7), h, h + 0.9, MECH, MECH, tag="hi")
    return K


# Cameras. Committable photos: mk.fit_camera on (u, n, z) -> px correspondences at the committed size
# (points from the previous model, whose z frame is within 0.05 m of this one).
def _fit(pts, size, guess):
    return mk.fit_camera([(*xy(u, n), z) for (u, n, z), _ in pts], [q for _, q in pts], size, guess)


REF1 = [((40.7, 7.6, 14.5), (435, 149)), ((40.7, 7.6, 5.2), (435, 292.5)), ((40.7, 17.6, 14.5), (495, 187.5)),
        ((40.7, 17.6, 5.2), (495, 297.5)), ((30.3, 7.6, 0), (320, 367.5)), ((30.3, 7.6, 14.5), (320, 180))]
REF2 = [((-27.9, 17.6, 14.5), (113, 54)), ((-27.9, 7.6, 14.5), (258, 44)), ((-11.0, -20.4, -0.5), (632, 263)),
        ((-20.8, 24.9, -0.5), (72, 273)), ((-20.8, 17.8, -0.5), (150, 272))]


def _lift(fit, dz):
    """Camera fitted below the z = 0 render ground (street below the plaza): raise it for the render."""
    up = lambda p: (p[0], p[1], p[2] + dz)
    return (up(fit["loc"]), up(fit["target"]), fit["lens"])


CAMERAS = {
    "ref1_east": (_fit(REF1, (768, 469), ((58.3, 12.0, 1.6), (26.2, 25.9, 8.7), 24.0)), (768, 469)),
    "ref2_sw": (_lift(_fit(REF2, (768, 432), ((-56.0, -36.0, 1.6), (0.0, 5.0, 6.0), 26.0)), 1.0), (768, 432)),
}
# View-only: Street View / UC Geospatial panos (refs/view_only/sv/, 1280x800 screenshots), z = LiDAR ground + 2.5
VIEWS = {
    "sv_sw": ak.sv_cam(-47.96, -18.90, 1.6, 55.61, 0, 75, (1280, 800)),
    "sv_n": ak.sv_cam(-13.3, 47.4, 2.6, 150, 8, 90, (1280, 800)),
    "sv_w": ak.sv_cam(-43.6, 13.1, 2.0, 60, 10, 90, (1280, 800)),
    "sv_nedoor": ak.sv_cam(34.1, 39.8, 2.5, 239, -2, 30, (1280, 534)),   # entrance A, pano 2026-05
    "sv_swdoor": ak.sv_cam(-23.06, -19.4, 2.2, 345, -3, 30, (1280, 534)),
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 252.0), (768, 768)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Taylor Institute for Teaching and Learning", storeys=2)


if __name__ == "__main__":
    main()
