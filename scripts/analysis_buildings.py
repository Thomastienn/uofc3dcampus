"""Growth and access hours, for build_analysis.py: floor area and seats by the decade a building was finished, how old each floor
plan is, and which study places stand in buildings open late or at weekends.
"""
import re
from collections import Counter, defaultdict

from analysis_data import finding, minute, read

YEAR = re.compile(r"\b(?:19|20)\d\d\b")
# the two lists' names for days: "M-" is Monday to the day before the next one named, R is Thursday
NAMED = {"M-F": range(5), "Mon-Fri": range(5), "M-R": range(4), "M-": range(4), "Tu-": range(1, 4), "Fri-Mon": (4, 5, 6, 0), "Fri": (4,), "F": (4,),
         "Saturday/Sunday": (5, 6), "Sat/Sun": (5, 6), "Sat": (5,), "Sun": (6,)}
SPAN = re.compile(rf"\b({'|'.join(NAMED)})(?:/Stat Holidays)?[,\s]+(?:(\d\d:?\d\d)\s*-\s*(\d\d:?\d\d)|Secured)")
TIMES = {"weekday-late": ("9:30 pm on a Monday", 0, 21 * 60 + 30), "saturday": ("2 pm on a Saturday", 5, 14 * 60), "sunday": ("2 pm on a Sunday", 6, 14 * 60),
         "sunday-late": ("9:30 pm on a Sunday", 6, 21 * 60 + 30)}


def year_built(code, dates, name):
    """The year a building was first finished, by the rule of viewer/src/campus/modes/mapModes.ts yearBuilt: not a renewal, a
    part since demolished, or another block's."""
    gone = [re.split(" demolition", d, flags=re.I)[0] for d in dates if re.search(" demolition", d, re.I)]
    left = [d for d in dates if not any(d.startswith(g) for g in gone)]
    blocks = [(d, re.findall(r"\b[A-Z]\b", m[1])) for d in left if (m := re.search(r"\bBlocks? ([A-Z]\b.*?):", d))]
    own = [d for d, letters in blocks if code[-1] in letters] if blocks else left
    named = [d for d in own if ":" in d and d.split(":")[0].lower() in name.lower()]
    return next((int(m[0]) for d in named or own if (m := YEAR.search(d))), None)


def growth(rooms, seats):
    """Findings of each building (its plan's year) and the campus's (area and seats by decade)."""
    info = read("building_info.json")["buildings"]
    area, out, by = Counter(), defaultdict(list), defaultdict(Counter)
    for r in rooms:
        area[r["building"]] += r["area"]
    undated = []
    for b in read("campus.json")["buildings"]:
        code = b["id"]
        if code not in area:
            continue
        dates = ((info.get(code) or {}).get("completion") or {}).get("dates") or []
        built = year_built(code, dates, b["names"][0])
        drawn = read(b["file"])["source"]["creationDate"][:4]
        out[code].append(finding("plan-made", "Floor plan made", drawn, "fact", ["plans"], note="The day its file was made. The building may have been surveyed earlier."))
        if built:
            by["area"][built // 10 * 10] += area[code]
            by["seats"][built // 10 * 10] += seats[code]
        else:
            undated.append(code)
    note = f"Buildings standing today with a floor plan. No year is known for {', '.join(sorted(undated))}."
    for key, label, unit, method in (("area", "Floor area", "m²", "growth-area"), ("seats", "Classroom seats", "seats", "growth-seats")):
        total = sum(by[key].values())
        top = max(by[key], key=lambda d: by[key][d])
        out["campus"].append(finding(f"{key}-by-decade", f"{label} by the decade its building was finished", f"{100 * by[key][top] / total:.0f}% from the {top}s", "guess",
                                     ["plans", "buildings"] + ["classrooms"] * (key == "seats"), method=method, note=note,
                                     series=[{"label": "By decade", "unit": unit, "points": [[d, round(v)] for d, v in sorted(by[key].items())]}]))
    made = Counter(f[0]["value"] for c, f in out.items() if c != "campus")
    out["campus"].append(finding("plans-made", "Floor plans by the year they were made", ", ".join(f"{y}: {n}" for y, n in sorted(made.items())), "fact", ["plans"]))
    return out


def week(text):
    """{weekday, 0 Monday: (open, close), or None when secured} of hours in words; a day they do not name is not there."""
    out = {}
    for name, start, end in SPAN.findall(text):
        span = (minute(start), minute(end)) if start else None
        for d in NAMED[name]:
            # a line for the inner and one for the outer doors: one way in is enough, so the longer
            out[d] = max(filter(None, (out.get(d), span)), key=lambda s: s[1] - s[0], default=None)
    return out


def building_open(rows, day, at):
    """Whether Campus Security's list has a door of the building open; None where it does not say."""
    weeks = [week(f"{r['regular']} {r['weekend']}") for r in rows]
    if not weeks or any(day not in w for w in weeks):
        return None
    return any(w[day] and w[day][0] <= at < w[day][1] for w in weeks)


def place_open(place, rows, day, at):
    """Whether a study place is open by its own hours; the one or two with none go by their building's."""
    own = (place.get("attrs") or {}).get("BLDG_HRS")
    if not own:
        return bool(building_open(rows, day, at))
    span = week(own).get(day)
    return bool(span) and span[0] <= at < span[1]


def access(codes):
    """(findings of each building with study places and the campus's, how the two lists of hours compare)"""
    info = read("building_info.json")["buildings"]
    places = defaultdict(list)
    for p in read("places.json")["places"]:
        if p["kind"] == "study" and p["b"] in codes:
            places[p["b"]].append(p)
    out, total, clash = defaultdict(list), Counter(), set()
    for b, here in sorted(places.items()):
        rows = (info.get(b) or {}).get("hours") or []
        out[b].append(finding("study-places", "Study places", len(here), "fact", ["study"]))
        for key, (say, day, at) in TIMES.items():
            on = [p["id"] for p in here if place_open(p, rows, day, at)]
            total[key] += len(on)
            shut = on and building_open(rows, day, at) is False
            clash |= set(on) if shut else set()
            out[b].append(finding(f"study-{key}", f"Study places open at {say}", len(on), "signal", ["study", "hours"], method="open",
                                  **({"note": "Campus Security lists the building as closed then."} if shut else {})))
    n = sum(map(len, places.values()))
    out["campus"] = [finding("study-places", "Study places", n, "fact", ["study"])]
    for key, (say, _, _) in TIMES.items():
        where = [b for b in places if next(f for f in out[b] if f["key"] == f"study-{key}")["value"]]
        out["campus"].append(finding(f"study-{key}", f"Study places open at {say}", f"{total[key]} of {n}", "signal", ["study", "hours"], method="open", note=f"In {', '.join(where)}."))
    return out, f"Campus Security's list of building hours has the building open at those times for all but {len(clash)} of the {n} places."


def year_check():
    """How many buildings OpenStreetMap gives a start date, and for how many our year is the same: (dated, same)."""
    info, outlines = read("building_info.json")["buildings"], read("osm.json")["buildings"]
    start = {e["osm"]: e["tags"]["start_date"][:4] for e in read("osm_all.json")["elements"] if "start_date" in e.get("tags", {})}
    names = {b["id"]: b["names"][0] for b in read("campus.json")["buildings"]}
    # osm.json writes "way/4976776" where osm_all.json writes "w4976776"
    ids = {b: re.sub(r"^(\w)\w*/", r"\1", o["osm"]) for b, o in outlines.items()}
    dated = [b for b in ids if ids[b] in start and b in info and b in names]
    return len(dated), sum(year_built(b, (info[b].get("completion") or {}).get("dates") or [], names[b]) == int(start[ids[b]]) for b in dated)
