"""STR_DECALS: signs that stand by or hang on one building, in one model: the white building monoliths, the precast name slabs of the
residences, the red banners on the Taylor Family Digital Library, the name on the Child Development Centre's glass screen. Names lettered on the walls themselves are in models/<CODE>.
Signs that belong to no building, and the shared parts (signparts.py), are in models/STR_SIGNS.

    flatpak run org.blender.Blender -b --factory-startup --python-expr \
      "import runpy; runpy.run_path('/abs/models/STR_DECALS/build.py')['main']()"

Frame: +X east, +Y north, +Z up, metres; origin = mean of the sign positions, on the viewer terrain. A wall item finds its wall by
rays against models/<CODE>/<CODE>.glb as the app draws it, and the build stops when that wall is not where the item needs it:
rebuild after a change to that building. [seen] = in a street level view, sources and dates in refpack/REFS.md.
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.dirname(HERE)
sys.path[:0] = [os.path.join(MODELS, "STR_SIGNS"), os.path.join(MODELS, "_tools")]
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
import archkit as ak  # noqa: E402
import bridgekit as bk  # noqa: E402
import signparts as sp  # noqa: E402
from signparts import PAINT, STEEL, WHITE, box, monolith, patch, residence_slab, text  # noqa: E402
CODE = "STR_DECALS"

# key: (lat, lon, facing bearing of the front, draw). Both faces carry the name. Positions of the ones seen in 2026 from the bearing
# and the 2.2 m height in the view (about +-1 m), the older ones from the 2025 survey; bearings from the share of face and edge seen
SITES = {
    "eeel": (51.08082, -114.12995, 180, monolith([(["Energy Environment", "Experiential", "Learning Building"], "EEEL", True)])),
    "science_a": (51.07890, -114.12762, 220, monolith([(["Science Theatres"], "ST", True), (["Social Sciences", "Tower"], "SS", False)])),
    "taylor": (51.07936, -114.13086, 331, monolith([(["Taylor Institute", "for Teaching", "and Learning"], "TI", True)], w=0.6)),
    "macewan_hall": (51.07836, -114.13022, 140, monolith([(["MacEwan Hall"], "MH", True)])),
    "macewan_hall_ne": (51.078848, -114.129554, 46, monolith([(["MacEwan Hall"], "MH", True)])),       # name [inferred]
    "science_b": (51.07917, -114.12916, 150, monolith([(["Science B", "Building"], "SB", True)])),
    "ict": (51.08042, -114.13012, 9, monolith([(["Information and", "Communication", "Technology Building"], "ICT", True)])),
    "msc": (51.078525, -114.13239, 251, monolith([(["MacEwan", "Student Centre"], "MSC", True)])),
    "engineering": (51.080824, -114.131082, 190, monolith([(["Canadian Natural", "Resources Limited", "Engineering", "Complex"], "EN", True,
                                                             ["Schulich School of", "Engineering"])])),
    "kinesiology_a": (51.077403, -114.132193, 60, monolith([(["Kinesiology A", "Building"], "KNA", True, ["Faculty of Kinesiology"])], w=0.85)),
    "yamnuska": (51.075497, -114.137061, 270, monolith([(["Yamnuska Hall"], "YA", True)])),               # name [inferred]
    "cascade": (51.075853, -114.137529, 272, monolith([(["Cascade Hall"], "CD", True)])),
    "crowsnest": (51.078813, -114.135459, 262, monolith([(["Crowsnest Hall"], "CR", True)])),
    "rundle": (51.075191, -114.132596, 62, monolith([(["Rundle Hall"], "RU", True)])),                  # bleached in the view: name [inferred]
    "aurora": (51.074991, -114.133722, 305, monolith([(["Aurora Hall"], "AU", True)])),                 # name [inferred]
    "scurfield": (51.077753, -114.12445, 140, monolith([(["Scurfield Hall"], "SH", True)])),
    "mathison": (51.076404, -114.124754, 271, monolith([(["Mathison Hall"], "MTH", True, ["Haskayne School", "of Business"])])),
    "tfdl": (51.0774748, -114.1303536, 246, monolith([(["Taylor Family", "Digital Library"], "TFDL", True)])),
    "administration": (51.078386, -114.127768, 312, monolith([(["Administration", "Building"], "AD", True)])),
    "craigie": (51.076572, -114.128759, 144, monolith([(["Craigie Hall C"], "CH", True, ["Faculty of Arts"])])),
    "earth_sciences": (51.080342, -114.129573, 329, monolith([(["Earth Sciences"], "ES", True)])),
    "glacier": (51.075483, -114.13625, 208, residence_slab("Glacier Hall", "GL", "3362 24 Ave NW")),
    "olympus": (51.075168, -114.135441, 30, residence_slab("Olympus Hall", "OL", "24 Ave NW")),
}

# library banners: (x, y) of each one's foot on the wall in the TFDL frame, and the wall's outward normal; three cloths hung square
# to the wall in line, 5.95 to 9.6 m up, 2.55 m apart [seen from two panoramas, Jul 2026]
BANNERS = ("TFDL", (-0.381, 0.925), ((-16.33, -4.29), (-18.7, -5.27), (-21.06, -6.24)), 5.95, 9.6)
MAGENTA = (0.78, 0.07, 0.2)


def wall_tree(code):
    """BVH of a building's hi model, its (x, y) origin in the world and the height it stands at in the app (stage.ts baseY)."""
    had = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, code, f"{code}.glb"))
    new = [o for o in bpy.data.objects if o not in had]
    vs, fs = [], []
    for o in new:
        if o.type == "MESH":
            n = len(vs)
            vs += [o.matrix_world @ v.co for v in o.data.vertices]
            fs += [[n + i for i in p.vertices] for p in o.data.polygons]
    for o in new:
        bpy.data.objects.remove(o)
    x, y = bk.world(*json.load(open(os.path.join(MODELS, code, "meta.json")))["centroid_latlon"])
    base = json.load(open(os.path.join(MODELS, "..", "data", "terrain.json")))["buildings"].get(code)
    return BVHTree.FromPolygons(vs, fs), x, y, bk.terrain_y(x, y) if base is None else base


def banners(K, centre):
    code, n, feet, z0, z1 = BANNERS
    tree, bx, by, base = wall_tree(code)
    cx, cy = bk.world(*centre)
    dz, n = base - bk.terrain_y(cx, cy), Vector((*n, 0)).normalized()
    for x, y in feet:
        gaps = []
        for z in (z0 + 0.1, (z0 + z1) / 2, z1 - 0.1):                    # the wall must be there behind both arms and the middle
            hit = tree.ray_cast(Vector((x, y, z)) + 4 * n, -n, 8)
            assert hit[0] is not None, f"no {code} wall behind the banner at {x}, {y}, {z}"
            gaps.append(hit[3] - 4)
        assert max(gaps) - min(gaps) < 0.02, f"uneven wall behind the banner at {x}, {y}: {gaps}"
        print("BANNER", (x, y), "wall at", [round(g, 3) for g in gaps])
        sub = ak.Kit()
        for z in (z0 + 0.03, z1 - 0.03):                                 # arms, let 2 cm into the wall
            box(sub, -0.02, 1.0, -0.02, 0.02, z - 0.02, z + 0.02, PAINT, STEEL, "md", bottom=True)
        box(sub, 0.1, 0.97, -0.006, 0.006, z0, z1, PAINT, MAGENTA, "lo", bottom=True)
        for back in (False, True):                                       # white star figure at the head, "WELCOME BACK" read upwards
            s, turned = -1 if back else 1, ak.Kit()
            star = [((0.2 if i % 2 else 0.33) * math.cos(math.tau * i / 10), (0.2 if i % 2 else 0.33) * math.sin(math.tau * i / 10)) for i in range(10)]
            patch(sub, [(0.535 * s + 0.75 * a, z1 - 0.75 + b) for a, b in star], 0.006, (0.95, 0.5, 0.56), back)
            text(turned, "WELCOME", 0, 0.03, 0.2, 0.006, WHITE, align="LEFT", res=2)
            text(turned, "BACK", 0, -0.25, 0.2, 0.006, WHITE, align="LEFT", res=2)
            up = Matrix(((0, 0, -1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1)))              # x reads up, z goes left
            face = Matrix.Rotation(math.pi, 4, "Z") if back else Matrix.Identity(4)
            sp.merge(sub, turned, face @ Matrix.Translation((0.5 * s, 0, z0 + 0.25)) @ up)
        foot = Vector((x + bx - cx, y + by - cy, dz)) - n * gaps[1]
        sp.merge(K, sub, Matrix.Translation(foot) @ Matrix.Rotation(math.atan2(n.y, n.x), 4, "Z"))


def child_centre(K, centre):
    """Red tab, name and address in white on the frosted glass screen of the Child Development Centre, whose front lies at
    y -25.13 in the CDC frame, x 38.4 to 48.9, in rows of 0.53 m [seen, Jul and Sep 2026]."""
    tree, bx, by, base = wall_tree("CDC")
    cx, cy = bk.world(*centre)
    gaps = []
    for x, z in ((44.45, 2.25), (45.5, 2.25), (48.6, 2.25), (46.6, 1.7), (48.6, 1.7)):
        hit = tree.ray_cast(Vector((x, -29.13, z)), Vector((0, 1, 0)), 8)
        assert hit[0] is not None, f"no CDC screen at {x}, {z}"
        gaps.append(hit[3] - 4)
    assert max(gaps) - min(gaps) < 0.01, f"CDC screen not flat: {gaps}"
    print("CHILD CENTRE screen at", [round(g, 3) for g in gaps])
    sub = ak.Kit()
    sp.panel(sub, 44.38, 44.55, 2.05, 2.48, 0, sp.RED)
    text(sub, "Child Development Centre", 44.68, 2.12, 0.28, 0, WHITE, align="LEFT", max_w=3.95, res=2)
    text(sub, "3820 24 Ave NW", 48.63, 1.6, 0.22, 0, WHITE, align="RIGHT", res=2)
    sp.merge(K, sub, Matrix.Translation((bx - cx, by - cy - 25.13 + gaps[0], base - bk.terrain_y(cx, cy))))


# monoliths on paving in the app; the rest stand on grass
PAVED = ("macewan_hall", "kinesiology_a", "mathison", "tfdl", "ict", "cascade", "eeel", "science_b", "msc", "craigie",
         "engineering")


def main(render=True):
    centre, K = sp.middle(SITES), ak.Kit()
    sp.assemble(K, SITES, centre, PAVED)
    banners(K, centre)
    child_centre(K, centre)
    cams = {"overview": (sp.close_up(SITES, "crowsnest", centre, 4.2, -40)[0], (640, 480))}
    views = {f"v_{k}": sp.close_up(SITES, k, centre, *a) for k, *a in (
        ("kinesiology_a", 3.4, 0, 2), ("msc", 5, 38, 2), ("mathison", 4, 21, 2), ("crowsnest", 5, -60, 2), ("engineering", 3.6, 15, 2),
        ("craigie", 5, -27, 1.8), ("glacier", 4, -5, 2, (520, 420)), ("earth_sciences", 5, -70, 2))}
    return sp.run(K, CODE, HERE, centre, cameras=cams, render=render, views=views,
                  sites={k: [s[0], s[1]] for k, s in SITES.items()},
                  note="Positions: street level views (Google Street View, UC Geospatial 2026 panoramas; Apple Look Around 2025; view "
                       "only, nothing stored). Terrain: NRCan HRDEM.")


if __name__ == "__main__":
    main()
