"""ENF exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ENF/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ENF.blend, ENF.glb (hi), ENF_md.glb, ENF_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 4                         # committable reference photos in refs/

# ref1-3: KartaView frames (768 x 432) from the road S/SE (joint fit of the first model, see
# refpack/REFS.md). The road is ~2.1 m below the S lawn (LiDAR), so the dashcam sits at z ~-0.8,
# under the z 0 render ground: cameras lifted to z 0.1, the building shows ~1 m low in the cmps.
CAMERAS = {"ref1_kv_se": (((49.7, -55.6, 0.10), (-0.7, 29.6, 14.2), 30.9), (768, 432)),
           "ref2_kv_se": (((41.1, -50.0, 0.10), (-43.0, 2.9, 11.7), 31.8), (768, 432)),
           "ref3_kv_s": (((50.7, -61.0, 0.10), (42.3, 38.5, 6.2), 23.0), (768, 432))}
# ref4_kv_w: KartaView 105702077 (CC BY-SA, = ENE's ref1) from the W parking lot at its GPS fix,
# yaw and lens set by eye, lifted from the lot (z -2.6) over the z 0 render ground: B1 is cut off.
CAMERAS["ref4_kv_w"] = (((-88.5, 25.9, 0.1), (11.5, 27.6, 17.7), 27.0), (768, 576))
# vo_top: straight down over refs/view_only/vo_esri_top.jpg cropped to px (350..1110, 410..810).
VIEWS = {"vo_top": (((2.0, -1.0, 1000.0), (2.0, -0.99, 0.0), 473.7), (760, 400))}
LO_MERGE = {"cf_trim_white": "cf_precast_cream", "cf_metal_white": "cf_precast_cream",
            "cf_mullion_bronze": "cf_glass_dark", "cf_rooftop_mech": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Engineering Block F (1982), the unrenovated civil wing (re-clad still a proposal, Oct 2026).
# Heights below are drawn from the S/E lawn (LiDAR datum + 4.2) as z 0, then the whole model is
# moved by DZ: floor 01 (the model's z 0) is 1115.5 m asl (data/floor_levels.json 6.2, flush with
# ENE F1), 1.15 m above that lawn [lidar DTM -1.1..-1.2 along the S and E faces]. Ground falls to
# -3.4 (drawn) at the W face (loading yard) and -4.2 along the W half of the N face: B1 is exposed
# there, and along the W 6 m of the S face, where the lawn drops to the yard.
DZ = -1.15
CAMERAS = {n: (((l[0], l[1], l[2] + DZ), (t[0], t[1], t[2] + DZ), f), wh)    # the cameras move with it
           for n, ((l, t, f), wh) in CAMERAS.items()}
Z_W, Z_NW = -3.4, -4.2           # grade at the W face / NW face (LiDAR)
# Entrance cameras, eye level (drawn z + DZ). The W yard is under the z 0 render ground: render the
# ent_W* ones with MK_GROUND=-4.55 (see render_setup).
# Main entrance (E stair door) Street View: pano @51.079383,-114.1320465,1118a,80y,270h,90t (view-only)
VIEWS["sv_Eclose2"] = ak.sv_cam(40.3, -6.8, 2.5 + DZ, 270, 0, 80, (768, 346))
CAMERAS |= {n: (((x, y, z + 1.7 + DZ), (tx, ty, z + 1.5 + DZ), 24.0), (1024, 640)) for n, (x, y, z, tx, ty) in {
    "ent_Wload": (-36.0, -3.0, Z_W, -25.1, -7.4), "ent_Wman": (-33.0, -9.0, Z_W, -25.1, -3.0),
    "ent_Wstair": (-37.0, -4.0, Z_W, -26.85, 0.2), "ent_Estair": (41.0, -5.0, 0.0, 30.8, 0.1)}.items()}
STOREY = 4.7                     # F02 4.7, F03 9.4 (photo rows, scaled to the LiDAR roof)
ROOF = 14.5                      # LiDAR main roof 18.7 - 4.2
TOP = 15.1                       # parapet top
FASCIA = 13.9                    # plain top band (~1.2 m, ref1): piers stop under it
PH_E, PH_W = 20.2, 18.4          # P1 east box / west strip + W stair roofs (LiDAR 24.4, 22.6)
BAY, PIER, PIER_D, SLOPE = 1.52, 0.3, 0.45, 0.35
BEIGE = (0.74, 0.76, 0.81)       # grey-beige precast: sunlit wall ~1 : 0.96 : 0.86 (ref1, ref2)
GREY_ROOF = (0.8, 0.82, 0.84)    # main roof and east box: mid-grey membrane (Esri)
CREAM, GLASS, FRAME = "cf_precast_cream", "cf_glass_dark", "cf_mullion_bronze"
DOOR = dict(doors=1, leaf=0.9, recess=0.15, glass=GLASS, frame=FRAME)   # single glazed steel door [inferred]

# OSM way/270493220 without its collinear mid-edge nodes; the N edge between the nodes shared with
# ENE's south block (x -5.6..21.5) is pulled 5 cm S and gets no facade (ENE stands against it).
RING = mk.ring([(-25.1, 9.8), (-5.6, 10.05), (21.5, 10.35), (29.3, 10.4), (29.3, 2.5), (30.8, 2.5),
                (30.8, -1.4), (29.4, -1.4), (29.5, -12.2), (-25.1, -12.5), (-25.1, -1.7),
                (-26.9, -1.7), (-26.8, 2.2), (-25.0, 2.2)])
# P1 plan (refpack/plans/P1.png), checked on the Esri roof and the LiDAR grid
RING_PH_E = [(-1.8, -6.9), (17.1, -6.9), (17.1, 9.55), (-1.8, 9.55)]
# The W stair tower (ENE ref1) is the footprint's W bump carried up to the west strip's roof.
RING_PH_W = [(-21.15, -6.82), (-1.85, -6.85), (-1.85, 0.84), (-20.5, 0.86), (-20.5, 2.2),
             (-26.8, 2.2), (-26.9, -1.7), (-21.14, -1.7)]


def side(w):
    """Facade class of a wall: S, NW/NE (exposed N), shared (against ENE), E, W, short (bump sides)."""
    mx = w.p(w.L / 2, 0, 0)[0]
    if w.n[1] > 0.9:
        return "short" if w.L < 3 else "shared" if -5 < mx < 21 else "NW" if mx < 0 else "NE"
    if w.n[1] < -0.9:
        return "S" if w.L > 20 else "short"
    return "W" if mx < 0 else "E"


def u_at(w, x, y):
    """u of the point on wall w nearest to (x, y)."""
    return (x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1]


def joints(K, w, z0, z1, pitch=2.4, skip=()):
    """Precast panel joints on a blank wall: thin proud strips (hi)."""
    n = int(w.L / pitch)
    with K.tinted((0.8, 0.8, 0.8)):
        for k in range(1, n + 1):
            u = k * w.L / (n + 1)
            if any(a < u < b for a, b in skip):
                continue
            w.box(K, "hi", CREAM, u - 0.025, u + 0.025, z0, z1, 0, 0.02)


def lo_wall(K, n):
    """Local lo stand-in (kit gap): ak.punched glazes the whole span from the first to the last
    window, a ribbon window ENF does not have; turn those lo_only faces into darkened wall."""
    faces, cols = K.parts[("lo_only", GLASS)], K.cols[("lo_only", GLASS)]
    K.parts[("lo_only", CREAM)] += faces[n:]
    K.cols[("lo_only", CREAM)] += [tuple(c * 0.72 for c in col) for col in cols[n:]]
    del faces[n:], cols[n:]


def long_face(K, w, zb, floors):
    """S/N faces: projecting piers every ~1.5 m (plan sawtooth, ref2); windows in two bays out of
    four (pairs flank every other pier); the top 1-1.3 m of every storey leans back 0.35 m (the lit
    sloped panels of ref2) under a dark step at each floor line; plain top band flush with the piers."""
    nb = max(1, round(w.L / BAY))
    bay = w.L / nb
    cols = [((i + 0.5) * bay - 0.52, (i + 0.5) * bay + 0.52) for i in range(nb) if i % 4 in (1, 2)]
    lines = [STOREY, 2 * STOREY, FASCIA]
    for k, zl in enumerate(lines):
        z0 = zb if k == 0 else lines[k - 1]
        zs = min(zl - STOREY + 3.5, zl - 0.9)              # foot of the sloped panel
        ops = [(u0, u1, zf + 0.7, zf + 3.4) for zf in floors if z0 <= zf < zl for u0, u1 in cols]
        n = len(K.parts[("lo_only", GLASS)])
        ak.punched(K, w, z0, zs, CREAM, ops, GLASS, depth=0.2)
        lo_wall(K, n)
        for o in ops:                    # bronze transom bar across every window (hi)
            w.box(K, "hi", FRAME, o[0], o[1], o[2] + 0.85, o[2] + 0.9, -0.2, -0.15)
        w.quad(K, "lo_only", CREAM, 0, w.L, zs, zl)
        with K.tinted((0.95, 0.95, 0.95)):
            K.face("md", CREAM, [w.p(0, 0, zs), w.p(w.L, 0, zs), w.p(w.L, -SLOPE, zl), w.p(0, -SLOPE, zl)],
                   (w.n[0], w.n[1], 1))
        if zl < FASCIA:                  # step back out under the next storey
            K.face("md", CREAM, [w.p(0, 0, zl), w.p(w.L, 0, zl), w.p(w.L, -SLOPE, zl), w.p(0, -SLOPE, zl)],
                   (0, 0, -1))
    w.quad(K, "lo", CREAM, 0, w.L, FASCIA, TOP)
    us = [PIER / 2 + 0.02] + [k * bay for k in range(1, nb)] + [w.L - PIER / 2 - 0.02]
    ak.piers(K, w, us, PIER, zb, FASCIA + 0.05, PIER_D, CREAM)
    ak.band(K, w, FASCIA, TOP - 0.03, PIER_D + 0.02, CREAM)                 # plain top band


class Lettering:
    """lettering.letters() draws into an mk.Builder; this forwards its faces to the Kit as one material."""

    def __init__(self, K, mat, tag="hi"):
        self.K, self.mat, self.tag = K, mat, tag

    def uv_flat(self, sw, q):
        return None                                   # archkit sets the UVs itself

    def face(self, q, uv, tint, facing):
        with self.K.tinted(tint):
            self.K.face(self.tag, self.mat, q, facing)


def blank(K, w, zb, z1, doors=()):
    """Blank precast wall (E/W ends, bumps) with panel joints; doors: (u0, u1, floor z, top z, ak.entrance
    kwargs). The wall stops around each opening, ak.entrance fills it."""
    u = 0.0
    for u0, u1, z, top, kw in sorted(doors, key=lambda d: d[0]):
        w.quad(K, "lo", CREAM, u, u0, zb, z1)
        if z > zb:
            w.quad(K, "lo", CREAM, u0, u1, zb, z)
        w.quad(K, "lo", CREAM, u0, u1, top, z1)
        ak.entrance(K, w, u0, u1, z=z, top=top, wall=CREAM, stone=CREAM, **kw)
        u = u1
    w.quad(K, "lo", CREAM, u, w.L, zb, z1)
    joints(K, w, zb, z1, skip=[(d[0] - 0.3, d[1] + 0.3) for d in doors])


def build():
    K = ak.Kit()
    K.tint[CREAM] = BEIGE
    K.tint["cf_roof_white"] = (0.8, 0.8, 0.78)            # west strip: pale membrane (Esri)
    K.tint["cf_trim_white"] = (0.9, 0.89, 0.86)
    for w in ak.walls(RING):
        s = side(w)
        if s == "S":
            long_face(K, w, Z_W - 0.6, [STOREY, 2 * STOREY])  # F01: top of the double-height B1 lab, blank
        elif s == "NW":
            long_face(K, w, Z_NW - 0.2, [0.0, STOREY, 2 * STOREY])
        elif s == "NE":
            long_face(K, w, -0.3, [0.0, STOREY, 2 * STOREY])
        elif s == "shared":
            w.quad(K, "lo", CREAM, 0, w.L, Z_NW - 0.2, TOP)   # closes the box; ENE's S block hides it
        elif s == "W":
            doors = []
            if w.L > 10:                                  # S part: loading door + man door (ENE ref1)
                u0, u1 = sorted((u_at(w, -25.1, -9.3), u_at(w, -25.1, -5.5)))
                v = u_at(w, -25.1, -3.0)
                doors = [(u0, u1, Z_W, Z_W + 4.3, dict(doors=2, leaf=1.8, head=Z_W + 4.3, recess=0.15, glass="cf_metal_white",
                                                      frame="cf_metal_white", canopy=dict(out=0.5, z=Z_W + 4.95, thick=0.35, u=(u0 - 0.3, u1 + 0.3), mat=CREAM))),
                         (v - 0.55, v + 0.55, Z_W, Z_W + 2.3, DOOR | dict(head=Z_W + 2.2, canopy=dict(out=0.5, z=Z_W + 2.95, thick=0.35, u=(v - 0.85, v + 0.85), mat=CREAM)))]
            elif w.L < 5:                                 # W bump end: stair exit [OSM node (-26.8, 0.2)]
                v = u_at(w, -26.85, 0.2)
                doors = [(v - 0.6, v + 0.6, Z_W, Z_W + 2.3, DOOR | dict(head=Z_W + 2.2))]
            blank(K, w, Z_W - 0.6, ROOF if w.L < 5 else TOP, doors)   # W bump: P1 prism goes on up
        elif s == "E":
            doors = []
            if w.L < 5:                                   # E bump end: stair exit [OSM node (30.8, 0.1)]
                v = u_at(w, 30.8, 0.1)
                # [seen sv Jul 2026 sv_Eclose2] single ~0.9 m leaf, solid grey, one narrow lite, grey frame, no transom/canopy/steps
                doors = [(v - 0.6, v + 0.6, 0.0, 2.3, dict(doors=1, leaf=0.9, recess=0.15, glass=("cf_metal_white", (0.45, 0.5, 0.55)),
                                                         frame=("cf_metal_white", (0.5, 0.52, 0.55)), head=2.2))]
                w.box(K, "hi", GLASS, v - 0.09, v + 0.09, 0.7, 1.9, -0.16, -0.14)       # narrow lite [seen sv Jul 2026]
            blank(K, w, -0.3, TOP, doors)
            if w.L > 10:     # dark glazed slot of 3 stacked windows beside the bump [seen sv Jul 2026 sv_Eclose2, sv_E]
                for z in (0.8, STOREY + 0.8, 2 * STOREY + 0.8):
                    w.box(K, "md", FRAME, 0.2, 1.4, z - 0.1, z + 2.8, 0, 0.03)
                    w.box(K, "md", GLASS, 0.3, 1.3, z, z + 2.7, 0.03, 0.05)
                # gear logo right of the school name [seen sv Jul 2026 sv_E]
                cu, cz = 8.9, 11.7
                pts = [w.p(cu + (0.62 if k % 2 == 0 else 0.46) * math.cos(math.pi * k / 8),
                           0.03, cz + (0.62 if k % 2 == 0 else 0.46) * math.sin(math.pi * k / 8)) for k in range(16)]
                with K.tinted((0.5, 0.47, 0.4)):
                    K.face("md", "cf_metal_white", pts, w.n)
            if w.L > 10:     # school name high on the S part of the E face (ref1); plain text, md + hi
                # (ported from fbc7345, placed on ref1)
                for text, z, h in (("SCHULICH", 11.3, 0.8), ("School of Engineering", 10.4, 0.45)):   # [SV 2026]
                    letters(Lettering(K, "cf_metal_white", "md"), text, w.p(3.6, 0.03, z), h, right=w.t,
                            tint=(0.5, 0.47, 0.4), max_w=6.0)     # warm grey [sampled (90,81,65) in shade]
        else:                                             # bump sides
            mx = w.p(w.L / 2, 0, 0)[0]
            blank(K, w, Z_W - 0.6 if mx < 0 else -0.3, ROOF if mx < 0 else TOP)
    with K.tinted(GREY_ROOF):
        ak.parapet(K, RING, ROOF, TOP - ROOF, CREAM, "cf_trim_white", "cf_roof_white")
    # P1 penthouses: plain precast boxes with their own low parapet
    for ring, z, roof in ((mk.ring(RING_PH_E), PH_E, GREY_ROOF), (mk.ring(RING_PH_W), PH_W, (1, 1, 1))):
        ak.prism(K, ring, ROOF, z + 0.4, CREAM)
        with K.tinted(roof):
            ak.parapet(K, ring, z, 0.4, CREAM, "cf_trim_white", "cf_roof_white")
        for w in ak.walls(ring):
            if w.L > 4:
                joints(K, w, TOP, z + 0.4, 3.0)
    build_roof(K)
    for faces in K.parts.values():
        faces[:] = [[(x, y, z + DZ) for x, y, z in f] for f in faces]
    return K


def build_roof(K):
    """Rooftop units (Esri: ~10 small fans on the N half of the east box, two rows of vents on the
    west strip; LiDAR peaks ~1 m over the east box), W-end guardrail."""
    for i in range(5):
        for j in range(2):
            ak.prism(K, mk.rect(1.5 + 2.4 * i, 6.6 - 2.0 * j, 1.3, 0.8), PH_E, PH_E + 0.9,
                     "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    for i in range(3):
        ak.prism(K, mk.rect(1.5 + 2.4 * i, 2.6, 1.3, 0.8), PH_E, PH_E + 0.9, "cf_rooftop_mech", "cf_rooftop_mech",
                 tag="hi")
    for i in range(6):
        for y in (-2.6, -5.0):
            ak.prism(K, mk.rect(-17.5 + 2.6 * i, y, 0.9, 0.5), PH_W, PH_W + 0.5, "cf_rooftop_mech",
                     "cf_rooftop_mech", tag="hi")
    ak.railing(K, [(-24.75, -12.15), (-24.75, -2.0)], ROOF, "cf_metal_white", h=1.1, post=2.0)


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so it meets the lowest grade
    (NW, -5.45), else the exposed B1 bakes black (as ENE). Feet on higher grade get no contact shadow."""
    obj.location.z += 5.45
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= 5.45


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = float(os.environ.get("MK_GROUND", DZ))                       # render ground at the S/E lawn, as before the move
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Engineering Block F", storeys=3,
                  notes="B1 exposed on the W face and W half of the N face; heights from NRCan HRDEM LiDAR")


if __name__ == "__main__":
    main()
