"""How green and how hard-surfaced the campus was, year by year -> data/findings/land.json, on the place "campus".

Usage: python3 scripts/build_land.py   (offline, from data/records/landsat_greenness.json and city_impervious.json)

- Greenness: a year is the median of its clear summer pictures. Older sensors are first shifted to read like Landsat 8 and 9, by the
  mean gap between two sensors in the summers both saw the same area. A summer with no clear picture has no point.
- Trends are Theil-Sen slopes (the median of all slopes between two years) with their 95% interval.
- Hard surface: the survey's areas over the area of campus. The 2014 survey is left out: most roads are missing from it.
"""

import json
import statistics as st

from scipy.stats import theilslopes

import findings

NEWEST = int(json.loads((findings.DATA / "records" / "landsat_greenness.json").read_text())["pictures"][-1]["date"][:4])
YEARS = range(1984, NEWEST + 1)
CLEAR = 0.9  # share of an area's pixels a picture needs for its value to count there
FIRST, LAST = (1984, 1993), (NEWEST - 9, NEWEST)
SHARES = {"buildings": "Under buildings", "paving": "Paved lots, plazas and concrete", "roads": "Under roads", "paths": "Paths, sidewalks and curbs"}


def by_sensor(pictures, area):
    """{(year, sensor): [NDVI of each picture clear over the area]}."""
    out = {}
    for p in pictures:
        _, clear, ndvi = p["areas"][area]
        if clear >= CLEAR:
            out.setdefault((int(p["date"][:4]), p["sensor"]), []).append(ndvi)
    return out


def shifts(seen):
    """What to add to each sensor's NDVI so that it reads like Landsat 8 and 9."""
    gap = lambda a, b: st.mean(st.median(seen[y, b]) - st.median(seen[y, a]) for y in YEARS if (y, a) in seen and (y, b) in seen)  # noqa: E731
    etm = gap("ETM", "OLI")
    return {"OLI": 0, "ETM": etm, "TM": etm + gap("TM", "ETM")}


def yearly(seen, add):
    """{year: median NDVI of its pictures, each shifted by its sensor's add}."""
    years = {}
    for (y, sensor), values in seen.items():
        years.setdefault(y, []).extend(v + add[sensor] for v in values)
    return {y: st.median(v) for y, v in sorted(years.items())}


def only(seen, sensor):
    return {y: st.median(v) for (y, s), v in sorted(seen.items()) if s == sensor}


def trend(years):
    """(NDVI per ten years, low, high) of {year: NDVI}."""
    t = theilslopes(list(years.values()), list(years), 0.95)
    return tuple(10 * float(v) for v in (t.slope, t.low_slope, t.high_slope))


def mean(years, span):
    return st.mean(v for y, v in years.items() if span[0] <= y <= span[1])


def change(years):
    """Percent from the first ten years to the last ten."""
    return 100 * (mean(years, LAST) / mean(years, FIRST) - 1)


def words(t):
    return "{:+.3f} per ten years (95% interval {:+.3f} to {:+.3f})".format(*t)


def runs(gaps):
    return ", ".join(map(str, gaps[:-1])) + f" and {gaps[-1]}" if len(gaps) > 1 else str(gaps[0])


def greenness(doc):
    """(findings, methods) from the Landsat record."""
    areas = [a for a in doc["pictures"][0]["areas"] if a != "nose hill"]
    seen = {a: by_sensor(doc["pictures"], a) for a in [*areas, "nose hill"]}
    year = {a: yearly(s, shifts(s)) for a, s in seen.items()}
    campus, hill = year["campus"], year["nose hill"]
    recent = trend(only(seen["campus"], "OLI"))
    apart = [t for a in areas if a != "campus" and not (t := trend(only(seen[a], "OLI")))[1] < 0 < t[2]]
    if not recent[1] < 0 < recent[2] or [t[2] < 0 for t in apart] != [True]:
        raise SystemExit("the trends since 2013 changed: reword greenness-since-2013 and its method")
    gaps = [y for y in YEARS if y not in campus]
    single = [y for y in campus if sum(len(v) for (k, _), v in seen["campus"].items() if k == y) == 1]
    others = [change(year[a]) for a in areas if a != "campus"]
    count = sum(map(len, seen["campus"].values()))
    ground = ("Campus here is the City land parcels its buildings stand on today, 1.0 km2, the same ground in every year; "
              "University District, the children's hospital and the Research Park are outside it. ")
    methods = {
        "ndvi": {
            "formula": f"{ground}Greenness is NDVI, (near infrared - red) / (near infrared + red): near 0 for pavement, near 0.8 for dense leaves. "
                       f"It is averaged over the campus in {count} clear Landsat pictures of July and August, and a year is the median of its pictures. "
                       "Older satellites are shifted to read like Landsat 8 and 9, by the mean gap in summers both saw.",
            "check": f"A box of grassland on Nose Hill in the same pictures did not lose green: {words(trend(hill))}, against {words(trend(campus))} "
                     f"for campus. Landsat 4 and 5 alone, with no shift, give {words(trend(only(seen['campus'], 'TM')))} for campus, 1984 to 2011.",
            "wrongIf": f"The years {runs(single)} rest on one picture each. Mowing, watering and dry spells change a summer's value. A pixel is 30 m, so it "
                       "mixes grass, trees, roofs and pavement: this is not an area of green. The Nose Hill box was drawn by hand."},
        "decades": {
            "formula": f"Mean of the yearly values {LAST[0]} to {LAST[1]} over the mean of {FIRST[0]} to {FIRST[1]}, less one.",
            "check": f"Nose Hill, same pictures and years: {change(hill):+.0f}%. Five other ways to draw the campus, among them the City's community "
                     f"district and a line moved 200 m either way, give {max(others):.0f}% to {min(others):.0f}%.",
            "wrongIf": "Nose Hill reads low in 1984 and 1985, so its own rise is less sure than the campus fall. It shows that the pictures did not all "
                       "get less green; it does not show why the campus did."},
        "recent": {
            "formula": f"Slope of the yearly values from Landsat 8 and 9 alone, {len(only(seen['campus'], 'OLI'))} summers from 2013: the median of all slopes "
                       "between two years.",
            "check": f"{words(recent)}. The interval holds zero, so neither a loss nor a gain is proven. Drawing the campus in five other ways gives the "
                     f"same answer in {len(areas) - 1 - len(apart)}; the one that takes in part of University District shows a loss "
                     f"({words(apart[0])}).",
            "wrongIf": "These summers are few, so a small real change would not show."},
    }
    last = max(campus)
    points = lambda ys: [[y, round(v, 3)] for y, v in ys.items()]  # noqa: E731
    found = [
        {"key": "summer-greenness", "label": "Summer greenness", "value": round(campus[last], 2), "unit": "NDVI", "mark": "signal",
         "sources": ["landsat", "parcels", "osm"], "asOf": str(last), "method": "ndvi",
         "note": f"From satellite pictures: near 0 is pavement, near 0.8 dense leaves. {runs(gaps)} had no clear summer picture.",
         "series": [{"label": "Campus", "unit": "NDVI", "points": points(campus)},
                    {"label": "Nose Hill, for comparison", "unit": "NDVI", "points": points(hill)}]},
        {"key": "greenness-change", "label": f"Greenness, last ten years against {FIRST[0]} to {FIRST[1]}", "value": round(change(campus)), "unit": "%", "mark": "signal",
         "sources": ["landsat", "parcels", "osm"], "asOf": f"{FIRST[0]}-{FIRST[1]} to {LAST[0]}-{LAST[1]}", "method": "decades",
         "note": "The pictures show that the campus got less green, not why."},
        {"key": "greenness-since-2013", "label": "Greenness since 2013", "value": "No change proven", "mark": "signal",
         "sources": ["landsat", "parcels", "osm"], "asOf": f"2013 to {last}", "method": "recent"}]
    return found, methods


def hard_surface(doc):
    """(findings, methods) from the City's surveys."""
    share = lambda y, k, a="campus": round(100 * doc["surveys"][y]["totals"][a][k] / doc["areaM2"][a], 1)  # noqa: E731
    years = [y for y in doc["surveys"] if y != "2014"]
    first, last = years[0], years[-1]
    pct = lambda m2: f"{100 * m2 / doc['areaM2']['campus']:.1f}%"  # noqa: E731
    others = [a for a in doc["areaM2"] if a != "campus"]
    low, high = (f(share(last, "all", a) for a in others) for f in (min, max))
    noise, roads = max(doc["redrawn"][1:], key=lambda r: r["stoppedM2"]), doc["roads2014"]
    methods = {"hard": {
        "formula": "Area the City's survey draws as hard, over the area of the campus parcels, the same ground in every year. Hard is everything in the "
                   "survey: buildings, paved lots, concrete, roads, paths, sidewalks and gravel. The survey splits concrete pads and playgrounds from "
                   "paving in 2018; they are counted as paving throughout.",
        "check": f"OpenStreetMap's building outlines cover {pct(doc['osmBuildingsM2'])} of the same ground, against {share(last, 'buildings')}% in the {last} "
                 f"survey. Five other ways to draw the campus give {low}% to {high}% hard in {last}. The total was not checked against another source.",
        "wrongIf": f"Each survey redraws edges: from {noise['from']} to {noise['to']}, {pct(noise['stoppedM2'])} of campus stopped being drawn as hard and "
                   f"{pct(noise['startedM2'])} started, so a change of a point or less means little. The 1995 survey uses mapping from 1995 to 1998, and may "
                   f"have missed small things. The 2014 survey is left out: it lacks {pct(roads['notDrawnIn2014M2'])} of campus that is road in both 2010 and 2016."}}
    base = {"unit": "%", "mark": "signal", "sources": ["impervious", "parcels", "osm"], "asOf": last, "method": "hard"}
    series = lambda k: [{"unit": "%", "points": [[int(y), share(y, k)] for y in years]}]  # noqa: E731
    found = [{"key": "hard-surface", "label": "Campus under hard surface", "value": share(last, "all"), **base,
              "note": f"Buildings, pavement, roads, paths and gravel. It rose from {first} to {years[1]} and has been about level since.", "series": series("all")}]
    found += [{"key": f"hard-{k}", "label": label, "value": share(last, k), **base, "series": series(k)} for k, label in SHARES.items()]
    return found, methods


def main():
    landsat, city, parcels = (json.loads((findings.DATA / "records" / f"{n}.json").read_text())
                              for n in ("landsat_greenness", "city_impervious", "campus_parcels"))
    osm = json.loads((findings.DATA / "osm_all.json").read_text())["fetched"]
    green, m1 = greenness(landsat)
    hard, m2 = hard_surface(city)
    surveys = [y for y in city["surveys"] if y != "2014"]
    sources = {
        "landsat": {"name": "Landsat satellites (USGS and NASA), read from Microsoft Planetary Computer", "url": landsat["source"],
                    "licence": landsat["licence"], "read": landsat["read"], "made": f"{landsat['pictures'][0]['date']} to {landsat['pictures'][-1]['date']}"},
        "impervious": {"name": city["name"], "url": city["surveys"][surveys[-1]]["source"], "licence": city["licence"],
                       "read": max(s["read"] for s in city["surveys"].values()), "made": f"{', '.join(surveys[:-1])} and {surveys[-1]}"},
        "parcels": {"name": parcels["name"], "url": parcels["source"], "licence": parcels["licence"], "read": parcels["read"],
                    "made": parcels["parcels"][0]["roll_year"]},
        "osm": {"name": "OpenStreetMap contributors", "url": "https://www.openstreetmap.org/way/4814074", "licence": "ODbL", "read": osm, "made": None}}
    (findings.DATA / "findings").mkdir(exist_ok=True)
    findings.write("land", "Green and hard ground", sources, {**m1, **m2}, {"campus": green + hard})


if __name__ == "__main__":
    main()
