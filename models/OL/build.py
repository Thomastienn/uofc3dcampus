"""OL (Olympus Hall) on the archkit pipeline. Sources and tags: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/OL/build.py")["main"]()

1988 athletes'-village residence: zigzag of four wings on one OSM ring (way/25619421, ODbL), brown
brick ground floor, tan stucco above, cream three-sided bays under gablets, brown hip roofs.
z = 0 is the floor at the east porch (main entrance), about 0.3 m over the LiDAR datum.
Heights [lidar]: low SW/S wings ridge 8.4 (2 storeys, count [inferred]); middle wings eave 8.7 ridge 11.3
(3 storeys, eave [seen ref1]); north 4-storey block eave 11.5 ridge 13.8 (OSM 4 levels, 13 m).
Entrances (OSM nodes not queryable: positions from osm_paths.json via osm_doors.py):
  E1 porch, east wall (13.1, 12.7): NOT an OSM node. [seen ref1 KartaView 2017, UCalgary hero photo]
     gabled porch on two round columns, cream arched front, brown shingle roof with dark fascia, glazed
     double door in dark frames, no steps or ramp, bollard on the path [seen sv Aug 2026, UC Geospatial].
  E2 OSM entrance=yes at (9.0, 20.0), edge 30 u 3.6 (notch south of the north block): single door,
     small canopy [inferred]; position moved 0.6 m in along the wall to fit. No photo shows it
     (not visible from any Street View pano, SHOTS.md): door stays [inferred].
  E3 OSM entrance=yes at (-26.0, -19.2), edge 78 u 2.1 (west end of the SW wing): single door,
     small canopy [inferred].
  (OSM entrance at (23.5, 62.1), access=private, is 19 m off the footprint: not modelled.)
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402


from footing import drop_fn, foot  # noqa: E402  exposed foundation down to the drawn ground [lidar]

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
DROP = drop_fn(O["centroid_latlon"])
REFS = 1                          # refs/ref1_ol_e.jpg (KartaView, CC BY-SA)
# photo camera: KartaView heading 231, 10 m nearer than the GPS fix [seen]
_x, _y, _h = 36.8, 18.9, math.radians(231)
CAMERAS = {"ref1_ol_e": (((_x, _y, 1.9), (_x + 30 * math.sin(_h), _y + 30 * math.cos(_h), 3.9), 28.0), (768, 432))}
CAMERAS.update({
    "ent_porch": (((21.1, 20.9, 1.7), (15.25, 13.95, 1.6), 24.0), (1024, 640)),    # E1, east wall
    "ent_notch": (((8.9, 17.9, 1.7), (7.98, 19.6, 1.3), 18.0), (1024, 640)),       # E2, alcove door
    "ent_sw": (((-35.2, -15.2, 1.7), (-25.4, -18.4, 1.5), 24.0), (1024, 640)),     # E3, SW wing end
})
# Street View, view-only (renders/view_only/, never committed); pano x,y from SHOTS.md, vfov from the 768x346 screenshot
VIEWS = {"sv_porch_E1_close": ak.sv_cam(22.8, 11.7, 2.4, 274, 0, 58, (768, 346)),
         "sv_porch_E1": ak.sv_cam(26.2, 21.1, 2.4, 232, 0, 58, (768, 346)),
         "sv_E3_diag": ak.sv_cam(-37.7, -9.0, 2.4, 131, 0, 58, (768, 346))}
BRICK, STUCCO, CREAM, ROOF, GLASS = "cf_brick_brown", "cf_stucco", "cf_precast_cream", "cf_roof_grey", "cf_glass_dark"
TRIM, CONC, MUL = "cf_trim_dark", "cf_concrete_grey", "cf_mullion_black"
LO_MERGE = {BRICK: STUCCO, CREAM: STUCCO, CONC: STUCCO, TRIM: ROOF, MUL: GLASS}

# -------------------------------------------------------------------- BUILD ----
ST = 2.9                                      # storey [old build]
EAVE = {"low": 5.8, "mid": 8.7, "high": 11.5}
RIDGE_Z = {"low": 8.4, "mid": 11.3, "high": 13.8}
HALF = {"low": 7.8, "mid": 7.8, "high": 8.6}  # eave to ridge in plan [old build, seen aerial]
# ridge polyline [seen aerial]; P1/P2 (where the roof level changes) are on the lidar steps
P1, P2 = (7.1, -13.0), (0.9, 14.2)
RIDGES = {"low": [(-23.6, -27.7), (-6.4, -36.5), P1], "mid": [P1, P2],
          "high": [P2, (-3.85, 22.4), (18.6, 35.35)]}
SPLIT = ((-6.62, 11.6), (10.4, 17.39))        # 4-storey block starts here [lidar grid, inferred line]
BAYS = ((15.3, 6.05), (20.55, -3.25))         # wall midpoints with a bay [seen]
PORCH_MID, PORCH_W, PORCH_D = (13.1, 12.7), 4.6, 5.0
HOLES = {}                                    # wall index -> entrance u range, filled in build()


def side(p):                                  # signed distance left of the split line (+ = north block)
    (ax, ay), (bx, by) = SPLIT
    return ((bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax)) / math.dist(*SPLIT)


def level(p):
    return "high" if side(p) > 0.3 else "mid" if p[1] > -13.0 else "low"


def clip(ring, keep):                         # Sutherland-Hodgman against one half-plane
    out = []
    for a, b in zip(ring, ring[1:] + ring[:1]):
        ka, kb = keep(a), keep(b)
        if ka >= 0:
            out.append(a)
        if ka * kb < 0:
            t = ka / (ka - kb)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def hip_roof(K, ridge, h, eave, top, hips):
    """Roof swept along a ridge polyline; hips[i] False = gable end (stucco) square on the ridge end."""
    def past(a, b):
        return tuple(np.add(a, np.subtract(a, b) / math.dist(a, b) * h))

    def mitred(line, k):
        d = [np.subtract(b, a) / math.dist(a, b) for a, b in zip(line, line[1:])]
        out = []
        for i, p in enumerate(line):
            a, b = d[max(i - 1, 0)], d[min(i, len(d) - 1)]
            na, nb = np.array((-a[1], a[0])), np.array((-b[1], b[0]))
            out.append(tuple(np.add(p, (na + nb) * k / (1 + float(na @ nb)))))
        return out

    line = [past(ridge[0], ridge[1]) if hips[0] else ridge[0], *ridge[1:-1],
            past(ridge[-1], ridge[-2]) if hips[1] else ridge[-1]]
    left, right = mitred(line, h), mitred(line, -h)
    crest = [(*ridge[0], top), *[(*p, top) for p in ridge[1:-1]], (*ridge[-1], top)]
    for e, sgn in (([(*p, eave) for p in left], 1), ([(*p, eave) for p in right], -1)):
        for i in range(len(e) - 1):
            K.face("lo", ROOF, [e[i], e[i + 1], crest[i + 1], crest[i]], (0, 0, 1))
        for a, b in zip(e, e[1:]):
            wl = ak.Wall(*((b[:2], a[:2]) if sgn > 0 else (a[:2], b[:2])))
            wl.quad(K, "md", TRIM, 0, wl.L, eave - 0.3, eave)
    for i, j, end in ((0, 0, 0), (-1, -1, 1)):
        a, b = (*left[i], eave), (*right[j], eave)
        if hips[end]:
            K.face("lo", ROOF, [a, b, crest[i]], (0, 0, 1))
        else:                                 # gable end wall up to the ridge
            d = np.subtract(ridge[1], ridge[0]) if end == 0 else np.subtract(ridge[-2], ridge[-1])
            K.face("lo", STUCCO, [a, b, crest[i]], (-d[0], -d[1], 0))


def gablet(K, w, u0, u1, front, eave, rise=1.35):
    """Cream pediment with a dark arch on the bay front, and its little roof running back [old build, seen]."""
    mid, nrm = (u0 + u1) / 2, (*w.n, 0)
    K.face("md", CREAM, [w.p(u0, front, eave), w.p(u1, front, eave), w.p(mid, front, eave + rise)], nrm)
    arch = [w.p(mid + 0.75 * math.cos(a), front + 0.03, eave + 0.05 + 0.5 * math.sin(a)) for a in np.linspace(0, math.pi, 6)]
    K.face("md", TRIM, arch, nrm)
    for u in (u0 - 0.25, u1 + 0.25):
        K.face("md", ROOF, [w.p(u, front + 0.25, eave - 0.1), w.p(mid, front + 0.25, eave + rise + 0.12),
                            w.p(mid, -3.2, eave + rise + 0.12), w.p(u, -3.2, eave - 0.1)], (0, 0, 1))


def bay(K, w, c, eave, n, bw=3.5, out=0.95, sd=0.75):
    """Three-sided bay from the first floor to the eave [seen]; wide window below it."""
    u0, u1 = c - bw / 2, c + bw / 2
    pts = [w.p(u0, 0, 0), w.p(u0 + sd, out, 0), w.p(u1 - sd, out, 0), w.p(u1, 0, 0)]
    for k, (a, b) in enumerate(zip(pts, pts[1:])):
        F = ak.Wall(a[:2], b[:2])
        F.quad(K, "md", CREAM, 0, F.L, ST, eave)
        for s in range(1, n):
            z = s * ST + 0.95
            F.quad(K, "md", GLASS, 0.1, F.L - 0.1, z, z + 1.45, 0.05)
            if k == 1:
                F.box(K, "hi", MUL, F.L / 2 - 0.03, F.L / 2 + 0.03, z, z + 1.45, 0.05, 0.09)
    K.poly("md", CREAM, [p[:2] for p in pts], ST, up=False)
    for u in (c - 2.0, c + 2.0):              # brick piers flanking the bay
        w.box(K, "md", BRICK, u - 0.25, u + 0.25, ST + 0.08, eave - 0.28, 0, 0.04)
    gablet(K, w, u0 + 0.25, u1 - 0.25, out, eave)


def porch(K, w, u0, u1):
    """Gabled porch on two round columns, cream arched front [seen ref1]."""
    D = PORCH_D
    ak.entrance(K, w, u0 + 0.2, u1 - 0.2, z=0.0, doors=2, leaf=0.95, head=2.3, top=ST - 0.1, recess=0.15,
                glass=GLASS, frame=MUL, wall=BRICK, stone=CONC,
                canopy=dict(out=D, z=ST - 0.2, thick=0.2, u=(u0, u1), mat=TRIM, soffit=TRIM))     # dark fascia under the brown roof [seen sv]
    for u in (u0 + 0.45, u1 - 0.45):
        ak.cylinder(K, w.p(u, D - 0.35, 0)[:2], 0.22, 0, ST - 0.2, CONC, n=8)
    ak.cylinder(K, w.p(u0 - 1.2, D + 2.5, 0)[:2], 0.1, 0, 0.9, TRIM, n=6)   # bollard by the path [seen sv; position approx]
    r = [w.p(u0 - 0.3, 0.3, 0), w.p(u0 - 0.3, D + 0.1, 0), w.p(u1 + 0.3, D + 0.1, 0), w.p(u1 + 0.3, 0.3, 0)]
    ak.pitched(K, [p[:2] for p in r], ST, 1.7, ROOF, end=CREAM)
    mid = (u0 + u1) / 2
    arch = [w.p(mid + 1.35 * math.cos(t), D + 0.12, ST + 0.05 + 0.8 * math.sin(t)) for t in np.linspace(0, math.pi, 7)]
    K.face("md", TRIM, arch, (*w.n, 0))


def build():
    K = ak.Kit()
    K.tint[BRICK] = (0.95, 0.92, 0.82)      # photo: tan-brown brick, lighter than the old red [seen sv Aug 2026]
    K.tint[STUCCO] = (0.86, 0.77, 0.62)
    K.tint[ROOF] = (0.72, 0.62, 0.58)
    K.tint[CREAM] = (0.9, 0.82, 0.68)
    ring = mk.ring(O["osm_footprint"])
    W = ak.walls(ring)
    near = lambda p: min(range(len(ring)), key=lambda k: math.dist(ring[k], p))
    porch_i = min(range(len(W)), key=lambda i: math.dist(W[i].p(W[i].L / 2, 0, 0)[:2], PORCH_MID))
    notch_i, sw_i = near((5.79, 18.4)), near((-24.82, -17.54))
    HOLES.update({porch_i: ((W[porch_i].L - PORCH_W) / 2, (W[porch_i].L + PORCH_W) / 2),
                  notch_i: (1.8, 3.2), sw_i: (0.4, 1.7)})
    flip = 0
    for i, w in enumerate(W):
        lv = level(w.p(w.L / 2, 0, 0)[:2])
        eave, n = EAVE[lv], round(EAVE[lv] / ST)
        ground, upper, bays = [], [], []
        w.box(K, "md", TRIM, 0, w.L, eave - 0.28, eave, 0, 0.05)
        w.box(K, "md", CREAM, 0, w.L, ST - 0.08, ST + 0.08, 0, 0.04)
        secs = [(0, w.L)]
        if w.L >= 11:
            k = max(1, round(w.L / 7.5))
            secs = [(w.L * j / k, w.L * (j + 1) / k) for j in range(k)]
        for a, b in secs:
            L, c = b - a, (a + b) / 2
            wide = L >= 5.6
            flip += wide
            forced = any(math.dist(w.p(c, 0, 0)[:2], p) < 1.0 for p in BAYS)
            cols = []
            if i not in HOLES and (forced or wide and (flip % 2 or L >= 8.5)):
                bays.append(c)
                ground.append((c - 1.35, c + 1.35, 0.85, 2.35))
                cols = [a + 0.95, b - 0.95] if L >= 8.5 else []
            elif i not in HOLES and L >= 2.4:
                cols = [a + u for u in window_cols(L)]
            ww = min(1.4, L - 1.0)
            for u in cols:
                for s in range(n):
                    (ground if s == 0 else upper).append((u - ww / 2, u + ww / 2, s * ST + 0.95, s * ST + 2.3))
        if i == porch_i:
            for u in (w.L * 0.27, w.L * 0.73):
                upper += [(u - 0.7, u + 0.7, s * ST + 0.95, s * ST + 2.3) for s in range(1, n)]
        elif i in HOLES and w.L >= 2.4:
            upper += [(w.L / 2 - 0.6, w.L / 2 + 0.6, s * ST + 0.95, s * ST + 2.3) for s in range(1, n)]
        for c in bays:
            bay(K, w, c, eave, n)
        pk = dict(glass=GLASS, mullion=0.0, sill=CREAM)
        if i in HOLES:
            h0, h1 = HOLES[i]
            for lo, hi in ((0, h0), (h1, w.L)):
                ak.punched(K, w, 0, ST, BRICK, [o for o in ground if o[0] >= lo and o[1] <= hi], u0=lo, u1=hi, **pk)
            w.quad(K, "lo", BRICK, h0, h1, ST - 0.1, ST)
        else:
            ak.punched(K, w, 0, ST, BRICK, ground, **pk)
        foot(K, w, BRICK, DROP)                    # ground-floor brick down to the sloping ground [lidar]
        ak.punched(K, w, ST, eave, STUCCO, upper, **pk)
        if i == porch_i:
            porch(K, w, *HOLES[i])
        elif i == notch_i:
            ak.entrance(K, w, 1.8, 3.2, doors=1, leaf=1.0, head=2.2, top=2.7, recess=0.4, glass=GLASS, frame=MUL,
                        wall=BRICK, stone=CONC, canopy=dict(out=1.3, z=2.8, thick=0.15, u=(1.5, 3.5), mat=TRIM))
        elif i == sw_i:
            ak.entrance(K, w, 0.4, 1.7, doors=1, leaf=0.85, head=2.2, top=2.7, recess=0.5, glass=GLASS, frame=MUL,
                        wall=BRICK, stone=CONC, canopy=dict(out=1.1, z=2.8, thick=0.15, u=(0.2, 1.9), mat=ROOF))  # deep recess, brown canopy [seen sv Aug 2026]
    sw = ak.Wall(SPLIT[1], SPLIT[0])              # step of the north block above the middle roof
    sw.quad(K, "lo", STUCCO, 0, sw.L, EAVE["mid"] - 0.1, EAVE["high"])
    for lv, hips in (("low", (True, True)), ("mid", (True, True)), ("high", (False, True))):
        hip_roof(K, RIDGES[lv], HALF[lv], EAVE[lv], RIDGE_Z[lv], hips)
    K.poly("lo", ROOF, ring, EAVE["low"] - 0.02)
    m = clip(ring, lambda p: p[1] + 13.0)
    K.poly("lo", ROOF, m, EAVE["mid"] - 0.02)
    K.poly("lo", ROOF, clip(m, side), EAVE["high"] - 0.02)
    return K


def window_cols(L):
    n = max(1, int(L // 2.9))
    return [L * (i + 0.5) / n for i in range(n)]


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Olympus Hall",
                  storeys="2-3 wings, 4 north block",
                  notes="Wing heights from LiDAR (HRDEM 2020); storey count of the low wings, windows, bays "
                        "[inferred] from the kit pattern; porch [seen ref1]. See refpack/REFS.md.")


if __name__ == "__main__":
    main()
