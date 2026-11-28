"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}
# View-only check camera for the UCalgary drone photo (crop of refs/view_only/vo_drone_full.jpg);
# its render and cmp stay out of git (renders/*.png, renders/view_only/).
CAMERAS["vo_drone"] = (((420.0, -5.0, 150.0), (-5.0, 2.0, 8.0), 125.0), (950, 400))


# -------------------------------------------------------------------- BUILD ----
# Science Theatres (1970): low one-storey ring around a taller lecture-theatre block.
# z = 0 is storey 01 at about 1106.5 m ASL (E/W/S grade 1105.3-1106.8 m; N grade near MS 1110.7 m).
# Max roof 1120.83 m ASL (City of Calgary 3D Buildings, struct 1557075) = z 14.3 at the N-lobe skylight.
# Edge and low-roof heights from the view-only drone photo and satellite shadows (refpack/REFS.md).
Z_LOW = 6.0                     # roof of the low ring (W block, S box, N wing)
Z_HIGH = 10.5                   # theatre-lobe roof edge (top of the board-formed walls)
Z_APEX = 13.6                   # high point of each lobe's faceted roof, at its W edge
Z_SKY = 14.3                    # top of the N-lobe skylight box (dataset max)
PAR = 0.6                       # concrete upstand / parapet
HEIGHT = Z_SKY
SPLIT_Y = 6.0                   # seam between the N and S theatre lobes (satellite: curved upstand)
LOBE_INSET = 4.0                # E/S/N terrace (podium at Z_LOW) around the lobes [seen in drone]

CONC = (1.0, 0.97, 0.9)         # warm beige concrete
ROOF = (0.8, 0.74, 0.64)        # tan roof (cream swatch: a stretched gravel tile streaks)

# Theatre block west edge: the wall line under the satellite shadow, from N edge to S edge.
BW_N, BW_S = (-17.0, 28.7), (-4.0, -22.2)


def parts():
    fp = [tuple(p) for p in O["osm_footprint"]][:-1]  # CCW, closed ring: drop the repeat
    i = {p: k for k, p in enumerate(fp)}
    def seg(a, b):                                    # fp[a..b] inclusive
        return fp[i[a]:i[b] + 1]
    west = [BW_N] + seg((-22.05, 28.74), (-6.48, -23.65)) + [BW_S]
    sbox = seg((-1.62, -20.82), (14.5, -19.12))
    nwing = seg((12.6, 27.17), (-11.24, 28.9))
    theatre = [BW_S, (-1.62, -20.82)] + seg((14.5, -19.12), (12.6, 27.17)) + [(-11.24, 28.9), BW_N]
    return [mk.ring(r) for r in (west, sbox, nwing)], mk.ring(theatre)


def clip_y(ring, y0, keep_north):
    """Half-plane clip of a CCW ring at y = y0 (Sutherland-Hodgman, one edge)."""
    inside = (lambda p: p[1] >= y0) if keep_north else (lambda p: p[1] <= y0)
    out = []
    for k, a in enumerate(ring):
        b = ring[(k + 1) % len(ring)]
        if inside(a):
            out.append(a)
        if inside(a) != inside(b):
            t = (y0 - a[1]) / (b[1] - a[1])
            out.append((a[0] + t * (b[0] - a[0]), y0))
    return mk.ring(out)


def lobe_ring(th):
    """Theatre ring without edges < 3 m, inset by LOBE_INSET except on the W edge (BW line, which
    the satellite shadow shows as the lobe wall itself)."""
    r = [th[0]]
    for p in th[1:]:
        if ((p[0] - r[-1][0]) ** 2 + (p[1] - r[-1][1]) ** 2) ** 0.5 >= 3.0:
            r.append(p)
    dx, dy = BW_N[0] - BW_S[0], BW_N[1] - BW_S[1]
    L = (dx * dx + dy * dy) ** 0.5
    nx, ny = -dy / L * LOBE_INSET, dx / L * LOBE_INSET        # W-pointing normal of the BW edge
    r = [(p[0] + nx, p[1] + ny) if p in (BW_N, BW_S) else p for p in r]
    return mk.offset_ring(mk.ring(r), -LOBE_INSET)


def fan_roof(B, ring, z_edge, apex, tint):
    """Low-slope faceted roof: one triangle per edge up to an apex (x, y, z)."""
    for k, a in enumerate(ring):
        b = ring[(k + 1) % len(ring)]
        pts = [(*a, z_edge), (*b, z_edge), apex]
        B.face(pts, B.uv_flat("cream", pts), tint=tint, facing=(0, 0, 1))


def shared(a, b, others, tol=0.05):
    """True when wall a-b lies on an edge of another part (internal wall: skip it)."""
    def on(p, q, r):
        dx, dy = r[0] - q[0], r[1] - q[1]
        L2 = dx * dx + dy * dy
        t = ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / L2
        if t < -1e-3 or t > 1 + 1e-3:
            return False
        return abs((p[0] - q[0]) * dy - (p[1] - q[1]) * dx) / L2 ** 0.5 < tol
    for o in others:
        for k in range(len(o)):
            q, r = o[k], o[(k + 1) % len(o)]
            if on(a, q, r) and on(b, q, r):
                return True
    return False


def block(B, ring, others, z_base, z_low, z_roof, rng, flat=True):
    """Walls (skipping shared edges below z_low), parapet with concrete cap, flat roof."""
    for W in mk.walls(B, ring):
        z0 = z_low if shared(W.a, W.p(W.L, 0, 0)[:2], others) else z_base
        if z0 < z_roof + PAR:
            W.quad(0, None, z0, z_roof + PAR, "concrete_board", tint=tuple(c * mk.jitter(rng, 0.95, 1.0)[0] for c in CONC), stack=True)
    mk.parapet(B, ring, z_roof, h=PAR, t=0.35, outer=None, inner="concrete_board", cap="concrete", roof=None)
    if flat:
        B.poly(mk.offset_ring(ring, -0.35), z_roof, "cream", tint=ROOF)


def pyramid(B, cx, cy, s, z0, h):
    c = [(cx - s, cy - s), (cx + s, cy - s), (cx + s, cy + s), (cx - s, cy + s)]
    for k in range(4):
        a, b = c[k], c[(k + 1) % 4]
        pts = [(*a, z0), (*b, z0), (cx, cy, z0 + h)]
        B.face(pts, B.uv_flat("glass_black", pts), facing=((a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy, 0.5))


def build():
    low, th = parts()
    B = mk.Builder()
    rng = random.Random(1)
    for k, r in enumerate(low):
        block(B, r, [th], 0.0, 0.0, Z_LOW, rng, flat=k != 1)
    # S box: low hipped roof [seen in drone]
    cx, cy = (sum(p[i] for p in low[1]) / len(low[1]) for i in (0, 1))
    fan_roof(B, mk.offset_ring(low[1], -0.35), Z_LOW, (cx, cy, Z_LOW + 1.5), ROOF)
    # theatre footprint: podium at Z_LOW (its walls shared with the low ring are internal: skipped)
    block(B, th, low, 0.0, Z_LOW + PAR, Z_LOW, rng)
    # two theatre lobes on the podium; the seam between them keeps only its upstand above the edge
    lr = lobe_ring(th)
    lobes = [clip_y(lr, SPLIT_Y, True), clip_y(lr, SPLIT_Y, False)]
    apexes = [(-9.0, 15.0, Z_APEX), (-5.0, -8.0, Z_APEX)]  # roofs rise W over the raked seating
    for k, lobe in enumerate(lobes):
        block(B, lobe, [lobes[1 - k]], Z_LOW, Z_LOW, Z_HIGH, rng, flat=False)
        fan_roof(B, mk.offset_ring(lobe, -0.35), Z_HIGH, apexes[k], ROOF)
    # roof skylights [seen in satellite + drone]
    mk.prism(B, mk.rect(-9.0, 16.0, 5.5, 8.0, -8), Z_APEX - 0.6, Z_SKY, "curtain_grey", top="glass_black")
    pyramid(B, -52.0, 4.0, 2.6, Z_LOW, 2.0)
    # entrances [inferred]: N wing north face, W block west face, E face of theatre block
    for ring, pt in ((low[2], (-2.0, 47.0)), (low[0], (-67.6, 6.0)), (th, (29.4, -1.0))):
        for W in mk.walls(B, ring):
            u = W.u_of(pt)
            if 0.5 < u < W.L - 0.5 and abs(W.p(u, 0, 0)[0] - pt[0]) + abs(W.p(u, 0, 0)[1] - pt[1]) < 0.6:
                W.quad(max(0, u - 4.5), min(W.L, u + 4.5), 0.0, 3.6, "storefront", off=0.03)
                break
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes="Science Theatres (1970, McMillan Long & Associates). No free exterior photo found; max height "
                               "from City of Calgary 3D Buildings (struct 1557075), other heights from a view-only "
                               "drone photo and satellite shadows. B1 basement and tunnel 103Z not modelled.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
