"""Traffic, people on foot, Oval entries and shop licences round the main campus -> data/findings/counts.json.

Usage: python3 scripts/build_counts.py   (after scripts/build_caltracs.py and scripts/fetch_counts.py)

- One finding a study day at each junction and road. A single day is not an average, and days differ in month, weather and
  hours, so nothing here compares two of them.
- A 0 beside other counts is said as not known: the City writes 0 for what it did not count, too.
- A road study is one 24-hour stretch, or, where it ran longer, each full calendar day of it. Part days are left out.
Hand-made joins: data/records/counts_manual.json.
"""

import json
import math
import re
from collections import Counter, defaultdict

import findings
from build_caltracs import in_box

RECORDS = findings.DATA / "records"
WORDS = {"AV": "Avenue", "ST": "Street", "DR": "Drive", "RD": "Road", "TR": "Trail", "BV": "Boulevard", "PL": "Place", "CR": "Crescent",
         "GA": "Gate", "WY": "Way", "CO": "Court", "ENT": "Entrance", "&": "and", "OF": "of", "TO": "to", "NW": "NW", "SW": "SW", "N/S": "N/S"}
SIDES = {"N": "north", "S": "south", "E": "east", "W": "west"}
MONTHS = "January February March April May June July August September October November December".split()
FULL_DAY = 96  # quarter hours
SAME_PLACE_M = 30
SYSTEM_DAY = "2001-06-01"  # shared by unrelated licences, so the start of the City's file and not an opening


def record(name):
    return json.loads((RECORDS / f"{name}.json").read_text())


def words(name):
    """The City's "32 AV NW & CAMPUS DR NW" in plain words."""
    return " ".join(WORDS.get(w.upper(), w.title() if w.isupper() else w) for w in name.split())


def road_name(name):
    """"E of the Intersection 24 AV NW & UPTON PL NW" -> "East of 24 Avenue NW and Upton Place NW"."""
    m = re.match(r"([NSEW]) of the \w+ (.*)", name)
    return f"{SIDES[m[1]].title()} of {words(m[2])}"


def clock(minutes):
    return f"{minutes // 60}:{minutes % 60:02}"


def hours_counted(starts):
    """Quarter-hour starts -> ("7:00 to 9:00 and 16:00 to 18:00", hours in all)."""
    runs = []
    for m in sorted(int(s[:2]) * 60 + int(s[3:]) for s in starts):
        if runs and runs[-1][1] == m:
            runs[-1][1] = m + 15
        else:
            runs.append([m, m + 15])
    said = [f"{clock(a)} to {clock(b)}" for a, b in runs]
    return (", ".join(said[:-1]) + " and " if said[1:] else "") + said[-1], len(starts) / 4


def remark(comments):
    """The City's own words on a study, without its pointer to the phone line."""
    kept = {re.sub(r"\s+", " ", re.sub(r"[^.]*available by calling 311\.?", "", c)).strip(" .") for c in comments if c}
    return "".join(f' The City noted: "{c}".' for c in sorted(kept - {""}))


def said_count(n, others, what):
    return f"{n:,} {what}" if n or not others else f"{what} not known"


def junction_day(study):
    q = study["quarters"]
    vehicles, foot, bikes = (sum(x[i] for x in q) for i in (1, 3, 4))
    when, hours = hours_counted([x[0] for x in q])
    parts = [said_count(foot, vehicles + bikes, "on foot"), said_count(bikes, vehicles + foot, "bikes"), f"{vehicles:,} vehicles"]
    return {"key": "junction-count", "label": f"Counted in {hours:g} hours of one day", "value": ", ".join(parts), "mark": "signal",
            "sources": ["caltracs"], "asOf": study["date"], "method": "sum", "note": f"Counted {when}.{remark([study.get('comment')])}"}


def full_days(study):
    """Road study -> [(day, vehicles)]: its one 24-hour stretch, or each full calendar day of a longer one."""
    days = study["days"]
    if sum(d["quarters"] for d in days.values()) == FULL_DAY:
        return [(study["date"], sum(d["vehicles"] for d in days.values()))]
    return [(day, d["vehicles"]) for day, d in days.items() if d["quarters"] == FULL_DAY]


def road_findings(roads):
    """The one-way records of one stretch of road -> a finding a day, newest first, both ways added where both were counted."""
    days = defaultdict(lambda: ([], []))
    for road in roads:
        for s in road["studies"]:
            for day, n in full_days(s):
                days[day][0].append((road["direction"], n))
                days[day][1].append(s.get("comment"))
    out = []
    for day, (counts, comments) in sorted(days.items(), reverse=True):
        both = "; ".join(f"{SIDES[d]}bound {n:,}" for d, n in sorted(counts) if d in SIDES)
        note = f"{both[0].upper()}{both[1:]}." if len(counts) > 1 else f"Only {SIDES[counts[0][0]]}bound was counted." if both else "Both ways, not split."
        out.append({"key": "road-vehicles-day", "label": "Vehicles in one day", "value": sum(n for _, n in counts), "unit": "vehicles", "mark": "signal",
                    "sources": ["caltracs"], "asOf": day, "method": "sum", "note": note + remark(comments)})
    return out


def metres(a, b):
    return math.hypot((a[0] - b[0]) * 111_200, (a[1] - b[1]) * 111_200 * math.cos(math.radians(a[0])))


def volume_spots(rows, streets):
    """The City's yearly road lines -> a spot each, on the middle of its part by the campus, with its years as one series."""
    lines = defaultdict(dict)
    for r in rows:
        lines[r["name"]][r["year"]] = r
    out = []
    for code, years in lines.items():
        street = streets.get(max((k for k in streets if code.startswith(k)), key=len, default=None))
        if not street:
            print(f"NOTE: counts_manual.json does not have the road code {code}: left out")
            continue
        last = max(years)
        line = [p for p in years[last]["line"] if in_box(*p)] or years[last]["line"]
        out.append({"id": f"road-year-{code.lower()}", "kind": "road-traffic", "name": street, "at": line[len(line) // 2], "findings": [
            {"key": "road-vehicles-weekday", "label": "Vehicles on an average weekday", "value": years[last]["volume"], "unit": "vehicles",
             "mark": "fact", "sources": ["volumes"], "asOf": str(last), "series": [{"unit": "vehicles", "points": [[y, years[y]["volume"]] for y in sorted(years)]}],
             "note": "Both ways, rounded and adjusted for season by the City." + (" It gives no figure for 2020 and 2021." if last > 2019 else "")}]})
    return out


def foot_findings(rows):
    """One place's yearly counts -> people on foot and bikes, each with its years."""
    rows = sorted(rows, key=lambda r: r["year"])
    return [{"key": key, "label": label, "value": int(rows[-1][field]), "mark": "fact", "sources": ["bikefoot"], "asOf": f"{rows[-1]['year']}-09",
             "note": "One count each September. The City does not say which hours, so do not set it beside the junction counts.",
             "series": [{"points": [[int(r["year"]), int(r[field])] for r in rows]}]}
            for key, label, field in (("foot-count-september", "People on foot, September count", "pedestrian"),
                                      ("bike-count-september", "Bikes, September count", "cyclist"))]


def licence_findings(rows, read):
    """Licences at one address or on the campus -> how many, and the newest."""
    dated = sorted((r["first_iss_dt"][:10], r["tradename"]) for r in rows if r["first_iss_dt"][:10] != SYSTEM_DAY)
    out = [{"key": "licensed-shops", "label": "Shops and services with a City licence", "value": len(rows), "mark": "fact", "sources": ["licences"], "asOf": read}]
    if dated:
        newest = "; ".join(f"{name} ({MONTHS[int(day[5:7]) - 1]} {day[:4]})" for day, name in dated[:-4:-1])
        out.append({"key": "newest-licences", "label": "Newest licences", "value": newest, "mark": "signal", "sources": ["licences"], "asOf": read, "method": "opening"})
    return out


def openings(rows, read):
    years = Counter(int(r["first_iss_dt"][:4]) for r in rows if r["first_iss_dt"][:10] != SYSTEM_DAY)
    old, last = len(rows) - sum(years.values()), max(years)
    return {"key": "licences-by-year", "label": "Today's shops, by the year their licence was first issued", "value": f"{years[last]} in {last}, up to {read}", "mark": "signal",
            "sources": ["licences"], "asOf": read, "method": "opening", "series": [{"points": [[y, years[y]] for y in range(min(years), last + 1)]}],
            "note": f"{old} more show 1 June 2001, a day shared by unrelated shops, so when they opened is not known."}


def oval_findings(rows):
    def run(key, label, field, **note):
        has = [i for i, r in enumerate(rows) if field in r]
        if has[-1] != len(rows) - 1:
            print(f"NOTE: the Oval's report of {rows[-1]['season']} does not give {field} in the words fetch_counts.py looks for: {rows[has[-1]]['season']} stays")
        last = rows[has[-1]]
        return {"key": key, "label": label, "value": last[field], "mark": "fact", "sources": [f"oval{i}" for i in has], "asOf": last["season"],
                "series": [{"label": "Season, by the year it began", "points": [[int(rows[i]["season"][:4]), rows[i][field]] for i in has]}], **note}

    return [run("oval-entries", "Entries in a season", "recordedEntries",
                note="Rounded, and one person counts each time they come in. The 2024/25 report repeats some figures of the year before."),
            run("oval-skating", "Public skating admissions", "skatingAdmissions"),
            run("oval-running", "Public running admissions", "runningAdmissions")]


def source(name, doc, licence, made=None):
    return {"name": name, "url": doc["source"], "licence": licence, "read": doc["read"], "made": made}


CITY = "Open Government Licence - City of Calgary"


def main():
    traffic, volumes, foot, licences, oval, manual = map(record, ("caltracs", "traffic_volumes", "bike_foot_counts", "business_licences", "oval_reports", "counts_manual"))
    spots = [{"id": f"junction-{j['id']}", "kind": "junction-count", "name": words(j["name"]), "at": j["at"], "findings": [junction_day(s) for s in sorted(j["studies"], key=lambda s: s["date"], reverse=True)]}
             for j in traffic["junctions"]]
    stretches = defaultdict(list)
    for road in traffic["roads"]:
        stretches[road_name(road["name"])].append(road)
    for name, roads in stretches.items():
        if days := road_findings(roads):
            at = [round(sum(r["at"][i] for r in roads) / len(roads), 6) for i in (0, 1)]
            spots.append({"id": f"road-{min(r['id'] for r in roads)}", "kind": "road-count", "name": name, "at": at, "findings": days})
    places = defaultdict(list)
    for r in foot["rows"]:
        places[r["count_location"]].append(r)
    for name, rows in places.items():
        at = [float(rows[0]["location"][k]) for k in ("latitude", "longitude")]
        near = next((s for s in spots if s["kind"] == "junction-count" and metres(s["at"], at) < SAME_PLACE_M), None)
        if near:
            near["findings"] += foot_findings(rows)
        else:
            spots.append({"id": f"foot-{rows[0]['node']}", "kind": "foot-count", "name": name, "at": at, "findings": foot_findings(rows)})
    spots += volume_spots(volumes["rows"], {k: v for k, v in manual["roads"].items() if k != "why"})

    by_building = defaultdict(list)
    for r in licences["rows"]:
        by_building[manual["addresses"].get(address := re.sub(r"^#\S+ ", "", r["address"]))].append(r)
        if address not in manual["addresses"] and address not in manual["addresses"]["notes"]:
            print(f"NOTE: counts_manual.json does not have the address {address}: its licences count for the campus only")
    found = {b: licence_findings(rows, licences["read"]) for b, rows in by_building.items() if b}
    found["campus"] = [licence_findings(licences["rows"], licences["read"])[0], openings(licences["rows"], licences["read"])]
    found["OO"] = found.get("OO", []) + oval_findings(oval["rows"])
    sources = {
        "caltracs": source("City of Calgary, traffic count studies (CalTRACS)", traffic, traffic["licence"], "Each study has its own day"),
        "volumes": source("City of Calgary, Traffic Volumes", volumes, CITY, f"Yearly, {min(r['year'] for r in volumes['rows'])} to {max(r['year'] for r in volumes['rows'])} without 2020 and 2021"),
        "bikefoot": source("City of Calgary, Bicycle and Pedestrian Counts", foot, CITY, "2013 to 2016"),
        "licences": source("City of Calgary, Business Licences", licences, CITY, "Updated daily"),
        **{f"oval{i}": source(f"Olympic Oval annual report {r['season']}", {**oval, "source": r["url"]}, None, r["season"]) for i, r in enumerate(oval["rows"])},
    }
    methods = {
        "sum": {"formula": "The City's quarter-hour counts added up, over every leg of a junction, or both ways on a road.",
                "check": CHECK.format(*city_check(traffic["roads"])),
                "wrongIf": "The City left out a leg or an hour, or wrote 0 for something it did not count."},
        "opening": {"formula": "The day the City first issued each licence that is current today.", "check": None,
                    "wrongIf": "A shop changed owner or moved, which can give it a new licence, or closed, as the City lists current ones only."},
    }
    findings.write("counts", "Counts", sources, methods, found, spots)


CHECK = "The road counts of one 24-hour stretch, added the same way: {} of {} equal the total the City's page lists. It lists none for junctions."


def city_check(roads):
    """How many one-day road studies add up to the City's own total, and how many there are."""
    ones = [(s["cityTotal"], days[0][1]) for r in roads for s in r["studies"] if len(days := full_days(s)) == 1 and sum(d["quarters"] for d in s["days"].values()) == FULL_DAY]
    return sum(a == b for a, b in ones), len(ones)


if __name__ == "__main__":
    main()
