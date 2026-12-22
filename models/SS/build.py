"""SS (Social Sciences) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/SS/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: SS.blend, SS.glb (hi), SS_md.glb, SS_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
from lettering import Pen, letters  # noqa: E402
import modelkit as mk  # noqa: E402
import numpy as np  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 5                         # committable reference photos in refs/
LO_MERGE = {"cf_trim_dark": "cf_glass_dark", "cf_glass_clear": "cf_glass_dark",
            "cf_roof_grey": "cf_precast_cream", "cf_rooftop_mech": "cf_precast_cream"}

# -------------------------------------------------------------------- BUILD ----
# Social Sciences (1969): 14-storey precast slab tower, end walls reclad 2023 (S: PV, N: dark metal
# panels), one-storey W podium. Heights in this file are above the LiDAR datum 1106.58 m ASL = E-side
# grade, where the lowest window row starts (B1, Street View 2026); the W plaza is ~2 m higher. Heights
# from NRCan HRDEM (2020): roof 61.3, parapet 62.3, N penthouse 67.5, S roof strip 63.3, podium 9.1
# (refpack/REFS.md). build() lowers the model by DZ so z 0 = floor 01 = 1110.7 m ASL, the viewer base
# (data/terrain.json, data/floor_levels.json); the B1 storey on the E side still reaches grade (z -DZ).
DZ = 4.12
ST, NR, Z0 = 4.3, 14, 0.3        # storey, window rows on the E face, first floor line
ROOF, TOP = 61.3, 62.3
POD_ROOF, POD_TOP = 8.4, 9.1
BLADE, NBAY = 4.2, 15            # solid end blade on each long face; window bays between them [seen SV]
# Precast frame of a window bay, per 3.22 x 4.3 m [scaled from sv_e0, Jul 2026]: (half width, bottom, top) above the storey line
FRAME, SPLAY, LIGHT = (1.46, 0.15, 4.15), (1.24, 0.42, 4.0), (1.09, 0.68, 3.88)
PIER, SPLIT, DOOR = 0.235, 2.9, 0.95          # half width of the pier between the lights, head of the lower pane, half door opening
PROUD, PANE, BACK = 0.2, -0.2, -0.25          # depths: frame front, glass, back of the open joints
# Untinted library cream is the sunlit precast of sv_s_far (223,213,188). The multipliers only darken.
JOINT = (0.42, 0.38, 0.32)       # shaded gap between the frames
THIN = (0.7, 0.68, 0.64)         # panel joints
PANEL = (0.965, 0.922, 0.828)    # smooth cream panels of 2023 on cf_trim_white: 223,213,188 sunlit
STEEL = (0.55, 0.37, 0.22)       # weathering steel 120,77,39 [sv_s]
PV, NPANEL = (0.68, 0.66, 0.82), (0.72, 0.74, 0.8)
MODULE = (0.6, 0.62, 0.72)
BLIND = (0.62, 0.6, 0.56)        # lower panes: glass with pale blinds behind
GREY = (0.82, 0.81, 0.79)        # podium concrete
# Height of the two notches of a S fin along the wall (u from the SW corner, z) [seen sv_s for u 7-17; beyond that inferred]
NOTCH_LO = (0, 3.5, 7.6, 8.8, 10.0, 14.4, 15.4, 16.5, 17.0, 20.0, 23.4), (2.4, 3.3, 2.6, 2.3, 2.8, 3.1, 4.2, 4.5, 4.3, 2.9, 2.5)
NOTCH_HI = (0, 3.5, 7.0, 8.2, 9.9, 10.5, 14.4, 16.0, 16.4, 18.0, 23.4), (5.2, 6.2, 3.9, 4.6, 5.1, 4.9, 5.3, 6.5, 5.9, 6.4, 4.8)

# Tower rectangle (storey 02-13 plan outline, IoU 0.92 with OSM), CCW: SW, SE, NE, NW.
TOWER = [(11.0, -28.5), (31.5, -17.2), (3.7, 32.2), (-16.8, 20.8)]
# W podium (plan 01): its E edge (11.0, -28.5) -> (-15.44, 18.4) lies on the tower W face.
POD = [(2.0, -30.2), (11.0, -28.5), (-15.44, 18.4), (-27.1, 11.7), (-28.1, 8.5), (-18.2, 5.7)]


def local(u, v):
    """Roof plan point u m south of the N end, v m east of the W face."""
    w = ak.walls([TOWER[3], TOWER[0]])[0]
    return w.p(u, -v, 0)[:2]


def rect_uv(u0, u1, v0, v1):
    pts = [local(u0, v0), local(u0, v1), local(u1, v1), local(u1, v0)]
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
    return pts if area > 0 else pts[::-1]


def bay(K, w, c, z, glazed=True):
    """One precast frame of 2.92 x 4.0 m centred at u = c on the storey line z: a front ring that stands proud of the open
    joints, splayed reveals, and two lights (dark upper pane, lower pane with blinds) either side of a pier [seen sv_e0,
    sv_e12, 2026]. glazed=False: only the ring, down to grade, for the door."""
    P, Q = lambda u, h, o: w.p(c + u, o, z + h), w.quad
    cream = "cf_precast_cream"
    n = (*w.n, 0)

    def ring(tag, a, oa, b, ob):         # a, b = (half width, bottom, top) at depths oa, ob
        A, B = ([P(-r[0], r[1], o), P(r[0], r[1], o), P(r[0], r[2], o), P(-r[0], r[2], o)]
                for r, o in ((a, oa), (b, ob)))
        for i in range(0 if glazed else 1, 4):
            j = (i + 1) % 4
            K.face(tag, cream, [A[i], A[j], B[j], B[i]], n)

    z0 = FRAME[1] if glazed else -z
    hole = SPLAY if glazed else (DOOR, z0, 3.85)
    ring("md", (FRAME[0], z0, FRAME[2]), PROUD, hole, PROUD)
    for s in (-1, 1):                    # outer sides, seen across the joints
        K.face("hi", cream, [P(s * FRAME[0], h, o) for h, o in ((z0, BACK), (z0, PROUD), (FRAME[2], PROUD), (FRAME[2], BACK))],
               (s * w.t[0], s * w.t[1], 0))
    for h, up in ((z0, -1), (FRAME[2], 1)):
        K.face("hi", cream, [P(u, h, o) for u, o in ((-FRAME[0], BACK), (FRAME[0], BACK), (FRAME[0], PROUD), (-FRAME[0], PROUD))],
               (0, 0, up))
    if not glazed:
        return
    ring("md", SPLAY, PROUD, LIGHT, PANE)
    with K.tinted(BLIND):
        Q(K, "md", "cf_glass_clear", c - LIGHT[0], c + LIGHT[0], z + LIGHT[1], z + SPLIT, PANE)
    Q(K, "md", "cf_glass_dark", c - LIGHT[0], c + LIGHT[0], z + SPLIT, z + LIGHT[2], PANE)
    Q(K, "md", cream, c - PIER, c + PIER, z + 0.5, z + 3.97, 0)
    for s in (-1, 1):
        K.face("hi", cream, [P(s * PIER, h, o) for h, o in ((0.5, PANE), (0.5, 0), (3.97, 0), (3.97, PANE))],
               (s * w.t[0], s * w.t[1], 0))


def grid_face(K, w, z0, rows, doors=()):
    """Long face: 15 bays of proud precast frames between two solid end blades.
    doors: bay indices whose ground-row frame holds an entrance (E face, see east_entrance)."""
    pitch = (w.L - 2 * BLADE) / NBAY
    cs = [BLADE + (i + 0.5) * pitch for i in range(NBAY)]
    a, b = BLADE, w.L - BLADE
    cream, top = "cf_precast_cream", Z0 + rows[-1] * ST + ST
    with K.tinted(JOINT):                                        # back of the open joints
        w.quad(K, "md", cream, a, b, z0, top + 0.1, BACK)
    for k in rows:
        for i, c in enumerate(cs):
            bay(K, w, c, Z0 + k * ST, glazed=not (k == 0 and i in doors))
    w.box(K, "md", cream, a, b, top + 0.05, TOP - 0.05, BACK, 0.12)
    # far tier: a glass band per row, crossed by a wide strip at each joint and a thin one at each pier
    w.quad(K, "lo_only", cream, a, b, z0, TOP)
    for k in rows:
        z = Z0 + k * ST
        w.quad(K, "lo_only", "cf_glass_dark", a, b, z + LIGHT[1], z + LIGHT[2], 0.06)
    for i, c in enumerate(cs):
        zb = Z0 + ST if i in doors else z0
        w.quad(K, "lo_only", cream, c - PIER, c + PIER, zb, top, 0.12)
    for i in range(NBAY + 1):
        c = a + i * pitch
        h = pitch / 2 - LIGHT[0]
        w.quad(K, "lo_only", cream, max(a, c - h), min(b, c + h), z0, top, 0.12)
    for s, end in ((1, 0.0), (-1, w.L)):
        def span(x0, x1):
            return sorted((end + s * x0, end + s * x1))
        panels(K, w, *span(0, 3.45), z0, TOP - 0.05, 0.15)
        w.box(K, "md", cream, *span(3.45, BLADE), z0, TOP - 0.05, BACK, 0.05)      # stepped strip beside the first frame
        w.quad(K, "lo_only", cream, *span(3.45, BLADE), z0, TOP - 0.05, 0.05)
        joints(K, w, *span(0, 3.45), z0, TOP - 0.05, 0.17)


def panels(K, w, u0, u1, z0, z1, out=0.0):
    """Smooth cream wall; the far tier takes the precast instead, to save a material."""
    for tag, mat, tint in (("md", "cf_trim_white", PANEL), ("lo_only", "cf_precast_cream", (1.0, 1.0, 1.0))):
        with K.tinted(tint):
            if out:
                w.box(K, tag, mat, u0, u1, z0, z1, 0, out)
            else:
                w.quad(K, tag, mat, u0, u1, z0, z1)


def joints(K, w, u0, u1, z0, z1, o):
    """Thin panel joints: vertical every ~1.1 m, horizontal every ~1.9 m [seen sv_e0, sv_s_far, 2026]."""
    with K.tinted(THIN):
        n = round((u1 - u0) / 1.13)
        for i in range(1, n):
            u = u0 + (u1 - u0) * i / n
            w.quad(K, "hi", "cf_precast_cream", u - 0.012, u + 0.012, z0, z1, o)
        for i in range(1, int((z1 - z0) / 1.9)):
            w.quad(K, "hi", "cf_precast_cream", u0, u1, z0 + i * 1.9 - 0.015, z0 + i * 1.9 + 0.015, o + 0.01)


def east_entrance(K, w):
    """E bay 0 door at grade beside the SE blade [seen sv_e0, Jul 2026; OSM node (29.5,-11.2) double, permissive]: the
    whole frame opening is dark glazing with a glazed pair and two pulls in the middle; no canopy, no steps (flush path).
    The recess keeps the glass in front of the BACK wall of the open joints.
    No door at bay 12: the ground row shows windows in every bay [seen sv_e12, Jun 2026]; the OSM node (12.2,22.3) is
    not modelled."""
    c = BLADE + (w.L - 2 * BLADE) / NBAY / 2
    f = ak.Wall(w.p(0, PROUD, 0)[:2], w.p(w.L, PROUD, 0)[:2])    # front plane of the frames
    ak.entrance(K, f, c - DOOR, c + DOOR, z=0.0, doors=2, leaf=0.8, head=2.3, top=Z0 + 3.85, recess=0.4, glass="cf_glass_dark",
                frame="cf_trim_dark", wall="cf_precast_cream", stone=("cf_precast_cream", (0.7, 0.7, 0.68)))


def podium_entrance(K, w):
    """Podium W-side entrance [OSM node level 1, hinged, permissive; position [seen] on the node, look
    [inferred, no photo]: two glazed pairs in the glazing line at plaza level, no canopy [ref1: fascia above]."""
    ak.curtain(K, w, 2.2, 6.4, "cf_glass_dark", "cf_trim_dark", 0, 3.5, mullion=1.6, transoms=[5.2])
    ak.curtain(K, w, 2.2, 6.4, "cf_glass_dark", "cf_trim_dark", 7.5, w.L, mullion=1.6, transoms=[5.2])
    ak.curtain(K, w, 5.2, 6.4, "cf_glass_dark", "cf_trim_dark", 3.5, 7.5, mullion=1.6)
    ak.entrance(K, w, 3.5, 7.5, z=2.2, doors=2, head=4.5, top=5.2, recess=0.4, glass="cf_glass_dark",
                frame="cf_trim_dark", wall="cf_trim_dark", stone=("cf_precast_cream", (0.7, 0.7, 0.68)))


def end_face(K, w, strips, z_panel, colour):
    """N/S end: smooth cream wall to the coping, dark panel strips standing off it; the wall shows between them as ribs."""
    panels(K, w, 0, w.L, z_panel - 0.4, TOP)
    with K.tinted(colour):
        for a, b in strips:
            w.box(K, "lo", "cf_metal_dark", a, b, z_panel, ROOF + 0.3, 0, 0.15)


def south_end(K, w):
    """PV wall (2023): seven strips two modules wide and a single one at the E corner, 1.1 x 2 m modules, over a cream band
    and the weathering-steel fins [seen sv_s_far Jun 2026, sv_s Jul 2026; heights scaled from the storeys in sv_s_far]."""
    strips = [(0.25 + i * 2.95, 2.65 + i * 2.95) for i in range(7)] + [(20.9, 22.1)]
    end_face(K, w, strips, 10.1, PV)
    with K.tinted(MODULE):               # aluminium edges of the modules
        for a, b in strips:
            if b - a > 2:
                w.quad(K, "hi", "cf_precast_cream", (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, 10.1, ROOF + 0.3, 0.17)
            for k in range(1, 26):
                w.quad(K, "hi", "cf_precast_cream", a, b, 10.1 + k * 1.98 - 0.02, 10.1 + k * 1.98 + 0.02, 0.165)
    panels(K, w, 0, w.L, 0, 9.7)
    joints(K, w, 0, w.L, 0, 9.7, 0.01)
    # fins: 4 cm plates 0.52 m apart, straight but for two short notches in the front edge [seen sv_s]
    n, z0, z1, full = 41, 1.3, 8.4, 0.5
    with K.tinted(STEEL):
        for i in range(n):
            u = 0.9 + i * (w.L - 2.4) / (n - 1)
            pts = [(0.12, z0), (full, z0)]
            for (us, zs), dip in ((NOTCH_LO, 0.08 + 0.03 * (i % 3)), (NOTCH_HI, 0.15 - 0.03 * (i % 4))):
                z = float(np.interp(u, us, zs))
                pts += [(full, z - 0.55), (full - dip * 0.7, z - 0.25), (full - dip, z), (full, z + 0.15)]
            pts += [(full, z1), (0.12, z1)]
            for s in (-1, 1):
                K.face("md", "cf_precast_cream", [w.p(u + s * 0.02, o, z) for o, z in pts], (s * w.t[0], s * w.t[1], 0))
            for (o0, a), (o1, b) in zip(pts[1:], pts[2:-1]):
                K.face("hi", "cf_precast_cream", [w.p(u - 0.02, o0, a), w.p(u + 0.02, o0, a), w.p(u + 0.02, o1, b), w.p(u - 0.02, o1, b)],
                       (*w.n, 0))
            w.quad(K, "lo_only", "cf_precast_cream", u - 0.13, u + 0.13, z0, z1, 0.1)    # what a fin covers from afar
            for z in (2.95, 7.1):
                w.box(K, "hi", "cf_precast_cream", u - 0.04, u + 0.04, z, z + 0.08, 0, 0.13)


def north_end(K, w):
    """Dark panels in eight strips to both corners (the E one half as wide), cream ribs of 0.25 m, no cream corner
    [seen models/ST sv_Nslot, sv_Link, sv_Wwing, Jul 2026]. N base: cream wall with a glazed door in the middle [plan
    recess; look inferred, no exterior photo]. It is inside the Science Theatres podium (ST OSM footprint shares this
    wall; DSM 9.0-9.1 m over the whole strip 3-14 m N of it = ST roof [lidar]), so no outdoor canopy."""
    ribs = [1.3 + i * 3.1 for i in range(7)]
    end_face(K, w, list(zip([0.05] + [r + 0.25 for r in ribs], ribs + [w.L - 0.05])), 5.0, NPANEL)
    m = w.L / 2
    ak.punched(K, w, 0, 4.6, "cf_precast_cream", [(m - 3.5, m + 3.5, 0, 3.4)], "cf_glass_dark", depth=0.6,
               mullion=1.75, frame="cf_trim_dark", mtag="hi")


def podium_sign(K, w, u, z, h):
    """Dark bar with the raised white "SCIENCES" on the podium fascia over the W plaza, the same sign Science Theatres
    has [seen Street View, Jul 2026; Commons ref1, Jul 2018]. w.p's o 0.25 is the fascia's face."""
    L = 7.6 * h
    w.box(K, "md", "cf_metal_dark", u - L / 2, u + L / 2, z - h, z + h, 0.25, 0.35)
    letters(Pen(K, "cf_trim_white"), "SCIENCES", w.p(u, 0.37, z - h / 2), h, right=w.t, max_w=L * 0.85)


def podium(K):
    ring = mk.ring(POD)
    for w in ak.walls(ring):
        if w.L > 50:             # shared with the tower W face
            continue
        with K.tinted(GREY):
            w.quad(K, "lo", "cf_precast_cream", 0, w.L, 0, 2.2)
            w.box(K, "md", "cf_precast_cream", 0, w.L, 6.4, POD_TOP, 0, 0.25)
            w.quad(K, "lo_only", "cf_precast_cream", 0, w.L, 6.4, POD_TOP)
        if abs(w.a[0] + 28.1) < 0.1 and abs(w.a[1] - 8.5) < 0.1:
            podium_entrance(K, w)
        else:
            ak.curtain(K, w, 2.2, 6.4, "cf_glass_dark", "cf_trim_dark", mullion=1.6, transoms=[5.2])
    with K.tinted(GREY):
        ak.parapet(K, ring, POD_ROOF, POD_TOP - POD_ROOF, "cf_precast_cream", "cf_precast_cream", "cf_roof_grey")
    podium_sign(K, _PW, 5.2, 8.0, 0.3)


def build():
    K = ak.Kit()
    ring = mk.ring(TOWER)
    s, e, n, wst = ak.walls(ring)
    grid_face(K, e, 0, range(NR), doors=(0,))
    east_entrance(K, e)
    grid_face(K, wst, POD_ROOF, range(2, NR))
    panels(K, wst, 0, 2.76, 0, POD_ROOF, 0.15)     # NW blade below the podium roof (the podium stops 2.8 m short of the N end)
    south_end(K, s)
    north_end(K, n)
    ak.parapet(K, ring, ROOF, TOP - ROOF, "cf_precast_cream", "cf_precast_cream", "cf_roof_grey")
    # N mechanical penthouse [lidar 67.5; sat] and S roof strip (plan 14) [lidar 63.3]
    with K.tinted((0.88, 0.87, 0.85)):
        ak.prism(K, rect_uv(0.6, 15.5, 5.0, 19.0), ROOF, 67.5, "cf_precast_cream", "cf_roof_grey")
    ak.prism(K, rect_uv(52.6, 56.0, 0.7, 22.8), ROOF, 63.3, "cf_rooftop_mech", "cf_roof_grey")
    for r in (rect_uv(4.0, 7.0, 9.0, 13.0), rect_uv(9.0, 12.0, 12.0, 16.0)):      # fans [lidar ~70; sat]
        ak.prism(K, r, 67.5, 69.8, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    ak.prism(K, rect_uv(18.5, 21.5, 10.5, 13.5), ROOF, 63.2, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    podium(K)
    for fs in K.parts.values():                       # z 0 = viewer base (see DZ)
        fs[:] = [[(x, y, z - DZ) for x, y, z in f] for f in fs]
    return K


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so its old z 0 meets it (as ENB)."""
    obj.location.z += DZ
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= DZ


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = -DZ                     # render ground at the old z 0
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


# ---------------------------------------------------------------- cameras ----
CAMERAS = {}
# ref1_nw (576 x 768): fitted with scipy at a fixed 39 mm (phone lens) on 12 W-face points (the grid
# edge at seven frame tops, four coping bay joints, the NW blade top; rms 7 px). All the points are on
# one plane, so mk.fit_camera drifted to a 58 mm lens below ground.
CAMERAS["ref1_nw"] = ({"loc": (-45.875, -27.993, 9.297 - DZ), "euler": (2.035, -0.185, -0.983), "lens": 39.0}, (576, 768))
# Eye-level entrance cameras (1.7 m over the local ground); post-shift z.
_TW = ak.walls(mk.ring(TOWER))[1]
_PW = ak.Wall((-28.1, 8.5), (-18.2, 5.7))


def eye(w, u, out, du=0.0, g=0.0):
    return ((w.p(u + du, out, g + 1.7 - DZ), w.p(u, 0, g + 1.6 - DZ), 24.0), (1024, 640))


CAMERAS |= {"ent_E": eye(_TW, 5.8, 10.0, -2.0), "ent_E12": eye(_TW, 44.45, 10.0, -2.0),
            "ent_W": eye(_PW, 5.5, 9.0, -1.0, g=2.2)}
# View-only: Street View 2026 (refs/view_only/SHOTS.md; sv_nslot, sv_nwing: models/ST); roof straight down vs the Esri z19 tile.
# sv_s stands 2.6 m nearer the wall than its URL says: the height of the fins in the photo needs that.
VIEWS = {"sv_e0": ak.sv_cam(51.5, -12.1, 2.0 - DZ, 280, 0, 50, (1280, 800)),
         "sv_e": ak.sv_cam(86.1, 6.7, 2.1 - DZ, 250, 15, 90, (1280, 800)),
         "sv_e12": ak.sv_cam(32.7, 26.6, 2.5 - DZ, 241, 0, 80, (1280, 800)),
         "sv_s": ak.sv_cam(24.5, -25.6, 2.5 - DZ, 325, 15, 90, (1280, 800)),
         "sv_s_far": ak.sv_cam(78.2, -11.8, 2.1 - DZ, 262, 5, 80, (1280, 800)),
         "sv_nslot": ak.sv_cam(-13.7, 98.3, 6.0 - DZ, 157, 0, 40, (1280, 577)),
         "sv_nwing": ak.sv_cam(-13.7, 98.3, 6.0 - DZ, 136, 0, 80, (1280, 577)),
         "vo_sv_sign": ak.sv_cam(-13.5, -33.8, 3.6 - DZ, 345, 10, 20, (1280, 800)),
         "vo_top": (((0.6, 3.2, 700.0), (0.6, 3.21, 0.0), 175.0), (768, 768))}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Social Sciences",
                  storeys=14, notes="Social Sciences (1969): 14-storey precast egg-crate slab (15 paired-window bays "
                  "per long face between solid end blades), end walls reclad 2023 (S: PV, N: dark metal panels), "
                  "one-storey W podium. z0 = floor 01 = 1110.7 m ASL (viewer base; E grade at B1 is z -4.12); heights from NRCan HRDEM 2020.")


if __name__ == "__main__":
    main()
