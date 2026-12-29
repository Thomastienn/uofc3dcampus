"""The university's lists of AEDs, help phones and assembly points, and its surveys of doors and washrooms -> data/records/.

Usage: python3 scripts/fetch_safety.py [folder]   (then scripts/build_safety.py)

With a folder, reads the copies saved there (aed.html, help.html, evacmaps.html, sitemap.xml, doors.json, washrooms.json)
and asks no server; otherwise fetches each, one a second.
- A line that names a control, mechanical, animal, chemical or similar room is left out whole, and only counted. A line
  that gives a fire panel or the security desk as a landmark keeps its device and loses the landmark ("cut": true).
- The door survey's creator and editor are staff accounts and are dropped.
"""

import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
RISK = "https://www.ucalgary.ca/risk/"
KNOW = RISK + "campus-security/your-safety/know-your-campus/"
LAYER = "https://services2.arcgis.com/XSv3KNGfmrd1txPN/arcgis/rest/services/{}/FeatureServer/{}/query?where=1%3D1&outFields=*&outSR=4326&f=json"
PAGES = {
    "aed.html": KNOW + "automated-external-defibrillator",
    "help.html": KNOW + "help-phones",
    "evacmaps.html": RISK + "emergency-management/drills/assembly-points-and-evacuation-maps",
    "sitemap.xml": RISK + "sitemap.xml",
    "doors.json": LAYER.format("Exterior_Door", 1),
    "washrooms.json": LAYER.format("Washrooms", 0),
}
BARRED = re.compile(r"control room|mechanical|vivarium|animal|chemi|electrical|penthouse|biosafety|waste|alarm|camera", re.I)
LANDMARK = re.compile(r"(?:^|,? )(?:by|near|adjacent to)(?: \w+){0,2} (?:fire panel|security desk)", re.I)


def clean(fragment):
    """HTML -> its words; tags go without a space, as the pages break "6th" with <sup>."""
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


def allowed(text):
    """A line -> (what may be kept, whether a landmark was cut), or None when it names a barred room."""
    if BARRED.search(text):
        return None
    kept = LANDMARK.sub("", re.sub(r"fire panel and ", "", text, flags=re.I)).strip()
    if re.search(r"fire panel|security desk", kept, re.I):
        return None
    return kept, kept != text


def device_lines(page, bullets):
    """A list page -> ([{heading, text, cut?}], lines left out). A heading is a bold paragraph or, where the lines are
    bullets, any paragraph."""
    out, dropped = [], 0
    for panel in re.findall(r'class="section-header[^"]*">(.*?)</div>', page, re.S):
        heading = None
        for item in re.findall(r"<p\b.*?</p>|<li\b.*?</li>", panel, re.S):
            text = clean(item)
            if not text:
                continue
            if item.startswith("<p") if bullets else "<strong" in item:
                heading = text
            elif kept := allowed(text):
                out.append({"heading": heading, "text": kept[0], **({"cut": True} if kept[1] else {})})
            else:
                dropped += 1
    return out, dropped


def assembly_rows(page):
    """[{building, code, point, drill, map}] of the assembly table, as printed."""
    out = []
    for row in re.findall(r"<tr>(.*?)</tr>", page, re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if len(cells) == 4:
            link = re.search(r'href="([^"]+)"', cells[0])
            out.append(dict(zip(("building", "code", "point", "drill"), map(clean, cells)), map=link and html.unescape(link[1])))
    return out


def features(doc):
    """ArcGIS answer -> [{attributes..., at: [lat, lon]}] without the staff accounts."""
    if "features" not in doc or doc.get("exceededTransferLimit"):
        raise SystemExit(f"layer: {doc.get('error') or 'more rows than one answer holds'}")
    return [{**{k: v for k, v in f["attributes"].items() if k not in ("Creator", "Editor")},
             "at": [round(f["geometry"]["y"], 6), round(f["geometry"]["x"], 6)]} for f in doc["features"]]


def changed(sitemap, page_url):
    """Day the site map gives for a page, or None."""
    m = re.search(re.escape(page_url.removeprefix("https://www.")) + r"</loc>\s*<lastmod>([\d-]{10})", sitemap)
    return m and m[1]


def get(name, folder):
    if folder:
        return (folder / name).read_text()
    time.sleep(1.1)
    req = urllib.request.Request(PAGES[name], headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=60).read().decode()


def main(folder):
    raw = {name: get(name, folder) for name in PAGES}
    read = date.fromtimestamp((folder / "aed.html").stat().st_mtime) if folder else date.today()

    def write(name, page, **doc):
        doc = {"source": PAGES[page].partition("/query?")[0], "read": str(read), **doc}
        if page.endswith(".html"):
            tag = re.search(r'article:modified_time" content="([\d-]{10})', raw[page])
            doc = {**doc, "siteMapDate": changed(raw["sitemap.xml"], PAGES[page]), "pageTagDate": tag and tag[1]}
        (DATA / "records" / f"{name}.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
        print(f"wrote {name}.json: {len(doc['rows'])} rows")

    for name, page, bullets in (("aeds", "aed.html", False), ("help_phones", "help.html", True)):
        rows, dropped = device_lines(raw[page], bullets)
        write(name, page, note="Lines that name a room we do not list are left out and counted in leftOut.", rows=rows, leftOut=dropped,
              **({"padWarning": "M5071A" in raw[page]} if name == "aeds" else {}))
    write("assembly_points", "evacmaps.html", rows=assembly_rows(raw["evacmaps.html"]))
    write("exterior_doors", "doors.json", note="In_Working_Order is what the survey saw in 2024, not today's state.",
          rows=features(json.loads(raw["doors.json"])))
    write("washrooms_map_for_all", "washrooms.json", rows=features(json.loads(raw["washrooms.json"])))


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else None)
