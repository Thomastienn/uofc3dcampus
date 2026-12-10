"""MSC (MacEwan Student Centre) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MSC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path);
MSC_VIEW_ONLY=1 also renders the Street View / satellite check cameras (renders/*.png, gitignored).
Outputs in OUT: MSC.blend, MSC.glb (hi), MSC_md.glb, MSC_lo.glb, meta.json, renders/.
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
REFS = 1                         # committable reference photos in refs/

# Building grid frame: the plan is laid out on a grid rotated 28.8 deg from east. u runs along
# the long SE/NW walls (towards NE), v towards NW. Every ring below is in (u, v); L() turns a
# point into the model frame (x east, y north, origin = OSM vertex centroid).
_A = math.atan2(0.482, 0.876)
EU, EV = (math.cos(_A), math.sin(_A)), (-math.sin(_A), math.cos(_A))
GRID_DEG = math.degrees(_A)


def L(u, v):
    return (u * EU[0] + v * EV[0], u * EU[1] + v * EV[1])


def ring(pts):
    assert mk.area(pts) > 0, "(u, v) rings are CCW"       # rotation keeps the order, so edge i matches
    return [L(*p) for p in pts]


# Cameras: name -> ((loc, target, lens_mm) or fit dict, (w, h)).
# ref1 (Msc_summer.jpg, 300x400, public domain, c. 2005): SE glass drum with tower SE2 at right.
# Hand-placed from the drum width (155 px), drum-tower angle and the horizon; no fixed corners to fit.
# The photo predates the renovation: its drum is about 10 m tall, today's (LiDAR 2020, Street View) 12.9 m.
CAMERAS = {"ref1_msc_summer": (((*L(-19.16, -51.34), 1.6), (*L(-6.47, -35.89), 4.34), 48.0), (300, 400))}


def eye(u, v, du, dv, z=1.7):
    """Eye-level camera at grid (u + du, v + dv) looking at the door at (u, v)."""
    return (((*L(u + du, v + dv), z), (*L(u, v), 1.5), 24.0), (1024, 640))


# Entrance review cameras, eye level, 11 m out. ent_SE_D is the before/after pair.
CAMERAS |= {"ent_SE_D": eye(-14.1, -35.6, 1.5, -11.0), "ent_SE_C": eye(-2.9, -35.6, 1.5, -11.0),
            "ent_SE_E": eye(-27.35, -34.1, 3.0, -10.0), "ent_NW_A": eye(-15.4, 38.3, -1.5, 11.0),
            "ent_NW_B": eye(-4.2, 38.3, 1.5, 11.0), "ent_NE_G": eye(31.4, 26.8, 2.0, 10.0)}


def _sv(x, y, heading, pitch, vfov, z=2.5):
    """Street View screenshot (1600 x 1000; Google's `fov` is vertical) -> camera at 768 x 480."""
    h, p = math.radians(heading), math.radians(pitch)
    d = (math.sin(h) * math.cos(p), math.cos(h) * math.cos(p), math.sin(p))
    lens = 18.0 / (1.6 * math.tan(math.radians(vfov) / 2))
    return (((x, y, z), (x + 50 * d[0], y + 50 * d[1], z + 50 * d[2]), lens), (768, 480))


# View-only checks (Google Street View 2022/2026, Esri imagery): refs/view_only/, never committed.
# Position from the panorama URL; z = LiDAR ground at the panorama + 2.5 m (the URL altitude is
# 1-2 m higher, probably a different datum).
VIEW_ONLY = {"vo_sv_se_g": _sv(29.4, -55.8, 300, 22, 60, 4.6), "vo_sv_nw2": _sv(-54.2, 37.2, 140, 18, 60, 4.9),
             "vo_sv_n2": _sv(-0.5, 64.8, 175, 18, 60, 5.2),
             # pano K024iQmCGemxJE5BV-hqFQ (51.0777032,-114.1315345), May 2014, 1463x674; fov is vertical (checked against the drum width)
             "vo_sv_se_h331": ak.sv_cam(12.3, -56.1, 2.5, 331, 0, 80, (768, 354)),
             "vo_sv_se_h345": ak.sv_cam(12.3, -56.1, 2.5, 345, 0, 35, (768, 354)),
             "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 194.0), (768, 768)),
             "vo_se_high": (((70.0, -120.0, 60.0), (2.0, -10.0, 6.0), 35.0), (768, 480))}
if os.environ.get("MSC_VIEW_ONLY"):
    CAMERAS.update(VIEW_ONLY)
LO_MERGE = {"cf_concrete_grey": "cf_precast_cream", "cf_rooftop_mech": "cf_roof_grey",
            "cf_glass_dark": "cf_glass_blue", "cf_mullion_bronze": "cf_glass_blue",
            "cf_mullion_silver": "cf_glass_blue"}

# -------------------------------------------------------------------- BUILD ----
# MacEwan Student Centre (1987, Maurice Sunderland Architecture): terraced cream precast block.
# Every outer edge: F1 glazing recessed behind cream piers under a deep cream band, F2 ribbon
# window, cream band; F3 and F4 rise from a cream upstand as glazing leaning in under a bronze
# fascia. Half-round concrete stair towers and glass drums mark the SE and NW entrances; oval
# vault skylight on the F4 roof. See refpack/REFS.md.
CREAM, CONC, ROOF = "cf_precast_cream", "cf_concrete_grey", "cf_roof_grey"
GLASS, DARK = "cf_glass_blue", "cf_glass_dark"
BRONZE, SILVER, MECH = "cf_mullion_bronze", "cf_mullion_silver", "cf_rooftop_mech"

# Heights: NRCan HRDEM 1 m DSM (2020) minus the SE plaza grade 1109.25 m [lidar].
Z1, Z2, Z3, Z4, ROOF4 = 0.0, 4.5, 8.9, 12.9, 17.3   # floors F1-F4 and the F4 roof
SOFFIT = 3.4                     # F1 glazing head under the deep cream band [seen]
RIB = (5.2, 7.6)                 # F2 ribbon window [seen]
UPSTAND, LEAN, FASCIA = 0.9, 1.3, 0.6   # F3/F4 cream upstand, sloped glazing lean, bronze fascia
RECESS = 1.2                     # F1 glazing behind the pier line
TOWER_TOP, DRUM_TOP, BAY_TOP = 16.1, 12.3, 12.9
MH_GAP = 0.05                    # keep clear of MacEwan Hall (separate model) on the NE side

# Rings in (u, v), split where a storey above starts or stops, so that an edge is either wholly
# shared with the storey above or not at all [OSM, lidar, satellite].
R1 = [(-45.6, -34.1), (-41.0, -34.1), (-21.2, -34.1), (-21.2, -35.6), (2.3, -35.6), (2.3, -33.6), (27.0, -33.6),
      (29.5, -33.6), (48.9, -33.6), (48.6, -23.0), (47.7, 9.0), (37.8, 9.0), (37.8, 23.3), (36.6, 23.3),
      (36.6, 26.8), (26.7, 26.8), (26.7, 38.3), (21.0, 38.3), (-1.9, 38.3), (-18.0, 38.3), (-22.6, 38.3),
      (-22.6, 37.6), (-46.4, 37.6), (-46.4, 8.0), (-45.6, 8.0), (-45.6, 6.0)]
# F2: F1 minus the E-corner patio on the F1 roof.
PATIO = [(29.5, -33.6), (48.9, -33.6), (48.6, -23.0), (38.5, -23.0), (38.5, -10.0), (29.5, -10.0)]
R2 = R1[:8] + [(29.5, -10.0), (38.5, -10.0), (38.5, -23.0), (48.6, -23.0)] + R1[10:]
# F3: lower are the SW F2 terrace, a notch on the SW and the NE wing (F2 roof with dome and pyramid).
R3 = [(-41.0, -34.1), (-21.2, -34.1), (-21.2, -35.6), (2.3, -35.6), (2.3, -33.6), (27.0, -33.6), (27.0, -2.0),
      (21.0, -2.0), (21.0, 38.3), (-1.9, 38.3), (-18.0, 38.3), (-22.6, 38.3), (-22.6, 37.6), (-46.4, 37.6),
      (-46.4, 8.0), (-45.6, 8.0), (-45.6, 6.0), (-30.0, 6.0), (-30.0, -3.0), (-41.0, -3.0)]
# F4: cross-shaped top storey.
R4 = [(-35.8, -28.2), (20.3, -28.2), (20.3, -5.5), (10.5, -5.5), (10.5, 29.0), (-27.8, 29.0), (-27.8, -5.5),
      (-35.8, -5.5)]

# Half-round stair towers: semicircle centre, outward v sign (OSM bumps). Glass drums: centre, radius.
TOWERS = [((-18.9, -38.0), -1), ((1.85, -37.65), -1), ((-20.3, 40.0), 1), ((0.25, 40.45), 1)]
DRUMS = [((-8.65, -35.75), 3.65), ((-10.15, 38.25), 3.75)]
BAYS = [((-21.2, -35.6), (2.3, -35.6)), ((-1.9, 38.3), (-18.0, 38.3))]   # entrance curtain walls between towers


# F1 entrances on the piered edges: door-pair centre in (u, v), leaf count. Each sits between two piers
# [OSM nodes: SW part of the SE face -31.0, -34.2 (level 0); NE wing N face 14.6, 38.5 (double, wheelchair=limited);
# look [inferred]: no photo of either face; silver frame is a guess].
F1_DOORS = [((-27.35, -34.1), 2), ((31.4, 26.8), 2)]
# Entrances in the curtain-wall bays beside each drum: bay index, centre along the bay wall (a -> b).
# SE [OSM nodes -14.1/-2.9, -35.7 (level 1)], NW [OSM nodes -15.4/-4.2, 38.3 (402 Collegiate, wheelchair=yes)];
# pairs flank the drum, between it and the half-round towers [seen sv 2014-05 (SE): a pair each side of the drum,
# two leaves + sidelight, dark bronze frames, glazed transom, dark reflective glass. NW pairs: look [inferred],
# copied from SE].
BAY_DOORS = [(0, 7.1), (0, 18.3), (1, 13.5), (1, 2.6)]


def circle(c, r, n=16):
    return [(c[0] + r * math.cos(2 * math.pi * i / n), c[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def stadium(c, sgn, r=2.35, back=8.0, n=8):
    """Half-round tower plan (u, v), CCW: semicircle on the outward side, straight sides back into the building."""
    arc = [(c[0] + sgn * r * math.cos(math.pi * i / n), c[1] + sgn * r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return arc + [(c[0] - sgn * r, c[1] - sgn * back), (c[0] + sgn * r, c[1] - sgn * back)]


def inside(p, poly):
    hit = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > p[1]) != (y1 > p[1]) and p[0] < x0 + (p[1] - y0) * (x1 - x0) / (y1 - y0):
            hit = not hit
    return hit


def on_ring(p, pts, tol=0.05, closed=True):
    """p (u, v) lies on an edge of the (u, v) polyline pts."""
    for a, b in zip(pts, pts[1:] + (pts[:1] if closed else [])):
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
        if math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) < tol:
            return True
    return False


def edges(pts):
    """(wall in the model frame, edge midpoint in (u, v)) per edge; rings pulled MH_GAP in."""
    w = ak.walls(ak.offset_ring(ring(pts), -MH_GAP))
    return [(w[i], ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) for i, (a, b) in enumerate(zip(pts, pts[1:] + pts[:1]))]


def skipped(mid):
    """Edge hidden inside a stair tower, or replaced by an entrance curtain wall."""
    return any(inside(mid, stadium(c, s)) for c, s in TOWERS) or any(on_ring(mid, list(b), closed=False) for b in BAYS)


def loft(K, tag, mat, lo, zlo, hi, zhi):
    """Sloped band between two matching CCW rings (model frame), facing out."""
    for i in range(len(lo)):
        j = (i + 1) % len(lo)
        dx, dy = lo[j][0] - lo[i][0], lo[j][1] - lo[i][1]
        K.face(tag, mat, [(*lo[i], zlo), (*lo[j], zlo), (*hi[j], zhi), (*hi[i], zhi)], (dy, -dx, 0))


def slope_bars(K, lo, zlo, hi, zhi, pitch=1.6, mat=BRONZE, tag="hi"):
    """Glazing bars on a loft(): an 8 cm strip 3 cm proud of the glass every `pitch` m."""
    rise, sl = zhi - zlo, math.hypot(LEAN, zhi - zlo)
    for i in range(len(lo)):
        j = (i + 1) % len(lo)
        n_ = int(math.dist(lo[i], lo[j]) // pitch)
        if n_ < 1:
            continue
        w, wi = ak.Wall(lo[i], lo[j]), ak.Wall(hi[i], hi[j])
        nn = (w.n[0] * rise / sl, w.n[1] * rise / sl, LEAN / sl)
        for m in range(1, n_ + 1):
            p = [*w.p(w.L * m / (n_ + 1), 0, 0)[:2], zlo]
            q = [*w.p(w.L * m / (n_ + 1), -LEAN, 0)[:2], zhi]          # straight up the slope
            s_ = (q[0] - wi.a[0]) * wi.t[0] + (q[1] - wi.a[1]) * wi.t[1]
            if not 0.1 < s_ < wi.L - 0.1:                               # past a mitred corner
                continue
            pts = [[c + nn[k] * 0.03 + s * (*w.t, 0)[k] * 0.04 for k, c in enumerate(e)]
                   for e, s in ((p, -1), (p, 1), (q, 1), (q, -1))]
            K.face(tag, mat, pts, nn)


def doors_on(a, b, doors):
    """Door centres (u along the edge a -> b, leaves) of `doors` [(u, v), leaves] lying on that edge."""
    return sorted((math.dist(a, c), n) for c, n in doors if on_ring(c, [a, b], 0.3, closed=False))


def entrance_pair(K, w, u, **kw):
    """Double-leaf entrance with sidelights, 3 m wide, centred at u of wall w; head 2.4, transom to SOFFIT."""
    frame = kw.pop("frame", BRONZE)                       # dark bronze frames [seen sv 2014-05 bay doors]
    ak.entrance(K, w, u - 1.5, u + 1.5, doors=2, leaf=0.95, head=2.4, top=SOFFIT, glass=GLASS, frame=frame,
                wall=kw.pop("wall", frame), stone=kw.pop("stone", CONC), **kw)


# The ground falls up to 1.8 m below the F1 floor along the SE face of the E wing (u 26-42); the wing's F1 recipe
# (glazing behind piers) keeps going down to grade there. Bottom z per 2 m cell from u 26 [lidar DTM 2020; the
# look of the lowered part is [inferred]: no photo of this face]. Edge v = -33.6 only.
DIP_V, DIP_U0, DIP_Z = -33.6, 26.0, [-1.05, -1.75, -1.8, -1.8, -1.6, -1.55, -1.1, -0.3]


def f1_bottom(a, b, u0, u1):
    """Lowest grade z under the F1 span u0-u1 (along a -> b) of an edge on the dip line, else Z1."""
    if not (a[1] == b[1] == DIP_V and b[0] > a[0]):
        return Z1
    k0 = int((a[0] + u0 - DIP_U0) // 2)
    k1 = int((a[0] + u1 - DIP_U0) // 2)
    return min([Z1] + [DIP_Z[k] for k in range(max(k0, 0), min(k1, len(DIP_Z) - 1) + 1)])


def f1_spans(a, b, u0, u1):
    """Split u0-u1 at the 2 m dip cells: (s0, s1, bottom z)."""
    cuts = [u0] + [c - a[0] for c in (DIP_U0 + 2 * k for k in range(len(DIP_Z) + 1)) if u0 < c - a[0] < u1] + [u1]
    return [(s0, s1, f1_bottom(a, b, s0 + 1e-6, s1 - 1e-6)) for s0, s1 in zip(cuts, cuts[1:])]


def storey_f1(K):
    """F1: glazing recessed behind cream piers under a deep cream band; patio edges get a coping.
    Entrances (F1_DOORS) leave a 3 m hole in the glazing plane, filled by ak.entrance."""
    win = ak.walls(ak.offset_ring(ak.offset_ring(ring(R1), -MH_GAP), -RECESS))
    n = len(R1)
    for i, (w, mid) in enumerate(edges(R1)):
        if skipped(mid):
            continue
        g = win[i]
        holes = [u for u, _ in doors_on(R1[i], R1[(i + 1) % n], F1_DOORS)]
        cuts = [0.0, *(x for u in holes for x in (u - 1.5, u + 1.5)), g.L]
        a, b = R1[i], R1[(i + 1) % n]
        for u0, u1 in zip(cuts[::2], cuts[1::2]):
            for s0, s1, zb in f1_spans(a, b, u0, u1):
                w.quad(K, "lo_only", DARK, s0, s1, zb, SOFFIT)
                g.quad(K, "md", DARK, s0, s1, zb, SOFFIT)
            K.face("md", CREAM, [w.p(u0, 0, SOFFIT), w.p(u1, 0, SOFFIT), g.p(u1, 0, SOFFIT), g.p(u0, 0, SOFFIT)], (0, 0, -1))
            for a0, a1 in ak.spaced(u1 - u0, 0.06, 1.5, 0.3):
                g.box(K, "md", BRONZE, u0 + a0, u0 + a1, f1_bottom(a, b, u0 + a0, u0 + a1), SOFFIT, 0, 0.06)
            if u1 - u0 > 1.0:
                g.box(K, "md", BRONZE, u0, u1, 2.35, 2.42, 0, 0.05)                # transom
        for u in holes:
            entrance_pair(K, w, u, recess=RECESS, wall=CREAM, frame=SILVER)   # look [inferred]
        for u0, u1 in ak.spaced(w.L, 0.6, 7.5, 0.8):
            w.box(K, "md", CREAM, u0, u1, f1_bottom(R1[i], R1[(i + 1) % n], u0, u1), SOFFIT + 0.05, -RECESS, -0.03)       # piers (top hidden in the band)
        w.quad(K, "lo", CREAM, 0, w.L, SOFFIT, Z2)
        if not on_ring(mid, R2):                                                    # patio edge: coping
            w.box(K, "hi", BRONZE, -0.02, w.L + 0.02, Z2 - 0.12, Z2 + 0.06, -0.3, 0.04, back=True)


def storey_f2(K):
    """F2: cream wall with a recessed ribbon window; a coping where no F3 wall continues the face."""
    for w, mid in edges(R2):
        if skipped(mid):
            continue
        ops = [(0.6, w.L - 0.6, *RIB)] if w.L > 2.4 else []
        ak.punched(K, w, Z2, Z3, CREAM, ops, DARK, depth=0.15, mullion=1.5, frame=BRONZE, sill=CREAM)
        if not on_ring(mid, R3):
            w.box(K, "hi", BRONZE, -0.02, w.L + 0.02, Z3 - 0.1, Z3 + 0.25, -0.3, 0.04, back=True)


def terrace(K, pts, z0, z_top):
    """F3/F4: cream upstand, glazing leaning in by LEAN, bronze fascia, flat roof."""
    zs, zf = z0 + UPSTAND, z_top - FASCIA
    for w, mid in edges(pts):
        if not skipped(mid):
            w.quad(K, "lo", CREAM, 0, w.L, z0, zs)
    outer = ak.offset_ring(ring(pts), -MH_GAP)
    inner = ak.offset_ring(outer, -LEAN)
    loft(K, "lo", GLASS, outer, zs, inner, zf)
    slope_bars(K, outer, zs, inner, zf)
    ak.prism(K, inner, zf, z_top, BRONZE)
    K.poly("lo", ROOF, inner, z_top)


def towers_drums(K):
    for c, s in TOWERS:
        ak.prism(K, ring(stadium(c, s)), 0, TOWER_TOP, CONC, CONC)
    for c, r in DRUMS:
        cyl = ring(circle(c, r))
        ak.prism(K, cyl, 0, DRUM_TOP, GLASS)
        ak.prism(K, ring(circle(c, r + 0.15)), DRUM_TOP, DRUM_TOP + 0.75, SILVER, ROOF)   # top clear of the F3 roof
        for w in ak.walls(cyl):                                     # a mullion per facet, 5 transoms
            w.box(K, "md", BRONZE, -0.04, 0.04, 0, DRUM_TOP, 0, 0.08)
            for z in (0.05, 2.9, 5.5, 8.1, 10.7):
                w.box(K, "md", BRONZE, 0.04, w.L - 0.04, z, z + 0.08, 0, 0.06)
        m = L(*c)
        ak.prism(K, mk.rect(m[0], m[1], 0.16, 0.16), DRUM_TOP + 0.6, DRUM_TOP + 3.6, SILVER, SILVER, tag="hi")   # mast
    for k, (a, b) in enumerate(BAYS):
        w = ak.Wall(L(*a), L(*b))
        us = [u for j, u in BAY_DOORS if j == k]
        cuts = [0.0, *(x for u in sorted(us) for x in (u - 1.5, u + 1.5)), w.L]
        for u0, u1 in zip(cuts[::2], cuts[1::2]):
            ak.curtain(K, w, 0, BAY_TOP, GLASS, BRONZE, u0, u1, mullion=1.5, transoms=[SOFFIT, 6.6, 9.8])
        for u in us:
            ak.curtain(K, w, SOFFIT, BAY_TOP, GLASS, BRONZE, u - 1.5, u + 1.5, mullion=1.5, transoms=[6.6, 9.8])
            entrance_pair(K, w, u, recess=0.5)
        w.box(K, "md", BRONZE, 0, w.L, BAY_TOP, BAY_TOP + 0.15, -0.6, 0.12, back=True)


def vault(half_w, half_l=15.75, c=(-9.25, 2.0), n=8):
    """Stadium ring (model frame) of the F4 vault skylight, long axis along v."""
    pts = [(c[0] + half_w * math.cos(math.pi * i / n), c[1] + half_l + half_w * math.sin(math.pi * i / n)) for i in range(n + 1)]
    pts += [(c[0] - half_w * math.cos(math.pi * i / n), c[1] - half_l - half_w * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return ring(pts)


def roofs(K):
    K.poly("lo", ROOF, ak.offset_ring(ring(R2), -MH_GAP), Z3)
    K.poly("lo", ROOF, ak.offset_ring(ring(PATIO), -MH_GAP), Z2 + 0.01)
    # Vault skylight over the atria: 8.5 x 40 m, ridge 20.3 m [lidar, satellite].
    v0, v1, v2 = vault(4.25), vault(3.1), vault(1.3)
    ak.prism(K, v0, ROOF4, ROOF4 + 0.4, BRONZE)
    loft(K, "lo", GLASS, v0, ROOF4 + 0.4, v1, ROOF4 + 2.0)
    loft(K, "lo", GLASS, v1, ROOF4 + 2.0, v2, ROOF4 + 2.9)
    K.poly("lo", GLASS, v2, ROOF4 + 2.9)
    # Glass dome and pyramid skylight on the NE wing's F2 roof [satellite, lidar].
    d = (33.8, 2.4)
    ak.prism(K, ring(circle(d, 4.2, 12)), Z3, Z3 + 0.5, BRONZE)
    prof = [(4.2, 0.5), (3.6, 1.7), (2.4, 2.8), (0.9, 3.3)]
    for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
        loft(K, "lo", GLASS, ring(circle(d, r0, 12)), Z3 + z0, ring(circle(d, r1, 12)), Z3 + z1)
    K.poly("lo", GLASS, ring(circle(d, 0.9, 12)), Z3 + 3.3)
    p = L(32.8, 20.8)
    ak.skylight(K, mk.rect(p[0], p[1], 7.0, 7.0, GRID_DEG), Z3, 0.4, GLASS, BRONZE, rise=2.0, tag="lo")
    # Raised roof block on the NE wing (10.8 m) [lidar].
    ak.prism(K, ring([(28.0, 7.0), (37.2, 7.0), (37.2, 13.0), (28.0, 13.0)]), Z3, 10.8, MECH, ROOF)
    # Rooftop units on the F4 roof [satellite, lidar; sizes inferred].
    for u, v, a, b, h in [(3.0, -15.0, 5.0, 3.0, 1.1), (-16.0, -15.0, 2.2, 2.2, 0.9), (0.0, 20.0, 2.2, 2.2, 0.9),
                          (-20.0, 12.0, 3.0, 1.8, 0.8), (2.0, 5.0, 1.8, 1.8, 0.8), (-27.0, -20.0, 2.0, 1.5, 0.7)]:
        q = L(u, v)
        ak.prism(K, mk.rect(q[0], q[1], a, b, GRID_DEG), ROOF4, ROOF4 + h, MECH, MECH, tag="hi")
    # Rail along the open SE and NE edges of the patio.
    rail = ak.offset_ring(ring(PATIO), -0.3)
    ak.railing(K, rail[:3], Z2 + 0.01, SILVER)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.80, 0.77, 0.72)       # buff-grey precast, less yellow than before [seen sv 2014-05]
    K.tint[CONC] = (0.88, 0.86, 0.84)        # towers: light warm grey [seen sv 2014-05]
    K.tint[GLASS] = (0.62, 0.66, 0.72)       # dark reflective glazing [seen sv 2014-05]
    storey_f1(K)
    storey_f2(K)
    terrace(K, R3, Z3, Z4)
    terrace(K, R4, Z4, ROOF4)
    towers_drums(K)
    roofs(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, name="MacEwan Student Centre", storeys=4,
                  notes="OSM footprint; storey rings and heights from the NRCan HRDEM 1 m DSM (2020) and Esri "
                        "imagery; facades from Google Street View (2022, 2026). See refpack/REFS.md")


if __name__ == "__main__":
    main()
