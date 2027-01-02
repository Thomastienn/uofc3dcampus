"""aerial_pair.py OUT_DIR x,z [x,z ...]   Per 60 m square with centre (x, z) in app world metres, OUT_DIR/<x>_<z>.jpg: left the City's aerial of
September 2026 as aerial.py draws it (10 m grid, cyan marks on what the map has placed there), right the app from straight above (High, July,
no trees, cars or labels). One page load for all squares: give many at once. Prints the sheets to read, 2 squares each.
DIST=<m> sets the camera's distance instead of the one that fits the square."""
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image

import aerial

if len(sys.argv) < 3:
    sys.exit(__doc__)
S, PX = 60, 720
out, squares = Path(sys.argv[1]).resolve(), [tuple(map(float, a.split(","))) for a in sys.argv[2:]]
out.mkdir(parents=True, exist_ok=True)
dist = float(os.environ.get("DIST", 0)) or S / 2 / 0.4142  # a 45 degree lens: what stands on the ground is to scale, roofs lean out
view = "?shot&quality=high&off=labels,trees,cars&time=13:00&date=07-15&weather=20#cam=%g,%g,%g,89.9,0"
shots = [a for x, z in squares for a in (view % (x, z, dist), f"{out}/app_{x:g}_{z:g}.jpg")]
run = subprocess.run([Path(__file__).with_name("shot.sh"), *shots], capture_output=True, text=True)
if run.returncode:
    sys.exit(run.stderr[-800:])

placed, pairs = aerial.marks(), []
for x, z in squares:
    box = (x - S / 2, z - S / 2, x + S / 2, z + S / 2)
    photo = aerial.crop(*box).resize((PX, PX), Image.LANCZOS)
    aerial.draw(photo, *box, placed=placed)
    shot = out / f"app_{x:g}_{z:g}.jpg"
    app = Image.open(shot)
    side = (app.width - app.height) // 2
    app = app.crop((side, 0, side + app.height, app.height)).resize((PX, PX), Image.LANCZOS)
    shot.unlink()
    pair = Image.new("RGB", (2 * PX + 6, PX + 6), "white")
    pair.paste(photo, (0, 0))
    pair.paste(app, (PX + 6, 0))
    pair.save(out / f"{x:g}_{z:g}.jpg", quality=86)
    pairs.append(pair)
for i in range(0, len(pairs), 2):
    sheet = Image.new("RGB", (pairs[0].width, pairs[0].height * len(pairs[i : i + 2])), "white")
    for j, pair in enumerate(pairs[i : i + 2]):
        sheet.paste(pair, (0, j * pair.height))
    sheet.save(out / f"sheet{i // 2:02d}.jpg", quality=86)
    print(out / f"sheet{i // 2:02d}.jpg", *squares[i : i + 2])
