"""Parts of campus signs, shared by STR_SIGNS (entrances, gates, stand-alone signs) and STR_DECALS (what stands by or hangs on
a building): panels, low-triangle lettering, the university arms, building monoliths, and the placing of signs on the
viewer terrain. A sign is drawn in its own frame (front faces -y, x to the reader's right, z up from the ground)."""

import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

MODELS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(MODELS, "_tools"))
import archkit as ak  # noqa: E402
import bridgekit as bk  # noqa: E402  world(), terrain_y()
from lettering import CAP  # noqa: E402

PAINT, CONC = "cf_trim_white", "cf_concrete_grey"        # trim white: no panel seams
PRECAST, GRAVEL_M, GLASS_M = "cf_precast_cream", "cf_pavement", "cf_glass_green"
LO_MERGE = {PRECAST: PAINT, GLASS_M: PAINT}
WHITE, RED, STEEL = (1.0, 1.0, 1.0), (0.84, 0.07, 0.17), (0.66, 0.67, 0.68)
OFF, STEP = 0.012, 0.004        # a panel or letter stands OFF its face; each layer on top of it STEP more


# ------------------------------------------------------------------ shapes ----
def box(K, x0, x1, y0, y1, z0, z1, mat, tint=WHITE, tag="lo", bottom=False, top=True):
    ring = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    with K.tinted(tint):
        if top:
            ak.prism(K, ring, z0, z1, mat, mat, tag)
        else:
            for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
                K.face(tag, mat, [(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)], (by - ay, ax - bx, 0))
        if bottom:
            K.poly(tag, mat, ring, z0, up=False)


def lathe(K, x, y, rz, mat, tint=WHITE, n=8, tag="md"):
    """Stacked n-gons rz = [(r, z), ...] bottom to top (pole, bowl, shrub), flat top if r > 0."""
    rings = [[(x + r * math.cos(2 * math.pi * (k + 0.5) / n), y + r * math.sin(2 * math.pi * (k + 0.5) / n), z)
              for k in range(n)] for r, z in rz]
    with K.tinted(tint):
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                q = [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]
                K.face(tag, mat, q, (sum(p[0] for p in q) / 4 - x, sum(p[1] for p in q) / 4 - y, 0))
        K.face(tag, mat, rings[-1], (0, 0, 1))


def patch(K, pts, t, tint, back=False, tag="hi", layer=0):
    """Flat polygon [(x, z), ...] on the front (y = -t) or back (y = +t) face; x is the reader's right on either."""
    s = -1 if back else 1
    with K.tinted(tint):
        K.face(tag, PAINT, [(x * s, -(t + OFF + layer * STEP) * s, z) for x, z in pts], (0, -s, 0))


def panel(K, x0, x1, z0, z1, t, tint, back=False, tag="md", layer=0):
    patch(K, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], t, tint, back, tag, layer)


def mound(K, x, y, r, h, tint, n=7, mat=GRAVEL_M):
    """Boulder or shrub: a squat tapered solid sunk into the ground."""
    lathe(K, x, y, [(r, -0.2), (r * 0.95, h * 0.55), (r * 0.45, h)], mat, tint, n)


def bed(Kb, x0, x1, y0, y1, tint):
    """Ground patch in 4 slices (z 0.05 top / -0.3 skirt); assemble() lays its corners on the terrain."""
    with Kb.tinted(tint):
        for i in range(4):
            a, b = x0 + (x1 - x0) * i / 4, x0 + (x1 - x0) * (i + 1) / 4
            Kb.poly("md", GRAVEL_M, [(a, y0), (b, y0), (b, y1), (a, y1)], 0.05)
            for (p, q), f in ((((a, y0), (b, y0)), (0, -1, 0)), (((b, y1), (a, y1)), (0, 1, 0))):
                Kb.face("md", GRAVEL_M, [(*p, -0.3), (*q, -0.3), (*q, 0.05), (*p, 0.05)], f)
        for x, f in ((x0, (-1, 0, 0)), (x1, (1, 0, 0))):
            Kb.face("md", GRAVEL_M, [(x, y0, -0.3), (x, y1, -0.3), (x, y1, 0.05), (x, y0, 0.05)], f)


# --------------------------------------------------------------- lettering ----
_GLYPHS, RES = {}, 1                                                   # RES: curve steps where a call names none


def _outline(s, res):
    """Flat faces of one line of Blender's font at size 1, curves in `res` steps (lettering.letters() draws 3: too many here)."""
    if (s, res) not in _GLYPHS:
        cu = bpy.data.curves.new("txt", "FONT")
        cu.body, cu.resolution_u = s, res
        ob = bpy.data.objects.new("txt", cu)
        bpy.context.scene.collection.objects.link(ob)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        _GLYPHS[s, res] = [[tuple(me.vertices[i].co.xy) for i in p.vertices] for p in me.polygons]
        ev.to_mesh_clear()
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        assert _GLYPHS[s, res], f"no glyphs for {s!r}"
    return _GLYPHS[s, res]


def text(K, s, x, z, h, t, tint=WHITE, max_w=None, back=False, align="CENTER", res=None, tag="hi", layer=0):
    """One line, cap height h, baseline z, squeezed to max_w; returns its width."""
    polys = _outline(s, res or RES)
    xs = [p[0] for q in polys for p in q]
    k, x0, w = h / CAP, min(xs), max(xs) - min(xs)
    kx = min(k, max_w / w) if max_w else k
    at = x - {"LEFT": 0.0, "CENTER": 0.5, "RIGHT": 1.0}[align] * w * kx
    for q in polys:
        patch(K, [(at + (px - x0) * kx, z + pz * k) for px, pz in q], t, tint, back, tag, layer)
    return w * kx


# strokes on a 2 x 4 grid for a word too small to need curves: 2 triangles a stroke
STROKES = {"C": "2404 0400 0020", "A": "0014 1420 0222", "L": "0400 0020", "G": "2404 0400 0020 2022", "R": "0004 0424 2422 2202 1220",
           "Y": "0412 2412 1210"}


def small_word(K, s, x, z, h, w, t, tint, back=False):
    """Word of capitals drawn in straight strokes, height h, width w, from x to the right."""
    pitch, b = w / len(s), h * 0.09
    for i, ch in enumerate(s):
        for st in STROKES[ch].split():
            ax, az, bx, bz = (int(c) for c in st)
            ax, bx = (x + pitch * (i + 0.4 * v) for v in (ax, bx))
            az, bz = (z + h * v / 4 for v in (az, bz))
            d = math.hypot(bx - ax, bz - az)
            nx, nz = -(bz - az) / d * b, (bx - ax) / d * b
            patch(K, [(ax - nx, az - nz), (bx - nx, bz - nz), (bx + nx, bz + nz), (ax + nx, az + nz)], t, tint, back)


# ------------------------------------------------------------ university arms ----
ARMS_RED, ARMS_GOLD, ARMS_INK = (0.72, 0.1, 0.1), (0.98, 0.72, 0.16), (0.1, 0.09, 0.1)
SHIELD = [(0, 0), (0.24, 0.12), (0.38, 0.32), (0.42, 0.6), (0.42, 1.0)]        # right half, foot to top, height 1


def _both(pts):
    return pts + [(-a, b) for a, b in reversed(pts) if a]


def arms(K, x, z, h, t, back=False, small=False, plate=None):
    """University of Calgary arms, foot centre (x, z), height h: red chief with two books and the rose, gold field with the red
    flanks and the black bull's head. small: field, chief and head only. plate: colour of a rim that parts it from a like-coloured slab."""
    def put(pts, rgb, layer, tag="hi"):
        patch(K, [(x + a * h, z + b * h) for a, b in pts], t, rgb, back, tag, layer)

    if plate:
        put(_both([(a * 1.1, -0.05 + b * 1.09) for a, b in SHIELD]), plate, 0)
    put(_both(SHIELD), ARMS_RED, 1, "md")
    put(_both([(0, 0.06), (0.2, 0.17), (0.32, 0.35), (0.355, 0.6), (0.355, 0.68)]), ARMS_GOLD, 2, "md")
    if small:
        put([(0, 0.14), (0.24, 0.62), (-0.24, 0.62)], ARMS_INK, 3)
        return
    for s in (1, -1):
        def side(pts, rgb, layer):
            put([(a * s, b) for a, b in pts], rgb, layer)
        side([(0.14, 0.76), (0.34, 0.76), (0.34, 0.92), (0.14, 0.92)], WHITE, 2)                    # books
        side([(0.05, 0.12), (0.24, 0.24), (0.34, 0.54), (0.2, 0.36)], ARMS_RED, 3)                  # flanks
        side([(0.1, 0.52), (0.26, 0.48), (0.31, 0.64), (0.23, 0.56), (0.1, 0.6)], ARMS_INK, 4)      # horns
    put([(0.06 * math.cos(math.tau * i / 6), 0.84 + 0.06 * math.sin(math.tau * i / 6)) for i in range(6)], WHITE, 2)
    put(_both([(0, 0.17), (0.07, 0.24), (0.14, 0.52), (0.1, 0.6)]), ARMS_INK, 4)                    # bull's head


def lockup(K, x, z, h, t, ink, plate=None, res=2, back=False):
    """Arms with UNIVERSITY OF / CALGARY to their right, foot-left (x, z), arms height h; returns the width."""
    arms(K, x + 0.42 * h, z, h, t, back, plate=plate)
    w = text(K, "CALGARY", x + 1.02 * h, z + 0.1 * h, 0.42 * h, t, ink, back=back, align="LEFT", res=res)
    text(K, "UNIVERSITY OF", x + 1.02 * h, z + 0.65 * h, 0.23 * h, t, ink, max_w=w, back=back, align="LEFT", res=res)
    return 1.02 * h + w


# ---------------------------------------------------------------- monoliths ----
# building monolith, the campus standard in 2025-2026 street level views: white slab with a thin dark cap on a dark blue-grey base
# on a concrete pad, arms and wordmark at the top left, a red tab wrapping the left edge level with the first name line, the name
# left aligned, the code in grey boxes, a faculty in small letters. Sizes against the 0.45 m base [seen]; text heights [seen, scaled]
SLAB, TAB, BASE, CAP_C = (0.91, 0.92, 0.92), (0.8, 0.14, 0.17), (0.2, 0.25, 0.29), (0.35, 0.41, 0.41)
PAD, BOX_C, INK = (0.59, 0.61, 0.6), (0.6, 0.63, 0.65), (0.23, 0.25, 0.27)
CAP_H, PITCH, BOX = 0.055, 0.09, 0.08


def monolith(blocks, h=2.2, w=0.75, d=0.22):
    """blocks: [(name lines, code, red tab, faculty lines), ...] top to bottom; no name lines = a name no photo shows (plain bars)."""
    def draw(K, _beds):
        t, top = d / 2, h - 0.05
        box(K, -w / 2 - 0.12, w / 2 + 0.12, -t - 0.12, t + 0.12, -0.3, 0.08, CONC, PAD, "md")
        box(K, -w / 2 + 0.01, w / 2 - 0.01, -t + 0.01, t - 0.01, -0.3, 0.53, PAINT, BASE, top=False)
        box(K, -w / 2, w / 2, -t, t, 0.53, top, PAINT, SLAB)
        box(K, -w / 2 - 0.005, w / 2 + 0.005, -t - 0.005, t + 0.005, top, h, PAINT, CAP_C, "md")
        for s in (-1, 1):                                                  # dark joint up either edge [seen]
            with K.tinted(CAP_C):
                K.face("hi", PAINT, [(s * (w / 2 + 0.004), y, z) for y, z in ((-0.012, 0.53), (0.012, 0.53), (0.012, top), (-0.012, top))], (s, 0, 0))
        x0 = -w / 2 + 0.1
        for back in (False, True):
            arms(K, x0 + 0.035, top - 0.21, 0.095, t, back, small=True)
            panel(K, x0 + 0.095, x0 + 0.29, top - 0.142, top - 0.126, t, INK, back, "hi")      # UNIVERSITY OF
            small_word(K, "CALGARY", x0 + 0.1, top - 0.198, 0.036, 0.2, t, INK, back)
        z = top - 0.6                                                      # top of the first name line [refs: ~40 % down]
        for lines, code, tab, *sub in blocks:
            if tab:
                for s in (1, -1):                                          # one at the left edge of either face
                    xs = sorted((s * (-w / 2 - 0.006), s * (-w / 2 + 0.055)))
                    ys = sorted((s * (-t - 0.006), s * -0.02))
                    box(K, *xs, *ys, z - 0.065, z + 0.005, PAINT, TAB, "md", top=False)
            for back in (False, True):
                for i, s in enumerate(lines or ("", "")):
                    zb = z - CAP_H - i * PITCH
                    if s:
                        text(K, s, x0, zb, CAP_H, t, INK, max_w=w - 0.16, back=back, align="LEFT")
                    else:
                        panel(K, x0, x0 + (0.42, 0.3)[i], zb, zb + CAP_H, t, INK, back, "hi")
                zb = z - len(lines or "..") * PITCH - 0.02 - BOX
                for j, ch in enumerate(code or ""):
                    bx = x0 + j * (BOX + 0.01)
                    panel(K, bx, bx + BOX, zb, zb + BOX, t, BOX_C, back, "hi")
                    text(K, ch, bx + BOX / 2, zb + (BOX - CAP_H) / 2, CAP_H, t, back=back, layer=1)
                for i, s in enumerate(sub[0] if sub else ()):
                    text(K, s, x0, zb - 0.07 - i * 0.065, 0.042, t, INK, max_w=w - 0.16, back=back, align="LEFT")
            z -= len(lines or "..") * PITCH + (BOX + 0.09 if code else 0.06) + (0.07 * len(sub[0]) if sub else 0)
    return draw


def residence_slab(name, code, address, w=1.05, h=1.75, d=0.3):
    """Precast slab with a white plate let into its head: red tab, hall name, code boxes, address [seen at Glacier and Olympus, Aug 2026]."""
    def draw(K, _beds):
        t = d / 2
        box(K, -w / 2, w / 2, -t, t, -0.3, h, CONC, (0.9, 0.88, 0.84))
        for back in (False, True):
            panel(K, -w / 2 + 0.09, w / 2 - 0.03, h - 0.62, h - 0.16, t, SLAB, back)
            panel(K, -w / 2 + 0.09, -w / 2 + 0.14, h - 0.32, h - 0.23, t, TAB, back, layer=1)
            x = -w / 2 + 0.19
            text(K, name, x, h - 0.32, 0.085, t, INK, back=back, align="LEFT", max_w=0.7, layer=1, res=2)
            for j, ch in enumerate(code):
                panel(K, x + j * 0.1, x + j * 0.1 + 0.085, h - 0.46, h - 0.375, t, BOX_C, back, "hi", 1)
                text(K, ch, x + j * 0.1 + 0.042, h - 0.445, 0.055, t, back=back, layer=2)
            text(K, address, x, h - 0.57, 0.06, t, INK, back=back, align="LEFT", max_w=0.6, layer=1)
    return draw


# ----------------------------------------------------------------- placing ----
def merge(K, sub, m, lay=None):
    """Copy sub's faces into K through matrix m; lay(x, y, z_local) -> z sets heights (beds on the terrain)."""
    for key, faces in sub.parts.items():
        for f, col in zip(faces, sub.cols[key]):
            pts = [m @ Vector(p) for p in f]
            K.parts[key].append([(p.x, p.y, lay(p.x, p.y, q[2]) if lay else p.z) for p, q in zip(pts, f)])
            K.cols[key].append(col)


def inside(p, ring):
    odd = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > p[1]) != (by > p[1]) and p[0] < ax + (p[1] - ay) / (by - ay) * (bx - ax):
            odd = not odd
    return odd


LAWN = -0.2                     # the app draws grass 0.25 m under its terrain, paving on it (osmGround.ts MAP_KINDS)


def assemble(K, sites, centre, paved=()):
    """Draw sites {key: (lat, lon, facing bearing, draw)} into K, each on the viewer terrain (`paved`) or the lawn beside it, none
    inside a building."""
    cx, cy = bk.world(*centre)
    base = bk.terrain_y(cx, cy)
    outlines = json.load(open(os.path.join(MODELS, "..", "data", "osm.json")))["buildings"]
    for key, (lat, lon, bearing, draw) in sites.items():
        for code, b in outlines.items():
            assert not inside((lat, lon), b["ring"]), f"{key} is inside building {code}"
        x, y = bk.world(lat, lon)
        m = Matrix.Translation((x - cx, y - cy, bk.terrain_y(x, y) - base + (0 if key in paved else LAWN))) @ Matrix.Rotation(math.radians(180 - bearing), 4, "Z")
        sub, beds = ak.Kit(), ak.Kit()
        draw(sub, beds)
        merge(K, sub, m)
        merge(K, beds, m, lambda px, py, z: bk.terrain_y(cx + px, cy + py) - base + (LAWN if z > 0 else LAWN - 0.3))


def site_xy(sites, key, centre):
    (x, y), (cx, cy) = bk.world(*sites[key][:2]), bk.world(*centre)
    return x - cx, y - cy, bk.terrain_y(x, y) - bk.terrain_y(cx, cy)


def middle(sites):
    return [round(sum(s[i] for s in sites.values()) / len(sites), 7) for i in (0, 1)]


def close_up(sites, key, centre, away=3.6, side=-15, up=1.4, size=(420, 520), vfov=45):
    """Camera `away` metres in front of a sign, a little to the reader's left."""
    x, y, z = site_xy(sites, key, centre)
    b = math.radians(sites[key][2] - side)
    return ak.sv_cam(x + away * math.sin(b), y + away * math.cos(b), z + up, sites[key][2] - side + 180, 0, vfov, size)


class _Ops:
    """bpy.ops for archkit, its glTF export at 20-bit Draco positions: the signs span 1.4 km (14 bits: 9 cm steps)."""
    def __getattr__(self, name):
        return getattr(bpy.ops, name)

    class export_scene:
        @staticmethod
        def gltf(**kw):
            return bpy.ops.export_scene.gltf(**kw, export_draco_position_quantization=20)


class _Bpy:
    ops = _Ops()

    def __getattr__(self, name):
        return getattr(bpy, name)


# the brief for these two models: triangles, materials (= draw calls) per tier
LIMITS = {"hi": (20_000, 6), "md": (2_500, 6), "lo": (500, 3)}


def run(K, code, out, centre, **kw):
    ak.bpy, ak.LIMITS = _Bpy(), LIMITS
    meta = ak.run(K, code, out, {"centroid_latlon": centre, "osm": None}, 0, LO_MERGE, ao=False, **kw)
    print("SIGNS", code, {k: meta[k] for k in ("triangles", "bytes", "draw_calls")}, {t: meta["lods"][t]["triangles"] for t in ("md", "lo")})
    return meta
