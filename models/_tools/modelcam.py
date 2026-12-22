"""Camera fitting and render helpers for modelkit (re-exported there as mk.fit_camera, mk.render, ...)."""

import fcntl
import math
import os

import numpy as np

try:
    import bpy
except ImportError:          # plain python: only the numpy helpers are usable
    bpy = None

if bpy and bpy.app.background:      # one headless build at a time on this machine; the lock goes with the process
    os.makedirs(os.path.expanduser("~/.cache"), exist_ok=True)
    _turn = open(os.path.expanduser("~/.cache/campusfinder-blender.lock"), "w")
    try:
        fcntl.flock(_turn, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print("waiting for another Blender build to finish", flush=True)
        fcntl.flock(_turn, fcntl.LOCK_EX)


def pick_device(scene):
    """Previews: Cycles on the NVIDIA card when a headless Blender finds one, else the CPU. Same picture, about a
    twentieth of the CPU time. Bakes that ship in a model (mk.bake_ao) stay on the CPU, so their bytes do not change."""
    scene.cycles.device = "CPU"
    if not bpy.app.background:      # an open Blender: leave the user's preferences alone
        return
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "OPTIX"
    except TypeError:               # a Blender built without it
        return
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    if any(d.use for d in prefs.devices):
        scene.cycles.device = "GPU"
        scene.cycles.denoising_use_gpu = True


# -------------------------------------------------------------------- camera ----
def euler_matrix(rx, ry, rz):
    """Blender XYZ euler -> world-from-camera rotation."""
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


def look_euler(loc, target, roll=0.0):
    d = np.subtract(target, loc)
    return (math.atan2(math.hypot(d[0], d[1]), -d[2]), roll, math.atan2(d[1], d[0]) - math.pi / 2)


def project(params, pts, size):
    """params = (x, y, z, rx, ry, rz, lens_mm); 36 mm horizontal sensor, centred principal
    point. World points (n, 3) -> pixels (n, 2), x right, y down."""
    loc, eul, lens = np.array(params[:3]), params[3:6], params[6]
    pc = (np.asarray(pts, float) - loc) @ euler_matrix(*eul)     # = R^T (p - loc)
    f = lens / 36.0 * size[0]
    return np.stack([size[0] / 2 + f * pc[:, 0] / -pc[:, 2], size[1] / 2 - f * pc[:, 1] / -pc[:, 2]], 1)


def _dlt_guess(world, px, size):
    """Camera centre and look direction from a 3x4 DLT (>= 6 non-coplanar points)."""
    A = []
    for (X, Y, Z), (u, v) in zip(world, px):
        A.append([X, Y, Z, 1, 0, 0, 0, 0, -u * X, -u * Y, -u * Z, -u])
        A.append([0, 0, 0, 0, X, Y, Z, 1, -v * X, -v * Y, -v * Z, -v])
    P = np.linalg.svd(np.array(A))[2][-1].reshape(3, 4)
    C = np.linalg.svd(P)[2][-1]
    C = C[:3] / C[3]
    M = P[:, :3]
    axis = np.linalg.det(M) * M[2]                       # principal axis, pointing forward
    return C, C + axis / np.linalg.norm(axis) * 50


def fit_camera(world, px, size, guess=None, iters=60):
    """Fit a camera to point correspondences (Levenberg-Marquardt, numpy only).
    world: (n, 3) model-frame metres; px: (n, 2) photo pixels at `size` (w, h), x right, y down.
    guess: (loc, target, lens_mm) or None (DLT start, needs >= 6 non-coplanar points).
    Returns {loc, target, lens, roll, euler, rms_px}; feed it to render()."""
    world, px = np.asarray(world, float), np.asarray(px, float)
    assert len(world) >= 4, "need >= 4 correspondences"
    if guess is None:
        loc, target = _dlt_guess(world, px, size)
        lens = 35.0
    else:
        loc, target, lens = guess
    x = np.array([*loc, *look_euler(loc, target), lens], float)
    res = lambda x: (project(x, world, size) - px).ravel()
    lam = 1e-3
    r = res(x)
    for _ in range(iters):
        J = np.empty((r.size, 7))
        for k in range(7):
            h = 1e-4 if k in (3, 4, 5) else 1e-3
            dx = np.zeros(7); dx[k] = h
            J[:, k] = (res(x + dx) - r) / h
        g, H = J.T @ r, J.T @ J
        while True:
            step = np.linalg.solve(H + lam * np.diag(np.diag(H) + 1e-9), -g)
            r2 = res(x + step)
            if r2 @ r2 < r @ r:
                x, r, lam = x + step, r2, lam * 0.3
                break
            lam *= 10
            if lam > 1e8:
                break
        if lam > 1e8 or np.abs(step).max() < 1e-7:
            break
    R = euler_matrix(*x[3:6])
    fwd = -R[:, 2]
    return {"loc": x[:3].tolist(), "target": (x[:3] + fwd * 50).tolist(), "lens": float(x[6]),
            "euler": x[3:6].tolist(), "roll": float(x[4]), "rms_px": float(np.sqrt(np.mean(r.reshape(-1, 2) ** 2) * 2))}


# -------------------------------------------------------------------- render ----
SKY, SUN = 0.7, 2.6   # calibrated: 64 % grey on a sunlit wall renders 64 %


def render_setup(scene=None, samples=32):
    """Cycles (on the GPU when there is one), neutral sky + white sun, dark-green ground; returns the temporary objects. A sunlit wall renders in its
    own library colour. Env MK_GROUND: ground height in metres (default 0), for views of storeys below z = 0."""
    scene = scene or bpy.context.scene
    scene.render.engine = "CYCLES"
    pick_device(scene)
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = 0
    world = bpy.data.worlds.new("World")
    scene.world = world
    nt = world.node_tree
    bg = nt.nodes["Background"]
    bg.inputs["Color"].default_value = (0.86, 0.93, 1.0, 1)  # near neutral: a warm or blue sky shifts every colour against the photo
    bg.inputs["Strength"].default_value = SKY
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = SUN
    sun.rotation_euler = (math.radians(50), 0, math.radians(-30))  # from the SSW, as in most photos
    scene.collection.objects.link(sun)
    gm = bpy.data.meshes.new("ground")
    z = float(os.environ.get("MK_GROUND") or 0) - 0.02
    gm.from_pydata([(-800, -800, z), (800, -800, z), (800, 800, z), (-800, 800, z)], [], [(0, 1, 2, 3)])
    mat = bpy.data.materials.new("ground")
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.14, 0.16, 0.13, 1)
    gm.materials.append(mat)
    ground = bpy.data.objects.new("ground", gm)
    scene.collection.objects.link(ground)
    return [ground, sun]


def render(path, cam, size=(640, 480)):
    """Render one view to path (png). cam: (loc, target, lens_mm) or a fit_camera() dict.
    Call render_setup() once before."""
    scene = bpy.context.scene
    c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(c)
    if isinstance(cam, dict):
        c.location, c.rotation_euler, lens = cam["loc"], cam["euler"], cam["lens"]
    else:
        loc, target, lens = cam
        c.location, c.rotation_euler = loc, look_euler(loc, target)
    c.data.lens = lens
    c.data.sensor_fit = "HORIZONTAL"
    c.data.sensor_width = 36.0
    c.data.clip_end = 3000
    scene.camera = c
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.filepath = path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(c)
    return path


def overview_cam(outlines, height_m, bearing_deg=225.0, elev_deg=30.0):
    """Default oblique view: from the given compass bearing (225 = from SW), framing the footprint."""
    pts = np.array(outlines["osm_footprint"] or [p for f in outlines["floors"].values() for g in f["polygons"] for p in g["exterior"]])
    r = max(np.abs(pts).max(), height_m) * 3.5
    b, e = math.radians(bearing_deg), math.radians(elev_deg)
    loc = (r * math.sin(b) * math.cos(e), r * math.cos(b) * math.cos(e), r * math.sin(e))
    return (loc, (0.0, 0.0, height_m * 0.35), 35.0)
