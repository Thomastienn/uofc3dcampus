"""BR_ES_MS: Earth Sciences - Mathematical Sciences link, W half (OSM way/4973044, building=bridge) on the shared trim sheet. References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/BR_ES_MS/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex mean of the OSM ring (refpack/osm.json),
projected like the viewer (viewer/src/campus/model.ts). z = 0 is the viewer's ground at the origin: a model
with no base entry in data/terrain.json stands on the terrain at its origin (viewer/src/main.ts baseY),
so every neighbour level is converted with its own base: z = base(code) + z_local - G0.
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
REFS = 0                        # committable reference photos in refs/
WAY = 4973044

# ------------------------------------------------------------- frame ----
_R, _RAD = 6371008.8, math.pi / 180
KX, KY = _RAD * _R * math.cos(51.078 * _RAD), _RAD * _R      # viewer projection (model.ts LAT0/LON0)
TER = json.load(open(os.path.join(ROOT, "data", "terrain.json")))
_EL = {e["id"]: e for e in json.load(open(os.path.join(HERE, "refpack", "osm.json")))["elements"]}


def world(lat, lon):
    """[lat, lon] -> viewer world (x east, y north) metres."""
    return (lon + 114.13) * KX, (lat - 51.078) * KY


def ground(x, yn):
    """Viewer terrain height at world (x, y north): viewer/src/map/terrain.ts y(), same cell split."""
    st, nx, nz, H = TER["step"], TER["nx"], TER["nz"], TER["heights"]
    a = min(max((x - TER["x0"] - st / 2) / st, 0), nx - 1)
    b = min(max((-yn - TER["z0"] - st / 2) / st, 0), nz - 1)
    i, j = min(int(a), nx - 2), min(int(b), nz - 2)
    fu, fv = a - i, b - j
    h = lambda i, j: H[j * nx + i] / 10
    if fu >= fv:
        return h(i, j) + fu * (h(i + 1, j) - h(i, j)) + fv * (h(i + 1, j + 1) - h(i + 1, j))
    return h(i, j) + fv * (h(i, j + 1) - h(i, j)) + fu * (h(i + 1, j + 1) - h(i, j + 1))


_ring0 = _EL[WAY]["geometry"][:-1]
LAT0 = sum(p["lat"] for p in _ring0) / len(_ring0)
LON0 = sum(p["lon"] for p in _ring0) / len(_ring0)
OX, OY = world(LAT0, LON0)
G0 = ground(OX, OY)
O = {"centroid_latlon": [round(LAT0, 7), round(LON0, 7)], "osm": {"id": f"way/{WAY}"}}


def osm(lat, lon):
    x, y = world(lat, lon)
    return x - OX, y - OY


def _meta(code):
    return json.load(open(os.path.join(ROOT, "models", code, "meta.json")))


def nb(code, x, y):
    """Point in a neighbour model's frame -> this frame."""
    cx, cy = world(*_meta(code)["centroid_latlon"])
    return cx + x - OX, cy + y - OY


def nbz(code, z):
    """Height in a neighbour model's frame -> this frame (its viewer base, else ground at its origin)."""
    base = TER["buildings"].get(code)
    return (base if base is not None else ground(*world(*_meta(code)["centroid_latlon"]))) - G0 + z


def tube(B, pts, open_ends, bands, z_soffit, z_roof, roof=("roof_membrane", (1, 1, 1)), soffit="concrete"):
    """Walkway box on an outline: walls per band [(z0, z1, tile[, tint])] on every edge except the
    open ends [(p, q)] (where it runs into a building), flat roof and soffit."""
    ring = mk.ring(pts)
    shut = [{p, q} for p, q in open_ends]
    for i, W in enumerate(mk.walls(B, ring)):
        if {ring[i], ring[(i + 1) % len(ring)]} in shut:
            continue
        for z0, z1, tile, *tint in bands:
            W.quad(0, None, z0, z1, tile, tint=tint[0] if tint else (1, 1, 1))
    B.poly(ring, z_roof, roof[0], tint=roof[1])
    B.poly(ring, z_soffit, soffit, up=False)


def context(codes):
    """Import the neighbour glbs into the scene at their place in this frame (renders only)."""
    import bpy
    for code in codes:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "models", code, f"{code}.glb"))
        for ob in set(bpy.data.objects) - before:
            if ob.parent is None:
                ob.location = (*nb(code, ob.location.x, ob.location.y), nbz(code, ob.location.z))


def push(p, q, d):
    """p moved d metres away from q (to run an open end into the building wall)."""
    L = math.dist(p, q)
    return p[0] + (p[0] - q[0]) / L * d, p[1] + (p[1] - q[1]) / L * d


# ------------------------------------------------------------- BUILD ----
NAME = "Earth Sciences - Mathematical Sciences link"
JOINS = {"ES": "01", "MS": "01"}
CONTEXT = ("ES", "MS")          # neighbour models shown in the renders (not exported)
# MS models the E half of this link (models/MS/build.py link(): MS frame x -48.0..-33.7, y 8.7..13.8,
# storefront z 0..5.0). This is the W half: from that end to the ES podium E wall (MS frame x -63.16,
# read off ES.glb), 0.1 m into ES. ES's low E vestibule (z 0..3.6) sits inside it.
X_ES, X_MS, Y0, Y1 = -63.26, -48.0, 8.7, 13.8
DECK = nbz("MS", 0.0)           # MS 01 = ES 01 (viewer bases -2.7 and -2.8) [plan: link on MS 01]
ROOF = nbz("MS", 5.0)           # MS Z_LINK, so both halves read as one roof
SOFFIT = nbz("MS", -0.8)        # base runs into the viewer ground (real ground: a service road ~4 m lower, REFS)
HEIGHT = ROOF
PINK = (0.97, 0.87, 0.93)       # MS precast tint, as MS's half
ROOF_TINT = (0.74, 0.7, 0.64)   # MS roof tint; the Esri roof is light [seen Esri]


def build():
    B = mk.Builder()
    a, b, c, d = nb("MS", X_ES, Y0), nb("MS", X_MS, Y0), nb("MS", X_MS, Y1), nb("MS", X_ES, Y1)
    tube(B, [a, b, c, d], [(b, c), (d, a)], [
        (SOFFIT, DECK, "cream_precast", PINK),
        (DECK, ROOF, "storefront"),                        # glazed like MS's half [inferred]
    ], SOFFIT, ROOF, roof=("roof_gravel", ROOF_TINT))
    return mk.finish(B, CODE)


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((-12.0, -38.0, 14.0), (0.0, 0.0, DECK + 2.0), 35.0)
CAMERAS = {}


# ---------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS, name=NAME, joins=JOINS,
                         levels={"soffit_z": round(SOFFIT, 2), "deck_z": round(DECK, 2), "roof_z": round(ROOF, 2),
                                 "viewer_ground_y_at_origin": round(G0, 2)})
    if render:
        mk.render_setup()
        context(CONTEXT)
        mk.render(os.path.join(OUT, "renders", "overview.png"), OVERVIEW, (960, 640))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
