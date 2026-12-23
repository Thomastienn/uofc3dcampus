"""Sculpted human figures for modelkit statues: lofted limbs fused by a voxel remesh, so muscles, hands and faces keep
their shape (blobkit's metaballs round everything off). Used by ART_L_STRADDLE, ART_OLYMPIC_ARCH, ART_NATURE_MYSTERY.

    import figurekit as fk
    v, f = fk.sculpt(fk.person(joints), tris=900, focus=[(head, 0.16, 1.0)])
    blobkit.add(B, v, f, lambda c, n: BRONZE, tile="metal_light")

A part is a closed loft: [(centre, half width, half depth), ...] plus the direction its width points in.
Metres, a person about 1.72 m tall; `k` scales the whole body.
"""

import math

import bpy
import numpy as np

SIDES = 14


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) or 1)


def loft(secs, side, cap=1.0):
    """Closed tube through the sections with rounded ends (cap: their bulge) -> (verts, faces). `side`: where half widths point."""
    C = [np.asarray(s[0], float) for s in secs]
    m = len(C)
    t0, t1 = unit(C[1] - C[0]), unit(C[-1] - C[-2])
    r0, r1 = min(secs[0][1:]), min(secs[-1][1:])
    grow = lambda s, t, r, a: (np.asarray(s[0], float) + t * r * cap * math.sin(a), s[1] * math.cos(a), s[2] * math.cos(a))
    full = ([grow(secs[0], -t0, r0, a) for a in (1.35, 0.7)] + [(C[i], secs[i][1], secs[i][2]) for i in range(m)] +
            [grow(secs[-1], t1, r1, a) for a in (0.7, 1.35)])
    T = [t0, t0] + [unit(C[min(i + 1, m - 1)] - C[max(i - 1, 0)]) for i in range(m)] + [t1, t1]
    verts, faces = [], []
    for (c, a, b), t in zip(full, T):
        s = unit(np.asarray(side, float) - np.dot(side, t) * t)
        d = np.cross(t, s)
        verts += [c + a * math.cos(q) * s + b * math.sin(q) * d for q in np.arange(SIDES) * 2 * math.pi / SIDES]
    n = len(full)
    for i in range(n - 1):
        for j in range(SIDES):
            k = (j + 1) % SIDES
            faces.append([i * SIDES + j, i * SIDES + k, (i + 1) * SIDES + k, (i + 1) * SIDES + j])
    faces += [list(range(SIDES))[::-1], [(n - 1) * SIDES + j for j in range(SIDES)]]
    return verts, faces


def ball(c, r, up=(0, 0, 1), side=(1, 0, 0)):
    """Ellipsoid; r = (half width along side, half depth, half height along up)."""
    a, b, h = (r, r, r) if np.isscalar(r) else r
    c, u = np.asarray(c, float), unit(up)
    return loft([(c + u * h * math.sin(q), a * math.cos(q), b * math.cos(q)) for q in np.linspace(-1.35, 1.35, 8)], side, cap=0.1)


def leg(hip, knee, ankle, toe, side, k=1.0):
    """Thigh, calf and foot. `side`: across the leg (the knee axis)."""
    hip, knee, ankle, toe = (np.asarray(p, float) for p in (hip, knee, ankle, toe))
    shin = unit(ankle - knee)
    bk = unit(np.cross(side, shin))                         # calf side: away from the toes
    if np.dot(bk, toe - ankle) > 0:
        bk = -bk
    L = lambda a, b, t, off=0.0: a + (b - a) * t + bk * off * k
    s = lambda *x: [(c, a * k, b * k) for c, a, b in x]
    out = [loft(s((hip, .082, .090), (L(hip, knee, .25), .084, .092), (L(hip, knee, .55), .074, .082), (L(hip, knee, .85), .055, .060),
                  (knee, .050, .054), (L(knee, ankle, .12, .006), .048, .050), (L(knee, ankle, .3, .018), .056, .059),
                  (L(knee, ankle, .5, .012), .045, .048), (L(knee, ankle, .78, .002), .031, .034), (ankle, .031, .034)), side)]
    f = unit(toe - ankle)
    ln = np.linalg.norm(toe - ankle)
    if np.dot(f, shin) > 0.8:                               # pointed foot: in line with the shin
        out.append(loft(s((ankle, .031, .036), (ankle + f * ln * .35, .034, .034), (ankle + f * ln * .7, .036, .022), (toe, .026, .011)), side))
    else:
        heel = ankle + shin * .045 * k + bk * .035 * k
        out += [loft(s((heel, .028, .028), (ankle + (toe - ankle) * .35 + shin * .015 * k, .034, .034),
                       (ankle + (toe - ankle) * .75, .042, .022), (toe, .034, .013)), side),
                loft(s((ankle - shin * .03 * k, .031, .034), (heel, .028, .032)), side)]
    return out


def arm(shoulder, elbow, wrist, tip, palm, k=1.0, spread=0.25, curl=None):
    """Upper arm, forearm and an open hand from wrist towards tip; `palm`: normal of the palm.
    curl: direction the last finger joints bend to (a grip over an edge)."""
    S, E, W, tip = (np.asarray(p, float) for p in (shoulder, elbow, wrist, tip))
    L = lambda a, b, t: a + (b - a) * t
    s = lambda *x: [(c, a * k, b * k) for c, a, b in x]
    d = unit(tip - W)
    pn = unit(np.asarray(palm, float) - np.dot(palm, d) * d)
    w = np.cross(pn, d)
    out = [loft(s((S, .052, .052), (L(S, E, .22), .053, .056), (L(S, E, .5), .046, .050), (L(S, E, .85), .037, .038), (E, .036, .037),
                  (L(E, W, .22), .044, .040), (L(E, W, .55), .036, .032), (W, .027, .020)), w)]
    ln = np.linalg.norm(tip - W)
    out.append(loft(s((W, .026, .017), (W + d * ln * .22, .036, .015), (W + d * ln * .48, .039, .013)), w))
    for i in range(4):
        o = (i - 1.5) / 1.5
        a = W + d * ln * .46 + w * o * .029 * k
        fd = unit(d + w * o * spread)
        fl = ln * (.54 - .07 * abs(o + .3))
        b = a + fd * fl * .5
        c = b + (unit(fd * .35 + np.asarray(curl, float)) if curl is not None else fd) * fl * .5
        out.append(loft(s((a, .0095, .0095), (b, .009, .009), (c, .0075, .0075)), w))
    for sg in ((1,) if np.dot(w, S - E) >= 0 else (-1,)):    # thumb
        a = W + d * ln * .16 + w * sg * .026 * k
        out.append(loft(s((a, .012, .012), (a + unit(d * .7 + w * sg * .7) * ln * .24, .010, .010), (a + unit(d * .85 + w * sg * .5) * ln * .4, .008, .008)), pn))
    return out


def head(c, fwd, up, k=1.0, hair=0.006):
    """Head with brow, nose, eyes, lips, chin, ears and a cap of hair; c = its middle, 0.115 k from crown and chin."""
    u = unit(up)
    f = unit(np.asarray(fwd, float) - np.dot(fwd, u) * u)
    s = np.cross(u, f)
    c = np.asarray(c, float)
    p = lambda a, b, z: c + (f * a + s * b + u * z) * k
    r = lambda *x: [(q, a * k, b * k) for q, a, b in x]
    out = [ball(p(-.010, 0, .032), np.array((.072, .090, .078)) * k, u, s),
           loft(r((p(.014, 0, .055), .064, .062), (p(.018, 0, .006), .064, .054), (p(.018, 0, -.022), .064, .057), (p(.020, 0, -.050), .060, .053),
                  (p(.026, 0, -.078), .048, .044), (p(.036, 0, -.098), .028, .028)), s),
           loft(r((p(.060, -.040, .022), .007, .011), (p(.075, -.018, .026), .007, .010), (p(.077, 0, .024), .008, .008), (p(.075, .018, .026), .007, .010),
                  (p(.060, .040, .022), .007, .011)), u),                                                                          # brow
           loft(r((p(.075, 0, .022), .007, .009), (p(.085, 0, -.010), .007, .011), (p(.088, 0, -.025), .011, .010)), s),           # nose
           loft(r((p(.056, -.026, -.056), .003, .008), (p(.068, 0, -.052), .004, .009), (p(.056, .026, -.056), .003, .008)), u),   # lips
           loft(r((p(.055, -.020, -.065), .003, .008), (p(.065, 0, -.066), .005, .009), (p(.055, .020, -.065), .003, .008)), u),
           ball(p(.056, 0, -.092), np.array((.017, .013, .012)) * k, u, s)]
    for e in (-1, 1):
        out += [ball(p(.060, e * .029, .005), np.array((.013, .010, .007)) * k, u, s),                                              # eye
                ball(p(.046, e * .036, -.020), np.array((.020, .017, .013)) * k, u, s),                                             # cheek
                loft(r((p(-.008, e * .071, .022), .016, .008), (p(-.006, e * .072, -.022), .009, .007)), f)]                        # ear
    if hair:
        h = hair
        out += [ball(p(-.022, 0, .038), np.array((.074 + h, .086 + h, .084 + h)) * k, unit(u - .25 * f), s),
                ball(p(-.052, 0, -.012), np.array((.058 + h, .050 + h, .062)) * k, u, s)]
    return out


def torso(pelvis, waist, chest, neck, hips, shoulders, k=1.0, front=(0, 0, 1)):
    """Pelvis to neck base; hips, shoulders = (left, right) joint positions."""
    P, W, C, N = (np.asarray(p, float) for p in (pelvis, waist, chest, neck))
    hl, hr, sl, sr = (np.asarray(p, float) for p in (*hips, *shoulders))
    s = unit(unit(hl - hr) + unit(sl - sr))
    r = lambda *x: [(q, a * k, b * k) for q, a, b in x]
    out = [loft(r((P, .135, .088), (P + (W - P) * .5, .132, .090), (W, .118, .082), (W + (C - W) * .5, .134, .094), (C, .150, .102),
                  (C + (N - C) * .5, .132, .084), (N, .060, .052)), s)]
    for j, h in ((sl, hl), (sr, hr)):
        out += [loft(r((N + (j - N) * .15 + (N - C) * .12, .040, .040), (N + (j - N) * .6, .042, .044), (j, .050, .052)), unit(N - C)),
                loft(r((C + (j - N) * .45, .066, .074), (N + (j - N) * .72 - (N - C) * .28, .050, .058)), s),                      # chest, shoulder blade
                ball(h * .8 + P * .2 + unit(W - P) * .012 * k, .086 * k),
                ball(j, np.array((.056, .056, .060)) * k)]
    return out


def neck(base, head_c, side, k=1.0):
    b, h = np.asarray(base, float), np.asarray(head_c, float)
    return [loft([(b, .058 * k, .054 * k), (b + (h - b) * .35, .046 * k, .046 * k), (b + (h - b) * .8, .046 * k, .046 * k)], side)]


def sculpt(parts, tris, voxel=0.007, smooth=2, focus=()):
    """Fuse the parts, smooth the seams, decimate to about `tris` -> (verts (N, 3), faces).
    focus: [(centre, radius, weight 0..0.95)] keeps more triangles there."""
    verts, faces = [], []
    for v, f in parts:
        n = len(verts)
        verts += [tuple(p) for p in v]
        faces += [[i + n for i in q] for q in f]
    me = bpy.data.meshes.new("figure")
    me.from_pydata(verts, [], faces)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("figure", me)
    bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new("remesh", "REMESH")
    mod.mode, mod.voxel_size, mod.adaptivity = "VOXEL", voxel, 0.0
    mod = ob.modifiers.new("smooth", "SMOOTH")
    mod.factor, mod.iterations = 0.5, smooth

    def bake():
        dg = bpy.context.evaluated_depsgraph_get()
        out = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        ob.modifiers.clear()
        ob.data = out
        return out
    out = bake()
    n = sum(len(p.vertices) - 2 for p in out.polygons)
    if n > tris:
        mod = ob.modifiers.new("dec", "DECIMATE")
        mod.ratio, mod.use_collapse_triangulate = tris / n, True
        if focus:
            co = np.array([v.co[:] for v in out.vertices])
            w = np.zeros(len(co))
            for c, r, a in focus:
                w = np.maximum(w, min(a, 0.95) * (np.linalg.norm(co - np.asarray(c, float), axis=1) < r))
            g = ob.vertex_groups.new(name="keep")
            for a in np.unique(w[w > 0]):
                g.add([int(i) for i in np.where(w == a)[0]], float(a), "REPLACE")
            mod.vertex_group, mod.invert_vertex_group, mod.vertex_group_factor = "keep", True, 1.0
        out = bake()
    v = np.array([x.co[:] for x in out.vertices])
    f = [list(p.vertices) for p in out.polygons]
    bpy.data.objects.remove(ob)
    return v, f
