"""Trim sheet painters for opaque surfaces: panels, precast, brick, concrete, metal, louvres, roofs, doors, banner.

A painter takes (h, w, m_w, storey): strip size in px, metres across the width, metres the height stands for.
It returns an h x w x 3 image, 0..1 sRGB.
"""

import numpy as np

from trim_noise import col, noise, rng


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


def precast(h, w, m_w, base=(208, 204, 194)):
    img = np.ones((h, w, 3)) * col(base) * (1 + noise(h, w, 0.015, 1) + noise(h, w, 0.02, 16))
    for i in range(0, w, int(3.0 * w / m_w)):                       # panel joints, 3 m
        img[:, i:i + 2] *= 0.8
    img[h - 1:] *= 0.82                                            # floor joint
    return img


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
