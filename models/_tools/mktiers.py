"""hi/md/lo LOD tiers and <CODE>.blend for modelkit models (one trim material, models/_tools/TEMPLATE.md).

mk.Builder stores B.tag on every face it makes ("lo": all tiers, "md": md and hi, "hi": hi only), as
the int face attribute `tier` (`with mt.tier(B, "md"): ...` sets it for a block). After mk.finish(B, code):

    bud, lods = mt.export(obj, out, code, max_tris, max_bytes)
    mk.write_meta(out, code, O, height, bud, refs, lods=lods, ...)

writes <CODE>.glb (hi), <CODE>_md.glb, <CODE>_lo.glb (archkit LIMITS on md/lo) and <CODE>.blend (the
hi object; the `tier` attribute marks what md/lo drop). "lo_only" faces (flat stand-ins for md/hi detail)
are split off by mk.finish into the object <CODE>_lo_only, which only the lo glb gets.
shortcut: md/lo keep the AO baked on hi, so dropped detail still shades them; bake per tier if it shows.
"""

import contextlib
import os

import bmesh
import bpy

import modelkit as mk

LIMITS = {"md": 12_000, "lo": 3_000}    # triangles, as archkit.LIMITS


@contextlib.contextmanager
def tier(B, tag):
    """Faces B makes inside the block get LOD tier `tag`; the old B.tag comes back after."""
    old, B.tag = B.tag, tag
    try:
        yield
    finally:
        B.tag = old


def tier_object(obj, tier):
    """Copy of obj without the faces above `tier`, linked to the scene."""
    me = obj.data.copy()
    bm = bmesh.new()
    bm.from_mesh(me)
    lay = bm.faces.layers.int["tier"]
    top = ("lo", "md", "hi").index(tier)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[lay] > top], context="FACES")
    extra = bpy.data.objects.get(f"{obj.name}_lo_only")
    if tier == "lo" and extra:
        bm.from_mesh(extra.data)                            # appends
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(f"{obj.name}_{tier}", me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


LAWN, PLAZA, PATH = -0.25, -0.13, -0.05     # drawn fills under the terrain height (viewer/src/map/ground/osmGround.ts MAP_KINDS)


def stand(obj, ground=LAWN, foot=-0.6):
    """Put a finished mesh built standing on z = 0 (= the terrain height) onto the ground the viewer draws there: z = 0 goes to
    `ground`; what ends at or under it runs down to `foot`, so a slope shows no gap. Call before export()."""
    for ob in filter(None, (obj, bpy.data.objects.get(f"{obj.name}_lo_only"))):
        for v in ob.data.vertices:
            v.co.z = foot if v.co.z < 0.001 else v.co.z + ground


def export(obj, out, code, max_tris=10_000, max_bytes=250_000):
    """Write the three glbs and <CODE>.blend; return (hi budget, {"md": {...}, "lo": {...}})."""
    bud = mk.budget(mk.export_glb(obj, os.path.join(out, f"{code}.glb")), max_tris, max_bytes)
    lods = {}
    for tier in ("md", "lo"):
        ob = tier_object(obj, tier)
        f = os.path.join(out, f"{code}_{tier}.glb")
        lods[tier] = {"file": os.path.basename(f), **mk.budget(mk.export_glb(ob, f), LIMITS[tier], max_bytes)}
        me = ob.data
        bpy.data.objects.remove(ob)
        bpy.data.meshes.remove(me)
    bpy.context.preferences.filepaths.save_version = 0      # no <CODE>.blend1
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, f"{code}.blend"), compress=True)
    bpy.ops.file.make_paths_relative()                      # textures as //../_shared/
    bpy.ops.wm.save_mainfile(compress=True)
    return bud, lods
