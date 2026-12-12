"""Browser meshes: one quantized, indexed mesh per map tile, straight from the cached geometry (Blender not involved).

Four arrays per tile, 20 bytes per vertex: position u16x3 + building id u16 | uv u16x2 | normal i8x3 + material i8 | sqrt(linear colour) u8x4
"""
import json
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "pipeline"))
from config import CACHE, FAR_HALF, FAR_SHIFT_X, ROOT

DATA = ROOT / "web" / "data"; DATA.mkdir(parents=True, exist_ok=True)
MAT = {k: i for i, k in enumerate(("glass", "concrete", "brick", "stucco", "metal", "gravel", "roof", "houseroof", "outwall", "outroof"))}
VERT = np.dtype([("p", "<u2", 4), ("t", "<u2", 2), ("n", "i1", 4), ("c", "u1", 4)])
blob = open(DATA / "mesh.bin", "wb"); man = []


def quant(a):
    lo = a.min(0); sz = np.maximum(a.max(0) - lo, 1e-3)
    return np.round((a - lo) / sz * 65535).astype("<u2"), lo, sz


def put(arr):
    blob.write(b"\0" * (-blob.tell() % 4)); o = blob.tell(); blob.write(arr.tobytes()); return o


def emit(group, pos, uv, nrm, mat, col, idx):
    """Weld equal vertices, then write one tile."""
    v = np.zeros(len(pos), VERT)
    q, lo, sz = quant(pos); v["p"][:, :3] = q; v["p"][:, 3] = np.round(col[:, 3] * 65535)
    t, tlo, tsz = quant(uv); v["t"] = t
    v["n"][:, :3] = np.round(nrm * 127); v["n"][:, 3] = mat
    v["c"] = np.round(np.sqrt(np.clip(col, 0, 1)) * 255)
    _, first, inv = np.unique(v.view(f"V{VERT.itemsize}"), return_index=True, return_inverse=True)
    order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order))  # keep the source order: better vertex cache use
    v = v[first[order]]; idx = rank[inv.ravel()][idx].astype("<u4")
    man.append(dict(g=group, v=[put(v[k]) for k in "ptnc"], nv=len(v), i=put(idx), ni=len(idx), lo=lo.tolist(), sz=sz.tolist(), tlo=tlo.tolist(), tsz=tsz.tolist()))


def faces(name):
    """All faces of one cached material as (centre, corner arrays), grouped by corner count."""
    d = np.load(CACHE / "mesh" / f"b_{name}.npz"); n = d["n"]; cn = np.repeat(n, n)
    for k in np.unique(n):
        m = cn == k; P = d["v"][m].reshape(-1, k, 3).astype("f8"); U = d["uv"][m].reshape(-1, k, 2).astype("f8")
        a = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); b = np.cross(P[:, 2] - P[:, 0], P[:, -1] - P[:, 0])
        N = a + b if k > 3 else a; l = np.linalg.norm(N, axis=1)
        ok = l > 1e-6; yield k, P[ok], U[ok], N[ok] / l[ok, None], d["c"][n == k][ok]


def buildings(group, names, size):
    parts = {}
    for nm in names:
        for k, P, U, N, C in faces(nm):
            key = np.floor(P[:, :, :2].mean(1) / size).astype(int)
            uq, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
            for j, t in enumerate(map(tuple, uq)):
                f = inv == j; parts.setdefault(t, []).append((k, P[f], U[f], N[f], C[f], MAT[nm]))
    for t, L in sorted(parts.items()):
        pos, uv, nr, mt, cl, ix, o = [], [], [], [], [], [], 0
        for k, P, U, N, C, m in L:
            f = len(P); pos.append(P.reshape(-1, 3)); uv.append(U.reshape(-1, 2)); nr.append(np.repeat(N, k, 0)); cl.append(np.repeat(C, k, 0)); mt.append(np.full(f * k, m))
            tri = np.array([(0, i, i + 1) for i in range(1, k - 1)]).ravel()
            ix.append((o + np.arange(f)[:, None] * k + tri).ravel()); o += f * k
        # photo coordinates (roofs) are stored relative to the world, metric wall coordinates as they are; both share one range per tile
        emit(group, np.vstack(pos), np.vstack(uv), np.vstack(nr), np.concatenate(mt), np.vstack(cl), np.concatenate(ix))


def split_roofs(group, size, roof, other):
    buildings(group + "_roof", roof, size); buildings(group, other, size)


def terrain(group, z, half, step, cx, size, cut=0, lower=0.):
    n = z.shape[0]; x = cx - half + (np.arange(n) + .5) * step; y = half - (np.arange(n) + .5) * step
    X, Y = np.meshgrid(x, y); gy, gx = np.gradient(z.astype("f8"), step); N = np.dstack([-gx, gy, np.ones_like(gx)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
    V = np.column_stack([X.ravel(), Y.ravel(), z.ravel() - lower]); N = N.reshape(-1, 3)
    r, q = np.mgrid[0:n - 1, 0:n - 1]; a = (r * n + q).ravel(); F = np.stack([a, a + n, a + n + 1, a + 1], 1); c = V[F, :2].mean(1)
    if cut:
        k = np.maximum(abs(c[:, 0]), abs(c[:, 1])) > cut; F, c = F[k], c[k]
    uq, inv = np.unique(np.floor(c / size).astype(int), axis=0, return_inverse=True); inv = inv.ravel()
    for j in range(len(uq)):
        f = F[inv == j]; u, ix = np.unique(f, return_inverse=True); ix = ix.reshape(-1, 4)[:, [0, 1, 2, 0, 2, 3]].ravel()
        emit(group, V[u], V[u, :2], N[u], 0, np.full((len(u), 4), .5), ix)


split_roofs("inner", 500., ("roof", "houseroof", "gravel"), ("glass", "concrete", "brick", "stucco", "metal"))
split_roofs("outer", 1000., ("outroof",), ("outwall",))
terrain("ground", np.load(CACHE / "terr_inner.npy"), 2000, 4., 0, 500.)
terrain("ground", np.load(CACHE / "terr_full.npy"), 7000, 16., 0, 2000., 1980, .25)
terrain("far", np.load(CACHE / "terr_far.npy"), FAR_HALF, 120., FAR_SHIFT_X, 20000., 6600)
blob.close(); json.dump(man, open(DATA / "mesh.json", "w"))

T = np.load(CACHE / "trees.npy"); T.astype("<f4").tofile(DATA / "trees.bin")
np.load(CACHE / "lamps.npy").astype("<f4").tofile(DATA / "lamps.bin")
g = {}
for m in man:
    s = g.setdefault(m["g"], [0, 0, 0]); s[0] += 1; s[1] += m["nv"]; s[2] += m["ni"] // 3
print("group: tiles, vertices, triangles", g); print("MB", (DATA / "mesh.bin").stat().st_size >> 20, "trees", len(T))
assert all(m["ni"] % 3 == 0 for m in man)
