"""Every street light the City of Calgary has -> data/images/city_lights.bin (viewer life/light/cityLights.ts, High at night).

Usage: python3 scripts/fetch_city_lights.py

Source: City of Calgary open data "Streetlight Poles" (vt3t-jpfj), Open Government Licence - City of Calgary. Lights under a bridge
are left out: none is seen from above. Those on the main campus stay in; the viewer draws its own lamps there (data/lamps.json).
Writes int16 little-endian pairs, metres east and south of the viewer's origin (build_layout.py), in blocks of a square kilometre so
that they compress.
"""

import array
import json
import math
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from build_layout import EARTH_R, LAT0, LON0
from fetch_lamps import CITY, city_kind

OUT = Path(__file__).resolve().parent.parent / "data" / "images" / "city_lights.bin"
PAGE = 50000  # rows a request


def rows():
    at = 0
    while True:
        q = {"$select": "pl_ty_resolved,latitude,longitude", "$order": "streetlight_id", "$limit": PAGE, "$offset": at}
        req = urllib.request.Request(CITY + "?" + urllib.parse.urlencode(q), headers={"User-Agent": "campus-viewer"})
        page = json.load(urllib.request.urlopen(req, timeout=180))
        yield from page
        if len(page) < PAGE:
            return
        at += PAGE


def places(found):
    """[(x, z)] in whole metres, one a spot, block by block."""
    k, out = math.radians(1) * EARTH_R, set()
    for r in found:
        lat, lon = float(r.get("latitude") or "nan"), float(r.get("longitude") or "nan")  # some rows say NaN
        if not math.isfinite(lat + lon) or not city_kind(r.get("pl_ty_resolved") or ""):
            continue
        x = round((lon - LON0) * k * math.cos(math.radians(LAT0)))
        z = round(-(lat - LAT0) * k)
        if max(abs(x), abs(z)) < 32768:
            out.add((x, z))
    return sorted(out, key=lambda p: (p[1] // 1000, p[0] // 1000, p[1], p[0]))


def main():
    at = places(rows())
    assert len(at) > 90000, f"only {len(at)} lights: the source changed"
    a = array.array("h", [v for p in at for v in p])
    if sys.byteorder == "big":
        a.byteswap()
    OUT.write_bytes(a.tobytes())
    print("wrote", len(at), "lights to", OUT.name)


if __name__ == "__main__":
    main()
