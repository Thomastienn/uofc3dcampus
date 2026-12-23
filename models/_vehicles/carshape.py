"""Curved car bodies for build_vehicles.py: one half is lofted around the perimeter (front face, corner, side with
round wheel arches, rear corner, rear face), capped by a hood and a deck, with a raked greenhouse on top, then mirrored.

Frame (propkit): +X right, +Y back, +Z up, front -Y. Spec S (metres; "rows" run bottom to top, the same count everywhere):
    L        (y front, y rear); W half width; r tyre radius; axles (front, rear); R arch radius
    nose     [(x / W, y behind the front end)] plan of the front from the centre round the corner; tail the same at the rear
    front    [(z, inset)] rows of the front face, back of the rear face, side [(y, [(z, inset)])] rows along the side;
             inset = how far the row lies inside the plan outline
    fcells   [(nose cell from, to, row cell from, to, look)] lamps and grilles as cells of the front; rcells at the rear
    clad     look of the bottom row cell (black cladding, or the paint); cw how wide it runs round an arch; flare how proud
    doors    y of the door gaps (columns of the loft, so seams lie on it)
    cowl     how far the windscreen base bows forward at the centre; crown rise of the hood and deck to the centre
    cols     [(y at the belt, y at the roof, look up to the next column)] pillars and side glass, front to back
    roof     [(y, z)] centre line of the roof; drop how much lower its edge is; wr half width there
    rear     (v0, v1) the rear glass between belt 0 and roof 1; None: a painted or open back
"""

import math

import mathutils

import propshapes as ps
from carkit import PAINT, PANE as GLASS, TRIM, WELL

XF = (0.0, 0.5, 0.9, 1.0)               # across a screen and the roof, 1 = the pillar
ARC = (24, 47, 70, 90, 110, 133, 156)   # degrees of the arch columns; md takes two
ARC1 = (30, 60, 90, 120, 150)           # a "lean" kind, whose lettering needs the triangles


def lerp(a, b, t):
    return a + (b - a) * t


def mix(p, q, t):
    return tuple(lerp(a, b, t) for a, b in zip(p, q))


def at(table, y):
    """Value of [(y, value)] at y, held at the ends; value a number or a list of tuples."""
    if y <= table[0][0]:
        return table[0][1]
    for (a, p), (b, q) in zip(table, table[1:]):
        if y <= b:
            t = (y - a) / (b - a)
            return lerp(p, q, t) if isinstance(p, (int, float)) else [mix(u, v, t) for u, v in zip(p, q)]
    return table[-1][1]


class Car:
    """The lofted body of spec S; lod 1 (hi) or 0 (md). grid[i][j] = station i round the half outline, row j."""

    def __init__(self, B, S, lod=1):
        self.B, self.S, self.lod = B, S, lod
        self.paint = S.get("paint", PAINT)
        self.rows = range(len(S["front"])) if lod else S.get("md_rows", (0, 1, 3, 4))
        self.stations()

    # -------------------------------------------------------------- faces ----
    def quad(self, pts, look, facing):
        """A face of the right half and its mirror image; degenerate corners dropped."""
        pts = [p for k, p in enumerate(pts) if math.dist(p, pts[k - 1]) > 1e-4]
        if look and len(pts) > 2:
            ps.face(self.B, pts, look, facing)
            ps.face(self.B, [(-x, y, z) for x, y, z in pts], look, (-facing[0], facing[1], facing[2]))

    def sheet(self, rows, look, facing):
        """Quads between point rows of equal length; look a look or f(row k, column i)."""
        for k, (a, b) in enumerate(zip(rows, rows[1:])):
            for i in range(len(a) - 1):
                self.quad([a[i], a[i + 1], b[i + 1], b[i]], look(k, i) if callable(look) else look, facing)

    # ----------------------------------------------------------- outline ----
    def stations(self):
        S, W = self.S, self.S["W"]
        (y0, y1), R, cw = S["L"], S["R"], S.get("cw", 0.03)
        fit = lambda pts, room: min(1.0, (room - R - cw - 0.04) / pts[-1][1])        # corners end short of the arches
        kf, kr = fit(S["nose"], S["axles"][0] - y0), fit(S["tail"], y1 - S["axles"][1]) if len(S["axles"]) > 1 else 1.0
        nose = [(f * W, y0 + d * kf, "F", k) for k, (f, d) in enumerate(S["nose"])]
        tail = [(f * W, y1 - d * kr, "R", k) for k, (f, d) in enumerate(S["tail"])]
        if not self.lod:
            nose, tail = ([p[k] for k in S.get(key, (0, 2, 4, 5) if key == "md_nose" else (0, 3, 5))] for p, key in ((nose, "md_nose"), (tail, "md_tail")))
        ys = set(S["doors"]) if self.lod else set()
        for yc in S["axles"]:
            ys = {y for y in ys if abs(y - yc) > R + cw + 0.06}
            ys |= {yc + s * d for s in (-1, 1) for d in ((R, R + cw) if self.lod else (R,))}
            ys |= {yc - R * math.cos(math.radians(a)) for a in (ARC1 if self.lod and S.get("lean") else ARC if self.lod else ARC[1::4])}
        ya, yb = nose[-1][1], tail[-1][1]
        ys |= {y for y in (S["cols"][0][0], S["cols"][-1][0]) if ya + 0.03 < y < yb - 0.03 and all(abs(y - v) > 0.02 for v in ys)}
        assert ya < min(ys) and yb > max(ys), f"corner runs into the arch: {ya:.2f} {min(ys):.2f} {max(ys):.2f} {yb:.2f}"
        wide = [(ya, nose[-1][0]), (S["axles"][0], W), (S["axles"][-1], W), (yb, tail[-1][0])]
        plan = nose + [(at(wide, y), y, "S", 0) for y in sorted(ys)] + tail[::-1]
        self.plan, self.grid, self.norm = plan, [], []
        for i, (x, y, reg, k) in enumerate(plan):
            (ax, ay), (bx, by) = plan[max(i - 1, 0)][:2], plan[min(i + 1, len(plan) - 1)][:2]
            n = (by - ay, ax - bx) if 0 < i < len(plan) - 1 else (0, -1 if i == 0 else 1)
            n = [c / math.hypot(*n) for c in n]
            side = at(S["side"], y)
            if reg != "S":
                key, far, d = ("front", ya, y - y0) if reg == "F" else ("back", yb, y1 - y)
                t = d / abs(far - (y0 if reg == "F" else y1))
                t = t * t * (3 - 2 * t)
                side = [mix(p, q, t) for p, q in zip(S[key], at(S["side"], far))]
            rows = [list(p) for p in side]
            if reg == "S":
                self.arch(rows, y, R, cw)
            self.grid.append([(x - n[0] * d, y - n[1] * d, z) for z, d in (rows[j] for j in self.rows)])
            self.norm.append((n[0], n[1], 0.2))

    def arch(self, rows, y, R, cw):
        """Lift the rows over a wheel arch: row 0 on the arch, row 1 on the edge of its lip, the rest squeezed above."""
        S = self.S
        for yc in S["axles"]:
            u = abs(y - yc)
            if u < R + cw - 1e-6:
                if u < R - 1e-6:
                    rows[0][0] = S["r"] + math.sqrt(R * R - u * u)
                top = S["r"] + math.sqrt((R + cw) ** 2 - u * u)
                if top > rows[1][0]:
                    rows[1][0] = top
                rows[0][1] = rows[1][1] = -S.get("flare", 0.0)
                for j in range(2, len(rows)):
                    rows[j][0] = max(rows[j][0], rows[j - 1][0] + 0.012)

    def cell(self, i, j):
        """Look of the loft cell from station i to i + 1, rows self.rows[j] to the next."""
        S, a, b = self.S, self.plan[i], self.plan[i + 1]
        row = self.rows[j + 1] - 0.5                                # md merges rows: the upper one names the cell
        for reg, key in (("F", "fcells"), ("R", "rcells")):
            if a[2] == b[2] == reg:
                k = (a[3] + b[3]) / 2
                for i0, i1, j0, j1, look in S.get(key, ()):
                    if i0 < k < i1 and j0 < row < j1:
                        return look
        return S.get("clad", self.paint) if j == 0 else self.paint

    # -------------------------------------------------------------- body ----
    def body(self):
        S, g = self.S, self.grid
        for i in range(len(g) - 1):
            f = [p + q for p, q in zip(self.norm[i], self.norm[i + 1])]
            for j in range(len(self.rows) - 1):
                self.quad([g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]], self.cell(i, j), f)
        x, z = S["W"] - 0.16, min(p[0] for _, rows in S["side"] for p in rows) + 0.03
        self.quad([(0, g[0][0][1] + 0.1, z), (x, g[0][0][1] + 0.3, z), (x, g[-1][0][1] - 0.3, z), (0, g[-1][0][1] - 0.1, z)], TRIM, (0, 0, -1))
        for yc in S["axles"]:                                       # arch lip turned in, dark well behind the tyre
            arc = [g[i][0] for i, p in enumerate(self.plan) if p[2] == "S" and abs(p[1] - yc) < S["R"] + 1e-6]
            xw = S["W"] - 0.13
            back = [(xw, y, zz) for _, y, zz in arc]
            if self.lod:
                for p, q, u, v in zip(arc, arc[1:], back, back[1:]):
                    self.quad([p, q, v, u], WELL, (0, yc - p[1], -1))
            else:
                back = [(S["W"] - 0.03, y, zz) for _, y, zz in arc]
            for q in range(1, len(back) - 1):
                self.quad([back[0], back[q], back[q + 1]], WELL, (1, 0, 0))

    def edge(self, y, inset=0.0):
        """Point of the top row at y, moved inboard."""
        pts = [g[-1] for g, p in zip(self.grid, self.plan)]
        k = self.first
        x, z = at([(p[1], p[0]) for p in pts[k:]], y), at([(p[1], p[2]) for p in pts[k:]], y)
        return (x - inset, y, z)

    first = 0                                                       # station from which the top row runs along the side

    def cap(self, front, y, bow, crown, look=None, cols=(0.0, 0.36, 0.72), fs=(0.34, 0.7), bulge=0.0):
        """Hood (front) or deck: the top row from the end to y, closed by the screen base curve; returns that curve."""
        base = self.edge(y, 0.02 * self.lod)
        s = -1 if front else 1
        curve = [(base[0] * f, y + s * bow * (1 - f * f), base[2] + crown * 0.8 * (1 - f * f)) for f in XF]
        top = [g[-1] for g in self.grid]
        ring = [p for p in (top if front else top[::-1]) if (y - p[1]) * -s > -1e-6]
        ring += [self.edge(y)] if abs(ring[-1][1] - y) > 1e-4 else []
        end = sorted((p[0], p[1]) for p in ring)                    # keep the screen base inside a blunt end
        curve = [(p[0], s * min(s * p[1], s * at(end, p[0]) - 0.015), p[2]) if p[0] < base[0] - 1e-6 else p for p in curve]
        rim, inner = ring + curve[::-1], []
        rim = [p for k, p in enumerate(rim) if k == 0 or math.dist(p[:2], rim[k - 1][:2]) > 1e-3]
        line = sorted((p[0], p[1], p[2]) for p in ring if p[0] < ring[0][0] + 0.9 * base[0])
        for f in cols if self.lod else (0.0,):
            x = f * base[0]
            a = next((mix(p, q, (x - p[0]) / (q[0] - p[0])) for p, q in zip(line, line[1:]) if p[0] <= x <= q[0] and q[0] > p[0]), line[0])
            b = next(mix(p, q, (x - p[0]) / (q[0] - p[0])) for p, q in zip(curve, curve[1:]) if p[0] <= x <= q[0])
            for t in fs if self.lod else (0.5,):
                p = mix(a, b, t)
                lift = crown * 0.9 * (1 - f * f) * 4 * t * (1 - t) * 0.6 + bulge * (0.2 < f < 0.5)
                inner.append((p[0], p[1], p[2] + lift))
        mid = [p for p in inner if p[0] < 1e-6]                     # points on the centre line belong to the rim
        inner = [p for p in inner if p[0] >= 1e-6]
        rim += sorted(mid, key=lambda p: s * p[1])
        pts = rim + inner
        n = len(rim)
        flat = [mathutils.Vector((p[0], p[1])) for p in pts]
        out = mathutils.geometry.delaunay_2d_cdt(flat, [(k, (k + 1) % n) for k in range(n)], [], 1, 1e-6)
        assert len(out[0]) == len(pts), f"the cap outline crosses itself: {[(round(p[0], 3), round(p[1], 3)) for p in pts]}"
        for f in out[2]:
            self.quad([pts[out[3][v][0]] for v in f], look or self.paint, (0, 0, 1))
        return curve

    # -------------------------------------------------------- greenhouse ----
    def cabin(self):
        """Hood, deck, belt ledge, side glass and pillars, screens and roof."""
        S, lod = self.S, self.lod
        cols, wr, drop = S["cols"], S["wr"], S.get("drop", 0.05)
        if not lod:
            cols = [cols[k] for k in S["md_cols"]] if "md_cols" in S else cols
        self.first = max(k for k, p in enumerate(self.plan) if p[2] == "F")
        ya, yb = cols[0][0], cols[-1][0]
        front = self.cap(True, ya, S.get("cowl", 0.14), S.get("crown", 0.05), bulge=S.get("bulge", 0.0))
        back = S["deck"](self) if "deck" in S else self.cap(False, yb, S.get("stern", 0.05), S.get("rcrown", 0.03), fs=(0.5,), cols=(0.0, 0.5))
        side = [self.edge(ya)] + [g[-1] for g in self.grid[self.first:] if ya + 1e-4 < g[-1][1] < yb - 1e-4] + [self.edge(yb)]
        gap = 0.02 * lod
        for p, q in zip(side, side[1:]):                            # ledge from the body edge in under the glass; md only where the glass base cuts the rear corner
            if not lod and q[1] < cols[-2][0]:
                continue
            self.quad([p, q, (q[0] - 0.14, q[1], q[2] - 0.004), (p[0] - 0.14, p[1], p[2] - 0.004)], self.paint, (0.3, 0, 1))
        n, span = len(cols) - 1, cols[-1][1] - cols[0][1]
        taper = S.get("taper", (0.95, 0.94))
        ring = []                                                   # per column: belt, waist, glass top, rail
        for yl, yh, _ in cols:
            u = (yh - cols[0][1]) / span
            w = wr * (lerp(taper[0], 1, min(1, u / 0.35)) if u < 0.5 else lerp(1, taper[1], max(0, (u - 0.5) / 0.5)))
            p, q = self.edge(yl, gap), (w, yh, at(S["roof"], yh) - drop)
            vs = S.get("vs", (0.0, 0.5, 0.86, 1.0)) if lod else S.get("md_vs", (0.0, 1.0))
            ring.append([(lerp(p[0], q[0], v) + S.get("barrel", 0.05) * v * (1 - v) * 2, lerp(p[1], q[1], v), lerp(p[2], q[2], v)) for v in vs])
        lines = [list(r) for r in zip(*ring)]
        rail = len(lines) - 2 if len(lines) > 2 else 9
        self.vs = vs
        self.sheet(lines, lambda k, i: self.paint if k == rail or cols[i][2] is PAINT else cols[i][2], (1, 0, 0.3))
        self.sides = lines
        xf = XF if lod else (0.0, 1.0)
        def across(j, v_y):
            """Roof line over column j: centre to rail."""
            p = ring[j][-1]
            return [(p[0] * f, p[1] + v_y * (1 - f * f), p[2] + drop * (1 - f ** 3)) for f in xf]
        bow = [lerp(-S.get("brow", 0.10), S.get("rbrow", 0.05), j / n) for j in range(n + 1)]
        over = [across(j, bow[j]) for j in range(n + 1)]
        self.sheet(over, S.get("roof_look") or self.paint, (0, 0, 1))
        pick = (lambda c: c) if lod else (lambda c: [c[0], c[-1]])
        self.screen(pick(front), over[0], -1, S.get("screen", (0.0, 1.0)), ring[0])
        if S.get("rear", 1):
            self.screen(pick(back), over[-1], 1, S.get("rear", (0.12, 0.9)), ring[-1])
        self.over = over
        return self

    def screen(self, low, high, s, glass, post):
        """Windscreen (s -1) or rear glass from its base curve to the roof edge, inside painted pillars."""
        v0, v1 = glass
        vs = sorted({0.0, v0, (v0 + v1) / 2, v1, 1.0} if self.lod else {0.0, v1 if v1 < 0.8 else 1.0, 1.0})
        puff = self.S.get("puff", 0.03)
        rows = [[(p[0], p[1] + s * puff * 4 * v * (1 - v), p[2] + puff * 2 * v * (1 - v)) for p in (mix(a, b, v) for a, b in zip(low, high))] for v in vs]
        for v, row in zip(vs, rows):                                # the edge runs up the pillar's own polyline
            p = at([(u, [q]) for u, q in zip(self.vs, post)], v)[0]
            row[-2:] = [(row[-2][0] + (p[0] - row[-1][0]) * 0.9, *row[-2][1:]), p] if self.lod else [row[-2], p]
        last = len(low) - 2 if self.lod else 9
        def look(k, i):
            m = (vs[k] + vs[k + 1]) / 2
            return GLASS if v0 < m < v1 and i < last or not self.lod else self.paint
        self.sheet(rows, look, (0, s, 0.4))
        if s > 0:
            self.glass = rows

    # ----------------------------------------------------- points on it ----
    def side_x(self, y, z):
        """x of the right body side at (y, z), read off the drawn loft."""
        g = [(p[2], row) for p, row in zip(self.plan, self.grid)]
        for (ra, a), (rb, b) in zip(g, g[1:]):
            if "S" in (ra, rb) and min(a[1][1], b[1][1]) <= y <= max(a[1][1], b[1][1]):
                t = (y - a[1][1]) / (b[1][1] - a[1][1])
                row = [mix(p, q, t) for p, q in zip(a, b)]
                return at([(p[2], p[0]) for p in row], z)
        return self.S["W"]

    def end_y(self, x, z, front=True):
        """y of the front or rear face at (|x|, z)."""
        reg = "F" if front else "R"
        g = [row for p, row in zip(self.plan, self.grid) if p[2] == reg]
        lines = [at([(p[2], p[1]) for p in row], z) for row in g], [at([(p[2], p[0]) for p in row], z) for row in g]
        return at(sorted(zip(lines[1], lines[0])), abs(x))
