"""Where the buildings stand relative to each other, from the plans alone (scripts/build_layout.py calls solve()).

Pages have no georeference, but all are north-up and drawn from the same base map, so a
neighbour building drawn on page A is the same polygon as B's own footprint on B's pages.
Unknowns: per page an origin O_p (m), per building the world centre W_B of its footprint.
  own footprint on page p:   O_p + centre(fp) * mpp_p = W_B
  neighbour N on page p:     O_p + centre(nb) * mpp_p = W_N
Bboxes whose size in metres is >15% off the building's median footprint are rejected (other
polygon, roof floor zoomed to the map frame, bad scale bar). Pages without a usable footprint
get a weak anchor: floor outline centre ~ W_B, full weight for the ground floor of a building
with no footprint on any page. Least squares, drop observations >10 m, repeat.
Floors of one building are also tied by their stairs, which keep their number up the building
(201X -> 301X):  O_p + stair_p * mpp_p = O_q + stair_q * mpp_q  for the next floor q with stairs,
used only when 2+ stairs agree on the shift (a floor whose footprint is missing or wrong); the
matched stairs share one vote per floor pair, so they never outvote a footprint.
Then floors are stood on the elevators they share (on_cars): a car is the same box on every floor, while a stair's centre
moves with how much of it a floor draws, and a footprint's with the walls that floor has.
Floors none of these can place, or all place wrong, get a hand-set shift to another floor in
data/layout_manual.json ({floor: {to, shift: [dx, dy] m, why}}: O_floor - O_to = shift), set
after the solve: no other floor moves for them.
"""

import numpy as np

TOL = 0.15  # max relative size difference per axis
MAX_RES = 10.0  # m, drop worse observations
STAIR_AGREE = 3.0  # m, stairs matched between two floors must give the same shift within this
CAR_SAME = 0.2  # m, a car drawn in another size than on the next floor, or off by another shift than the others, tells nothing
CAR_OFF = 0.3  # m, floors whose cars are closer than this stay as solved
WEAK = 0.01  # weight of the floor-outline anchor


def centre(bb):
    return np.array([(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2])


def size(bb, s):
    return np.array([bb[2] - bb[0], bb[3] - bb[1]]) * s


def solve(blds, tol=TOL, max_res=MAX_RES, manual=None):
    """Relative placement. Returns (centre, origin, comp, resid, nobs, ref_size, dropped)."""
    alias = {i: b for b, d in blds.items() for i in d["ids"]}
    ok = lambda sz, r: bool(np.all(np.abs(sz - r) <= tol * r))
    # reference size: median own footprint, else median of how others draw it
    ref = {b: np.median([size(f["fp"], f["mpp"]) for f in d["floors"] if f["fp"] and f["mpp"]], axis=0)
           for b, d in blds.items() if any(f["fp"] and f["mpp"] for f in d["floors"])}
    views = {}
    for b, d in blds.items():
        for f in d["floors"]:
            for r, bb in f["nbs"] if f["mpp"] else []:
                views.setdefault(alias.get(r), []).append(size(bb, f["mpp"]))
    ref.update({n: np.median(v, axis=0) for n, v in views.items() if n and n not in ref})

    pages = [(b, f) for b, d in blds.items() for f in d["floors"] if f["mpp"]]
    # no footprint on any page: the ground floor's outline is the footprint, else stair ties drag it
    ground = {b: min((f["order"] for f in d["floors"] if f["mpp"] and f["order"] >= 0), default=None)
              for b, d in blds.items() if not any(f["fp"] for f in d["floors"])}
    eqs = []  # (page index, building, pt, weight); stair ties: (page index, other page index, shift m, weight)
    for i, (b, f) in enumerate(pages):
        s = f["mpp"]
        has_fp = bool(f["fp"]) and ok(size(f["fp"], s), ref[b])
        if has_fp:
            eqs.append((i, b, centre(f["fp"]), 1.0))
        else:
            w = 1.0 if f["outline"] and b in ground and f["order"] == ground[b] else WEAK
            eqs.append((i, b, centre(f["outline"] or f["frame"] or [0, 0, *f["page"]]), w))
        for r, bb in f["nbs"]:
            n = alias.get(r)
            if n and n != b and ok(size(bb, s), ref[n]):
                eqs.append((i, n, centre(bb), 1.0))
    eqs += stair_ties(pages)

    dropped = []
    while True:
        bcol = {n: len(pages) + k for k, n in enumerate(sorted({e[1] for e in eqs if isinstance(e[1], str)}))}
        A = np.zeros((len(eqs), len(pages) + len(bcol)))
        rhs = np.zeros((len(eqs), 2))
        for k, (i, n, c, w) in enumerate(eqs):
            A[k, i], A[k, bcol.get(n, n)] = w, -w
            rhs[k] = w * c if isinstance(n, int) else -w * c * pages[i][1]["mpp"]
        X = np.linalg.lstsq(A, rhs, rcond=None)[0]
        res = np.hypot(*(A @ X - rhs).T) * np.array([e[3] == 1.0 for e in eqs])
        k = int(np.argmax(res))
        if res[k] <= max_res:
            break
        n = eqs[k][1]
        dropped.append((pages[eqs[k][0]][1]["id"], pages[n][1]["id"] if isinstance(n, int) else n, float(res[k])))
        del eqs[k]

    # components: union-find over pages and buildings
    parent = {}
    find = lambda x: x if parent.setdefault(x, x) == x else find(parent[x])
    for i, n, _, _ in eqs:
        parent[find(("p", i))] = find(("p", n) if isinstance(n, int) else n)
    for b in blds:
        find(b)
    roots = {}
    for b in blds:
        roots.setdefault(find(b), []).append(b)
    groups = sorted(roots.values(), key=lambda g: (-len(g), g[0]))
    comp = {b: k for k, g in enumerate(groups) for b in g}

    cen = {n: X[c] for n, c in bcol.items()}
    origin = {f["id"]: X[i] for i, (b, f) in enumerate(pages)}
    on_cars(blds, origin, manual or {})
    origin.update({a: origin[m["to"]] + m["shift"] for a, m in (manual or {}).items()})
    sq, nobs = {}, {b: 0 for b in blds}
    for k, (i, n, _, w) in enumerate(eqs):
        if w != 1.0 or isinstance(n, int):
            continue
        for b in {pages[i][0], n}:
            sq.setdefault(b, []).append(res[k] ** 2)
            nobs[b] += n != pages[i][0]
    resid = {b: float(np.sqrt(np.mean(v))) for b, v in sq.items() if nobs[b]}
    return cen, origin, comp, resid, nobs, ref, dropped


def stair_ties(pages):
    """Each floor to the next one up with stairs: one tie per matched stair, if 2+ agree on the shift."""
    by = {}
    for i, (b, f) in enumerate(pages):
        if f.get("stairs"):
            by.setdefault(b, []).append(i)
    ties = []
    for ids in by.values():
        ids.sort(key=lambda i: pages[i][1]["order"])
        for i, j in zip(ids, ids[1:]):
            fi, fj = pages[i][1], pages[j][1]
            # O_i - O_j = stair_j * mpp_j - stair_i * mpp_i
            d = {k: np.multiply(fj["stairs"][k], fj["mpp"]) - np.multiply(fi["stairs"][k], fi["mpp"])
                 for k in fi["stairs"].keys() & fj["stairs"].keys()}
            if not d:
                continue
            med = np.median(list(d.values()), axis=0)
            ok = [v for v in d.values() if np.hypot(*(v - med)) <= STAIR_AGREE / 2]  # any two kept: <= STAIR_AGREE apart
            if len(ok) >= 2:
                ties += [(i, j, v, 1.0 / len(ok)) for v in ok]  # one vote per floor pair
    return ties


def on_cars(blds, origin, manual):
    """Move each floor onto the one before it, from the ground floor up and down, where 2+ elevators of both agree that it stands off.
    A floor set by hand is passed over: where the solve left it is known to be wrong."""
    for d in blds.values():
        fs = sorted((f for f in d["floors"] if f["mpp"] and f.get("cars") and f["id"] not in manual), key=lambda f: f["order"])
        for run in ([f for f in fs if f["order"] >= 0], [f for f in fs if f["order"] <= 1][::-1]):
            for a, b in zip(run, run[1:]):
                off = [centre(a["cars"][k]) * a["mpp"] + origin[a["id"]] - centre(b["cars"][k]) * b["mpp"] - origin[b["id"]]
                       for k in a["cars"].keys() & b["cars"].keys()
                       if np.all(np.abs(size(a["cars"][k], a["mpp"]) - size(b["cars"][k], b["mpp"])) < CAR_SAME)]
                if len(off) < 2:
                    continue
                med = np.median(off, axis=0)
                if np.hypot(*med) > CAR_OFF and all(np.hypot(*(o - med)) < CAR_SAME for o in off):
                    origin[b["id"]] = origin[b["id"]] + med
