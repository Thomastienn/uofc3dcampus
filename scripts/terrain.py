"""Ground heights from data/terrain.json (fetch_terrain.py): the same surface viewer/src/map/ground/terrain.ts draws."""


def ground(t):
    """Ground y (m above datumM) at world x, z, as terrain.ts y(): planar on each triangle of the file's adaptive mesh
    (`tin`, rtin.py), clamped past its edges. No file or no mesh: flat at 0."""
    m = (t or {}).get("tin")
    if not m:
        return lambda x, z: 0.0
    n, s, v, tri = m["n"], m["step"], m["v"], m["t"]
    pt = [(v[k], v[k + 1]) for k in range(0, len(v), 3)]
    hgt = {pt[k]: v[3 * k + 2] / 10 for k in range(len(pt))}
    # a leaf is fixed by its right-angle corner and the middle of its hypotenuse
    leaf = {(pt[tri[k + 2]], ((pt[tri[k]][0] + pt[tri[k + 1]][0]) // 2, (pt[tri[k]][1] + pt[tri[k + 1]][1]) // 2))
            for k in range(0, len(tri), 3)}

    def y(x, z):
        u = min(max((x - m["x0"]) / s, 0), m["w"] - 1e-9)
        q = min(max((z - m["z0"]) / s, 0), m["h"] - 1e-9)
        a, b, c = ((0, 0), (n, n), (n, 0)) if u >= q else ((n, n), (0, 0), (0, n))
        while (c, mid := ((a[0] + b[0]) // 2, (a[1] + b[1]) // 2)) not in leaf:
            assert abs(a[0] - c[0]) + abs(a[1] - c[1]) > 1, (x, z)  # walked past the finest level: a broken mesh
            # children (c, a, mid) and (b, c, mid), split by the line c-mid
            side = lambda p: (mid[0] - c[0]) * (p[1] - c[1]) - (mid[1] - c[1]) * (p[0] - c[0])
            a, b, c = (c, a, mid) if side((u, q)) * side(a) >= 0 else (b, c, mid)
        # right angle at c: the point's position along the legs c-a and c-b
        la = ((u - c[0]) * (a[0] - c[0]) + (q - c[1]) * (a[1] - c[1])) / ((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2)
        lb = ((u - c[0]) * (b[0] - c[0]) + (q - c[1]) * (b[1] - c[1])) / ((b[0] - c[0]) ** 2 + (b[1] - c[1]) ** 2)
        return hgt[c] + la * (hgt[a] - hgt[c]) + lb * (hgt[b] - hgt[c])

    return y


def floor_heights(t, layout):
    """World y of every floor in layout.json ({floor id: m}): its building's ground-floor y (terrain.json `buildings`,
    else the ground at the building's centre, as the viewer's stage.ts baseY) plus the floor's y."""
    y, bases = ground(t), (t or {}).get("buildings", {})
    return {fid: (bases[b] if b in bases else y(*e["center"])) + f["y"]
            for b, e in layout.items() for fid, f in e["floors"].items()}
