#!/usr/bin/env python3
"""Weather, air, rain, the power plant, tree cover and recorded species on and beside the main campus, year by year.

Usage: python3 scripts/fetch_environment.py   (needs shapely; one request a second at most, kept in local/years/env/)
  -> data/records/{climate,air_and_rain,power_plant,tree_cover,wildlife}.json

power_plant.json holds yearly totals only. Two sources have ended, and what they gave is kept from the record as it is: the plant's
electricity (the grid operator's hourly file stops in July 2025) and the air at Calgary Northwest (to 2018).
wildlife.json holds species counts: no observers, no places, no dates finer than a month.
"""

import csv
import io
import json
import math
from collections import Counter, defaultdict
from datetime import date
from itertools import count
from urllib.parse import urlencode

from fetch_nserc import decode
from fetch_osm import on_main
from osint_web import city_sets
from yearly import day, get, load, record

WEATHER = "https://dd.weather.gc.ca/today/climate/observations/monthly/csv/AB/climate_monthly_AB_{}_{}_P1M.csv"
STATIONS = {"3036652": range(1964, 1991), "3031093": range(1960, 2013), "3031092": range(2012, date.today().year)}
CITY = "https://data.calgary.ca/resource/{}.json?"
GAS = "https://data-donnees.az.ec.gc.ca"
CANOPY = {2012: "8efa-as6u", 2015: "ainq-wn9v", 2017: "immi-c5nn", 2020: "eymx-4za9", 2022: "mn2n-4z98"}
GBIF = "https://api.gbif.org/v1/occurrence/search"
BOX = (-114.145, 51.072, -114.118, 51.085)
LON0, LAT0 = -114.13, 51.078


def rows(text):
    return list(csv.DictReader(io.StringIO(text.lstrip("\ufeff"))))


def climate():
    out = []
    for station, years in STATIONS.items():
        for y in years:
            body = get(WEATHER.format(station, y), f"env/climate_monthly/climate_monthly_AB_{station}_{y}_P1M.csv")
            for r in rows(body.decode("latin-1")):
                num = lambda c, r=r: None if r[c] in ("", "NA") else float(r[c])  # noqa: E731
                out.append([station, y, int(r["Month"]), num("Tm"), num("DwTm"), num("Tx"), num("Tn"), num("S"), num("DwS"), num("P"), num("DwP")])
    return out


def soql(dataset, name, **query):
    return json.loads(get(CITY.format(dataset) + urlencode({f"${k}": v for k, v in query.items()}), f"env/{name}.json"))


def hourly_mean(readings):
    """{year: (mean, hours)} of (time, value) readings, averaged within the hour first: some hours are in the file many times."""
    hours, years = defaultdict(list), defaultdict(list)
    for at, v in readings:
        hours[at[:13]].append(v)
    for h, vs in hours.items():
        years[int(h[:4])].append(sum(vs) / len(vs))
    return {y: (sum(v) / len(v), len(v)) for y, v in sorted(years.items())}


def varsity(parameter):
    got, page = [], 50000
    while True:
        part = soql("g9s5-qhu5", f"varsity_{parameter.split()[0]}_{len(got)}", select="readingdate,value", order="id", limit=page, offset=len(got),
                    where=f"station_name='Calgary Varsity' AND parameter='{parameter}' AND value IS NOT NULL")
        got += part
        if len(part) < page:
            return hourly_mean((r["readingdate"], float(r["value"])) for r in got)


def rain():
    """The gauge's sum by year: the City keeps the year it is in in a dataset of its own."""
    out = {}
    for dataset in ("c7sr-67sr", "d9kv-swk3"):
        for r in soql(dataset, f"rain_{dataset}", select="name,channel,year,sum(rainfall::number) as sum_rainfall,count(*),min(timestamp),max(timestamp)", where="name='University'", group="name,channel,year"):
            out[r["year"]] = {**r, "channel": r["channel"].lstrip("0")}
    return [out[y] for y in sorted(out)]


def table(path, name, word):
    """The rows of the plant in a table of Environment and Climate Change Canada's, some of which are 400 MB."""
    return rows(decode(get(f"{GAS}/api/file?{urlencode({'path': '/' + path})}", f"env/{name}.csv", word.encode())))


def sightings():
    """GBIF's records in BOX, 300 a page."""
    out = {}
    for at in count(0, 300):
        query = urlencode({"decimalLatitude": f"{BOX[1]},{BOX[3]}", "decimalLongitude": f"{BOX[0]},{BOX[2]}", "limit": 300, "offset": at})
        page = json.loads(get(f"{GBIF}?{query}", f"env/gbif_{at}.json"))
        out |= {r["key"]: r for r in page["results"]}
        if page["endOfRecords"]:
            return list(out.values())


def cover(features):
    """Share of the main campus box under the outlines, in %, on a local plane."""
    from shapely import make_valid
    from shapely.geometry import box, shape
    from shapely.ops import transform, unary_union
    k = math.cos(math.radians(LAT0)) * 111320
    flat = lambda g: transform(lambda x, y, z=None: ((x - LON0) * k, (y - LAT0) * 111195), g)  # noqa: E731
    lats, lons = [51.0715 + i * 1e-4 for i in range(131)], [-114.1500 + i * 1e-4 for i in range(340)]
    cells = [box(x, y, x + 1e-4, y + 1e-4) for y in lats for x in lons if on_main(y + 5e-5, x + 5e-5)]
    main = flat(unary_union(cells).intersection(box(*BOX)))  # the City was asked for no trees outside BOX
    trees = unary_union([make_valid(flat(shape(f["geometry"]))).intersection(main) for f in features if f["geometry"]])
    return 100 * trees.area / main.area, main.area / 1e4


def species(records):
    """Each species' count of records by year and by month, from records on the main campus that are not placed only roughly."""
    out = {}
    for r in records:
        near = not r.get("coordinateUncertaintyInMeters") or float(r["coordinateUncertaintyInMeters"]) <= 250
        if r.get("species") and r.get("year") and near and on_main(float(r["decimalLatitude"]), float(r["decimalLongitude"])):
            s = out.setdefault(r["species"], {"species": r["species"], "class": r.get("class"), "kingdom": r["kingdom"], "records": 0, "years": Counter(), "months": Counter()})
            s["records"] += 1
            s["years"][str(r["year"])] += 1
            s["months"][str(r.get("month") or "")] += 1
    return [s | {"years": dict(sorted(s["years"].items())), "months": dict(sorted(s["months"].items()))} for s in sorted(out.values(), key=lambda s: (-s["records"], s["species"]))]


def main():
    weather = climate()
    record("climate", {"read": day(f"env/climate_monthly/climate_monthly_AB_3031092_{date.today().year - 1}_P1M.csv"), "source": WEATHER, "stations": {
        "3036652": "UNIVERSITY OF CALGARY, 51.08 -114.13", "3031093": "Calgary International Airport to 2012", "3031092": "Calgary International Airport from 2012"},
        "columns": ["station", "year", "month", "meanC", "daysWithoutMean", "highestC", "lowestC", "snowCm", "daysWithoutSnow", "rainAndSnowMm", "daysWithoutRainAndSnow"], "rows": weather})
    live = [[p, y, round(m, 5), n] for p in ("Nitrogen Dioxide", "Fine Particulate Matter", "Ozone") for y, (m, n) in varsity(p).items()]
    record("air_and_rain", {"read": day("env/varsity_Ozone_0.json"), "northwest": load("air_and_rain")["northwest"],
                            "varsity": {"source": "https://data.calgary.ca/d/g9s5-qhu5", "columns": ["parameter", "year", "mean", "hours"], "rows": live},
                            "rain": {"source": "https://data.calgary.ca/d/d9kv-swk3", "gauge": "channel 5, University, 3740 32 AV NW", "rows": rain()}})
    # the file names the people to ask, with their phone and email: not ours to publish
    gas = [{k.split(" / ")[0]: v for k, v in r.items() if v and "contact" not in k.lower()} for r in table("substances/monitor/greenhouse-gas-reporting-program-ghgrp-facility-greenhouse-gas-ghg-data/"
                                                                            "PDGES-GHGRP-GHGEmissionsGES-2004-Present.csv", "ghgrp", "G10727")]
    gas.sort(key=lambda r: r["Reference Year"], reverse=True)
    air = Counter()
    for r in table("substances/plansreports/reporting-facilities-pollutant-release-and-transfer-data/bulk-data-files-for-all-years-releases-disposals-transfers-and-facility-locations/"
                   "NPRI-INRP_ReleasesRejets_1993-present.csv", "npri", "23257"):
        r = {k.split(" / ")[0].split(" (English)")[0]: v for k, v in r.items()}
        if r["Group"] == "Releases to Air" and r["NPRI_ID"] == "23257":
            air[r["Reporting_Year"], r["Substance Name"], r["Units"]] += float(r["Quantity"] or 0)
    power = load("power_plant")
    record("power_plant", {"read": day("env/npri.csv"), "sources": {**power["sources"], "gas": GAS, "pollutants": GAS},
                           "electricityColumns": power["electricityColumns"], "electricity": power["electricity"],
                           "greenhouseGas": gas, "airPollutants": [[*k, round(v, 4)] for k, v in sorted(air.items())]})
    trees, (w, s, e, n) = [], BOX  # intersects: within_box leaves out the trees that cross the edge
    for y, (dataset, shapes) in city_sets("Tree Canopy", CANOPY).items():
        text = get(f"https://data.calgary.ca/resource/{dataset}.geojson?" + urlencode(
            {"$where": f"intersects({shapes}, 'POLYGON(({w} {s},{e} {s},{e} {n},{w} {n},{w} {s}))')", "$limit": 50000}), f"env/canopy_{y}.geojson")
        share, hectares = cover(json.loads(text)["features"])
        trees.append({"year": y, "source": f"https://data.calgary.ca/d/{dataset}", "treeCoverPercent": round(share, 1), "boxHectares": round(hectares, 1)})
    record("tree_cover", {"read": day(f"env/canopy_{y}.geojson"), "rows": trees})
    kept = species(sightings())
    record("wildlife", {"read": day("env/gbif_0.json"), "source": GBIF, "species": kept})
    print(trees, [(r[0], r[1], r[2]) for r in live], sum(s["records"] for s in kept), len(kept), sep="\n")


if __name__ == "__main__":
    main()
