"""Colour and noise helpers of the trim sheet painters (trim_cladding.py, trim_glazing.py, make_trim.py).

All painters draw from the one `rng` below, so the sheet depends on the order make_trim.py paints the tiles in.
"""

import numpy as np
from PIL import Image

rng = np.random.default_rng(7)


def noise(h, w, amt, cell=1):
    n = rng.normal(0, amt, (h // cell + 1, w // cell + 1)).astype(np.float32)
    if cell > 1:   # smooth upsample, so coarse noise reads as blotches, not blocks
        n = np.asarray(Image.fromarray(n, "F").resize((n.shape[1] * cell, n.shape[0] * cell), Image.BICUBIC))
    return n[:h, :w, None]


def col(c):
    return np.array(c, float) / 255
