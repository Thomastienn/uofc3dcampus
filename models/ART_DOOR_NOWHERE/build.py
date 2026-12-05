"""ART_DOOR_NOWHERE: the "Door to Nowhere" of the Engineering Complex, an ordinary-looking door that leads nowhere.
UCalgary's landmarks blog puts it "tucked beside an entrance"; UCalgary News (2016) calls it "a mysterious door in
the middle of a wall, three stories up". No photo or exact spot was found, so this is a plain
grey steel door on the blank cream precast wall of Engineering Block A's south face (models/ENA wall SB[1],
(0.1, -29.12) -> (3.66, -29.09) in the ENA frame), 4 m east of the ENA south entrance (OSM entrance
51.0799934, -114.1314329), in the nook beside the SE ribbed projection.
No "name" in meta.json: keep it that way, so it gets no label, search entry or POI (map/places/poi.ts).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_DOOR_NOWHERE/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below = the wall face at
the door's foot. Built facing -Y (out of a wall at y = 0), then turned by YAW to the ENA wall.
"""

import math
import os
import sys

import bmesh
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE


# -------------------------------------------------------------- helpers ----
def face(B, pts, sw, tint=(1, 1, 1), out=None):
    """Planar polygon on a swatch, or anywhere inside a plain strip (neutral) for tinting."""
    pts = [tuple(float(c) for c in p) for p in pts]
    uv = B.uv_flat(sw, pts) or [(0.5, sum(B.strip(sw)) / 2)] * len(pts)
    f = B.face(pts, uv, tint, out)
    if len(pts) > 4:
        bmesh.ops.triangulate(B.bm, faces=[f])


def hull(B, pts, sw, tint=(1, 1, 1)):
    """Closed convex solid: the convex hull of 3D points (boxes, plinths, rocks, body parts)."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new([float(c) for c in p])
    bmesh.ops.convex_hull(bm, input=bm.verts)
    c = np.mean(np.array(pts, float), 0)
    for f in bm.faces:
        q = [v.co[:] for v in f.verts]
        face(B, q, sw, tint, out=tuple(np.mean(q, 0) - c))
    bm.free()


O = {"centroid_latlon": [51.0799953, -114.1313762], "osm": None}
REFS = 0                        # no photo of the door was found
EXTRA = {"note": (
    "Story: discover.ucalgary.ca/portal/landmarks (beside an "
    "entrance), ucalgary.ca/news/engineering-complex-built-block-block (three stories up). Exact spot unknown: placed "
    "on ENA's blank south wall (ENA frame (1.9, -29.105), wall yaw 0.48 deg), 4 m E of the OSM south entrance "
    "51.0799934, -114.1314329. Standard 0.91 x 2.13 m door")}

# ---------------------------------------------------------------- BUILD ----
YAW = math.degrees(math.atan2(-29.09 + 29.12, 3.66 - 0.1))     # ENA wall SB[1] direction, CCW from east
DOOR_W, DOOR_H = 0.91, 2.13     # standard 36 x 84 in leaf [inferred]
JAMB, FRAME_D = 0.07, 0.07      # frame width, depth out of the wall
LIFT = 6.2 + 12.0 - 5.03        # sill on ENA F04 (ground floor y 6.2 + 3 storeys of 4 m) above the terrain at the origin, y 5.03
PROUD = 0.01                    # every back face stands this far off the wall: no z-fighting with ENA
SILL_H = 0.03
STEEL = (0.8, 0.82, 0.85)      # tint on `grey_mid`: painted grey steel leaf
FRAME = (0.75, 0.75, 0.78)      # tint on `grey_dark`: near-black frame


def build(B):
    a = math.radians(YAW)
    rot = lambda p: (p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a), p[2] + LIFT)

    def blk(x0, x1, y0, y1, z0, z1, sw, tint=(1, 1, 1)):
        """Box in the wall frame (x along the wall, y < 0 out of it)."""
        hull(B, [rot((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], sw, tint)

    w, h, j, d = DOOR_W / 2, SILL_H + DOOR_H, JAMB, -FRAME_D
    blk(-w - 0.08, w + 0.08, -0.14, -PROUD - 0.005, 0, SILL_H, "concrete")    # sill
    # frame: one U-shaped prism (jambs and head), its foot sunk 5 mm into the sill so no faces are glued
    U = [(-w - j, SILL_H - 0.005), (-w, SILL_H - 0.005), (-w, h), (w, h), (w, SILL_H - 0.005), (w + j, SILL_H - 0.005),
         (w + j, h + j), (-w - j, h + j)]
    front, back = [rot((x, d, z)) for x, z in U], [rot((x, -PROUD, z)) for x, z in U]
    face(B, front, "grey_dark", FRAME, out=rot((0, -1, 0)))
    face(B, back, "grey_dark", FRAME, out=rot((0, 1, 0)))
    for k in range(len(U)):                                                    # U is CCW in (x, z): out = right of each edge
        (x0, z0), (x1, z1) = U[k - 1], U[k]
        face(B, [front[k], front[k - 1], back[k - 1], back[k]], "grey_dark", FRAME, out=rot((z1 - z0, 0, x0 - x1)))
    blk(-w + 0.005, w - 0.005, -0.05, -PROUD, SILL_H + 0.005, h - 0.005, "grey_mid", STEEL)   # leaf, 2 cm in
    for z in (0.25, 1.05, 1.9):                                                # hinges, left, dipped into the leaf
        blk(-w - 0.01, -w + 0.02, -0.065, -0.045, z, z + 0.11, "metal_light")
    blk(w - 0.13, w - 0.1, -0.11, -0.045, 0.85, 1.25, "metal_light")          # pull handle
    blk(w - 0.07, w - 0.04, -0.07, -0.045, 1.0, 1.08, "metal_light")          # lock cylinder

CAMERAS = {"front": (((1.2, -4.0, LIFT + 1.6), (0.0, 0.0, LIFT + 1.1), 35.0), (480, 640))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, LIFT + SILL_H + DOOR_H + JAMB, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
