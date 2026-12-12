#!/usr/bin/env python3
"""The campus dining operator's outlets -> data/dining.json, every field each outlet page gives.

Source: University of Calgary Dining (Aramark MyDiningHub), https://ucalgary.mydininghub.ca/en/locations. The list page
draws its outlets in the browser, but each outlet's own page (listed in the site's sitemap) is rendered on the server with
the whole location record in its Next.js payload: address, lat/lon, description, payment, and hoursOfOperation.schedule,
a "standard" week plus dated "special" periods (Block Week, holidays), each as OSM opening_hours strings per meal period.
The status line the site shows ("Closed during Block Week") is worked out in the browser from that schedule; it is not
in the record.

Terms of use (https://ucalgary.mydininghub.ca/en/terms-of-use): content is for individual use only and may not be
reproduced or republished, so data/dining.json is gitignored (CLAUDE.md: unlicensed sources stay local). robots.txt
allows all user agents except AI training crawlers; this is a one-off personal fetch, not training.

Each outlet's building code is a guess kept apart from the record (see guess()): a building its name or description
names, else from its lat/lon and the OSM outlines in data/osm.json.

An outlet whose standard week differs from the last fetch's gets "changed" (scripts/changed.py) and is printed.

Usage: python3 scripts/fetch_dining.py   (self-check, then fetch)
"""
import datetime
import json
import re
import urllib.request
from pathlib import Path

from shapely.geometry import Point, Polygon

import changed

SITE = "https://ucalgary.mydininghub.ca"
LIST = f"{SITE}/en/locations"
SITEMAP = f"{SITE}/sitemap.en-locations-location-details-sitemap.xml"
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "dining.json"
UA = {"User-Agent": "Mozilla/5.0"}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read().decode()


def location(html):
    """The page's location record: the Next.js payload strings joined, then the first Location object in them. A long text
    field comes as a "$<row id>" reference to a text row ("<id>:T<byte length hex>,<text>"); those are filled in."""
    payload = "".join(json.loads(m.group(1)) for m in re.finditer(r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)', html))
    raw = payload.encode()
    texts = {m.group(1).decode(): raw[m.end():m.end() + int(m.group(2), 16)].decode()
             for m in re.finditer(rb"([0-9a-f]{1,4}):T([0-9a-f]+),", raw)}
    fill = lambda v: ({k: fill(x) for k, x in v.items()} if isinstance(v, dict) else [fill(x) for x in v] if isinstance(v, list)
                      else texts.get(v[1:], v) if isinstance(v, str) and re.fullmatch(r"\$[0-9a-f]+", v) else v)
    return fill(json.JSONDecoder().raw_decode(payload, payload.index('{"__typename":"Location"'))[0])


NEAR = 50  # m: an outlet farther than this from every outline is in a building osm.json does not have


def guess(name, text, lat, lon, buildings):
    """{building, why}: a building named in the outlet's name or description, else the outline holding (lat, lon), else the
    nearest outline within NEAR m (else null). The operator's lat/lon are rough: MacEwan Hall outlets sit on MacKimmie Tower.
    buildings: {code: {name, ring: [[lat, lon], ...]}} (data/osm.json)."""
    named = [b for b, d in buildings.items() if d.get("name") and d["name"] in f"{name}\n{text}"]
    if named:
        return {"building": named[0], "why": f"its name or description says {buildings[named[0]]['name']}"}
    p = Point(lon, lat)
    shapes = {b: Polygon([(x, y) for y, x in d["ring"]]) for b, d in buildings.items()}
    inside = [b for b, s in shapes.items() if s.contains(p)]
    if inside:
        return {"building": inside[0], "why": "the operator's lat/lon is inside its OSM outline"}
    b = min(shapes, key=lambda b: shapes[b].distance(p))
    m = shapes[b].distance(p) * 111_000 * 0.63  # degrees to m at 51° N, the smaller (longitude) scale: a rough bound
    return {"building": b if m <= NEAR else None, "why": f"nearest OSM outline {b} is about {m:.0f} m from the operator's lat/lon"}


def standard(outlet):
    """The outlet's standard week (its schedule entry), None where it gives none."""
    return next((s for s in outlet["location"]["aemAttributes"]["hoursOfOperation"]["schedule"] if s["type"] == "standard"), None)


def note_changes(new, old, today):
    return changed.note(new, old, lambda o: o["url"], standard, today, same=lambda s: s["meal_periods"])


def check():
    html = ('x<script>self.__next_f.push([1,"a:{\\"location\\":{\\"__typename\\":\\"Location\\",\\"d\\":\\"$1f\\"}}\\n'
            '1f:T3,h\\u00e9"])</script>')
    assert location(html) == {"__typename": "Location", "d": "hé"}
    sq = {"A": {"name": "Arts", "ring": [[0, 0], [0, 1], [1, 1], [1, 0]]}, "B": {"name": "Bio", "ring": [[0, 5], [0, 6], [1, 6], [1, 5]]}}
    assert guess("x", "", 0.5, 0.5, sq)["building"] == "A" and guess("Cafe", "in Bio", 0.5, 0.5, sq)["building"] == "B"
    assert guess("x", "", 0.5, 1.0003, sq)["building"] == "A" and guess("x", "", 0.5, 3, sq)["building"] is None


if __name__ == "__main__":
    check()
    urls = re.findall(r"<loc>([^<]+/location/[^<]+)</loc>", get(SITEMAP))
    assert urls, "the sitemap's layout changed"
    buildings = json.loads((ROOT / "data" / "osm.json").read_text())["buildings"]
    outlets = []
    for url in urls:
        loc = location(get(url))
        c, a = loc["commerceAttributes"], loc["aemAttributes"]
        text = (a.get("description") or {}).get("plaintext") or ""
        outlets.append({"url": url, "location": loc, "guess": guess(a["name"], text, float(c["latitude"]), float(c["longitude"]), buildings)})
    assert all(o["location"]["aemAttributes"]["hoursOfOperation"] for o in outlets), "an outlet has no hours: the page changed"
    today = datetime.date.today().isoformat()
    old = json.loads(OUT.read_text())["outlets"] if OUT.exists() else []  # gitignored: not there on a fresh clone
    for o in note_changes(outlets, old, today):
        print(f"changed: {o['url']}\n  was {o['changed']['was']['meal_periods']}\n  now {standard(o)['meal_periods']}")
    OUT.write_text(json.dumps({
        "source": LIST, "fetched": today,
        "note": "University of Calgary Dining (Aramark MyDiningHub): each outlet's page record as given (location), from the pages "
                "the sitemap lists. hoursOfOperation.schedule: a standard week and dated special periods, OSM opening_hours per meal "
                "period, America/Edmonton. guess: building code worked out here from lat/lon and OSM outlines, not from the source. "
                "changed: ours, the day a fetch saw a new standard week and the one before. "
                "Terms of use: individual use only, no republishing (local copy, gitignored).",
        "outlets": outlets}, indent=1) + "\n")
    print(f"{len(outlets)} outlets: " + ", ".join(f"{o['location']['aemAttributes']['name']} ({o['guess']['building']})" for o in outlets))
