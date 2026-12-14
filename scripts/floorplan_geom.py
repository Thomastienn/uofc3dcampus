"""Path, colour and polygon helpers for parse_floorplans.py."""


def rnd(v, n=3):
    return round(v, n) + 0.0  # + 0.0 turns -0.0 into 0.0


def col(c):
    return None if c is None else [rnd(v, 5) for v in c]


def same(c, ref, tol=0.002):
    return c is not None and all(abs(a - b) <= tol for a, b in zip(c, ref))


def to_rgb(c):
    if len(c) == 1:
        return [c[0]] * 3
    if len(c) == 4:  # CMYK, naive conversion
        return [(1 - v) * (1 - c[3]) for v in c[:3]]
    return list(c)


# ---------- geometry ----------

def items_to_commands(items, close):
    """PyMuPDF drawing items -> absolute SVG-like commands."""
    cmds, cur = [], None

    def move(p):
        nonlocal cur
        if cur is None or abs(cur[0] - p[0]) > 1e-6 or abs(cur[1] - p[1]) > 1e-6:
            cmds.append(["M", rnd(p[0]), rnd(p[1])])
        cur = (p[0], p[1])

    for it in items:
        op = it[0]
        if op == "l":
            move(it[1])
            cmds.append(["L", rnd(it[2][0]), rnd(it[2][1])])
            cur = (it[2][0], it[2][1])
        elif op == "c":
            move(it[1])
            cmds.append(["C", *(rnd(v) for p in it[2:5] for v in (p[0], p[1]))])
            cur = (it[4][0], it[4][1])
        elif op in ("re", "qu"):
            if op == "re":
                r = it[1]
                pts = [r.tl, r.tr, r.br, r.bl]
                if it[2] == 1:  # anticlockwise in PDF space; keep winding for nonzero fills
                    pts = [r.tl, r.bl, r.br, r.tr]
            else:
                q = it[1]
                pts = [q.ul, q.ur, q.lr, q.ll]
            cmds.append(["M", rnd(pts[0].x), rnd(pts[0].y)])
            cmds += [["L", rnd(p.x), rnd(p.y)] for p in pts[1:]]
            cmds.append(["Z"])
            cur = None
    if close and cmds and cmds[-1] != ["Z"]:
        cmds.append(["Z"])
    return cmds


def flatten(cmds, steps=8):
    """Commands -> list of point rings (curves sampled)."""
    rings, ring = [], []
    for c in cmds:
        if c[0] == "M":
            if len(ring) > 2:
                rings.append(ring)
            ring = [(c[1], c[2])]
        elif c[0] == "L":
            ring.append((c[1], c[2]))
        elif c[0] == "C" and ring:
            (x0, y0), (x1, y1, x2, y2, x3, y3) = ring[-1], c[1:]
            for i in range(1, steps + 1):
                t = i / steps
                u = 1 - t
                ring.append((u**3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t**3 * x3,
                             u**3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t**3 * y3))
    if len(ring) > 2:
        rings.append(ring)
    return rings


def area_centroid(poly):
    a = cx = cy = 0.0
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        k = x0 * y1 - x1 * y0
        a += k
        cx += (x0 + x1) * k
        cy += (y0 + y1) * k
    if abs(a) < 1e-9:
        xs, ys = zip(*poly)
        return 0.0, (sum(xs) / len(xs), sum(ys) / len(ys))
    return abs(a) / 2, (cx / (3 * a), cy / (3 * a))


def inside(pt, poly):
    x, y = pt
    hit = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
            hit = not hit
    return hit


def bbox_contains(outer, inner, tol=1.0):
    return (inner[0] >= outer[0] - tol and inner[1] >= outer[1] - tol
            and inner[2] <= outer[2] + tol and inner[3] <= outer[3] + tol)


def bbox_overlap(a, b, pad=0.0):
    return a[0] - pad < b[2] and b[0] - pad < a[2] and a[1] - pad < b[3] and b[1] - pad < a[3]


def center(b):
    return ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
