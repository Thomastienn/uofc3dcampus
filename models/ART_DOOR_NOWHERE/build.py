"""ART_DOOR_NOWHERE: the "Door to Nowhere" of the Engineering Complex, a door in the middle of a wall that leads nowhere.
Once on an outside wall "three stories up" (UCalgary News 2016); since the 2016 Block G (ENG) infill the old precast wall it
sits in is indoors. It is just inside ENG's south (SE pavilion) entrance, on the right, a bit above head height (as recalled
on site): old Engineering Block A's SW corner stub, its west wall (models/ENA X0, world x -107.94, z -222.0 to -225.3),
facing west into the pavilion. Look from the Schulich history page photo: a weathered wooden slat leaf with a cross rail,
recessed in a dark metal frame, in cream precast panels.
No "name" in meta.json: keep it that way, so it gets no label, search entry or POI (map/places/poi.ts).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/ART_DOOR_NOWHERE/build.py"); result = ns["main"]()

Frame: +X east, +Y north, +Z up, metres; z = 0 ground; origin = centroid_latlon below = the wall face at
the door frame's foot. Built facing -Y (out of a wall at y = 0), then turned by YAW to face west.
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


O = {"centroid_latlon": [51.0800109, -114.1315452], "osm": None}   # world (-107.95, -223.6)
REFS = 1                        # the Schulich history page photo
EXTRA = {"note": (
    "Story: ucalgary.ca/news/engineering-complex-built-block-block (three stories up); look: "
    "schulich.ucalgary.ca/about/about-faculty/our-history photo. Spot: just inside ENG's SE pavilion south entrance "
    "(OSM 51.0799097, -114.1316263), on the right, on ENA's west wall stub. Size and height inferred")}

# ---------------------------------------------------------------- BUILD ----
YAW = -90.0                     # face west, out of ENA's west wall
DOOR_W, DOOR_H = 0.8, 1.8       # leaf [inferred from the photo: a narrow door, its top kept under ENG F02 at +4 m]
JAMB, FRAME_D = 0.07, 0.12      # frame width, depth out of the wall
SILL = 2.0                      # frame foot over ENG's ground floor [inferred: "a bit above head level"]
LIFT = 6.2 + SILL - 3.39        # ENG/ENA ground floor y 6.2, terrain at the origin y 3.39
PROUD = 0.01                    # every back face stands this far off the wall: no z-fighting with ENA
FRAME = (0.75, 0.75, 0.78)      # tint on `grey_dark`: near-black frame
VOID = (0.4, 0.4, 0.4)          # tint on `grey_dark`: the dark gaps between the slats
WOOD = [(0.72, 0.6, 0.48), (0.65, 0.55, 0.45), (0.76, 0.65, 0.52), (0.68, 0.58, 0.5)]   # tints on `white`: weathered grey-brown


def build(B):
    a = math.radians(YAW)
    rot = lambda p: (p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a), p[2] + LIFT)

    def blk(x0, x1, y0, y1, z0, z1, sw, tint=(1, 1, 1)):
        """Box in the wall frame (x along the wall, y < 0 out of it)."""
        hull(B, [rot((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], sw, tint)

    w, j, d = DOOR_W / 2, JAMB, -FRAME_D
    lo, hi = j, j + DOOR_H                                                     # the opening
    for x0, x1 in ((-w - j, -w), (w, w + j)):                                  # jambs, full height
        blk(x0, x1, d, -PROUD, 0, hi + j, "grey_dark", FRAME)
    blk(-w, w, d, -PROUD, 0, lo, "grey_dark", FRAME)                           # sill and head between the jambs
    blk(-w, w, d, -PROUD, hi, hi + j, "grey_dark", FRAME)
    blk(-w, w, -0.02, -PROUD, lo, hi, "grey_dark", VOID)                       # dark back of the recess
    t, n = 0.07, 4                                                             # leaf border boards; slats inside
    blk(-w, -w + t, -0.06, -0.02, lo, hi, "white", WOOD[0])                    # stiles
    blk(w - t, w, -0.06, -0.02, lo, hi, "white", WOOD[1])
    blk(-w + t, w - t, -0.06, -0.02, lo, lo + t, "white", WOOD[2])             # bottom and top rails
    blk(-w + t, w - t, -0.06, -0.02, hi - t, hi, "white", WOOD[3])
    pitch = (DOOR_W - 2 * t) / n
    for k in range(n):                                                         # vertical slats with gaps
        x = -w + t + k * pitch
        blk(x + 0.015, x + pitch - 0.015, -0.045, -0.02, lo + t, hi - t, "white", WOOD[k % 4])
    rail = lo + 0.62 * DOOR_H                                                  # cross rail, dipped into the slats
    blk(-w + t, w - t, -0.07, -0.04, rail, rail + 0.09, "white", WOOD[2])


CAMERAS = {"front": (((-4.0, -1.2, LIFT + 1.2), (0.0, 0.0, LIFT + 1.0), 35.0), (480, 640))}


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=1500, max_bytes=250_000):
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, CODE)
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, LIFT + DOOR_H + 2 * JAMB, bud, REFS, lods=lods, **EXTRA)
    if render:
        mk.render_setup()
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
