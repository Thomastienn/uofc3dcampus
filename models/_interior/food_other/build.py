"""Quick Eats (Mathison Hall, level 2) fixtures, from the photos in data/interiors/food_other.json (quick-eats-mth refs).

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/food_other/build.py

Colours sampled from the LiveWire photo (magick -crop ... -scale 1x1). Sizes: fridge taken as 2.0 m tall, the rest
scaled from it in the photo; counter at the usual 0.9 m. No logos or text: the viewer draws the name boards.
Same frame and pipeline as ../build_interior.py (+X across, -Y front, +Z up, origin on the floor).
Writes <name>.glb here, quick_eats.blend (all models laid out for hand editing; a rebuild overwrites it) and renders/.
"""

import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import build_interior as bi  # noqa: E402

PALETTE = {
    "qe_wood": "C3AA88",     # counter cabinet doors
    "qe_top": "E6E3DC",      # counter top (photo BBB5AB in shade)
    "qe_frame": "A39278",    # stock-up unit frame
    "qe_black": "2D2A26",    # fridge body
    "qe_shelf": "353735",    # stock-up shelves and back
    "qe_header": "2B292B",   # stock-up header panel (photo 29262A-1F1E1F off the glare)
    "qe_lit": "DDE6E8",      # lit fridge interior
    "qe_screen": "203A5C",   # coffee machine screen
    # packs, muted to the photo (its shelf crops average 735F28, 616D59, 634329)
    "qe_yellow": "C9A33A", "qe_blue": "3E5687", "qe_orange": "B8652E", "qe_red": "A8402F", "qe_green": "5E7A4E",
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})
GOODS = ("qe_red", "qe_yellow", "qe_blue", "qe_orange", "qe_green")


def qe_counter(M):
    """Coffee counter, 1.3 x 0.6 x 0.9: two wood doors, white top, black coffee machine with its screen, cup stack."""
    M.box(-0.63, 0.63, -0.26, 0.3, 0, 0.1, "qe_black", skip=("+z",))                     # toe kick
    M.box(-0.65, 0.65, -0.28, 0.3, 0.1, 0.87, "qe_wood", skip=("-z", "+z"))
    M.box(-0.005, 0.005, -0.29, -0.28, 0.12, 0.85, "qe_black", skip=("+y",))  # door seam
    M.box(-0.67, 0.67, -0.3, 0.3, 0.87, 0.9, "qe_top")
    M.box(-0.2, 0.25, -0.15, 0.28, 0.9, 1.5, "qe_black", skip=("-z",))                      # coffee machine
    M.box(-0.17, 0.22, -0.16, -0.15, 1.3, 1.45, "qe_screen", skip=("+y",))          # its menu screen
    M.box(-0.05, 0.08, -0.2, -0.14, 0.9, 1.0, "steel", skip=("-z", "+y"))                      # drip tray / spout
    M.box(0.3, 0.6, -0.1, 0.25, 0.9, 1.25, "qe_black", skip=("-z",))                        # grinder / card reader stand
    M.box(-0.6, -0.45, -0.1, 0.05, 0.9, 1.2, "white", skip=("-z",))                         # cup stack


def qe_fridge(M):
    """Glass-door cooler, 0.75 x 0.75 x 2.0: black body, black header (name board above), lit shelves of drinks."""
    M.box(-0.375, 0.375, -0.35, 0.4, 0, 2.0, "qe_black")
    M.box(-0.33, 0.33, -0.36, -0.35, 0.22, 1.72, "qe_lit", skip=("+y",))
    for row in range(6):
        z = 0.3 + row * 0.24
        M.box(-0.32, 0.32, -0.37, -0.36, z - 0.02, z, "steel", skip=("+y",))
        for k in range(6):
            x = -0.3 + k * 0.1
            M.box(x, x + 0.06, -0.38, -0.36, z, z + 0.1, GOODS[(k + row) % 5], skip=("+y", "-z"))
    M.box(-0.33, 0.33, -0.36, -0.35, 0.04, 0.16, "dark", skip=("+y",))         # kick grille
    M.box(0.322, 0.34, -0.41, -0.36, 0.7, 1.3, "steel")                          # handle


def qe_shelf(M):
    """'Stock up' unit, 1.5 x 0.45 x 2.9: light wood frame, black back and five black shelves of snacks, black header."""
    M.box(-0.75, -0.7, -0.225, 0.225, 0, 2.15, "qe_frame", skip=("+z",))
    M.box(0.7, 0.75, -0.225, 0.225, 0, 2.15, "qe_frame", skip=("+z",))
    M.box(-0.7, 0.7, 0.2, 0.225, 0, 2.15, "qe_shelf", skip=("-x", "+x", "+y", "+z"))
    M.box(-0.755, 0.755, -0.23, 0.225, 2.15, 2.9, "qe_header")                # 5 mm proud: no edge shared with the frame
    for row in range(6):
        z = 0.12 + row * 0.33
        M.box(-0.7, 0.7, -0.225, 0.2, z, z + 0.03, "qe_shelf", skip=("-x", "+x", "+y"))
        if row == 5:
            break
        for k in range(6):
            x = -0.64 + k * 0.22
            M.box(x, x + 0.17, -0.15, 0.15, z + 0.03, z + 0.2, GOODS[(k + 2 * row) % 5], skip=("-z",))


MODELS = (qe_counter, qe_fridge, qe_shelf)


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
        obj.location = (i * 1.8 - 1.8, 0, 0)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 900, 600
    bi.render(cam, os.path.join(HERE, "renders", "quick_eats.png"), (-2.5, -7, 3.2), (0, 0, 1.2), lens=40)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "quick_eats.blend"), compress=True)
    for k, v in stats.items():
        print("QE", k, v["triangles"], v["bytes"])


if __name__ == "__main__":
    main()
