"""Studio furniture for rooms of Astra type STUDIO (music, dance), ART STUDIO and DESIGN STUDIO.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/studios/build.py

Shapes and colours from the reference photos in local/refs/rooms/<type>/ (not committed; URLs and credits in
docs/research/rooms.md). The music photos are generic (U Manitoba, U Toronto), not UCalgary; the drafting table has
no photo at all (CHD 11 recipe is a guess). Sizes are the model contract in REFERENCE.md "Studios".
Same frame and pipeline as ../build_interior.py (+X across, -Y front, +Z up, origin on the floor at the footprint
centre). Wall pieces (upright, barre, mirror) have their back on +Y; the grand's pianist, the stand's reader, the
drafting table's user and the easel's painter stand or sit on +Y and face -Y.
No logos or text. Writes <name>.glb here, studios.blend (a rebuild overwrites it) and renders/studios.png.
Shape helpers and the build loop come from ../labs/build.py.
"""

import importlib.util
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import build_interior as bi  # noqa: E402

_spec = importlib.util.spec_from_file_location("labs_build", os.path.join(os.path.dirname(HERE), "labs", "build.py"))
labs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(labs)

PALETTE = {
    "pn_black": "111111",    # black gloss piano (studio_music/generic_utoronto_upright_practice_room.jpg)
    "pn_ivory": "F2F0EA",    # white keys (same photo, estimate)
    "pn_brass": "C9A84C",    # pedals (estimate)
    "st_stand": "1A1A1A",    # black music stand (studio_music/generic_utoronto_grand_practice_room.jpg)
    "st_wood": "C8A070",     # light wood barre (studio_dance/ucalgary_dance_rooms.jpg, EDU 067)
    "st_bracket": "9EA3A6",  # steel barre brackets (same photo, estimate)
    "st_mirror": "B9C6CC",   # mirror wall (same photo, CHC 002)
    "st_sheen": "D6DFE3",    # lighter streaks so the mirror reads as glass (estimate)
    "st_alu": "A9ACAE",      # mirror edge trim (estimate)
    "st_easel": "B5793A",    # H-frame easel wood (art_studio/ucalgary_painting_studio.jpg)
    "st_white": "F2F2F0",    # movable partition (same photo)
    "st_kick": "C9C9C6",     # partition base strip, scuffed (same photo, estimate)
    "st_ply": "C9A36F",      # plywood worktable top (design_studio/ucalgary_set_design_studio.jpg, benches)
    "st_steel": "4A4D50",    # worktable legs (painting studio photo, tables in the back, estimate)
    "st_board": "D8E2D2",    # drafting board vinyl cover (no photo: estimate)
    "st_dframe": "2A2A2A",   # drafting table frame (no photo: estimate)
    "st_rule": "B8BCBF",     # drafting straightedge (no photo: estimate)
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})

# name: (w, d, h, triangle budget, h is the top of the whole model)
CONTRACT = {
    "rm_upright": (1.5, 0.6, 1.25, 400, True),
    "rm_grand": (1.5, 1.9, 1.0, 400, True),
    "rm_stand": (0.5, 0.4, 1.1, 60, True),
    "rm_barre": (2.0, 0.25, 1.05, 400, True),
    "rm_mirror": (2.0, 0.03, 2.1, 400, True),
    "rm_easel": (0.7, 0.7, 1.9, 400, True),
    "rm_partition": (2.4, 0.08, 2.0, 400, True),
    "rm_worktable": (2.4, 1.2, 0.9, 60, True),
    "rm_drafting": (1.2, 0.8, 0.95, 60, True),
}


def rm_upright(M):
    """Upright piano, back on +Y (U Toronto practice room): black gloss case, keybed with 88 keys at 0.70 facing -Y
    (low notes on the player's left = -X), cheek blocks on front legs, three brass pedals."""
    M.box(-0.75, 0.75, -0.06, 0.3, 0.72, 1.25, "pn_black")
    M.box(-0.72, 0.72, -0.02, 0.3, 0, 0.72, "pn_black", skip=("-z", "+z"))
    M.box(-0.69, 0.69, -0.28, -0.06, 0.62, 0.7, "pn_black")
    labs.keys(M, -0.66, 0.66, -0.27, -0.08, 0.701, -1, white="pn_ivory", black="pn_black")
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.69, s * 0.75))
        M.box(x0, x1, -0.3, -0.06, 0.6, 0.78, "pn_black")
        M.box(x0 + 0.005, x1 - 0.005, -0.3, -0.24, 0, 0.6, "pn_black", skip=("-z", "+z"))
    for x in (-0.09, 0, 0.09):
        M.box(x - 0.02, x + 0.02, -0.12, -0.02, 0.04, 0.065, "pn_brass", skip=("+y",))


GRAND = [(-0.75, 0.75), (0.75, 0.75), (0.75, -0.8), (0.65, -0.92), (0.45, -0.95), (0.2, -0.85), (-0.05, -0.55),
         (-0.35, -0.2), (-0.6, 0.15), (-0.72, 0.4), (-0.75, 0.55)]   # top view: bass side straight on +X, bentside on -X


def rm_grand(M):
    """Practice-room grand, lid closed (U Toronto / U Manitoba practice rooms): black gloss case 0.62..1.0 on three
    legs, keyboard at +Y (the pianist sits on +Y facing -Y, low notes on +X), lyre with three brass pedals."""
    n = len(GRAND)
    for i in range(n):
        (a, b), (c, d) = GRAND[i], GRAND[(i + 1) % n]
        M.face([(a, b, 0.62), (c, d, 0.62), (c, d, 1.0), (a, b, 1.0)], "pn_black", (d - b, a - c, 0))
    M.face([(x, y, 1.0) for x, y in GRAND], "pn_black", (0, 0, 1))
    M.face([(x, y, 0.62) for x, y in GRAND], "pn_black", (0, 0, -1))
    M.box(-0.68, 0.68, 0.75, 0.95, 0.64, 0.72, "pn_black", skip=("-y",))
    labs.keys(M, -0.66, 0.66, 0.94, 0.77, 0.721, 1, white="pn_ivory", black="pn_black")
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.68, s * 0.75))
        M.box(x0, x1, 0.72, 0.95, 0.62, 0.8, "pn_black", skip=("-y",))
    for x, y in ((-0.62, 0.62), (0.62, 0.62), (0.45, -0.8)):
        M.box(x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0, 0.62, "pn_black", skip=("-z", "+z"))
    M.box(-0.04, 0.04, 0.5, 0.54, 0.1, 0.62, "pn_black", skip=("-z", "+z"))
    M.box(-0.12, 0.12, 0.48, 0.6, 0.04, 0.1, "pn_black", skip=("-z",))
    for x in (-0.08, 0, 0.08):
        M.box(x - 0.02, x + 0.02, 0.6, 0.7, 0.05, 0.075, "pn_brass", skip=("-y",))


def rm_stand(M):
    """Music stand (U Toronto practice rooms): black desk 0.5 x 0.33 tilted back, top at 1.1, ledge for the music,
    pole and tripod. The reader stands on +Y."""
    lo, hi, t = (0.04, 0.78), (-0.05, 1.1), 0.008     # desk lower and upper edge (y, z)
    ny, nz = 0.32 / math.hypot(0.32, 0.09), 0.09 / math.hypot(0.32, 0.09)   # desk normal toward the reader
    q = [(lo[0] - t * ny, lo[1] - t * nz), (lo[0], lo[1]), (hi[0], hi[1]), (hi[0] - t * ny, hi[1] - t * nz)]
    labs.hexa(M, [(-0.25, *q[0]), (0.25, *q[0]), (0.25, *q[3]), (-0.25, *q[3]),
                  (-0.25, *q[1]), (0.25, *q[1]), (0.25, *q[2]), (-0.25, *q[2])], "st_stand")
    M.box(-0.25, 0.25, 0.035, 0.075, 0.765, 0.79, "st_stand")
    M.box(-0.0125, 0.0125, 0.0075, 0.0325, 0.18, 0.85, "st_stand", skip=("-z", "+z"))
    for a in (-90, 30, 150):
        foot = (0.2 * math.cos(math.radians(a)), 0.02 + 0.2 * math.sin(math.radians(a)), 0.006)
        labs.rod(M, (0, 0.02, 0.2), foot, 0.01, "st_stand", n=4, caps=False)


def rm_barre(M):
    """Wall-mounted double ballet barre, wall on +Y (dance rooms strip): two wood rails 40 mm at 0.85 and 1.03,
    steel brackets near each end."""
    for z in (0.85, 1.03):
        labs.rod(M, (-1.0, -0.105, z), (1.0, -0.105, z), 0.02, "st_wood", n=6)
    for c in (-0.75, 0.75):
        M.box(c - 0.03, c + 0.03, 0.11, 0.125, 0.8, 1.05, "st_bracket")
        for z in (0.85, 1.03):
            M.box(c - 0.0125, c + 0.0125, -0.105, 0.11, z - 0.0125, z + 0.0125, "st_bracket", skip=("+y",))


def rm_mirror(M):
    """Dance mirror wall, two 1.0 m panels, bottom at 0.3 and top at 2.1 (dance rooms strip), back on +Y."""
    M.box(-1.0, 1.0, -0.015, 0.015, 0.3, 2.1, "st_alu")
    M.decal(bi.rect(-0.99, 0.99, 0.31, 2.09), -0.016, "st_mirror", -1)
    M.decal(bi.rect(-0.002, 0.002, 0.31, 2.09), -0.017, "st_alu", -1)
    for x in (-0.75, 0.25):
        M.decal([(x, 0.6), (x + 0.12, 0.6), (x + 0.42, 1.8), (x + 0.3, 1.8)], -0.017, "st_sheen", -1)


def rm_easel(M):
    """H-frame studio easel (Art Building painting studio): two runners, uprights leaning back, central mast to 1.9,
    canvas tray at 0.8 and a top clamp facing the painter on +Y, rear brace."""
    def y(z):                                       # lean of the uprights and mast, back toward -Y
        return -0.07 * (z - 0.07) / 1.53
    for s in (-1, 1):
        M.box(min(s * 0.29, s * 0.35), max(s * 0.29, s * 0.35), -0.35, 0.35, 0, 0.07, "st_easel", skip=("-z",))
    M.box(-0.29, 0.29, -0.03, 0.03, 0.01, 0.07, "st_easel", skip=("-x", "+x", "-z"))
    M.box(-0.29, 0.29, -0.35, -0.29, 0.01, 0.07, "st_easel", skip=("-x", "+x", "-z"))
    for x0, x1, z0, z1 in ((-0.225, -0.175, 0.07, 1.6), (0.175, 0.225, 0.07, 1.6), (-0.025, 0.025, 0.9, 1.9)):
        labs.hexa(M, [(x0, y(z0) - 0.02, z0), (x1, y(z0) - 0.02, z0), (x1, y(z0) + 0.02, z0), (x0, y(z0) + 0.02, z0),
                      (x0, y(z1) - 0.02, z1), (x1, y(z1) - 0.02, z1), (x1, y(z1) + 0.02, z1), (x0, y(z1) + 0.02, z1)],
                  "st_easel", skip=("-z",))
    for z in (0.35, 1.55):
        M.box(-0.175, 0.175, y(z) - 0.02, y(z) + 0.02, z - 0.03, z + 0.03, "st_easel", skip=("-x", "+x"))
    M.box(-0.08, 0.08, y(1.75) + 0.02, y(1.75) + 0.07, 1.72, 1.78, "st_easel")
    ty = y(0.8) + 0.02
    M.box(-0.32, 0.32, ty, ty + 0.16, 0.78, 0.82, "st_easel")
    M.box(-0.32, 0.32, ty + 0.14, ty + 0.16, 0.82, 0.85, "st_easel", skip=("-z",))
    labs.rod(M, (0, y(1.2) - 0.02, 1.2), (0, -0.32, 0.07), 0.02, "st_easel", n=4, caps=False)


def rm_partition(M):
    """Movable white partition panel (painting studio cubicles), 2.4 x 2.0 x 0.08, scuffed base strip both sides."""
    M.box(-1.2, 1.2, -0.04, 0.04, 0, 2.0, "st_white", skip=("-z",))
    for s in (-1, 1):
        M.decal(bi.rect(-1.2, 1.2, 0, 0.1), s * 0.041, "st_kick", s)


def rm_worktable(M):
    """Studio worktable (scene shop benches, painting studio tables): plywood top 0.86..0.9, dark steel legs,
    plywood shelf at 0.15."""
    M.box(-1.2, 1.2, -0.6, 0.6, 0.86, 0.9, "st_ply")
    for x in (-1.16, 1.11):
        for y in (-0.56, 0.51):
            M.box(x, x + 0.05, y, y + 0.05, 0, 0.86, "st_steel", skip=("-z", "+z"))
    M.box(-1.11, 1.11, -0.56, 0.56, 0.15, 0.17, "st_ply", skip=("-x", "+x"))


def rm_drafting(M):
    """Drafting table (guess, no photo of CHD 11): board 1.2 x 0.8 tilted 10.6 deg, high edge 0.95 at -Y, pencil
    ledge on the low edge toward the user on +Y, straightedge across, black steel legs."""
    def z(y):                                       # board top surface
        return 0.875 - 0.1875 * y
    labs.hexa(M, [(-0.6, -0.4, z(-0.4) - 0.03), (0.6, -0.4, z(-0.4) - 0.03), (0.6, 0.4, z(0.4) - 0.03), (-0.6, 0.4, z(0.4) - 0.03),
                  (-0.6, -0.4, z(-0.4)), (0.6, -0.4, z(-0.4)), (0.6, 0.4, z(0.4)), (-0.6, 0.4, z(0.4))], "st_board")
    M.box(-0.6, 0.6, 0.36, 0.4, 0.79, 0.83, "st_ply", skip=("-z",))
    for x in (-0.55, 0.5):
        for y0 in (-0.35, 0.3):
            M.box(x, x + 0.05, y0, y0 + 0.05, 0, z(y0 + 0.05 if y0 > 0 else y0) - 0.03, "st_dframe", skip=("-z", "+z"))
    M.face([(-0.58, -0.05, z(-0.05) + 0.002), (0.58, -0.05, z(-0.05) + 0.002), (0.58, 0.0, z(0.0) + 0.002),
            (-0.58, 0.0, z(0.0) + 0.002)], "st_rule", (0, 0.19, 1))


MODELS = (rm_upright, rm_grand, rm_stand, rm_barre, rm_mirror, rm_easel, rm_partition, rm_worktable, rm_drafting)
LAYOUT = {"rm_partition": (-3.8, 3.2), "rm_mirror": (-1.0, 3.2), "rm_barre": (1.6, 3.2), "rm_upright": (3.8, 3.2),
          "rm_grand": (-4.0, 0), "rm_worktable": (-1.4, 0), "rm_drafting": (1.2, 0), "rm_easel": (2.8, 0),
          "rm_stand": (4.0, 0)}


def main():
    labs.build_all(MODELS, CONTRACT, LAYOUT, HERE, "studios")


if __name__ == "__main__":
    main()
