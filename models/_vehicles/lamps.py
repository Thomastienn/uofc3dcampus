"""Lamp anchors of the cars for the viewer's moving traffic (viewer/src/life/movers/cars/lamps.ts): adds "lamps" to each
kind in variants.json, read off the kind's hi-tier faces, so no glb or .blend changes. build_vehicles.py runs it after
its build; alone (Blender, nothing saved):

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_vehicles/lamps.py"

Viewer frame (glTF, +Y up): x = X, y = Z, z = -Y, so the front is +z and the driver's left is +x. One side (+x; the
other mirrors), metres:
    tail   [x_in, x_out, y0, y1, z]  red tail-lamp rect on the rear (z < 0); kinds without one: a band on the rear face
    front  [x, y, z]                 outer end of the headlamp for the blinker, on the lamp's front (z > 0)
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "_tools"), HERE]
import carkit as ck  # noqa: E402
import cartrim as ct  # noqa: E402
import modelkit as mk  # noqa: E402
import propkit as pk  # noqa: E402

RED = [mk.lin(t) for t in ck.TAIL[1]]
LAMPS = [[mk.lin(t) for t in look[1]] for look in (ck.HEAD, ct.LENS)]


def end(faces, s):
    """Verts of the faces facing s*Y (rear +1, front -1) on the model's end plane there."""
    fs = [f for f in faces if f.normal.y * s > 0.7]
    far = max(f.calc_center_median().y * s for f in fs)
    return [v.co for f in fs if f.calc_center_median().y * s > far - 0.02 for v in f.verts]


def anchors(draw):
    P = pk.Parts("hi")
    draw(P)
    P.scratch.bm.free()
    bm, col = P.B.bm, P.B.col
    faces = list(bm.faces)
    red = [f for f in faces if f.normal.y > 0.3 and f.calc_center_median().x > 0
           and all(abs(a - b) < 1e-3 for a, b in zip(f.loops[0][col], RED))]
    if red:
        far = max(f.calc_center_median().y for f in red)
        vs = [v.co for f in red if f.calc_center_median().y > far - 0.05 for v in f.verts]
        xs, zs = [v.x for v in vs], [v.z for v in vs]
        tail = [min(xs), max(xs), min(zs), max(zs), -max(v.y for v in vs)]
    else:                                   # no tail lamp drawn (utility cart): a band under the top of the rear face
        vs = end(faces, 1)
        x, z = max(v.x for v in vs), max(v.z for v in vs)
        tail = [0.7 * x, 0.92 * x, z - 0.22, z - 0.1, -vs[0].y]
    silver = P.B.uv_flat(ck.HEAD[0], [0])[0]
    nose = min(v.co.y for v in bm.verts)
    glass = [f for f in faces if f.normal.y < -0.3 and f.calc_center_median().x > 0 and f.calc_center_median().z > 0.5
             and f.calc_center_median().y < nose + 0.7 and abs(f.loops[0][P.B.uv].uv.x - silver[0]) < 0.01
             and any(all(abs(a - b) < 1e-3 for a, b in zip(f.loops[0][col], c)) for c in LAMPS)]
    if glass:                               # the lit quad (lamps.ts, 0.26 wide, inboard of x) sits over the lamp's middle
        vs = [v.co for f in glass for v in f.verts]
        y = min(v.y for v in vs)
        vs = [v for v in vs if v.y < y + 0.15]
        front = [(min(v.x for v in vs) + max(v.x for v in vs)) / 2 + 0.14, (min(v.z for v in vs) + max(v.z for v in vs)) / 2, -y]
    else:                                   # the cart's low lamps
        vs = end(faces, -1)
        front = [max(v.x for v in vs) - 0.08, max(v.z for v in vs) - 0.12, -min(v.y for v in vs)]
    bm.free()
    return {"tail": [round(a, 3) for a in tail], "front": [round(a, 3) for a in front]}


def write(here, kinds):
    path = os.path.join(here, "variants.json")
    with open(path) as f:
        variants = json.load(f)
    for v in variants:
        v["lamps"] = anchors(kinds[v["kind"]])
    with open(path, "w") as f:
        f.write(json.dumps(variants, indent=2) + "\n")


if __name__ == "__main__":
    import build_vehicles as bv
    write(HERE, bv.KINDS)
