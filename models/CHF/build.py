"""CHF (Craigie Hall Block F) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHF/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHF.blend, CHF.glb (hi), CHF_md.glb, CHF_lo.glb, meta.json, renders/.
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
REFS = 2                         # committable reference photos in refs/


def _kv(x, y, heading, pitch, lens, h=1.5):
    """Camera from a KartaView GPS position and heading (model frame), pitched up."""
    hd, pt = math.radians(heading), math.radians(pitch)
    tgt = (x + 30 * math.sin(hd) * math.cos(pt), y + 30 * math.cos(hd) * math.cos(pt), h + 30 * math.sin(pt))
    return ((x, y, h), tgt, lens)


CAMERAS = {
    "ref1_kv_131271777": (_kv(-20.0, -23.0, 87.0, 15.0, 26.5), (768, 576)),
    "ref2_kv_225111615": (_kv(-13.5, -6.0, 329.0, 8.0, 26.0), (768, 432)),
}
VIEWS = {
    "vo_kv611": (_kv(-16.3, -26.3, 71.3, 8.0, 26.0), (768, 432)),
    # top-down against refs/view_only/vo_esri.jpg (x -30..28, y -36..36 m, 580 x 720 px)
    # Street View eQrdQ_h69Of1vdAI6QuJYQ, 2014-05, h150 vfov80 (screenshot 1463x674; z = ground + 2.5 m)
    "vo_sv_NW": (ak.sv_cam(-22.16, 42.0, 2.5, 150, 1, 80, (1086, 500))),
    "vo_top": (((-1.0, 0.0, 400.0), (-1.0, 0.001, 0.0), 200.0), (580, 720)),
}
LO_MERGE = {"cf_precast_cream": "cf_aggregate", "cf_trim_white": "cf_aggregate",
            "cf_trim_dark": "cf_glass_dark", "cf_rooftop_mech": "cf_roof_grey"}

# -------------------------------------------------------------------- BUILD ----
# Craigie Hall Block F (1966): long two-storey bar on the W side of the Craigie Hall complex.
# NW part offices (punched windows, thin pilasters on ~3 m bays), SE part room 101 under the
# raked hall 202 (blank exposed-aggregate panels between broad fins). CHG links to the E face,
# CHE abuts most of the SE end.
# Footprint: plan floor 01 outline (data/layout.json placement), E zigzag of the hall part
# straightened (its steps are the fins). Ring CCW from the N corner.
A, B = (-10.35, 30.66), (-23.78, 23.08)              # N and W corners
RING = [A, B, (-10.35, -0.86), (-9.33, -2.12), (-8.71, -1.76), (-6.35, -5.88), (-6.98, -6.24),
        (-6.41, -7.74), (7.5, -31.53), (18.51, -25.43), (18.09, -24.69), (20.56, -23.31),
        (9.48, -4.18), (0.43, 12.35)]
AX, AV = (0.4887, -0.8724), (0.8724, 0.4887)          # along the bar (NW->SE), across it (W->E)

# Entrances (OSM nodes in data/osm_paths.json, entrance=yes, no door tags):
#  ent_NW: NW end, node (-14.2, 28.1) 0.4 m from the wall at u 4.6 [OSM position]. Look [seen sv 2014-05,
#          pano eQrdQ_h69Of1vdAI6QuJYQ h150]: ONE single steel door ~1.1 m wide x 2.1 m, light grey frame, two
#          dark lites (tall upper, small lower), no transom, ~0.1 m reveal, short landing + 2 low steps
#          to the plaza, no canopy, no rails. Replaces the inferred 2-leaf storefront.
#  ent_W: junction recess back wall, node (-7.4, -4.2) at the wall midpoint [OSM position]; corridor 111Z
#          glazed pair under a dark canopy [plan, inferred look].
# Not modelled: (-49.8, -29.1) entrance=main is >30 m from this footprint; (13.3, -1.0) and (17.6, 1.3) are
# access=private; (7.5, -38.3), (11.3, -44.2), (21.9, -25.4) lie off the footprint (CHE/CHG side).
_W = ak.walls(mk.ring(RING))
CAMERAS |= {"ent_NW": ((_W[0].p(5.5, 9.0, 1.7), _W[0].p(4.7, 0, 1.2), 24.0), (1024, 640)),
            "ent_W": ((_W[4].p(3.5, 8.0, 1.7), _W[4].p(2.4, 0, 1.4), 24.0), (1024, 640))}

Z0 = -0.3            # plinth below the walk (ground +-0.1 m around the building) [lidar]
Z2 = 4.3             # floor 02 [inferred]
ROOF = 8.7           # roof membrane, DSM peak 8.9 m above datum, floor 01 ~0.15 m over it [lidar]
TOP = 9.15           # parapet top [lidar, seen: thin coping flush with the pilasters]
HEIGHT = TOP
W01, W02 = (1.0, 2.9), (5.5, 7.5)                    # window sill/head per storey [seen W floor 02]


def bays(L, n):
    return [(L * i / n, L * (i + 1) / n) for i in range(n)]


def win_wall(K, w, ops, pil=None, hole=None):
    """Punched precast wall with white-framed windows; lo gets one flat window per opening
    (local stand-in: the kit's lo band would read as a ribbon window). pil = pilaster u's.
    hole = (u0, u1, top): left empty from the plinth to `top` for ak.entrance (ops above it are kept)."""
    before = {k: len(v) for k, v in K.parts.items() if k[0] == "lo_only"}
    kw = dict(depth=0.2, frame="cf_trim_white", sill="cf_precast_cream")
    if hole is None:
        ak.punched(K, w, Z0, TOP, "cf_aggregate", ops, "cf_glass_dark", **kw)
    else:
        a, b, top = hole
        ak.punched(K, w, Z0, TOP, "cf_aggregate", [o for o in ops if o[1] <= a], "cf_glass_dark", u0=0, u1=a, **kw)
        ak.punched(K, w, Z0, TOP, "cf_aggregate", [o for o in ops if o[0] >= b], "cf_glass_dark", u0=b, u1=w.L, **kw)
        ak.punched(K, w, top, TOP, "cf_aggregate", [o for o in ops if a <= o[0] and o[1] <= b], "cf_glass_dark",
                   u0=a, u1=b, **kw)
        w.quad(K, "md", "cf_aggregate", a, b, Z0, 0.0)
    for k in [k for k in K.parts if k[0] == "lo_only"]:
        del K.parts[k][before.get(k, 0):]
        del K.cols[k][before.get(k, 0):]
    if hole is None:
        w.quad(K, "lo_only", "cf_aggregate", 0, w.L, Z0, TOP)
    else:
        w.quad(K, "lo_only", "cf_aggregate", 0, a, Z0, TOP)
        w.quad(K, "lo_only", "cf_aggregate", b, w.L, Z0, TOP)
        w.quad(K, "lo_only", "cf_aggregate", a, b, top, TOP)
        w.quad(K, "lo_only", "cf_aggregate", a, b, Z0, 0.0)
    for o in ops:
        w.quad(K, "lo_only", o[4] if len(o) > 4 else "cf_glass_dark", o[0], o[1], o[2], o[3], o=0.02)
        if len(o) == 4:                                  # transom a third down from the head
            zt = o[3] - (o[3] - o[2]) / 3
            w.box(K, "hi", "cf_trim_white", o[0], o[1], zt - 0.03, zt + 0.03, -0.2, -0.15)
    if pil:
        ak.piers(K, w, pil, 0.3, Z0, TOP - 0.12, 0.25, "cf_precast_cream")


def blank_hole(K, w, a, b, top, spec):
    """Blank wall in `spec` (material, tint) with an empty hole a..b up to `top` for ak.entrance."""
    with K.tinted(spec[1]):
        for u0, u1, z0 in ((0, a, Z0), (b, w.L, Z0), (a, b, top)):
            w.quad(K, "lo", spec[0], u0, u1, z0, TOP)
        w.quad(K, "md", spec[0], a, b, Z0, 0.0)
        w.quad(K, "lo_only", spec[0], a, b, Z0, 0.0)


def office_face(K, w, n, rows, skip=(), extra=(), hole=None):
    """n pilaster bays, a 1.2 m window centred in each bay per row (z0, z1), minus `skip` (bay, row)."""
    ops = [((a + b) / 2 - 0.6, (a + b) / 2 + 0.6, *r) for i, (a, b) in enumerate(bays(w.L, n))
           for j, r in enumerate(rows) if (i, j) not in skip] + list(extra)
    pil = [0.15] + [w.L * i / n for i in range(1, n)] + [w.L - 0.15]
    win_wall(K, w, ops, pil, hole)


def fins(K, w, pitch):
    """Blank exposed-aggregate wall between broad fins (hall part) [seen W]."""
    w.quad(K, "lo", "cf_aggregate", 0, w.L, Z0, TOP)
    n = max(1, round(w.L / pitch))
    ak.piers(K, w, [0.3 + (w.L - 0.6) * i / n for i in range(n + 1)], 0.6, Z0, TOP - 0.12, 0.45, "cf_precast_cream")


def roof_line(K, u, half=0.2, h=0.12):
    """Transverse roof expansion joint at u metres along the bar from the W corner [sat]."""
    def p(v):
        return (B[0] + u * AX[0] + v * AV[0], B[1] + u * AX[1] + v * AV[1])
    vs = [v / 10 for v in range(0, 200) if ak.inside(p(v / 10), RING)]
    j = ak.walls([p(vs[0] + 0.4), p(vs[-1] - 0.4)])[0]
    j.box(K, "hi", "cf_roof_grey", 0, j.L, ROOF, ROOF + h, -half, half, back=True)


def build():
    K = ak.Kit()
    K.tint["cf_aggregate"] = (1.0, 0.95, 0.93)           # light grey-beige aggregate [seen ref1: lit panel 186,175,163]
    K.tint["cf_precast_cream"] = (0.97, 0.95, 0.9)
    ring = mk.ring(RING)
    w = ak.walls(ring)
    # NW end (plaza): blank painted grey block wall, no windows or pilasters, one single door [seen sv 2014-05]
    GREY = ("cf_precast_cream", (0.84, 0.84, 0.86))
    blank_hole(K, w[0], 4.1, 5.3, 2.2, GREY)
    ak.entrance(K, w[0], 4.1, 5.3, doors=1, leaf=1.0, at=4.7, head=2.1, top=2.2, recess=0.1, glass="cf_glass_dark",
                frame=("cf_precast_cream", (0.85, 0.87, 0.9)), wall=GREY, stone=("cf_precast_cream", (0.8, 0.8, 0.8)),
                steps=dict(ground=-0.3, n=2, run=0.35, landing=0.9, u=(3.6, 5.8)))
    office_face(K, w[1], 9, [W02])                       # W office wing: floor 02 only [seen]
    for i in (2, 3, 5, 6):                               # junction recess returns
        w[i].quad(K, "lo", "cf_aggregate", 0, w[i].L, Z0, TOP)
    # recess back wall: glazed entrance off corridor 111Z, window above [plan, inferred]
    win_wall(K, w[4], [(1.8, 3.0, *W02)], hole=(0.9, 3.85, 2.7))
    ak.entrance(K, w[4], 0.9, 3.85, doors=2, head=2.4, top=2.7, recess=0.25, glass="cf_glass_dark",
                frame="cf_trim_dark", wall="cf_aggregate", stone="cf_precast_cream",
                canopy=dict(out=0.6, z=3.1, thick=0.2, u=(0.05, w[4].L - 0.05), mat="cf_trim_dark"))
    fins(K, w[7], 2.5)                                   # W hall face [seen ref1]
    for i in (8, 9, 10, 12):                             # SE end against CHE, E face at the CHG link
        w[i].quad(K, "lo", "cf_aggregate", 0, w[i].L, Z0, TOP)
    fins(K, w[11], 2.5)                                  # E hall face [plan zigzag = fins; blank inferred]
    office_face(K, w[13], 7, [W01, W02])                 # E office wing to the courtyard [inferred]
    ak.parapet(K, ring, ROOF, TOP - ROOF, "cf_aggregate", "cf_precast_cream", "cf_roof_grey", t=0.3)
    for u in (16.0, 32.0, 35.5, 50.0):
        roof_line(K, u)
    with K.tinted((0.85, 0.85, 0.85)):
        for c in ((-1.7, 6.6), (-2.7, 0.2)):              # roof hatches [sat]
            ak.prism(K, mk.rect(*c, 1.2, 1.2, -60.7), ROOF, ROOF + 0.7, "cf_rooftop_mech", "cf_rooftop_mech",
                     tag="hi")
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 240, 28), (640, 480)), **CAMERAS}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Craigie Hall Block F",
                  osm_context="way/4973053 (Craigie Hall, all blocks; cross-check)",
                  footprint="plan floor 01 outline (layout.json); party walls with CHG (E link) and CHE (SE end)",
                  storeys=2,
                  notes="W face from KartaView photos (2017-18); NW end seen in a 2014 Street View shot; E face and W junction entrance inferred; heights from NRCan LiDAR")


if __name__ == "__main__":
    main()
