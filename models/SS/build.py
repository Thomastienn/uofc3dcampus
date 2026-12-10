"""SS (Social Sciences) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/SS/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: SS.blend, SS.glb (hi), SS_md.glb, SS_lo.glb, meta.json, renders/.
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
REFS = 5                         # committable reference photos in refs/
LO_MERGE = {"cf_trim_dark": "cf_glass_dark", "cf_glass_spandrel": "cf_glass_dark", "cf_metal_dark": "cf_glass_dark",
            "cf_metal_corten": "cf_precast_cream", "cf_roof_grey": "cf_precast_cream",
            "cf_rooftop_mech": "cf_precast_cream"}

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
SILL, HEAD, WIN = 0.65, 3.7, 2.4
CORNER = 1.0                     # cream corner strip on the N/S ends
CREAM = (0.93, 0.9, 0.84)        # weathered precast, a shade off the library cream
GREY = (0.82, 0.81, 0.79)        # podium concrete
JOINT = (0.55, 0.54, 0.52)
DEPTH = 0.4                      # window reveal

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


def grid_face(K, w, z0, rows, doors=()):
    """Long face: precast egg-crate of 15 paired-window bays between two proud end blades.
    doors: bay indices whose ground-row window is left open for ak.entrance (E face, see entrances)."""
    pitch = (w.L - 2 * BLADE) / NBAY
    cols = [(BLADE + (i + 0.5) * pitch - WIN / 2, BLADE + (i + 0.5) * pitch + WIN / 2) for i in range(NBAY)]
    ops = ak.grid(cols, [(Z0 + k * ST + SILL, Z0 + k * ST + HEAD) for k in rows])
    holes = [cols[i] for i in doors]
    ops = [o for o in ops if not (o[2] < Z0 + HEAD and (o[0], o[1]) in holes)]
    zh = Z0 + HEAD                                  # holes span z0..zh, the top of the ground-row windows
    with K.tinted(CREAM):
        us = [BLADE] + [x for h in holes for x in h] + [w.L - BLADE]
        if holes:                                   # lower band in runs between the door holes, upper band whole
            for a, b in zip(us[::2], us[1::2]):
                ak.punched(K, w, z0, zh, "cf_precast_cream", [o for o in ops if o[3] <= zh and a <= o[0] and o[1] <= b],
                           "cf_glass_dark", depth=DEPTH, u0=a, u1=b)
            ak.punched(K, w, zh, TOP, "cf_precast_cream", [o for o in ops if o[2] >= zh], "cf_glass_dark",
                       depth=DEPTH, u0=BLADE, u1=w.L - BLADE)
        else:
            ak.punched(K, w, z0, TOP, "cf_precast_cream", ops, "cf_glass_dark", depth=DEPTH, u0=BLADE, u1=w.L - BLADE)
        for u0, u1 in ((0, BLADE), (w.L - BLADE, w.L)):
            w.box(K, "lo", "cf_precast_cream", u0, u1, z0, TOP - 0.05, 0, 0.15)
        with K.tinted(JOINT):    # joints between the precast frames [seen ref5, SV 2026]
            for i in range(1, NBAY):
                u = BLADE + i * pitch
                w.quad(K, "hi", "cf_precast_cream", u - 0.04, u + 0.04, z0, ROOF - 0.8, o=0.01)
            for k in rows:
                z = Z0 + k * ST
                if z > z0 + 0.1:
                    for a, b in zip(us[::2], us[1::2]) if z < zh else [(BLADE, w.L - BLADE)]:
                        w.quad(K, "hi", "cf_precast_cream", a, b, z - 0.04, z + 0.04, o=0.015)
    # untinted library cream: window frames and the centre mullion of each pair are lighter [seen ref1, ref5]
    for a, b, za, zb in ops:
        m = (a + b) / 2
        w.box(K, "md", "cf_precast_cream", m - 0.07, m + 0.07, za, zb, -DEPTH, -DEPTH + 0.1)
        for u0, u1, z_0, z_1 in ((a, a + 0.1, za, zb), (b - 0.1, b, za, zb),
                                 (a + 0.1, b - 0.1, za, za + 0.1), (a + 0.1, b - 0.1, zb - 0.1, zb)):
            w.quad(K, "hi", "cf_precast_cream", u0, u1, z_0, z_1, o=-DEPTH + 0.03)
    return holes


def east_entrances(K, w, holes):
    """E bay 0 door at grade beside the SE blade [seen sv 2026-07 sv_e0; OSM node (29.5,-11.2) double,
    permissive]: ONE dark recessed single leaf (~1.2 m) centred in the bay, no transom, no canopy, no steps
    (flush path), cream panel either side and above [seen sv 2026-07]. No door at bay 12: the ground row
    shows windows in every bay [seen sv 2026-06 sv_e12]; the OSM node (12.2,22.3) is not modelled."""
    for a, b in holes:
        m, h = (a + b) / 2, 0.75
        ak.entrance(K, w, m - h, m + h, z=0.0, doors=1, leaf=1.2, head=2.5, top=2.5, recess=DEPTH, glass="cf_glass_dark",
                    frame="cf_trim_dark", wall="cf_precast_cream", stone=("cf_precast_cream", (0.7, 0.7, 0.68)))
        with K.tinted(CREAM):    # solid cream infill of the rest of the bay opening
            for u0, u1, z0, z1 in ((a, m - h, 0, Z0 + HEAD), (m + h, b, 0, Z0 + HEAD), (m - h, m + h, 2.5, Z0 + HEAD)):
                w.box(K, "md", "cf_precast_cream", u0, u1, z0, z1, -DEPTH, -DEPTH + 0.15)


def podium_entrance(K, w):
    """Podium W-side entrance [OSM node level 1, hinged, permissive; position [seen] on the node, look
    [inferred, no photo]: two glazed pairs in the glazing line at plaza level, no canopy [ref1: fascia above]."""
    ak.curtain(K, w, 2.2, 6.4, "cf_glass_dark", "cf_trim_dark", 0, 3.5, mullion=1.6, transoms=[5.2])
    ak.curtain(K, w, 2.2, 6.4, "cf_glass_dark", "cf_trim_dark", 7.5, w.L, mullion=1.6, transoms=[5.2])
    ak.curtain(K, w, 5.2, 6.4, "cf_glass_dark", "cf_trim_dark", 3.5, 7.5, mullion=1.6)
    ak.entrance(K, w, 3.5, 7.5, z=2.2, doors=2, head=4.5, top=5.2, recess=0.4, glass="cf_glass_dark",
                frame="cf_trim_dark", wall="cf_trim_dark", stone=("cf_precast_cream", (0.7, 0.7, 0.68)))


def end_face(K, w, z_panel, panel, base):
    """N/S end: cream corner strips, panel wall (PV or metal) with light joint bars, coping band."""
    u0, u1 = CORNER, w.L - CORNER
    with K.tinted(CREAM):
        for a, b in ((0, u0), (u1, w.L)):
            w.quad(K, "lo", "cf_precast_cream", a, b, 0, TOP)
        w.quad(K, "lo", "cf_precast_cream", u0, u1, ROOF + 0.3, TOP)
    base(K, w, u0, u1)
    with K.tinted((0.85, 0.85, 0.84)):
        ak.curtain(K, w, z_panel, ROOF + 0.3, panel, "cf_precast_cream", u0, u1, mullion=2.4, bar=(0.2, 0.06))
    with K.tinted((0.45, 0.46, 0.48)):  # faint panel joints each storey: the vertical strips dominate [SV 2026]
        for k in range(NR):
            z = Z0 + k * ST
            if z > z_panel + 1:
                w.quad(K, "hi", "cf_precast_cream", u0, u1, z - 0.03, z + 0.03, o=0.01)


def south_base(K, w, u0, u1):
    """Cream panel wall with vertical corten fins ~1 m apart at the S base [seen sv 2026-07 sv_s, sv_s_far;
    fin height ~7 m [inferred]: sv_s_far shows them up to ~2 storeys]."""
    with K.tinted(CREAM):
        w.quad(K, "lo", "cf_precast_cream", u0, u1, 0, 7.0)
    with K.tinted((0.78, 0.68, 0.62)):  # weathered, browner than the library swatch
        for i in range(int((u1 - u0) / 1.0)):
            u = u0 + 0.5 + i * 1.0
            w.box(K, "md", "cf_metal_corten", u - 0.15, u + 0.15, 0, 7.0, 0, 0.25)


def north_base(K, w, u0, u1):
    """N base: cream wall with a glazed door in the middle [plan recess; look inferred, no exterior photo]. It is inside the
    Science Theatres podium (ST OSM footprint shares this wall; DSM 9.0-9.1 m over the whole strip 3-14 m N
    of it = ST roof [lidar]), so no outdoor canopy: the old one hung 3.2 m over ground inside ST."""
    m = w.L / 2
    with K.tinted(CREAM):
        ak.punched(K, w, 0, 4.6, "cf_precast_cream", [(m - 3.5, m + 3.5, 0, 3.4)], "cf_glass_dark", depth=0.6,
                   mullion=1.75, frame="cf_trim_dark", u0=u0, u1=u1, mtag="hi")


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


def build():
    K = ak.Kit()
    ring = mk.ring(TOWER)
    s, e, n, wst = ak.walls(ring)
    east_entrances(K, e, grid_face(K, e, 0, range(NR), doors=(0,)))
    grid_face(K, wst, POD_ROOF, range(2, NR))
    with K.tinted(CREAM):        # NW blade below the podium roof (the podium stops 2.8 m short of the N end)
        wst.box(K, "lo", "cf_precast_cream", 0, 2.76, 0, POD_ROOF, 0, 0.15)
    end_face(K, s, 7.0, "cf_glass_spandrel", south_base)
    end_face(K, n, 4.6, "cf_metal_dark", north_base)
    with K.tinted(CREAM):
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
# View-only: Street View 2026 of the E face from the east; roof straight down vs the Esri z19 tile.
VIEWS = {"sv_e0": ak.sv_cam(51.5, -12.1, 2.0 - DZ, 280, 0, 50, (1280, 800)),
         "sv_e": ak.sv_cam(86.1, 6.7, 2.1 - DZ, 250, 15, 90, (1280, 800)),
         "vo_top": (((0.6, 3.2, 700.0), (0.6, 3.21, 0.0), 175.0), (768, 768))}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Social Sciences",
                  storeys=14, notes="Social Sciences (1969): 14-storey precast egg-crate slab (15 paired-window bays "
                  "per long face between solid end blades), end walls reclad 2023 (S: PV, N: dark metal panels), "
                  "one-storey W podium. z0 = floor 01 = 1110.7 m ASL (viewer base; E grade at B1 is z -4.12); heights from NRCan HRDEM 2020.")


if __name__ == "__main__":
    main()
