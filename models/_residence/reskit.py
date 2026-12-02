"""Shared pipeline for the residence halls that have no floor plans (CR, YA, CD, GL, OL):
terrain grading, foundation plinth, windows, export and the kept work.blend.

Frame: +X east, +Y north, metres; origin = the OSM ring's vertex-mean centroid. The viewer stands the
model at the terrain height of that origin (these codes have no data/terrain.json building base) and
draws the map ground 0.75-0.95 m under the terrain (viewer/src/map/osmGround.ts). So build() works
with z = 0 at the ground floor, and run() lowers the finished mesh to meta "ground_floor_z".
shortcut: if data/terrain.json ever gets a base for one of these codes, rebuild that model.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
for d in ("_tools", "_sports"):
    sys.path.insert(0, os.path.join(HERE, "..", d))
import modelkit as mk  # noqa: E402
from sportkit import KX, KY, LAT0, LON0, terrain_y  # noqa: E402

FILL = -0.85            # visible map ground below the terrain (middle of the fills)
LOWEST = -0.95          # lowest map fill
SINK = 0.25             # the plinth goes this far under the lowest ground at the walls
FLOOR_PCT = 10          # ground floor at this percentile of the ground around the walls


class Site:
    def __init__(self, here):
        self.here = here
        self.code = os.path.basename(here)
        self.O = mk.load_outlines(self.code, os.path.join(here, "refpack", "plans", "outlines.json"))
        lat, lon = self.O["centroid_latlon"]
        self.wx, self.wz = (lon - LON0) * KX, -(lat - LAT0) * KY
        self.t0 = terrain_y(self.wx, self.wz)
        self.ring = mk.ring(self.O["osm_footprint"])
        rim = []
        for a, b in zip(self.ring, self.ring[1:] + self.ring[:1]):
            for t in np.arange(0, 1, 1 / max(1, round(math.dist(a, b)))):
                rim.append(self._rel(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
        self.floor = float(np.percentile(rim, FLOOR_PCT)) + FILL         # model z of the ground floor
        self.drop = self.floor - (min(rim) + LOWEST - SINK)              # plinth depth below it

    def _rel(self, x, y):
        return terrain_y(self.wx + x, self.wz - y) - self.t0

    def ground(self, x, y):
        """Visible ground at model (x, y), in the build frame (z = 0 at the ground floor)."""
        return self._rel(x, y) + FILL - self.floor

    def plinth(self, B, ring=None, tint=(0.62, 0.60, 0.58)):
        for W in mk.walls(B, ring or self.ring):
            W.quad(0, None, -self.drop, 0, "neutral", tint=tint)


def facing(W):
    """Compass letter of a wall's outward normal."""
    nx, ny = W.n
    return ("E" if nx > 0 else "W") if abs(nx) > abs(ny) else ("N" if ny > 0 else "S")


def window(W, u, z, w, h, glass=(1, 1, 1), frame=None, off=0.0, rim=0.1, swatch="glass_black"):
    """Window with its lower-left corner at (u, z); optional frame quad behind the glass."""
    if frame:
        W.quad(u - rim, u + w + rim, z - rim, z + h + rim, "neutral", off=off + 0.04, tint=frame)
    W.quad(u, u + w, z, z + h, swatch, off=off + 0.08, tint=glass)


def bays(length, pitch, margin=0.0):
    """Centres of equal bays about `pitch` wide on a wall of `length`, `margin` clear at both ends."""
    n = int((length - 2 * margin) // pitch)
    if n < 1:
        return []
    step = (length - 2 * margin) / n
    return [margin + step * (i + 0.5) for i in range(n)]


def run(site, build, top, cameras=None, refs=0, name=None, notes="", render=True):
    """build(B, site) in the build frame; `top` = its highest z. Exports <CODE>.glb, meta.json,
    work.blend and the renders. cameras: name -> ((loc, target, lens) in the build frame, (w, h))."""
    import bpy
    from mathutils import Matrix

    mk.reset()
    B = mk.Builder()
    build(B, site)
    obj = mk.finish(B, site.code)
    obj.data.transform(Matrix.Translation((0, 0, site.floor)))
    path = mk.export_glb(obj, os.path.join(site.here, f"{site.code}.glb"))
    height = top + site.floor
    meta = mk.write_meta(site.here, site.code, site.O, height, mk.budget(path), refs, name=name,
                         ground_floor_z=round(site.floor, 2), notes=notes)
    bpy.context.preferences.filepaths.save_version = 0          # no work.blend1
    blend = os.path.join(site.here, "work.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
    bpy.ops.file.make_paths_relative()                          # textures as //../_shared/
    bpy.ops.wm.save_mainfile(compress=True)
    if render:
        ground, _ = mk.render_setup()
        ground.location.z = site.floor
        out = os.path.join(site.here, "renders")
        mk.render(os.path.join(out, "overview.png"), mk.overview_cam(site.O, height), (960, 720))
        for view, (cam, size) in (cameras or {}).items():
            (loc, target, lens) = cam
            up = lambda p: (p[0], p[1], p[2] + site.floor)
            mk.render(os.path.join(out, f"{view}.png"), (up(loc), up(target), lens), size)
    return meta
