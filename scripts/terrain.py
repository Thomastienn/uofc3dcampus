"""Ground heights from data/terrain.json (fetch_terrain.py): the same surface viewer/src/map/ground/terrain.ts draws."""

import math


def ground(t):
    """Ground y (m above datumM) at world x, z, as terrain.ts y(): through the grid points, each cell split along its
    (i, j)-(i+1, j+1) diagonal, clamped past the grid. No file or a grid under 2 x 2: flat at 0."""
    if not t or t["nx"] < 2 or t["nz"] < 2:
        return lambda x, z: 0.0
    step, nx, nz, hs = t["step"], t["nx"], t["nz"], t["heights"]
    gx, gz = t["x0"] + step / 2, t["z0"] + step / 2  # grid point (0, 0)
    h = lambda i, j: hs[j * nx + i] / 10

    def y(x, z):
        a, b = min(max((x - gx) / step, 0), nx - 1), min(max((z - gz) / step, 0), nz - 1)
        i, j = min(math.floor(a), nx - 2), min(math.floor(b), nz - 2)
        fu, fv, h00, h11 = a - i, b - j, h(i, j), h(i + 1, j + 1)
        if fu >= fv:
            return h00 + fu * (h(i + 1, j) - h00) + fv * (h11 - h(i + 1, j))
        return h00 + fv * (h(i, j + 1) - h00) + fu * (h11 - h(i, j + 1))

    return y


def floor_heights(t, layout):
    """World y of every floor in layout.json ({floor id: m}): its building's ground-floor y (terrain.json `buildings`,
    else the ground at the building's centre, as the viewer's stage.ts baseY) plus the floor's y."""
    y, bases = ground(t), (t or {}).get("buildings", {})
    return {fid: (bases[b] if b in bases else y(*e["center"])) + f["y"]
            for b, e in layout.items() for fid, f in e["floors"].items()}
