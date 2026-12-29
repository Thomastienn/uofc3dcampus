"""Counts of traffic, people, Oval entries and shops round the main campus -> data/records/.

Usage: python3 scripts/fetch_counts.py   (then scripts/build_counts.py)

City of Calgary open data (one request a second, as its robots.txt asks) and the Olympic Oval's annual report pages.
- traffic_volumes.json: the City's average weekday vehicles, one line of road a year, 2016 to 2024 without 2020 and 2021;
- bike_foot_counts.json: one-day counts of people on foot and bikes, 2013 to 2016;
- business_licences.json: licences at campus addresses. The City lists current businesses only, so a closing never shows;
- oval_reports.json: the figures of each season's report, as printed.
"""

import html
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date

import osint_web
from build_caltracs import BOX, OUT

RECORDS = OUT.parent
SOCRATA = "https://data.calgary.ca/resource/{}.json"
VOLUMES = {2016: "6wve-2ets", 2017: "nvuz-qykn", 2018: "wwf6-cpsg", 2019: "qeqv-tb2c", 2022: "57me-rcwr", 2023: "bjag-w7zi", 2024: "cauu-7hnw"}
# the university's own streets and numbers; the point is the City's, so it cannot tell a unit from its neighbour
ADDRESS = re.compile(r"\b((?:402|424) COLLEGIATE BV|2500 UNIVERSITY DR|3500 24 AV|\d+ CAMPUS (?:PL|DR|LN)|\d+ UNIVERSITY (?:CO|GA|WY)) NW$")
# the seasons come from the page addresses; the third is dated by its place in the Oval's list of reports
OVAL = {"2023/24": "https://oval.ucalgary.ca/about/37-years-excellence/ar2024", "2024/25": "https://oval.ucalgary.ca/ar2425",
        "2025/26": "https://oval.ucalgary.ca/ar2526"}
FIGURES = {"recordedEntries": r"([\d,]+) recorded entries", "uniqueUsers": r"([\d,]+) unique users",
           "skatingAdmissions": r"([\d,]+) (?:public )?skating admissions", "runningAdmissions": r"([\d,]+) (?:public )?running admissions",
           "seasonPasses": r"([\d,]+) season passes sold", "skateRentals": r"([\d,]+) skate rentals"}


def get(url):
    time.sleep(1.1)
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read().decode()


def rows(dataset, where):
    return json.loads(get(SOCRATA.format(dataset) + "?" + urllib.parse.urlencode({"$where": where, "$limit": 5000, "$order": ":id"})))


def volume_row(r, year, geometry):
    """One road line under the same names every year: the City renames its columns."""
    name = r.pop("secname", None) or r.pop("segment_name", None) or r.pop("section_name", None)
    line = [[round(y, 6), round(x, 6)] for part in r.pop(geometry)["coordinates"] for x, y in part]
    return {"year": year, "name": name, "volume": int(float(r.pop("volume"))), "line": line,
            **{k: v for k, v in r.items() if k not in ("year", "year_vol")}}


def oval_figures(page):
    """Report page -> {figure: number}, only those it prints."""
    text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", page)))
    return {k: int(m[1].replace(",", "")) for k, p in FIGURES.items() if (m := re.search(p, text))}


def oval_reports():
    """[(season, address, page)]: the seasons of OVAL, and the newer ones whose report is at the address the last two had."""
    out = [(season, url, get(url)) for season, url in OVAL.items()]
    for y in range(int(max(OVAL)[:4]) + 1, date.today().year):
        url = f"https://oval.ucalgary.ca/ar{y % 100}{(y + 1) % 100}"
        try:
            out.append((f"{y}/{(y + 1) % 100}", url, get(url)))
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            break
    return out


def write(name, source, note, found):
    doc = {"source": source, "read": str(date.today()), "note": note}
    body = ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in found)
    (RECORDS / f"{name}.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False)[:-2] + ',\n "rows": [\n' + body + "\n ]\n}\n")
    print(f"wrote {name}.json: {len(found)} rows")


def main():
    s, w, n, e = BOX
    box = f"'POLYGON(({w} {s},{e} {s},{e} {n},{w} {n},{w} {s}))'"
    sets = osint_web.city_sets("Traffic Volumes for", VOLUMES)
    volumes = [volume_row(r, year, geom) for year, (d, geom) in sets.items() for r in rows(d, f"intersects({geom}, {box})")]
    write("traffic_volumes", "https://data.calgary.ca/browse?q=traffic+volumes",
          "Average weekday vehicles in 24 hours, both ways, adjusted for season. Datasets: " + ", ".join(f"{y} {d}" for y, (d, _) in sets.items()), volumes)
    counts = rows("ybd2-54bg", f"within_box(location, {n}, {w}, {s}, {e})")
    write("bike_foot_counts", "https://data.calgary.ca/d/ybd2-54bg", "One count a year; the City does not say which hours.", counts)
    licences = [r for r in rows("vdjc-pybd", f"within_box(point, {n}, {w}, {s}, {e})") if ADDRESS.search(r["address"]) and r["homeoccind"] == "N"]
    write("business_licences", "https://data.calgary.ca/d/vdjc-pybd",
          "Current licences at the university's addresses. first_iss_dt can be a new owner or a moved licence.", licences)
    write("oval_reports", "https://oval.ucalgary.ca/", "Figures as the annual reports print them.",
          [{"season": season, "url": url, **oval_figures(page)} for season, url, page in oval_reports()])


if __name__ == "__main__":
    main()
