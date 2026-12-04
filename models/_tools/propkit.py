"""Small-model tier kit: cars, trees, street props, C-Train. Each kind is drawn once per LOD tier into one
modelkit Builder (one mesh, the shared trim material, vertex colours), exported as three Draco glbs, saved
to one editable <family>.blend, budget-checked and rendered as a contact sheet. How-to: PROPS.md.

    import sys; sys.path.insert(0, "/abs/models/_tools"); import propkit as pk, propshapes as ps
    def sedan(P):                    # P.lo / P.md / P.hi / P.lo_only / P.md_only are mk.Builders
        ps.box(P.lo_only, ...)
    pk.run(HERE, {"sedan": sedan}, [{"kind": "sedan", "weight": 30, "paints": ["#f2f2f2"]}])

Self-check (no Blender): python3 models/_tools/propkit.py
"""

import json
import math
import os
import re
import tempfile

import archkit as ak
import modelkit as mk

try:
    import bpy
except ImportError:          # plain python: only the checks are usable
    bpy = None

# archkit's tags plus md_only: a cheap md stand-in that hi replaces (6-gon wheel -> 10-gon wheel with hub)
TAGS = ("lo", "md", "hi", "lo_only", "md_only")
TIERS = {"lo": ("lo_only", "lo"), "md": ("lo", "md", "md_only"), "hi": ("lo", "md", "hi")}
ORDER = ("hi", "md", "lo")
BUDGETS = {"vehicles": {"hi": 600, "md": 200, "lo": 40}, "trees": {"hi": 1500, "md": 400, "lo": 80},
           "props": {"hi": 800, "md": 250, "lo": 60}, "transit": {"hi": 10_000, "md": 3_000, "lo": 500},
           "animals": {"hi": 800, "md": 350, "lo": 150},
           "buses": {"hi": 1600, "md": 500, "lo": 80}}
MAX_BYTES = 150_000


class Parts:
    """What a kind draws into for one tier. Every tag is an mk.Builder attribute; tags the tier does not
    draw go to a scratch builder that is thrown away, so a kind function is plain drawing code."""

    def __init__(self, tier):
        self.B, self.scratch = mk.Builder(), mk.Builder()
        for tag in TAGS:
            setattr(self, tag, self.B if tag in TIERS[tier] else self.scratch)


def glb_path(here, kind, tier):
    return os.path.join(here, f"{kind}.glb" if tier == "hi" else f"{kind}_{tier}.glb")


# ---------------------------------------------------------------- checks ----
def check_variants(variants, kinds, family):
    """variants.json entries: one per built kind; weight > 0; optional paints '#rrggbb'; trees may add scale, h (model
    height, m) and group ("c" conifer, "b" broadleaf: data/trees.json picks within it)."""
    names = [v.get("kind") for v in variants]
    if sorted(names) != sorted(kinds):
        raise ValueError(f"variants list {names}, build has {sorted(kinds)}")
    keys = {"kind", "weight", "paints"} | ({"scale", "h", "group"} if family == "trees" else set())
    for v in variants:
        w, paints, scale = v.get("weight"), v.get("paints", ["#ffffff"]), v.get("scale", [1, 1])
        if set(v) - keys or not isinstance(w, (int, float)) or w <= 0 or not paints \
                or not all(isinstance(p, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", p) for p in paints) \
                or len(scale) != 2 or not 0 < scale[0] <= scale[1]:
            raise ValueError(f"bad variant {v}")


def check_frame(corners, name, centred=True):
    """Origin on the ground at the footprint (bbox) centre: lowest point at z = 0, centre near the origin.
    centred=False (a pivot kind: lamp arm, flag, a part placed at another model's origin) checks z only."""
    xs, ys, zs = zip(*corners)
    size = max(max(xs) - min(xs), max(ys) - min(ys))
    c = ((max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2)
    if abs(min(zs)) > 0.01 or (centred and math.hypot(*c) > 0.15 * size):
        raise ValueError(f"{name}: origin off the ground centre (min z {min(zs):.3f}, bbox centre {c})")


def check_glb(path, family, tier):
    """Tier triangle budget, 150 KB, one mesh, one primitive, one material, Draco (raises when over)."""
    b = mk.budget(path, max_tris=BUDGETS[family][tier], max_bytes=MAX_BYTES)
    js, _ = mk.read_glb(path)
    assert len(js["meshes"]) == 1, f"{path}: {len(js['meshes'])} meshes"
    return b


# ---------------------------------------------------------------- scene ----
def collection(name, parent):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c


def show(tier):
    """Include only the <kind>_<tier> collections (None: all of them)."""
    for kc in bpy.context.view_layer.layer_collection.children:
        for lc in kc.children:
            lc.exclude = tier is not None and not lc.name.endswith("_" + tier)


def overview(grid, path):
    """Contact sheet: one row per kind (front row first), columns hi, md, lo left to right, fronts to the camera."""
    show(None)
    objs = [o for row in grid for o in row]
    s = max(max(o.dimensions.x, o.dimensions.y) for o in objs) + 1.0
    h = max(o.dimensions.z for o in objs)
    for r, row in enumerate(grid):
        for c, o in enumerate(row):
            o.location = ((c - 1) * s, r * s, 0)
    cy = (len(grid) - 1) * s / 2
    R = max(3 * s, len(grid) * s, 3 * h)
    mk.render_setup()
    mk.render(path, ((-0.25 * R, cy - R, 0.35 * R), (0, cy, 0.3 * h), 35.0), (960, 540))


def run(here, kinds, variants, family=None, render=True, pivots=(), name=None):
    """kinds: {kind: draw(P)}. Writes <kind>.glb / _md / _lo, variants.json, <family>.blend (collection per
    kind, child collections <kind>_hi/_md/_lo, opens on hi) and renders/overview.png. Raises if over budget.
    pivots: kinds whose origin is a pivot, not the bbox centre (check_frame centred=False).
    name: a side build in a family's folder (the city bus): writes <name>.blend and renders/<name>.png, and no
    variants.json (variants None), so the family's own files stay."""
    family = family or os.path.basename(os.path.normpath(here)).lstrip("_")
    if variants is not None:
        check_variants(variants, kinds, family)
    ak.reset()
    scene, mat, grid, report = bpy.context.scene, None, [], {}
    for kind, draw in kinds.items():
        kc, row = collection(kind, scene.collection), []
        for tier in ORDER:
            P = Parts(tier)
            draw(P)
            P.scratch.bm.free()
            obj = mk.finish(P.B, f"{kind}_{tier}")
            if mat is None:                                   # one shared trim material in the .blend
                mat = obj.data.materials[0]
            else:
                old, obj.data.materials[0] = obj.data.materials[0], mat
                bpy.data.materials.remove(old)
            scene.collection.objects.unlink(obj)
            collection(f"{kind}_{tier}", kc).objects.link(obj)
            check_frame(obj.bound_box, obj.name, kind not in pivots)
            b = check_glb(mk.export_glb(obj, glb_path(here, kind, tier)), family, tier)
            report.setdefault(kind, {})[tier] = (b["triangles"], b["bytes"])
            row.append(obj)
        grid.append(row)
    if variants is not None:
        with open(os.path.join(here, "variants.json"), "w") as f:
            f.write(json.dumps(variants, indent=2) + "\n")
    show("hi")
    ak.save_blend(os.path.join(here, f"{name or family}.blend"))
    if render:
        overview(grid, os.path.join(here, "renders", f"{name}.png" if name else "overview.png"))
    print("PROPKIT", family, json.dumps(report))
    return report


# ---------------------------------------------------------------- self-check ----
def _raises(fn, *args):
    try:
        fn(*args)
    except (ValueError, AssertionError):
        return True
    return False


def _selfcheck():
    assert all(set(t) <= set(TAGS) for t in TIERS.values()) and all(any(t in v for v in TIERS.values()) for t in TAGS)
    assert "lo_only" not in TIERS["md"] + TIERS["hi"] and "md_only" not in TIERS["lo"] + TIERS["hi"]
    check_variants([{"kind": "sedan", "weight": 30, "paints": ["#f2f2f2"]}, {"kind": "hearse", "weight": 0.5}],
                   {"sedan": 0, "hearse": 0}, "vehicles")
    check_variants([{"kind": "pine", "weight": 5, "scale": [0.8, 1.2]}], {"pine": 0}, "trees")
    for bad in ([], [{"kind": "sedan", "weight": 0}], [{"kind": "sedan", "weight": 1, "paints": ["red"]}],
                [{"kind": "sedan", "weight": 1, "scale": [1, 2]}], [{"kind": "sedan", "weight": 1}] * 2):
        assert _raises(check_variants, bad, {"sedan": 0}, "vehicles"), bad
    car = [(x, y, z) for x in (-0.9, 0.9) for y in (-2.3, 2.3) for z in (0, 1.4)]
    check_frame(car, "car")
    assert _raises(check_frame, [(x, y + 2, z) for x, y, z in car], "shifted")
    assert _raises(check_frame, [(x, y, z + 0.3) for x, y, z in car], "floating")
    check_frame([(x, y + 2, z) for x, y, z in car], "pivot", centred=False)
    with tempfile.TemporaryDirectory() as d:                 # budget raises on a glb over the tier limit
        f = os.path.join(d, "x.glb")
        mk.write_glb(f, {"meshes": [{"primitives": [{"indices": 0}]}], "accessors": [{"count": 3 * 41}]}, b"")
        try:
            check_glb(f, "vehicles", "lo")
            raise RuntimeError("41 triangles passed the 40 lo budget")
        except AssertionError as e:
            assert "over budget" in str(e), e
    print("propkit self-check ok")


if __name__ == "__main__":
    _selfcheck()
