"""Campus PBR material library, generated procedurally (numpy + PIL, no photo pixels).

    python3 models/_shared/materials/make_materials.py

Writes next to this file: <tex>.webp (base colour, sRGB), <tex>_n.webp (normal, OpenGL +Y)
and library.json, the table every build reads (models/_tools/archkit.py). Every texture is
square, tiles seamlessly and covers `tile_m` x `tile_m` metres.
Material names are global keys in the viewer: never change a material's factors in place;
add a new name instead (then rebuild every model that uses it).
"""

import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))


# ------------------------------------------------------------------ fields ----
def fbm(n, seed, beta=2.2, stretch=(1, 1)):
    """Tileable fractal noise (spectral synthesis), z-scored. stretch > 1 elongates along that axis (x, y)."""
    f = np.fft.fftfreq(n) * n
    fx, fy = np.meshgrid(f * stretch[0], f * stretch[1])
    k = np.hypot(fx, fy)
    k[0, 0] = 1
    spec = np.fft.fft2(np.random.default_rng(seed).normal(size=(n, n))) / k ** (beta / 2)
    spec[0, 0] = 0
    x = np.real(np.fft.ifft2(spec))
    return (x - x.mean()) / x.std()


def grid(n, nx, ny, joint, bond, seed):
    """Running-bond (bond=0.5) or stack-bond (0) cells: per-cell random value in [0, 1), joint mask, x/y in cell."""
    y, x = np.mgrid[0:n, 0:n] + 0.5
    row = np.floor(y * ny / n).astype(int)
    bx = x * nx / n + (row % 2) * bond
    col = np.floor(bx).astype(int) % nx
    fx, fy = bx % 1, (y * ny / n) % 1
    jm = (fx * n / nx < joint) | (fy * n / ny < joint)
    rnd = np.random.default_rng(seed).random(nx * ny)
    return rnd[row * nx + col], jm, fx, fy


def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255


def mix(a, b, t):
    """Blend colours a, b (hex) by the field t in [0, 1] -> (n, n, 3)."""
    t = np.clip(t, 0, 1)[..., None]
    return hexrgb(a) * (1 - t) + hexrgb(b) * t


def pebbles(n, count, rmin, rmax, colors, seed):
    """Tileable disks with random colours over a dark base; returns (rgb, height m-ish 0..1)."""
    rng = np.random.default_rng(seed)
    rgb = np.zeros((n, n, 3)) + hexrgb(colors[0]) * 0.55
    h = np.zeros((n, n))
    for _ in range(count):
        cx, cy, r = rng.random() * n, rng.random() * n, rng.uniform(rmin, rmax)
        R = int(r) + 1
        ys, xs = np.mgrid[-R:R + 1, -R:R + 1]
        d = np.hypot(xs + (cx % 1), ys + (cy % 1)) / r
        m = d < 1
        iy, ix = (ys + int(cy)) % n, (xs + int(cx)) % n
        dome = np.sqrt(np.clip(1 - d ** 2, 0, 1))
        upd = m & (dome > h[iy, ix])
        c = hexrgb(colors[rng.integers(len(colors))]) * rng.uniform(0.8, 1.15)
        h[iy[upd], ix[upd]] = dome[upd]
        rgb[iy[upd], ix[upd]] = c * (0.75 + 0.25 * dome[upd, None])
    return rgb, h


# -------------------------------------------------------------- textures ----
# name -> (px, tile metres, builder(n) -> (rgb 0..1, height metres) ; height None = no normal map)
def brick(seed, colors, mortar):
    def f(n):
        v, jm, _, _ = grid(n, 6, 18, 2.2, 0.5, seed)           # 0.2 m x 66.7 mm modular coursing
        base = np.array([hexrgb(c) for c in colors])[(v * len(colors)).astype(int)]
        rgb = base * (0.9 + 0.2 * np.random.default_rng(seed).random() + 0.05 * fbm(n, seed + 1)[..., None])
        rgb[jm] = hexrgb(mortar) * (0.95 + 0.04 * fbm(n, seed + 2)[jm, None])
        return rgb, np.where(jm, -0.008, 0.0) + 0.0005 * fbm(n, seed + 3, 2.8)
    return f


def concrete(c1, c2, seed, amp=0.35):
    return lambda n: (mix(c1, c2, 0.5 + amp * fbm(n, seed)) * (1 + 0.03 * fbm(n, seed + 1, 1.2))[..., None],
                      0.0006 * fbm(n, seed + 2, 1.4))


def board(n):
    v, jm, _, _ = grid(n, 2, 16, 1.0, 0.5, 21)                 # 0.15 m boards, 1.2 m long
    grain = fbm(n, 22, 1.8, (6, 1))
    rgb = mix("#8f8e89", "#b2b1ab", 0.5 + 0.25 * grain + 0.4 * (v - 0.5))
    rgb[jm] *= 0.8
    return rgb, np.where(jm, -0.004, 0.0) + 0.001 * grain


def flutes(n):
    x = (np.arange(n) + 0.5) * 8 / n % 1                     # 0.15 m half-round flutes
    prof = np.sqrt(np.clip(1 - (2 * x - 1) ** 2, 0, 1)) * 0.03
    h = np.tile(prof, (n, 1)) + 0.0005 * fbm(n, 31)
    return mix("#9c9b96", "#b4b3ad", 0.5 + 0.3 * fbm(n, 32)) * (0.85 + 0.15 * h[..., None] / 0.03), h


def aggregate(n):
    rgb, h = pebbles(n, 2600, 1.5, 4, ["#a89b86", "#8f8579", "#c2b6a0", "#7a7268", "#b59c7f"], 41)
    rgb = np.where(h[..., None] > 0, rgb, mix("#9d968a", "#b0a999", 0.5 + 0.3 * fbm(n, 42)))
    return rgb, 0.004 * h


def stone(n):
    v, jm, fx, fy = grid(n, 4, 8, 1.6, 0.5, 51)               # 0.6 x 0.3 m ashlar courses
    rgb = mix("#a99c80", "#c4b796", 0.3 + 0.5 * v + 0.15 * fbm(n, 52)) * (1 + 0.06 * fbm(n, 53, 1.3, (2.5, 1)))[..., None]
    rgb[jm] = hexrgb("#8c8576")
    return rgb, np.where(jm, -0.01, 0.0) + 0.0015 * fbm(n, 54, 2.8)


def panels(c1, c2, seed):
    def f(n):
        v, jm, _, _ = grid(n, 2, 4, 1.5, 0.0, seed)            # 1.5 x 0.75 m panels
        rgb = mix(c1, c2, 0.4 * v + 0.3 + 0.2 * fbm(n, seed + 1))
        rgb[jm] *= 0.45
        return rgb, np.where(jm, -0.01, 0.0)
    return f


def ribs(n):
    x = (np.arange(n) + 0.5) * 4 / n % 1                       # 0.25 m trapezoid ribs
    prof = np.clip(np.minimum(x, 1 - x) * 8 - 1.2, 0, 1) * 0.03
    h = np.tile(prof, (n, 1))
    return mix("#cfd1d2", "#e8e9ea", 0.5 + 0.2 * fbm(n, 61, 2.0, (1, 10))), h


def membrane(n):
    y = (np.arange(n) + 0.5) * 4 / n % 1                       # 1.5 m roll seams
    seam = np.tile(((y < 0.02) * 1.0)[:, None], (1, n))
    rgb = mix("#d9d9d6", "#f2f2ef", 0.6 + 0.25 * fbm(n, 71)) * (1 - 0.12 * seam)[..., None]
    return rgb, 0.003 * seam + 0.0005 * fbm(n, 72)


def gravel(n):
    rgb, h = pebbles(n, 1800, 2.5, 5, ["#8f8a80", "#a49d90", "#6f6b66", "#b8b0a2"], 81)
    return rgb, 0.006 * h


def green(n):
    t = 0.5 + 0.3 * fbm(n, 91, 2.4)
    rgb = mix("#4d6b2e", "#7f8f3c", t) * (0.85 + 0.2 * (fbm(n, 92, 1.2) > 0.6))[..., None]
    rgb = np.where((fbm(n, 93, 2.6) > 1.4)[..., None], hexrgb("#8a4b3a"), rgb)   # reddish sedum patches
    return rgb, 0.01 * np.clip(fbm(n, 94, 1.6), -2, 2)


def cedar(n):
    v, jm, _, _ = grid(n, 1, 12, 1.2, 0.0, 101)                # 0.1 m boards, horizontal
    grain = fbm(n, 102, 2.0, (20, 1))
    rgb = mix("#8a5a35", "#b98756", 0.45 + 0.35 * (v - 0.5) + 0.2 * grain)
    rgb[jm] *= 0.5
    return rgb, np.where(jm, -0.004, 0.0) + 0.0005 * grain


def pavement(n):
    v, jm, _, _ = grid(n, 2, 2, 1.0, 0.0, 111)                # 1.5 m saw-cut joints
    rgb = mix("#a8a59e", "#c2bfb8", 0.5 + 0.1 * (v - 0.5) + 0.25 * fbm(n, 112))
    rgb[jm] *= 0.7
    return rgb, np.where(jm, -0.004, 0.0) + 0.0005 * fbm(n, 113, 1.2)


# name -> (px, tile_m, builder, normal file stem or None (= share another texture's normal))
TEXTURES = {
    "brick_red":      (512, 1.2, brick(1, ["#8e3f2c", "#9c4a33", "#7d3626", "#a5553a"], "#b9b2a6"), "brick"),
    "brick_brown":    (512, 1.2, brick(2, ["#5e3f2f", "#6e4a37", "#4f352a", "#7a5640"], "#a39a8d"), "brick"),
    "brick_buff":     (512, 1.2, brick(3, ["#c4a57c", "#d1b48b", "#b8976d", "#cdb08a"], "#d9d1c2"), "brick"),
    "precast_cream":  (256, 4.0, concrete("#cfc5ad", "#e0d7c2", 11, 0.15), "concrete"),
    "concrete_grey":  (256, 4.0, concrete("#96958f", "#b0afa9", 12), "concrete"),
    "stucco":         (256, 2.0, concrete("#d3ccbc", "#e2dccf", 13, 0.25), "concrete"),
    "concrete_board": (512, 2.4, board, "concrete_board"),
    "concrete_ribbed": (256, 1.2, flutes, "concrete_ribbed"),
    "aggregate":      (256, 1.0, aggregate, "aggregate"),
    "sandstone":      (512, 2.4, stone, "sandstone"),
    "panel":          (256, 3.0, panels("#d8dadb", "#eceeef", 121), "panel"),
    "corten":         (256, 3.0, panels("#6b3519", "#8f4a24", 122), "panel"),
    "ribs":           (256, 1.0, ribs, "ribs"),
    "membrane":       (256, 6.0, membrane, "membrane"),
    "gravel":         (256, 1.0, gravel, "gravel"),
    "green_roof":     (256, 2.0, green, "gravel"),
    "cedar":          (256, 1.2, cedar, "cedar"),
    "pavement":       (256, 3.0, pavement, "concrete"),
}

# name -> (texture or None, colour factor sRGB, metallic, roughness, when to use)
MATERIALS = {
    "cf_brick_red":       ("brick_red", "#ffffff", 0.0, 0.90, "red/orange face brick, modular running bond"),
    "cf_brick_brown":     ("brick_brown", "#ffffff", 0.0, 0.90, "dark brown brick"),
    "cf_brick_buff":      ("brick_buff", "#ffffff", 0.0, 0.90, "buff/tan brick"),
    "cf_precast_cream":   ("precast_cream", "#ffffff", 0.0, 0.85, "cream/beige precast concrete, smooth"),
    "cf_concrete_grey":   ("concrete_grey", "#ffffff", 0.0, 0.85, "grey precast or cast-in-place concrete, smooth; also plinths and columns"),
    "cf_concrete_board":  ("concrete_board", "#ffffff", 0.0, 0.90, "board-formed concrete, 0.15 m horizontal boards"),
    "cf_concrete_ribbed": ("concrete_ribbed", "#ffffff", 0.0, 0.85, "fluted/ribbed concrete, 0.15 m vertical flutes"),
    "cf_aggregate":       ("aggregate", "#ffffff", 0.0, 0.95, "exposed-aggregate precast (1960s-70s panels)"),
    "cf_stucco":          ("stucco", "#ffffff", 0.0, 0.90, "stucco / EIFS, light warm grey; tint to vary"),
    "cf_sandstone":       ("sandstone", "#ffffff", 0.0, 0.85, "Paskapoo-style sandstone ashlar, 0.6 x 0.3 m courses"),
    "cf_metal_silver":    ("panel", "#b9bdc0", 0.5, 0.40, "silver metal composite panel, 1.5 x 0.75 m joints"),
    "cf_metal_white":     ("panel", "#f4f4f2", 0.1, 0.40, "white metal panel"),
    "cf_metal_dark":      ("panel", "#5a5e63", 0.4, 0.45, "dark grey / charcoal metal panel"),
    "cf_metal_corten":    ("corten", "#ffffff", 0.2, 0.75, "weathering steel / rust / copper-brown panel"),
    "cf_ribbed_silver":   ("ribs", "#b4b8bb", 0.6, 0.40, "corrugated / ribbed metal cladding, silver, 0.25 m ribs vertical"),
    "cf_ribbed_dark":     ("ribs", "#55595e", 0.5, 0.45, "ribbed metal, dark grey; screens, service sheds"),
    "cf_roof_white":      ("membrane", "#ffffff", 0.0, 0.85, "white TPO roof membrane"),
    "cf_roof_grey":       ("membrane", "#9c9d9c", 0.0, 0.90, "grey roof membrane"),
    "cf_roof_black":      ("membrane", "#3c3d3e", 0.0, 0.90, "black / tar / modified-bitumen roof"),
    "cf_roof_gravel":     ("gravel", "#ffffff", 0.0, 0.95, "gravel-ballast flat roof"),
    "cf_roof_green":      ("green_roof", "#ffffff", 0.0, 0.95, "green (sedum) roof"),
    "cf_cedar":           ("cedar", "#ffffff", 0.0, 0.70, "cedar/wood soffit or cladding, horizontal 0.1 m boards"),
    "cf_pavement":        ("pavement", "#ffffff", 0.0, 0.90, "concrete paving, plazas, steps, plinth tops"),
    "cf_rooftop_mech":    ("ribs", "#a9adb0", 0.5, 0.50, "rooftop mechanical units, penthouse louvre walls"),
    "cf_glass_blue":      (None, "#46565f", 0.65, 0.06, "blue-tinted vision glass"),
    "cf_glass_green":     (None, "#4a6660", 0.65, 0.06, "green-tinted vision glass"),
    "cf_glass_dark":      (None, "#2c2e2e", 0.55, 0.05, "dark grey / smoked vision glass"),
    "cf_glass_clear":     (None, "#838f94", 0.75, 0.05, "clear / reflective vision glass, curtain walls"),
    "cf_glass_spandrel":  (None, "#343a42", 0.40, 0.25, "opaque spandrel glass at slab edges"),
    "cf_glass_skylight":  (None, "#a4b8c2", 0.55, 0.08, "skylights, glazed roofs, atria"),
    "cf_mullion_bronze":  (None, "#4b3d2f", 0.75, 0.40, "dark bronze anodized mullions, frames"),
    "cf_mullion_black":   (None, "#1f2022", 0.60, 0.45, "black mullions, frames, railings"),
    "cf_mullion_silver":  (None, "#b8bcbf", 0.85, 0.35, "clear/silver anodized aluminium mullions"),
    "cf_trim_dark":       (None, "#34373b", 0.30, 0.50, "dark fascia, coping, flashing, door frames"),
    "cf_trim_white":      (None, "#e7e7e3", 0.05, 0.50, "white/light fascia, coping, painted trim"),
}


def save(rgb, path, q):
    Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path, "WEBP", quality=q, method=6)


def normal_map(h, tile_m):
    """Height field (metres) -> OpenGL tangent-space normal (+Y = image up)."""
    px = tile_m / h.shape[0]
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px)
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)   # rows go down the image
    n = np.stack([-gx, gy, np.ones_like(h)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True) * 0.5 + 0.5


def main():
    normals = set()
    for name, (n, tile, build, nrm) in TEXTURES.items():
        rgb, h = build(n)
        save(rgb, os.path.join(HERE, f"{name}.webp"), 85)
        if nrm not in normals:          # a shared normal map comes from the first texture that names it
            normals.add(nrm)
            save(normal_map(h, tile), os.path.join(HERE, f"{nrm}_n.webp"), 80)
    lib = {}
    for name, (tex, color, metal, rough, use) in MATERIALS.items():
        m = {"use": use, "color": color, "metallic": metal, "roughness": rough}
        if tex:
            n, tile, _, nrm = TEXTURES[tex]
            m.update(base=f"{tex}.webp", normal=f"{nrm}_n.webp", tile_m=tile)
        lib[name] = m
    with open(os.path.join(HERE, "library.json"), "w") as f:
        json.dump({"note": "generated by make_materials.py; colours sRGB; textures in this folder", "materials": lib}, f, indent=1)
    for m in lib.values():
        for k in ("base", "normal"):
            assert k not in m or os.path.exists(os.path.join(HERE, m[k])), m
    total = sum(os.path.getsize(os.path.join(HERE, f)) for f in os.listdir(HERE) if f.endswith(".webp"))
    print(len(lib), "materials,", total // 1024, "KB of textures")


if __name__ == "__main__":
    main()
