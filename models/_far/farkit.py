"""Shared parts and pipeline for the far-campus exteriors (QB, GA, RAOIC, RAOL, DTC): gable roofs,
observatory domes, dishes, sloped faces, export and the kept work.blend.

Frame: models/_tools/TEMPLATE.md (+X east, +Y north, +Z up, z = 0 the ground floor). These sites are
outside the terrain grid, so the ground is locally flat; the viewer draws the map fills 0.75-0.95 m
below the building base, so everything standing on the ground gets a skirt down to SKIRT.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

SKIRT = -1.0
MAP_GROUND = -0.83                  # ground plane of the reference renders (middle of the map fills)
UP = (0.0, 0.0, 1.0)
SKIRT_TINT = (0.55, 0.53, 0.50)


def sheet(B, pts, tile, tint=(1, 1, 1), facing=None, u=(1, 0, 0), v=UP):
    """Planar polygon (3-D points) on a trim tile: U runs along `u` at real scale, V stretches the
    strip over the polygon's extent along `v`."""
    uvs = B.uv_flat(tile, pts)
    if uvs is None:
        dot = lambda p, a: p[0] * a[0] + p[1] * a[1] + p[2] * a[2]
        us, vs = [dot(p, u) for p in pts], [dot(p, v) for p in pts]
        width = mk.TRIM["tiles"][tile]["width_m"]
        k, span = math.floor(min(us) / width), (max(vs) - min(vs)) or 1
        lo, hi = B.strip(tile)
        uvs = [(a / width - k, lo + (b - min(vs)) / span * (hi - lo)) for a, b in zip(us, vs)]
    f = B.face(pts, uvs, tint, facing=facing)
    if len(pts) > 4:
        mk.bmesh.ops.triangulate(B.bm, faces=[f])


def wpoly(W, uz, tile, tint=(1, 1, 1), off=0.0):
    """Polygon in a wall's plane from (u, z) points, facing outward."""
    sheet(W.B, [W.p(u, off, z) for u, z in uz], tile, tint, facing=(*W.n, 0), u=(*W.d, 0))


def skirt(B, ring, tint=SKIRT_TINT):
    for W in mk.walls(B, ring):
        W.quad(0, None, SKIRT, 0, "neutral", tint=tint)


def box(B, ring, z1, tile, tint=(1, 1, 1), roof="roof_membrane", roof_tint=(0.85, 0.85, 0.86)):
    """Flat-roofed block standing on the ground."""
    skirt(B, ring)
    mk.extrude(B, ring, [(0, z1, tile, tint)], roof=None)
    B.poly(ring, z1, roof, tint=roof_tint)


def slab(B, top, thick, tile, tint, edge=(0.9, 0.9, 0.9), ridge=False):
    """Roof plane with thickness: `top` is a quad (eave first); adds the underside and edges.
    ridge: the third edge meets the other slope, so it gets no face."""
    low = [(x, y, z - thick) for x, y, z in top]
    slope = tuple(b - a for a, b in zip(top[0], top[3]))
    along = tuple(b - a for a, b in zip(top[0], top[1]))
    n = math.hypot(*along)
    sheet(B, top, tile, tint, facing=UP, u=tuple(c / n for c in along), v=slope)
    sheet(B, low, "neutral", (0.5, 0.5, 0.5), facing=(0, 0, -1))
    mid = [sum(p[i] for p in top) / 4 for i in range(3)]
    for i in range(4):
        if ridge and i == 2:
            continue
        j = (i + 1) % 4
        out = tuple((top[i][k] + top[j][k]) / 2 - mid[k] if k < 2 else 0 for k in range(3))
        sheet(B, [top[i], top[j], low[j], low[i]], "neutral", edge, facing=out)


def gable(B, cx, cy, lx, ly, angle, eave, ridge, wall, wall_tint, roof, roof_tint,
          over=0.4, edge=(0.9, 0.9, 0.9)):
    """Gabled block: lx along the ridge, ly across, turned `angle` degrees CCW. Returns the walls
    (south, east gable, north, west gable) of the unturned block."""
    ring = mk.rect(cx, cy, lx, ly, angle)
    skirt(B, ring)
    walls = mk.walls(B, ring)
    for i, W in enumerate(walls):
        W.quad(0, None, 0, eave, wall, tint=wall_tint)
        if i % 2:
            wpoly(W, [(0, eave), (W.L, eave), (W.L / 2, ridge)], wall, wall_tint)
    a = math.radians(angle)

    def at(x, y, z):
        return (cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a), z)

    hx, hy = lx / 2 + over, ly / 2 + over
    drop = (ridge - eave) * over / (ly / 2)
    lift = 0.1                              # the slab thickness: its underside sits on the wall tops
    for s in (-1, 1):
        slab(B, [at(-hx, s * hy, eave - drop + lift), at(hx, s * hy, eave - drop + lift),
                 at(hx, 0, ridge + lift), at(-hx, 0, ridge + lift)], lift, roof, roof_tint, edge, ridge=True)
    return walls


def circle(c, r, n):
    return [(c[0] + r * math.cos(2 * math.pi * i / n), c[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def cylinder(B, c, r, z0, z1, tile, tint=(1, 1, 1), n=20, top=None):
    ring = circle(c, r, n)
    for i, W in enumerate(mk.walls(B, ring)):
        sheet(B, [W.p(0, 0, z0), W.p(W.L, 0, z0), W.p(W.L, 0, z1), W.p(0, 0, z1)], tile, tint,
              facing=(*W.n, 0), u=(*W.d, 0))
    if top:
        B.poly(ring, z1, top, tint=tint)


def _dome_pt(c, r, z0, az, el):
    return (c[0] + r * math.cos(el) * math.cos(az), c[1] + r * math.cos(el) * math.sin(az), z0 + r * math.sin(el))


def dome(B, c, r, z0, tint=(0.95, 0.96, 0.98), tile="metal_seam", n=20, rings=5):
    """Hemisphere with its base at z0; the seam tile gives the meridian ribs."""
    lo, hi = B.strip(tile)
    width = mk.TRIM["tiles"][tile]["width_m"]
    for k in range(rings):
        e0, e1 = (math.pi / 2 * i / rings for i in (k, k + 1))
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            pts = [_dome_pt(c, r, z0, a0, e0), _dome_pt(c, r, z0, a1, e0)]
            u1 = 2 * math.pi * r / n / width
            vk = lambda j: lo + (hi - lo) * j / rings
            uvs = [(0, vk(k)), (u1, vk(k))]
            if k < rings - 1:
                pts += [_dome_pt(c, r, z0, a1, e1), _dome_pt(c, r, z0, a0, e1)]
                uvs += [(u1, vk(k + 1)), (0, vk(k + 1))]
            else:
                pts.append((c[0], c[1], z0 + r))
                uvs.append((u1 / 2, hi))
            out = tuple(sum(p[j] for p in pts) / len(pts) - (c[0], c[1], z0)[j] for j in range(3))
            B.face(pts, uvs, tint, facing=out)


def slit(B, c, r, z0, bearing, width, tile, tint=(1, 1, 1), back=50, steps=8):
    """Shutter strip over a dome from the base on the `bearing` side (compass degrees) across the
    zenith, ending `back` degrees above the horizon on the far side."""
    az = math.radians(90 - bearing)
    d, s = (math.cos(az), math.sin(az)), (-math.sin(az), math.cos(az))
    R = r + 0.09
    end = math.pi - math.radians(back)

    def pt(t, side):
        h = R * math.cos(t)
        return (c[0] + d[0] * h + s[0] * side, c[1] + d[1] * h + s[1] * side, z0 + R * math.sin(t))

    for i in range(steps):
        t0, t1 = 0.06 + (end - 0.06) * i / steps, 0.06 + (end - 0.06) * (i + 1) / steps
        pts = [pt(t0, -width / 2), pt(t0, width / 2), pt(t1, width / 2), pt(t1, -width / 2)]
        out = (d[0] * math.cos((t0 + t1) / 2), d[1] * math.cos((t0 + t1) / 2), math.sin((t0 + t1) / 2))
        sheet(B, pts, tile, tint, facing=out)


def dish(B, c, r, z, bearing, elev, n=12, depth=0.35):
    """Parabolic dish on a pole: a closed shallow double cone tilted toward (bearing, elev)."""
    az, el = math.radians(90 - bearing), math.radians(elev)
    f = (math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el))
    s = (-math.sin(az), math.cos(az), 0.0)
    t = (f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0])
    o = (c[0], c[1], z)
    rim = [tuple(o[j] + r * (math.cos(a) * s[j] + math.sin(a) * t[j]) for j in range(3))
           for a in (2 * math.pi * i / n for i in range(n))]
    for apex, sign, tile in ((-depth, 1, "white"), (-depth - 0.3, -1, "metal_light")):
        tip = tuple(o[j] + apex * f[j] for j in range(3))
        for i in range(n):
            sheet(B, [rim[i], rim[(i + 1) % n], tip], tile, facing=tuple(sign * v for v in f))
    cylinder(B, c, 0.22, SKIRT, z - 0.2, "grey_mid", n=8)


def door(W, u, width, height, panes=0, pane_w=0.55, off=0.05, tint=(0.97, 0.97, 0.96)):
    """White sectional overhead door with its seam lines and a row of `panes` small windows."""
    W.quad(u, u + width, 0, height, "neutral", off=off, tint=tint)
    for i in range(1, 5):
        z = height * i / 5
        W.quad(u, u + width, z - 0.015, z + 0.015, "grey_mid", off=off + 0.03)
    for i in range(panes):
        a = u + width * (i + 0.5) / panes - pane_w / 2
        W.quad(a, a + pane_w, height * 0.63, height * 0.77, "glass_black", off=off + 0.04)


# Rothney from the Cowboy Trail (RAOIC/refs/ref1_rao_w.jpg): (point in the RAOIC model frame, pixel at 768 x 572)
RAO_REF = (768, 572)
_RAO_PTS = [((-1.27, 12.42, 6.8), (55, 271.5)), ((-9.1, 12.45, 6.8), (102.5, 264)), ((-9.02, -14.81, 4.4), (465, 305)),
            ((33.93, -39.43, 11.5), (567.5, 232.5)), ((35.99, -34.33, 6.6), (492.5, 297.5)),
            ((31.87, -44.53, 6.6), (643.5, 297.5)), ((17.13, -43.33, 8.6), (704, 266)),
            ((17.86, -41.52, 6.8), (678, 287.5)), ((16.4, -45.14, 6.8), (729, 287.5))]
RAOL_IN_RAOIC = (28.03, -38.13)


def rao_camera(origin=(0.0, 0.0)):
    """Camera of that photo in the frame whose origin sits at `origin` in the RAOIC frame."""
    world = [(x - origin[0], y - origin[1], z) for (x, y, z), _ in _RAO_PTS]
    guess = ((-826 - origin[0], 300 - origin[1], -11), (10 - origin[0], -20 - origin[1], 3), 589.0)
    fit = mk.fit_camera(world, [p for _, p in _RAO_PTS], RAO_REF, guess=guess, iters=200)
    assert fit["rms_px"] < 5, fit
    return fit


def run(here, build, height, cameras=None, refs=0, name=None, notes="", overview=None, render=True):
    """build(B) -> export <CODE>.glb, meta.json, work.blend and the renders into `here`.
    cameras: name -> (camera, (w, h)); overview: camera replacing the default one."""
    import bpy

    code = os.path.basename(here)
    O = mk.load_outlines(code, os.path.join(here, "refpack", "plans", "outlines.json"))
    mk.reset()
    B = mk.Builder()
    build(B)
    obj = mk.finish(B, code)
    path = mk.export_glb(obj, os.path.join(here, f"{code}.glb"))
    meta = mk.write_meta(here, code, O, height, mk.budget(path), refs, name=name, notes=notes)
    bpy.context.preferences.filepaths.save_version = 0          # no work.blend1
    blend = os.path.join(here, "work.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
    bpy.ops.file.make_paths_relative()                          # textures as //../_shared/
    bpy.ops.wm.save_mainfile(compress=True)
    if render:
        ground, _ = mk.render_setup()
        ground.location.z = MAP_GROUND
        out = os.path.join(here, "renders")
        mk.render(os.path.join(out, "overview.png"), overview or mk.overview_cam(O, height), (960, 720))
        for view, (cam, size) in (cameras or {}).items():
            loc = cam["loc"] if isinstance(cam, dict) else cam[0]
            ground.hide_render = loc[2] < MAP_GROUND        # a photo taken from downhill: no flat ground there
            mk.render(os.path.join(out, f"{view}.png"), cam, size)
    return meta
