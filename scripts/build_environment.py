#!/usr/bin/env python3
"""The campus card's lines on weather, air, the power plant, tree cover and recorded species.

Usage: python3 scripts/build_environment.py
  data/records/{climate,air_and_rain,power_plant,environment_manual,tree_cover,wildlife}.json
  -> data/findings/{climate-and-air,power,canopy,wildlife}.json
"""

import calendar
from collections import Counter, defaultdict
from statistics import correlation

import findings
from build_people_and_money import READ, fact, run
from yearly import load

CAMPUS, AIRPORT = ("3036652",), ("3031093", "3031092")
CITY = "Open Government Licence - City of Calgary"
MONTHS = calendar.month_name
THIS_YEAR = int(load("air_and_rain")["read"][:4])  # not over yet, so it has no yearly mean
# the records carry only the scientific name
COMMON = {"Pica hudsonia": "black-billed magpie", "Poecile atricapillus": "black-capped chickadee", "Passer domesticus": "house sparrow",
          "Columba livia": "rock pigeon", "Corvus brachyrhynchos": "American crow", "Lepus townsendii": "white-tailed jackrabbit",
          "Sciurus carolinensis": "eastern grey squirrel", "Coccinella septempunctata": "seven-spot ladybird", "Boisea trivittata": "boxelder bug",
          "Apis mellifera": "honey bee", "Acer negundo": "Manitoba maple", "Cornus sericea": "red osier dogwood", "Sonchus arvensis": "field sow thistle",
          "Maianthemum stellatum": "star-flowered false Solomon's seal", "Populus tremuloides": "trembling aspen"}


def source(name, url, licence, made, read=READ):
    return {"name": name, "url": url, "licence": licence, "read": read, "made": made}


def weather(rows, stations):
    """{what: {year: value}}: means and sums only for years with all twelve months, extremes too, so no year is judged on part of it."""
    years = defaultdict(dict)
    for r in rows:
        if r[0] in stations:
            y, old = years[r[1]], years[r[1]].get(r[2])
            # both airport stations wrote part of 2012: the month with fewer days missing
            if old is None or (r[3] is not None and (old[3] is None or (r[4] or 0) < (old[4] or 0))):
                y[r[2]] = r
    out = defaultdict(dict)
    for y, months in sorted(years.items()):
        col = lambda i, months=months: [r[i] for r in months.values() if r[i] is not None]  # noqa: E731
        days = {m: calendar.monthrange(y, m)[1] for m in months}
        if len(col(3)) == 12:
            out["mean"][y] = round(sum(r[3] * days[m] for m, r in months.items()) / sum(days.values()), 1)
        for name, i, how in (("high", 5, max), ("low", 6, min), ("snow", 7, sum), ("wet", 9, sum)):
            if len(col(i)) == 12:
                out[name][y] = round(how(col(i)), 1)
    return out


def climate(doc, air):
    here, there = weather(doc["rows"], CAMPUS), weather(doc["rows"], AIRPORT)
    where = "A line of its own for each station. The campus station closed in 1990."
    # newest value from the airport, both stations as runs
    line = lambda key, label, what, unit: fact(key, label, there[what], "airport", unit, where, [run(here[what], "On campus"), run(there[what], "Airport")]) | {"sources": ["airport", "campus-station"]}  # noqa: E731
    out = [
        line("mean-temperature", "Mean temperature of the year", "mean", "°C"),
        line("hottest-day", "Hottest day of the year", "high", "°C"),
        line("coldest-day", "Coldest day of the year", "low", "°C"),
        line("snow", "Snow in the year", "snow", "cm") if there["snow"] else None,
        line("rain-and-snow", "Rain and melted snow in the year", "wet", "mm"),
        {"key": "weather-station-place", "label": "Where the campus weather station stood", "value": "Somewhere on or beside the main campus", "mark": "guess",
         "method": "station-place", "sources": ["campus-station", "factbook"], "asOf": "1964 to 1990"},
    ]
    old, live = air["northwest"]["rows"], air["varsity"]["rows"]
    for key, label, then, now, scale, unit in (("nitrogen-dioxide", "Nitrogen dioxide in the air", "Nitrogen Dioxide", "Nitrogen Dioxide", 1000, "ppb"),
                                               ("ozone", "Ozone in the air", "Ozone", "Ozone", 1000, "ppb"),
                                               ("fine-dust", "Fine dust and smoke in the air (PM2.5)", "PM2.5 Mass", "Fine Particulate Matter", 1, "µg/m³")):
        nw = {int(r[2]): round(float(r[3]) * scale, 1) for r in old if r[0] == then and int(r[5]) >= 300 and int(r[2]) < 2017}
        va = {r[1]: round(r[2] * scale, 1) for r in live if r[0] == now and r[3] >= 7000 and r[1] < THIS_YEAR}
        runs = [r for r in (run(nw, "Calgary Northwest"), run(va, "Calgary Varsity")) if r.get("points")]
        out.append(fact(key, label, va or nw, "air-now", unit, "Two City stations by the campus, half a kilometre apart, so two lines. Only years with most days read. 2017 is left out: the way of measuring changed.", runs) | {"sources": ["air-then", "air-now"]})
    # half a season says nothing of the year
    rain = {int(r["year"]): float(r["sum_rainfall"]) for r in air["rain"]["rows"] if r["min_timestamp"][5:7] <= "05" and r["max_timestamp"][5:7] >= "09"}
    out.append(fact("summer-rain", "Rain from May to September", {y: round(v, 1) for y, v in sorted(rain.items())}, "rain", "mm",
                    "The City's gauge at 3740 32 Avenue NW. Years it did not run the whole season are left out."))
    shared = [abs(here["mean"][y] - there["mean"][y]) for y in here["mean"] if y in there["mean"]]
    newest = max(r[1] for r in doc["rows"])
    findings.write("climate-and-air", "Weather and air", {
        "campus-station": source("Environment Canada, station University of Calgary", doc["source"].format("3036652", 1989), None, "1964 to 1990", doc["read"]),
        "airport": source("Environment Canada, Calgary International Airport", doc["source"].format("3031092", newest), None, f"1960 to {newest}", doc["read"]),
        "factbook": source("University of Calgary Fact Book 1997-98, space by building", load("factbook")["editions"]["1997-98"], "May be reproduced with acknowledgment", "1997-98"),
        "air-then": source("City of Calgary, historical air quality", air["northwest"]["source"], CITY, "1982 to 2018"),
        "air-now": source("City of Calgary, air quality", air["varsity"]["source"], CITY, "2021 to now", air["read"]),
        "rain": source("City of Calgary, rain gauges", air["rain"]["source"], CITY, f"1988 to {air['rain']['rows'][-1]['year']}", air["read"]),
    }, {"station-place": {
        "formula": "Environment Canada names the station for the university and gives its place to two decimals (51.08, -114.13), about 1 km. The Fact Book lists a Meteorological Station among the campus buildings.",
        "check": f"Its yearly mean and the airport's differ by {max(shared):.1f} °C at most over {len(shared)} shared years, so it stood in Calgary; that does not prove the campus.",
        "wrongIf": "the station the Fact Book lists is not the one Environment Canada read"}},
        {"campus": [f for f in out if f]})


def power(doc, hand):
    made = {r[0]: round(r[1]) for r in doc["electricity"] if r[2] >= 8700}
    idle = {r[0]: r[3] for r in doc["electricity"]}
    gas = {int(r["Reference Year"]): r for r in doc["greenhouseGas"]}
    total = {y: round(float(next(v for k, v in r.items() if k.startswith("Total Emissions")))) for y, r in sorted(gas.items())}
    nox = {int(y): v for y, name, _, v in doc["airPollutants"] if name.startswith("Nitrogen oxides")}
    both = [y for y in made if y in total]
    r = correlation([made[y] for y in both], [total[y] for y in both])
    by_hand = lambda k: dict(hand[k]["rows"])  # noqa: E731
    fiscal = "Years run April to March and are shown by the year they start."
    findings.write("power", "Power, gas and water", {
        "aeso": source("Alberta Electric System Operator, hourly metered volumes", doc["sources"]["electricity"], None, "2011 to July 2025"),
        "ghgrp": source("Government of Canada, Greenhouse Gas Reporting Program", doc["sources"]["gas"], "Open Government Licence - Canada", f"{min(gas)} to {max(gas)}", doc["read"]),
        "npri": source("Government of Canada, National Pollutant Release Inventory", doc["sources"]["pollutants"], "Open Government Licence - Canada", f"to {max(nox)}", doc["read"]),
        "inventory": source("University of Calgary greenhouse gas inventory 2024/25", "https://www.ucalgary.ca/sites/default/files/teams/693/UCalgary%202024%202025%20GHG%20Inventory%20Exec%20Sum%20-%202Feb2026.pdf", None, "2024/25"),
        "report": source("University of Calgary sustainability report 2024", "https://www.ucalgary.ca/sites/default/files/teams/138/24-OPV-458250-Sustainability%20progress%20report-final.pdf", None, "2023-24"),
    }, {"uoc1": {
        "formula": "Hours of the unit the grid operator calls UOC1, added up by year. The operator does not say who owns it: we take it for the campus plant's generator from its name.",
        "check": f"Its yearly output and the plant's own yearly greenhouse gas report rise and fall together only loosely: correlation {r:.2f} over {len(both)} years. The plant also burns gas for heat.",
        "wrongIf": "UOC1 is another unit with a like name"}}, {"campus": [
            fact("electricity-made", "Electricity the campus plant made", made, "aeso", "MWh", f"Whole years only. In {max(idle, key=idle.get)} it stood still for {max(idle.values()):,} hours.") | {"mark": "guess", "method": "uoc1"},
            fact("plant-greenhouse-gas", "Greenhouse gas from the campus plant", total, "ghgrp", "t CO₂e", "It heats and cools buildings as well as making electricity."),
            fact("plant-nitrogen-oxides", "Nitrogen oxides from the campus plant", dict(sorted(nox.items())), "npri", "t", "As the plant reports them, mostly worked out and not measured."),
            fact("building-emissions", "Greenhouse gas from main campus buildings", by_hand("mainCampusBuildingEmissions"), "inventory", "t CO₂e", f"Heat and electricity. {fiscal}"),
            fact("university-emissions", "Greenhouse gas, whole university", by_hand("wholeUniversityEmissions"), "inventory", "t CO₂e", f"The two years the summary prints. {fiscal}"),
            fact("drinking-water", "Drinking water used, whole university", by_hand("drinkingWater"), "report", "m³", f"The report stars 2020 to 2022, when many worked from home. {fiscal}"),
        ]})


def canopy(doc):
    rows = doc["rows"]
    findings.write("canopy", "Tree cover", {str(r["year"]): source(f"City of Calgary, tree canopy {r['year']}", r["source"], CITY, str(r["year"]), doc["read"]) for r in rows}, {"overlay": {
        "formula": f"The City's tree outlines cut to the main campus and its edge roads ({rows[0]['boxHectares']:.0f} ha), over that area.", "check": None,
        "wrongIf": "the City drew the outlines in another way from one survey to the next, which it did: a point or so of change may be method, not trees"}},
        {"campus": [{"key": "tree-cover", "label": "Ground under trees", "value": rows[-1]["treeCoverPercent"], "unit": "%", "mark": "guess", "method": "overlay",
                     "sources": [str(r["year"]) for r in rows], "asOf": str(rows[-1]["year"]), "note": "The surveys were not made the same way, so small steps between them say little.",
                     "series": [run({r["year"]: r["treeCoverPercent"] for r in rows})]}]})


def wildlife(doc):
    kinds, years, months, new = doc["species"], Counter(), Counter(), Counter()
    for s in kinds:
        years.update({int(y): n for y, n in s["years"].items()})
        months.update({int(m): n for m, n in s["months"].items() if m})
        new[int(min(s["years"]))] += 1
    top = lambda group: ", ".join(f"{COMMON.get(s['species'], s['species'])} ({s['records']:,})" for s in [s for s in kinds if group(s)][:5])  # noqa: E731
    look = "Shows who looked and wrote it down, not how many live here."
    since = lambda c: {y: c[y] for y in range(1984, THIS_YEAR)}  # noqa: E731
    signal = lambda key, label, value, **more: {"key": key, "label": label, "value": value, "mark": "signal", "sources": ["gbif"], **more}  # noqa: E731
    findings.write("wildlife", "Plants and animals", {"gbif": source("GBIF occurrence records (eBird, iNaturalist, museums and others)", doc["source"], "CC0, CC BY and CC BY-NC, by record", f"{min(years)} to {max(years)}", doc["read"])}, {}, {"campus": [
        signal("species", "Species recorded on campus", len(kinds), note=f"From {sum(years.values()):,} records. {look}"),
        signal("most-recorded-birds", "Birds recorded most", top(lambda s: s["class"] == "Aves"), note=look),
        signal("most-recorded-animals", "Other animals recorded most", top(lambda s: s["kingdom"] == "Animalia" and s["class"] != "Aves"), note=look),
        signal("most-recorded-plants", "Plants recorded most", top(lambda s: s["kingdom"] == "Plantae"), note=look),
        signal("records-by-year", "Records in a year", list(since(years).values())[-1], asOf=str(list(since(years))[-1]), series=[run(since(years))], note=look),
        signal("records-by-month", "Months with most records", ", ".join(f"{MONTHS[m]} ({n:,})" for m, n in months.most_common(3)), note=f"Fewest in {MONTHS[min(months, key=months.get)]}. {look}"),
        signal("new-species-by-year", "Species recorded here for the first time", list(since(new).values())[-1], asOf=str(list(since(new))[-1]), series=[run(since(new))],
               note="First written down, not newly arrived: a busy year of watching finds more."),
    ]})


if __name__ == "__main__":
    climate(load("climate"), load("air_and_rain"))
    power(load("power_plant"), load("environment_manual"))
    canopy(load("tree_cover"))
    wildlife(load("wildlife"))
