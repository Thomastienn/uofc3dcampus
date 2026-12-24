"""Calgary Transit's published timetable at one stop of each line the map draws -> data/transit_timetable.json.

Usage: python3 -I scripts/fetch_transit_timetable.py [CT_GTFS.zip]   (no file: downloads it, 22 MB, into memory)

Reads the static GTFS on data.calgary.ca (npk7-z3bj) and data/osm_bus.json, whose routes viewer/src/life/movers/lines.ts draws.
Per route, direction and stretch inside the drawn part of the map: the stop on it that most trips call at (the nearest to the
campus's middle of equals) and the minutes after midnight they arrive there, by day. For the buses and trains that drive on the
map only: the app shows no departure times.
- from, days: one letter per day from `from` to the feed's last day; days of one letter run alike, holidays as the feed says;
- lines: ref, to (as OpenStreetMap names the direction), stop, at [lat, lon], times: letters of the days -> minutes. Past 1440: a
  trip of that day's service after midnight. A day in no key: the line does not run.
"""

import csv
import io
import json
import math
import re
import sys
import urllib.request
import zipfile
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
SOURCE = "https://data.calgary.ca/d/npk7-z3bj"
URL = "https://data.calgary.ca/download/npk7-z3bj/application%2Fx-zip-compressed"
ORIGIN = 51.078, -114.13  # osmGround.ts project()
DRAWN, NEAR, SHORTEST = 1500, 15, 300  # m: lines.ts ROADS_R, STOP_R, MIN_BUS
TRAIN = {"TUSCANY": "Tuscany", "SOMERSET-BRIDLEWOOD": "Somerset-Bridlewood"}  # the Red Line's two ways, timed at University


def xy(at):
    return (at[1] - ORIGIN[1]) * 111195 * math.cos(math.radians(ORIGIN[0])), (ORIGIN[0] - at[0]) * 111195


def off(p, line):
    """How far point p is from a line, m."""
    best = math.inf
    for (ax, ay), (bx, by) in zip(line, line[1:]):
        dx, dy = bx - ax, by - ay
        f = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy or 1)))
        best = min(best, math.hypot(p[0] - ax - f * dx, p[1] - ay - f * dy))
    return best


def stretches(line):
    """The parts of a route the map draws, as lines.ts within() cuts them."""
    runs = [[]]
    for p in map(xy, line):
        if math.hypot(*p) <= DRAWN:
            runs[-1].append(p)
        elif runs[-1]:
            runs.append([])
    return [r for r in runs if len(r) > 1 and sum(map(math.dist, r, r[1:])) >= SHORTEST]


def minutes(hms):
    h, m, s = re.fullmatch(r"(\d{1,2}):(\d\d):(\d\d)", hms.strip()).groups()
    return int(h) * 60 + int(m) + round(int(s) / 60)


def service_days(calendar, exceptions):
    """Each day the feed covers -> the services that run on it."""
    day = lambda s: datetime.strptime(s, "%Y%m%d").date()  # noqa: E731
    first, last = min(day(c["start_date"]) for c in calendar), max(day(c["end_date"]) for c in calendar)
    out = {}
    for n in range((last - first).days + 1):
        d = first + timedelta(n)
        on = {c["service_id"] for c in calendar if day(c["start_date"]) <= d <= day(c["end_date"]) and c[f"{d:%A}".lower()] == "1"}
        for e in exceptions:
            if day(e["date"]) == d:
                (on.add if e["exception_type"] == "1" else on.discard)(e["service_id"])
        out[d] = on
    return out


def by_day(lines, days):
    """Gives each day a letter and each line its times by letters. lines: dicts with calls [(service, minute)]."""
    letters, times = {}, []
    for on in days.values():
        letters.setdefault(tuple(tuple(sorted(m for s, m in ln["calls"] if s in on)) for ln in lines), chr(97 + len(letters)))
    for i, ln in enumerate(lines):
        same = defaultdict(str)
        for lists, letter in letters.items():
            if lists[i]:
                same[lists[i]] += letter
        times.append({k: v for k, v in ln.items() if k != "calls"} | {"times": {v: list(k) for k, v in same.items()}})
    string = "".join(letters[tuple(tuple(sorted(m for s, m in ln["calls"] if s in on)) for ln in lines)] for on in days.values())
    return string, times


def main():
    raw = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urllib.request.urlopen(
        urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"}), timeout=300).read()
    feed = zipfile.ZipFile(io.BytesIO(raw))

    def rows(name):
        return csv.DictReader(io.TextIOWrapper(feed.open(name), "utf-8-sig", newline=""))

    osm = json.loads((DATA / "osm_bus.json").read_text())["routes"]
    refs = {r["ref"] for r in osm} | {"201"}
    routes = {r["route_id"]: r["route_short_name"] for r in rows("routes.txt") if r["route_short_name"] in refs}
    trips = {t["trip_id"]: t for t in rows("trips.txt") if t["route_id"] in routes}
    stops = {s["stop_id"]: s for s in rows("stops.txt")}
    at = {k: (float(s["stop_lat"]), float(s["stop_lon"])) for k, s in stops.items()}
    calls = defaultdict(list)  # trip -> [(sequence, stop, minute)]
    for c in rows("stop_times.txt"):
        if c["trip_id"] in trips:
            calls[c["trip_id"]].append((int(c["stop_sequence"]), c["stop_id"], minutes(c["arrival_time"])))
    ways = defaultdict(lambda: defaultdict(dict))  # (ref, direction) -> stop -> trip -> its first call there
    ends = defaultdict(lambda: (0, ""))  # (ref, direction) -> the longest trip's stops and last stop
    for trip, seq in calls.items():
        t = trips[trip]
        way = routes[t["route_id"]], t["direction_id"]
        ends[way] = max(ends[way], (len(seq), max(seq)[1]))
        for _, stop, minute in sorted(seq):
            ways[way][stop].setdefault(trip, minute)

    lines = []

    def add(ref, to, way, near):
        most = max(near, key=lambda s: (len(ways[way][s]), -math.hypot(*xy(at[s]))), default=None)
        if most is None:
            return print(f"WARNING {ref} to {to}: no stop of the timetable on the line, left out")
        lines.append({"ref": ref, "to": to, "stop": stops[most]["stop_name"], "at": at[most],
                      "calls": [(trips[t]["service_id"], m) for t, m in ways[way][most].items()]})

    for r in osm:
        both = [w for w in ends if w[0] == r["ref"]]
        if not both:
            print(f"WARNING route {r['ref']} is not in the timetable")
            continue
        way = min(both, key=lambda w: math.dist(xy(at[ends[w][1]]), xy(r["stops"][-1])))
        for run in stretches(r["line"]):
            add(r["ref"], r["to"] or r["name"], way, [s for s in ways[way] if off(xy(at[s]), run) < NEAR])
    for way in sorted(w for w in ends if w[0] == "201"):
        heads = Counter(t["trip_headsign"] for t in trips.values() if (routes[t["route_id"]], t["direction_id"]) == way)
        add("201", TRAIN[heads.most_common(1)[0][0]], way, [s for s in ways[way] if stops[s]["stop_name"].endswith("B University CTrain Station")])

    days = service_days(list(rows("calendar.txt")), list(rows("calendar_dates.txt")))
    letters, lines = by_day(lines, days)
    out = {"source": SOURCE, "credit": "Calgary Transit, City of Calgary open data", "fetched": str(date.today()),
           "from": str(min(days)), "to": str(max(days)), "days": letters}
    body = ",\n".join("  " + json.dumps(ln, ensure_ascii=False, separators=(",", ":")) for ln in lines)
    file = DATA / "transit_timetable.json"
    file.write_text(json.dumps(out, ensure_ascii=False, indent=1)[:-2] + f',\n "lines": [\n{body}\n ]\n}}\n')
    for ln in lines:
        print(ln["ref"], "to", ln["to"], "|", ln["stop"], "|", {k: len(v) for k, v in ln["times"].items()})
    print(letters, f"{file.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
