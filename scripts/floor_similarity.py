"""Floor-vs-floor wall geometry similarity, one building at a time -> docs/research/floor-similarity.md.

Usage: python3 scripts/floor_similarity.py OUT_DIR DIL BUILDING...
  DIL = wall dilation in 1 m cells (0 = main result, 1 = +-1 m tolerance sensitivity run).
Walls per floor = what the viewer walls (viewer/src/campus/building.ts bakeBuilding):
  vector pages: edges of every non-corridor space polygon + floor_outline rings
  raster pages: Floor.walls (traced segments)
World frame = data/layout.json per floor: world = origin + R(rot) * pt * mpp.
Appends rows to OUT_DIR/buildings_d{DIL}.csv and OUT_DIR/floors_d{DIL}.csv.
"""
import csv, gc, json, math, sys
from pathlib import Path

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view as swv

CELL = 1.0  # m
WIN = 15  # cells = 15 m window
SH = 3  # cells = +-3 m local shift search
ALIGN = 5  # cells = +-5 m alignment check (adjacent floors only)
PAD = WIN + SH + ALIGN + 2
MIN_WALL = 0.05  # window with fewer wall cells = featureless
DEDUP = 2.0  # m grid to thin sample points
MAX_SAMPLES = 200
TS = (0.5, 0.6, 0.7)


def flatten(cmds):
    rs, cur = [], []
    for c in cmds:
        if c[0] == "M":
            if len(cur) > 1: rs.append(cur)
            cur = [(c[1], c[2])]
        elif c[0] == "L":
            cur.append((c[1], c[2]))
        elif c[0] == "C":
            x0, y0 = cur[-1] if cur else (c[1], c[2])
            for i in range(1, 7):
                t = i / 6; u = 1 - t
                a, b, d, e = u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3
                cur.append((a * x0 + b * c[1] + d * c[3] + e * c[5], a * y0 + b * c[2] + d * c[4] + e * c[6]))
        elif c[0] == "Z" and len(cur) > 1:
            cur.append(cur[0]); rs.append(cur); cur = [cur[0]]
    if len(cur) > 1: rs.append(cur)
    return rs


def floor_segments(f):
    if f.get("walls"):
        return [(a[0], a[1], b[0], b[1]) for a, b in f["walls"]], "raster"
    segs = []
    for s in f["spaces"]:
        p = s["polygon"]
        if len(p) > 2 and s["kind"] != "corridor":
            q = p + [p[0]]
            segs += [(*q[i], *q[i + 1]) for i in range(len(q) - 1)]
    ids = {sid for ft in f["features"] if ft["kind"] == "floor_outline" for sid in ft["shapeIds"]}
    for p in f["primitives"]:
        if p["id"] in ids and p["kind"] == "path":
            for r in flatten(p["commands"]):
                segs += [(*r[i], *r[i + 1]) for i in range(len(r) - 1)]
    return segs, "vector"


def to_world(x, segs):
    a = np.asarray(segs, np.float64).reshape(-1, 2, 2)
    c, s = math.cos(x.get("rot", 0)), math.sin(x.get("rot", 0))
    return np.asarray(x["origin"]) + (a @ np.array([[c, -s], [s, c]]).T) * x["mpp"]


def rasterize(w, x0, y0, H, W, dil):
    g = np.zeros((H, W), bool)
    for (ax, ay), (bx, by) in w:
        t = np.linspace(0, 1, int(math.hypot(bx - ax, by - ay) / (CELL / 3)) + 2)
        g[((ay + (by - ay) * t - y0) / CELL).astype(int), ((ax + (bx - ax) * t - x0) / CELL).astype(int)] = True
    for _ in range(dil):  # 3x3 dilation
        h = g.copy()
        h[1:] |= g[:-1]; h[:-1] |= g[1:]
        g = h.copy()
        g[:, 1:] |= h[:, :-1]; g[:, :-1] |= h[:, 1:]
    return g


def iou(a, b):
    u = np.logical_or(a, b).sum()
    return np.logical_and(a, b).sum() / u if u else 0.0


def analyse(b, data, lay, dil):
    bfile = json.loads((data / f"{b}.json").read_text())
    floors, src = [], set()
    for f in sorted(bfile["floors"], key=lambda f: f["order"]):
        if f["id"] not in lay["floors"]:
            continue
        segs, s = floor_segments(f)
        src.add(s)
        floors.append((f["id"], len(segs), to_world(lay["floors"][f["id"]], segs) if segs else None))
    del bfile; gc.collect()
    live = [(fid, w) for fid, n, w in floors if n >= 20]
    row = {"building": b, "floors_total": len(floors), "floors_used": len(live), "src": "+".join(sorted(src)),
           "layout_residual_m": lay.get("residualM"), "skipped": " ".join(f"{fid}({n})" for fid, n, _ in floors if n < 20)}
    if len(live) < 2:
        return row, []
    allw = np.concatenate([w.reshape(-1, 2) for _, w in live])
    x0, y0 = allw.min(0) - PAD * CELL
    W, H = (np.ceil((allw.max(0) - allw.min(0)) / CELL) + 2 * PAD).astype(int)
    D = np.stack([rasterize(w, x0, y0, H, W, dil) for _, w in live])
    ids = [fid for fid, _ in live]
    del live, floors, allw; gc.collect()
    n = len(ids)
    gl = np.zeros((n, n))
    for i in range(n):
        for j in range(i + 1, n):
            gl[i, j] = gl[j, i] = iou(D[i], D[j])
    mis = []  # adjacent floors whose best shift beats zero shift clearly
    for i in range(n - 1):
        best, bs = gl[i, i + 1], 0.0
        for dy in range(-ALIGN, ALIGN + 1):
            for dx in range(-ALIGN, ALIGN + 1):
                v = iou(D[i, PAD:-PAD, PAD:-PAD], D[i + 1, PAD + dy:H - PAD + dy, PAD + dx:W - PAD + dx])
                if v > best: best, bs = v, math.hypot(dy, dx) * CELL
        if best - gl[i, i + 1] > 0.1 and bs >= 1.5:
            mis.append(f"{ids[i]}/{ids[i + 1]}:{gl[i, i + 1]:.2f}->{best:.2f}@{bs:.1f}m")
    graph = json.loads((data / "graph" / f"{b}.json").read_text())
    pts = {fid: set() for fid in ids}
    for nd in graph["nodes"]:
        if nd["kind"] in ("corridor", "space") and nd["floorId"] in pts:
            pts[nd["floorId"]].add((round(nd["point"][0] / DEDUP), round(nd["point"][1] / DEDUP)))
    del graph; gc.collect()
    rng = np.random.default_rng(0)
    h = WIN // 2
    floor_rows, loc = [], []  # loc: (floor, featureless, same[n], near[n])
    for i, fid in enumerate(ids):
        p = sorted(pts[fid])
        if len(p) > MAX_SAMPLES:
            p = [p[k] for k in rng.choice(len(p), MAX_SAMPLES, replace=False)]
        mine = []
        for gx, gy in p:
            r0 = int((gy * DEDUP - y0) / CELL) - h
            c0 = int((gx * DEDUP - x0) / CELL) - h
            if not (SH <= r0 < H - WIN - SH and SH <= c0 < W - WIN - SH):
                continue
            win = D[i, r0:r0 + WIN, c0:c0 + WIN]
            a = int(win.sum())
            if a < MIN_WALL * WIN * WIN:
                mine.append((True, None, None, None)); continue
            region = D[:, r0 - SH:r0 + WIN + SH, c0 - SH:c0 + WIN + SH]
            v = swv(region, (WIN, WIN), axis=(1, 2))  # (n, 2SH+1, 2SH+1, WIN, WIN)
            inter = (v & win).sum((-1, -2))
            ious = inter / np.maximum(a + v.sum((-1, -2)) - inter, 1)
            same, near = ious[:, SH, SH].copy(), ious.max((1, 2))
            self1 = float(np.mean([ious[i, SH + dy, SH + dx] for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))]))
            same[i] = near[i] = -1
            mine.append((False, same, near, self1))
        feat = [m for m in mine if not m[0]]
        fr = {"building": b, "floor": fid, "samples": len(mine), "featureless": len(mine) - len(feat)}
        for t in TS:
            fr[f"uniq_same_t{t}"] = round(100 * np.mean([m[1].max() < t for m in feat]), 1) if feat else ""
            fr[f"uniq_near_t{t}"] = round(100 * np.mean([m[2].max() < t for m in feat]), 1) if feat else ""
        fr["uniq_noise"] = round(100 * np.mean([m[2].max() < m[3] for m in feat]), 1) if feat else ""
        floor_rows.append(fr)
        loc += [(i, *m) for m in mine]
    feat = [l for l in loc if not l[1]]
    iu = np.triu_indices(n, 1); k = int(np.argmax(gl[iu]))
    row.update(mean_iou=round(float(gl[iu].mean()), 3), max_pair=f"{ids[iu[0][k]]}/{ids[iu[1][k]]}",
               max_pair_iou=round(float(gl[iu][k]), 3), misaligned=" ".join(mis),
               samples=len(loc), featureless=len(loc) - len(feat))
    for t in TS:
        row[f"uniq_same_t{t}"] = round(100 * np.mean([l[2].max() < t for l in feat]), 1) if feat else ""
        row[f"uniq_near_t{t}"] = round(100 * np.mean([l[3].max() < t for l in feat]), 1) if feat else ""
    row["uniq_noise"] = round(100 * np.mean([l[3].max() < l[4] for l in feat]), 1) if feat else ""
    row["med_other_iou"] = round(float(np.median([l[3].max() for l in feat])), 3) if feat else ""
    row["med_self1m_iou"] = round(float(np.median([l[4] for l in feat])), 3) if feat else ""
    cnt = np.zeros((n, n)); tot = np.zeros(n)
    for l in feat:
        tot[l[0]] += 1; cnt[l[0]] += l[3] >= 0.6
    frac = cnt / np.maximum(tot[:, None], 1)
    i, j = np.unravel_index(frac.argmax(), frac.shape)
    row.update(local_pair=f"{ids[i]}->{ids[j]}", local_pair_frac=round(float(frac[i, j]), 3))
    return row, floor_rows


def append(path, rows):
    if not rows: return
    new = not path.exists()
    with path.open("a", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        if new: w.writeheader()
        w.writerows(rows)


def main():
    data = Path(__file__).resolve().parent.parent / "data"
    out, dil, todo = Path(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
    layout = json.loads((data / "layout.json").read_text())["buildings"]
    for b in todo:
        row, frows = analyse(b, data, layout[b], dil)
        # fixed column set so header stays valid for buildings with <2 floors
        cols = ["building", "floors_total", "floors_used", "src", "layout_residual_m", "skipped", "mean_iou", "max_pair",
                "max_pair_iou", "misaligned", "samples", "featureless"] + [f"uniq_{m}_t{t}" for t in TS for m in ("same", "near")] + ["uniq_noise", "med_other_iou", "med_self1m_iou", "local_pair", "local_pair_frac"]
        append(out / f"buildings_d{dil}.csv", [{c: row.get(c, "") for c in cols}])
        append(out / f"floors_d{dil}.csv", frows)
        print(b, row["floors_used"], row.get("samples"), file=sys.stderr, flush=True)
        del row, frows; gc.collect()


if __name__ == "__main__":
    main()
