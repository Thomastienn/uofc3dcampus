"""TFDL (Taylor Family Digital Library) exterior with real depth and library PBR materials
(models/_tools/REMODEL.md). Sources and every [seen]/[plan]/[lidar]/[sat]/[inferred] mark: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/TFDL/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: TFDL.blend, TFDL.glb (hi), TFDL_md.glb, TFDL_lo.glb, meta.json, renders/.
"""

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
REFS = 4                         # committable reference photos in refs/ (ref1-ref4)
# Cameras from the old model's photo fits (same frame).
CAMERAS = {
    "ref1_daderot": (((-26.8, 117.3, 1.7), (-14.7, 19.9, 21.3), 45.0), (768, 512)),
    "ref2_quad": (((-184.2, -27.6, 1.7), (-87.2, -16.9, 23.5), 30.0), (768, 576)),
    "ref3_jgcab": (((-128.0, 38.0, 10.0), (-16.0, 18.0, 15.0), 30.0), (768, 432)),
}
# Street View (UC Geospatial, Jun/Jul 2026) and satellite: view-only. z = LiDAR ground + 2.5 - 1.0 (our z = 0).
VIEWS = {
    "sv_W": ak.sv_cam(-68.66, -3.54, 2.7, 75, 10, 90, (1280, 800)),
    "sv_W2": ak.sv_cam(-53.37, -17.85, 2.3, 60, 12, 90, (1280, 800)),
    "sv_Wmain": ak.sv_cam(-53.37, -17.85, 2.3, 64, 0, 35, (1280, 577)),
    "sv_N": ak.sv_cam(-12.93, 90.1, 2.4, 170, 8, 90, (1280, 800)),
    "vo_top": (((6.0, -3.0, 700.0), (6.0, -2.999, 0.0), 194.0), (768, 768)),
}
LO_MERGE = {"cf_glass_clear": "cf_glass_blue", "cf_mullion_silver": "cf_metal_white",
            "cf_precast_cream": "cf_metal_white", "cf_ribbed_silver": "cf_roof_grey",
            "cf_rooftop_mech": "cf_roof_grey"}   # lo tier: glass, white panels, grey roofs

# -------------------------------------------------------------------- BUILD ----
# Heights [lidar]: HRDEM datum 1108.34 m asl; z = 0 is the W entrance plaza (datum + 1.0).
ZB = -1.3                        # wall base, buried where the E/SE ground dips; LiDAR ground under the wing walls reaches origin-1.2 (world -1.0) [lidar]
F02 = 5.5                        # podium storeys F01-F02 [inferred: podium roof / 2]
POD = 11.0                       # podium roofs (wing, SW strip) [lidar 12.1 - 1.0]
POD_TOP = POD + 0.6              # podium parapet top
TOWER = [POD, 15.6, 20.15, 24.7, 29.3]   # F03..F06 floors + roof [lidar 30.3 - 1.0]
TOP = 29.6                       # thin tower coping [seen ref1]
PH = 33.7                        # penthouse top [lidar 34.7]

GLASS, CLEAR, WHITE = "cf_glass_blue", "cf_glass_clear", "cf_metal_white"
MUL, CREAM, MESH = "cf_mullion_silver", "cf_precast_cream", "cf_ribbed_silver"
ROOF, MECH = "cf_roof_grey", "cf_rooftop_mech"
DARK = (0.45, 0.45, 0.47)        # dark frames on silver (mesh joints, pedway, door frames)

# Tower rectangle [plan F03-F06], CCW: SW, SE, NE, NW.
T = [(10.9, -58.42), (42.03, -45.31), (1.37, 51.27), (-29.76, 38.16)]
# Podium blocks from OSM way/539331376, snapped onto the tower faces they share.
WING = [(-16.56, 6.8), (-44.1, 12.72), (-53.36, 34.72), (-39.59, 42.83), (-13.42, 57.67),
        (-4.63, 48.74), (-29.76, 38.16)]
SW = [(-12.56, -2.69), (-25.46, -8.03), (-22.54, -13.3), (5.36, -61.52), (6.69, -63.51),
      (29.95, -50.96), (29.64, -50.53), (10.9, -58.42)]
# Level-02 bridge to MacKimmie Block (now HNSC) [plan]; the E end runs 0.1 m into the HNSC wall
# (side rays on HNSC.glb placed by meta.json origins hit it at (45.15, 23.92) and (43.09, 27.44)).
PEDWAY = [(18.37, 10.9), (45.24, 23.96), (43.18, 27.48), (16.77, 14.7)]
# Tower wall u-ranges that run down to grade (the rest starts on the podium roof) [plan, seen].
TO_GRADE = {"S": [(20.33, 33.77)], "E": [(0.0, 1e9)], "N": [(0.0, 6.6)], "W": []}
ENTRANCE = (34.05, 44.37)        # W face under the tower between the wing and the SW strip
# E face grade cuts (u0, u1, top, floor) [seen la_E1/E2]: doors + flanking white piers under the pedway, service pair.
E_HOLES = [(59.0, 67.0, F02 - 0.4, 0.08), (91.5, 93.5, 2.45, -0.25)]
# Twin roof ducts in the tower frame (a east, b north) [sat, approximate].
DUCTS = [[(-10.5, 12), (-10.5, 33), (-1, 33)], [(-8.7, 12), (-8.7, 31.2), (-1, 31.2)],
         [(-9.5, -12), (-9.5, -39), (2, -39)], [(-7.7, -12), (-7.7, -37.2), (2, -37.2)]]


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level (1.7 m over the local ground) camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


# Entrance review cameras, eye level. ent_W matches the pre-entrance-kit render (before/after pair).
_E = ak.Wall(T[1], T[2])
CAMERAS |= {
    "ent_W": (((-24.77, -2.06, 1.7), (-14.63, 2.21, 2.4), 24.0), (1024, 640)),
    "ent_E": eye(_E, 63.0, 12.0, -2.0, z=0.9, tz=1.8),
    "ent_E2": eye(_E, 66.0, 13.0, 12.0, z=1.3, tz=0.5),
    "ent_Esvc": eye(_E, 92.5, 9.0, -3.0, z=1.45, tz=1.2),
    "ent_Nexit": eye(ak.Wall(WING[4], WING[3]), 27.8, 8.0, -2.0),
}


def tower_frame(a, b):
    """Tower axes: a metres east across (W face -16.9, E +16.9), b metres north along (S -52.4, N +52.4)."""
    return (6.135 + 0.9217 * a - 0.388 * b, -3.575 + 0.388 * a + 0.9217 * b)


def pattern(K, w, u0, u1, rows, rng):
    """TFDL's random vertical strips [seen]: white panels, light and deep blue glass in 0.875 m
    multiples, a new random run per storey row, flat in the wall plane (lo). Thin vertical fins
    stand at the edges of most glass strips [seen sv E, Sep 2026] (hi)."""
    for z0, z1 in rows:
        u, white = u0, rng.random() < 0.5
        while u < u1 - 0.01:
            n = rng.choice((1, 2, 2, 3, 4, 5) if white else (1, 1, 2, 3, 4))
            v = min(u + n * 0.875, u1)
            if u1 - v < 0.875:
                v = u1
            if white:
                with K.tinted(rng.choice(((1, 1, 1), (1, 1, 1), (0.9, 0.92, 0.95)))):
                    w.quad(K, "lo", WHITE, u, v, z0, z1)
            else:
                w.quad(K, "lo", CLEAR if rng.random() < 0.35 else GLASS, u, v, z0, z1)
                for f in (u, v):
                    if u0 + 0.2 < f < u1 - 0.2 and rng.random() < 0.6:
                        w.box(K, "hi", WHITE, f - 0.03, f + 0.03, z0 + 0.15, z1 - 0.15, 0.0, 0.4)
            u, white = v, not white


def bars(K, w, u0, u1, z0, z1, floors, pitch=1.75, holes=()):
    """Curtain-wall relief standing in front of the pattern: full-height mullions, slab-edge transoms (md).
    Mullions over a door hole (u0, u1, top, ...) start at its top."""
    k = max(1, round((u1 - u0) / pitch))
    for i in range(1, k):
        u = u0 + i * (u1 - u0) / k
        zb = max([h[2] + 0.005 for h in holes if h[0] - 0.05 < u < h[1] + 0.05], default=z0)   # 5 mm off the soffit plane
        w.box(K, "md", MUL, u - 0.04, u + 0.04, zb, z1, 0, 0.1)
    for z in floors:
        w.box(K, "md", MUL, u0, u1, z - 0.12, z + 0.12, 0, 0.08)


def tower(K, rng):
    for name, w in zip("SENW", ak.walls(T)):
        low = TO_GRADE[name]
        cuts = sorted({0.0, w.L, *(min(x, w.L) for r in low for x in r)})
        holes = E_HOLES if name == "E" else []
        for a, b in zip(cuts, cuts[1:]):
            grade = any(r[0] <= a and min(r[1], w.L) >= b for r in low)
            if grade:                                                    # door holes: pattern only above them
                us = sorted({a, b, *(x for h in holes for x in h[:2] if a < x < b)})
                for c, d in zip(us, us[1:]):
                    top = next((h[2] for h in holes if h[0] <= c and d <= h[1]), ZB)
                    pattern(K, w, c, d, [(top, F02), (F02, POD)], rng)
            pattern(K, w, a, b, list(zip(TOWER[1:], TOWER[2:])), rng)
            w.quad(K, "lo", CLEAR, a, b, TOWER[0], TOWER[1])            # F03: clear glass band [seen ref1]
            w.quad(K, "lo", WHITE, a, b, TOWER[-1], TOP)                 # roof-edge fascia
            bars(K, w, a, b, ZB if grade else POD, TOWER[-1], TOWER[1:-1] + ([F02, POD] if grade else []),
                 holes=holes if grade else ())
        if name == "W":
            entrance_W(K, w)
        if name == "E":
            entrances_E(K, w)
    ak.parapet(K, T, TOWER[-1], TOP - TOWER[-1], WHITE, MUL, ROOF, t=0.25)


def entrance_W(K, w):
    """Main entrance [seen sv14_W1/W2, seen sv 2026-07 sv_W_main_zoom, OSM node 2328301709 (wheelchair=yes)]: storefront recessed
    0.5 m, 4 leaves S of centre, sidelights, level plaza (no steps); light-grey canopy [seen sv 2026-07] with a deep fascia on one front column and
    hangers up to the 2-storey atrium curtain wall [seen sv 2026-07]. Opener post [inferred; not visible in sv 2026-07]."""
    e0, e1 = ENTRANCE
    ak.entrance(K, w, e0, e1, z=0.05, doors=4, at=40.5, head=2.4, top=3.6, recess=0.5, glass=CLEAR,
                frame=MUL, wall=WHITE, stone=(CREAM, (0.8, 0.8, 0.8)),
                canopy=dict(out=2.6, z=4.2, fascia=0.4, u=(e0 + 0.1, e1 - 0.3), cols=[e0 + 0.4], mat=(WHITE, (0.78, 0.8, 0.82))),
                opener=(43.6, 1.0))
    with K.tinted((0.8, 0.8, 0.8)):
        w.quad(K, "lo", CREAM, e0, e1, ZB, 0.05)                         # threshold
    ak.curtain(K, w, 3.6, POD, CLEAR, MUL, e0, e1, mullion=1.15, transoms=[4.6, 6.9, 8.2, 9.5])
    ak.band(K, w, F02 - 0.3, F02 + 0.3, 0.15, MUL, e0, e1)
    k = round((e1 - e0) / 1.15)
    with K.tinted(DARK):                                                 # canopy hangers, on the mullions
        for i in range(1, k):
            u = e0 + i * (e1 - e0) / k
            ak.rod(K, "hi", MUL, w.p(u, 2.3, 4.22), w.p(u, 0.06, 6.6), 0.03)


def entrances_E(K, w):
    """E entrance under the pedway [seen la_E2, OSM node 12215142006]: 4 leaves, dark 2-row transom
    up to the pedway, white piers, 5 steps with 3 handrails, ramp N along the wall [seen la_E1], opener
    post. Service pair N of it [seen la_E1; position inferred]: solid leaves, no transom. Concrete plinth."""
    ak.entrance(K, w, 60.0, 66.0, z=0.08, doors=4, leaf=0.92, top=F02 - 0.4, glass=CLEAR, frame=MUL,
                wall=WHITE, stone=(CREAM, (0.8, 0.8, 0.8)), transom=(0.4, 0.4, 0.45),
                steps=dict(ground=-0.8, n=5, run=0.35, landing=2.6, u=(58.6, 66.6), rails=[58.75, 63.0, 66.45]),
                ramp=dict(length=9.0, drop=0.48, width=1.8), opener=(66.2, 1.2))
    ak.entrance(K, w, 91.5, 93.5, z=-0.25, leaf=0.85, head=2.35, top=2.45, recess=0.12,
                glass=(WHITE, (0.92, 0.92, 0.94)), frame=MUL, wall=MUL)
    for a, b in ((59.0, 60.0), (66.0, 67.0)):                            # white piers flanking the doors
        w.quad(K, "lo", WHITE, a, b, ZB, F02 - 0.4)
        w.box(K, "md", WHITE, a + 0.01, b - 0.01, ZB + 0.01, F02 - 0.41, 0, 0.06)
    with K.tinted((0.8, 0.8, 0.8)):
        for a, b, z in ((60.0, 66.0, 0.08), (91.5, 93.5, -0.25)):        # sills under the doors
            w.quad(K, "lo", CREAM, a, b, ZB, z)
    with K.tinted((0.72, 0.74, 0.77)):                                   # grey concrete base [seen la_E1]
        for a, b in ((0.0, 58.5), (67.1, 91.4), (93.6, w.L)):
            w.box(K, "md", CREAM, a, b, ZB + 0.01, 0.3, 0, 0.04)


def on_tower(w):
    return ak.on_ring(w.p(w.L / 2, 0, 0)[:2], T, 0.1, True)


def wing(K):
    """NW wing, 2 storeys: glass NW/NE faces [seen ref1, sv_N], mesh-screened W/S faces [seen sv_W2]."""
    ring = mk.ring(WING)
    for w in ak.walls(ring):
        if on_tower(w):
            continue
        if w.n[0] < -0.5 and abs(w.n[1]) < 0.6 or w.n[1] < -0.9:        # W and S faces: glass behind the mesh
            ak.curtain(K, w, ZB, POD, CLEAR, MUL, mullion=1.5, transoms=[4.4, F02 + 0.3])
        elif w.a == WING[4]:                                             # NE face with the exit door
            wing_exit(K, w)
            ak.band(K, w, F02 - 0.35, F02 + 0.35, 0.16, MUL)
        else:
            ak.curtain(K, w, ZB, POD, CLEAR, MUL, mullion=1.5, transoms=[4.0, 8.2])
            ak.band(K, w, F02 - 0.35, F02 + 0.35, 0.16, MUL)              # F02 slab band
        w.quad(K, "lo", MUL, 0, w.L, POD, POD_TOP)                       # metal fascia under the coping
    ak.parapet(K, ring, POD, POD_TOP - POD, WHITE, MUL, ROOF)
    mesh(K)


def wing_exit(K, w):
    """Exit near the wing's N corner [OSM node 12251409190 at the corner; bay and door inferred]: one
    glazed leaf in the curtain bay 1.5-3 m from the corner, the curtain split around it."""
    p = w.L / round(w.L / 1.5)                                           # the curtain's mullion pitch
    a, b = 18 * p + 0.03, 19 * p - 0.03                                  # bay 18 of 20, between its mullions
    for u0, u1 in ((0, a), (b, w.L)):
        ak.curtain(K, w, ZB, POD, CLEAR, MUL, u0, u1, mullion=1.5, transoms=[4.0, 8.2])
    ak.entrance(K, w, a, b, doors=1, head=2.3, top=2.45, recess=0.15, glass=CLEAR, frame=MUL, wall=MUL)
    w.quad(K, "lo", CLEAR, a, b, 2.45, POD)
    for z in (2.475, 4.0, 8.2, POD - 0.03):                              # 1 cm into the bay mullions, thinner
        w.box(K, "md", MUL, a - 0.01, b + 0.01, z - 0.025, z + 0.025, 0, 0.09)   # and shallower: no shared planes
    with K.tinted(DARK):
        w.quad(K, "lo", MUL, a, b, ZB, 0.0)                              # sill


def mesh(K):
    """Woven stainless mesh screen [seen sv_W2, NW2]: 1.1 m proud of the NW wing W face and the W
    20 m of its S face, from 4.5 m to above the parapet; 6 m bays with dark joints; outriggers."""
    a, c = (-53.36, 34.72), (-44.1, 12.72)
    s = ak.Wall(c, (-16.56, 6.8))
    corner = ak.offset_ring([a, c, s.p(20.0, 0, 0)[:2]], 1.1)[1]          # mitred corner
    for w in (ak.Wall(ak.Wall(a, c).p(0, 1.1, 0)[:2], corner), ak.Wall(corner, s.p(20.0, 1.1, 0)[:2])):
        w.box(K, "lo", MESH, 0, w.L, 4.5, POD_TOP + 0.5, 0, 0.1, back=True)
        bays = max(1, round(w.L / 6.0))
        with K.tinted(DARK):
            for i in range(bays + 1):
                u = min(max(i * w.L / bays, 0.06), w.L - 0.06)
                w.box(K, "hi", MUL, u - 0.06, u + 0.06, 4.5, POD_TOP + 0.5, 0.1, 0.16)
                w.box(K, "hi", MUL, u - 0.06, u + 0.06, 4.3, 4.5, -1.1, -0.02)   # outriggers
                w.box(K, "hi", MUL, u - 0.06, u + 0.06, POD_TOP + 0.3, POD_TOP + 0.5, -1.1, -0.02)


def sw_block(K):
    """Cream precast strip SW of the tower, one tall storey [plan, lidar, seen sv_W/W2]."""
    ring = mk.ring(SW)
    for w in ak.walls(ring):
        if on_tower(w):
            continue
        if w.n[1] > 0.8 and w.L > 10:                                    # N face onto the entrance plaza
            ops = [(1.2, 2.4, 0.0, POD - 0.6), (w.L - 4.0, w.L - 2.8, 0.0, POD - 0.6)]   # vertical slot windows
            ak.punched(K, w, ZB, POD_TOP, CREAM, ops, CLEAR, depth=0.25)
        else:
            w.quad(K, "lo", CREAM, 0, w.L, ZB, POD_TOP)
            if w.L > 10:                                                 # panel joints [seen sv_W2]
                with K.tinted((0.85, 0.85, 0.85)):
                    for z in (3.7, 7.4):
                        ak.band(K, w, z - 0.04, z + 0.04, 0.03, CREAM, 0.1, w.L - 0.1)
    ak.parapet(K, ring, POD, POD_TOP - POD, CREAM, MUL, ROOF)


def pedway(K):
    """Level-02 glazed bridge to MacKimmie Block [plan, seen sv E]: glass between dark fascias."""
    for i in (0, 2):                                                     # long sides only; the ends abut buildings
        w = ak.Wall(PEDWAY[i], PEDWAY[i + 1])
        ak.curtain(K, w, F02 + 0.4, F02 + 3.6, CLEAR, MUL, mullion=1.6)
        with K.tinted(DARK):
            w.quad(K, "lo", MUL, 0, w.L, F02 - 0.4, F02 + 0.4)
            w.quad(K, "lo", MUL, 0, w.L, F02 + 3.6, F02 + 4.3)
    with K.tinted(DARK):
        K.poly("lo", ROOF, PEDWAY, F02 + 4.3)
        K.poly("lo", MUL, PEDWAY, F02 - 0.4, up=False)


def roof(K):
    """Penthouse and roof structures [plan P1, lidar], ducts [sat, approximate]."""
    ph, core, north, s1, s2 = [mk.ring(p["exterior"]) for p in O["floors"]["P1"]["polygons"]]
    ak.prism(K, ph, TOWER[-1], PH, MECH)                                 # louvred penthouse [seen sv_W]
    ak.parapet(K, ph, PH - 0.5, 0.5, MECH, MUL, ROOF)
    ak.prism(K, core, TOWER[-1], PH + 0.5, MECH, ROOF)                   # SE stair/elevator core [lidar 35]
    ak.prism(K, north, TOWER[-1], 31.7, MECH, ROOF)                      # N mechanical box [lidar 32.5]
    for r in (s1, s2):
        ak.prism(K, r, TOWER[-1], 31.4, MECH, ROOF, tag="hi")
    for path in DUCTS:                                                   # white ducts on low stands
        pts = [tower_frame(a, b) for a, b in path]
        for k, (p, q) in enumerate(zip(pts, pts[1:])):
            w, h = ak.Wall(p, q), 0.7 - 0.03 * k                          # unequal widths: no shared planes at elbows
            w.box(K, "hi", WHITE, -0.7, w.L + 0.7, 29.9 + 0.02 * k, 31.2 - 0.02 * k, -h, h, back=True)
    for a, b in ((5, 40), (-6, 44), (8, 28), (-4, -24), (6, -48), (-8, -46)):   # roof hatches and vents
        ak.prism(K, mk.rect(*tower_frame(a, b), 1.2, 1.2, 23), TOWER[-1], 30.2, MECH, MECH, tag="hi")
    for a, b, h in ((4, 2, 4.0), (-6, -6, 3.0)):                         # masts [seen sv_W]
        ak.prism(K, mk.rect(*tower_frame(a, b), 0.25, 0.25, 0), PH - 0.5, PH + h, MUL, MUL, tag="hi")


def build():
    K = ak.Kit()
    K.tint[ROOF] = (0.86, 0.88, 0.9)                                     # cooler grey membrane [sat]
    rng = random.Random(2011)                                            # fixed seed: same pattern every build
    tower(K, rng)
    wing(K)
    sw_block(K)
    pedway(K)
    roof(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  osm="way/539331376", name="Taylor Family Digital Library", storeys=6)


if __name__ == "__main__":
    main()
