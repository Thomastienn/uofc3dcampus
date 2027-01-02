"""The bands of pale and dark slabs in campus's squares, slab row by slab row -> data/paving_bands.json (viewer/src/life/nature/ground/bands.ts).

Reads data/bands_manual.json (where there are bands) and the City's aerial of Sep 2026 (scripts/count_parked.py: 9 cm a pixel; free to view,
not to redistribute, so tiles stay in gitignored data/ref). The bands lie in columns some 8 m wide, each with its own run, in rows of ROW.

A pixel is dark against the palest slabs within REACH of it along the walk in the same light, so a building's shade does not count. The seams
between columns are where the rows of both sides differ most, about WIDE apart. A row under a tree, a car or a roof is not seen: "guessed"
says which, and they go on as RUN does, a run measured south of the library.
Usage: python3 scripts/trace_bands.py
"""
import json
import math
import warnings
from datetime import date

import numpy as np
from scipy import ndimage as nd

from count_parked import mosaic, pixel
from fetch_satellite import DATA, to_latlon

ROW = 0.3  # m: the edges of the bands fall on this step, and on no other
STEP, CELL = 0.05, 0.25  # m a sample across and along the bands
REACH = 2.2  # m
WIDE, NARROWEST, WIDEST = 8.3, 6.6, 10.0  # m, a column
SHADE = 95  # a pixel darker than this lies in the shade of a building
DARK = 0.28  # how much darker a dark slab is than a pale one (log)
THICKEST = 9  # rows, a dark band
RUN = [5, 3, 6, 5, 3, 4, 6, 4, 1, 2, 4, 5, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3]  # rows: dark, pale, dark, ...


def sample(photo, turn, box):
    """Distances along (a) and across (b) the bands, and the photo's colours there."""
    image, x0, y0 = photo
    a, b = np.meshgrid(np.arange(box[0], box[1], STEP) + STEP / 2, np.arange(box[2], box[3], STEP) + STEP / 2)
    cos, sin = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    lat, lon = to_latlon(cos * a + sin * b, -sin * a + cos * b)
    lat0, lon0 = float(lat.flat[0]), float(lon.flat[0])  # so small a place is flat: Web Mercator from its first point
    px, py = pixel(lat0, lon0)
    dx, dy = pixel(lat0, lon0 + 0.001)[0] - px, pixel(lat0 + 0.001, lon0)[1] - py
    at = [py + (lat - lat0) / 0.001 * dy - y0, px + (lon - lon0) / 0.001 * dx - x0]
    return a, b, np.stack([nd.map_coordinates(image[..., k], at, order=1) for k in range(3)], -1)


def darkness(a, b, colour, off):
    """How dark the paving is, 0 pale to 1 dark slab, nan where none is seen: a row each STEP, a column each CELL. And which of it lies in the sun."""
    seen = np.ones(a.shape, bool)
    for p, q, p2, q2, r in off:
        dx, dy = p2 - p, q2 - q
        t = np.clip(((a - p) * dx + (b - q) * dy) / max(dx * dx + dy * dy, 1e-4), 0, 1)
        seen &= np.hypot(a - p - t * dx, b - q - t * dy) >= r
    red, green, blue = np.moveaxis(colour, -1, 0)
    light = colour.mean(2)
    seen &= (green < 1.17 * blue) & (red < np.where(light > SHADE, 1.25, 1.7) * green) & (light > 9) & (light < 235)
    q, n = round(CELL / STEP), a.shape[1] // round(CELL / STEP)
    cells = lambda v: v[:, :n * q].reshape(len(v), n, q)
    log = np.nanmedian(cells(np.where(seen, np.log(light + 4), np.nan)), 2)
    log[cells(seen).mean(2) < 0.5] = np.nan
    pale, k, sun = np.full(log.shape, np.nan), int(REACH / STEP), log > math.log(SHADE)
    for same in (sun, ~sun):
        v = np.where(same, log, np.nan)
        for i in range(len(v)):
            pale[i] = np.where(np.isfinite(v[i]), np.nanpercentile(v[max(0, i - k):i + k + 1], 85, axis=0), pale[i])
    drop = pale - log
    return np.where(drop < 0.62, np.clip(drop / DARK, 0, 1), np.nan), np.where(np.isfinite(log), sun, np.nan)  # darker yet: no slab


def seams(dark, sun):
    """Where one column of bands ends and the next begins, as cells along them. The edge of a shadow is none: both sides in one light count alone."""
    n, w = dark.shape[1], int(1.5 / CELL)
    differ = np.zeros(n)
    for i in range(w, n - w):
        gap = np.abs(np.nanmean(dark[:, i - w:i], 1) - np.nanmean(dark[:, i:i + w], 1))
        gap = gap[np.isfinite(gap) & (np.abs(np.nanmean(sun[:, i - w:i], 1) - np.nanmean(sun[:, i:i + w], 1)) < 0.5)]
        differ[i] = gap.mean() * min(1, len(gap) * STEP / 6) if len(gap) * STEP > 1.5 else 0
    if n * CELL < NARROWEST or not differ.any():
        return []
    beside = np.pad(differ, w, mode="edge")
    differ = differ - (beside[:-2 * w] + beside[2 * w:]) / 2  # a seam stands out from what is w to its left and right; a lawn's edge does not
    near, far = int(NARROWEST / CELL), int(WIDEST / CELL)
    best, before = np.full(n, -np.inf), np.full(n, -1)
    for i in range(n):  # the best chain of seams that ends here
        ways = [(differ[i], -1)] if i < far else []
        ways += [(best[j] + differ[i] - 0.03 * ((i - j) * CELL - WIDE) ** 2, j) for j in range(max(0, i - far), i - near + 1)]
        best[i], before[i] = max(ways, default=(-np.inf, -1))
    i, out = int(max(range(max(0, n - far), n), key=lambda j: best[j])), []
    while i >= 0:
        out.append(i)
        i = int(before[i])
    return out[::-1]


def runs(rows):
    """[0, 0, 1, ...] -> how long each run is, a pale one first, as digits to base 36."""
    out, now, n = [], 0, 0
    for v in [*rows, None]:
        if v == now and n < 35:
            n += 1
        else:
            out += ["0123456789abcdefghijklmnopqrstuvwxyz"[n]] + (["0"] if v == now else [])
            now, n = v, 1
    return "".join(out)


def column(dark, number):
    """A column's rows (1 dark) and which of them are guessed, [first, last]. dark: a row of the paving each line, nan unseen."""
    thick, n = nd.label(np.nan_to_num(dark) > 0.5)
    for i in range(1, n + 1):
        if (thick == i).sum() > THICKEST:  # the shade of a tree, a bed: no band
            dark[thick == i] = np.nan
    made = [1 - i % 2 for i, w in enumerate(RUN) for _ in range(w)]
    rows, guessed, i = [int(v > 0.5) for v in dark], [], 0
    while i < len(dark):
        j = i
        while j < len(dark) and np.isnan(dark[j]):
            j += 1
        if j - i > 2:
            rows[i:j] = [made[(k + 17 * number) % len(made)] for k in range(i, j)]
            guessed.append([i, j - 1])
        elif j > i:  # a row or two behind a lamp or a person: as the one before
            rows[i:j] = [rows[i - 1] if i else rows[j] if j < len(rows) else 0] * (j - i)
        i = j + 1
    return rows, guessed


def area(photo, court, box, number):
    """One box of a court, traced."""
    a, b, colour = sample(photo, court["turn"], box)
    dark, sun = darkness(a, b, colour, court["off"])
    cut = seams(dark, sun)
    strips = [dark[:, i:j] for i, j in zip([0, *cut], [*cut, dark.shape[1]])]
    lines = np.stack([np.where(np.isfinite(s).sum(1) >= min(4, s.shape[1]), np.nanmean(s, 1), np.nan) for s in strips], 1)
    k = round(ROW / STEP)
    binned = lambda skip: np.stack([np.nanmean(lines[i:i + k], 0) for i in range(skip, len(lines) - k + 1, k)])
    skip = min(range(k), key=lambda s: np.nanmean(np.minimum(binned(s), 1 - binned(s))))  # where the rows are plainly one or the other
    out = [column(rows, 40 * number + i) for i, rows in enumerate(binned(skip).T)]
    return {"box": box, "seams": [round(box[0] + i * CELL, 2) for i in cut], "start": round(box[2] + skip * STEP, 2),
            "rows": len(out[0][0]), "columns": [runs(r) for r, _ in out], "guessed": [g for _, g in out]}


def main():
    warnings.simplefilter("ignore", RuntimeWarning)  # a mean of nothing seen is nan, as meant
    courts = json.loads((DATA / "bands_manual.json").read_text())["courts"]
    corners = [to_latlon(math.cos(t) * a + math.sin(t) * b, -math.sin(t) * a + math.cos(t) * b)
               for c in courts for t in [math.radians(c["turn"])] for a0, a1, b0, b1 in c["on"] for a in (a0, a1) for b in (b0, b1)]
    lat, lon = zip(*corners)
    image, x0, y0 = mosaic("2026", {"minlat": min(lat), "maxlat": max(lat), "minlon": min(lon), "maxlon": max(lon)})
    photo = np.asarray(image, np.float32), x0, y0
    made = [{"turn": c["turn"], "off": c["off"], "areas": [area(photo, c, box, 10 * i + j) for j, box in enumerate(c["on"])]} for i, c in enumerate(courts)]
    areas = [a for c in made for a in c["areas"]]
    doc = {"source": "City of Calgary aerial (EagleView Pictometry), 16-18 September 2026", "read": date.today().isoformat(),
           "note": "scripts/trace_bands.py. Per area: seams between its columns (m along the bands), start of the first row (m across them), per column how many rows are "
                   "pale, dark, pale, ... (base 36), and its guessed rows, those no one sees from above.", "row": ROW, "courts": made}
    (DATA / "paving_bands.json").write_text(json.dumps(doc, separators=(",", ":")) + "\n")
    rows, unseen = sum(a["rows"] * len(a["columns"]) for a in areas), sum(j - i + 1 for a in areas for g in a["guessed"] for i, j in g)
    print(f"wrote data/paving_bands.json: {len(areas)} areas, {sum(len(a['columns']) for a in areas)} columns, {rows} rows, {unseen} of them guessed")


if __name__ == "__main__":
    main()
