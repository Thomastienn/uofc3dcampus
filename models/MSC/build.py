"""MSC (MacEwan Student Centre) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MSC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path);
MK_CAMS=name1,name2 renders only those cameras (CAMERAS, or VIEWS to renders/view_only/).

Remodel 2026-12-21 [sv26_NW, sv26_N, sv26_SE May 2026; aerial Sep 2026; sv_gpu_SE May 2014, unchanged since]: two-storey glass
walls on the NW side, ribbon windows on F3 (only F4 has sloped glazing), rounded corner blocks, F3 set back 1.4 m on the SE,
flat roofs with dark parapet tops, bronze blocks behind the stair towers, pane grids on the three skylights, pergola, duct.
Outputs in OUT: MSC.blend, MSC.glb (hi), MSC_md.glb, MSC_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from archkit import circle, inside, loft, on_ring  # noqa: E402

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
# Its drum is about 10 m tall above the plaza deck, which is 3.1 m above our z = 0 (LiDAR DSM); ours runs down to z = 0.
CAMERAS = {"ref1_msc_summer": (((*L(-19.16, -51.34), 1.6), (*L(-6.47, -35.89), 4.34), 48.0), (300, 400))}


def eye(u, v, du, dv, z=1.7):
    """Eye-level camera at grid (u + du, v + dv) looking at the door at (u, v)."""
    return (((*L(u + du, v + dv), z), (*L(u, v), 1.5), 24.0), (1024, 640))


# Entrance review cameras, eye level, 11 m out. ent_SE_D is the before/after pair.
CAMERAS |= {"ent_SE_D": eye(-14.1, -35.6, 1.5, -11.0), "ent_SE_C": eye(-2.9, -35.6, 1.5, -11.0),
            "ent_SE_E": eye(-27.35, -34.1, 3.0, -10.0), "ent_NW_A": eye(-15.4, 38.3, -1.5, 11.0),
            "ent_NW_B": eye(-4.2, 38.3, 1.5, 11.0), "ent_NE_G": eye(31.4, 26.8, 2.0, 10.0)}


# View-only checks (renders/view_only/, never committed). The three Street View cameras are fitted to 7-12 points of the
# model each (LiDAR heights); the ground outside is up to 3.7 m above the F1 floor there, the model stands on flat ground.
VIEWS = {"vo_se_h331": ak.sv_cam(12.46, -58.08, 4.2, 330.0, 0.1, 80, (1000, 461)),     # sv_gpu_SE_h331_2014-05
         "vo_nw": ak.sv_cam(-51.99, 38.81, 6.34, 144.6, 8.5, 90, (1024, 576)),          # sv26_NW
         "vo_n": ak.sv_cam(-0.95, 65.81, 5.9, 176.8, 11.8, 90, (1024, 576)),            # sv26_N
         "vo_se": ak.sv_cam(29.4, -55.5, 4.1, 300, 10, 90, (1024, 576)),                # sv26_SE
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 194.0), (1000, 1000)),       # aerial Sep 2026
         "vo_se_high": (((70.0, -120.0, 60.0), (2.0, -10.0, 6.0), 35.0), (1000, 625)),
         "vo_n_high": (((-5.0, 125.0, 55.0), (0.0, 5.0, 6.0), 35.0), (1000, 625))}
LO_MERGE = {"cf_concrete_grey": "cf_precast_cream", "cf_rooftop_mech": "cf_roof_grey",
            "cf_glass_dark": "cf_glass_blue", "cf_mullion_bronze": "cf_glass_blue",
            "cf_mullion_silver": "cf_glass_blue"}

# -------------------------------------------------------------------- BUILD ----
# MacEwan Student Centre (1987, Maurice Sunderland Architecture): terraced buff precast block with rounded corners.
# SE side: F1 glazing recessed behind piers, then a ribbon window per storey, F3 1.4 m behind F2. NW side: a two-storey
# glass wall down to the lawn under one deep band. F4 is a ring of sloped glazing. Half-round concrete stair towers and
# glass drums mark the SE and NW entrances; oval vault skylight on the F4 roof. See refpack/REFS.md.
CREAM, CONC, ROOF = "cf_precast_cream", "cf_concrete_grey", "cf_roof_grey"
GLASS, DARK = "cf_glass_blue", "cf_glass_dark"
BRONZE, SILVER, MECH = "cf_mullion_bronze", "cf_mullion_silver", "cf_rooftop_mech"
PALE = (1.15, 1.17, 1.22)         # tint of the stair towers over the wings' precast (product stays under 1) [seen sv 2014-05, sv26_SE]
TAN = (0.86, 0.87, 0.9)          # tint of ballast and pavers on the roofs [seen aerial Sep 2026]
COPING = (0.5, 0.5, 0.5)         # tint of the dark parapet tops, on CONC [seen aerial Sep 2026]

# Heights: NRCan HRDEM 1 m DSM (2020) minus the SE plaza grade 1109.25 m [lidar].
Z1, Z2, Z3, Z4, ROOF4 = 0.0, 4.5, 8.9, 12.9, 17.3   # floors F1-F4 and the F4 roof
RIM = 0.45                       # parapet over the F2 and F3 roofs [lidar 13.4 at the edges, 12.9 inside]
SOFFIT = 3.0                     # SE side: F1 glazing head under the cream band [seen sv 2014-05]
COURT = (3.4, 4.6)               # NE wing: brown spandrel over the F1 glazing [seen sv26_N]
RIB, RIB3 = (4.8, 7.1), (9.05, 11.1)   # F2 and F3 ribbon windows [seen sv 2014-05 SE, sv26_NW, measured with VIEWS]
TALL, TRANSOMS = 7.0, (3.8, 5.5)   # head of the two-storey glass on the NW side and its transoms [seen sv26_NW, sv26_N]
UPSTAND, LEAN, FASCIA = 0.6, 2.0, 0.6   # F4 upstand, sloped glazing lean, bronze fascia [lidar, aerial Sep 2026]
RECESS = 1.2                     # F1 glazing behind the pier line
TOWER_TOP, DRUM_TOP, BAY_TOP = 16.1, 12.75, 12.9
MH_GAP = 0.05                    # keep clear of MacEwan Hall (separate model) on the NE side
BLOCK, ROUND = 2.3, 1.2          # corner blocks of the precast storeys and their outer radius [seen aerial Sep 2026, sv26_N]

# Rings, CCW: (u, v, facade of the edge that starts here, 1 = rounded corner block at this vertex)
# [OSM, lidar, aerial Sep 2026]. "-" = hidden in a stair tower or block, or an entrance curtain wall; "flush" = drawn with the storey below.
NE_WING = [(37.8, 9.0, "plain"), (37.8, 23.3, "plain"), (36.6, 23.3, "plain"), (36.6, 26.8, "court"), (26.7, 26.8, "court"),
           (26.7, 38.3, "tall", 1), (2.4, 38.3, "-"), (-1.9, 38.3, "-"), (-18.0, 38.3, "-"), (-22.6, 38.3, "-"),
           (-22.6, 37.6, "tall"), (-46.4, 37.6, "tall", 1), (-46.4, 8.0, "-", 1), (-45.6, 8.0, "std")]
SE_FRONT = [(-45.6, -34.1, "std", 1), (-21.2, -34.1, "-"), (-21.2, -35.6, "-"), (2.3, -35.6, "-"), (2.3, -33.6, "-"), (4.2, -33.6, "std")]
R1 = SE_FRONT + [(29.5, -33.6, "std"), (48.9, -33.6, "std"), (48.6, -23.0, "plain"), (47.7, 9.0, "plain")] + NE_WING
# F2: F1 minus the E-corner patio on the F1 roof; the block towards MacEwan Hall (LOW) is a metre lower.
R2 = SE_FRONT + [(29.5, -33.6, "std", 1), (29.5, -10.0, "std"), (38.5, -10.0, "plain"), (38.5, 9.0, "plain")] + NE_WING
PATIO = [(29.5, -33.6), (48.9, -33.6), (48.6, -23.0), (38.5, -23.0), (38.5, -10.0), (29.5, -10.0)]
LOW = [(38.5, -23.0, "std"), (48.6, -23.0, "plain"), (47.7, 9.0, "plain"), (38.5, 9.0, "-"), (38.5, -10.0, "std")]
LOW_TOP = 7.8                    # [lidar]
# F3: 1.4 m behind F2 on the SE; lower are the SW F2 terrace, a notch on the SW and the NE wing (dome and pyramid).
R3 = [(-41.0, -32.7, "std", 1), (-21.2, -32.7, "-"), (-21.2, -35.6, "-"), (2.3, -35.6, "-"), (2.3, -32.4, "-"), (4.2, -32.4, "std"),
      (23.7, -32.4, "std", 1), (23.7, -3.6, "std", 1), (11.6, -3.6, "plain"), (11.6, 8.8, "plain"), (19.5, 8.8, "std", 1),
      (19.5, 34.3, "std", 1), (2.4, 34.3, "-"), (2.4, 38.3, "-"), (-1.9, 38.3, "-"), (-18.0, 38.3, "-"), (-22.6, 38.3, "-"),
      (-22.6, 37.6, "flush"), (-46.4, 37.6, "flush", 1), (-46.4, 8.0, "-", 1), (-45.6, 8.0, "plain"), (-45.6, 6.0, "std"),
      (-29.3, 6.0, "plain"), (-29.3, -3.2, "std"), (-41.0, -3.2, "std", 1)]
# F4: cross-shaped top storey (foot of the sloped glazing).
R4 = [(-36.9, -29.2, "", 1), (20.8, -29.2, "", 1), (20.8, -5.3, "", 1), (11.4, -5.3, ""), (11.4, 29.3, "", 1),
      (-28.9, 29.3, "", 1), (-28.9, -5.3, ""), (-36.9, -5.3, "", 1)]

# Half-round stair towers: semicircle centre, outward v sign (OSM bumps), v of the back wall, and the bronze-clad
# block behind the inner side: u range, front v [lidar; seen sv 2014-05 and sv22_SE_drum above the curtain wall].
TOWERS = [((-18.9, -38.0), -1, -28.3, (-16.6, -14.0), -34.3), ((1.85, -37.65), -1, -28.3, (-2.0, -0.45), -34.3),
          ((-20.3, 40.0), 1, 28.4, (-18.0, -14.8), 36.4), ((0.25, 40.45), 1, 28.4, (-3.0, -2.05), 36.4)]
DRUMS = [((-8.65, -35.75), 3.65), ((-10.15, 38.25), 3.75)]   # glass drums: centre, radius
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


def stadium(c, sgn, back, r=2.35, n=16):
    """Half-round tower plan (u, v), CCW: semicircle on the outward side, straight sides back to v = back."""
    arc = [(c[0] + sgn * r * math.cos(math.pi * i / n), c[1] + sgn * r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return arc + [(c[0] - sgn * r, back), (c[0] + sgn * r, back)]


def gap(pts):
    """(u, v) of a ring, pulled MH_GAP in."""
    return ak.offset_ring([p[:2] for p in pts], -MH_GAP)


def fillet(r, corners, rad=ROUND, n=4):
    """Ring r with the right-angled vertices `corners` rounded."""
    out = []
    for i, p in enumerate(r):
        if i not in corners:
            out.append(p)
            continue
        a, b = ak.Wall(r[i - 1], p).t, ak.Wall(p, r[(i + 1) % len(r)]).t
        for k in range(n + 1):
            s, c = math.sin(math.pi / 2 * k / n), math.cos(math.pi / 2 * k / n)
            out.append(tuple(p[j] - rad * a[j] * (1 - s) + rad * b[j] * (1 - c) for j in (0, 1)))
    return out


def rounded(pts, rad=ROUND):
    return fillet(gap(pts), {i for i, p in enumerate(pts) if len(p) > 3}, rad)


def edges(pts):
    """(wall in the model frame, facade, u0, u1 between the corner blocks, index) per edge."""
    g = gap(pts)
    for i, p in enumerate(pts):
        j = (i + 1) % len(pts)
        w = ak.Wall(L(*g[i]), L(*g[j]))
        yield w, p[2], BLOCK if len(p) > 3 else 0.0, w.L - (BLOCK if len(pts[j]) > 3 else 0.0), i


def blocks(K, pts, z0, z1, only=None):
    """Rounded corner blocks of a storey: pier-like, with a dark top level with the parapet."""
    g = gap(pts)
    for i, p in enumerate(pts):
        if len(p) < 4 or (only and p[:2] not in only):
            continue
        a, b = ak.Wall(g[i - 1], g[i]).t, ak.Wall(g[i], g[(i + 1) % len(g)]).t
        at = lambda s, t: (g[i][0] - s * a[0] + t * b[0], g[i][1] - s * a[1] + t * b[1])
        r = fillet([at(0, 0), at(0, BLOCK), at(BLOCK, BLOCK), at(BLOCK, 0)], {0})
        ak.prism(K, ring(r), z0, z1, CREAM)
        with K.tinted(COPING):
            K.poly("lo", CONC, ring(r), z1)


def rim(K, r, z, h=RIM, t=0.5, mat=CREAM, skip=lambda mid: False):
    """Parapet round the roof ring r (u, v): dark flat top and inner face; the facade is its outer face."""
    inn = ak.offset_ring(r, -t)
    for i in range(len(r)):
        j = (i + 1) % len(r)
        if skip(((r[i][0] + r[j][0]) / 2, (r[i][1] + r[j][1]) / 2)):
            continue
        o0, o1, i0, i1 = L(*r[i]), L(*r[j]), L(*inn[i]), L(*inn[j])
        with K.tinted(COPING):
            K.face("lo", CONC, [(*o0, z + h), (*o1, z + h), (*i1, z + h), (*i0, z + h)], (0, 0, 1))
        ak.Wall(i0, i1).quad(K, "lo", mat, 0, math.dist(i0, i1), z, z + h, facing=-1)


def doors_on(a, b, doors):
    """Door centres (u along the edge a -> b, leaves) of `doors` [(u, v), leaves] lying on that edge."""
    return sorted((math.dist(a, c), n) for c, n in doors if on_ring(c, [a, b], 0.3, closed=False))


def entrance_pair(K, w, u, **kw):
    """Double-leaf entrance with sidelights, 3 m wide, centred at u of wall w; head 2.4, transom to `top`."""
    frame = kw.pop("frame", BRONZE)                       # dark bronze frames [seen sv 2014-05 bay doors]
    ak.entrance(K, w, u - 1.5, u + 1.5, doors=2, leaf=0.95, head=2.4, top=kw.pop("top", 3.4), glass=GLASS, frame=frame,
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


def tall_glass(K, w, u0, u1, z_top, ribs=()):
    """NW side: a glass wall 0-TALL with two transoms under a plain band, then the ribbon windows `ribs`."""
    ak.punched(K, w, Z1, z_top, CREAM, [(u0, u1, Z1, TALL)] + [(u0, u1, *r) for r in ribs], DARK, depth=0.3, mullion=1.5, frame=BRONZE)
    for z in TRANSOMS:
        w.box(K, "md", BRONZE, u0, u1, z - 0.03, z + 0.03, -0.3, -0.25)


def storey_f1(K):
    """F1: glazing recessed behind cream piers under a cream band (round columns under the corner blocks); the tall
    glass of the NW side up to its roof. Entrances (F1_DOORS) leave a 3 m hole in the glazing plane."""
    win = ak.walls([L(*p) for p in ak.offset_ring(gap(R1), -RECESS)])
    f3_flush = {(-22.6, 37.6), (-46.4, 37.6)}                                         # F3 stands on the same face
    for w, kind, t0, t1, i in edges(R1):
        a, b, g = R1[i][:2], R1[(i + 1) % len(R1)][:2], win[i]
        if kind == "tall":
            flush = a in f3_flush
            tall_glass(K, w, t0, t1, (Z4 if flush else Z3) + RIM, [RIB3] if flush else [])
        if kind == "plain":
            w.quad(K, "lo", CREAM, 0, w.L, Z1, Z2)
        if kind not in ("std", "court"):
            continue
        top = COURT[0] if kind == "court" else SOFFIT
        holes = [u for u, _ in doors_on(a, b, F1_DOORS)]
        s = (g.a[0] - w.a[0]) * w.t[0] + (g.a[1] - w.a[1]) * w.t[1]            # the glazing plane starts at u = s of the wall
        e = s + g.L
        for n, u in ((i - 1, 0.0), ((i + 1) % len(R1), w.L)):       # against a plain wall it runs to that wall
            if R1[n][2] == "plain":
                s, e = (u, e) if n == i - 1 else (s, u)
                K.face("md", CREAM, [w.p(u, 0, Z1), w.p(u, -RECESS, Z1), w.p(u, -RECESS, top), w.p(u, 0, top)], [(1 if u == 0 else -1) * c for c in (*w.t, 0)])
        cuts = [s, *(x for u in holes for x in (u - 1.5, u + 1.5)), e]
        for u0, u1 in zip(cuts[::2], cuts[1::2]):
            for s0, s1, zb in f1_spans(a, b, u0, u1):
                w.quad(K, "lo_only", DARK, 0 if s0 == s else s0, w.L if s1 == e else s1, zb, top)
                w.quad(K, "md", DARK, s0, s1, zb, top, o=-RECESS)
            for a0, a1 in ak.spaced(u1 - u0, 0.06, 1.5, 0.3):
                w.box(K, "md", BRONZE, u0 + a0, u0 + a1, f1_bottom(a, b, u0 + a0, u0 + a1), top, -RECESS, 0.06 - RECESS)
            if u1 - u0 > 1.0:
                w.box(K, "md", BRONZE, u0, u1, 2.35, 2.42, -RECESS, 0.05 - RECESS)                # transom
        for u in holes:
            entrance_pair(K, w, u, top=top, recess=RECESS, wall=CREAM, frame=SILVER)   # look [inferred]
        if kind == "court":
            continue
        for u0, u1 in ak.spaced(t1 - t0, 0.6, 7.5, 0.8):
            u0, u1 = u0 + t0, u1 + t0
            if not any(abs((u0 + u1) / 2 - u) < 1.9 for u in holes):
                w.box(K, "md", CREAM, u0, u1, f1_bottom(a, b, u0, u1), SOFFIT + 0.05, -RECESS, -0.03)   # piers (top hidden in the band)
        w.quad(K, "lo", CREAM, t0, t1, SOFFIT, Z2)
    K.poly("md", CREAM, ring(rounded(SE_FRONT + R1[6:10] + [(37.8, 9.0, "")] + [(-1.9, 9.0, ""), (-45.6, 9.2, "")])), SOFFIT, up=False)   # soffit of the recess
    a = R1[0]
    ak.prism(K, ring(circle((a[0] + 1.25, a[1] + 1.25), 1.1, 12)), Z1, SOFFIT, CREAM, tag="md")   # [seen sv 2014-05]
    blocks(K, R1, SOFFIT, Z3 + RIM, {(-45.6, -34.1)})
    blocks(K, R1, Z1, Z3 + RIM, {(26.7, 38.3)})
    blocks(K, R1, Z1, Z4 + RIM, {(-46.4, 37.6), (-46.4, 8.0)})


def storey_f2(K):
    """F2: cream wall with a recessed ribbon window; the court of the NE wing has a brown spandrel under tall glass."""
    for pts, top, rib in ((R2, Z3 + RIM, RIB), (LOW, LOW_TOP + RIM, (5.1, 6.7))):
        for w, kind, u0, u1, i in edges(pts):
            if kind == "plain":
                w.quad(K, "lo", CREAM, u0, u1, Z2, top)
            elif kind == "std":
                ak.punched(K, w, Z2, top, CREAM, [(u0 or 0.6, u1 if u1 < w.L else u1 - 0.6, *rib)], DARK, depth=0.35, mullion=1.5,
                           frame=BRONZE, u0=u0, u1=u1)
            elif kind == "court":                                                # [seen sv26_N]
                w.box(K, "md", BRONZE, 0, u1, *COURT, -RECESS - 0.1, 0)
                w.quad(K, "lo_only", BRONZE, 0, u1, *COURT)
                ak.punched(K, w, COURT[1], top, CREAM, [(u0, u1, COURT[1], TALL)], DARK, depth=0.3, mullion=1.5, frame=BRONZE, u0=u0, u1=u1)
    blocks(K, R2, Z2, Z3 + RIM, {(29.5, -33.6)})


def storey_f3(K):
    for w, kind, u0, u1, i in edges(R3):
        if kind == "plain":
            w.quad(K, "lo", CREAM, u0, u1, Z3, Z4 + RIM)
        elif kind == "std":
            ak.punched(K, w, Z3, Z4 + RIM, CREAM, [(u0 or 0.6, u1 if u1 < w.L else u1 - 0.6, *RIB3)], DARK, depth=0.35, mullion=1.5,
                       frame=BRONZE, u0=u0, u1=u1)
    blocks(K, R3, Z3, Z4 + RIM, {p[:2] for p in R3 if len(p) > 3 and p[0] > -46})


def storey_f4(K):
    """F4: cream upstand, glazing leaning in by LEAN with pale bars, bronze fascia, flat roof."""
    r = rounded(R4, 2.6)
    outer, inner = ring(r), ring(ak.offset_ring(r, -LEAN))
    zs, zf = Z4 + UPSTAND, ROOF4 - FASCIA
    ak.prism(K, outer, Z4, zs, CREAM)
    loft(K, "lo", GLASS, outer, zs, inner, zf)
    ak.slope_bars(K, outer, zs, inner, zf, SILVER, pitch=1.6)                       # [seen aerial Sep 2026]
    ak.prism(K, inner, zf, ROOF4 + 0.2, BRONZE)
    rim(K, ak.offset_ring(r, -LEAN), ROOF4, 0.2, 0.4)
    K.poly("lo", ROOF, inner, ROOF4)


def towers_drums(K):
    for c, s, back, (ua, ub), front in TOWERS:
        r = stadium(c, s, back)
        with K.tinted(PALE):
            ak.prism(K, ring(r), 0, TOWER_TOP, CREAM)
        K.poly("lo", ROOF, ring(r), TOWER_TOP - 0.25)
        rim(K, r, TOWER_TOP - 0.25, 0.25, 0.3)
        # bronze-clad block behind the tower, its corner to the bay rounded
        q = [(ua, front), (ub, front), (ub, back), (ua, back)] if s < 0 else [(ua, back), (ub, back), (ub, front), (ua, front)]
        k = min(range(4), key=lambda i: math.dist(q[i], (min((ua, ub), key=lambda u: -abs(u - c[0])), front)))
        ak.prism(K, ring(fillet(q, {k}, min(1.2, ub - ua - 0.1))), Z4, TOWER_TOP - 0.05, BRONZE, ROOF)
    for c, r in DRUMS:
        cyl = ring(circle(c, r))
        ak.prism(K, cyl, 0, DRUM_TOP, GLASS)
        ak.prism(K, ring(circle(c, r + 0.1)), DRUM_TOP, DRUM_TOP + 0.3, BRONZE, ROOF)   # thin dark edge [seen sv22_SE_drum]
        for w in ak.walls(cyl):                                     # a mullion per facet, 5 transoms [seen sv 2014-05]
            w.box(K, "md", BRONZE, -0.04, 0.04, 0, DRUM_TOP, 0, 0.08)
            for z in (0.05, 2.9, 5.5, 8.1, 10.6):
                w.box(K, "md", BRONZE, 0.04, w.L - 0.04, z, z + 0.08, 0, 0.06)
        m = L(*c)
        ak.prism(K, mk.rect(m[0], m[1], 0.12, 0.12), DRUM_TOP + 0.3, DRUM_TOP + 3.0, SILVER, SILVER, tag="hi")   # mast
    for k, (a, b) in enumerate(BAYS):
        w = ak.Wall(L(*a), L(*b))
        us = [u for j, u in BAY_DOORS if j == k]
        cuts = [0.0, *(x for u in sorted(us) for x in (u - 1.5, u + 1.5)), w.L]
        for u0, u1 in zip(cuts[::2], cuts[1::2]):
            ak.curtain(K, w, 0, BAY_TOP, GLASS, BRONZE, u0, u1, mullion=1.5, transoms=[3.4, 5.5, 8.1, 10.6])
        for u in us:
            ak.curtain(K, w, 3.4, BAY_TOP, GLASS, BRONZE, u - 1.5, u + 1.5, mullion=1.5, transoms=[5.5, 8.1, 10.6])
            entrance_pair(K, w, u, recess=0.5)
        w.box(K, "md", BRONZE, 0, w.L, BAY_TOP, BAY_TOP + 0.15, -0.6, 0.12, back=True)


def vault(half_w, half_l=15.75, c=(-9.25, 2.0), n=8):
    """Stadium ring (model frame) of the F4 vault skylight, long axis along v."""
    pts = [(c[0] + half_w * math.cos(math.pi * i / n), c[1] + half_l + half_w * math.sin(math.pi * i / n)) for i in range(n + 1)]
    pts += [(c[0] - half_w * math.cos(math.pi * i / n), c[1] - half_l - half_w * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return ring(pts)


def ring_bars(K, r, z, mat=SILVER, h=0.05):
    """Glazing bars along a closed ring at height z."""
    for p, q in zip(r, r[1:] + r[:1]):
        ak.rod(K, "hi", mat, (*p, z), (*q, z), h)


def skylights(K):
    """The three glass roofs with their pale pane grids [seen aerial Sep 2026; heights lidar]."""
    # Vault over the atria: 8.5 x 40 m, ridge 20.3 m, on a pale paver strip.
    lay = [(vault(w), ROOF4 + z) for w, z in ((4.25, 0.4), (3.4, 1.75), (2.2, 2.55), (1.0, 2.9))]
    ak.prism(K, lay[0][0], ROOF4, ROOF4 + 0.4, CREAM)
    ak.loft_stack(K, "lo", GLASS, lay)
    for (a, za), (b, zb) in zip(lay, lay[1:]):
        ak.slope_bars(K, a, za, b, zb, SILVER, pitch=1.6)
        ring_bars(K, b, zb)
    for i in range(20):                                                          # bars across the flat crown
        v = 2.0 - 15.2 + 1.6 * i
        ak.rod(K, "hi", SILVER, (*L(-10.25, v), ROOF4 + 2.9), (*L(-8.25, v), ROOF4 + 2.9), 0.05)
    for u0, u1, v0, v1 in ((-15.3, -14.3, -20.3, 24.3), (-4.2, -3.2, -20.3, 24.3), (-14.3, -4.2, -20.3, -19.3), (-14.3, -4.2, 23.3, 24.3)):
        with K.tinted(TAN):
            K.poly("md", CREAM, ring([(u0, v0), (u1, v0), (u1, v1), (u0, v1)]), ROOF4 + 0.02)
    # Dome and pyramid on the NE wing's F2 roof.
    d, n = (32.0, 1.6), 16
    ak.prism(K, ring(circle(d, 4.9, n)), Z3, Z3 + 0.5, BRONZE)
    lay = [(ring(circle(d, r, n)), Z3 + z) for r, z in ((4.9, 0.5), (4.1, 1.8), (2.6, 2.9), (0.8, 3.4))]
    ak.loft_stack(K, "lo", GLASS, lay)
    for (a, za), (b, zb) in zip(lay, lay[1:]):
        ring_bars(K, b, zb, h=0.04)
        for p, q in zip(a, b):
            ak.rod(K, "hi", SILVER, (*p, za), (*q, zb), 0.04)
    c, h = L(31.3, 20.8), 4.0
    ak.skylight(K, mk.rect(*c, 2 * h, 2 * h, GRID_DEG), Z3, 0.4, GLASS, BRONZE, rise=2.4, tag="lo")
    at = lambda s: [(31.3 + s * h * x, 20.8 + s * h * y) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for f in (0.98, 0.66, 0.33):
        ring_bars(K, ring(at(f)), Z3 + 0.42 + 2.4 * (1 - f), h=0.04)
    for a, b in zip(at(1), at(1)[1:] + at(1)[:1]):                               # bars up each face to the hips
        for s in (0, 1 / 6, 1 / 3, 1 / 2, 2 / 3, 5 / 6):
            k = 2 * min(s, 1 - s) if s else 1                                    # height share where the bar meets a hip
            p = [a[j] + s * (b[j] - a[j]) for j in (0, 1)]
            m = [(a[j] + b[j]) / 2 for j in (0, 1)]
            q = [p[j] + k * ((31.3, 20.8)[j] - (m if s else p)[j]) for j in (0, 1)]
            ak.rod(K, "hi", SILVER, (*L(*p), Z3 + 0.42), (*L(*q), Z3 + 0.42 + 2.4 * k), 0.04)


def roofs(K):
    K.poly("lo", ROOF, ring(rounded(R2)), Z3)
    K.poly("lo", ROOF, ring(rounded(R3)), Z4)
    with K.tinted(TAN):
        K.poly("lo", CREAM, ring(gap(LOW)), LOW_TOP)                              # tan ballast [seen aerial Sep 2026]
    K.poly("lo", ROOF, ring(gap(PATIO)), Z2 + 0.01)
    hidden = lambda pts: lambda mid: any(on_ring(mid, [pts[i][:2], pts[(i + 1) % len(pts)][:2]], 0.2, closed=False)
                                         for i in range(len(pts)) if pts[i][2] == "-")
    rim(K, rounded(R2), Z3, skip=lambda m: hidden(R2)(m) or on_ring(m, rounded(R3), 0.05))
    rim(K, rounded(R3), Z4, skip=hidden(R3))
    rim(K, gap(LOW), LOW_TOP, skip=hidden(LOW))
    # Rooftop units [seen aerial Sep 2026; heights lidar or inferred]: (u, v, a, b, z, h).
    for u, v, a, b, z, h in [(-25.9, 3.5, 2.2, 4.2, ROOF4, 0.9), (1.4, -9.3, 1.2, 2.5, ROOF4, 1.2), (3.9, -11.5, 2.0, 3.4, ROOF4, 1.2),
                             (11.9, -12.9, 1.4, 1.4, ROOF4, 1.2), (-8.6, 26.0, 0.8, 0.8, ROOF4, 0.8), (-24.0, -15.2, 0.8, 0.8, ROOF4, 0.8),
                             (-8.9, -22.9, 0.8, 0.8, ROOF4, 0.8), (26.8, 14.2, 0.9, 0.9, Z3, 1.4),
                             (31.0, -6.0, 10.4, 1.0, Z3, 1.0), (26.3, -9.3, 1.0, 5.6, Z3, 0.95)]:   # last two: the white duct
        ak.prism(K, mk.rect(*L(u, v), a, b, GRID_DEG), z, z + h, MECH, MECH, tag="hi")
    # Pergola over the F2 terrace between F3 and the E patio [seen aerial Sep 2026; height lidar 11.1].
    for u in (24.4, 28.3):
        ak.rod(K, "hi", BRONZE, (*L(u, -30.5), 11.0), (*L(u, -9.5), 11.0), 0.08)
    for k in range(8):
        v = -30.5 + 3.0 * k
        ak.rod(K, "hi", BRONZE, (*L(23.8, v), 11.15), (*L(28.7, v), 11.15), 0.07)
        ak.rod(K, "hi", BRONZE, (*L(28.3, v), Z3), (*L(28.3, v), 10.92), 0.06)
    # Rail along the open SE and NE edges of the patio.
    rail = ak.offset_ring(ring(PATIO), -0.3)
    ak.railing(K, rail[:3], Z2 + 0.01, SILVER)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.78, 0.765, 0.735)     # buff-grey precast [seen sv 2014-05]
    K.tint[CONC] = (0.88, 0.86, 0.84)
    storey_f1(K)
    storey_f2(K)
    storey_f3(K)
    storey_f4(K)
    towers_drums(K)
    roofs(K)
    skylights(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="MacEwan Student Centre", storeys=4,
                  notes="OSM footprint; storey rings and heights from the NRCan HRDEM 1 m DSM (2020) and the City "
                        "aerial of Sep 2026; facades from Google Street View (2014, 2022, 2026). See refpack/REFS.md")


if __name__ == "__main__":
    main()
