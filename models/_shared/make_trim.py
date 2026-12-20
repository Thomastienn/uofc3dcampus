"""Campus-wide facade trim sheet, generated procedurally (no photo pixels).

    python3 models/_shared/make_trim.py

Writes, next to this file:
  facade_trim.webp     1024x2048 base colour (sRGB), lossy q90
  facade_trim_mr.webp  256x512 glTF metallic-roughness (R = window mask, G = roughness, B = metallic), lossless
  facade_trim.json     tile table read by the building build scripts (UV rects + metric size)

This file holds the tile tables and lays the sheet out; the painters are in trim_cladding.py and trim_glazing.py.

Layout: full-width horizontal strips, so U wraps (repeat) and V stays inside a strip.
Swatches sit in rows 960-1023; map all of a face's UVs to the swatch centre.
v2 grew the sheet from 1024 to 2048 px tall: rows 0-1023 hold the v1 tiles at their v1 pixel
rects (same pixels), the new tiles fill rows 1024-2047. UVs are relative to the sheet height,
so models built against v1 must be re-exported.
UV convention in the JSON: glTF/three.js (v = 0 at the image top).
"""

import json
import os

import numpy as np
from PIL import Image

from trim_cladding import (BRICK, banner, brick_field, concrete_board, cream, dark, garage_door, louvre_mech, louvres,
                           mesh, metal_panel_h, metal_seam, panel_white, ribbed, roof, roof_gravel, stucco)
from trim_glazing import (brick_punched, curtain, curtain_clear, glass, precast_punched, ribbon_window, spandrel_band,
                          storefront)
from trim_noise import col, noise

HERE = os.path.dirname(os.path.abspath(__file__))
S = 1024
H = 2048    # sheet height; rows 0..S-1 are the v1 sheet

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
    "neutral":       (16, 4.0, 4.0, 0.00, 0.80, "near-white (236) with faint noise; stretch freely and tint to any colour by vertex colour"),
}
# v2 tiles, rows 1024-2047. Window tiles are one storey; image row 0 = top of the storey.
TILES2 = {
    "brick_red":          (48, 6.0, 3.0, 0.00, 0.90, "red-brown brick, running bond (0.2 m units, ~1 px courses); stack quads every 3 m or per storey"),
    "brick_buff":         (48, 6.0, 3.0, 0.00, 0.90, "buff/tan brick, same coursing as brick_red"),
    "brick_punched_red":  (64, 4.8, 3.8, 0.00, 0.85, "red brick storey, 1.2 x 1.8 m punched windows on a 2.4 m bay (WWR 24 %), precast sill + lintel"),
    "brick_punched_buff": (64, 4.8, 3.8, 0.00, 0.85, "buff brick storey, same windows as brick_punched_red"),
    "precast_punched_25": (64, 6.0, 3.8, 0.00, 0.80, "light precast storey, 1.5 x 1.9 m windows on a 3 m bay (WWR 25 %); tint for grey/beige concrete"),
    "precast_punched_40": (64, 6.0, 3.8, 0.00, 0.80, "light precast storey, 2.0 x 2.28 m windows on a 3 m bay (WWR 40 %)"),
    "precast_punched_60": (64, 6.0, 3.8, 0.00, 0.80, "light precast storey, 2.4 x 2.85 m windows on a 3 m bay (WWR 60 %), centre mullion"),
    "ribbon_window":      (64, 6.0, 3.8, 0.00, 0.80, "strip window z 1.0-2.5 m, mullions every 1.5 m, light precast spandrels above and below"),
    "spandrel_band":      (64, 6.0, 3.8, 0.40, 0.20, "horizontal-band curtain wall: dark metal spandrel z 0-1.1 m, glass above, bright horizontal caps, faint 1.5 m mullions"),
    "curtain_bronze":     (64, 7.0, 4.0, 0.55, 0.08, "bronze-tinted curtain wall, 1.75 m bronze mullions, spandrel at the floor; one storey"),
    "curtain_green":      (64, 7.0, 4.0, 0.55, 0.08, "green-tinted curtain wall, same grid as curtain_bronze"),
    "curtain_grey":       (64, 7.0, 4.0, 0.55, 0.08, "dark grey tinted curtain wall, same grid as curtain_bronze"),
    "storefront":         (64, 9.0, 4.5, 0.00, 0.60, "ground-floor storefront: 1.5 m bays, double door (u 3.0-4.8 m, 2.4 m tall), transom at 2.7 m, dark fascia 3.7-4.5 m"),
    "garage_door":        (32, 4.0, 4.0, 0.50, 0.45, "sectional overhead door with frame; map with fit (U 0..1 = door width, V = door height)"),
    "concrete_board":     (32, 4.8, 2.4, 0.00, 0.90, "board-formed concrete: 0.15 m boards, tie holes on a 0.6 m grid, form joint at u = 0; stack every 2.4 m"),
    "stucco":             (32, 6.0, 3.0, 0.00, 0.90, "light stucco / EIFS, control joint at u = 0; no horizontal detail, stretch freely in V"),
    "metal_panel_h":      (32, 6.0, 3.0, 0.70, 0.35, "horizontal metal panels 0.6 m tall, vertical joints every 3 m; stack every 3 m"),
    "metal_seam":         (32, 4.5, 3.0, 0.70, 0.40, "vertical standing-seam metal, seams every 0.45 m; no horizontal detail, stretch freely in V"),
    "louvre_mech":        (32, 4.8, 2.4, 0.60, 0.50, "mechanical louvre panel: blades ~0.15 m pitch, mullions every 1.2 m, frame; stretch up to ~2x or stack"),
    "roof_gravel":        (32, 8.0, 8.0, 0.00, 0.95, "ballasted gravel roof, no direction; planar roofs like roof_membrane"),
}
GLASS_MR = (0.50, 0.10)   # metallic, roughness painted over the window pixels of mixed tiles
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


PAINT = {
    "glass_blue": lambda h, w, m, s: glass(h, w, m, (86, 136, 196), (46, 90, 152), (42, 78, 138), s),
    "glass_pale": lambda h, w, m, s: glass(h, w, m, (150, 178, 196), (104, 132, 154), (96, 120, 142), s),
    "panel_white": panel_white, "curtain_clear": curtain_clear, "cream_precast": cream,
    "mesh_screen": mesh, "ribbed_metal": ribbed, "louvres": louvres, "roof_membrane": roof,
    "dark_band": dark, "red_banner": banner,
    "neutral": lambda h, w, m, s: np.ones((h, w, 3)) * col((236, 236, 236)) * (1 + noise(h, w, 0.008, 2)),
}
PAINT2 = {
    "brick_red": lambda h, w, m, s: brick_field(h, w, m, *BRICK["red"]),
    "brick_buff": lambda h, w, m, s: brick_field(h, w, m, *BRICK["buff"]),
    "brick_punched_red": lambda h, w, m, s: brick_punched(h, w, m, s, "red"),
    "brick_punched_buff": lambda h, w, m, s: brick_punched(h, w, m, s, "buff"),
    "precast_punched_25": lambda h, w, m, s: precast_punched(h, w, m, s, 1.5, 1.9, 0.9),
    "precast_punched_40": lambda h, w, m, s: precast_punched(h, w, m, s, 2.0, 2.28, 0.75),
    "precast_punched_60": lambda h, w, m, s: precast_punched(h, w, m, s, 2.4, 2.85, 0.45, mullions=1),
    "ribbon_window": ribbon_window, "spandrel_band": spandrel_band,
    "curtain_bronze": curtain((150, 120, 90), (96, 74, 56), (70, 54, 42), (92, 72, 54)),
    "curtain_green": curtain((120, 170, 150), (70, 120, 104), (52, 92, 80), (120, 130, 128)),
    "curtain_grey": curtain((128, 136, 142), (80, 86, 92), (56, 60, 66), (96, 100, 106)),
    "storefront": storefront, "garage_door": garage_door, "concrete_board": concrete_board,
    "stucco": stucco, "metal_panel_h": metal_panel_h, "metal_seam": metal_seam,
    "louvre_mech": louvre_mech, "roof_gravel": roof_gravel,
}


def place(img, mr, table, tiles, paint, y):
    for name, (h, m_w, m_h, met, rough, purpose) in tiles.items():
        out = paint[name](h, S, m_w, m_h)
        out, mask = out if isinstance(out, tuple) else (out, None)
        img[y:y + h] = out
        mr[y:y + h] = (0, rough, met)
        if mask is not None:
            mr[y:y + h][mask] = (1, GLASS_MR[1], GLASS_MR[0])  # R: window mask, mipmaps average it to window coverage (night.ts)
        table["tiles"][name] = {"px": [0, y, S, h], "v": [y / H, (y + h) / H], "width_m": m_w,
                                "height_m": m_h, "metallic": met, "roughness": rough,
                                "glass_pixels": mask is not None, "purpose": purpose}
        y += h
    return y


def main():
    img = np.zeros((H, S, 3))
    mr = np.zeros((H, S, 3))
    table = {"size": [S, H], "uv_origin": "top-left (glTF)", "glass_metallic_roughness": list(GLASS_MR),
             "tiles": {}, "swatches": {}}
    y = place(img, mr, table, TILES, PAINT, 0)
    assert y <= S - SW_H, "v1 strips overlap the swatch row"
    y = S - SW_H
    cw = S // len(SWATCHES)
    for i, (name, (c, met, rough)) in enumerate(SWATCHES.items()):
        img[y:S, i * cw:(i + 1) * cw] = col(c)
        mr[y:S, i * cw:(i + 1) * cw] = (0, rough, met)
        table["swatches"][name] = {"px": [i * cw, y, cw, SW_H],
                                   "uv": [(i + 0.5) * cw / S, (y + SW_H / 2) / H],
                                   "srgb": list(c), "metallic": met, "roughness": rough}
    assert place(img, mr, table, TILES2, PAINT2, S) <= H, "v2 strips overflow the sheet"
    out = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(out).save(os.path.join(HERE, "facade_trim.webp"), quality=90, method=6)
    mr_small = Image.fromarray((mr * 255 + 0.5).astype(np.uint8)).resize((S // 4, H // 4), Image.NEAREST)
    mr_small.save(os.path.join(HERE, "facade_trim_mr.webp"), lossless=True)
    with open(os.path.join(HERE, "facade_trim.json"), "w") as f:
        json.dump(table, f, indent=1)


if __name__ == "__main__":
    main()
