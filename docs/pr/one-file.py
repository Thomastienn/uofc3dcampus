"""One page with its pictures inside, to open on a phone: docs/pr/<name>/index.html -> docs/pr/<name>/phone.html (not in git).

Usage: python3 docs/pr/one-file.py docs/pr/<name>
"""
import base64
import io
import re
import sys
from pathlib import Path

from PIL import Image

at = Path(sys.argv[1])


def inside(m):
    out = io.BytesIO()
    Image.open(at / m[1]).convert("RGB").save(out, "WEBP", quality=72, method=6)
    return f'src="data:image/webp;base64,{base64.b64encode(out.getvalue()).decode()}"'


page = re.sub(r'src="([^":]+\.(?:jpg|png|webp))"', inside, (at / "index.html").read_text())
(at / "phone.html").write_text(page.replace(' loading="lazy"', ""))
print(at / "phone.html", f"{(at / 'phone.html').stat().st_size / 1e6:.1f} MB")
