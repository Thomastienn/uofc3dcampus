"""The City's junction and road counts (CalTRACS) round the main campus -> data/records/caltracs.json.

Usage: python3 scripts/build_caltracs.py <folder of saved answers>   (then scripts/build_counts.py)

Reads saved answers only. trafficcounts.calgary.ca has no documented interface, and on 2026-12-21 its map proxy answered a
plain request with 403, so nothing here asks it again. The folder holds what the public page itself loads:
- lay1.json, lay2.json (junctions and interchanges) and lay0.json (road points) from its map layers;
- st1.json: SearchStudiesByIntersectionIds; seg/<road point>.json: SearchStudiesByLinkPointIds for that one point;
- res/r_*.json: SearchStudyResultsByStudyKeys.

Kept: every study in the box with its totals by turn and by quarter hour, and for roads by day and hour. Speed and vehicle
class studies are left out, as they are often the same day counted again. device_Id and updatedBy can hold a name: dropped.
"""

import json
import sys
from collections import defaultdict
from datetime import date
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "records" / "caltracs.json"
BOX = (51.0715, -114.1435, 51.0835, -114.1225)  # the campus and the streets at its edge: south, west, north, east
LEGS = ("north", "south", "east", "west")
TURNS = ("left", "straight", "right")
WEATHER = ("studyType", "weather", "temperature", "speedLimitDscrn", "comment")


def in_box(lat, lon, box=BOX):
    return box[0] <= lat <= box[2] and box[1] <= lon <= box[3]


def study(s):
    """The listing's own words about a study, empty ones left out."""
    return {"id": s["id"], "date": s["studyDate"][:10], **{k: s[k].strip() for k in WEATHER if (s[k] or "").strip()}}


def junction_counts(rows):
    """Quarter-hour rows of one study -> totals by leg and turn, and [start, vehicles, trucks, on foot, bikes] each."""
    turns, quarters = defaultdict(int), []
    for r in sorted(rows, key=lambda r: r["study_Date"]):
        got = {f"{d}_{m}": r.get(f"{d}_{m}") or 0 for d in LEGS for m in (*TURNS, "truck", "ped", "bike")}
        for k, v in got.items():
            turns[k] += v
        total = lambda *ms: sum(got[f"{d}_{m}"] for d in LEGS for m in ms)  # noqa: B023, E731
        quarters.append([r["study_Date"][11:16], total(*TURNS), total("truck"), total("ped"), total("bike")])
    if len({q[0] for q in quarters}) != len(quarters):
        raise SystemExit(f"study {rows[0]['study_Id']}: a quarter hour twice")
    return {"turns": {k: v for k, v in turns.items() if v}, "quarters": quarters}


def road_days(rows):
    """Quarter-hour rows of one road study -> {day: {quarters counted, vehicles, by hour}}. A study can run over a week."""
    days = {}
    for r in rows:
        d = days.setdefault(r["study_Date"][:10], {"quarters": 0, "vehicles": 0, "hours": [None] * 24})
        h, n = int(r["study_Date"][11:13]), r["volume"] or 0
        d["quarters"] += 1
        d["vehicles"] += n
        d["hours"][h] = (d["hours"][h] or 0) + n
    return dict(sorted(days.items()))


def rows_of(path):
    return json.loads(path.read_text())["result"]["rows"]


def points(folder, *layers):
    """Id -> [lat, lon] of the layers' points in the box."""
    out = {}
    for name in layers:
        for f in json.loads((folder / name).read_text())["features"]:
            at = [round(f["geometry"]["y"], 6), round(f["geometry"]["x"], 6)]
            if in_box(*at):
                out[f["attributes"]["ID"]] = at
    return out


def main(folder):
    results = {}
    for path in sorted((folder / "res").glob("r_*.json")):
        for r in rows_of(path):
            for kind in ("blueboxData", "miovisionTMCData", "hoseVolumeData"):
                if r[kind]:
                    results[r[kind][0]["study_Id"], kind == "hoseVolumeData"] = r[kind]
    junctions, roads, empty = {}, {}, []
    places = points(folder, "lay1.json", "lay2.json")
    for s in rows_of(folder / "st1.json"):
        if (i := s["intersectionId"]) in places:
            j = junctions.setdefault(i, {"id": i, "name": s["location"], "at": places[i], "studies": []})
            j["studies"].append({**study(s), **junction_counts(results[s["id"], False])})
    for point, at in points(folder, "lay0.json").items():
        saved = folder / "seg" / f"{point}.json"
        if not saved.exists():
            empty.append(point)
            continue
        for s in rows_of(saved):
            if s["dataTableName"] == "TC_HOSE_VOLUME" and (s["id"], True) in results:
                j = roads.setdefault(s["linkId"], {"id": s["linkId"], "name": s["location"], "direction": s["direction"], "at": at, "studies": []})
                j["studies"].append({**study(s), "cityTotal": s["totalVolume"], "days": road_days(results[s["id"], True])})
    head = {"source": "https://trafficcounts.calgary.ca/", "licence": "Open Government Licence - City of Calgary",
            "read": str(date.fromtimestamp((folder / "st1.json").stat().st_mtime)), "box": BOX,
            "note": "quarters: [start, vehicles, trucks, people on foot, bikes]. A 0 can mean not counted. hours: vehicles from 0:00, "
                    "null where nothing was counted. cityTotal is the total the City's page lists for the study.",
            "roadPointsNotRead": empty}
    body = []
    for key, found in (("junctions", junctions), ("roads", roads)):
        lines = []
        for j in sorted(found.values(), key=lambda j: j["id"]):
            js = ",\n   ".join(json.dumps(s, ensure_ascii=False) for s in sorted(j.pop("studies"), key=lambda s: (s["date"], s["id"])))
            lines.append(f' {json.dumps(j, ensure_ascii=False)[:-1]}, "studies": [\n   {js}]}}')
        body.append(f'"{key}": [\n' + ",\n".join(lines) + "]")
    OUT.write_text(json.dumps(head, indent=1)[:-2] + ",\n" + ",\n".join(body) + "\n}\n")
    done = json.loads(OUT.read_text())
    print(*(f"{k}: {len(done[k])} places, {sum(len(j['studies']) for j in done[k])} studies" for k in ("junctions", "roads")), sep="\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
