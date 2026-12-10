"""Fit how far roofs lean in the campus-core aerial -> data/images/roof_lean.png (High only).

Usage: (cd viewer && node bake/roofTris.ts) && python3 scripts/fit_roof_lean.py

The aerial (data/images/satellite_core.webp) is not true-ortho: it is a mosaic of north-south flight strips, and a
roof h metres above the ground sits h * (x - strip_x) / flying_height east of its walls, plus a constant north-south
lean per strip. Model roof edges (local/roof_tris.json) are slid over the photo's edges to fit the strips, pick each
building's strip, and (tall buildings only, where the signal is strong) a small residual per building.

Output: one pixel per CELL metres over CORE_RECT, row 0 north. R, G = lean in x and z (metres per metre of height,
byte = (lean / LEAN_SPAN + 0.5) * 255), B = ground-floor y of the nearest model (byte = (y + Y_OFF) / Y_STEP).
Keep LEAN_SPAN, Y_OFF, Y_STEP equal to ROOF_SAT_GLSL in viewer/src/map/ground/satellite.ts.
"""

import json
from pathlib import Path

import cv2
import numpy as np
from scipy.spatial import cKDTree

from fetch_satellite import CORE_RECT, LAT0, LON0, MX, MY

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CELL = 4.0
LEAN_SPAN, Y_OFF, Y_STEP = 1.28, 32.0, 0.25
X0, Z0, W, H = CORE_RECT
RES = np.arange(-0.06, 0.0601, 0.01)  # residual lean searched around a strip's prediction


def edge_points(tris: np.ndarray, cx: float, cz: float):
    """World [x, z, height] and xz normals every 0.5 m along the outline edges of roof triangles above 3 m."""
    tris = tris[tris[:, :, 1].mean(1) > 3.0]
    count: dict = {}
    for t in tris:
        for a, b in ((0, 1), (1, 2), (2, 0)):
            ka, kb = tuple(np.round(t[a] * 20).astype(int)), tuple(np.round(t[b] * 20).astype(int))
            count.setdefault((ka, kb) if ka < kb else (kb, ka), [0, t[a], t[b]])[0] += 1
    pts, nrm = [], []
    for n, a, b in count.values():
        d = (b - a)[[0, 2]]
        length = float(np.hypot(*d))
        if n != 1 or length < 6:  # shared edges are inside a roof; short ones are detail the photo cannot resolve
            continue
        for t in np.arange(0.25, length, 0.5) / length:
            p = a + (b - a) * t
            pts.append([p[0] + cx, p[2] + cz, p[1]])
            nrm.append([-d[1] / length, d[0] / length])
    return np.array(pts), np.array(nrm)


def main() -> None:
    img = cv2.imread(str(DATA / "images" / "satellite_core.webp"))
    ph, pw = img.shape[:2]
    grey = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.0)
    gx, gz = cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1)
    cap = float(np.percentile(np.hypot(gx, gz), 97))  # so one hard shadow edge cannot outvote a whole outline

    def sample(a, x, z):
        u = ((x - X0) / W * pw - 0.5).astype(np.float32)
        v = ((z - Z0) / H * ph - 0.5).astype(np.float32)
        return np.concatenate([cv2.remap(a, u[None, i:i + 30000], v[None, i:i + 30000], cv2.INTER_LINEAR)[0] for i in range(0, len(u), 30000)])

    def score(P, N, lx, lz):
        x, z = P[:, 0] + P[:, 2] * lx, P[:, 1] + P[:, 2] * lz
        return np.minimum(np.abs(sample(gx, x, z) * N[:, 0] + sample(gz, x, z) * N[:, 1]), cap).mean()

    def best(P, N, strip_x, fly, lz):
        base = (P[:, 0] - strip_x) / fly
        s = np.array([[score(P, N, base + a, lz + b) for a in RES] for b in RES])
        i, j = np.unravel_index(s.argmax(), s.shape)
        return float(s.max()), float(RES[j]), float(RES[i])

    terrain = json.loads((DATA / "terrain.json").read_text())
    heights = np.array(terrain["heights"], float).reshape(terrain["nz"], terrain["nx"]) / 10
    roofs = json.loads((ROOT / "local" / "roof_tris.json").read_text())
    ground_xz, ground_y, fit = [], [], {}
    for m in json.loads((DATA / "models.json").read_text())["models"]:
        code, tris = m["code"], np.array(roofs.get(m["code"], [])).reshape(-1, 3, 3)
        cx, cz = (m["centroidLatLon"][1] - LON0) * MX, (LAT0 - m["centroidLatLon"][0]) * MY
        if not len(tris) or not (X0 < cx < X0 + W and Z0 < cz < Z0 + H):
            continue
        i = int(np.clip((cx - terrain["x0"]) / terrain["step"], 0, terrain["nx"] - 1))
        j = int(np.clip((cz - terrain["z0"]) / terrain["step"], 0, terrain["nz"] - 1))
        base_y = terrain["buildings"].get(code, heights[j, i])
        v = tris.reshape(-1, 3)[::3, [0, 2]] + [cx, cz]
        ground_xz.append(v)
        ground_y.append(np.full(len(v), base_y))
        if m["heightM"] < 6 or not (X0 + 60 < cx < X0 + W - 60 and Z0 + 60 < cz < Z0 + H - 60):
            continue
        P, N = edge_points(tris, cx, cz)
        if len(P) >= 50:
            fit[code] = (P, N)

    par = {"xw": -500.0, "xe": 530.0, "fly": 1300.0, "lzw": -0.08, "lze": -0.1}  # by eye from free per-building fits
    for _ in range(3):
        res = {}
        for code, (P, N) in fit.items():
            w, e = best(P, N, par["xw"], par["fly"], par["lzw"]), best(P, N, par["xe"], par["fly"], par["lze"])
            k, b = ("w", w) if w[0] >= e[0] else ("e", e)
            res[code] = {"k": k, "dlx": b[1], "dlz": b[2], "ratio": max(w[0], e[0]) / min(w[0], e[0]), "cx": float(P[:, 0].mean()), "h": float(P[:, 2].mean())}
        sure = [r for r in res.values() if r["ratio"] >= 1.08]
        A = np.array([[r["cx"], r["k"] == "w", r["k"] == "e"] for r in sure], float)
        y = np.array([(r["cx"] - par["x" + r["k"]]) / par["fly"] + r["dlx"] for r in sure])
        wt = np.sqrt([r["h"] for r in sure])
        a, bw, be = np.linalg.lstsq(A * wt[:, None], y * wt, rcond=None)[0]
        par["fly"], par["xw"], par["xe"] = 1 / a, -bw / a, -be / a
        for k in "we":
            s = [r for r in sure if r["k"] == k]
            par["lz" + k] = float(np.average([par["lz" + k] + r["dlz"] for r in s], weights=[r["h"] ** 2 for r in s]))
    print({k: round(float(v), 3) for k, v in par.items()})
    for code, r in sorted(res.items(), key=lambda t: t[1]["cx"]):
        r["tall"] = r["h"] >= 20 and r["ratio"] >= 1.5  # low roofs barely move, so their residual is noise
        print(f"{code:16s} strip {r['k']} x {r['cx']:6.0f} h {r['h']:5.1f} ratio {r['ratio']:.2f} residual {r['dlx']:+.2f} {r['dlz']:+.2f}{'' if r['tall'] else ' (unused)'}")

    nx, nz = round(W / CELL), round(H / CELL)
    cx, cz = np.meshgrid(X0 + (np.arange(nx) + 0.5) * W / nx, Z0 + (np.arange(nz) + 0.5) * H / nz)
    cells = np.stack([cx.ravel(), cz.ravel()], 1)
    codes = list(fit)
    owner = np.concatenate([np.full(len(fit[c][0][::4]), i) for i, c in enumerate(codes)])
    near = owner[cKDTree(np.concatenate([fit[c][0][::4, :2] for c in codes])).query(cells)[1]]
    r = [res[c] for c in codes]
    lx = (cells[:, 0] - np.array([par["x" + q["k"]] for q in r])[near]) / par["fly"] + np.array([q["dlx"] * q["tall"] for q in r])[near]
    lz = np.array([par["lz" + q["k"]] + q["dlz"] * q["tall"] for q in r])[near]
    gy = np.concatenate(ground_y)[cKDTree(np.concatenate(ground_xz)).query(cells)[1]]
    byte = lambda v: np.clip(np.round(v), 0, 255).astype(np.uint8).reshape(nz, nx)
    bgr = np.dstack([byte((gy + Y_OFF) / Y_STEP), byte((lz / LEAN_SPAN + 0.5) * 255), byte((lx / LEAN_SPAN + 0.5) * 255)])
    out = DATA / "images" / "roof_lean.png"
    cv2.imwrite(str(out), bgr)
    print(f"{out.relative_to(ROOT)}: {nx}x{nz}, {out.stat().st_size} bytes")


if __name__ == "__main__":
    main()
