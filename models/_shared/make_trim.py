"""Campus-wide facade trim sheet, generated procedurally (no photo pixels).

    python3 models/_shared/make_trim.py

Writes, next to this file:
  facade_trim.webp     1024x1024 base colour (sRGB), lossy q90
  facade_trim_mr.webp  256x256 glTF metallic-roughness (G = roughness, B = metallic), lossless
  facade_trim.json     tile table read by the building build scripts (UV rects + metric size)

Layout: full-width horizontal strips, so U wraps (repeat) and V stays inside a strip.
Swatches sit in the last row; map all of a face's UVs to the swatch centre.
UV convention in the JSON: glTF/three.js (v = 0 at the image top).
"""

import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
S = 1024
rng = np.random.default_rng(7)

# name: (rows px, metres across the full width, metres the strip height represents,
#        metallic, roughness, purpose)
TILES = {
    "glass_blue":    (112, 7.0, 4.3, 0.55, 0.08, "blue vision glass, 1.75 m mullions, dark spandrel at the floor, transom; one storey"),
    "glass_pale":    (112, 7.0, 4.3, 0.55, 0.10, "pale/grey vision glass, same grid as glass_blue; one storey"),
    "panel_white":   (112, 7.0, 4.3, 0.05, 0.35, "white opaque panel (back-painted glass / composite), 1.75 m joints, 3 panels per storey"),
    "curtain_clear": (112, 6.0, 6.5, 0.60, 0.06, "clear curtain wall, 1.5 m mullion caps, transom at mid storey, dark slab band at top; one tall storey"),
    "cream_precast": (96, 6.0, 3.0, 0.00, 0.85, "smooth cream precast, 3 x 1.5 m joints; stack quads every 3 m. Tint by vertex colour for grey precast"),
    "mesh_screen":   (112, 6.0, 8.5, 0.80, 0.45, "woven stainless mesh screen, 6 m bays with a dark joint at u = 0; stretch over the screen height"),
    "ribbed_metal":  (64, 2.0, 2.0, 0.70, 0.40, "vertical-rib metal cladding (0.25 m ribs); no horizontal detail, stretch freely in V. Dark tint = slat screen, overhead doors"),
    "louvres":       (64, 2.0, 1.5, 0.60, 0.50, "horizontal louvre blades (0.19 m pitch), frame line at u = 0; stack quads every 1.5 m"),
    "roof_membrane": (64, 8.0, 8.0, 0.00, 0.90, "white/grey roof membrane, seams every 2 m along U; stretch freely in V (planar roofs)"),
    "dark_band":     (32, 4.0, 1.0, 0.00, 0.70, "dark grey band / soffit / slab edge"),
    "red_banner":    (64, 1.0, 1.0, 0.00, 0.80, "red fabric banner, U 0..1 = banner width, V = banner height"),
}
# 8 flat swatches in the last 64 px row: name: (sRGB, metallic, roughness)
SWATCHES = {
    "white":       ((236, 238, 238), 0.0, 0.40),
    "metal_light": ((192, 196, 200), 0.8, 0.35),
    "grey_mid":    ((128, 132, 136), 0.3, 0.60),
    "grey_dark":   ((52, 56, 62), 0.0, 0.70),
    "glass_black": ((26, 34, 44), 0.6, 0.10),
    "cream":       ((222, 212, 192), 0.0, 0.85),
    "concrete":    ((168, 164, 156), 0.0, 0.90),
    "brick":       ((150, 78, 60), 0.0, 0.90),
}
SW_H = 64


def noise(h, w, amt, cell=1):
    n = rng.normal(0, amt, (h // cell + 1, w // cell + 1)).astype(np.float32)
    if cell > 1:   # smooth upsample, so coarse noise reads as blotches, not blocks
        n = np.asarray(Image.fromarray(n, "F").resize((n.shape[1] * cell, n.shape[0] * cell), Image.BICUBIC))
    return n[:h, :w, None]


def col(c):
    return np.array(c, float) / 255


def glass(h, w, m_w, vis_top, vis_bot, spandrel, storey):
    px_m, py_m = w / m_w, h / storey
    img = np.zeros((h, w, 3))
    t = np.linspace(0, 1, h)[:, None, None]
    img[:] = col(vis_top) * (1 - t) + col(vis_bot) * t
    pane = int(1.75 * px_m)
    for i in range(0, w, pane):                    # pane-to-pane tint
        img[:, i:i + pane] *= 1 + rng.uniform(-0.07, 0.07)
    sp = int(0.9 * py_m)
    img[h - sp:] = col(spandrel) * (1 + noise(sp, w, 0.02, 4))
    tr = int((h - sp) * 0.28)                      # transom 72 % up the vision zone
    mull = col((118, 128, 142))
    img[tr:tr + 2] = mull
    img[h - sp - 1:h - sp + 1] = mull
    img[h - 2:] = mull * 0.8                       # floor line
    for i in range(0, w, pane):
        img[:, max(i - 2, 0):i + 3] = mull
    img[:, w - 2:] = mull
    return img


def panel_white(h, w, m_w, storey):
    img = np.ones((h, w, 3)) * col((224, 230, 234))
    pane = int(1.75 * w / m_w)
    for i in range(0, w, pane):
        for k in range(3):
            a, b = h * k // 3, h * (k + 1) // 3
            img[a:b, i:i + pane] *= 1 + rng.uniform(-0.02, 0.02)
    img *= 1 + noise(h, w, 0.01, 2)
    j = col((70, 76, 84))
    for i in range(0, w, pane):
        img[:, max(i - 1, 0):i + 2] = j
    img[:, w - 1:] = j
    for k in range(3):
        r = h * k // 3
        img[max(r - 1, 0):r + 1] = j
    img[h - 1:] = j
    return img


def curtain_clear(h, w, m_w, storey):
    py_m = h / storey
    t = np.linspace(0, 1, h)[:, None, None]
    img = col((150, 176, 188)) * (1 - t) + col((84, 106, 116)) * t
    img = img * np.ones((1, w, 1))
    bay = int(1.5 * w / m_w)
    for i in range(0, w, bay):
        img[:, i:i + bay] *= 1 + rng.uniform(-0.06, 0.06)
    band = int(0.9 * py_m)
    img[:band] = col((60, 66, 74)) * (1 + noise(band, w, 0.03, 4))
    cap = col((222, 226, 229))
    img[band:band + 2] = cap
    tr = h - int(3.2 * py_m)
    img[tr - 1:tr + 1] = cap
    img[h - 3:] = col((60, 66, 74))
    for i in range(0, w, bay):
        img[:, max(i - 3, 0):i + 3] = cap
    img[:, w - 3:] = cap
    return img


def cream(h, w, m_w, storey, base=(222, 212, 192)):
    img = np.ones((h, w, 3)) * col(base)
    img *= 1 + noise(h, w, 0.02, 1) + noise(h, w, 0.025, 16)
    px = int(3.0 * w / m_w)
    for i in range(0, w, px):
        img[:, i:i + 2] *= 0.8
    img[:2] *= 0.8
    img[h // 2:h // 2 + 2] *= 0.86
    return img


def mesh(h, w, m_w, storey):
    t = np.linspace(0, 1, h)[:, None, None]
    img = col((208, 212, 216)) * (1 - t) + col((168, 172, 176)) * t
    img = img * np.ones((1, w, 1))
    weave = np.zeros((h, w, 1))
    weave[::2] -= 0.06                             # horizontal cables
    weave[:, ::3] -= 0.04                          # vertical crimp
    img *= 1 + weave + noise(h, w, 0.015, 2)
    img[:, :4] = col((84, 90, 96))                 # bay joint
    img[:, w - 2:] = col((84, 90, 96))
    return img


def ribbed(h, w, m_w, storey):
    x = np.arange(w) / (w / m_w) / 0.25            # rib phase, one rib per 0.25 m
    shade = 1 + 0.14 * np.sin(2 * np.pi * x) + 0.08 * (np.mod(x, 1) < 0.08)
    img = col((174, 178, 182)) * shade[None, :, None] * np.ones((h, 1, 1))
    return img * (1 + noise(h, w, 0.01, 2))


def louvres(h, w, m_w, storey):
    img = np.zeros((h, w, 3))
    pitch = 8
    for r in range(h):
        k = r % pitch
        img[r] = col((186, 188, 190)) if k < 5 else col((92, 94, 98))
    img[:, :3] = col((120, 124, 128))
    return img * (1 + noise(h, w, 0.01, 2))


def roof(h, w, m_w, storey):
    img = np.ones((h, w, 3)) * col((208, 210, 209))
    img *= 1 + noise(h, w, 0.015, 1) + noise(h, w, 0.03, 32)
    px = int(2.0 * w / m_w)
    for i in range(0, w, px):
        img[:, i:i + 2] *= 0.9
        img[:, i + 2:i + 3] *= 1.05
    return img


def dark(h, w, m_w, storey):
    return np.ones((h, w, 3)) * col((58, 62, 68)) * (1 + noise(h, w, 0.02, 2))


def banner(h, w, m_w, storey):
    x = np.linspace(0, 1, w)
    shade = 1 - 0.18 * (np.abs(x - 0.5) * 2) ** 4 + 0.04 * np.sin(x * 9)
    img = col((186, 36, 44)) * shade[None, :, None] * np.ones((h, 1, 1))
    return img * (1 + noise(h, w, 0.015, 2))


PAINT = {
    "glass_blue": lambda h, w, m, s: glass(h, w, m, (86, 136, 196), (46, 90, 152), (42, 78, 138), s),
    "glass_pale": lambda h, w, m, s: glass(h, w, m, (150, 178, 196), (104, 132, 154), (96, 120, 142), s),
    "panel_white": panel_white, "curtain_clear": curtain_clear, "cream_precast": cream,
    "mesh_screen": mesh, "ribbed_metal": ribbed, "louvres": louvres, "roof_membrane": roof,
    "dark_band": dark, "red_banner": banner,
}


def main():
    img = np.zeros((S, S, 3))
    mr = np.zeros((S, S, 3))
    table, y = {"size": [S, S], "uv_origin": "top-left (glTF)", "tiles": {}, "swatches": {}}, 0
    for name, (h, m_w, m_h, met, rough, purpose) in TILES.items():
        img[y:y + h] = PAINT[name](h, S, m_w, m_h)
        mr[y:y + h] = (0, rough, met)
        table["tiles"][name] = {"px": [0, y, S, h], "v": [y / S, (y + h) / S], "width_m": m_w,
                                "height_m": m_h, "metallic": met, "roughness": rough,
                                "purpose": purpose}
        y += h
    y = S - SW_H
    cw = S // len(SWATCHES)
    for i, (name, (c, met, rough)) in enumerate(SWATCHES.items()):
        img[y:, i * cw:(i + 1) * cw] = col(c)
        mr[y:, i * cw:(i + 1) * cw] = (0, rough, met)
        table["swatches"][name] = {"px": [i * cw, y, cw, SW_H],
                                   "uv": [(i + 0.5) * cw / S, (y + SW_H / 2) / S],
                                   "srgb": list(c), "metallic": met, "roughness": rough}
    assert y >= sum(t[0] for t in TILES.values()), "strips overlap the swatch row"
    out = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(out).save(os.path.join(HERE, "facade_trim.webp"), quality=90, method=6)
    mr_small = Image.fromarray((mr * 255 + 0.5).astype(np.uint8)).resize((256, 256), Image.NEAREST)
    mr_small.save(os.path.join(HERE, "facade_trim_mr.webp"), lossless=True)
    with open(os.path.join(HERE, "facade_trim.json"), "w") as f:
        json.dump(table, f, indent=1)


if __name__ == "__main__":
    main()
