"""BR_AB_CHE: Art Building (parkade N tip) - Craigie Hall E bridge, S half (OSM way/1323994778, building=bridge) on the shared trim sheet. References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/BR_AB_CHE/build.py"); result = ns["main"]()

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
WAY = 1323994778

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
NAME = "Art Building - Craigie Hall E bridge"
JOINS = {"CHE": "02 (OSM level=1)", "AB": "N tip of the parkade"}
CONTEXT = ("CHE", "AB")         # neighbour models shown in the renders (not exported)
# CHE models the N half (models/CHE/build.py BRIDGE, CHE frame) and ends on a skewed cut A-B.
# This is the S half: from that cut along both long edges to the OSM end nodes shared with the Art
# Parkade (nodes 16, 17, 18, 0), moved 0.45 m on along the axis: AB.glb's N face is 0.3 m past them.
A, Bc = nb("CHE", 6.67, -38.56), nb("CHE", 0.58, -40.49)
_g = _EL[WAY]["geometry"]
_e = {k: osm(_g[k]["lat"], _g[k]["lon"]) for k in (0, 2, 16, 17, 18)}
_d = (_e[0][0] - _e[2][0], _e[0][1] - _e[2][1])     # W edge, towards AB
AX = (_d[0] / math.hypot(*_d), _d[1] / math.hypot(*_d))
E0, E18, E17, E16 = ((_e[k][0] + AX[0] * 0.45, _e[k][1] + AX[1] * 0.45) for k in (0, 18, 17, 16))
Z0 = lambda z: nbz("CHE", z + 4.35)    # CHE F02 (Z1) + CHE half levels [inferred by CHE]: soffit -0.6, glazing 0.6..2.8, roof 3.6
SOFFIT, ROOF = Z0(-0.6), Z0(3.6)
HEIGHT = ROOF
CREAM = (0.93, 0.91, 0.86)      # CHE's cream fascia


def build():
    B = mk.Builder()
    # E17-E16 stays shut: its last 0.15 m at E16 is 0.14 m outside AB's side face (would show a slit)
    tube(B, [Bc, E0, E18, E17, E16, A], [(A, Bc), (E0, E18), (E18, E17)], [
        (SOFFIT, Z0(0.6), "cream_precast", CREAM),
        (Z0(0.6), Z0(2.8), "ribbon_window"),
        (Z0(2.8), ROOF, "cream_precast", CREAM),
    ], SOFFIT, ROOF, roof=("roof_gravel", (1, 1, 1)))     # gravel roof [seen Esri]
    return mk.finish(B, CODE)


# ----------------------------------------------------------- cameras ----
OVERVIEW = ((-42.0, -30.0, 16.0), (0.0, -10.0, 0.0), 35.0)
CAMERAS = {}
DECK = Z0(0.0)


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
