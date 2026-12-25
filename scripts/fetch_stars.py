"""The stars the eye sees from Calgary -> data/stars.json (viewer src/life/nightsky/stars.ts draws them).

Usage: python3 scripts/fetch_stars.py

Source: Bright Star Catalogue, 5th Revised Ed. (Hoffleit D., Warren Jr W.H., 1991; CDS V/50), read from the Harvard-Smithsonian
Telescope Data Center. The catalogue states no licence; it is a public catalogue of measured facts, credited in Settings.
Kept: stars to magnitude FAINTEST that ever rise over Calgary. Left out to keep the file small: every other column (names, spectral
types, proper motions: the fastest of these stars moves under 0.03 degrees by 2050).
`stars`: one flat list, four whole numbers a star, brightest first: right ascension and declination (J2000, 1/100 degree),
visual magnitude x 100, B-V colour x 100 (60, about the Sun's, where the catalogue has none).
`figures`: [name, right ascension, declination, radius], degrees: the middle of the figure's main stars, listed in
FIGURES by Bayer letter, and how far the furthest is from it.
"""

import gzip
import json
import math
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
URL = "http://tdc-www.harvard.edu/catalogs/bsc5.dat.gz"
FAINTEST = 4.8
SOUTH = 51.08 - 90  # declination that just touches Calgary's southern horizon

# hand-picked: figures bright enough to know from a city
FIGURES = {
    "Orion": ("Ori", "Alp Bet Gam Del Eps Zet Kap"),
    "The Big Dipper": ("UMa", "Alp Bet Gam Del Eps Zet Eta"),
    "The Little Dipper": ("UMi", "Alp Bet Gam Del Eps Zet Eta"),
    "Cassiopeia": ("Cas", "Alp Bet Gam Del Eps"),
    "Cygnus": ("Cyg", "Alp Bet Gam Del Eps"),
    "Lyra": ("Lyr", "Alp Bet Gam"),
    "Aquila": ("Aql", "Alp Gam Zet Del The Lam"),
    "Pegasus": ("Peg", "Alp Bet Gam Eps"),
    "Andromeda": ("And", "Alp Bet Gam Del"),
    "Perseus": ("Per", "Alp Bet Gam Del Eps Zet"),
    "Auriga": ("Aur", "Alp Bet The Iot Eps"),
    "Taurus": ("Tau", "Alp Bet Gam Eps Zet Eta"),
    "Gemini": ("Gem", "Alp Bet Gam Eps Mu"),
    "Canis Major": ("CMa", "Alp Bet Del Eps Eta"),
    "Leo": ("Leo", "Alp Bet Gam Del Eps The"),
    "Virgo": ("Vir", "Alp Gam Del Eps Zet"),
    "Boötes": ("Boo", "Alp Bet Gam Del Eps"),
    "Scorpius": ("Sco", "Alp Bet Del Pi Sig Tau"),
}


def parse(line):
    """One catalogue line as a dict, or None for the 14 entries that are no stars (novae and clusters, without a place)."""
    if not line[75:77].strip() or not line[102:107].strip():
        return None
    ra = (int(line[75:77]) + int(line[77:79]) / 60 + float(line[79:83]) / 3600) * 15
    dec = int(line[84:86]) + int(line[86:88]) / 60 + int(line[88:90]) / 3600
    return {"ra": ra, "dec": -dec if line[83] == "-" else dec, "mag": float(line[102:107]),
            "bv": float(line[109:114].strip() or 0.6), "bayer": line[7:10].strip(), "con": line[11:14]}


def vector(ra, dec):
    a, d = math.radians(ra), math.radians(dec)
    return math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d)


def figure(stars, con, letters):
    """Middle and radius of a figure, degrees. A letter shared by a pair (Zet1, Zet2) counts its brightest star."""
    main = [vector(s["ra"], s["dec"]) for b in letters.split()
            for s in [min((s for s in stars if s["con"] == con and s["bayer"] == b), key=lambda s: s["mag"])]]
    x, y, z = (sum(c) for c in zip(*main))
    n = math.hypot(x, y, z)
    far = max(math.degrees(math.acos(min(1, (x * a + y * b + z * c) / n))) for a, b, c in main)
    return [round(math.degrees(math.atan2(y, x)) % 360, 1), round(math.degrees(math.asin(z / n)), 1), round(far, 1)]


def build(lines):
    stars = [s for s in map(parse, lines) if s]
    seen = sorted((s for s in stars if s["mag"] <= FAINTEST and s["dec"] > SOUTH), key=lambda s: s["mag"])
    return {
        "source": "Bright Star Catalogue, 5th Revised Ed. (Hoffleit & Warren, 1991)",
        "figures": [[name, *figure(stars, con, letters)] for name, (con, letters) in FIGURES.items()],
        "stars": [round(v * 100) for s in seen for v in (s["ra"], s["dec"], s["mag"], s["bv"])],
    }


if __name__ == "__main__":
    with urllib.request.urlopen(URL, timeout=60) as r:
        out = build(gzip.decompress(r.read()).decode("latin1").splitlines())
    path = ROOT / "data" / "stars.json"
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{path.name}: {len(out['stars']) // 4} stars, {path.stat().st_size / 1000:.1f} KB")
    print(*out["figures"], sep="\n")
