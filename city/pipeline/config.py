"""Stage 1: the place. 1 unit = 1 m, +x east, +y north, +z up, origin at the anchor."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "cache"
OUT = ROOT / "out"

ANCHOR = (51.0783, -114.1300)  # lat, lon: middle of the U of C main campus
FULL_HALF = 6700.0   # outer city box half size, reaches downtown Calgary
INNER_R = 1500.0     # detail zone radius
FAR_HALF = 60000.0   # horizon box half size, shifted west to reach the Rockies
FAR_SHIFT_X = -35000.0
SEED = 1966          # every random choice is seeded per building

# imagery tiers: name -> (half size m, output m/px, tile zoom, split n x n)
TIERS = {
    "core": (800.0, 0.10, 20, 2),
    "sharp": (1700.0, 0.20, 19, 3),
    "mid": (6700.0, 1.00, 17, 2),
    "far": (60000.0, 14.0, 13, 1),
}
UA = {"User-Agent": "city-render/0.1"}

# named cameras: (x, y, height above anchor ground), look-at (x, y, z), focal mm
CAMERAS = {
    "hero": ((1080, -900, 330), (-250, 130, 0), 32),
    "quad": ((330, -420, 170), (60, 20, 12), 35),
    "oval": ((-820, -560, 230), (-330, -60, 5), 35),
    "downtown": ((-1050, 1150, 430), (700, -900, 20), 40),
    "rockies": ((1500, 60, 330), (-600, -40, 60), 50),
}
