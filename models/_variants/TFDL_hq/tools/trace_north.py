"""Trace the white/blue panel pattern of the slab's north end face from ref1.

ref1 = Daderot, CC0 (Commons: Taylor_Family_Digital_Library_-_University_of_Calgary_-_DSC00189.JPG),
3840 px wide thumbnail. The face above the floor-03 glass band is rectified with a
hand-picked homography (corners of the panel zone), then each 0.25 m x (storey/20)
cell is classed W (white panel) or B (blue glass) on its median red channel.

    python3 tools/trace_north.py ref1_3840.jpg > pattern_north.txt
"""
import os
import subprocess
import sys

import numpy as np
from PIL import Image

src = sys.argv[1]
W_M, ROWS_PER_STOREY, STOREYS = 38.0, 20, 3
PX_M, H_PX = 40, 594            # rectified: 40 px/m across, 594 px = 3 storeys
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_rect_n.png")
subprocess.run(["magick", src, "-virtual-pixel", "black", "-distort", "Perspective",
                "577,225 0,0  2799,486 1520,0  525,1271 0,600  2821,1363 1520,600",
                "-crop", f"1520x{H_PX}+0+0", "+repage", out], check=True)
img = np.asarray(Image.open(out).convert("RGB")).astype(float)
nc = int(W_M / 0.25)
nr = ROWS_PER_STOREY * STOREYS
rows = []
for r in range(nr):
    y0, y1 = int(r * H_PX / nr), int((r + 1) * H_PX / nr)
    line = ""
    for c in range(nc):
        x0, x1 = int(c * 0.25 * PX_M), int((c + 1) * 0.25 * PX_M)
        cell = img[y0:y1, x0 + 2:x1 - 2]
        red = np.median(cell[..., 0])
        line += "W" if red > 165 else "B"
    rows.append(line)
print("\n".join(rows))

# Condense: one W/B string per storey (top storey first) by majority over the
# middle 12 rows; white panels in ref1 always run a full storey.
print("# condensed, 0.25 m per char, east end first", file=sys.stderr)
for s in range(STOREYS):
    block = rows[s * ROWS_PER_STOREY + 4: s * ROWS_PER_STOREY + 16]
    line = "".join("W" if sum(r[c] == "W" for r in block) > len(block) / 2 else "B" for c in range(nc))
    print(line, file=sys.stderr)
