"""EDT (Education Tower) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/EDT/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: EDT.blend, EDT.glb (hi), EDT_md.glb, EDT_lo.glb, meta.json, renders/.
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
LO_MERGE = {"cf_mullion_black": "cf_glass_clear", "cf_mullion_bronze": "cf_glass_clear", "cf_metal_white": "cf_precast_cream",
            "cf_cedar": "cf_precast_cream", "cf_rooftop_mech": "cf_precast_cream"}


def closer(fit, centre=(4.0, -2.0, 25.0), dist=1500.0):
    """Near-affine fits drift far out (beyond the 3000 m clip): slide the camera along its
    optical axis until the building is dist away and shorten the lens by the same factor."""
    fwd = [(t - l) / 50.0 for t, l in zip(fit["target"], fit["loc"])]
    zc = sum(f * (c - l) for f, c, l in zip(fwd, centre, fit["loc"]))
    if zc <= dist:
        return fit
    k = dist / zc
    loc = [l + f * zc * (1 - k) for l, f in zip(fit["loc"], fwd)]
    return {**fit, "loc": loc, "target": [l + f * 50 for l, f in zip(loc, fwd)], "lens": fit["lens"] * k}


# ref1 (Qyd aerial crop, 720 x 600): parapet tops W, S, E; S corner at mid height and ground.
CAMERAS = {"ref1_aerial_qyd": (closer(mk.fit_camera(
    [(-13.8, 5.9, 50.4), (1.9, -21.5, 50.4), (21.8, -10.3, 50.4), (1.9, -21.5, 25.0), (1.9, -21.5, 0.0)],
    [(175, 95), (345, 175), (440, 168), (321, 322), (298, 470)],
    (720, 600), guess=((-129, -1525, 1200), (4, -2, 25), 375))), (720, 600))}
# Street View (UC Geospatial photo spheres, Jun-Jul 2026), screenshots 1600 x 1100; z = LiDAR ground + 2.5.
VIEWS = {"sv_nw": ak.sv_cam(-29.0, 12.0, 2.3, 143, 0, 80, (1600, 1100)),
         "sv_mid": ak.sv_cam(0.0, -13.0, 2.3, 337, 0, 80, (1600, 1100)),
         "sv_se": ak.sv_cam(16.61, -55.09, 1.9, 345, 22, 60, (1600, 1100)),
         "sv_ne": ak.sv_cam(30.58, 27.72, 2.3, 229, 20, 75, (1600, 1100)),
         "sv_w150": ak.sv_cam(-28.92, 11.56, 2.3, 150, 15, 90, (1600, 1100)),
         "vo_top": (((4.0, -2.2, 700.0), (4.0, -2.19, 0.0), 280), (768, 768))}

# -------------------------------------------------------------------- BUILD ----
# 14-storey precast tower (F01-F14), mechanical penthouse, 3-storey glazed entrance wing to EDC
# on the SW, one-storey annex under the Scurfield Hall skybridge on the NE. See refpack/REFS.md.
Z1 = 4.25                        # ground storey; level 02 floor = BR_EDT_SH deck
STOREY = 3.49                    # 02-14
ZR = Z1 + 13 * STOREY            # main roof 49.6 [lidar 49.7 above datum, floor ~0.1 above it]
TOP = 50.45                      # parapet top
ZP = 57.7                        # penthouse roof [lidar 57.7-58.0]
ZW, ZWT = 11.85, 12.45           # entrance wing roof, parapet top [lidar 12.5-12.6]
ANNEX = 3.75                     # NE annex roof; BR_EDT_SH soffit sits at 3.8
BRIDGE_Z = 7.95                  # just above BR_EDT_SH roof (7.85 in this frame)
BAY, FIN = 3.0, 0.25             # fin pitch on every face, fin width [seen Street View]
C = (4.0, -2.2)                  # tower centre
A_ = (-0.497, 0.868)             # tower long axis (towards the NW end)
B_ = (0.868, 0.497)              # across (towards the NE face)
PRECAST = (0.97, 0.95, 0.9)
BRASS = ("cf_mullion_bronze", (1.7, 1.35, 0.7))   # gold/brass door frames [seen SV nw, se Jun 2026]
# EDC's NE wall (its F02 outline, this frame): EDC models the ground half of the link from this
# wall out to 4.0 m (z 0-4.2), so the wing stays NE of it.
EDC_P0, EDC_N = (4.70, -58.47), (0.8684, 0.4959)


def uv(u, v):
    return (C[0] + A_[0] * u + B_[0] * v, C[1] + A_[1] * u + B_[1] * v)


def box_uv(u0, u1, v0, v1):
    return mk.ring([uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)])


def edc_dist(p):
    return (p[0] - EDC_P0[0]) * EDC_N[0] + (p[1] - EDC_P0[1]) * EDC_N[1]


def clip(poly, dmin):
    """Keep the part of poly with edc_dist >= dmin (Sutherland-Hodgman, one half-plane)."""
    out = []
    for i in range(len(poly)):
        a, b = poly[i - 1], poly[i]
        da, db = edc_dist(a) - dmin, edc_dist(b) - dmin
        if (da >= 0) != (db >= 0):
            t = da / (da - db)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        if db >= 0:
            out.append(b)
    return out


def into_tower(p, d=0.5):
    """Push a point on the tower SW face d metres into the tower (hidden overlap, no seam)."""
    return (p[0] + EDC_N[0] * d, p[1] + EDC_N[1] * d)


def side(w):
    """Compass name of a wall from its outward normal."""
    n = w.n
    return max((("NE", B_), ("SW", (-B_[0], -B_[1])), ("NW", A_), ("SE", (-A_[0], -A_[1]))),
               key=lambda s: n[0] * s[1][0] + n[1] * s[1][1])[0]


def u_of(w, p):
    return (p[0] - w.a[0]) * w.t[0] + (p[1] - w.a[1]) * w.t[1]


def ground_ring():
    """Entrance wing ground floor outline, clipped against EDC."""
    g01 = [(-10.7, 0.8), (-15.5, -1.9), (-16.0, -0.9), (-20.0, -3.2), (-20.6, -3.5),
           (-20.1, -4.5), (-24.9, -7.2), (-20.8, -15.0), (-6.1, -7.2)]
    return mk.ring(clip([into_tower(g01[0])] + g01[1:-1] + [into_tower(g01[-1])], 4.05))


def annex_ring():
    ne_in = (-B_[0], -B_[1])
    return mk.ring([(13.9 + ne_in[0] * 0.5, 3.2 + ne_in[1] * 0.5), (17.5, 4.0), (12.1, 13.3),
                    (9.6 + ne_in[0] * 0.5, 10.6 + ne_in[1] * 0.5)])


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


# Entrance review cameras. ent_NW is also the before/after pair.
_G, _N = ak.walls(ground_ring()), ak.walls(annex_ring())
CAMERAS |= {"ent_NW": eye(_G[2], 2.3, 9.0, -2.0), "ent_SE": eye(_G[7], 9.0, 10.0, -3.0),
            "ent_SW": eye(_G[6], 7.6, 9.0, -3.0), "ent_annexSE": eye(_N[0], 2.0, 8.0, -2.0),
            "ent_annexNE": eye(_N[1], 8.9, 8.0, -3.0)}


def punched_md(K, w, z0, z1, mat, openings, glass, row_tint=(0.7, 0.7, 0.68), u0=0.0, u1=None, **kw):
    """ak.punched without its lo_only glass ribbons (kit gap 1: they read as strip windows):
    lo gets the plain wall plus darker cream bands over each window row instead."""
    T = ak.Kit()
    T.shade = K.shade
    u1 = w.L if u1 is None else u1
    ak.punched(T, w, z0, z1, mat, openings, glass, u0=u0, u1=u1, **kw)
    for key, faces in T.parts.items():
        if key[0] != "lo_only":
            K.parts[key] += faces
            K.cols[key] += T.cols[key]
    zs = sorted({z0, z1, *(z for o in openings for z in o[2:4])})
    for za, zb in zip(zs, zs[1:]):
        row = [o for o in openings if o[2] <= za and o[3] >= zb]
        if not row:
            w.quad(K, "lo_only", mat, u0, u1, za, zb)
            continue
        lo, hi_ = min(o[0] for o in row), max(o[1] for o in row)
        w.quad(K, "lo_only", mat, u0, lo, za, zb)
        with K.tinted(row_tint):
            w.quad(K, "lo_only", mat, lo, hi_, za, zb)
        w.quad(K, "lo_only", mat, hi_, u1, za, zb)


def tower_face(K, w, skip, fin_z0):
    """Blank end panels, fins every BAY, two narrow recessed windows per bay on every storey.
    skip(u, z) -> True drops a window (behind the wing, annex or bridge); fin_z0(u) = fin foot."""
    n = 10 if w.L > 27 else 5            # long faces: 0.8 m end panels; short: 3.9 m [seen]
    e = (w.L - n * BAY) / 2
    rows = [(0.9, 3.3)] + ak.rows(Z1, 13, STOREY, sill=1.0, head=2.6)
    ops = [(e + i * BAY + d, e + i * BAY + d + 0.9, a, b)
           for i in range(n) for d in (0.3, 1.8) for a, b in rows if not skip(e + i * BAY + 0.75 + d, a)]
    punched_md(K, w, 0, TOP, "cf_precast_cream", ops, "cf_glass_clear", depth=0.22)
    for a, b, za, zb in ops:                # transom under the upper vent pane [seen SV]
        w.box(K, "hi", "cf_mullion_black", a, b, zb - 0.45, zb - 0.4, -0.22, -0.17)
    for i in range(n + 1):
        u = e + i * BAY
        ak.piers(K, w, [u], FIN, fin_z0(u), TOP + 0.15, 0.32, "cf_precast_cream")


def tower(K):
    ring = mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])     # 31.6 x 22.8 m
    wing_a, wing_d = (-10.7, 0.7), (-6.1, -7.2)                      # wing on the SW face
    annex_a, annex_b = (13.9, 3.2), (9.6, 10.6)                      # annex on the NE face
    bridge_a, bridge_b = (11.8, 6.4), (9.4, 10.5)                    # BR_EDT_SH end (OSM 7, 5)
    with K.tinted(PRECAST):
        for w in ak.walls(ring):
            s = side(w)
            if s == "SW":
                ua, ub = sorted((u_of(w, wing_a), u_of(w, wing_d)))
                tower_face(K, w, lambda u, z: ua - 0.5 < u < ub + 0.5 and z < ZWT,
                           lambda u: ZWT + 0.1 if ua - 0.2 < u < ub + 0.2 else 0.0)
            elif s == "NE":
                ua, ub = sorted((u_of(w, annex_a), u_of(w, annex_b)))
                ba, bb = sorted((u_of(w, bridge_a), u_of(w, bridge_b)))
                tower_face(K, w, lambda u, z: (ua < u < ub and z < Z1) or (ba - 0.6 < u < bb + 0.6 and z < BRIDGE_Z),
                           lambda u: BRIDGE_Z if ba - 0.2 < u < bb + 0.2 else ANNEX + 0.05 if ua < u < ub else 0.0)
            else:
                tower_face(K, w, lambda u, z: False, lambda u: 0.0)
        with K.tinted((0.95, 0.93, 0.9)):
            ak.parapet(K, ring, ZR, TOP - ZR, "cf_precast_cream", "cf_metal_white", "cf_roof_white", t=0.3)


def penthouse(K):
    """Roofed NW part to 57.7, a lower step SE of it, then an open screened enclosure [lidar, Esri]."""
    main, step, yard = box_uv(-1.5, 10.8, -5.6, 6.0), box_uv(-5.0, -1.5, -5.6, 6.0), box_uv(-11.3, -5.0, -5.6, 6.0)
    with K.tinted((0.95, 0.95, 0.93)):
        ak.prism(K, main, ZR, ZP, "cf_metal_white")
        ak.prism(K, step, ZR, 54.6, "cf_metal_white")
        ak.parapet(K, main, ZP - 0.5, 0.5, "cf_metal_white", "cf_metal_white", "cf_roof_white", t=0.2)
        K.poly("lo", "cf_roof_white", step, 54.6)
    for w in ak.walls(main):                # louvre bands on the long walls [inferred]
        if side(w) in ("NE", "SW"):
            ak.band(K, w, 51.0, 52.6, 0.05, "cf_rooftop_mech", 2.0, w.L - 2.0, tag="hi")
    ak.prism(K, yard, ZR, 54.0, "cf_rooftop_mech")
    ak.parapet(K, yard, ZR + 0.1, 54.0 - ZR - 0.1, "cf_rooftop_mech", "cf_metal_white", "cf_roof_white", t=0.15)
    ak.prism(K, box_uv(-10.3, -7.8, -3.5, 3.0), ZR + 0.1, ZR + 2.0, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    ak.prism(K, box_uv(-7.2, -5.6, -4.5, -1.0), ZR + 0.1, ZR + 1.5, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    ak.prism(K, box_uv(3.0, 5.0, -1.0, 1.2), ZP, ZP + 1.2, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")


def wing(K):
    """Entrance wing: 2-storey curtain wall over a glazed/cedar ground floor, clipped against EDC."""
    A, Bp, Cc, D = (-10.7, 0.7), (-24.8, -7.1), (-20.8, -15.0), (-6.1, -7.2)
    upper = mk.ring(clip([into_tower(A), Bp, Cc, into_tower(D)], 0.05))
    g01 = [(-10.7, 0.8), (-15.5, -1.9), (-16.0, -0.9), (-20.0, -3.2), (-20.6, -3.5),
           (-20.1, -4.5), (-24.9, -7.2), (-20.8, -15.0), (-6.1, -7.2)]
    ground = mk.ring(clip([into_tower(g01[0])] + g01[1:-1] + [into_tower(g01[-1])], 4.05))
    zc0, zc1 = Z1 + 0.6, ZW - 0.2       # curtain wall between the cream beam and the fascia
    for w in ak.walls(upper):
        if w.L < 1.0 or abs(w.n[0] * EDC_N[0] + w.n[1] * EDC_N[1]) > 0.9 and edc_dist(w.a) > 6:
            continue                        # inside the tower
        with K.tinted(PRECAST):
            if side(w) in ("NW", "SE"):
                w.quad(K, "lo", "cf_precast_cream", 0, w.L, Z1, zc0)
                w.quad(K, "lo", "cf_precast_cream", 0, w.L, zc1, ZWT)
            else:
                w.quad(K, "lo", "cf_precast_cream", 0, w.L, Z1, ZWT)
        if side(w) in ("NW", "SE"):
            with K.tinted((0.85, 0.88, 0.88)):
                ak.curtain(K, w, zc0, zc1, "cf_glass_clear", "cf_mullion_bronze", mullion=1.25,
                           transoms=[Z1 + STOREY + 0.3, zc0 + 0.6])
    with K.tinted((0.9, 0.9, 0.88)):
        K.poly("lo", "cf_precast_cream", upper, Z1, up=False)
    with K.tinted(PRECAST):
        ak.parapet(K, upper, ZW, ZWT - ZW, "cf_precast_cream", "cf_metal_white", "cf_roof_white", t=0.25)
    for w in ak.walls(ground):
        if w.L < 0.3 or abs(w.n[0] * EDC_N[0] + w.n[1] * EDC_N[1]) > 0.9 and edc_dist(w.a) > 6:
            continue
        if side(w) == "SE":                 # two door pairs flanking a cedar slat wall [seen SV mid Jul 2026]
            # OSM node (-8.8, -8.6) at u 9.0 = right pair; left pair mirrored by eye [inferred position];
            # dark frames, grey sign panels beside them [seen], lettering omitted
            pairs = ((0.9, 3.1), (7.9, 10.1))
            with K.tinted((0.8, 0.74, 0.68)):
                w.quad(K, "lo", "cf_cedar", pairs[0][1], pairs[1][0], 0, Z1)
            with K.tinted(PRECAST):
                w.quad(K, "lo", "cf_precast_cream", 0, pairs[0][0], 0, Z1)
                w.quad(K, "lo", "cf_precast_cream", pairs[1][1], w.L, 0, Z1)
            for h0, h1 in pairs:
                ak.curtain(K, w, 3.4, Z1, "cf_glass_clear", "cf_mullion_black", u0=h0, u1=h1, mullion=1.2)
                door(K, w, h0, h1, doors=2, head=2.6, top=3.4)
        elif side(w) == "NW" and w.L > 3:   # storefront with two door sets
            if w.L < 5:                     # OSM node (-18.0, -3.1) at u 2.8: two door pairs [seen NW Jun 2026]
                h0, h1 = 0.3, w.L - 0.3
                for u0, u1, z0 in ((0.0, h0, 0), (h1, w.L, 0), (h0, h1, Z1 - 0.3)):
                    ak.curtain(K, w, z0, Z1, "cf_glass_clear", "cf_mullion_bronze", u0=u0, u1=u1, mullion=1.5,
                               transoms=[2.6] if z0 == 0 else [])
                door(K, w, h0, h1, doors=4, leaf=0.85, head=2.6, top=Z1 - 0.3, frame=BRASS)
            else:
                ak.curtain(K, w, 0, Z1, "cf_glass_clear", "cf_mullion_bronze", mullion=1.5, transoms=[2.6])
            ak.canopy(K, w, 0.5, w.L - 0.5, Z1 - 0.05, 0.5, "cf_metal_white", thick=0.25)
        elif side(w) == "SW" and w.L > 8:   # OSM node (-18.3, -13.8) at the wing's S corner [position seen on OSM only]
            h0, h1, ht = 6.5, 8.7, 3.4
            with K.tinted(PRECAST):
                for u0, u1, z0 in ((0.0, h0, 0), (h1, w.L, 0), (h0, h1, ht)):
                    w.quad(K, "lo", "cf_precast_cream", u0, u1, z0, Z1)
            door(K, w, h0, h1, doors=2, head=2.6, top=ht, glass="cf_glass_clear", wall="cf_precast_cream")
        else:
            with K.tinted(PRECAST):
                w.quad(K, "lo", "cf_precast_cream", 0, w.L, 0, Z1)


def door(K, w, u0, u1, **kw):
    """Glazed double door set(s) at ground level (floor z 0), 0.3 m recess, EDT's own materials."""
    kw = dict(glass="cf_glass_clear", frame="cf_mullion_black", wall="cf_precast_cream",
              stone=("cf_precast_cream", (0.8, 0.8, 0.8)), recess=0.3) | kw
    ak.entrance(K, w, u0, u1, z=0.0, **kw)


def annex(K):
    """One storey under the BR_EDT_SH skybridge; cream walls and narrow windows [seen SV ne Jun 2026].
    Doors: SE end wall [OSM node (15.5, 3.4); position + projecting cream surround + brass frames
    seen SV se / face_e Jun 2026] and NE wall near its NW end [OSM node (10.1, 12.8); door NOT visible
    in SV ne, so position and look are inferred]."""
    ring = annex_ring()
    for w in ak.walls(ring):
        if side(w) == "SW":
            continue                        # inside the tower
        ops, hole = [], None
        if side(w) == "NE":
            ops = [(1.5 + i * 1.6, 2.2 + i * 1.6, 0.9, 3.0) for i in range(3)]
            hole = (w.L - 3.5, w.L - 1.3)
        elif side(w) == "SE":
            hole = (w.L / 2 - 1.1, w.L / 2 + 1.1)
        with K.tinted(PRECAST):
            if hole:
                h0, h1 = hole
                punched_md(K, w, 0, ANNEX + 0.3, "cf_precast_cream", ops, "cf_glass_clear", depth=0.15, u0=0.0, u1=h0)
                punched_md(K, w, 2.6, ANNEX + 0.3, "cf_precast_cream", [], "cf_glass_clear", depth=0.15, u0=h0, u1=h1)
                punched_md(K, w, 0, ANNEX + 0.3, "cf_precast_cream", [], "cf_glass_clear", depth=0.15, u0=h1, u1=w.L)
            else:
                punched_md(K, w, 0, ANNEX + 0.3, "cf_precast_cream", ops, "cf_glass_clear", depth=0.15)
        if hole:
            door(K, w, *hole, doors=2, head=2.4, top=2.6, recess=0.15, frame=BRASS)
            if side(w) == "SE":             # projecting cream surround + sign band [seen SV se, face_e Jun 2026]
                h0, h1 = hole
                with K.tinted(PRECAST):
                    for a, b, z0, z1 in ((h0 - 0.5, h0, 0, 3.1), (h1, h1 + 0.5, 0, 3.1), (h0 - 0.5, h1 + 0.5, 2.6, 3.1)):
                        w.box(K, "md", "cf_precast_cream", a, b, z0, z1, 0.0, 0.35)
    with K.tinted(PRECAST):
        ak.parapet(K, ring, ANNEX, 0.3, "cf_precast_cream", "cf_metal_white", "cf_roof_white", t=0.2)


def build():
    K = ak.Kit()
    K.tint["cf_glass_clear"] = (0.78, 0.82, 0.82)          # windows read grey-green, not teal
    K.tint["cf_roof_white"] = (0.86, 0.85, 0.82)           # weathered membrane [Esri]
    tower(K)
    penthouse(K)
    wing(K)
    annex(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Education Tower", storeys=14,
                  notes="LiDAR heights (NRCan HRDEM 2020); facades from Street View 2026; "
                        "entrance wing clipped against EDC; BR_EDT_SH models the NE skybridge")


if __name__ == "__main__":
    main()
