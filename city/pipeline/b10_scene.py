"""Stage 10, inside Blender: assemble the scene. blender -b --python-exit-code 1 -P b10_scene.py -- --out city.blend"""
import argparse
import json
import math
import sys
from pathlib import Path
import bpy
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from config import CACHE, CAMERAS, FAR_HALF, FAR_SHIFT_X, FULL_HALF, OUT, SEED, TIERS

ap = argparse.ArgumentParser(); ap.add_argument("--out", default=str(OUT / "city.blend"))
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
SUN = json.load(open(CACHE / "sunfit.json"))["core"]
rng = np.random.default_rng(SEED)
HAZE = (.40, .56, .80)


def coll(n):
    c = bpy.data.collections.new(n); sc.collection.children.link(c); return c


C = {n: coll(n) for n in ("Ground", "Buildings inner", "Buildings outer", "Trees", "Street", "Cameras", "Library")}


# ---------- materials
class N:
    """Thin node helper: links are passed as sockets, values as values."""
    def __init__(s, tree):
        s.t = tree

    def __call__(s, kind, _p=None, **inp):
        n = s.t.nodes.new(kind)
        for k, v in (_p or {}).items():
            setattr(n, k, v)
        for k, v in inp.items():
            k = int(k[1:]) if k[0] == "i" and k[1:].isdigit() else k.replace("_", " ")
            if isinstance(v, bpy.types.NodeSocket):
                s.t.links.new(v, n.inputs[k])
            else:
                n.inputs[k].default_value = v
        return n

    def math(s, op, a, b=0.):
        return s("ShaderNodeMath", {"operation": op}, i0=a, i1=b).outputs[0]

    def mix(s, f, a, b, blend="MIX"):
        n = s.t.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"; n.blend_type = blend
        ins = [i for i in n.inputs if i.enabled]
        for sock, v in zip(ins, (f, a, b)):
            if isinstance(v, bpy.types.NodeSocket):
                s.t.links.new(v, sock)
            else:
                sock.default_value = v if not isinstance(v, tuple) or len(v) == 4 else (*v, 1)
        return next(o for o in n.outputs if o.enabled)


def haze_group():
    """Aerial perspective for camera rays only: cheap, noise-free stand-in for 100 km of air."""
    g = bpy.data.node_groups.new("Haze", "ShaderNodeTree")
    g.interface.new_socket("Shader", in_out="INPUT", socket_type="NodeSocketShader")
    g.interface.new_socket("Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
    n = N(g); i, o = n("NodeGroupInput"), n("NodeGroupOutput")
    d = n("ShaderNodeCameraData").outputs["View Distance"]
    f = n.math("SUBTRACT", 1., n.math("EXPONENT", n.math("DIVIDE", d, -75000.)))
    f = n.math("MULTIPLY", n.math("MULTIPLY", f, .93), n("ShaderNodeLightPath").outputs["Is Camera Ray"])
    e = n("ShaderNodeEmission", Color=(*HAZE, 1), Strength=.8)
    m = n("ShaderNodeMixShader", i0=f, i1=i.outputs[0], i2=e.outputs[0])
    g.links.new(m.outputs[0], o.inputs[0]); return g


HG = haze_group()


def mat(name):
    m = bpy.data.materials.new(name); t = m.node_tree; t.nodes.clear(); n = N(t)
    m.cycles.emission_sampling = "NONE"  # the haze emits: without this every triangle becomes a lamp (3.5 GB light tree)

    def finish(sh):
        g = n("ShaderNodeGroup", {"node_tree": HG}, i0=sh)
        o = n("ShaderNodeOutputMaterial"); t.links.new(g.outputs[0], o.inputs[0]); return m
    return n, finish


IMG = {}


def image(path, srgb=True):
    if path not in IMG:
        IMG[path] = bpy.data.images.load(str(path)); IMG[path].colorspace_settings.name = "sRGB" if srgb else "Non-Color"
    return IMG[path]


def photo(name, path, roof):
    n, fin = mat(name)
    c = n("ShaderNodeTexImage", {"image": image(path), "extension": "EXTEND"}).outputs[0]
    # lift the photo's own shadows: the scene's sun casts them again
    c = n("ShaderNodeGamma", Color=c, Gamma=.84).outputs[0]
    c = n("ShaderNodeHueSaturation", Saturation=1.04, Value=.64, Color=c).outputs[0]
    rough = .92
    if not roof:
        geo = n("ShaderNodeNewGeometry").outputs["Position"]
        uv = n("ShaderNodeMapping", Vector=geo, Location=(.5, .5, 0), Scale=(.5 / FULL_HALF, .5 / FULL_HALF, 0)).outputs[0]
        w = n("ShaderNodeTexImage", {"image": image(CACHE / "water_mid.png", False), "extension": "CLIP"}, Vector=uv).outputs[0]
        c = n.mix(w, c, n.mix(.55, c, (.03, .09, .12)))
        rough = n.math("SUBTRACT", .92, n.math("MULTIPLY", w, .80))
        wav = n("ShaderNodeTexNoise", Vector=geo, Scale=.35, Detail=4.).outputs[0]
        bump = n("ShaderNodeBump", Strength=n.math("MULTIPLY", w, .12), Height=wav, Distance=.4).outputs[0]
        return fin(n("ShaderNodeBsdfPrincipled", Base_Color=c, Roughness=rough, Normal=bump).outputs[0])
    return fin(n("ShaderNodeBsdfPrincipled", Base_Color=c, Roughness=rough).outputs[0])


def surface(name, tex, scale, rough=.8, metal=0., strength=1.):
    n, fin = mat(name)
    c = n("ShaderNodeAttribute", {"attribute_name": "Col"}).outputs["Color"]
    uv = n("ShaderNodeMapping", Vector=n("ShaderNodeUVMap").outputs[0], Scale=(1 / scale, 1 / scale, 1)).outputs[0]
    kw = {}
    bev = n("ShaderNodeBevel", {"samples": 2}, Radius=.04).outputs[0]  # bevel in the shader, not in geometry
    if tex:
        d = n("ShaderNodeTexImage", {"image": image(CACHE / "assets" / f"{tex}_diff.jpg")}, Vector=uv).outputs[0]
        im = image(CACHE / "assets" / f"{tex}_diff.jpg"); px = np.empty(len(im.pixels), "f4"); im.pixels.foreach_get(px)
        avg = float(px.reshape(-1, 4)[:, :3].mean()) ** 2.2
        g = n("ShaderNodeRGBToBW", Color=d).outputs[0]
        k = n.math("ADD", 1 - strength, n.math("MULTIPLY", g, strength / avg))
        c = n("ShaderNodeVectorMath", {"operation": "SCALE"}, Vector=c, Scale=k).outputs[0]
        nm = n("ShaderNodeTexImage", {"image": image(CACHE / "assets" / f"{tex}_nor.jpg", False)}, Vector=uv).outputs[0]
        nm = n("ShaderNodeNormalMap", Color=nm, Strength=.7).outputs[0]
        nv = n("ShaderNodeVectorMath", {"operation": "ADD"}, i0=nm, i1=bev).outputs[0]
        kw["Normal"] = n("ShaderNodeVectorMath", {"operation": "NORMALIZE"}, i0=nv).outputs[0]
    else:
        kw["Normal"] = bev
    z = n("ShaderNodeTexNoise", Vector=n("ShaderNodeNewGeometry").outputs["Position"], Scale=.12, Detail=5.).outputs[0]  # weathering
    c = n("ShaderNodeVectorMath", {"operation": "SCALE"}, Vector=c, Scale=n.math("ADD", .78, n.math("MULTIPLY", z, .42))).outputs[0]
    return fin(n("ShaderNodeBsdfPrincipled", Base_Color=c, Roughness=rough, Metallic=metal, **kw).outputs[0])


def glass():
    """Window wall: one random blind / lit-room value per pane, clear-coat reflection on top."""
    n, fin = mat("glass")
    col = n("ShaderNodeAttribute", {"attribute_name": "Col"})
    cell = n("ShaderNodeVectorMath", {"operation": "FLOOR"}, i0=n("ShaderNodeUVMap").outputs[0]).outputs[0]
    off = n("ShaderNodeCombineXYZ", Z=n.math("MULTIPLY", col.outputs["Alpha"], 97.)).outputs[0]
    r = n("ShaderNodeTexWhiteNoise", {"noise_dimensions": "3D"}, Vector=n("ShaderNodeVectorMath", {"operation": "ADD"}, i0=cell, i1=off).outputs[0])
    v = r.outputs["Value"]
    dark = n("ShaderNodeVectorMath", {"operation": "SCALE"}, Vector=col.outputs["Color"], Scale=n.math("ADD", .25, n.math("MULTIPLY", v, .6))).outputs[0]
    blind = n.math("GREATER_THAN", v, .80)
    c = n.mix(n.math("MULTIPLY", blind, .65), dark, (.50, .49, .45))
    # each pane is tilted a hair, so reflections break up as on a real facade
    tilt = n("ShaderNodeVectorMath", {"operation": "SCALE"}, Vector=n("ShaderNodeVectorMath", {"operation": "SUBTRACT"}, i0=r.outputs["Color"], i1=(.5, .5, .5)).outputs[0], Scale=.035).outputs[0]
    nn = n("ShaderNodeVectorMath", {"operation": "NORMALIZE"}, i0=n("ShaderNodeVectorMath", {"operation": "ADD"}, i0=n("ShaderNodeNewGeometry").outputs["Normal"], i1=tilt).outputs[0]).outputs[0]
    return fin(n("ShaderNodeBsdfPrincipled", Base_Color=c, Roughness=.06, IOR=1.9, Normal=nn).outputs[0])


def outer_wall():
    """Outer city: plain blocks, windows only in the shader."""
    n, fin = mat("outwall")
    a = n("ShaderNodeAttribute", {"attribute_name": "Col"})
    s = n("ShaderNodeSeparateXYZ", Vector=n("ShaderNodeUVMap").outputs[0])
    u, v = n.math("DIVIDE", s.outputs[0], 2.9), n.math("DIVIDE", s.outputs[1], 3.1)
    fu, fv = n.math("FRACT", u), n.math("FRACT", v)
    win = n.math("MULTIPLY", n.math("MULTIPLY", n.math("GREATER_THAN", fu, .28), n.math("LESS_THAN", fu, .78)), n.math("MULTIPLY", n.math("GREATER_THAN", fv, .34), n.math("LESS_THAN", fv, .80)))
    win = n.math("MULTIPLY", win, n.math("GREATER_THAN", v, 0.))
    cell = n("ShaderNodeCombineXYZ", X=n.math("FLOOR", u), Y=n.math("FLOOR", v), Z=n.math("MULTIPLY", a.outputs["Alpha"], 53.)).outputs[0]
    r = n("ShaderNodeTexWhiteNoise", {"noise_dimensions": "3D"}, Vector=cell).outputs["Value"]
    g = n.mix(r, (.03, .045, .06), (.14, .18, .21))
    return fin(n("ShaderNodeBsdfPrincipled", Base_Color=n.mix(win, a.outputs["Color"], g), Roughness=n.math("SUBTRACT", .8, n.math("MULTIPLY", win, .68))).outputs[0])


def leaf(name, lo, hi):
    n, fin = mat(name)
    r = n("ShaderNodeObjectInfo").outputs["Random"]
    c = n.mix(r, lo, hi)
    z = n("ShaderNodeTexWhiteNoise", {"noise_dimensions": "3D"}, Vector=n("ShaderNodeVectorMath", {"operation": "SNAP"}, i0=n("ShaderNodeNewGeometry").outputs["Position"], i1=(.6, .6, .6)).outputs[0]).outputs["Value"]
    c = n("ShaderNodeHueSaturation", Value=n.math("ADD", .7, n.math("MULTIPLY", z, .6)), Color=c).outputs[0]
    a = n("ShaderNodeBsdfDiffuse", Color=c).outputs[0]; b = n("ShaderNodeBsdfTranslucent", Color=c).outputs[0]
    return fin(n("ShaderNodeMixShader", i0=.35, i1=a, i2=b).outputs[0])


M = dict(glass=glass(), concrete=surface("concrete", "concrete", 4., .85, strength=.6), brick=surface("brick", "brick", 2.2, .85, strength=.8), stucco=surface("stucco", "stucco", 3., .9, strength=.4),
         metal=surface("metal", None, 1., .38, .55), gravel=surface("gravel", "gravel", 3., .95, strength=.7), outwall=outer_wall())


# ---------- imagery tiles: smallest tier that covers a point wins
TILES = []
for t in ("core", "sharp", "mid"):
    h, _, _, k = TIERS[t]; s = 2 * h / k
    TILES += [(t, f"{i}{j}", -h + s * i, h - s * (j + 1), s) for j in range(k) for i in range(k)]


def tile_of(xy):
    out = np.full(len(xy), -1)
    for i, (_, _, x, y, s) in enumerate(TILES):
        m = (out < 0) & (xy[:, 0] >= x) & (xy[:, 0] < x + s) & (xy[:, 1] >= y) & (xy[:, 1] < y + s); out[m] = i
    out[out < 0] = len(TILES) - 1
    return out


def photo_slots(roof):
    return [photo(f"photo_{'roof' if roof else 'ground'}_{t}_{g}", CACHE / f"img_{t}_{g}.jpg", roof) for t, g, *_ in TILES]


RM, GM = photo_slots(True), photo_slots(False)


# ---------- meshes
def mesh(name, v, n, c, mats, uv=None, col=None, mi=None, smooth=False):
    me = bpy.data.meshes.new(name); n = np.asarray(n, "i4")
    me.vertices.add(len(v)); me.vertices.foreach_set("co", np.asarray(v, "f4").ravel())
    me.loops.add(len(c)); me.loops.foreach_set("vertex_index", np.asarray(c, "i4"))
    me.polygons.add(len(n)); me.polygons.foreach_set("loop_start", np.concatenate([[0], np.cumsum(n)[:-1]]).astype("i4"))
    if uv is not None:
        me.uv_layers.new(name="UVMap").data.foreach_set("uv", np.asarray(uv, "f4").ravel())
    if col is not None:
        me.attributes.new("Col", "BYTE_COLOR", "FACE").data.foreach_set("color", np.asarray(col, "f4").ravel())
    for m in mats:
        me.materials.append(m)
    if mi is not None:
        me.polygons.foreach_set("material_index", np.asarray(mi, "i4"))
    me.update(calc_edges=True)
    me.polygons.foreach_set("use_smooth", np.full(len(n), smooth))
    return me


def split(name, v, n, c, mats, uv, col, mi, size, where, smooth=False):
    """Cut a mesh into square tiles, so a render loads only what its camera sees. All faces share one corner count."""
    k = int(n[0]); F = np.asarray(c).reshape(-1, k); key = np.floor(v[F, :2].mean(1) / size).astype(int)
    _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); order = np.argsort(inv, kind="stable")
    for j, f in enumerate(np.split(order, np.flatnonzero(np.diff(inv[order])) + 1)):
        used, loc = np.unique(F[f], return_inverse=True)
        obj(mesh(f"{name}_{j:03d}", v[used], np.full(len(f), k), loc.ravel(), mats, uv.reshape(-1, k, 2)[f], None if col is None else col[f], None if mi is None else mi[f], smooth), where)


def obj(me, c):
    o = bpy.data.objects.new(me.name, me); C[c].objects.link(o); return o


tot = 0
for p in sorted((CACHE / "mesh").glob("b_*.npz")):
    k = p.stem[2:]; d = np.load(p); uv = d["uv"]; mi = None; mats = [M.get(k)]
    if k in ("roof", "houseroof", "outroof"):
        st = np.concatenate([[0], np.cumsum(d["n"])[:-1]]); ti = tile_of(np.add.reduceat(uv, st) / d["n"][:, None])
        org = np.array([(x, y) for _, _, x, y, _ in TILES]); sz = np.array([s for *_, s in TILES])
        uv = (uv - np.repeat(org[ti], d["n"], 0)) / np.repeat(sz[ti], d["n"])[:, None]; mi = ti; mats = RM
    out = k.startswith("out"); cn = np.repeat(d["n"], d["n"])
    for q in np.unique(d["n"]):  # tiles need one corner count each: triangles and quads go separately
        f, l = d["n"] == q, cn == q
        split(f"bldg_{k}_{q}", d["v"][l], d["n"][f], np.arange(int(l.sum())), mats, uv[l], d["c"][f], None if mi is None else mi[f],
              1000. if out else 500., "Buildings outer" if out else "Buildings inner")
    tot += int((d["n"] - 2).sum())
print("building tris", tot)


def terrain(name, z, half, step, cx, mats, cut=0, lower=0.):
    n = z.shape[0]; x = cx - half + (np.arange(n) + .5) * step; y = half - (np.arange(n) + .5) * step
    X, Y = np.meshgrid(x, y); V = np.column_stack([X.ravel(), Y.ravel(), z.ravel() - lower])
    r, q = np.mgrid[0:n - 1, 0:n - 1]; a = (r * n + q).ravel()
    F = np.stack([a, a + n, a + n + 1, a + 1], 1); ctr = V[F, :2].mean(1)
    if cut:
        F, ctr = (w[np.maximum(abs(ctr[:, 0]), abs(ctr[:, 1])) > cut] for w in (F, ctr))
    P = V[F, :2].reshape(-1, 2)
    if name == "far":
        mi = None; uv = (P - [cx - half, -half]) / (2 * half)
    else:
        mi = tile_of(ctr); uv = P.copy()
        for i, (_, _, ox, oy, s) in enumerate(TILES):
            w = np.repeat(mi == i, 4); uv[w] = (P[w] - [ox, oy]) / s
    split(f"ground_{name}", V, np.full(len(F), 4), F.ravel(), mats, uv, None, mi, 10000. if name == "far" else 1000., "Ground", True)


terrain("inner", np.load(CACHE / "terr_inner.npy"), 2000, 4., 0, GM)
terrain("full", np.load(CACHE / "terr_full.npy"), 7000, 16., 0, GM, 1980, .25)
terrain("far", np.load(CACHE / "terr_far.npy"), FAR_HALF, 120., FAR_SHIFT_X, [photo("photo_far", CACHE / "img_far_00.jpg", True)], 6600)


# ---------- trees: unit-height prototypes, instanced
bark = surface("bark", None, 1., .95); LV = [leaf("leaf", (.085, .165, .035), (.19, .26, .07)), leaf("needle", (.035, .085, .045), (.07, .13, .075))]


def tree(i, conifer, cards):
    V, F, MI = [], [], []

    def tube(a, b, r0, r1, k=6):
        a, b = np.array(a), np.array(b); d = (b - a) / np.linalg.norm(b - a); s = np.cross(d, [.3, .9, .1]); s /= np.linalg.norm(s); t = np.cross(d, s); o = len(V)
        for c, r in ((a, r0), (b, r1)):
            V.extend(c + r * (math.cos(w) * s + math.sin(w) * t) for w in np.arange(k) * 2 * math.pi / k)
        F.extend((o + j, o + (j + 1) % k, o + k + (j + 1) % k, o + k + j) for j in range(k)); MI.extend([0] * k)

    def card(p, nrm, w, h):
        nrm = nrm / np.linalg.norm(nrm); s = np.cross(nrm, rng.normal(size=3)); s /= np.linalg.norm(s); t = np.cross(nrm, s); o = len(V)
        V.extend((p - s * w, p - t * h * .6, p + s * w, p + t * h)); F.append((o, o + 1, o + 2, o + 3)); MI.append(1)
    if conifer:
        tube((0, 0, 0), (0, 0, .95), .018, .004)
        for _ in range(cards):
            z = rng.beta(1.1, 1.5) * .9 + .07; R = .20 * (1 - z) ** .85 + .008; a = rng.uniform(0, 2 * math.pi); r = R * rng.uniform(.45, 1.05)
            d = np.array([math.cos(a), math.sin(a), 0]); card(np.array([*(d[:2] * r), z - r * .35]), d * .5 + [0, 0, 1], .016, .035)
    else:
        tube((0, 0, 0), (0, 0, .42), .022, .014)
        k = rng.integers(7, 11); bl = []
        for j in range(k):
            a = j * 2.4 + rng.uniform(-.4, .4); r = rng.uniform(.10, .24) if j else 0; z = rng.uniform(.27, .78) if j else .80
            c = np.array([r * math.cos(a), r * math.sin(a), z]); bl.append((c, rng.uniform(.13, .19))); tube((0, 0, .3), c, .010, .003, 4)
        for _ in range(cards):
            c, R = bl[rng.integers(k)]; d = rng.normal(size=3); d /= np.linalg.norm(d)
            card(c + d * R * rng.uniform(.6, 1.) * [1, 1, .85], d + rng.normal(size=3) * .5, .020, .026)
    F_ = np.array(F); me = mesh(f"tree_{'c' if conifer else 'd'}{i}", np.array(V), np.full(len(F_), 4), F_.ravel(), [bark, LV[conifer]], mi=MI, col=np.tile([.10, .075, .05, .5], (len(F_), 1)))
    return bpy.data.objects.new(me.name, me)


def scatter(name, protos, pts, scale, rot, idx, where):
    pc = bpy.data.collections.new(f"{name}_protos"); C["Library"].children.link(pc)
    for o in protos:
        pc.objects.link(o)
    me = bpy.data.meshes.new(name); me.vertices.add(len(pts)); me.vertices.foreach_set("co", np.asarray(pts, "f4").ravel())
    me.attributes.new("scl", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.asarray(scale, "f4").ravel())
    me.attributes.new("rot", "FLOAT", "POINT").data.foreach_set("value", np.asarray(rot, "f4"))
    me.attributes.new("idx", "INT", "POINT").data.foreach_set("value", np.asarray(idx, "i4"))
    g = bpy.data.node_groups.new(name, "GeometryNodeTree")
    g.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry"); g.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    n = N(g); i, o = n("NodeGroupInput"), n("NodeGroupOutput")
    at = lambda nm, ty: next(s for s in n("GeometryNodeInputNamedAttribute", {"data_type": ty}, Name=nm).outputs if s.enabled)
    ci = n("GeometryNodeCollectionInfo", Collection=pc, Separate_Children=True, Reset_Children=True).outputs[0]
    eu = n("FunctionNodeEulerToRotation", i0=n("ShaderNodeCombineXYZ", Z=at("rot", "FLOAT")).outputs[0]).outputs[0]
    ip = n("GeometryNodeInstanceOnPoints", Points=i.outputs[0], Instance=ci, Pick_Instance=True, Instance_Index=at("idx", "INT"), Rotation=eu, Scale=at("scl", "FLOAT_VECTOR"))
    g.links.new(ip.outputs[0], o.inputs[0])
    ob = obj(me, where); ob.modifiers.new("scatter", "NODES").node_group = g
    print(name, len(pts)); return ob


T = np.load(CACHE / "trees.npy"); near = np.maximum(abs(T[:, 0]), abs(T[:, 1])) < 1700
for tag, sel, cards in (("trees_near", near, 3200), ("trees_far", ~near, 260)):
    t = T[sel]; con = t[:, 4] > 0; pr = [tree(f"{tag[6]}{i}", 0, cards) for i in range(5)] + [tree(f"{tag[6]}{i}", 1, cards) for i in range(3)]
    pr.sort(key=lambda o: o.name)  # Collection Info orders children by name: conifers first
    idx = np.where(con, rng.integers(0, 3, len(t)), rng.integers(3, 8, len(t)))
    h = t[:, 3] * 1.04; w = np.where(con, h * rng.uniform(.9, 1.25, len(t)), np.clip(h, 4.5, 16) * rng.uniform(1.0, 1.35, len(t)))
    if tag == "trees_far":
        w *= 1.35
    scatter(tag, pr, t[:, :3] - [0, 0, .1], np.column_stack([w, w, h]), rng.uniform(0, 6.28, len(t)), idx, "Trees")

if (CACHE / "lamps.npy").exists():
    L = np.load(CACHE / "lamps.npy"); V, F = [], []
    for a, b in (((-.07, -.07, 0), (.07, .07, 8)), ((-.07, -.06, 7.9), (1.8, .06, 8.02)), ((1.3, -.16, 7.82), (2.0, .16, 7.95))):
        o = len(V); V += [(x, y, z) for z in (a[2], b[2]) for x, y in ((a[0], a[1]), (b[0], a[1]), (b[0], b[1]), (a[0], b[1]))]
        F += [(o, o + 3, o + 2, o + 1), (o + 4, o + 5, o + 6, o + 7)] + [(o + j, o + (j + 1) % 4, o + 4 + (j + 1) % 4, o + 4 + j) for j in range(4)]
    F = np.array(F); lm = bpy.data.objects.new("lamp", mesh("lamp", np.array(V), np.full(len(F), 4), F.ravel(), [M["metal"]], col=np.tile([.25, .26, .27, .5], (len(F), 1)), uv=np.zeros((len(F) * 4, 2))))
    scatter("lamps", [lm], L, np.ones((len(L), 3)), rng.uniform(0, 6.28, len(L)), np.zeros(len(L)), "Street")
bpy.context.view_layer.layer_collection.children["Library"].exclude = True

# ---------- sun, sky
az, el = math.radians(SUN["sun_az"]), math.radians(SUN["sun_el"])
sl = bpy.data.lights.new("Sun", "SUN"); sl.energy = 4.6; sl.angle = math.radians(.6); sl.color = (1., .90, .76)
so = bpy.data.objects.new("Sun", sl); sc.collection.objects.link(so); so.rotation_euler = (math.pi / 2 - el, 0, math.pi - az)
w = bpy.data.worlds.new("World"); sc.world = w; w.node_tree.nodes.clear(); n = N(w.node_tree)
sky = n("ShaderNodeTexSky")
for ty in ("MULTIPLE_SCATTERING", "NISHITA", "SINGLE_SCATTERING"):
    try:
        sky.sky_type = ty; break
    except TypeError:
        pass
sky.sun_disc = False; sky.sun_elevation = el; sky.sun_rotation = az; sky.altitude = 1100
hd = bpy.data.images.load(str(CACHE / "assets" / "sky.hdr")); W_, H_ = hd.size
px = np.empty(W_ * H_ * 4, "f4"); hd.pixels.foreach_get(px); lum = px.reshape(H_, W_, 4)[..., :3].sum(2); su = np.unravel_index(lum.argmax(), lum.shape)[1] / W_
phi = (.5 - su) * 2 * math.pi - (math.pi / 2 - az)
mp = n("ShaderNodeMapping", Vector=n("ShaderNodeTexCoord").outputs["Generated"], Rotation=(0, 0, phi))
cam_sky = n("ShaderNodeBackground", Color=n("ShaderNodeTexEnvironment", {"image": hd}, Vector=mp.outputs[0]).outputs[0], Strength=1.25)
# the same haze that covers far land also covers the lowest sky, so the horizon has no hard step
elev = n("ShaderNodeSeparateXYZ", Vector=n("ShaderNodeTexCoord").outputs["Generated"]).outputs[2]
blue = n("ShaderNodeBackground", Color=n("ShaderNodeHueSaturation", Saturation=1.35, Color=sky.outputs[0]).outputs[0], Strength=.10)
cam_sky = n("ShaderNodeMixShader", i0=.62, i1=cam_sky.outputs[0], i2=blue.outputs[0])  # thins the photographed clouds over a clear sky
hz = n.math("EXPONENT", n.math("DIVIDE", n.math("MAXIMUM", elev, 0.), -.075))
cam_sky = n("ShaderNodeMixShader", i0=n.math("MULTIPLY", hz, .93), i1=cam_sky.outputs[0], i2=n("ShaderNodeBackground", Color=(*HAZE, 1), Strength=.8).outputs[0])
lit = n("ShaderNodeBackground", Color=n("ShaderNodeHueSaturation", Saturation=.72, Color=sky.outputs[0]).outputs[0], Strength=.17)
mx = n("ShaderNodeMixShader", i0=n("ShaderNodeLightPath").outputs["Is Camera Ray"], i1=lit.outputs[0], i2=cam_sky.outputs[0])
o = n("ShaderNodeOutputWorld"); w.node_tree.links.new(mx.outputs[0], o.inputs[0])

# ---------- cameras, render settings
from mathutils import Vector
for name, (p, q, f) in CAMERAS.items():
    cd = bpy.data.cameras.new(name); cd.lens = f; cd.clip_start = 5; cd.clip_end = 200000
    c = bpy.data.objects.new(name, cd); C["Cameras"].objects.link(c); c.location = p; c.rotation_euler = (Vector(q) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
sc.camera = bpy.data.objects["hero"]
sc.unit_settings.system = "METRIC"; sc.render.engine = "CYCLES"; sc.view_settings.view_transform = "AgX"
try:
    sc.view_settings.look = "AgX - High Contrast"
except TypeError as e:
    print(e)
bpy.ops.wm.save_as_mainfile(filepath=args.out, compress=True); print("saved", args.out)
