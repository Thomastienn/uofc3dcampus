"""Calgary Transit's static schedule (GTFS), cut to the trips that cross the map -> data/transit/campus.json and
data/transit/trips.json.

Usage: python3 scripts/fetch_transit.py          download CT_GTFS.zip (once a day at most) and write both files
       python3 scripts/fetch_transit.py --cached  reuse local/transit/CT_GTFS.zip

Source: City of Calgary open data "Calgary Transit Scheduling Data file" (npk7-z3bj), Open Government Licence - City of
Calgary (https://data.calgary.ca/d/Open-Data-Terms/u45n-7awa). The whole zip is kept in local/transit/ (gitignored), every
file and field; the two files written here are a subset:
- campus.json (the viewer reads it): routes, the stops on the map, each shape's run across the map as flat x, z (m, the
  world frame of build_layout.py), its GTFS distance (km) where the run starts and ends (d0 0: the line starts on the
  map) and its stops as stop_id: [m along the run, twice where it comes by twice]; signs: each [route number, headsign] its trips show.
- trips.json (the Worker reads it, viewer/src/transit/read.ts): each trip on those shapes as [route_id, headsign,
  direction_id, shape_id, service_id, block_id, pattern, t_in, t_out - t_in, then per stop arrival - t_in, departure -
  arrival]: t_in, t_out when it comes onto the map and leaves it (s after the service day's noon less 12 h, as GTFS
  counts; interpolated between stops by shape_dist_traveled); pattern indexes patterns, the stops it makes on the map as
  flat [stop_sequence, stop_id, ...], and ends, 1 where the last of them is the trip's last stop of all. Also the
  calendar and calendar_dates of those trips' services.
Realtime positions and predictions come from the Worker (/api/transit), not from here.
"""

import csv
import io
import json
import math
import sys
import time
import urllib.request
import zipfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "local" / "transit"
OUT = ROOT / "data" / "transit"
URL = "https://data.calgary.ca/download/npk7-z3bj/application%2Fzip"
LAT0, LON0, EARTH_R = 51.078, -114.13, 6371008.8  # build_layout.py's world origin
# m round the origin: viewer/src/life/movers/lines.ts ROADS_R (buses) and RAIL_R (trains)
BUS_R, RAIL_R = 1500, 2500
MIN_RUN = 300  # m: lines.ts MIN_BUS, a shorter run is not worth a mover


def project(lat, lon):
    k = math.pi / 180
    return ((lon - LON0) * k * EARTH_R * math.cos(LAT0 * k), -(lat - LAT0) * k * EARTH_R)


def secs(hms):
    h, m, s = (int(v) for v in hms.split(":"))
    return h * 3600 + m * 60 + s


def table(z, name):
    with z.open(name) as f:
        yield from csv.DictReader(io.TextIOWrapper(f, "utf-8-sig"))


def download():
    RAW.mkdir(parents=True, exist_ok=True)
    zp = RAW / "CT_GTFS.zip"
    if "--cached" in sys.argv or (zp.exists() and time.time() - zp.stat().st_mtime < 86400):
        return zp
    req = urllib.request.Request(URL, headers={"User-Agent": "gtfs-fetch"})
    zp.write_bytes(urllib.request.urlopen(req, timeout=300).read())
    return zp


def runs(pts, r):
    """Runs of consecutive (x, z, dist) points within r of the origin."""
    out, cur = [], []
    for p in pts:
        if math.hypot(p[0], p[1]) <= r:
            cur.append(p)
        elif cur:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def length(run):
    return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(run, run[1:]))


def at_dist(st, d):
    """Time (s) at GTFS distance d along a trip, interpolated between its stops (st: [(dist, arr, dep)] by sequence)."""
    for (d0, _, t0), (d1, t1, _) in zip(st, st[1:]):
        if d0 <= d <= d1:
            return round(t0 + (t1 - t0) * ((d - d0) / (d1 - d0) if d1 > d0 else 0))
    return st[0][1] if d < st[0][0] else st[-1][2]


def arc(run, d):
    """Metres along a run of (x, z, dist) points at GTFS distance d."""
    s = 0
    for a, b in zip(run, run[1:]):
        step = math.hypot(b[0] - a[0], b[1] - a[1])
        if d <= b[2]:
            return s + step * (max(0, d - a[2]) / (b[2] - a[2]) if b[2] > a[2] else 0)
        s += step
    return s


def place(run, x, z, near):
    """Metres along a run of the point nearest a stop at x, z: the feed's own distances put some stops 28 to 157 m off. Each
    metre from near (the feed's place) costs 0.05 m, to keep to one pass where the line comes by twice."""
    best, s = (math.inf, near), 0
    for (ax, az, _), (bx, bz, _) in zip(run, run[1:]):
        dx, dz = bx - ax, bz - az
        step = math.hypot(dx, dz)
        f = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / step**2)) if step else 0
        at = s + f * step
        best = min(best, (math.hypot(ax + f * dx - x, az + f * dz - z) + 0.05 * abs(at - near), at))
        s += step
    return best[1]


def main():
    zp = download()
    z = zipfile.ZipFile(zp)
    routes = {r["route_id"]: r for r in table(z, "routes.txt")}
    rail = {rid for rid, r in routes.items() if r["route_type"] in ("0", "1", "2")}
    trips = {t["trip_id"]: t for t in table(z, "trips.txt")}
    shape_rail = {t["shape_id"] for t in trips.values() if t["route_id"] in rail}
    pts = {}
    for p in table(z, "shapes.txt"):
        x, y = project(float(p["shape_pt_lat"]), float(p["shape_pt_lon"]))
        pts.setdefault(p["shape_id"], []).append((int(p["shape_pt_sequence"]), x, y, float(p["shape_dist_traveled"] or 0)))
    shapes, kept, ends_at = {}, {}, {}
    for sid, ps in pts.items():
        ps.sort()
        # shortcut: a shape that crosses the map more than once keeps its longest run only
        best = max(runs([p[1:] for p in ps], RAIL_R if sid in shape_rail else BUS_R), key=length, default=None)
        if best and length(best) >= MIN_RUN:
            shapes[sid] = {"pts": [round(v, 1) for p in best for v in p[:2]], "d0": best[0][2], "d1": best[-1][2], "stops": {}}
            kept[sid], ends_at[sid] = best, ps[-1][3]
    on = {tid: t for tid, t in trips.items() if t["shape_id"] in shapes}
    stops = {s["stop_id"]: s for s in table(z, "stops.txt")}
    times = {}
    for st in table(z, "stop_times.txt"):
        if st["trip_id"] in on:
            times.setdefault(st["trip_id"], []).append(st)
    used, out, patterns = set(), {}, {}
    for tid, t in on.items():
        sts = sorted(times.get(tid, []), key=lambda s: int(s["stop_sequence"]))
        if len(sts) < 2:
            continue
        sh = shapes[t["shape_id"]]
        # a last stop's distance rounds to a few metres past the shape's end
        dist = [(min(float(s["shape_dist_traveled"] or 0), ends_at[t["shape_id"]]), secs(s["arrival_time"]), secs(s["departure_time"])) for s in sts]
        here = [s for s, d in zip(sts, dist) if sh["d0"] <= d[0] <= sh["d1"]]
        used.update(s["stop_id"] for s in here)
        for s, d in zip(sts, dist):
            if s not in here:
                continue
            run, stop = kept[t["shape_id"]], stops[s["stop_id"]]
            at = round(place(run, *project(float(stop["stop_lat"]), float(stop["stop_lon"])), arc(run, d[0])), 1)
            if at not in sh["stops"].setdefault(s["stop_id"], []):
                sh["stops"][s["stop_id"]] = sorted([*sh["stops"][s["stop_id"]], at])
        # trips share their stop patterns; times count from when the trip comes onto the map
        ends = int(bool(here) and here[-1] is sts[-1])
        pat = patterns.setdefault((ends, tuple((int(s["stop_sequence"]), s["stop_id"]) for s in here)), len(patterns))
        t_in, t_out = at_dist(dist, sh["d0"]), at_dist(dist, sh["d1"])
        rel = [v for s in here for v in (secs(s["arrival_time"]) - t_in, secs(s["departure_time"]) - secs(s["arrival_time"]))]
        out[tid] = [t["route_id"], t["trip_headsign"], int(t["direction_id"] or 0), t["shape_id"], t["service_id"], t["block_id"],
                    pat, t_in, t_out - t_in, *rel]
    used_routes = {t[0] for t in out.values()}
    used_shapes = {t[3] for t in out.values()}
    services = {t[4] for t in out.values()}
    calendar = {c["service_id"]: c for c in table(z, "calendar.txt") if c["service_id"] in services}
    dates = [c for c in table(z, "calendar_dates.txt") if c["service_id"] in services]
    source = {"name": "Calgary Transit Scheduling Data file (GTFS), City of Calgary open data", "id": "npk7-z3bj",
              "url": "https://data.calgary.ca/d/npk7-z3bj", "licence": "https://data.calgary.ca/d/Open-Data-Terms/u45n-7awa",
              "fetched": date.fromtimestamp(zp.stat().st_mtime).isoformat()}
    OUT.mkdir(parents=True, exist_ok=True)
    campus = {
        "source": source,
        "routes": {rid: {k: v for k, v in routes[rid].items() if v} for rid in sorted(used_routes)},
        "stops": {sid: [stops[sid]["stop_code"], stops[sid]["stop_name"], float(stops[sid]["stop_lat"]), float(stops[sid]["stop_lon"]),
                        *(round(v, 1) for v in project(float(stops[sid]["stop_lat"]), float(stops[sid]["stop_lon"])))]
                  for sid in sorted(used)},
        "shapes": {sid: shapes[sid] for sid in sorted(used_shapes)},
        "signs": sorted({(t[0].split("-")[0], t[1]) for t in out.values()}),
    }
    (OUT / "campus.json").write_text(json.dumps(campus, separators=(",", ":")))
    worker = {"source": source, "calendar": calendar, "calendar_dates": dates,
              "routes": {rid: routes[rid]["route_short_name"] for rid in sorted(used_routes)},
              "patterns": [[v for st in p for v in st] for _, p in patterns], "ends": [e for e, _ in patterns], "trips": out}
    (OUT / "trips.json").write_text(json.dumps(worker, separators=(",", ":")))
    print(f"{len(out)} trips, {len(used_shapes)} shapes, {len(used)} stops, {len(used_routes)} routes")


if __name__ == "__main__":
    main()
