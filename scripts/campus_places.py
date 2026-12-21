"""Where a finding about a building goes: `places` for a building with a floor plan, a spot for one without (the residences). Imported by build_works.py, build_history.py, build_planned.py and build_energy.py."""

import json
import re
from pathlib import Path

from findings import DATA, buildings

RESIDENCES = {"AU": "Aurora Hall", "CD": "Cascade Hall", "CR": "Crowsnest Hall", "GL": "Glacier Hall", "IH": "International House",
              "KA": "Kananaskis Hall", "OL": "Olympus Hall", "RU": "Rundle Hall", "YA": "Yamnuska Hall"}
RECORDS = DATA / "records"


def record(name):
    return json.loads((RECORDS / f"{name}.json").read_text())


def middle(code):
    """Latitude and longitude of a residence's 3D model."""
    return json.loads((DATA.parent / "models" / code / "meta.json").read_text())["centroid_latlon"]


def split(by_code):
    """({place: findings}, [spots]): a spot's id is the name of the residence's model."""
    codes = buildings()
    places = {k: v for k, v in by_code.items() if v and k not in RESIDENCES}
    if unknown := [k for k in places if k != "campus" and k.split(" ")[0] not in codes]:
        raise SystemExit(f"no floor plan and no residence: {unknown}")
    spots = [{"id": k, "kind": "residence", "name": RESIDENCES[k], "at": middle(k), "findings": v} for k, v in by_code.items() if v and k in RESIDENCES]
    return places, spots


def room_labels(code):
    path = DATA / f"{code}.json"
    if not re.fullmatch("[A-Z]{2,5}", code) or not path.exists():
        return set()
    return {s["label"] for f in json.loads(path.read_text())["floors"] for s in f["spaces"] if s["label"]}


def dollars(n):
    """12484000 -> "$12.5 million" """
    return f"${n / 1e6:,.1f} million".replace(".0 ", " ") if n >= 1e6 else f"${n:,.0f}"
