"""Shared helpers for the SPT_* sports-site models (goals, fences, light masts, nets, hoops,
bleachers), on the shared trim sheet through models/_tools/modelkit.py, or (Site(kit=ak.Kit()) + run_ak())
on archkit library materials in hi/md/lo tiers (models/_tools/REMODEL.md).

Each models/SPT_<SLUG>/build.py defines its site geometry and calls run(); this module only holds
the parts that every site repeats. Run a site inside Blender (headless is fine):
    import runpy; runpy.run_path("/abs/models/SPT_FIELD_6/build.py")["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = the site's centroid_latlon, projected like the
viewer (viewer/src/campus/model.ts). The viewer stands a model at the terrain height of its origin and
draws the map fills 0.71-0.95 m below the terrain (pitch fill at -0.91, viewer/src/map/ground/osmGround.ts).
A site spans up to 130 m of sloping ground, so every object here stands on the terrain under it
(data/terrain.json, same interpolation as viewer/src/map/ground/terrain.ts), relative to the origin.
"""

import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(MODELS, "_tools"))
import archkit as ak  # noqa: E402
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

# viewer projection (viewer/src/campus/model.ts, scripts/build_layout.py)
LAT0, LON0, R = 51.078, -114.13, 6371008.8
RAD = math.pi / 180
KX, KY = RAD * R * math.cos(LAT0 * RAD), RAD * R
FILL = -0.91        # pitch fill below the terrain (osmGround.ts MAP_KINDS.pitch.y)
SINK = 0.15         # feet go this far under the fill, so a slope inside a footprint leaves no gap

WHITE, ONE = (1, 1, 1), (1, 1, 1)
GALV = (0.86, 0.87, 0.88)               # galvanised steel over metal_light
GREEN_FENCE = (0.42, 0.47, 0.42)        # dark green-grey chain-link posts and rails [seen, Hawkings photos]
YELLOW = (1.0, 0.80, 0.10)
RED = (0.78, 0.10, 0.12)
ORANGE = (1.0, 0.45, 0.12)
DARK = (0.30, 0.31, 0.33)
# archkit sites (Site(kit=ak.Kit())): trim swatch -> library material; a "cf_*" swatch is used as is
MATS = {"white": "cf_trim_white", "neutral": "cf_metal_white", "metal_light": "cf_metal_silver",
        "concrete": "cf_concrete_grey"}


# --------------------------------------------------------------- terrain ----
_T = json.load(open(os.path.join(MODELS, "..", "data", "terrain.json")))


def terrain_y(x, z):
    """Ground height (m) at viewer world x (east), z (south): port of terrain.ts y()."""
    t, step, nx, nz = _T, _T["step"], _T["nx"], _T["nz"]
    gx, gz = t["x0"] + step / 2, t["z0"] + step / 2
    h = lambda i, j: t["heights"][j * nx + i] / 10
    a = min(max((x - gx) / step, 0), nx - 1)
    b = min(max((z - gz) / step, 0), nz - 1)
    i, j = min(int(math.floor(a)), nx - 2), min(int(math.floor(b)), nz - 2)
    fu, fv = a - i, b - j
    h00, h11 = h(i, j), h(i + 1, j + 1)
    if fu >= fv:
        return h00 + fu * (h(i + 1, j) - h00) + fv * (h11 - h(i + 1, j))
    return h00 + fv * (h(i, j + 1) - h00) + fu * (h11 - h(i, j + 1))


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


# ------------------------------------------------------------------ site ----
class Site:
    """One sports site: a Builder, its origin, and lat/lon -> model (x, y) -> ground z."""

    def __init__(self, lat0, lon0, kit=None):
        """kit: an ak.Kit to build into (LOD tiers, library materials; set S.tag before each part),
        else the old one-material trim Builder."""
        mk.reset()
        self.lat0, self.lon0 = lat0, lon0
        self.K, self.tag = kit, "lo"
        self.B = None if kit else mk.Builder()
        self.wx0, self.wz0 = (lon0 - LON0) * KX, -(lat0 - LAT0) * KY
        self.t0 = terrain_y(self.wx0, self.wz0)

    def xy(self, lat, lon):
        return ((lon - self.lon0) * KX, (lat - self.lat0) * KY)

    def gz(self, x, y):
        """Model z of the drawn pitch fill at (x, y)."""
        return terrain_y(self.wx0 + x, self.wz0 - y) - self.t0 + FILL

    def foot(self, x, y):
        return self.gz(x, y) - SINK

    # ---- faces
    def face(self, pts, sw, tint=ONE, out=None):
        """Planar polygon on a swatch (or a plain strip such as `neutral`), turned towards `out`."""
        if self.K is not None:
            with self.K.tinted(tint):
                self.K.face(self.tag, sw if sw.startswith("cf_") else MATS[sw], pts, out)
            return
        B = self.B
        B.tag = self.tag
        pts = [tuple(float(c) for c in p) for p in pts]
        uv = B.uv_flat(sw, pts) or [(0.5, sum(B.strip(sw)) / 2)] * len(pts)
        f = B.face(pts, uv, tint, out)
        if len(pts) > 4:
            bmesh.ops.triangulate(B.bm, faces=[f])

    def panel(self, pts, sw, tint=ONE):
        """Thin sheet seen from both sides (the trim material culls back faces): two faces."""
        n = np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0]))
        self.face(pts, sw, tint, tuple(n))
        self.face(pts[::-1], sw, tint, tuple(-n))

    def bar(self, p0, p1, w, sw, tint=ONE, d=None, caps=(False, False), up=None):
        """Square (w x d) tube from 3D point p0 to p1: posts, rails, frames. 4 sides, optional caps.
        up: a direction for the tube's d side (default: world z, or x for vertical tubes)."""
        d = w if d is None else d
        p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
        t = _unit(p1 - p0)
        ref = np.asarray(up, float) if up is not None else (np.array([0, 0, 1.0]) if abs(t[2]) < 0.9 else np.array([1.0, 0, 0]))
        u = _unit(np.cross(t, ref))
        v = np.cross(u, t)
        off = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        ring = lambda c: [c + u * a * w / 2 + v * b * d / 2 for a, b in off]
        r0, r1 = ring(p0), ring(p1)
        mid = (p0 + p1) / 2
        for i in range(4):
            q = [r0[i], r0[(i + 1) % 4], r1[(i + 1) % 4], r1[i]]
            self.face(q, sw, tint, tuple(np.mean(q, 0) - mid))
        if caps[0]:
            self.face(r0, sw, tint, tuple(-t))
        if caps[1]:
            self.face(r1, sw, tint, tuple(t))

    def box(self, c, size, yaw, sw, tint=ONE, bottom=False):
        """Box centred on c (x, y, z), size (along, across, height), turned yaw degrees CCW."""
        a = math.radians(yaw)
        ux, uy = np.array([math.cos(a), math.sin(a), 0]), np.array([-math.sin(a), math.cos(a), 0])
        c = np.asarray(c, float)
        hx, hy, hz = ux * size[0] / 2, uy * size[1] / 2, np.array([0, 0, size[2] / 2])
        P = lambda sx, sy, sz: c + sx * hx + sy * hy + sz * hz
        for n, q in ((ux, [P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)]),
                     (-ux, [P(-1, 1, -1), P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1)]),
                     (uy, [P(1, 1, -1), P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1)]),
                     (-uy, [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)]),
                     ((0, 0, 1), [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)])):
            self.face(q, sw, tint, tuple(n))
        if bottom:
            self.face([P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1)], sw, tint, (0, 0, -1))

    def pole(self, x, y, h, r0, r1, sw="metal_light", tint=GALV, n=6):
        """Tapered n-sided pole standing on the ground at (x, y), h tall above the fill; returns the top z."""
        z0, z1 = self.foot(x, y), self.gz(x, y) + h
        ring = lambda r, z: [(x + r * math.cos(2 * math.pi * k / n), y + r * math.sin(2 * math.pi * k / n), z) for k in range(n)]
        a, b = ring(r0, z0), ring(r1, z1)
        for i in range(n):
            q = [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]
            m = np.mean(q, 0)
            self.face(q, sw, tint, (m[0] - x, m[1] - y, 0))
        self.face(b, sw, tint, (0, 0, 1))
        return z1

    # ---- sports parts
    def fence(self, pts, h, step, closed=True, rails=(1.0,), sw="metal_light", tint=GREEN_FENCE, post=0.08):
        """Chain-link fence along a polyline of (x, y): posts at every corner and at most `step` m apart,
        a top rail and rails at the fractions in `rails`, one straight tube per side. The fabric is left
        out (an opaque sheet would hide the pitch), so it reads as a see-through fence. Returns post xy."""
        pts = list(pts) + ([pts[0]] if closed else [])
        posts, tag, self.tag = [], self.tag, "md"           # LOD: fences drop out of lo
        for a, b in zip(pts[:-1], pts[1:]):
            n = max(1, math.ceil(math.dist(a, b) / step))
            posts += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
            for f in rails:
                za, zb = self.gz(*a) + h * f, self.gz(*b) + h * f
                self.bar((*a, za), (*b, zb), 0.05, sw, tint)
        if not closed:
            posts.append(pts[-1])
        for x, y in posts:
            self.bar((x, y, self.foot(x, y)), (x, y, self.gz(x, y) + h), post, sw, tint, caps=(False, True))
        self.tag = tag
        return posts

    def kerb(self, pts, h=0.3, t=0.2, sw="concrete", tint=(0.92, 0.92, 0.9)):
        """Low concrete curb wall under a fence, closed ring of (x, y), one tube per side."""
        for a, b in zip(pts, pts[1:] + pts[:1]):
            za, zb = self.gz(*a), self.gz(*b)
            d = h + max(za, zb) - (min(za, zb) - SINK)
            mid = lambda p, z: (p[0], p[1], z + h - d / 2)      # top at h above the ground at each end
            self.bar(mid(a, za), mid(b, zb), t, sw, tint, d=d, caps=(True, True))

    def goal(self, x, y, facing, width, height, depth, post=0.12, board=None):
        """Goal centred on its goal line at (x, y), mouth facing `facing` (degrees CCW from east, into the
        pitch). White square-tube frame: posts, crossbar, ground frame back to `depth`, top stays to a
        back bar at 0.8 m (soccer). board=(h, tint): field-hockey back and side boards instead of stays."""
        a = math.radians(facing)
        f = np.array([math.cos(a), math.sin(a)])          # into the pitch
        s = np.array([-f[1], f[0]])                      # along the goal line
        z = self.gz(x, y)
        P = lambda u, v, zz: (x + s[0] * u - f[0] * v, y + s[1] * u - f[1] * v, z + zz)
        hw = width / 2 + post / 2
        sw = "white"
        for u in (-hw, hw):
            self.bar(P(u, 0, -SINK), P(u, 0, height + post), post, sw, caps=(False, True))   # posts
            self.bar(P(u, 0, 0.03), P(u, depth, 0.03), 0.05, sw)                             # ground side bars
        self.bar(P(-hw, 0, height + post / 2), P(hw, 0, height + post / 2), post, sw)        # crossbar
        self.bar(P(-hw, depth, 0.03), P(hw, depth, 0.03), 0.05, sw)                          # ground back bar
        if board:
            bh, bt = board
            for u0, v0, u1, v1 in ((-hw, depth, hw, depth), (-hw, 0.05, -hw, depth), (hw, 0.05, hw, depth)):
                self.panel([P(u0, v0, 0), P(u1, v1, 0), P(u1, v1, bh), P(u0, v0, bh)], "neutral", bt)
            for u in (-hw, hw):                       # side frames: top bar back, back post down
                self.bar(P(u, 0, height), P(u, depth, height), 0.05, sw)
                self.bar(P(u, depth, 0), P(u, depth, height), 0.05, sw)
            self.bar(P(-hw, depth, height), P(hw, depth, height), 0.05, sw)
        else:
            top = min(0.8, depth)
            for u in (-hw, hw):
                self.bar(P(u, 0, height), P(u, top, height), 0.05, sw)
                self.bar(P(u, top, height), P(u, depth, 0.03), 0.05, sw)
            self.bar(P(-hw, top, height), P(hw, top, height), 0.05, sw)

    def floodlight(self, x, y, h, aim, lamps, r0=0.28, r1=0.14, head_w=None):
        """Lighting mast at (x, y), h tall, with a row of `lamps` floodlights on a frame turned towards
        `aim` (degrees CCW from east)."""
        zt = self.pole(x, y, h, r0, r1)
        a = math.radians(aim)
        f = np.array([math.cos(a), math.sin(a), 0])
        s = np.array([-f[1], f[0], 0])
        w = head_w or 0.75 * lamps
        c = np.array([x, y, zt]) + f * 0.35
        self.bar(c - s * w / 2, c + s * w / 2, 0.12, "metal_light", GALV, caps=(True, True))      # cross arm
        for k in range(lamps):
            lc = c + s * (-w / 2 + w * (k + 0.5) / lamps) + f * 0.25 + np.array([0, 0, -0.15])
            yaw = math.degrees(math.atan2(s[1], s[0]))
            tag, self.tag = self.tag, "hi"                   # LOD: lamp boxes only on hi
            self.box(lc, (0.6, 0.45, 0.5), yaw, "metal_light", GALV, bottom=True)
            self.tag = tag
        return zt

    def bleacher(self, a, b, rows, run=0.75, rise=0.4, sw="metal_light", tint=GALV):
        """Aluminium bleacher: front edge a->b (x, y), seats rising to the left of a->b, `rows` steps."""
        a, b = np.array(a, float), np.array(b, float)
        d = _unit(b - a)
        back = np.array([-d[1], d[0]])
        z = min(self.gz(*a), self.gz(*b))
        prof = [(0.0, 0.0)]
        for k in range(rows):
            prof += [(k * run, (k + 1) * rise), ((k + 1) * run, (k + 1) * rise)]
        prof += [(rows * run, 0.0)]
        P = lambda e, v, zz: (*(e + back * v), z + zz)
        for i in range(len(prof)):                 # steps, risers and the back, along the length
            (v0, z0), (v1, z1) = prof[i], prof[(i + 1) % len(prof)]
            if (v0, z0) == (v1, z1) or (z0 == 0 and z1 == 0):
                continue
            q = [P(a, v0, z0), P(b, v0, z0), P(b, v1, z1), P(a, v1, z1)]
            # the profile runs clockwise in (v, z), so (-dz, dv) points out of the solid
            self.face(q, sw, tint, (*(back * -(z1 - z0)), v1 - v0))
        for e, sgn in ((a, -1), (b, 1)):            # end frames
            self.face([P(e, v, zz) for v, zz in prof], sw, (0.7, 0.71, 0.72), (*(d * sgn), 0))
        for e in (a, b):                            # a few cm into the ground
            self.bar((*e, z - SINK), (*e, z + 0.02), 0.06, sw, tint)


# ------------------------------------------------------------------ OSM ----
def load_osm(here):
    els = json.load(open(os.path.join(here, "refpack", "osm_overpass.json")))["elements"]
    return {(e["type"], e["id"]): e for e in els}


def ring_latlon(el):
    g = el["geometry"]
    return [(p["lat"], p["lon"]) for p in (g[:-1] if g[0] == g[-1] else g)]


def centroid(latlon):
    return (sum(p[0] for p in latlon) / len(latlon), sum(p[1] for p in latlon) / len(latlon))


def pitch_ends(S, ring_ll):
    """Goal positions on a rectangular pitch outline: the midpoints of its two short edges and the
    direction (degrees CCW from east) from each into the pitch."""
    pts = [S.xy(*p) for p in ring_ll]
    edges = [(pts[i], pts[(i + 1) % len(pts)]) for i in range(len(pts))]
    edges.sort(key=lambda e: math.dist(*e))
    cx, cy = np.mean(pts, axis=0)
    out = []
    for a, b in edges[:2]:
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        out.append((m, math.degrees(math.atan2(cy - m[1], cx - m[0]))))
    return out


# ------------------------------------------------------------------ run ----
def run(code, out, S, height, refs, name, osm, cams, render=True, **extra):
    """Finish, export (hi/md/lo by S.tag, .blend: models/_tools/mktiers.py), budget, meta and renders for a site built into S.B."""
    lift = -FILL                          # mk.bake_ao puts its ground plane at z = 0: bake at the fill
    for v in S.B.bm.verts:
        v.co.z += lift
    obj = mk.finish(S.B, code)
    for v in obj.data.vertices:
        v.co.z -= lift
    obj.data.update()
    bud, lods = mt.export(obj, out, code, 3000)
    O = {"centroid_latlon": [round(S.lat0, 7), round(S.lon0, 7)], "osm": {"id": osm} if osm else None}
    meta = mk.write_meta(out, code, O, height, bud, refs, lods=lods, name=name,
                         levels={"pitch_fill_z": FILL, "terrain_m_at_origin": round(S.t0, 2),
                                 "note": "objects stand on data/terrain.json, relative to the origin"},
                         **extra)
    if render:
        ground, _ = mk.render_setup()
        ground.location.z = FILL - 0.03
        for nm, (cam, size) in cams.items():
            mk.render(os.path.join(out, "renders", f"{nm}.png"), cam, size)
    return meta


def run_ak(code, out, S, refs, name, osm, cams, lo_merge, render=True, views=None, **extra):
    """archkit pipeline for a site built into S.K: <CODE>.blend, hi/md/lo glbs, meta.json, renders.
    No baked AO: bake_ao's ground plane sits at z = 0, the fill is at FILL on a sloping site.
    cams/views and env MK_CAMS as in ak.run (views: view-only, to renders/view_only/, only when named)."""
    O = {"centroid_latlon": [round(S.lat0, 7), round(S.lon0, 7)], "osm": {"id": osm} if osm else None}
    meta = ak.run(S.K, code, out, O, refs, lo_merge, render=False, ao=False, name=name,
                  levels={"pitch_fill_z": FILL, "terrain_m_at_origin": round(S.t0, 2),
                          "note": "objects stand on data/terrain.json, relative to the origin"}, **extra)
    if render:
        ak.show_tier("hi")
        ground, _ = mk.render_setup()
        ground.location.z = FILL - 0.03
        fmt = bpy.context.scene.render.image_settings
        want = set(filter(None, os.environ.get("MK_CAMS", "").split(","))) or None
        todo = [(c, "overview.jpg" if n == "overview" else f"{n}.png") for n, c in cams.items() if not want or n in want]
        todo += [(c, f"view_only/{n}.png") for n, c in (views or {}).items() if want and n in want]
        for (cam, size), f in todo:
            fmt.file_format, fmt.quality = ("JPEG", 85) if f.endswith(".jpg") else ("PNG", fmt.quality)
            mk.render(os.path.join(out, "renders", f), cam, size)
    return meta
