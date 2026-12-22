"""END (Engineering Block D) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/END/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: END.blend, END.glb (hi), END_md.glb, END_lo.glb, meta.json, renders/.
References and marks: refpack/REFS.md. N face from the May 2023 whole-face photo (camera vo_sv_face), unchanged in Jul 2026.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # no free-licence photo of END exists (refs/SOURCES.md)
DZ = 1.46                        # model lowered by DZ: z 0 = EN F01 viewer base (see BUILD)
CAMERAS = {}                     # overview set in main() (from the NW: the N and W faces are the visible ones)
# View-only cmps (renders/view_only/, via render_views()): Google Street View panos (2025-26) and the Esri roof.
# Pano thumbnails 1024 x 768; thumbfov is the horizontal fov, so vfov = 2 atan(0.75 tan(hfov / 2)).
# Camera positions solved from the NW corner (fin top and F01 ledge) at the given heading/pitch; they
# sit 3-4 m from the pano lat/lon (N lot 51.0808419,-114.1326767; NW lane 51.0807897,-114.1329741).
VIEWS = {
    "vo_sv_n": ak.sv_cam(-5.0, 36.8, -0.6 - DZ, 200, 12, 73.74, (1024, 768)),    # pano B0cEgk7I.., N lot
    # 2023-05 shot of the same pano, h200 80y (vertical fov 80, Maps URL) on 1463 x 674
    "vo_sv_n23": ak.sv_cam(-5.0, 36.8, -0.6 - DZ, 200, 0, 80, (1024, 472)),
    # 2023-05 shot of the whole N face, solved on 36 fin ends and roof points (0.8 px rms): sv_face_2023-05.png
    "vo_sv_face": ak.sv_cam(-5.9, 42.3, -1.55 - DZ, 172.7, 4.8, 78.8, (1024, 719)),
    "vo_close": ak.sv_cam(-6.0, 24.0, 5.0 - DZ, 215, 12, 62, (1024, 719)),        # self-check of the NW corner
    "vo_sv_ne": ak.sv_cam(-5.0, 36.8, -0.6 - DZ, 150, 12, 73.74, (1024, 768)),
    "vo_sv_nw": ak.sv_cam(-24.0, 34.2, -1.7 - DZ, 160, 22, 59.8, (1024, 768)),   # pano wJOEpugw.., NW lane
    "vo_top": (((-1.9, 4.8, 700.0), (-1.9, 4.81, 0.0), 350.0), (768, 768)),  # Esri z20 mosaic, 72 m
}
# lo: 3 materials (precast, glass, metal)
LO_MERGE = {"cf_precast_cream": "cf_aggregate", "cf_concrete_board": "cf_aggregate", "cf_glass_dark": "cf_glass_clear",
            "cf_metal_white": "cf_metal_silver", "cf_roof_white": "cf_metal_silver"}

# -------------------------------------------------------------------- BUILD ----
# Footprint: OSM way/270493218 (plan IoU 0.91-0.94), trimmed 5-8 cm clear of the neighbours:
# W x -13.35 (CCIT link ends -13.40), S y -8.50 (ENE -8.56), E x 17.33 (ENG 17.41, ENC 17.53).
X0, X1, YS, Y0 = -13.35, 17.33, -8.50, 14.29
# Heights [lidar]: roof membrane 17.8 m over the N wall base (HRDEM 2020). Street View (two panos):
# the B1 wall shows ~3.0 m above the N grade under the F01 ledge, 1/6 of grade-to-top. Heights in this
# file are above that ledge = N grade (1111.04 m asl) + 3.0 = 1114.04 m asl (B1 floor ~ -4.5, half sunk,
# as ENC's), roof 14.8 (1128.84 asl), 3 storeys of 4.93. build() lowers the model by DZ so z 0 = the EN
# F01 viewer base 1115.5 m asl (data/terrain.json, data/floor_levels.json): roof 13.34, N grade -4.46.
GR = -3.3                        # B1 wall foot: lowest N / W grade [lidar: N -3.0..-3.1, W -2.9..-3.27]
ROOF = 14.8
TOP = ROOF + 0.6                 # parapet fascia top [seen: thin band over F03; lidar shows no step]
# N face [seen sv 2023-05 whole-face shot, heights and x solved with camera vo_sv_face, about 0.1 m; still so 2026-07]:
# every storey is a row of precast panels, V-shaped in plan (3.19 m wide, 0.37 m deep, [plan F01 serrations]), over a flat
# strip on top of the storey below. The rows are staggered by half a bay: F01 and F03 on phase 0, F02, the skirt strip
# under F01 and the parapet on phase 1. A fin stands at each valley and runs down over the strip below to the next panel.
P, A, PH0 = 3.19, 0.37, -11.3
PANEL = [(1.75, 5.18), (5.98, 9.28), (10.42, 13.88)]    # foot and top of the panels of F01-F03
PAR = 14.57                      # foot of the parapet panels
LEDGE = (0.6, 0.93)              # precast ledge over the B1 wall
SKIRT_FIN = -0.17                # the skirt fins end on the B1 wall, 0.8 m under the ledge
FIN_W, FIN_D = 0.25, 0.45
WIN_W, SILL, HEAD = 0.95, 0.5, 3.12  # window in a panel, heights over the panel foot
B1_WIN = (14.4, 11.16, 7.86, 1.48, -1.65, -11.34)       # x; trees hide the wall between -2.2 and -10.5
SLINE = 4.93                     # pitch of the white lines on the W face [seen, approx]
BEIGE = (1.0, 0.93, 0.9)         # exposed-aggregate precast, pink-brown [seen sv 2023-05, 2026-07]
BLUE = (0.08, 0.3, 0.56)         # W face ribbed metal overcladding, steel navy [seen 2025-26, matched to p1 pano]
FIN = (1.0, 0.98, 0.96)          # fins and the F01 ledge: smooth beige precast, lighter than the panels [seen]
BOARD = (1.0, 0.95, 0.85)        # B1: pale board-marked concrete [seen sv 2023-05]
PANE = (0.74, 0.81, 0.8)         # grey-green reflecting glass [seen]
DARK = (0.16, 0.16, 0.17)        # window frames are cf_glass_dark; this is the roof-edge flashing (on cf_metal_white)
UNIT = (0.68, 0.69, 0.7)         # rooftop units (on cf_metal_white)
E0, E1 = 15.9, 18.5              # u on the W wall (from the NW corner, +u south): y -1.6..-4.2
ENT_Z, ENT_TOP = -3.28, -0.55
ROOF_SPLIT = 7.5                # Esri: pale membrane W of x 7.5, grey E of it


def eye(w, u, out, du, zg):
    """Eye-level camera (1.7 m over drawn ground zg) `out` m in front of wall w, looking at u; DZ applied."""
    return ((w.p(u + du, out, zg + 1.7 - DZ), w.p(u, 0, zg + 1.6 - DZ), 24.0), (1024, 640))


CAMERAS["ent_W"] = eye(ak.Wall((X0, Y0), (X0, YS)), 17.2, 10.0, 3.0, ENT_Z)


def depth(x, ph):
    """Panel offset out of the y = Y0 plane at x, in a row of phase ph (0 at the fins, A mid-bay)."""
    f = ((x - PH0 - ph * P / 2) % P) / P
    return A * (1 - abs(2 * f - 1))


def breaks(ph, step=P / 2):
    """x of the bay breakpoints (every `step` of a bay) of a row of phase ph inside X0..X1, plus the ends."""
    o = PH0 + ph * P / 2
    k0 = int((X0 - o) // step)
    xs = [o + k * step for k in range(k0, k0 + int((X1 - X0) / step) + 3)]
    return [X0] + [x for x in xs if X0 + 1e-3 < x < X1 - 1e-3] + [X1]


def windows(s):
    """x centres on storey s [seen]: F01 and F03 a pair in every second bay (one window in the last bay, E); F02 one per
    bay, W of the panel's peak."""
    if s == 1:
        return [PH0 - P / 2 + k * P + P / 2 - 0.15 - WIN_W / 2 for k in range(9)]
    peaks = [PH0 + (k + 0.5) * P for k in range(0, 9, 2)]
    return [x + d for x in peaks for d in (-0.28 - WIN_W / 2, 0.28 + WIN_W / 2) if x + d < 16]


def panels(K, ph, z0, z1, wins=()):
    """One row of V panels: two short walls per bay with their windows, the soffit and the top."""
    xs = breaks(ph)[::-1]                              # east to west: the faces look north
    for xa, xb in zip(xs, xs[1:]):
        da, db = depth(xa, ph), depth(xb, ph)
        w = ak.Wall((xa, Y0 + da), (xb, Y0 + db))
        ops = [(u - WIN_W / 2, u + WIN_W / 2, z0 + SILL, z0 + HEAD)
               for u in ((xa - x) / (xa - xb) * w.L for x in wins if xb < x < xa)]
        ak.punched(K, w, z0, z1, "cf_aggregate", ops, "cf_glass_dark", depth=0.12)
        with K.tinted(PANE):                           # the pane stands in front of its dark frame
            for a, b, za, zb in ops:
                w.quad(K, "md", "cf_glass_clear", a + 0.07, b - 0.07, za + 0.13, zb - 0.07, o=-0.08)
        tri = [(xa, Y0), (xb, Y0)] + [(x, Y0 + d) for x, d in ((xb, db), (xa, da)) if d > 1e-6]
        for z, up in ((z0, -1), (z1, 1)):
            K.face("lo", "cf_aggregate", [(x, y, z) for x, y in tri], (0, 0, up))


def n_face(K, wN):
    ak.punched(K, wN, GR, LEDGE[0], "cf_concrete_board", [(X1 - x - 0.46, X1 - x + 0.46, -1.37, -0.38) for x in B1_WIN],
               "cf_glass_dark", depth=0.12)
    with K.tinted(PANE):
        for x in B1_WIN:
            wN.quad(K, "md", "cf_glass_clear", X1 - x - 0.39, X1 - x + 0.39, -1.3, -0.45, o=-0.08)
    strips = [LEDGE[1]] + [z for p in PANEL for z in p] + [PAR]
    for za, zb in zip(strips[::2], strips[1::2]):      # flat strips between the rows
        wN.quad(K, "lo", "cf_aggregate", 0, wN.L, za, zb)
    for s, (z0, z1) in enumerate(PANEL):
        panels(K, s % 2, z0, z1, windows(s))
    panels(K, 1, PAR, TOP)
    with K.tinted(FIN):
        wN.box(K, "lo", "cf_precast_cream", 0, wN.L, *LEDGE, 0, 0.32)
        rows = [(1, SKIRT_FIN, PANEL[0][0]), (0, LEDGE[1], PANEL[1][0]), (1, PANEL[0][1], PANEL[2][0]),
                (0, PANEL[1][1], PAR), (1, PANEL[2][1], TOP + 0.14)]
        for ph, z0, z1 in rows:
            fins = [X1 - x for x in breaks(ph)[1:-1] if depth(x, ph) < 1e-6]
            ak.piers(K, wN, fins, FIN_W, z0 + 0.02, z1 - 0.02, FIN_D, "cf_precast_cream")
        for u in (0.1, wN.L - 0.15):                   # end strips close the V ends
            wN.box(K, "md", "cf_precast_cream", u - 0.1 - (u > 1) * 0.05, u + 0.1 + (u > 1) * 0.05, LEDGE[1] + 0.01, TOP - 0.01, 0, 0.42)
    with K.tinted(DARK):                               # dark flashing along the V-shaped roof edge
        xs = breaks(1)[::-1]
        for xa, xb in zip(xs, xs[1:]):
            w = ak.Wall((xa, Y0 + depth(xa, 1)), (xb, Y0 + depth(xb, 1)))
            w.box(K, "md", "cf_metal_white", 0, w.L, TOP + 0.01, TOP + 0.08, -0.35, 0.04)


def ribs(K, w, openings, pitch=0.35):
    """Horizontal corrugations (the library's ribbed metal runs vertical): thin hi bands, broken at openings
    and at the white reveals."""
    z = GR + pitch / 2
    while z < TOP - 0.2:
        if all(abs(z - r) > 0.1 for r in (0.0, SLINE, 2 * SLINE)):
            u = 0.0
            for a, b, za, zb in sorted(o for o in openings if o[2] - 0.05 < z < o[3] + 0.05):
                ak.band(K, w, z - 0.06, z + 0.06, 0.03, "cf_metal_silver", u, a, tag="hi")
                u = b
            ak.band(K, w, z - 0.06, z + 0.06, 0.03, "cf_metal_silver", u, w.L, tag="hi")
        z += pitch


def build():
    K = ak.Kit()
    K.tint["cf_aggregate"] = BEIGE
    K.tint["cf_metal_silver"] = BLUE
    K.tint["cf_concrete_board"] = BOARD
    K.tint["cf_roof_white"] = (0.86, 0.86, 0.85)        # weathered, Esri

    n_face(K, ak.Wall((X1, Y0), (X0, Y0)))

    # W face: blue ribbed metal overcladding, full height [seen]; CCIT's link covers y -1.3..2.4 up to ~8.9 [lidar]
    wW = ak.Wall((X0, Y0), (X0, YS))
    slits = [(u, u + 0.3, 6.4, 8.0) for u in (7.0, 7.9, 8.8, 9.7, 10.6)] + [(13.0, 13.6, 11.0, 12.6)]  # [seen, approx]
    ak.punched(K, wW, GR, TOP, "cf_metal_silver", slits, "cf_glass_dark", depth=0.1, u1=E0)
    ak.punched(K, wW, GR, TOP, "cf_metal_silver", [], "cf_glass_dark", u0=E1)
    ak.punched(K, wW, ENT_TOP, TOP, "cf_metal_silver", [], "cf_glass_dark", u0=E0, u1=E1)   # over the door
    ak.entrance(K, wW, E0, E1, z=ENT_Z, doors=2, leaf=0.95, head=ENT_Z + 2.25, top=ENT_TOP, recess=0.2,
                glass="cf_glass_dark", frame="cf_metal_white", wall="cf_metal_silver", stone="cf_precast_cream")
    for z in (0.0, SLINE, 2 * SLINE):                          # white horizontal reveals [seen]
        ak.band(K, wW, z - 0.04, z + 0.04, 0.05, "cf_metal_white")
    ribs(K, wW, slits + [(E0, E1, ENT_Z, ENT_TOP)])

    # S face: flat precast with the N face's window rhythm [inferred]; ENE covers x > -3.2 up to ~11.4 [lidar]
    wS = ak.Wall((X0, YS), (X1, YS))
    swin = []
    for s, (z0, _) in enumerate(PANEL):
        swin += [(x - X0 - WIN_W / 2, x - X0 + WIN_W / 2, z0 + SILL, z0 + HEAD) for x in windows(s) if s == 2 or x < -3.9]
    ak.punched(K, wS, GR, TOP, "cf_aggregate", swin, "cf_glass_dark", depth=0.12)
    with K.tinted(PANE):
        for a, b, za, zb in swin:
            wS.quad(K, "md", "cf_glass_clear", a + 0.07, b - 0.07, za + 0.13, zb - 0.07, o=-0.08)
    ak.Wall((X1, YS), (X1, Y0)).quad(K, "lo", "cf_aggregate", 0, Y0 - YS, GR, TOP)   # E face: hidden by ENG, ENC

    # Roof [lidar, Esri]; the V panels of the parapet stand in front of its N edge
    PR = mk.ring([(X0, YS), (X1, YS), (X1, Y0), (X0, Y0)])
    ak.parapet(K, PR, ROOF, TOP - ROOF, "cf_aggregate", "cf_precast_cream", "cf_roof_white", lip=0.0)
    with K.tinted((0.68, 0.68, 0.68)):
        K.poly("lo", "cf_roof_white", [(ROOF_SPLIT, YS + 0.3), (X1 - 0.3, YS + 0.3), (X1 - 0.3, Y0 - 0.3),
                                       (ROOF_SPLIT, Y0 - 0.3)], ROOF + 0.02)
    with K.tinted(UNIT):
        U = "cf_metal_white"
        ak.prism(K, mk.rect(-8.45, -1.15, 5.1, 3.5), ROOF, ROOF + 1.3, U, U)  # machine room
        ak.prism(K, mk.rect(1.0, -0.5, 2.4, 2.6), ROOF, ROOF + 1.2, U, U, tag="md")
        ak.cylinder(K, (1.2, -0.3), 0.5, ROOF + 1.2, ROOF + 3.8, U, top=U, n=10, tag="hi")
        for c, w, d, h in (((0.5, 8.0), 2.0, 1.6, 1.0), ((7.0, -0.5), 2.5, 1.4, 1.0), ((-3.5, 5.0), 1.0, 1.0, 0.6),
                           ((12.0, 3.0), 1.2, 1.2, 0.7)):
            ak.prism(K, mk.rect(*c, w, d), ROOF, ROOF + h, U, U, tag="hi")
    for fs in K.parts.values():                       # z 0 = EN F01 viewer base (see DZ)
        fs[:] = [[(x, y, z - DZ) for x, y, z in f] for f in fs]
    return K


_bake_ao, _render_setup = mk.bake_ao, mk.render_setup


def bake_ao(obj, samples=64):
    """shortcut: modelkit's AO ground plane sits at z 0; lift the model so it meets the B1 wall foot (as ENB)."""
    obj.location.z += DZ - GR
    try:
        _bake_ao(obj, samples)
    finally:
        obj.location.z -= DZ - GR


def render_setup(*a, **kw):
    objs = _render_setup(*a, **kw)
    objs[0].location.z = GR - DZ                 # render ground at the B1 wall foot, B1 shows
    return objs


mk.bake_ao, mk.render_setup = bake_ao, render_setup


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 320, 28), (640, 480)), **CAMERAS}
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Engineering Block D", storeys=4,
                  notes="B1 exposed on N and W; serrated precast N face; W face overclad in blue ribbed metal")


def render_views(names=None):
    """View-only cmps after main(render=False); render_setup puts the ground at the B1 wall foot.
    names: subset of VIEWS (default all)."""
    ak.show_tier("hi")
    mk.render_setup()
    for n, (cam, size) in VIEWS.items():
        if not names or n in names:
            mk.render(os.path.join(OUT, "renders", "view_only", f"{n}.png"), cam, size)


if __name__ == "__main__":
    main()
