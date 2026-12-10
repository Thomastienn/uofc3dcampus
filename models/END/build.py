"""END (Engineering Block D) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/END/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: END.blend, END.glb (hi), END_md.glb, END_lo.glb, meta.json, renders/.
References and marks: refpack/REFS.md.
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
    "vo_sv_ne": ak.sv_cam(-5.0, 36.8, -0.6 - DZ, 150, 12, 73.74, (1024, 768)),
    "vo_sv_nw": ak.sv_cam(-24.0, 34.2, -1.7 - DZ, 160, 22, 59.8, (1024, 768)),   # pano wJOEpugw.., NW lane
    "vo_top": (((-1.9, 4.8, 700.0), (-1.9, 4.81, 0.0), 350.0), (768, 768)),  # Esri z20 mosaic, 72 m
}
# lo: 3 materials (precast, glass, metal); roofs read as light grey metal from above
LO_MERGE = {"cf_concrete_grey": "cf_aggregate", "cf_rooftop_mech": "cf_aggregate",
            "cf_metal_white": "cf_metal_silver", "cf_roof_white": "cf_metal_silver", "cf_roof_grey": "cf_metal_silver"}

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
H = ROOF / 3
TOP = ROOF + 0.6                 # parapet fascia top [seen: thin band over F03; lidar shows no step]
# N face [plan F01 serrations + seen]: shallow V bays 3.19 m wide, 0.37 m deep, a precast fin at
# each valley; F02's bays are shifted half a bay (windows and fins staggered storey to storey).
P, A, PH0 = 3.19, 0.37, -11.3
FIN_W, FIN_D = 0.25, 0.42
WIN_W, SILL, HEAD = 0.9, 1.2, 3.7   # one tall window on each V face [seen]
BEIGE = (0.9, 0.86, 0.82)         # exposed-aggregate precast, tan
BLUE = (0.08, 0.3, 0.56)         # W face ribbed metal overcladding, steel navy [seen 2025-26, matched to p1 pano]
CMU = (0.88, 0.84, 0.76)         # B1 block: warm tan-grey limestone-like [seen sv 2023-05, was cool grey]
FIN = (1.0, 0.95, 0.88)          # fins and the F01 ledge: smooth precast, lighter than the panels [seen]
# W entrance: OSM node (-13.4, -2.9) [entrance=yes, no other tags], S of CCIT's link. Position [seen: OSM];
# look [inferred] (sv 2023-05 shots show only the N face and a glimpse of the W blue cladding; N face has no door [seen sv 2023-05]): no eye-level photo exists, so a glazed double door with sidelights, recessed 0.2 m,
# at the B1 grade (W grade -2.9..-3.27 [lidar]) in the blue overcladding.
E0, E1 = 15.9, 18.5              # u on the W wall (from the NW corner, +u south): y -1.6..-4.2
ENT_Z, ENT_TOP = -3.28, -0.55
ROOF_SPLIT = 7.5                # Esri: pale membrane W of x 7.5, grey E of it


def eye(w, u, out, du, zg):
    """Eye-level camera (1.7 m over drawn ground zg) `out` m in front of wall w, looking at u; DZ applied."""
    return ((w.p(u + du, out, zg + 1.7 - DZ), w.p(u, 0, zg + 1.6 - DZ), 24.0), (1024, 640))


CAMERAS["ent_W"] = eye(ak.Wall((X0, Y0), (X0, YS)), 17.2, 10.0, 3.0, ENT_Z)


def phase(s):
    return PH0 + (P / 2 if s == 1 else 0.0)


def depth(x, s):
    """V-bay offset out of the y = Y0 plane at x on storey s (0 at the fins, A mid-bay)."""
    f = ((x - phase(s)) % P) / P
    return A * (1 - abs(2 * f - 1))


def breaks(s, step):
    """x of the bay breakpoints (every `step` of a bay, phase of storey s) inside X0..X1, plus the ends."""
    k0 = int((X0 - phase(s)) // step)
    xs = [phase(s) + k * step for k in range(k0, k0 + int((X1 - X0) / step) + 3)]
    return [X0] + [x for x in xs if X0 + 1e-3 < x < X1 - 1e-3] + [X1]


def n_storey(K, s):
    """One storey of the serrated N face: each V face is a short wall with one punched window."""
    z0, z1 = s * H, (ROOF - 0.02 if s == 2 else (s + 1) * H)
    xs = breaks(s, P / 2)[::-1]                        # east to west: the faces look north
    for xa, xb in zip(xs, xs[1:]):
        w = ak.Wall((xa, Y0 + depth(xa, s)), (xb, Y0 + depth(xb, s)))
        u = 0.15 if depth(xa, s) > depth(xb, s) else w.L - 0.15 - WIN_W     # pairs close at the V peak [seen]
        win = [(u, u + WIN_W, z0 + SILL, z0 + HEAD)] if w.L > 1.3 else []
        ak.punched(K, w, z0, z1, "cf_aggregate", win, "cf_glass_dark", depth=0.12)
    wN = ak.Wall((X1, Y0), (X0, Y0))
    fins = [X1 - x for x in breaks(s, P)[1:-1] if depth(x, s) < 1e-6]
    with K.tinted(FIN):
        ak.piers(K, wN, fins, FIN_W, z0 + (0.02 if s else 0), (TOP + 0.12 if s == 2 else z1 - 0.02), FIN_D, "cf_concrete_grey")


def ledge(K, s):
    """Horizontal faces where storey s sits on storey s - 1 (their V bays are staggered)."""
    xs = sorted(set(breaks(s, P / 4) + breaks(s - 1, P / 4)))
    for xa, xb in zip(xs, xs[1:]):
        xm = (xa + xb) / 2
        lo_out = depth(xm, s - 1) > depth(xm, s)       # lower storey sticks out: an up-facing ledge
        pts = [(xa, Y0 + depth(xa, s)), (xb, Y0 + depth(xb, s)), (xb, Y0 + depth(xb, s - 1)), (xa, Y0 + depth(xa, s - 1))]
        pts = [p for i, p in enumerate(pts) if abs(p[0] - pts[i - 1][0]) + abs(p[1] - pts[i - 1][1]) > 1e-4]
        if len(pts) >= 3:
            K.face("lo", "cf_aggregate", [(x, y, s * H) for x, y in pts], (0, 0, 1 if lo_out else -1))


def bay_windows(z0):
    """Window pairs in the N-face rhythm (one per half bay) as openings on the S wall (u = x - X0)."""
    out = []
    for x in breaks(0, P / 2)[:-1]:
        xc = x + P / 4
        if X0 + 0.8 < xc < X1 - 0.8:
            out.append((xc - X0 - WIN_W / 2, xc - X0 + WIN_W / 2, z0 + SILL, z0 + HEAD))
    return out


def ribs(K, w, openings, pitch=0.35):
    """Horizontal corrugations (the library's ribbed metal runs vertical): thin hi bands, broken at openings
    and at the white reveals."""
    z = GR + pitch / 2
    while z < TOP - 0.2:
        if all(abs(z - r) > 0.1 for r in (0.0, H, 2 * H)):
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
    K.tint["cf_concrete_grey"] = CMU
    K.tint["cf_rooftop_mech"] = (0.92, 0.92, 0.92)
    K.tint["cf_roof_white"] = (0.86, 0.86, 0.85)        # weathered, Esri

    # N face: B1 grey block with small windows [seen], F01 ledge, three serrated precast storeys
    wN = ak.Wall((X1, Y0), (X0, Y0))
    b1win = [(u, u + 1.2, -2.1, -1.0) for u in (2.0, 8.4, 14.8, 21.2, 27.0)]   # sparse [seen, positions approx]
    ak.punched(K, wN, GR, -0.5, "cf_concrete_grey", b1win, "cf_glass_dark", depth=0.1)
    with K.tinted(FIN):
        wN.box(K, "lo", "cf_concrete_grey", -0.05, wN.L + 0.05, -0.5, -0.02, 0, 0.5)
    for s in range(3):
        n_storey(K, s)
    for s in (1, 2):
        ledge(K, s)
    for u in (0.125, wN.L - 0.125):                    # corner fins close the V ends
        with K.tinted(FIN):
            wN.box(K, "md", "cf_concrete_grey", u - FIN_W / 2, u + FIN_W / 2, 0.0, TOP + 0.12, 0, FIN_D)
    wN.quad(K, "lo", "cf_aggregate", 0, wN.L, ROOF - 0.02, TOP, o=A)     # parapet fascia, flush with the V peaks
    K.face("lo", "cf_aggregate", [(X0, Y0, ROOF - 0.02), (X1, Y0, ROOF - 0.02), (X1, Y0 + A, ROOF - 0.02),
                                  (X0, Y0 + A, ROOF - 0.02)], (0, 0, -1))

    # W face: blue ribbed metal overcladding, full height [seen]; CCIT's link covers y -1.3..2.4 up to ~8.9 [lidar]
    wW = ak.Wall((X0, Y0), (X0, YS))
    slits = [(u, u + 0.3, 6.4, 8.0) for u in (7.0, 7.9, 8.8, 9.7, 10.6)] + [(13.0, 13.6, 11.0, 12.6)]  # [seen, approx]
    ak.punched(K, wW, GR, TOP, "cf_metal_silver", slits, "cf_glass_dark", depth=0.1, u1=E0)
    ak.punched(K, wW, GR, TOP, "cf_metal_silver", [], "cf_glass_dark", u0=E1)
    ak.punched(K, wW, ENT_TOP, TOP, "cf_metal_silver", [], "cf_glass_dark", u0=E0, u1=E1)   # over the door
    ak.entrance(K, wW, E0, E1, z=ENT_Z, doors=2, leaf=0.95, head=ENT_Z + 2.25, top=ENT_TOP, recess=0.2,
                glass="cf_glass_dark", frame="cf_metal_white", wall="cf_metal_silver", stone="cf_concrete_grey")
    for z in (0.0, H, 2 * H):                          # white horizontal reveals [seen]
        ak.band(K, wW, z - 0.04, z + 0.04, 0.05, "cf_metal_white")
    ribs(K, wW, slits + [(E0, E1, ENT_Z, ENT_TOP)])

    # S face: precast with window pairs [inferred]; ENE covers x > -3.2 up to ~11.4 [lidar]
    wS = ak.Wall((X0, YS), (X1, YS))
    swin = []
    for s in range(3):
        swin += [o for o in bay_windows(s * H) if s == 2 or o[1] < -3.2 - X0]
    ak.punched(K, wS, GR, TOP, "cf_aggregate", swin, "cf_glass_dark", depth=0.12)
    ak.Wall((X1, YS), (X1, Y0)).quad(K, "lo", "cf_aggregate", 0, Y0 - YS, GR, TOP)   # E face: hidden by ENG, ENC

    # Roof [lidar, Esri]: the parapet ring reaches the V peaks on the N
    PR = mk.ring([(X0, YS), (X1, YS), (X1, Y0 + A), (X0, Y0 + A)])
    ak.parapet(K, PR, ROOF, TOP - ROOF, "cf_aggregate", "cf_concrete_grey", "cf_roof_white")
    K.poly("lo", "cf_roof_grey", [(ROOF_SPLIT, YS + 0.3), (X1 - 0.3, YS + 0.3), (X1 - 0.3, Y0 + A - 0.3),
                                  (ROOF_SPLIT, Y0 + A - 0.3)], ROOF + 0.02)
    ak.prism(K, mk.rect(-8.45, -1.15, 5.1, 3.5), ROOF, ROOF + 1.3, "cf_rooftop_mech", "cf_rooftop_mech")  # machine room
    ak.prism(K, mk.rect(1.0, -0.5, 2.4, 2.6), ROOF, ROOF + 1.2, "cf_rooftop_mech", "cf_rooftop_mech", tag="md")
    ak.cylinder(K, (1.2, -0.3), 0.5, ROOF + 1.2, ROOF + 3.8, "cf_rooftop_mech", top="cf_rooftop_mech", n=10, tag="hi")
    for c, w, d, h in (((0.5, 8.0), 2.0, 1.6, 1.0), ((7.0, -0.5), 2.5, 1.4, 1.0), ((-3.5, 5.0), 1.0, 1.0, 0.6),
                       ((12.0, 3.0), 1.2, 1.2, 0.7)):
        ak.prism(K, mk.rect(*c, w, d), ROOF, ROOF + h, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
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
