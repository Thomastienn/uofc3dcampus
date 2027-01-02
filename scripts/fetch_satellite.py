"""Fetch Esri World Imagery for the terrain.json window -> data/images/satellite_{hi,md}.webp,
or with `core` for the sharper campus-core overlay -> data/images/satellite_core.webp (High)
and satellite_core_md.webp (Low, Medium), or with `far` for the land around -> data/images/satellite_far.webp
(Low, Medium) and satellite_far_hi.webp (High).

Usage: python3 scripts/fetch_satellite.py [core|far]

Imagery credit: Esri, Maxar, Earthstar Geographics, and the GIS User Community (non-commercial personal use).
The building sites of data/worksites_manual.json are painted over it, as the aerial is older than they are.
The shadows are taken out (delight.py), but not from the far one: its dark spots are mostly spruce woods.
Tiles are cached under local/sat_tiles/ (git-excluded) and resampled bilinearly into the exact equirectangular
local-metre rectangle spanned by terrain.json's rendered mesh:
  x in [x0 + step/2, x0 + (nx - 0.5) * step]  (west -> east,  image col 0 -> W-1)
  z in [z0 + step/2, z0 + (nz - 0.5) * step]  (north -> south, image row 0 -> H-1)
"""

import concurrent.futures
import io
import json
import math
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from delight import delight

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CACHE = ROOT / "local" / "sat_tiles"
TILE_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"

# World origin matching scripts/build_layout.py and viewer/src/map/ground/osmGround.ts
LAT0, LON0, EARTH_R = 51.078, -114.13, 6371008.8
RAD = math.pi / 180.0
MX = RAD * EARTH_R * math.cos(LAT0 * RAD)
MY = RAD * EARTH_R

ZOOM = 17  # ~0.75 m/px at 51.08 N, matching 4096 px over ~3.1 km
HI_MAX_PX = 4096
MD_MAX_PX = 2048
CORE_MD_MAX_PX = 2868  # 0.6 m/px
# Main campus (building centroids + ~100 m), local metres; keep equal to SAT_CORE_RECT in viewer/src/map/ground/satellite.ts
CORE_RECT = (-850.0, -870.0, 1500.0, 1720.0)  # x_min, z_min, width, height
CORE_ZOOM = 18  # ~0.38 m/px source for the ~0.42 m/px core texture
FAR_RECT = (-6679.0, -6730.0, 13358.0, 13393.0)  # keep equal to SAT_FAR_RECT there
FAR = (("satellite_far.webp", 2048, 14, 82), ("satellite_far_hi.webp", 4096, 15, 60))  # file, px, zoom, quality: ~6.5 and ~3.3 m/px


def to_latlon(x: float, z: float) -> tuple[float, float]:
    """Local metres (x east, z south) -> WGS84 (lat, lon)."""
    return LAT0 - z / MY, LON0 + x / MX


def latlon_to_tile_f(lat: float, lon: float, zoom: int) -> tuple[float, float]:
    n = 2.0 ** zoom
    lat_rad = math.radians(lat)
    tx = (lon + 180.0) / 360.0 * n
    ty = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n
    return tx, ty


def fetch_tile(zoom: int, x: int, y: int) -> tuple[int, int, Image.Image]:
    tile_dir = CACHE / str(zoom)
    tile_dir.mkdir(parents=True, exist_ok=True)
    tile_path = tile_dir / f"{x}_{y}.jpg"
    if tile_path.exists() and tile_path.stat().st_size > 1500:
        return x, y, Image.open(tile_path).convert("RGB")

    req = urllib.request.Request(
        TILE_URL.format(z=zoom, y=y, x=x),
        headers={"User-Agent": "Mozilla/5.0 (compatible; python-urllib)"},
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                raw = resp.read()
            if len(raw) < 1000:
                raise RuntimeError(f"Suspicious tiny tile ({len(raw)} bytes) for {zoom}/{x}/{y}")
            tile_path.write_bytes(raw)
            return x, y, Image.open(io.BytesIO(raw)).convert("RGB")
        except Exception as err:
            if attempt == 3:
                raise RuntimeError(f"Failed tile {zoom}/{x}/{y}: {err}") from err
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError("Unreachable")


def terrain_bounds() -> tuple[float, float, float, float]:
    t = json.loads((DATA / "terrain.json").read_text())
    x_min = t["x0"] + t["step"] * 0.5
    z_min = t["z0"] + t["step"] * 0.5
    w = (t["nx"] - 1) * t["step"]
    h = (t["nz"] - 1) * t["step"]
    return x_min, z_min, x_min + w, z_min + h


def dimensions(w_m: float, h_m: float, max_px: int) -> tuple[int, int]:
    """Aspect-preserving pixel size with sides rounded to multiples of 4."""
    scale = max_px / max(w_m, h_m)
    pw = max(4, round(w_m * scale / 4) * 4)
    ph = max(4, round(h_m * scale / 4) * 4)
    return pw, ph


def resample_mosaic(
    x_min: float, z_min: float, x_max: float, z_max: float, out_w: int, out_h: int, zoom: int = ZOOM
) -> Image.Image:
    lat_n, lon_w = to_latlon(x_min, z_min)
    lat_s, lon_e = to_latlon(x_max, z_max)
    tx0_f, ty0_f = latlon_to_tile_f(lat_n, lon_w, zoom)
    tx1_f, ty1_f = latlon_to_tile_f(lat_s, lon_e, zoom)

    tx_min, tx_max = int(math.floor(tx0_f)), int(math.floor(tx1_f))
    ty_min, ty_max = int(math.floor(ty0_f)), int(math.floor(ty1_f))
    coords = [(x, y) for y in range(ty_min, ty_max + 1) for x in range(tx_min, tx_max + 1)]
    print(f"Fetching {len(coords)} Esri tiles at z={zoom} ({out_w}x{out_h})...", flush=True)

    mosaic_w = (tx_max - tx_min + 1) * 256
    mosaic_h = (ty_max - ty_min + 1) * 256
    mosaic = np.zeros((mosaic_h, mosaic_w, 3), dtype=np.uint8)

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futs = [pool.submit(fetch_tile, zoom, x, y) for x, y in coords]
        for fut in concurrent.futures.as_completed(futs):
            x, y, img = fut.result()
            arr = np.asarray(img, dtype=np.uint8)
            if float(arr.std()) < 1.5:
                raise RuntimeError(f"Blank/gray tile at {zoom}/{x}/{y}")
            px, py = (x - tx_min) * 256, (y - ty_min) * 256
            mosaic[py : py + 256, px : px + 256] = arr

    # Uniform pixel centres spanning [x_min, x_max] x [z_min, z_max] (row 0 = north z_min)
    xs = np.linspace(x_min, x_max, out_w, dtype=np.float64)
    zs = np.linspace(z_min, z_max, out_h, dtype=np.float64)
    lons = LON0 + xs / MX
    lats = LAT0 - zs / MY

    n = 2.0 ** zoom
    fx = np.clip(((lons + 180.0) / 360.0 * n - tx_min) * 256.0, 0.0, mosaic_w - 1.001)
    fy = np.clip(((1.0 - np.arcsinh(np.tan(np.radians(lats))) / math.pi) / 2.0 * n - ty_min) * 256.0, 0.0, mosaic_h - 1.001)

    ix = np.floor(fx).astype(np.int32)
    iy = np.floor(fy).astype(np.int32)
    dx = (fx - ix).astype(np.float32)[None, :, None]
    dy = (fy - iy).astype(np.float32)[:, None, None]

    # Separable bilinear resample on unique source rows to keep peak RAM low
    unique_y = np.unique(np.concatenate([iy, iy + 1]))
    row_map = {int(r): i for i, r in enumerate(unique_y)}
    strip = mosaic[unique_y]
    h_interp = strip[:, ix, :].astype(np.float32) * (1.0 - dx) + strip[:, ix + 1, :].astype(np.float32) * dx
    del mosaic, strip

    y0_idx = np.array([row_map[int(r)] for r in iy], dtype=np.int32)
    y1_idx = np.array([row_map[int(r)] for r in iy + 1], dtype=np.int32)
    out = np.clip(h_interp[y0_idx] * (1.0 - dy) + h_interp[y1_idx] * dy, 0.0, 255.0).astype(np.uint8)
    return Image.fromarray(out, mode="RGB")


# sRGB: the bare ground and the asphalt as this aerial shows them elsewhere, a new grey roof; how mottled
SITE_PAINT = {"earth": ((168, 161, 136), 14), "paved": ((160, 160, 148), 5), "roofs": ((158, 162, 163), 3)}


def paint_sites(img: Image.Image, x_min: float, z_min: float, w_m: float) -> Image.Image:
    """The aerial with the building sites as they stand: mottled bare earth, the roads and roofs built since."""
    k = img.width / w_m
    rng = np.random.default_rng(1)
    tone = sum(np.asarray(Image.fromarray(rng.random((math.ceil(img.height / k / m), math.ceil(img.width / k / m)), np.float32))
                          .resize(img.size, Image.Resampling.BICUBIC)) - 0.5 for m in (15, 4, 1))
    for key, (colour, rough) in SITE_PAINT.items():
        mask = Image.new("L", img.size)
        for site in json.loads((DATA / "worksites_manual.json").read_text())["sites"]:
            for ring in site[key]:
                ImageDraw.Draw(mask).polygon([(((lon - LON0) * MX - x_min) * k, (-(lat - LAT0) * MY - z_min) * k) for lat, lon in ring], fill=255)
        paint = np.clip(np.array(colour, np.float32) + rough * tone[..., None], 0, 255).astype(np.uint8)
        img = Image.composite(Image.fromarray(paint), img, mask.filter(ImageFilter.GaussianBlur(0.5 * k)))
    return img


def core_photo() -> Image.Image:
    """The campus core as the camera saw it, for the scripts that measure from it: satellite_core.webp has lost its shadows."""
    x_min, z_min, w_m, h_m = CORE_RECT
    w, h = dimensions(w_m, h_m, HI_MAX_PX)
    return paint_sites(resample_mosaic(x_min, z_min, x_min + w_m, z_min + h_m, w, h, CORE_ZOOM), x_min, z_min, w_m)


def main_core():
    x_min, z_min, w_m, h_m = CORE_RECT
    img = delight(core_photo(), x_min, z_min, w_m)
    w, h = img.size
    path = DATA / "images" / "satellite_core.webp"
    img.save(path, "WEBP", quality=82, method=4)
    md = path.with_name("satellite_core_md.webp")
    img.resize(dimensions(w_m, h_m, CORE_MD_MAX_PX), Image.Resampling.LANCZOS).save(md, "WEBP", quality=75, method=4)
    print(f"Wrote {path.name} ({w}x{h}, {path.stat().st_size / 1e6:.2f} MB) and {md.name} ({md.stat().st_size / 1e6:.2f} MB)")


def main_far():
    x_min, z_min, w_m, h_m = FAR_RECT
    for name, px, zoom, quality in FAR:
        path = DATA / "images" / name
        resample_mosaic(x_min, z_min, x_min + w_m, z_min + h_m, px, px, zoom).save(path, "WEBP", quality=quality, method=4)
        print(f"Wrote {path.name} ({path.stat().st_size / 1e6:.2f} MB)")


def main():
    x_min, z_min, x_max, z_max = terrain_bounds()
    w_m, h_m = x_max - x_min, z_max - z_min
    hi_w, hi_h = dimensions(w_m, h_m, HI_MAX_PX)
    md_w, md_h = dimensions(w_m, h_m, MD_MAX_PX)

    out_dir = DATA / "images"
    out_dir.mkdir(parents=True, exist_ok=True)
    hi_img = resample_mosaic(x_min, z_min, x_max, z_max, hi_w, hi_h)
    hi_img = delight(paint_sites(hi_img, x_min, z_min, w_m), x_min, z_min, w_m)
    hi_path = out_dir / "satellite_hi.webp"
    hi_img.save(hi_path, "WEBP", quality=82, method=4)

    md_img = hi_img.resize((md_w, md_h), Image.Resampling.LANCZOS)
    md_path = out_dir / "satellite_md.webp"
    md_img.save(md_path, "WEBP", quality=80, method=4)

    print(
        f"Wrote {hi_path.name} ({hi_w}x{hi_h}, {hi_path.stat().st_size / 1e6:.2f} MB) and "
        f"{md_path.name} ({md_w}x{md_h}, {md_path.stat().st_size / 1e6:.2f} MB)"
    )


if __name__ == "__main__":
    import sys

    {"core": main_core, "far": main_far}.get("".join(sys.argv[1:]), main)()
