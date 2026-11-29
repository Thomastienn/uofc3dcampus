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
REFS = 2                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    # Qyd winter aerial crop from the SSW; hand-set camera (too few sharp points for a fit)
    "ref1_qyd_aerial": (((201.6, -1249.5, 842.8), (28.5, -18.0, 4.0), 465.0), (750, 450)),
    # KartaView frame 229548021 (CC BY-SA 4.0) from the SW road: W pavilion and Great Hall gable.
    # 5 points (pavilion corners + apex, wing gable apex), position bounded near the road; rms 8 px
    "ref2_kv_229548021": ({"loc": (-19.94, -55.0, 0.9), "euler": (1.718, -0.117, 0.104), "lens": 46.48},
                          (768, 432)),
    # view-only UC aerial (refs/view_only/vo1_uc_aerial.jpg, 768 x 457): 7 roof points, camera fitted
    # jointly with the eave/apex heights, ridge held at the City 3D value; rms 10 px
    "view_only/vo1_uc_aerial": ({"loc": (-707.17, 112.45, 472.44), "euler": (0.982, -0.036, -1.696),
                                 "lens": 235.08}, (768, 457)),
}


# -------------------------------------------------------------------- BUILD ----
# Rozsa Centre (1997, Culham Pedersen Valentine). Ridge from the City 3D dataset, other heights from
# the UC aerial fit and KartaView street frames of the W side, see refpack/REFS.md.
import math  # noqa: E402

Z_ROOF = 6.4                    # flat gravel roofs of the ring; parapet top 7.0 [KartaView SW frames, +-0.7 m]
Z_GROUND = -2.0                 # walls start here: grade falls 1.9 m from the N entrance to the S tip [City 3D]
PAR = 0.6                       # parapet
BASE = 1.2                      # tan base band [seen, aerial]
HALL = dict(cx=4.0, cy=-13.0, L=38.0, W=21.0, ang=-60.3, eave=10.4, ridge=16.4)   # Esri roof + B1 walls; ridge from City 3D (1125.55 m), eave from the UC aerial fit
WING = dict(cx=-13.2, cy=13.5, L=23.0, W=12.0, ang=29.9, eave=7.6, ridge=11.5)    # Great Hall, OSM NW edge
HEIGHT = HALL["ridge"]
WHITE = (0.97, 0.97, 0.95)
TAN = (0.74, 0.68, 0.58)
ROOF_HALL = (0.97, 0.97, 0.97)
ROOF_WING = (0.80, 0.83, 0.88)
PAV_EAVE = 8.0


def pitched(B, cx, cy, L, W, ang, eave, ridge, hip0, hip1, roof, wall, troof, twall):
    """Rectangular pitched roof, ridge along ang; hip0/hip1 = hip depth (m) at the -L/+L ends,
    0 = vertical gable triangle (wall tile). Walls under the eave are built by the caller."""
    a = math.radians(ang)
    ux, uy, vx, vy = math.cos(a), math.sin(a), -math.sin(a), math.cos(a)
    P = lambda s, t, z: (cx + s * ux + t * vx, cy + s * uy + t * vy, z)  # noqa: E731
    h = W / 2
    r0 = P(-L / 2 + hip0, 0, ridge)
    r1 = P(L / 2 - hip1, 0, ridge)
    e = [P(-L / 2, -h, eave), P(L / 2, -h, eave), P(L / 2, h, eave), P(-L / 2, h, eave)]
    faces = [([e[0], e[1], r1, r0], roof, troof), ([e[2], e[3], r0, r1], roof, troof),
             ([e[3], e[0], r0], roof if hip0 else wall, troof if hip0 else twall),
             ([e[1], e[2], r1], roof if hip1 else wall, troof if hip1 else twall)]
    for pts, tile, tint in faces:
        slope_face(B, pts, tile, tint, (cx, cy), eave, ridge)


def slope_face(B, pts, tile, tint, c, z0, z1):
    """U along the face's first (eave) edge at real tile width, V stretched z0..z1."""
    w = mk.TRIM["tiles"][tile]["width_m"]
    dx, dy = pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]
    n = math.hypot(dx, dy)
    b, t = B.strip(tile)
    uvs = [(((p[0] - pts[0][0]) * dx + (p[1] - pts[0][1]) * dy) / n / w, b + (t - b) * (p[2] - z0) / (z1 - z0))
           for p in pts]
    mx, my = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    B.face(pts, uvs, tint, facing=(mx - c[0], my - c[1], 0.1))


def pyramid(B, cx, cy, r, n, ang, z0, z1, tile, tint):
    """n-sided pyramid roof (octagon pavilion, entrance pavilion)."""
    ring = [(cx + r * math.cos(math.radians(ang + 360 * i / n)), cy + r * math.sin(math.radians(ang + 360 * i / n)))
            for i in range(n)]
    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]
        slope_face(B, [(a[0], a[1], z0), (b[0], b[1], z0), (cx, cy, z1)], tile, tint, (cx, cy), z0, z1)


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    # One/two-storey ring on the OSM footprint: tan base, white panels, sparse windows [aerial + inferred]
    for W in mk.walls(B, fp):
        k = rng.uniform(0.95, 1.0)
        W.quad(0, None, Z_GROUND, BASE, "neutral", tint=tuple(c * k for c in TAN))
        if W.L > 12 and W.n[0] > -0.3:      # W-facing walls are near-blank white panels [KartaView]
            W.quad(0, None, BASE, 5.0, "precast_punched_25", tint=tuple(c * k for c in WHITE))
            W.quad(0, None, 5.0, Z_ROOF + PAR, "stucco", tint=tuple(c * k for c in WHITE))
        else:
            W.quad(0, None, BASE, Z_ROOF + PAR, "stucco", tint=tuple(c * k for c in WHITE))
    mk.parapet(B, fp, Z_ROOF, h=PAR, t=0.3, outer=None, inner="stucco", cap="white", roof="roof_gravel")
    # Concert hall (Eckhardt-Gramatte Hall): white walls over the flat roof, metal roof hipped at both ends [Esri, UC aerial]
    hall = mk.rect(HALL["cx"], HALL["cy"], HALL["L"], HALL["W"], HALL["ang"])
    mk.extrude(B, hall, [(Z_ROOF, HALL["eave"], "stucco", WHITE)], roof=None)
    pitched(B, **HALL, hip0=4.0, hip1=4.0, roof="metal_seam", wall="stucco", troof=ROOF_HALL, twall=WHITE)
    # Husky Oil Great Hall wing: gabled standing-seam roof on the NW edge
    wing = mk.rect(WING["cx"], WING["cy"], WING["L"], WING["W"], WING["ang"])
    mk.extrude(B, wing, [(Z_ROOF, WING["eave"], "stucco", WHITE)], roof=None)
    pitched(B, **WING, hip0=0, hip1=0, roof="metal_seam", wall="stucco", troof=ROOF_WING, twall=WHITE)
    # Pyramid skylights: octagon at the N entrance, square pavilion at the W corner [Esri, UC aerial]
    pyramid(B, 4.6, 22.0, 4.2, 8, 22.5, Z_ROOF + PAR, 10.2, "metal_seam", ROOF_WING)
    # W pavilion: a 7.6 m white cube standing 1 m above the ring parapet, pyramid apex 10.4 [KartaView, UC aerial fit]
    pav = mk.rect(-27.5, 2.6, 7.6, 7.6, 29.9)
    mk.prism(B, mk.offset_ring(pav, -0.05), Z_ROOF + PAR, PAV_EAVE, "stucco", top=None, tint=WHITE)
    pyramid(B, -27.5, 2.6, 7.6 / math.sqrt(2), 4, 74.9, PAV_EAVE, 10.4, "metal_seam", ROOF_WING)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/4976661", name="Rozsa Centre",
                         notes="Ridge from City of Calgary 3D Buildings (struct 1557108); eave/apex heights from an aerial fit; W side checked against KartaView frames")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
