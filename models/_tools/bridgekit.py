"""Frame and pedway geometry shared by the BR_* bridge models (archkit tiers, models/_tools/REMODEL.md).

Frame: +X east, +Y north, +Z up, metres; origin = vertex mean of the bridge's OSM ring (refpack/osm.json),
projected like the viewer (viewer/src/campus/model.ts). z = 0 is the viewer terrain at the origin: BR_* codes
have no base in data/terrain.json, so the viewer stands them on the terrain there (viewer/src/stage.ts baseY,
viewer/src/map/ground/terrain.ts y()). A neighbour's height converts with its own base: z = base(code) + z_local - G0.
build.py reads data/terrain.json and data/layout.json at build time: rebuild the bridges when they change.

A pedway is built with its deck at z = 0 (pedway(), beam()), then tilt() adds the deck height, a plane that
runs linearly from one end to the other; post() goes last, from the viewer terrain up to the tilted soffit.
"""

import json
import math
import os

import archkit as ak
import modelkit as mk

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R      # viewer projection (model.ts LAT0/LON0)
TER = json.load(open(os.path.join(ROOT, "data", "terrain.json")))
LAYOUT = json.load(open(os.path.join(ROOT, "data", "layout.json")))["buildings"]


def world(lat, lon):
    """[lat, lon] -> viewer world (x east, y north) metres."""
    return (lon + 114.13) * KX, (lat - 51.078) * KY


def terrain_y(x, yn):
    """Viewer terrain height at world (x, y north): viewer/src/map/ground/terrain.ts y(), same cell split."""
    st, nx, nz, H = TER["step"], TER["nx"], TER["nz"], TER["heights"]
    a = min(max((x - TER["x0"] - st / 2) / st, 0), nx - 1)
    b = min(max((-yn - TER["z0"] - st / 2) / st, 0), nz - 1)
    i, j = min(int(a), nx - 2), min(int(b), nz - 2)
    fu, fv = a - i, b - j
    h = lambda i, j: H[j * nx + i] / 10
    if fu >= fv:
        return h(i, j) + fu * (h(i + 1, j) - h(i, j)) + fv * (h(i + 1, j + 1) - h(i + 1, j))
    return h(i, j) + fv * (h(i, j + 1) - h(i, j)) + fu * (h(i + 1, j + 1) - h(i, j + 1))


def _meta(code):
    return json.load(open(os.path.join(ROOT, "models", code, "meta.json")))


class Frame:
    """This bridge's frame: OSM points (`pts`, the way's nodes in order), neighbour conversions."""

    def __init__(self, here, way):
        self.els = {e["id"]: e for e in json.load(open(os.path.join(here, "refpack", "osm.json")))["elements"]}
        geo = self.els[way]["geometry"]
        ring = geo[:-1]
        lat0, lon0 = sum(p["lat"] for p in ring) / len(ring), sum(p["lon"] for p in ring) / len(ring)
        self.O = {"centroid_latlon": [round(lat0, 7), round(lon0, 7)], "osm": {"id": f"way/{way}"}}
        self.OX, self.OY = world(lat0, lon0)
        self.G0 = terrain_y(self.OX, self.OY)
        self.pts = [self.osm(p["lat"], p["lon"]) for p in geo]

    def osm(self, lat, lon):
        x, y = world(lat, lon)
        return x - self.OX, y - self.OY

    def nb(self, code, x, y):
        """Point in a neighbour model's frame -> this frame."""
        cx, cy = world(*_meta(code)["centroid_latlon"])
        return cx + x - self.OX, cy + y - self.OY

    def nbz(self, code, z):
        """Height in a neighbour model's frame -> this frame (its viewer base, else the terrain at its origin)."""
        base = TER["buildings"].get(code)
        return (base if base is not None else terrain_y(*world(*_meta(code)["centroid_latlon"]))) - self.G0 + z

    def floor(self, fid):
        """A layout floor ("BI/F01") in this frame: where the viewer draws it and the nav graph puts its nodes."""
        code = fid.split("/")[0]
        return self.nbz(code, LAYOUT[code]["floors"][fid]["y"])

    def ground(self, x, y):
        """Viewer terrain under a point of this frame."""
        return terrain_y(self.OX + x, self.OY + y) - self.G0


def push(p, q, d):
    """p moved d metres away from q (to run an open end into the building wall)."""
    L = math.dist(p, q)
    return p[0] + (p[0] - q[0]) / L * d, p[1] + (p[1] - q[1]) / L * d


def pedway(K, ring, ends, z, mats, mullion=1.5, transoms=()):
    """Enclosed pedway on a CCW ring, deck at z = 0. z = (soffit, sill, head, roof); mats = dict of band
    (soffit..sill), glass and frame (curtain sill..head: glass lo, bars md), fascia (head..roof, metal lip hi),
    roof, soffit. No walls on the `ends` edges [(p, q)], which run into the buildings."""
    soffit, sill, head, roof = z
    shut = [{p, q} for p, q in ends]
    for i, w in enumerate(ak.walls(ring)):
        if {ring[i], ring[(i + 1) % len(ring)]} in shut:
            continue
        w.quad(K, "lo", mats["band"], 0, w.L, soffit, sill)
        ak.curtain(K, w, sill, head, mats["glass"], mats["frame"], mullion=mullion, transoms=transoms)
        w.quad(K, "lo", mats["fascia"], 0, w.L, head, roof)
        w.box(K, "hi", mats["fascia"], 0, w.L, roof - 0.12, roof + 0.05, 0, 0.05)       # coping lip
    K.poly("lo", mats["roof"], ring, roof)
    K.poly("lo", mats["soffit"], ring, soffit, up=False)


def beam(K, p, q, top, depth, width, mat, tag="md"):
    """Cross beam p -> q (a portal head between two posts) with its top 1 cm under `top`."""
    ak.Wall(p, q).box(K, tag, mat, 0, math.dist(p, q), top - 0.01 - depth, top - 0.01, -width / 2, width / 2,
                      back=True)


def tilt(K, a, za, b, zb):
    """Lift everything built so far by the deck plane: za at a, zb at b, linear along a -> b (planar, so faces
    stay flat and walls stay vertical). Returns the plane z(x, y)."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    L2 = dx * dx + dy * dy
    f = lambda x, y: za + (zb - za) * ((x - a[0]) * dx + (y - a[1]) * dy) / L2
    for key, faces in K.parts.items():
        K.parts[key] = [[(x, y, z + f(x, y)) for x, y, z in face] for face in faces]
    return f


def post(F, K, c, size, top, mat, angle=0.0, tag="lo"):
    """Square column centred at c from 0.3 m under the viewer terrain up to `top` (sides only). Returns its
    clear height above the terrain, or None (and no column) where the terrain is within 0.5 m of `top`."""
    g = F.ground(*c)
    if top - g < 0.5:
        return None
    ak.prism(K, mk.rect(c[0], c[1], size, size, angle), g - 0.3, top, mat, None, tag)
    return round(top - g, 2)


def run(K, F, code, out, lo_merge, context=(), overview=None, cameras=None, render=True, refs=0, **extra):
    """ak.run (blend, tiers, meta) without its renders, then renders with the neighbour models placed around:
    renders/overview.jpg from `overview` (loc, target, lens) and renders/<name>.png per `cameras`."""
    meta = ak.run(K, code, out, F.O, refs, lo_merge, render=False, **extra)
    if render:
        import bpy
        ak.show_tier("hi")
        tmp = mk.render_setup()
        tmp[0].location.z = min(F.ground(x, y) for x, y in F.pts) - 0.05     # render ground at the lowest terrain
        for nb in context:
            before = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "models", nb, f"{nb}.glb"))
            for ob in set(bpy.data.objects) - before:
                if ob.parent is None:
                    ob.location = (*F.nb(nb, ob.location.x, ob.location.y), F.nbz(nb, ob.location.z))
        fmt = bpy.context.scene.render.image_settings
        for name, (cam, size) in {"overview": (overview, (960, 640)), **(cameras or {})}.items():
            jpg = name == "overview"
            fmt.file_format = "JPEG" if jpg else "PNG"
            if jpg:
                fmt.quality = 85
            mk.render(os.path.join(out, "renders", "overview.jpg" if jpg else f"{name}.png"), cam, size)
    return meta
