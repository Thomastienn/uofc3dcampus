"""BR_HNSC_TFDL: level-02 pedway from the Taylor Family Digital Library to Hunter Student Commons
(OSM way/95030944, building=bridge) on the shared trim sheet. References in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/BR_HNSC_TFDL/build.py"); result = ns["main"]()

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
REFS = 1                        # committable reference photos in refs/
WAY = 95030944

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
NAME = "Taylor Family Digital Library - Hunter Student Commons pedway"
JOINS = {"TFDL": "02", "HNSC": "2 (deck meets the HNSC wall mid-storey, see REFS)"}
CONTEXT = ("TFDL", "HNSC")      # neighbour models shown in the renders (not exported)
# OSM corners: HNSC end (NE) and TFDL end (SW); the third TFDL-end node is collinear and dropped.
_g = _EL[WAY]["geometry"]
N_H, N_T, S_T, S_H = (osm(_g[k]["lat"], _g[k]["lon"]) for k in (0, 1, 3, 4))
INTO = 0.25                     # ends run this far past the OSM ends, into both walls (models sit 0.1-0.2 m off OSM)
DECK = nbz("TFDL", 6.5)         # TFDL level 02 floor (TFDL REFS: podium 13 m for 01-02) [plan: pedway on TFDL 02]
SOFFIT = DECK - 0.6             # 8 m over the ground under it (OSM min_height 8) [osm]
ROOF = DECK + 3.5               # 12 m over the ground under it (OSM height 12) [osm]
HEIGHT = ROOF
GLASS = (0.75, 0.8, 0.88)       # dark blue-grey reflective glass [seen ref1]


def build():
    B = mk.Builder()
    nh, nt, st, sh = push(N_H, N_T, INTO), push(N_T, N_H, INTO), push(S_T, S_H, INTO), push(S_H, S_T, INTO)
    tube(B, [nh, nt, st, sh], [(nh, sh), (nt, st)], [
        (SOFFIT, DECK + 0.1, "dark_band"),                 # deck edge [seen ref1: dark band under the glass]
        (DECK + 0.1, ROOF - 0.25, "curtain_grey", GLASS),  # full-height glazing [seen ref1]
        (ROOF - 0.25, ROOF, "metal_light"),                # thin light metal coping [seen ref1]
    ], SOFFIT, ROOF, roof=("roof_membrane", (0.75, 0.76, 0.78)), soffit="grey_mid")   # grey roof [seen Esri]
    return mk.finish(B, CODE)


# ----------------------------------------------------------- cameras ----
def _tfdl(loc, tgt, lens):     # TFDL's ref1 camera (models/TFDL/build.py, TFDL frame) -> this frame; not refitted
    f = lambda p: (*nb("TFDL", p[0], p[1]), nbz("TFDL", p[2]))
    return f(loc), f(tgt), lens


OVERVIEW = ((25.0, -60.0, 22.0), (0.0, 0.0, DECK), 35.0)
CAMERAS = {"ref1_daderot": (_tfdl((-26.8, 117.3, 1.7), (-14.7, 19.9, 21.3), 45.0), (640, 427))}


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
