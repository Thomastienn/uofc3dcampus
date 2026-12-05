"""Teaching-room furniture (classrooms, seminars, boardrooms), from the UCalgary Classroom Search Tool photos.

    flatpak run org.blender.Blender -b --factory-startup --python /abs/path/models/_interior/teaching/build.py

Sources: local/refs/rooms/gar/ (room photos, furniture definition photos, LAYOUTS.md; credit University of Calgary,
Calendar and Scheduling Services). Sizes are the "Model contract" in local/astra/PLAN.md (estimates from the photos,
nothing measured). Colours: LAYOUTS.md hexes or sampled here (magick -crop ... -scale 1x1). No logos or text.
Same frame and pipeline as ../build_interior.py (+X across, -Y front, +Z up, origin on the floor at the footprint
centre). Seats and tables: the sitter faces -Y (glb +z), so a chair back and a table's sitter side are on +Y.
Wall pieces (screen, boards): back on +Y (glb -z) against the wall. Podium: presenter on +Y, class on -Y.
rm_chair is near white so the viewer's instance tint (multiplied in) gives the chair colour.
Writes <name>.glb here, teaching.blend (all models laid out for hand editing; a rebuild overwrites it) and renders/.
"""

import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import build_interior as bi  # noqa: E402

PALETTE = {
    "tm_top": "D4D2CA",      # training table top, renovated rooms (LAYOUTS; defs/com-mov.jpg sample D4CBC2)
    "tm_edge": "2A2A2C",     # training table black edge band (defs/com-mov.jpg)
    "tm_leg": "8A8C8E",      # training table T-legs, mid grey (LAYOUTS)
    "tm_shell": "EEEEEC",    # chair shell: near white, tinted per room by the viewer (black #2a2a2c, red #b8322e ...)
    "tm_chrome": "B8B8B5",   # chair legs, exam table edge (defs/com-mov.jpg, ex-ta.jpg chrome)
    "tm_exam": "9C9C98",     # exam table mottled grey top (LAYOUTS)
    "tm_black": "26272B",    # exam table legs, splayed black steel (defs/ex-ta.jpg)
    "tm_ctop": "E6E4DE",     # fixed counter white top (LAYOUTS, EDC 179)
    "tm_cbody": "9A9FA3",    # fixed counter modesty panel and brackets, grey (LAYOUTS)
    "tm_port": "3A3B3E",     # counter power/data box lid (defs/fi-ct-ta.jpg)
    "tm_ptop": "5A5551",     # podium top, dark grey laminate (ICT_114_1.jpg sample 5A5551)
    "tm_rack": "252120",     # podium AV rack cabinet (ICT_114_1.jpg sample 252120)
    "tm_screen": "1A1A1A",   # podium monitor bezel, keyboard; projector screen black border
    "tm_glass": "2B3440",    # podium monitor face (estimate)
    "tm_doccam": "E6E6E2",   # document camera, white (EDC_388_1.jpg, MS_319_1.jpg)
    "tm_case": "E8E8E4",     # projection screen case and hem bar (estimate, CHE/EDC front photos)
    "tm_fabric": "F4F4F2",   # projection screen fabric
    "tm_alu": "A9ACAE",      # board frame and tray, clear anodized
    "tm_white": "F4F4F2",    # whiteboard
    "tm_green": "2F3B35",    # blackboard (LAYOUTS, older rooms: AB 628, MS 211)
    "tm_maple": "D9B98A",    # boardroom table top (LAYOUTS, MFH 3322)
    "tm_base": "2C2C2E",     # boardroom table pedestals (LAYOUTS black)
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})

# name -> (w, d, bottom, top) in glb metres: the PLAN.md contract, asserted against each exported glb's bounds
CONTRACT = {
    "rm_table2": (1.5, 0.6, 0, 0.74), "rm_exam": (0.75, 0.5, 0, 0.74), "rm_counter": (1.2, 0.5, 0, 0.74),
    "rm_chair": (0.5, 0.52, 0, 0.85), "rm_podium": (1.0, 0.7, 0, 1.0), "rm_screen": (2.7, 0.06, 1.0, 2.6),
    "rm_board": (2.4, 0.06, 0.9, 2.1), "rm_blackboard": (2.4, 0.06, 0.9, 2.1), "rm_boardtable": (3.6, 1.2, 0, 0.74),
}
SMALL = {"rm_table2", "rm_exam", "rm_counter", "rm_chair", "rm_boardtable"}  # 60-triangle budget; others 400


def slab(M, x0, x1, y0, y1, z0, z1, top, edge, bottom=True):
    """Table top: top face in one colour, the four edges (and the underside) in another."""
    M.box(x0, x1, y0, y1, z0, z1, edge, skip=("+z",) if bottom else ("+z", "-z"))
    M.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], top, (0, 0, 1))


def leg(M, bot, top, z0, z1, r, colour):
    """Square tube from (x, y) bot at z0 to (x, y) top at z1 (splayed legs): four sides, no caps."""
    c = [(-r, -r), (r, -r), (r, r), (-r, r)]
    for i in range(4):
        (a, b), (p, q) = c[i], c[(i + 1) % 4]
        quad = [(bot[0] + a, bot[1] + b, z0), (bot[0] + p, bot[1] + q, z0), (top[0] + p, top[1] + q, z1), (top[0] + a, top[1] + b, z1)]
        M.face(quad, colour, ((a + p) / 2, (b + q) / 2, 0))


def tilted(M, x0, x1, ya, za, yb, zb, off, colour, face=None):
    """Panel across x0..x1: one side runs from (ya, za) to (yb, zb), the other is that side moved by off (dy, dz)
    (the thickness); face colours the off side."""
    lo = [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)]
    hi = [(x, y + off[0], z + off[1]) for x, y, z in lo]
    M.face(hi, face or colour, (0, *off))
    M.face(lo, colour, (0, -off[0], -off[1]))
    M.face([lo[0], lo[1], hi[1], hi[0]], colour, (0, ya - yb, za - zb))
    M.face([lo[3], lo[2], hi[2], hi[3]], colour, (0, yb - ya, zb - za))
    M.face([lo[0], lo[3], hi[3], hi[0]], colour, (-1, 0, 0))
    M.face([lo[1], lo[2], hi[2], hi[1]], colour, (1, 0, 0))


# ------------------------------------------------------------------------------ seats and tables ----
def rm_table2(M):
    """Two-seat training table ("combination movable", defs/com-mov.jpg, EDC 388, CHE 12): light grey top with a
    black edge band, two grey T-legs 0.12 in from the ends, a stretcher beam toward the front (-Y) for knee room."""
    slab(M, -0.75, 0.75, -0.3, 0.3, 0.71, 0.74, "tm_top", "tm_edge")
    for x in (-0.63, 0.63):
        M.box(x - 0.025, x + 0.025, -0.025, 0.025, 0.05, 0.71, "tm_leg", skip=("-z", "+z"))
        M.box(x - 0.03, x + 0.03, -0.28, 0.28, 0, 0.05, "tm_leg", skip=("-z",))
    M.box(-0.605, 0.605, -0.2, -0.17, 0.6, 0.66, "tm_leg", skip=("-x", "+x"))


def rm_exam(M):
    """Single exam table (defs/ex-ta.jpg, ENF 334): mottled grey top with a chrome edge, four splayed black legs."""
    slab(M, -0.375, 0.375, -0.25, 0.25, 0.715, 0.74, "tm_exam", "tm_chrome")
    for sx in (-1, 1):
        for sy in (-1, 1):
            leg(M, (sx * 0.355, sy * 0.23), (sx * 0.32, sy * 0.2), 0, 0.715, 0.012, "tm_black")


def rm_counter(M):
    """Fixed continuous counter segment (defs/fi-ct-ta.jpg, EDC 179, MFH 3340): white top, grey modesty panel to the
    floor on the front edge (-Y, glb +z), a bracket at each end, a power/data box lid in the top. Runs end to end."""
    slab(M, -0.6, 0.6, -0.25, 0.25, 0.71, 0.74, "tm_ctop", "tm_cbody")
    M.box(-0.6, 0.6, -0.25, -0.23, 0, 0.71, "tm_cbody", skip=("-z", "+z"))
    for x in (-0.58, 0.56):
        M.box(x, x + 0.02, -0.23, 0.1, 0, 0.71, "tm_cbody", skip=("-z", "+z", "-y"))
    M.face([(-0.08, -0.12, 0.741), (0.08, -0.12, 0.741), (0.08, -0.04, 0.741), (-0.08, -0.04, 0.741)], "tm_port", (0, 0, 1))


def rm_chair(M):
    """Poly stacking chair (defs/com-mov.jpg, mov.jpg): one-piece shell, seat 0.46, back to 0.85 leaning back (+Y),
    four splayed chrome legs. Shell near white for the viewer's tint."""
    for sx in (-1, 1):
        leg(M, (sx * 0.225, -0.245), (sx * 0.2, -0.2), 0, 0.42, 0.012, "tm_chrome")
        leg(M, (sx * 0.225, 0.235), (sx * 0.2, 0.15), 0, 0.42, 0.012, "tm_chrome")
    M.box(-0.24, 0.24, -0.26, 0.2, 0.42, 0.46, "tm_shell")
    tilted(M, -0.25, 0.25, 0.175, 0.46, 0.235, 0.85, (0.025, 0), "tm_shell")


def rm_boardtable(M):
    """Boardroom table (MFH 3322, ICT 618B): maple top, two black panel pedestals on feet, a beam between them."""
    slab(M, -1.8, 1.8, -0.6, 0.6, 0.71, 0.74, "tm_maple", "tm_maple")
    for x in (-1.1, 1.1):
        M.box(x - 0.03, x + 0.03, -0.35, 0.35, 0.05, 0.71, "tm_base", skip=("-z", "+z"))
        M.box(x - 0.06, x + 0.06, -0.4, 0.4, 0, 0.05, "tm_base", skip=("-z",))
    M.box(-1.07, 1.07, -0.04, 0.04, 0.6, 0.68, "tm_base", skip=("-x", "+x"))


# ------------------------------------------------------------------------------------- front wall ----
def rm_podium(M):
    """Lectern / tech podium (EDC 388, ICT 114, MS 319, AB 628 podium photos): dark grey top over a black AV rack and
    a side panel, monitor tilted up toward the presenter (+Y), keyboard, white document camera. The contract caps it at
    1.0 m, so the monitor lies low instead of standing on its arm."""
    M.box(-0.5, 0.5, -0.35, 0.35, 0.88, 0.91, "tm_ptop")
    M.box(-0.42, 0.18, -0.28, 0.24, 0, 0.88, "tm_rack", skip=("+z",))
    M.box(0.4, 0.44, -0.3, 0.3, 0, 0.88, "tm_ptop", skip=("+z",))
    M.box(-0.42, -0.02, 0.17, 0.31, 0.91, 0.93, "tm_screen", skip=("-z",))
    M.box(-0.33, -0.23, -0.14, -0.06, 0.91, 0.955, "tm_screen", skip=("-z",))  # monitor stand under the far edge
    tilted(M, -0.5, -0.06, -0.24, 0.97, 0.12, 0.91, (0, 0.03), "tm_screen", face="tm_glass")
    M.box(0.12, 0.38, -0.04, 0.24, 0.91, 0.94, "tm_doccam", skip=("-z",))
    M.box(0.33, 0.36, -0.06, -0.02, 0.91, 0.96, "tm_doccam", skip=("-z", "+z"))
    M.box(0.18, 0.36, -0.06, 0.04, 0.96, 1.0, "tm_doccam")


def rm_screen(M):
    """Wall projection screen (CHE, EDC, SA front photos): white case at the top, fabric with a black border, hem bar.
    Back on the wall (+Y)."""
    M.box(-1.35, 1.35, -0.03, 0.03, 2.5, 2.6, "tm_case")
    M.decal(bi.rect(-1.3, 1.3, 1.03, 2.5), 0.0, "tm_screen", -1)
    M.decal(bi.rect(-1.3, 1.3, 1.03, 2.5), 0.001, "tm_case", 1)   # fabric back: props render front faces only
    M.decal(bi.rect(-1.25, 1.25, 1.06, 2.4), -0.001, "tm_fabric", -1)
    M.box(-1.3, 1.3, -0.012, 0.012, 1.0, 1.03, "tm_case")


def board(M, field):
    """Wall board (AB 628, EDC 350, CHE 114 front photos): anodized frame, field 0.005 back from the frame face,
    chalk/marker tray along the bottom rail. Back on the wall (+Y)."""
    M.box(-1.2, 1.2, 0.0, 0.03, 2.07, 2.1, "tm_alu", skip=("+y",))
    for x in (-1.2, 1.17):
        M.box(x, x + 0.03, 0.0, 0.03, 0.94, 2.07, "tm_alu", skip=("+y", "-z", "+z"))
    M.box(-1.2, 1.2, 0.0, 0.03, 0.9, 0.94, "tm_alu", skip=("+y", "-y"))
    M.box(-1.2, 1.2, -0.03, 0.0, 0.9, 0.93, "tm_alu", skip=("+y",))
    M.face([(-1.2, 0.0, 0.93), (1.2, 0.0, 0.93), (1.2, 0.0, 0.94), (-1.2, 0.0, 0.94)], "tm_alu", (0, -1, 0))
    M.decal(bi.rect(-1.17, 1.17, 0.94, 2.07), 0.005, field, -1)
    M.decal(bi.rect(-1.2, 1.2, 0.9, 2.1), 0.03, "tm_alu", 1)   # back panel: props render front faces only


def rm_board(M):
    board(M, "tm_white")


def rm_blackboard(M):
    board(M, "tm_green")


MODELS = (rm_chair, rm_exam, rm_table2, rm_counter, rm_podium, rm_boardtable, rm_screen, rm_board, rm_blackboard)
LAYOUT = {"rm_chair": (-5.6, 0), "rm_exam": (-4.6, 0), "rm_table2": (-3.1, 0), "rm_counter": (-1.2, 0),
          "rm_podium": (0.4, 0), "rm_boardtable": (3.2, 0), "rm_screen": (-3.3, 2.6), "rm_board": (-0.2, 2.6),
          "rm_blackboard": (2.6, 2.6)}


def main():
    for block in list(bpy.data.objects):
        bpy.data.objects.remove(block)
    mats = bi.materials()
    cam = bi.render_setup()
    stats = {}
    for build in MODELS:
        name = build.__name__
        M = bi.Mesh()
        build(M)
        obj = bi.finish(M, name, mats)
        path = os.path.join(HERE, f"{name}.glb")
        bi.export(obj, path)
        rep = stats[name] = bi.check(path, max_tris=60 if name in SMALL else 400)
        w, d, y0, y1 = CONTRACT[name]
        want_lo, want_hi = [-w / 2, y0, -d / 2], [w / 2, y1, d / 2]
        assert all(abs(a - b) < 0.002 for a, b in zip(rep["min"] + rep["max"], want_lo + want_hi)), (name, rep)
        obj.location = (*LAYOUT[name], 0)
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = 1200, 700
    bi.render(cam, os.path.join(HERE, "renders", "teaching.png"), (-2.5, -9.5, 4.5), (-0.6, 1.0, 0.9), lens=32)
    for name in ("rm_screen", "rm_board", "rm_blackboard"):  # their backs face the wall: show the sitter side only
        bpy.data.objects[name].hide_render = True
    bi.render(cam, os.path.join(HERE, "renders", "teaching_back.png"), (1.0, 6.5, 3.2), (-1.0, 0, 0.5), lens=30)
    for name in ("rm_screen", "rm_board", "rm_blackboard"):
        bpy.data.objects[name].hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "teaching.blend"), compress=True)
    for k, v in stats.items():
        print("TEACHING", k, v["triangles"], v["bytes"], v["min"], v["max"])


if __name__ == "__main__":
    main()
