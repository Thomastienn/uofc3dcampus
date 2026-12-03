"""Cameras for archkit, numpy only (no bpy): the tight default overview and Street View matches.
A camera is (loc, target, lens_mm) as mk.render takes it (36 mm horizontal sensor).

    python3 models/_tools/archcams.py      # self-check
"""

import math

import numpy as np


def overview(K, bearing=225.0, elev=35.0, size=(640, 480), fill=0.9, lens=35.0, tags=("lo", "md", "hi")):
    """Oblique camera from compass `bearing` (225 = from the SW), `elev` degrees above the horizon,
    aimed so the Kit's faces (those `tags`) fill `fill` of the frame."""
    pts = np.array([p for (t, _), fs in K.parts.items() if t in tags for f in fs for p in f])
    b, e = math.radians(bearing), math.radians(elev)
    fwd = -np.array([math.sin(b) * math.cos(e), math.cos(b) * math.cos(e), math.sin(e)])
    right = np.cross(fwd, (0, 0, 1))
    right /= np.linalg.norm(right)
    up = np.cross(right, fwd)
    th = fill * 18.0 / lens                       # tan of the filled half-width
    tv = th * size[1] / size[0]
    c = (pts.min(0) + pts.max(0)) / 2
    for _ in range(3):                            # fit the distance, then re-centre on the image extents
        q = pts - c
        x, y, d = q @ right, q @ up, q @ fwd
        dist = max(np.max(np.abs(x) / th - d), np.max(np.abs(y) / tv - d))
        px, py = x / (dist + d), y / (dist + d)
        c = c + right * (px.max() + px.min()) / 2 * dist + up * (py.max() + py.min()) / 2 * dist
    return (tuple(c - fwd * dist), tuple(c), lens)


def sv_cam(x, y, z, heading, pitch, vfov, size=(768, 480)):
    """Camera matching a Google Street View screenshot of aspect size[0]:size[1]. From the pano URL
    `@lat,lon,3a,<vfov>y,<heading>h,<tilt>t`: `y` is the VERTICAL fov, pitch = tilt - 90.
    x, y from the pano lat/lon in the model frame; z = LiDAR ground at the pano + ~2.5 m."""
    h, p = math.radians(heading), math.radians(pitch)
    d = (math.sin(h) * math.cos(p), math.cos(h) * math.cos(p), math.sin(p))
    lens = 18.0 / (size[0] / size[1] * math.tan(math.radians(vfov) / 2))
    return (((x, y, z), (x + 50 * d[0], y + 50 * d[1], z + 50 * d[2]), lens), size)


def _selfcheck():
    import modelkit as mk
    from archgeo import Kit, prism
    K = Kit()
    prism(K, mk.rect(30, -10, 40, 20), 0, 15, "wall", "roof")
    size = (640, 480)
    loc, target, lens = overview(K, size=size)
    corners = [(x, y, z) for x in (10, 50) for y in (-20, 0) for z in (0, 15)]
    px = mk.project((*loc, *mk.look_euler(loc, target), lens), corners, size)
    lo, hi = px.min(0), px.max(0)
    assert np.all(lo >= -1) and np.all(hi <= np.array(size) + 1), (lo, hi)
    assert max((hi[0] - lo[0]) / size[0], (hi[1] - lo[1]) / size[1]) > 0.88, (lo, hi)
    assert loc[0] < target[0] and loc[1] < target[1] and loc[2] > target[2]           # from the SW, above
    (l, t, ln), _ = sv_cam(0, 0, 2.5, 90, 0, 60, (1600, 1000))
    assert t[0] > 49 and abs(ln - 18 / (1.6 * math.tan(math.radians(30)))) < 1e-9
    print("archcams self-check ok:", np.round(loc, 1).tolist(), np.round(lo).tolist(), np.round(hi).tolist())


if __name__ == "__main__":
    _selfcheck()
