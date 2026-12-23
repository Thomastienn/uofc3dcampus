#!/usr/bin/env python3
"""UCalgary Facilities building pages + the campus map's building outlines -> data/facilities.json, and the
pages in full -> data/ref/facilities.json.

Usage: python3 scripts/fetch_facilities.py

pages:    one per Facilities building page, every field as printed (facilities_page.py). "b" lists our building ids:
          a page can cover several (Craigie Hall is CHC..CHG) or none (residences, buildings we have no plans for).
features: one per polygon of the map's UC_Buildings layer, all sites: every attribute, and the geometry in lon/lat.
          "b" is our building id or None; two polygons can share one id.
matchedBy says how "b" was found. Stated by a source: "abbreviation" (the page's building abbreviation is our id),
"BLD_ID" (the feature's BLD_ID is our id), "link" (a feature matched by BLD_ID links to the page). A guess: "name"
(same name as ours, ignoring case, punctuation and the word "building"). None: no match, nothing guessed.

The site's terms keep its text and photos to personal use, so the pages in full (descriptions, photo links) stay in
data/ref, which is gitignored; data/facilities.json carries only the facts they state (FACTS) and the map's features.

Read-only and polite: one request at a time, a second apart. Photos are kept as URLs, never downloaded.
"""
import datetime
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from facilities_page import page  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"
INDEX = "https://www.ucalgary.ca/facilities/buildings-grounds/buildings"
LAYER = "https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/UC_Buildings/FeatureServer/0"
CREDITS = [
    {"what": "Building addresses, numbers, occupants and construction facts", "source": "University of Calgary Facilities, building pages",
     "url": INDEX},
    {"what": "Building outlines and attributes", "source": "University of Calgary Interactive Map (ArcGIS), UC_Buildings",
     "url": LAYER},
]


def get(url, tries=3):
    """GET -> bytes, then a second's pause. A network error is retried twice."""
    req = urllib.request.Request(url, headers={"User-Agent": "campus-floorplan-layout"})
    for left in range(tries - 1, -1, -1):
        try:
            return urllib.request.urlopen(req, timeout=60).read()
        except urllib.error.URLError:
            if not left:
                raise
        finally:
            time.sleep(1)


def page_urls():
    """Every building page linked from the index, in index order. The index is paged; slugs follow no rule."""
    slugs, n = [], 0
    while True:
        found = re.findall(r'href="/facilities/buildings-grounds/buildings/([^"/?#]+)"', get(f"{INDEX}?page={n}").decode())
        new = [s for s in dict.fromkeys(found) if s not in slugs]
        if not new:
            return [f"{INDEX}/{s}" for s in slugs]
        slugs += new
        n += 1


def features():
    """Every UC_Buildings feature as GeoJSON (properties = all attributes), lon/lat."""
    query = urllib.parse.urlencode({"where": "1=1", "outFields": "*", "outSR": 4326, "f": "geojson"})
    doc = json.loads(get(f"{LAYER}/query?{query}"))
    # in GeoJSON the flag may sit under the collection's properties
    assert not {**doc, **doc.get("properties", {})}.get("exceededTransferLimit"), "the layer outgrew one request: page it"
    return doc["features"]


def norm(name):
    return " ".join(w for w in re.sub(r"[^a-z0-9]+", " ", (name or "").lower()).split() if w not in ("building", "the"))


def join(pages, feats, buildings):
    """Sets "b" and "matchedBy" on pages and features (see the module docstring). buildings: campus.json's."""
    ids = {i: b["id"] for b in buildings for i in b["ids"]}
    names = {norm(n): b["id"] for b in buildings for n in b["names"]}
    # an id is used again on another campus: "ST" is Science Theatres and the Foothills' South Tower. Where one of them has our name, the rest are not ours
    ours = {a["BLD_ID"] for a in (f["attributes"] for f in feats) if a["BLD_ID"] in ids and names.get(norm(a["BuildingName"])) == ids[a["BLD_ID"]]}
    for f in feats:
        a = f["attributes"]
        same = a["BLD_ID"] in ids and (a["BLD_ID"] not in ours or names.get(norm(a["BuildingName"])) == ids[a["BLD_ID"]])
        f["b"], f["matchedBy"] = ((ids[a["BLD_ID"]], "BLD_ID") if same
                                  else (names[norm(a["BuildingName"])], "name") if norm(a["BuildingName"]) in names
                                  else (None, None))
    for p in pages:
        abbr = [ids[t] for t in re.split(r"[,\s]+", p["abbreviation"] or "") if t in ids]
        linked = [f["b"] for f in feats if f["matchedBy"] == "BLD_ID" and (f["attributes"]["Link"] or "").rstrip("/") == p["url"]]
        p["b"], p["matchedBy"] = ((abbr, "abbreviation") if abbr else (linked, "link") if linked
                                  else ([names[norm(p["name"])]], "name") if norm(p["name"]) in names else ([], None))
        p["b"] = list(dict.fromkeys(p["b"]))


def dump(doc, lists):
    """JSON with one line per page and per feature, so outlines do not run to a line per number."""
    body = [f' {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in doc.items()]
    body += [f' {json.dumps(k)}: [\n' + ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in v) + "\n ]"
             for k, v in lists.items()]
    return "{\n" + ",\n".join(body) + "\n}\n"


# what data/facilities.json keeps of a page: facts, no prose or photos
FACTS = ("b", "matchedBy", "url", "name", "address", "abbreviation", "number", "inside", "construction", "links")


def facts(p):
    """A page -> its facts; consultants a page lists under their own heading (in "other") join "construction"."""
    out = {k: p[k] for k in FACTS}
    late = [f"{o['part']}: {t}" for o in p["other"] if o["section"] == "Lead Consultants" for t in o["text"]]
    if late:
        out["construction"] = {**p["construction"], "Lead Consultants": late}
    return out


def main():
    buildings = json.loads((DATA / "campus.json").read_text())["buildings"]
    urls = page_urls()
    pages = [page(get(u).decode(), u) for u in urls]
    feats = [{"attributes": f["properties"], "geometry": f["geometry"]} for f in features()]
    assert len(pages) > 40 and all(p["name"] for p in pages) and len(feats) > 200, "a source changed shape"
    join(pages, feats, buildings)
    key = ("b", "matchedBy")
    pages = [{**{k: p[k] for k in key}, **{k: v for k, v in p.items() if k not in key}} for p in pages]
    feats = [{k: f[k] for k in (*key, "attributes", "geometry")} for f in feats]
    doc = {"formatVersion": 1, "fetched": datetime.date.today().isoformat(), "credits": CREDITS}
    (DATA / "ref").mkdir(exist_ok=True)
    (DATA / "ref" / "facilities.json").write_text(dump(doc, {"pages": pages}))
    (DATA / "facilities.json").write_text(dump(doc, {"pages": [facts(p) for p in pages], "features": feats}))

    for what, rows, name in (("pages", pages, lambda p: f"{p['name']} [{p['abbreviation']}]"),
                             ("features", feats, lambda f: f"{f['attributes']['BuildingName']} [{f['attributes']['BLD_ID']}]")):
        by = {m: sum(r["matchedBy"] == m for r in rows) for m in dict.fromkeys(r["matchedBy"] for r in rows)}
        print(f"{len(rows)} {what}, matched by {by}")
        for m in ("link", "name"):
            print(f" by {m}: " + "; ".join(f"{name(r)} -> {r['b']}" for r in rows if r["matchedBy"] == m))
        loose = [name(r) for r in rows if r["matchedBy"] is None]
        named = [n for n in loose if n != "None [None]"]
        print(f" unmatched: {'; '.join(named)}" + (f"; and {len(loose) - len(named)} with no name or id" if len(loose) > len(named) else ""))
    paged = {b for p in pages for b in p["b"]}
    mapped = {f["b"] for f in feats}
    print("ours with no page:", " ".join(b["id"] for b in buildings if b["id"] not in paged))
    print("ours with no feature:", " ".join(b["id"] for b in buildings if b["id"] not in mapped))


if __name__ == "__main__":
    main()
