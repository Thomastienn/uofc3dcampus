"""Half and quarter size copies of the photo tiles, so a render loads only the detail it needs."""
from PIL import Image
from config import CACHE
Image.MAX_IMAGE_PIXELS = None
for d in (2, 4):
    (CACHE / f"lod{d}").mkdir(exist_ok=True)
    for p in [*sorted(CACHE.glob("img_*.jpg")), CACHE / "water_mid.png"]:
        im = Image.open(p); im.resize((im.width // d, im.height // d), Image.BOX).save(CACHE / f"lod{d}" / p.name, quality=93)
