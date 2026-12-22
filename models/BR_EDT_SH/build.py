"""BR_EDT_SH: level-2 skybridge from the Education Tower to Scurfield Hall (OSM way/106778987, building=bridge),
archkit tiers. References in refpack/REFS.md; frame and helpers in models/_tools/bridgekit.py.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BR_EDT_SH/build.py")["main"]()
MK_VIEWS=1 or any MK_CAMS (blend.sh BR_EDT_SH views) also renders the view-only Street View cameras to renders/view_only/.
"""

import math
import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import bridgekit as bk  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
F = bk.Frame(HERE, 106778987)
LO_MERGE = {"cf_roof_grey": "cf_concrete_grey", "cf_mullion_black": "cf_trim_dark", "cf_rooftop_mech": "cf_trim_dark",
            "cf_ribbed_silver": "cf_concrete_grey"}

# ------------------------------------------------------------- BUILD ----
NAME = "Education Tower - Scurfield Hall skybridge"
JOINS = {"EDT": "02", "SH": "02 (SH F02 is 0.9 m lower in the viewer: the deck meets the SH wall above it, see REFS)"}
DECK = F.floor("EDT/F02")       # reported deck (auditGround); the skin below uses the measured heights
# Frame z over the W and middle legs [lidar DSM roof 8.1; SV ratios: fascia 0.6, glazing 2.4, dark sill rail 0.15,
# concrete band 0.75; posted clearance 3.66 m]: soffit, top of band, sill, head, roof.
SOFFIT, BAND, SILL, HEAD, ROOF = 4.2, 4.95, 5.1, 7.5, 8.1
PANEL = 0.6                     # opaque dark panel each side of every corner [seen]
MATS = {"band": "cf_concrete_grey", "rail": "cf_trim_dark", "glass": "cf_glass_clear", "frame": "cf_mullion_black",
        "fascia": "cf_trim_dark", "roof": "cf_roof_grey", "soffit": "cf_ribbed_silver"}
BRONZE = (0.62, 0.55, 0.47)     # bronze-tinted glass: the library has no see-through one [seen sv_a3, sv_b3 2023-05]
WOOD = (0.95, 0.74, 0.48)       # handrail behind the glass, z 5.65-5.85, on every leg [seen sv_a3, sv_b3]
PANES = {3: 12, 7: 9, 11: 4, 12: 13}        # panes per face, by the OSM vertex the face starts at [seen sv_a3, sv_b3]; others 2 m
EDGE, DECK_UP = 0.45, 0.45      # concrete edge beams; the ribbed deck sits this far above their foot [seen sv_e 2026-06, sv_a3]
INTO_SH = 0.25                  # SH's wall is 0.06 m past the OSM end; EDT's wall is 0.35 m inside it
EDT_END, SH_END = (5, 7), (13, 0)           # OSM vertex ids across each end
WEST = [2, 3, 5, 7, 11, 12]                 # W + middle legs, flat [osm, lidar]
EAST = [12, 13, 0, 2]                       # E leg, falls toward SH [lidar DSM 8.1 -> 7.55 at s 22]
FALL = 0.034                    # m per m east of the 12-2 line: -0.54..-0.66 at the SH end
# Square concrete columns [seen SV A/B/E/F, located by rays, +-0.7 m]; pairs across a leg get a beam.
POST = 0.5
POSTS = {"edt_s": (-13.2, -5.4), "edt_n": (-15.1, -2.0), "c11": (-0.9, 1.8), "w_n": (-3.0, 5.3), "c3": (0.9, 7.5),
         "c12": (3.9, -6.9), "c2": (5.6, -0.5), "e4_s": (7.6, -4.9), "e15_n": (14.7, 4.6), "e14_s": (16.4, 0.1),
         "e23_s": (23.9, 4.2), "e23_n": (21.5, 8.4)}
BEAMS = (("edt_s", "edt_n"), ("c11", "w_n"), ("e4_s", "c2"), ("e14_s", "e15_n"), ("e23_s", "e23_n"))
SPOUTS = ("c11", "c12", "c3", "e14_s", "e23_s", "edt_n")       # black downpipes beside these columns [seen]
HATCHES = ((-16.3, -3.2), (2.3, -0.3), (18.9, 5.7))           # roof hatches [Esri z20]
ANGLE = 29.5                    # leg bearing


def ends():
    p = {i: F.pts[i] for i in set(WEST + EAST)}
    for i, far in ((0, 2), (13, 12)):       # run the Scurfield end into the wall
        p[i] = bk.push(F.pts[i], F.pts[far], INTO_SH)
    return p


def fall(x, y):
    """Drop of the E leg below the flat W legs: 0 west of the 12-2 line, then FALL per metre."""
    a, b = F.pts[12], F.pts[2]
    d = ((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / math.dist(a, b)
    return -FALL * max(0.0, d)


def inside(c, ring, gap=0.45):
    """Column centre c moved so it stands at least `gap` inside every nearby face."""
    x, y = c
    for _ in range(2):
        for w in ak.walls(ring):
            u = (x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1]
            o = (x - w.a[0]) * w.n[0] + (y - w.a[1]) * w.n[1]
            if -1 < u < w.L + 1 and -gap < o < 1.0:
                x, y = x - (o + gap) * w.n[0], y - (o + gap) * w.n[1]
    return x, y


def skin(K, ring, ids, shut):
    for i, w in enumerate(ak.walls(ring)):
        if {ring[i], ring[(i + 1) % len(ring)]} in shut:
            continue
        w.quad(K, "lo", MATS["band"], 0, w.L, SOFFIT, BAND)
        w.quad(K, "lo", MATS["rail"], 0, w.L, BAND, SILL)
        for u0, u1 in ((0, PANEL), (w.L - PANEL, w.L)):
            w.quad(K, "lo", MATS["fascia"], u0, u1, SILL, HEAD)
        n = PANES.get(ids[i], round((w.L - 2 * PANEL) / 2))
        with K.tinted(BRONZE):
            ak.curtain(K, w, SILL, HEAD, MATS["glass"], MATS["frame"], u0=PANEL, u1=w.L - PANEL, mullion=(w.L - 2 * PANEL) / n)
        with K.tinted(WOOD):
            w.quad(K, "md", MATS["band"], PANEL, w.L - PANEL, 5.65, 5.85, o=0.03)
        w.quad(K, "lo", MATS["fascia"], 0, w.L, HEAD, ROOF)
        w.box(K, "hi", MATS["fascia"], 0, w.L, ROOF - 0.12, ROOF + 0.05, 0, 0.05)       # coping lip


def build():
    K = ak.Kit()
    p = ends()
    ids = (0, 2, 3, 5, 7, 11, 12, 13)
    ring = [p[i] for i in ids]
    skin(K, ring, ids, [{p[a], p[b]} for a, b in (EDT_END, SH_END)])
    q = dict(zip(ids, mk.offset_ring(ring, -EDGE)))
    for part in (WEST, EAST):
        K.poly("lo", MATS["roof"], [p[i] for i in part], ROOF)
        K.poly("lo_only", MATS["band"], [p[i] for i in part], SOFFIT, up=False)
        with K.tinted((0.75, 0.74, 0.7)):
            K.poly("md", MATS["soffit"], [q[i] for i in part], SOFFIT + DECK_UP, up=False)
    for i, a in enumerate(ids):                # edge beams: foot and inner face
        b = ids[(i + 1) % len(ids)]
        K.face("md", MATS["band"], [(*p[a], SOFFIT), (*p[b], SOFFIT), (*q[b], SOFFIT), (*q[a], SOFFIT)], (0, 0, -1))
        w = ak.Wall(q[a], q[b])
        w.quad(K, "md", MATS["band"], 0, w.L, SOFFIT, SOFFIT + DECK_UP, facing=-1)
    for x, y in HATCHES:
        ak.prism(K, mk.rect(x, y, 1.2, 1.0, ANGLE), ROOF, ROOF + 0.35, "cf_rooftop_mech", "cf_rooftop_mech", "md")
    posts = {k: inside(c, ring) for k, c in POSTS.items()}
    for a, b in BEAMS:
        bk.beam(K, posts[a], posts[b], SOFFIT + DECK_UP, 0.4 + DECK_UP, 0.4, "cf_concrete_grey")
    for key, faces in K.parts.items():         # E leg falls toward SH (planar per leg, walls stay vertical)
        K.parts[key] = [[(x, y, z + fall(x, y)) for x, y, z in face] for face in faces]
    t = (math.cos(math.radians(ANGLE)), math.sin(math.radians(ANGLE)))
    for k in SPOUTS:
        x, y = posts[k][0] + 0.4 * t[0], posts[k][1] + 0.4 * t[1]
        ak.prism(K, mk.rect(x, y, 0.12, 0.12, ANGLE), F.ground(x, y) - 0.45, SOFFIT + fall(x, y) + 0.05,
                 "cf_mullion_black", None, "hi")
    with K.tinted((1.0, 0.98, 0.94)):         # warm grey concrete [seen]
        clear = {k: bk.post(F, K, c, POST, SOFFIT + fall(*c), "cf_concrete_grey", ANGLE) for k, c in posts.items()}
    print("BR_EDT_SH posts:", {k: (round(c[0], 2), round(c[1], 2), clear[k]) for k, c in posts.items()})
    return K


# ----------------------------------------------------------- cameras ----
def sh_camera():
    """SH's fitted ref4 aerial camera (models/SH/build.py, SH frame) moved into this frame."""
    cam, size = runpy.run_path(os.path.join(HERE, "..", "SH", "build.py"))["CAMERAS"]["ref4_aerial"]
    x, y, z = cam["loc"]
    return {**cam, "loc": [*F.nb("SH", x, y), F.nbz("SH", z)]}, size


def sv(lat, lon, heading, pitch, vfov):
    x, y = F.osm(lat, lon)
    return ak.sv_cam(x, y, F.ground(x, y) + 2.5, heading, pitch, vfov, (960, 600))


OVERVIEW = ((12.0, -42.0, 18.0), (4.0, 2.0, 6.0), 22.0)
CAMERAS = {"ref1_aerial_qyd": sh_camera()}
VIEWS = {"view_only/sv_a2": sv(51.0770042, -114.1256816, 10, 8, 70),       # Google car May 2023, see REFS
         "view_only/sv_b2": sv(51.0773333, -114.1259706, 165, 6, 60),
         "view_only/sv_a3": sv(51.0770042, -114.1256816, 350, 2, 60),       # same pano
         "view_only/sv_b3": sv(51.0773333, -114.1259706, 140, 2, 60)}


def main(render=True):
    cams = {**CAMERAS, **(VIEWS if os.environ.get("MK_VIEWS") or os.environ.get("MK_CAMS") else {})}
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("EDT", "SH"), OVERVIEW, cams, render, refs=1, name=NAME,
                  joins=JOINS, levels={"soffit_z": SOFFIT, "deck_z": round(DECK, 2), "roof_z": ROOF,
                                       "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
