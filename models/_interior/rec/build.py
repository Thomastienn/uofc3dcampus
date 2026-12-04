"""Active Living (Kinesiology A/B) fixtures, from the photos listed in data/interiors/rec.json (each place's refs).

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/rec/build.py

Colours sampled from the UCalgary Active Living photos (magick -crop ... -scale 1x1), sizes from known sizes in them
(door 2.1 m, bench 0.45 m, stability ball 0.65 m). No logos or text: the viewer draws the name boards.
Same frame and pipeline as ../build_interior.py (+X across, -Y front, +Z up, origin on the floor).
Writes <name>.glb here, rec.blend (all models laid out for hand editing; a rebuild overwrites it) and renders/.
"""

import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import build_interior as bi  # noqa: E402

PALETTE = {
    "al_red": "B6302E",      # Active Living red frames (racks, plate tree)
    "al_black": "26272B",    # equipment frames, rubber
    "al_grey": "6F7378",     # bike bases, console plastic
    "al_tyre": "3E434B",     # tractor tyre
    "al_blue": "1563C2",     # stability balls
    "al_orange": "C8642A",   # slam ball bands
    "al_wood": "C9A06A",     # racquet-centre benches (light slats)
    "al_navy": "2B3346",     # bench legs
    "al_maroon": "6A2A33",   # stacking chairs
    "al_silver": "B9BCBF",   # spin bike flywheel
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})


def ring(M, r0, r1, z0, z1, colour, n=12):
    """Flat ring (tyre) round the origin: outer r1, inner r0, z0..z1; no bottom."""
    P = [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        (a, b), (c, d) = P[i], P[(i + 1) % n]
        m = (a + c) / 2, (b + d) / 2
        M.face([(r1 * a, r1 * b, z0), (r1 * c, r1 * d, z0), (r1 * c, r1 * d, z1), (r1 * a, r1 * b, z1)], colour, (*m, 0))
        M.face([(r0 * a, r0 * b, z0), (r0 * c, r0 * d, z0), (r0 * c, r0 * d, z1), (r0 * a, r0 * b, z1)], colour, (-m[0], -m[1], 0))
        M.face([(r0 * a, r0 * b, z1), (r1 * a, r1 * b, z1), (r1 * c, r1 * d, z1), (r0 * c, r0 * d, z1)], colour, (0, 0, 1))


def wheel(M, cy, cz, r, x0, x1, colour, n=10):
    """Disc standing in the YZ plane (axle along X), x0..x1 thick: two faces and the rim."""
    P = [(cy + r * math.cos(2 * math.pi * i / n), cz + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    M.face([(x0, y, z) for y, z in P], colour, (-1, 0, 0))
    M.face([(x1, y, z) for y, z in P], colour, (1, 0, 0))
    for i in range(n):
        (a, b), (c, d) = P[i], P[(i + 1) % n]
        M.face([(x0, a, b), (x0, c, d), (x1, c, d), (x1, a, b)], colour, (0, (a + c) / 2 - cy, (b + d) / 2 - cz))


def ball(M, cx, cy, cz, r, colour, nu=8, nv=4):
    """Low-poly UV sphere."""
    def p(i, j):
        t, f = math.pi * j / nv, 2 * math.pi * i / nu
        return (cx + r * math.sin(t) * math.cos(f), cy + r * math.sin(t) * math.sin(f), cz + r * math.cos(t))
    for j in range(nv):
        for i in range(nu):
            q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]
            if j == 0:
                q = [q[0], q[2], q[3]]
            elif j == nv - 1:
                q = q[:3]
            c = [sum(v[k] for v in q) / len(q) for k in range(3)]
            M.face(q, colour, (c[0] - cx, c[1] - cy, c[2] - cz))


# ---------------------------------------------------------------- Gold Fitness Alcove (KNA 109A) ----
def gfa_tyre(M):
    """Tractor tyre for flips, lying flat: 1.2 m across, 0.32 m high (news banner: about a third of a person)."""
    ring(M, 0.3, 0.6, 0, 0.32, "al_tyre")


def gfa_sled(M):
    """Push sled (banner, on the turf): black base 0.9 x 0.6, two upright posts 1.1 m with a cross bar."""
    M.box(-0.3, 0.3, -0.45, 0.45, 0, 0.08, "al_black", skip=("-z",))
    for x in (-0.22, 0.18):
        M.box(x, x + 0.05, -0.05, 0.0, 0.08, 1.1, "al_black", skip=("-z",))
    M.box(-0.22, 0.23, -0.05, 0.0, 0.7, 0.75, "al_black", skip=("-x", "+x"))


def gfa_rack(M):
    """Storage rack along the side wall (banner, run photo): red frame 2.0 x 0.55 x 1.45, black med balls and
    slam balls on three shelves, four blue stability balls on top."""
    for x in (-1.0, -0.05, 0.95):
        for y in (-0.27, 0.22):
            M.box(x, x + 0.05, y, y + 0.05, 0, 1.5, "al_red", skip=("-z",))
    for z in (0.35, 0.8, 1.4):
        M.box(-0.995, 0.995, -0.265, 0.265, z, z + 0.05, "al_black")
    for i in range(5):  # med balls, left bay, middle shelf
        ball(M, -0.85 + i * 0.17, 0, 0.92, 0.08, "al_black", nu=6, nv=3)
    for i in range(3):  # slam balls with orange bands, right bay, middle shelf
        ball(M, 0.2 + i * 0.25, 0, 0.94, 0.11, "al_orange" if i == 1 else "al_black", nu=6, nv=3)
    for i in range(4):  # kettlebells / small balls, bottom shelf
        ball(M, -0.75 + i * 0.5, 0, 0.48, 0.12, "al_black", nu=6, nv=3)
    for x, r in ((-0.72, 0.27), (-0.2, 0.27), (0.3, 0.32), (0.75, 0.32)):
        ball(M, x, 0, 1.45 + r, r, "al_blue")


def gfa_plates(M):
    """Plate tree (banner, right foreground): red base and post, black bumper plates on four horns."""
    M.box(-0.35, 0.35, -0.3, 0.3, 0, 0.06, "al_red", skip=("-z",))
    M.box(-0.04, 0.04, -0.04, 0.04, 0.06, 1.25, "al_red", skip=("-z",))
    for z in (0.35, 0.85):
        M.box(-0.3, 0.3, -0.025, 0.025, z - 0.025, z + 0.025, "al_red")
        for s in (-1, 1):
            wheel(M, 0, z, 0.22, min(s * 0.12, s * 0.2), max(s * 0.12, s * 0.2), "al_black")


def gfa_treadmill(M):
    """Curved sprint treadmill (run photo, hero): 1.8 x 0.8 deck with a concave black belt, black loop handle 1.5 m
    with its console at the front (-Y)."""
    for x in (-0.42, 0.32):
        M.box(x, x + 0.1, -0.9, 0.9, 0, 0.35, "al_black", skip=("-z",))
    M.box(-0.32, 0.32, -0.9, 0.9, 0.1, 0.18, "al_grey", skip=("-z",))
    for y0, y1 in ((-0.89, -0.5), (0.5, 0.89)):  # raised ends of the concave belt
        M.box(-0.31, 0.31, y0, y1, 0.18, 0.28, "al_grey", skip=("-z",))
    for x in (-0.42, 0.37):
        M.box(x, x + 0.05, -0.85, -0.8, 0.35, 1.52, "al_black")
    M.box(-0.37, 0.37, -0.85, -0.8, 1.45, 1.5, "al_black", skip=("-x", "+x"))
    M.box(-0.15, 0.15, -0.9, -0.82, 1.5, 1.72, "al_black", skip=("-z",))


def gfa_skierg(M):
    """Ski erg on its floor stand (hero): base 0.6 x 1.2, column 2.1 m, monitor on top facing -Y."""
    M.box(-0.3, 0.3, -0.6, 0.6, 0, 0.06, "al_black", skip=("-z",))
    M.box(-0.1, 0.1, 0.35, 0.5, 0.06, 2.1, "al_black", skip=("-z",))
    M.box(-0.12, 0.12, 0.25, 0.35, 1.75, 1.95, "al_grey")


def gfa_vkr(M):
    """Knee raise / dip station (hero, by the front windows): red side frames 2.2 m, black back pad and arm pads, user
    faces the front (-Y)."""
    for x in (-0.5, 0.45):
        M.box(x - 0.005, x + 0.055, -0.55, 0.55, 0, 0.06, "al_red", skip=("-z",))
        M.box(x, x + 0.05, 0.3, 0.36, 0.06, 2.22, "al_red", skip=("-z",))
        M.box(x + 0.01, x + 0.04, -0.45, -0.39, 0.06, 0.55, "al_red", skip=("-z",))
        M.box(x + 0.005, x + 0.045, -0.45, 0.3, 0.55, 0.6, "al_red")
        M.box(x - 0.04, x + 0.09, -0.15, 0.3, 1.3, 1.4, "al_black")
    for z in (1.2, 2.15):
        M.box(-0.45, 0.45, 0.3, 0.36, z, z + 0.05, "al_red", skip=("-x", "+x"))
    M.box(-0.2, 0.2, 0.22, 0.3, 0.9, 1.6, "al_black")


# ---------------------------------------------------------------- Racquet Centre (KNB 160Z) ----
def rc_spinbike(M):
    """Indoor cycle (racquet-centre photo, three in the corridor): grey T base 1.1 m, black frame, silver flywheel at
    the front (-Y), saddle 0.95 m, handlebars 1.15 m."""
    for y in (-0.5, 0.45):
        M.box(-0.28, 0.28, y, y + 0.07, 0, 0.06, "al_grey", skip=("-z",))
    M.box(-0.04, 0.04, -0.5, 0.5, 0.06, 0.12, "al_grey", skip=("-z",))
    wheel(M, -0.3, 0.35, 0.25, -0.025, 0.025, "al_silver", n=10)  # crosses the base bar and the front post
    M.box(-0.04, 0.04, -0.15, 0.2, 0.12, 0.55, "al_black", skip=("-z",))
    M.box(-0.03, 0.03, 0.1, 0.16, 0.55, 0.95, "al_black")
    M.box(-0.1, 0.1, 0.05, 0.3, 0.95, 1.0, "al_black")
    M.box(-0.03, 0.03, -0.45, -0.39, 0.12, 1.1, "al_black", skip=("-z",))
    M.box(-0.25, 0.25, -0.5, -0.38, 1.1, 1.15, "al_black")


def rc_bench(M):
    """Corridor bench (racquet-centre photo): five light wood slats 1.2 x 0.4 at 0.45 m on two navy U legs."""
    for i in range(5):
        y = -0.2 + i * 0.08
        M.box(-0.6, 0.6, y + 0.005, y + 0.075, 0.38, 0.45, "al_wood")
    for x in (-0.48, 0.43):
        M.box(x + 0.005, x + 0.045, -0.17, -0.12, 0, 0.33, "al_navy", skip=("-z", "+z"))
        M.box(x + 0.005, x + 0.045, 0.12, 0.17, 0, 0.33, "al_navy", skip=("-z", "+z"))
        M.box(x, x + 0.05, -0.17, 0.17, 0.33, 0.38, "al_navy")


def rc_chair(M):
    """Stacking chair (racquet-centre photo, two by the far wall): maroon seat and back, black legs."""
    for x in (-0.22, 0.18):
        for y in (-0.22, 0.18):
            M.box(x, x + 0.04, y, y + 0.04, 0, 0.45, "al_black", skip=("-z",))
    M.box(-0.24, 0.24, -0.24, 0.24, 0.45, 0.5, "al_maroon")
    M.box(-0.23, 0.23, 0.2, 0.24, 0.5, 0.88, "al_maroon")


MODELS = (gfa_tyre, gfa_sled, gfa_rack, gfa_plates, gfa_treadmill, gfa_skierg, gfa_vkr,
          rc_spinbike, rc_bench, rc_chair)


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()
    cam = bi.render_setup()
    stats, objs = {}, []
    for build in MODELS:
        M = bi.Mesh()
        build(M)
        obj = bi.finish(M, build.__name__, mats)
        path = os.path.join(HERE, f"{build.__name__}.glb")
        bi.export(obj, path)
        stats[build.__name__] = bi.check(path)
        objs.append(obj)
    for i, obj in enumerate(objs):
        obj.location = ((i % 6) * 2.4 - 6, (i // 6) * 2.6, 0)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1000, 600
    bi.render(cam, os.path.join(HERE, "renders", "rec.png"), (-1.5, -11, 6), (0, 1.3, 0.8), lens=35)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "rec.blend"), compress=True)
    for k, v in stats.items():
        print("REC", k, v["triangles"], v["bytes"])


if __name__ == "__main__":
    main()
