"""BR_EDT_SH: level-2 skybridge from the Education Tower to Scurfield Hall (OSM way/106778987,
building=bridge) on the shared trim sheet. Visual only. References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/BR_EDT_SH/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex mean of the OSM ring, projected like the
viewer. z = 0 is the viewer's ground at the origin (no base in data/terrain.json); EDT and SH stand
on their data/terrain.json bases, so neighbour heights convert as base(code) + z_local - ground.
"""

import json
import math
import os
import runpy

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.dirname(HERE)
KA = runpy.run_path(os.path.join(MODELS, "KA", "build.py"))     # frame helpers
mk = KA["mk"]

CODE = "BR_EDT_SH"
NAME = "Education Tower - Scurfield Hall skybridge"
REFS = 1
O, PTS, _ = KA["frame"](HERE, 106778987)
OX, OY = KA["world"](*O["centroid_latlon"])
G0 = KA["ground"](OX, OY)


def nb(code, x, y):
    """Point in a neighbour model's frame -> this frame."""
    meta = json.load(open(os.path.join(MODELS, code, "meta.json")))
    cx, cy = KA["world"](*meta["centroid_latlon"])
    return cx + x - OX, cy + y - OY


def nbz(code, z):
    return KA["TER"]["buildings"][code] - G0 + z


# ------------------------------------------------------------- BUILD ----
SOFFIT = nbz("EDT", 3.8)        # rests on the roof of EDT's annex under the bridge [EDT/build.py]; osm min_height 3.66
DECK = nbz("EDT", 4.25)         # EDT level 02 floor
ROOF = 6.25 - G0                # DSM: flat bridge roof at viewer y 5.9-6.5
FASCIA = ROOF - 0.4             # flat dark roof edge [seen, zone survey Jun 2026]
FRAME = (0.55, 0.5, 0.45)       # dark bronze/black glazing frames [seen]
# slim concrete columns [seen]; positions at the bends and mid-leg, clear of EDT's annex [inferred]
COLUMNS = [(-6.5, 0.8), (-0.4, 3.6), (4.6, -3.2), (15.6, 2.3)]
COLUMN_R = 0.22
INTO_SH = 0.25                  # SH's wall is 0.06 m past the OSM end; EDT's wall is 0.35 m inside it
EDT_END, SH_END = (5, 7), (13, 0)           # OSM vertex ids across each end
RING = [0, 2, 3, 5, 7, 11, 12, 13]          # Z-shaped plan, CCW [osm, Esri aerial]


def outline():
    p = {i: PTS[i] for i in RING}
    for i, far in ((0, 2), (13, 12)):       # run the Scurfield end into the wall
        (x, y), (u, v) = PTS[i], PTS[far]
        L = ((x - u) ** 2 + (y - v) ** 2) ** 0.5
        p[i] = (x + (x - u) / L * INTO_SH, y + (y - v) / L * INTO_SH)
    return [p[i] for i in RING]


def build():
    B = mk.Builder()
    ring = outline()
    assert mk.area(ring) > 0
    for k, i in enumerate(RING):
        j = RING[(k + 1) % len(RING)]
        if (i, j) in (EDT_END, SH_END):     # open ends: inside the two buildings
            continue
        W = mk.Wall(B, ring[k], ring[(k + 1) % len(ring)])
        W.quad(0, None, SOFFIT, DECK, "concrete")    # pale floor slab edge
        W.quad(0, None, DECK, FASCIA, "curtain_bronze", tint=FRAME)
        W.quad(0, None, FASCIA, ROOF, "dark_band")
    B.poly(ring, ROOF, "roof_membrane", tint=(0.55, 0.56, 0.58))
    for x, y in COLUMNS:
        foot = KA["ground"](OX + x, OY + y) - G0 - 0.4
        mk.prism(B, mk.ring([(x + COLUMN_R * math.cos(a * math.pi / 4), y + COLUMN_R * math.sin(a * math.pi / 4))
                             for a in range(8)]), foot, SOFFIT, "concrete", top=None)
    B.poly(ring, SOFFIT, "concrete", up=False)
    for x, y in ((-15.2, -3.6), (-0.6, 0.2), (20.3, 6.2)):     # roof hatches [Esri aerial]
        mk.prism(B, mk.rect(x, y, 1.2, 1.2, 29), ROOF, ROOF + 0.35, "metal_light", "grey_mid")
    return mk.finish(B, CODE)


# ----------------------------------------------------------- cameras ----
def sh_camera():
    """SH's fitted ref4 aerial camera (models/SH/build.py, SH frame) moved into this frame."""
    cam, size = runpy.run_path(os.path.join(MODELS, "SH", "build.py"))["CAMERAS"]["ref4_aerial"]
    x, y, z = cam["loc"]
    return {**cam, "loc": [*nb("SH", x, y), nbz("SH", z)]}, size


def context(codes):
    """Import the neighbour glbs at their viewer place (renders only)."""
    import bpy
    for code in codes:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, code, f"{code}.glb"))
        for ob in set(bpy.data.objects) - before:
            if ob.parent is None:
                ob.location = (*nb(code, 0, 0), nbz(code, 0))


# ---------------------------------------------------------- pipeline ----
def main(render=True):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(HERE, f"{CODE}.glb"))
    meta = mk.write_meta(HERE, CODE, O, ROOF + 0.35, mk.budget(path), REFS, name=NAME,
                         joins={"EDT": "02", "SH": "2 (meets the SH model's wall mid-storey, see REFS)"},
                         levels={"soffit_z": round(SOFFIT, 2), "deck_z": round(DECK, 2), "roof_z": round(ROOF, 2),
                                 "viewer_ground_y_at_origin": round(G0, 2)})
    KA["keep_blend"](HERE)
    if render:
        cam, size = sh_camera()
        mk.render_setup()
        context(("EDT", "SH"))
        import bpy
        ground = bpy.data.objects["ground"]
        ground.location.z = nbz("SH", 0)    # lowest ground here, so nothing is hidden under the plane
        mk.render(os.path.join(HERE, "renders", "overview.png"), ((14.0, -60.0, 24.0), (0.0, 2.0, 5.0), 35.0), (960, 640))
        mk.render(os.path.join(HERE, "renders", "north.png"), ((10.0, 65.0, 12.0), (0.0, 0.0, 5.0), 35.0), (960, 640))
        mk.render(os.path.join(HERE, "renders", "ref1_aerial_qyd.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
