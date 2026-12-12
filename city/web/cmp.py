"""Compare a browser shot with its Cycles still: side by side picture, and mean colour per 6x4 cell."""
import sys
from PIL import Image
import numpy as np
tag, cams = sys.argv[1], sys.argv[2].split(",")
for c in cams:
    a = Image.open(f"shots/{tag}_{c}.png").convert("RGB")
    b = Image.open(f"../out/{c}_final_4k.png").convert("RGB").resize(a.size, Image.LANCZOS)
    o = Image.new("RGB", (a.width, a.height * 2)); o.paste(a, (0, 0)); o.paste(b, (0, a.height)); o.save(f"shots/{tag}_{c}_cmp.png")
    A, B = (np.asarray(x.resize((6, 4), Image.BOX), int) for x in (a, b))
    print(c, "browser / cycles mean", np.asarray(a).mean((0, 1)).round(), np.asarray(b).mean((0, 1)).round())
    for r in range(4): print("  ", " ".join(f"{str((A-B)[r, k].tolist()):>16}" for k in range(6)))
