"""Trim sheet painters for walls with glass: curtain walls, windows in brick and precast, ribbon windows, storefront.

Same arguments as the painters in trim_cladding.py. Mixed wall + window tiles return (img, glass_mask); the mask gets
GLASS_MR (make_trim.py) in the MR map.
"""

import numpy as np

from trim_cladding import BRICK, brick_field, precast
from trim_noise import col, noise, rng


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


def curtain(top, bot, sp, mull):
    return lambda h, w, m, s: glass(h, w, m, top, bot, sp, s, mull)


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
