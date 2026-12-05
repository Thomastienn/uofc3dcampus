"""Lab furniture for rooms of Astra type LAB, WET LAB, COMPUTER LAB and MULTIMEDIA LAB.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/labs/build.py

Shapes and colours from the reference photos in local/refs/rooms/<type>/ (not committed; URLs and credits in
docs/research/rooms.md). Sizes are the model contract in REFERENCE.md "Labs"; the photos fix the shapes.
Same frame and pipeline as ../build_interior.py (+X across, -Y front, +Z up, origin on the floor at the footprint
centre). Desks: the user sits on +Y and faces -Y; wall pieces (fume hood) have their back on +Y.
h in the contract is the work surface: monitors, faucets and turrets stand above it.
No logos or text. Writes <name>.glb here, labs.blend (a rebuild overwrites it) and renders/labs.png.
"""

import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import build_interior as bi  # noqa: E402

PALETTE = {
    "lab_maple": "D9A86C",   # butcher-block bench top (lab/ucalgary_abb_power_lab_tables.jpg)
    "lab_frame": "EDEDEA",   # white steel bench frame (same photo)
    "lab_epoxy": "C9CCCE",   # light grey epoxy worktop (wet_lab/eeel_chem_lab_island_sinks_tomarban.jpg)
    "lab_cab": "F2F2F0",     # white base cabinets, fume hood body (same photo)
    "lab_door": "E2E3E1",    # cabinet door and drawer fronts, a shade darker than the carcass (same photo)
    "lab_yellow": "E8C21E",  # yellow drawer fronts (wet_lab/eeel_chem_lab_projection_tomarban.jpg)
    "lab_pull": "2B2B2D",    # black recessed pulls (same photo)
    "lab_kick": "3A3B3D",    # toe kick (island photo, in shadow: estimate)
    "lab_steel": "B8BCBF",   # sinks, faucets, turrets (island photo)
    "lab_basin": "8E9295",   # basin floor in shade (island photo, estimate)
    "lab_hoodin": "D3D6D7",  # fume hood liner (island photo, hoods on the back wall, estimate)
    "lab_black": "222222",   # stool seat and base (island photo, lower left)
    "pc_top": "D9CBB0",      # beige laminate desk top and panels (computer_lab/generic_carleton_kroeger_computer_lab.jpg)
    "pc_frame": "2A2A2A",    # black steel desk frame (same photo)
    "pc_mon": "1A1A1A",      # monitor body, keyboard (same photo)
    "pc_screen": "2E3338",   # screen glass, a shade lighter so it reads (estimate)
    "mm_top": "EEEEEA",      # white bench top (multimedia_lab/ucalgary_iaml_banner.jpg)
    "mm_birch": "D8B98A",    # birch base panels and cubbies (same photo)
    "mm_hood": "1C1C1C",     # black monitor hood (same photo)
    "mm_alu": "C9CACC",      # iMac aluminium body (estimate: the photo shows mostly black monitors)
    "mm_keys": "E6E6E3",     # MIDI keyboard body (same photo)
    "mm_ivory": "F7F7F4",    # white keys (estimate)
    "mm_box": "3A3A3A",      # audio interface in the cubby (estimate)
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})

# name: (w, d, h, triangle budget, h is the top of the whole model rather than the work surface)
CONTRACT = {
    "rm_labbench": (1.8, 0.9, 0.9, 60, True),
    "rm_island": (4.0, 1.5, 0.92, 600, False),
    "rm_fumehood": (1.8, 0.9, 2.4, 400, True),
    "rm_stool": (0.4, 0.4, 0.65, 60, True),
    "rm_pcdesk": (1.5, 0.75, 0.74, 400, False),
    "rm_mmstation": (1.35, 0.9, 0.74, 400, False),
}


# ------------------------------------------------------------------ shared shape helpers (studios/build.py too) ----
def hexa(M, P, colour, skip=()):
    """Six-sided solid from 8 corners: bottom x0y0, x1y0, x1y1, x0y1, then the top in the same order."""
    c = Vector([sum(p[i] for p in P) / 8 for i in range(3)])
    sides = {"-z": (0, 1, 2, 3), "+z": (4, 5, 6, 7), "-y": (0, 1, 5, 4), "+y": (3, 2, 6, 7),
             "-x": (0, 3, 7, 4), "+x": (1, 2, 6, 5)}
    for k, idx in sides.items():
        if k not in skip:
            pts = [P[i] for i in idx]
            m = Vector([sum(p[i] for p in pts) / 4 for i in range(3)])
            M.face(pts, colour, m - c)


def prism(M, cx, cy, r, z0, z1, colour, n=8, skip=()):
    """Upright n-sided prism; skip any of '-z', '+z'."""
    P = [(cx + r * math.cos(2 * math.pi * (i + 0.5) / n), cy + r * math.sin(2 * math.pi * (i + 0.5) / n)) for i in range(n)]
    for i in range(n):
        (a, b), (c, d) = P[i], P[(i + 1) % n]
        M.face([(a, b, z0), (c, d, z0), (c, d, z1), (a, b, z1)], colour, ((a + c) / 2 - cx, (b + d) / 2 - cy, 0))
    if "-z" not in skip:
        M.face([(x, y, z0) for x, y in P], colour, (0, 0, -1))
    if "+z" not in skip:
        M.face([(x, y, z1) for x, y in P], colour, (0, 0, 1))


def rod(M, a, b, r, colour, n=4, caps=True):
    """n-sided bar from point a to point b."""
    a, b = Vector(a), Vector(b)
    ax = (b - a).normalized()
    u = ax.cross(Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))).normalized()
    v = ax.cross(u)
    ring = [r * (math.cos(2 * math.pi * (i + 0.5) / n) * u + math.sin(2 * math.pi * (i + 0.5) / n) * v) for i in range(n)]
    for i in range(n):
        p, q = ring[i], ring[(i + 1) % n]
        M.face([a + p, a + q, b + q, b + p], colour, p + q)
    if caps:
        M.face([a + p for p in ring], colour, -ax)
        M.face([b + p for p in ring], colour, ax)


def keys(M, x0, x1, yf, yb, z, low_x, white="mm_ivory", black="lab_black"):
    """88-key keyboard drawn flat at height z: 52 white keys between x0 and x1, key fronts at yf, the 36 black keys
    on the back 60%. low_x = -1: the low notes at x0, +1: at x1 (the player's left)."""
    M.face([(x0, yf, z), (x1, yf, z), (x1, yb, z), (x0, yb, z)], white, (0, 0, 1))
    wk = (x1 - x0) / 52
    ym = yb + 0.6 * (yf - yb)
    at = [1] + [2 + 7 * k + o for k in range(7) for o in (1, 2, 4, 5, 6)]   # white-key boundaries with a black key
    for u in at:
        c = x0 + u * wk if low_x < 0 else x1 - u * wk
        M.face([(c - 0.3 * wk, ym, z + 0.001), (c + 0.3 * wk, ym, z + 0.001), (c + 0.3 * wk, yb, z + 0.001),
                (c - 0.3 * wk, yb, z + 0.001)], black, (0, 0, 1))


# ------------------------------------------------------------------------------------------------- models ----
def rm_labbench(M):
    """Dry/engineering lab bench (ABB power lab): maple butcher-block top 40 mm, white steel legs and long aprons."""
    M.box(-0.9, 0.9, -0.45, 0.45, 0.86, 0.9, "lab_maple")
    for x in (-0.87, 0.82):
        for y in (-0.42, 0.37):
            M.box(x, x + 0.05, y, y + 0.05, 0, 0.86, "lab_frame", skip=("-z", "+z"))
    for y0, y1 in ((-0.42, -0.395), (0.395, 0.42)):
        M.box(-0.82, 0.82, y0, y1, 0.76, 0.86, "lab_frame", skip=("-x", "+x", "+z"))


def cabinet_fronts(M, y, side, x0, units):
    """Door / drawer fronts on a cabinet face at y (facing side), units of 0.65 m from x0, z 0.1..0.86."""
    for i, kind in enumerate(units):
        a, b = x0 + i * 0.65 + 0.01, x0 + (i + 1) * 0.65 - 0.01
        if kind == "door":
            for p, q in ((a, (a + b) / 2 - 0.005), ((a + b) / 2 + 0.005, b)):
                M.decal(bi.rect(p, q, 0.12, 0.84), y, "lab_door", side)
            continue
        col = "lab_yellow" if kind == "yellow" else "lab_door"
        for z0, z1 in ((0.12, 0.36), (0.37, 0.61), (0.62, 0.84)):
            M.decal(bi.rect(a, b, z0, z1), y, col, side)
            M.decal(bi.rect((a + b) / 2 - 0.06, (a + b) / 2 + 0.06, z1 - 0.05, z1 - 0.03), y + side * 0.001, "lab_pull", side)


def rm_island(M):
    """Wet-lab island (EEEL chem lab): grey epoxy top at 0.92, white base with yellow drawer stacks on both long
    sides, a raised service spine with gas/water turrets every 0.6 m, a double stainless sink across the +X end
    with two gooseneck faucets."""
    M.box(-2.0, 2.0, -0.75, 0.75, 0.89, 0.92, "lab_epoxy")
    M.box(-1.95, 1.95, -0.68, 0.68, 0.1, 0.89, "lab_cab", skip=("-z", "+z"))
    M.box(-1.9, 1.9, -0.62, 0.62, 0, 0.1, "lab_kick", skip=("-z", "+z"))
    M.face([(-1.95, -0.68, 0.1), (1.95, -0.68, 0.1), (1.95, 0.68, 0.1), (-1.95, 0.68, 0.1)], "lab_kick", (0, 0, -1))
    units = ("door", "yellow", "drawer", "yellow", "drawer", "door")
    cabinet_fronts(M, -0.681, -1, -1.95, units)
    cabinet_fronts(M, 0.681, 1, -1.95, units[::-1])
    # sink: steel rim and two basins (flat decals on the top), faucets on the island side of it
    zt = 0.921
    M.face([(1.45, -0.55, zt), (1.85, -0.55, zt), (1.85, 0.55, zt), (1.45, 0.55, zt)], "lab_steel", (0, 0, 1))
    for y0, y1 in ((-0.52, -0.02), (0.02, 0.52)):
        M.face([(1.48, y0, zt + 0.001), (1.82, y0, zt + 0.001), (1.82, y1, zt + 0.001), (1.48, y1, zt + 0.001)], "lab_basin", (0, 0, 1))
    for y in (-0.27, 0.27):
        M.box(1.39, 1.415, y - 0.0125, y + 0.0125, 0.92, 1.25, "lab_steel", skip=("-z", "+z"))
        M.box(1.39, 1.62, y - 0.0125, y + 0.0125, 1.25, 1.275, "lab_steel")
        M.box(1.595, 1.62, y - 0.0125, y + 0.0125, 1.18, 1.25, "lab_steel", skip=("+z",))
    M.box(-1.85, 1.25, -0.1, 0.1, 0.92, 1.0, "lab_cab", skip=("-z",))
    for i in range(5):
        x = -1.6 + 0.6 * i
        M.box(x - 0.025, x + 0.025, -0.025, 0.025, 1.0, 1.1, "lab_steel", skip=("-z",))


def rm_fumehood(M):
    """Bench-top fume hood on a base cabinet, back on +Y (EEEL chem lab back wall): white body, epoxy work
    surface at 0.9, liner inside, airfoil sill, glass sash half open, exhaust header with a dark grille."""
    M.box(-0.88, 0.88, -0.37, 0.45, 0, 0.1, "lab_kick", skip=("-z", "+z"))
    M.box(-0.9, 0.9, -0.42, 0.45, 0.1, 0.86, "lab_cab", skip=("+z",))
    for a, b in ((-0.88, -0.005), (0.005, 0.88)):
        M.decal(bi.rect(a, b, 0.12, 0.84), -0.421, "lab_door", -1)
    M.box(-0.9, 0.9, -0.45, 0.45, 0.86, 0.9, "lab_epoxy")
    for s in (-1, 1):
        M.box(min(s * 0.9, s * 0.76), max(s * 0.9, s * 0.76), -0.45, 0.45, 0.9, 2.4, "lab_cab", skip=("-z",))
    M.box(-0.76, 0.76, -0.45, 0.45, 1.75, 2.4, "lab_cab", skip=("-x", "+x"))
    M.decal(bi.rect(-0.7, 0.7, 2.05, 2.3), -0.451, "lab_pull", -1)
    M.face([(-0.76, 0.42, 0.9), (0.76, 0.42, 0.9), (0.76, 0.42, 1.75), (-0.76, 0.42, 1.75)], "lab_hoodin", (0, -1, 0))
    M.face([(-0.76, 0.45, 0.9), (0.76, 0.45, 0.9), (0.76, 0.45, 1.75), (-0.76, 0.45, 1.75)], "lab_cab", (0, 1, 0))
    M.box(-0.76, 0.76, -0.45, -0.38, 0.9, 0.93, "lab_steel", skip=("-x", "+x", "-z"))
    M.box(-0.76, 0.76, -0.43, -0.39, 1.15, 1.2, "lab_cab", skip=("-x", "+x"))
    M.face([(-0.76, -0.41, 1.2), (0.76, -0.41, 1.2), (0.76, -0.41, 1.75), (-0.76, -0.41, 1.75)], "glass", (0, -1, 0), mat=1)
    M.decal(bi.rect(0.79, 0.87, 1.3, 1.42), -0.451, "lab_pull", -1)   # airflow monitor on the right post


def rm_stool(M):
    """Lab stool (EEEL chem lab): black round seat 0.35 m at 0.65, square column, cross base on the floor."""
    prism(M, 0, 0, 0.175 / math.cos(math.pi / 8), 0.58, 0.65, "lab_black", n=8)
    M.box(-0.025, 0.025, -0.025, 0.025, 0.05, 0.58, "lab_black", skip=("-z", "+z"))
    M.box(-0.2, 0.2, -0.02, 0.02, 0, 0.05, "lab_black", skip=("-z",))
    M.box(-0.02, 0.02, -0.2, 0.2, 0, 0.045, "lab_black", skip=("-z",))


def monitor(M, cx, w, y0, y1, z0, z1, body, base_w=0.1):
    """Flat panel facing +Y on a neck and base plate, bottom of the panel at z0, the screen a shade lighter."""
    M.box(cx - base_w, cx + base_w, y0 - 0.08, y1 + 0.04, 0.74, 0.755, body, skip=("-z",))
    M.box(cx - 0.02, cx + 0.02, y0 - 0.03, y0, 0.755, z0 + 0.05, body, skip=("-z", "+z"))
    M.box(cx - w / 2, cx + w / 2, y0, y1, z0, z1, body)
    M.decal(bi.rect(cx - w / 2 + 0.015, cx + w / 2 - 0.015, z0 + 0.015 + (0.06 if body == "mm_alu" else 0), z1 - 0.015),
            y1 + 0.001, "pc_screen" if body != "mm_alu" else "pc_mon", 1)


def rm_pcdesk(M):
    """Two-station computer desk (Carleton photo, generic): beige laminate top at 0.74, black steel end frames
    with beige panels, beige modesty panel at the back (-Y), two monitors and keyboards."""
    M.box(-0.75, 0.75, -0.375, 0.375, 0.715, 0.74, "pc_top")
    for c in (-0.7, 0.7):
        M.box(c - 0.02, c + 0.02, -0.3, 0.3, 0.05, 0.715, "pc_frame", skip=("-z", "+z"))
        M.box(c - 0.03, c + 0.03, -0.33, 0.33, 0, 0.05, "pc_frame", skip=("-z",))
        for s in (-1, 1):
            M.face([(c + s * 0.021, -0.24, 0.12), (c + s * 0.021, 0.24, 0.12), (c + s * 0.021, 0.24, 0.62),
                    (c + s * 0.021, -0.24, 0.62)], "pc_top", (s, 0, 0))
    M.box(-0.68, 0.68, -0.34, -0.32, 0.35, 0.715, "pc_top", skip=("+z",))
    for cx in (-0.375, 0.375):
        monitor(M, cx, 0.52, -0.18, -0.14, 0.86, 1.18, "pc_mon")
        M.box(cx - 0.22, cx + 0.22, 0.0, 0.15, 0.74, 0.76, "pc_mon", skip=("-z",))
        M.box(cx + 0.27, cx + 0.33, 0.03, 0.13, 0.74, 0.77, "pc_mon", skip=("-z",))


def rm_mmstation(M):
    """Multimedia workstation, one bench segment (IAML AB 659): white top at 0.74, birch end and back panels,
    a cubby with an audio interface on the right, an iMac in a black three-sided hood, an 88-key MIDI keyboard
    in front of it (user on +Y, low notes on the user's left = +X)."""
    M.box(-0.675, 0.675, -0.45, 0.45, 0.71, 0.74, "mm_top")
    for s in (-1, 1):
        M.box(min(s * 0.675, s * 0.655), max(s * 0.675, s * 0.655), -0.43, 0.43, 0, 0.71, "mm_birch", skip=("+z",))
    M.box(-0.655, 0.655, -0.43, -0.41, 0.05, 0.71, "mm_birch", skip=("-x", "+x", "+z"))
    M.box(0.3, 0.32, -0.41, 0.43, 0, 0.71, "mm_birch", skip=("-z", "+z"))
    M.box(0.32, 0.655, -0.41, 0.43, 0.33, 0.35, "mm_birch", skip=("-x", "+x"))
    M.box(0.38, 0.6, -0.3, 0.25, 0.35, 0.45, "mm_box", skip=("-z",))
    monitor(M, 0, 0.62, -0.28, -0.24, 0.85, 1.33, "mm_alu")
    M.box(-0.34, 0.34, -0.31, 0.06, 1.35, 1.37, "mm_hood")
    for s in (-1, 1):
        M.box(min(s * 0.32, s * 0.34), max(s * 0.32, s * 0.34), -0.31, 0.06, 0.8, 1.35, "mm_hood", skip=("+z",))
    M.box(-0.65, 0.65, 0.08, 0.38, 0.74, 0.84, "mm_keys", skip=("-z",))
    keys(M, -0.61, 0.61, 0.37, 0.2, 0.841, 1, black="mm_hood")


MODELS = (rm_labbench, rm_island, rm_fumehood, rm_stool, rm_pcdesk, rm_mmstation)
LAYOUT = {"rm_labbench": (-4.2, 0), "rm_island": (0, 0), "rm_fumehood": (4.2, 0.3),
          "rm_stool": (-4.2, 2.2), "rm_pcdesk": (-1.6, 2.4), "rm_mmstation": (1.6, 2.4)}


def contract_check(contract, name, rep):
    """Footprint centred and exactly w x d (glTF x, z); top at h, or above h where things stand on the work surface."""
    w, d, h, budget, top = contract[name]
    lo, hi = rep["min"], rep["max"]
    assert rep["triangles"] <= budget, (name, rep)
    assert abs(hi[0] - lo[0] - w) < 0.011 and abs(hi[0] + lo[0]) < 0.011, (name, "w", rep)
    assert hi[2] - lo[2] <= d + 0.011 and abs(hi[2]) <= d / 2 + 0.006 and abs(lo[2]) <= d / 2 + 0.006, (name, "d", rep)
    assert (abs(hi[1] - h) < 0.011) if top else hi[1] >= h - 0.011, (name, "h", rep)


def build_all(models, contract, layout, here, tag):
    """Shared by studios/build.py: build, export, check every model; lay them out, render, save <tag>.blend."""
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()
    cam = bi.render_setup()
    stats = {}
    for build in models:
        M = bi.Mesh()
        build(M)
        obj = bi.finish(M, build.__name__, mats)
        path = os.path.join(here, f"{build.__name__}.glb")
        bi.export(obj, path)
        stats[build.__name__] = rep = bi.check(path, max_tris=contract[build.__name__][3])
        contract_check(contract, build.__name__, rep)
        obj.location = (*layout[build.__name__], 0)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1000, 600
    bi.render(cam, os.path.join(here, "renders", f"{tag}.png"), (-3.5, -10.5, 6.5), (0, 1.0, 0.6), lens=32)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, f"{tag}.blend"), compress=True)
    for k, v in stats.items():
        print(tag.upper(), k, v["triangles"], v["min"], v["max"])
    return stats


def main():
    build_all(MODELS, CONTRACT, LAYOUT, HERE, "labs")


if __name__ == "__main__":
    main()
