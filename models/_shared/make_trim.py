"""Campus-wide facade trim sheet, generated procedurally (no photo pixels).

    python3 models/_shared/make_trim.py

Writes, next to this file:
  facade_trim.webp     1024x2048 base colour (sRGB), lossy q90
  facade_trim_mr.webp  256x512 glTF metallic-roughness (R = window mask, G = roughness, B = metallic), lossless
  facade_trim.json     tile table read by the building build scripts (UV rects + metric size)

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

HERE = os.path.dirname(os.path.abspath(__file__))
S = 1024
H = 2048    # sheet height; rows 0..S-1 are the v1 sheet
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


def noise(h, w, amt, cell=1):
    n = rng.normal(0, amt, (h // cell + 1, w // cell + 1)).astype(np.float32)
    if cell > 1:   # smooth upsample, so coarse noise reads as blotches, not blocks
        n = np.asarray(Image.fromarray(n, "F").resize((n.shape[1] * cell, n.shape[0] * cell), Image.BICUBIC))
    return n[:h, :w, None]


def col(c):
    return np.array(c, float) / 255


def glass(h, w, m_w, vis_top, vis_bot, spandrel, storey, mull=(118, 128, 142)):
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
    mull = col(mull)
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
    "neutral": lambda h, w, m, s: np.ones((h, w, 3)) * col((236, 236, 236)) * (1 + noise(h, w, 0.008, 2)),
}


# ------------------------------------------------------------- v2 painters ----
# Mixed wall + window tiles return (img, glass_mask); the mask gets GLASS_MR in the MR map.
def rows_of(h, storey, z0, z1):
    """Storey z range (m above the floor) -> image rows; row 0 = top of the storey."""
    return int(round(h - z1 * h / storey)), int(round(h - z0 * h / storey))


def window(img, mask, m_w, storey, u0, u1, z0, z1, top, bot, frame, mullions=0, fw=2):
    h, w = img.shape[:2]
    x0, x1 = int(round(u0 * w / m_w)), int(round(u1 * w / m_w))
    r0, r1 = rows_of(h, storey, z0, z1)
    t = np.linspace(0, 1, r1 - r0)[:, None, None]
    img[r0:r1, x0:x1] = col(top) * (1 - t) + col(bot) * t
    mask[r0:r1, x0:x1] = True
    f = col(frame)
    img[r0:r1, x0:x0 + fw] = f
    img[r0:r1, x1 - fw:x1] = f
    img[r0, x0:x1] = f
    img[r1 - 1, x0:x1] = f
    for k in range(1, mullions + 1):
        xm = x0 + (x1 - x0) * k // (mullions + 1)
        img[r0:r1, xm - fw // 2:xm + fw - fw // 2] = f


def brick_field(h, w, m_w, base, mortar):
    """Running bond, one course per pixel row, a mortar-blended bed line every 3rd course."""
    blen = 0.2 * w / m_w
    x = np.arange(w)
    img = np.ones((h, w, 3)) * col(base)
    for r in range(h):
        xo = x + (r % 2) * blen / 2
        idx = (xo // blen).astype(int)
        img[r] *= 1 + rng.normal(0, 0.06, idx.max() + 1)[idx][:, None]
        hj = np.mod(xo, blen) < 1.5                                     # head joints, half-blended
        img[r, hj] = img[r, hj] * 0.5 + col(mortar) * 0.5
        if r % 3 == 2:
            img[r] = img[r] * 0.65 + col(mortar) * 0.35
    return img * (1 + noise(h, w, 0.03, 16))


BRICK = {"red": ((152, 74, 56), (190, 180, 166)), "buff": ((200, 170, 124), (214, 206, 190))}


def brick_punched(h, w, m_w, storey, kind):
    img, mask = brick_field(h, w, m_w, *BRICK[kind]), np.zeros((h, w), bool)
    px = w / m_w
    for b in np.arange(0, m_w, 2.4):
        r0, r1 = rows_of(h, storey, 2.7, 2.9)                         # soldier-course lintel
        img[r0:r1, int((b + 0.5) * px):int((b + 1.9) * px)] *= 0.82
        window(img, mask, m_w, storey, b + 0.6, b + 1.8, 0.9, 2.7, (78, 92, 104), (40, 48, 58), (214, 212, 204))
        r0, r1 = rows_of(h, storey, 0.75, 0.9)                        # precast sill
        img[r0:r1, int((b + 0.5) * px):int((b + 1.9) * px)] = col((222, 216, 202))
    return img, mask


def precast(h, w, m_w, base=(208, 204, 194)):
    img = np.ones((h, w, 3)) * col(base) * (1 + noise(h, w, 0.015, 1) + noise(h, w, 0.02, 16))
    for i in range(0, w, int(3.0 * w / m_w)):                       # panel joints, 3 m
        img[:, i:i + 2] *= 0.8
    img[h - 1:] *= 0.82                                            # floor joint
    return img


def precast_punched(h, w, m_w, storey, ww, wh, sill, mullions=0):
    img, mask = precast(h, w, m_w), np.zeros((h, w), bool)
    for b in np.arange(0, m_w, 3.0):
        u = b + (3.0 - ww) / 2
        window(img, mask, m_w, storey, u, u + ww, sill, sill + wh, (96, 116, 132), (52, 64, 78), (70, 74, 80), mullions)
    return img, mask


def ribbon_window(h, w, m_w, storey):
    img, mask = precast(h, w, m_w), np.zeros((h, w), bool)
    window(img, mask, m_w, storey, 0, m_w, 1.0, 2.5, (100, 120, 136), (54, 66, 80), (64, 68, 74), mullions=3)
    return img, mask


def spandrel_band(h, w, m_w, storey):
    mask = np.zeros((h, w), bool)
    img = np.zeros((h, w, 3))
    r_sp = rows_of(h, storey, 0, 1.1)[0]
    t = np.linspace(0, 1, r_sp)[:, None, None]
    img[:r_sp] = col((110, 128, 144)) * (1 - t) + col((64, 78, 92)) * t
    mask[:r_sp] = True
    img[r_sp:] = col((74, 80, 88)) * (1 + noise(h - r_sp, w, 0.02, 4))
    for i in range(0, w, int(1.5 * w / m_w)):
        img[:r_sp, i:i + 1] *= 0.8                                   # faint vertical mullions
    cap = col((200, 204, 208))
    img[:2] = cap
    img[r_sp - 1:r_sp + 1] = cap
    return img, mask


def storefront(h, w, m_w, storey):
    px = w / m_w
    img, mask = np.zeros((h, w, 3)), np.zeros((h, w), bool)
    fr = (56, 58, 62)
    window(img, mask, m_w, storey, 0, m_w, 0.3, 3.7, (88, 104, 118), (36, 44, 52), fr, mullions=5, fw=3)
    r0, r1 = rows_of(h, storey, 0, 0.3)
    img[r0:r1] = col((48, 50, 54))                                 # kick plate
    r0, r1 = rows_of(h, storey, 2.65, 2.75)
    img[r0:r1] = col(fr)                                           # transom
    d0, d1 = int(3.0 * px), int(4.8 * px)                          # double door, 2.4 m
    r0, r1 = rows_of(h, storey, 0, 2.4)
    img[r0:r1, d0:d1] = col((70, 84, 96)) * 0.8
    mask[r0:r1, d0:d1] = True
    for x in (d0, (d0 + d1) // 2 - 3, d1 - 6):
        img[r0:r1, x:x + 6] = col(fr)
    img[r0:r0 + 2, d0:d1] = col(fr)
    rb = rows_of(h, storey, 1.0, 1.05)[0]
    img[rb, d0 + 10:d1 - 10] = col((170, 172, 176))                # push bars
    r0 = rows_of(h, storey, 3.7, 4.5)[0]
    r1 = rows_of(h, storey, 3.7, 4.5)[1]
    img[r0:r1] = col((64, 66, 70)) * (1 + noise(r1 - r0, w, 0.02, 4))   # fascia / sign band
    mask[r0:r1] = False
    return img, mask


def garage_door(h, w, m_w, storey):
    x = np.arange(w)
    img = col((196, 198, 200)) * (1 + 0.03 * np.sin(2 * np.pi * x / (0.15 * w / m_w)))[None, :, None] * np.ones((h, 1, 1))
    for r in range(0, h, h // 8):                                  # 8 sections
        img[r] *= 0.72
        img[min(r + 1, h - 1)] *= 1.05
    fw = int(0.1 * w / m_w)
    img[:, :fw] = img[:, w - fw:] = col((70, 72, 76))
    img[:2] = col((70, 72, 76))
    return img * (1 + noise(h, w, 0.01, 2))


def concrete_board(h, w, m_w, storey):
    img = np.ones((h, w, 3)) * col((172, 168, 160)) * (1 + noise(h, w, 0.015, 1))
    seg = int(2.4 * w / m_w)
    bh = max(1, round(0.15 * h / storey))
    for r0 in range(0, h, bh):                                     # boards, staggered ends
        b = r0 // bh
        for s in range(-1, w // seg + 1):
            a = s * seg + (b * 137) % seg
            img[r0:r0 + bh, max(a, 0):max(a + seg, 0)] *= 1 + rng.normal(0, 0.04)
        img[r0] *= 0.94
    gx, gz = int(0.6 * w / m_w), max(2, round(0.6 * h / storey))
    for r in range(gz // 2, h, gz):                                # tie holes
        for c in range(gx // 2, w, gx):
            img[r:r + 2, c:c + 2] = col((96, 94, 90))
    img[:, :2] *= 0.85
    return img


def stucco(h, w, m_w, storey):
    img = np.ones((h, w, 3)) * col((226, 218, 202)) * (1 + noise(h, w, 0.025, 1) + noise(h, w, 0.03, 16))
    img[:, :2] *= 0.82
    return img


def metal_panel_h(h, w, m_w, storey):
    img = np.ones((h, w, 3)) * col((192, 196, 200))
    cw = int(3.0 * w / m_w)
    for k in range(5):
        a, b = h * k // 5, h * (k + 1) // 5
        for c in range(0, w, cw):
            img[a:b, c:c + cw] *= 1 + rng.uniform(-0.03, 0.03)
        img[a:b] *= np.linspace(1.03, 0.97, b - a)[:, None, None]
        img[a] = col((110, 114, 118))
    for c in range(0, w, cw):
        img[:, c:c + 2] = col((110, 114, 118))
    return img * (1 + noise(h, w, 0.008, 2))


def metal_seam(h, w, m_w, storey):
    ph = np.mod(np.arange(w) / (0.45 * w / m_w), 1)
    shade = 1 + 0.03 * np.cos(2 * np.pi * ph)
    shade[ph < 0.04] = 0.7
    shade[(ph >= 0.04) & (ph < 0.08)] = 1.15
    return col((168, 174, 178)) * shade[None, :, None] * np.ones((h, 1, 1)) * (1 + noise(h, w, 0.008, 2))


def louvre_mech(h, w, m_w, storey):
    img = np.zeros((h, w, 3))
    img[0::2] = col((150, 152, 154))
    img[1::2] = col((58, 60, 64))
    for c in range(0, w, int(1.2 * w / m_w)):
        img[:, c:c + 4] = col((96, 98, 102))
    img[:1] = img[h - 1:] = col((96, 98, 102))
    return img * (1 + noise(h, w, 0.01, 2))


def roof_gravel(h, w, m_w, storey):
    # weak per-pixel speckle: planar roofs stretch V a lot, strong speckle turns into streaks
    return np.ones((h, w, 3)) * col((146, 142, 134)) * (1 + noise(h, w, 0.035, 1) + noise(h, w, 0.05, 8))


def curtain(top, bot, sp, mull):
    return lambda h, w, m, s: glass(h, w, m, top, bot, sp, s, mull)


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
