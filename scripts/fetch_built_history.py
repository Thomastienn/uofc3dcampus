#!/usr/bin/env python3
"""The University Archives' "Built History" pages, from the Internet Archive's copies -> data/records/built_history.json.

Usage: python3 scripts/fetch_built_history.py   (pages cached in local/osint/buildings; the live pages are gone)
After: python3 scripts/build_history.py

Every labelled fact of a page as printed (`facts`), its size in square metres (`areaM2`) and its length in words. The history text
itself is the archives' and is not copied: facts taken from it by hand are in data/records/history_manual.json.
`codes` is our own match. Pages of other campuses are listed with no facts.
"""

import html
import json
import re
import sys
import urllib.error
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from osint_web import CACHE, get  # noqa: E402

RECORDS = Path(__file__).resolve().parent.parent / "data" / "records"
COPY = "https://web.archive.org/web/2020{}/https://asc.ucalgary.ca/{}"
FT2 = 0.09290304


def text_of(page):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", page))).strip()


def facts(page):
    """{label: value} of the page's box, as printed."""
    box = re.search(r'<div id="building-details">(.*?)</div>\s*</div>', page, re.S)
    pairs = re.findall(r"<strong>([^<]*?):?\s*</strong>:?(.*?)</p>", box[1] if box else "", re.S)
    return {text_of(k).rstrip(": "): v for k, raw in pairs if (v := text_of(raw))}


def area(size):
    """Square metres of "11,904 m²", "4,026 gsm", "121,800 gsf" or "234,000 ft²"; None for anything else."""
    m = re.fullmatch(r"([\d,]+(?:\.\d+)?) ?(m²|gsm|gsf|ft²)", size or "")
    if not m:
        return None
    n = float(m[1].replace(",", ""))
    return round(n * FT2 if m[2] in ("gsf", "ft²") else n)


def main():
    codes = json.loads((RECORDS / "history_manual.json").read_text())["pages"]
    index = get(COPY.format("id_", "buildings/"), "buildings/asc.html").decode("utf-8", "replace")
    pages, missing = [], []
    for slug in sorted(set(re.findall(r"/building/([a-z0-9-]+)/", index))):
        try:
            page = get(COPY.format("id_", f"building/{slug}/"), f"buildings/bh_{slug}.html").decode("utf-8", "replace")
        except (urllib.error.URLError, TimeoutError) as e:
            missing.append(slug)
            print(f"{slug}: {e}")
            continue
        row = {"slug": slug, "url": COPY.format("", f"building/{slug}/"), "codes": codes.get(slug), "words": len(text_of(page.split("building-details")[-1]).split())}
        if slug in codes:
            found = facts(page)
            row |= {"facts": found, "areaM2": area(found.get("Size"))}
        pages.append(row)
    doc = {"formatVersion": 1, "source": "University of Calgary, Archives and Special Collections: Built History", "url": COPY.format("", "buildings/"),
           "read": date.fromtimestamp((CACHE / "buildings" / "asc.html").stat().st_mtime).isoformat(), "notRead": missing, "pages": pages}
    (RECORDS / "built_history.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(pages)} pages, {sum(p['codes'] is not None for p in pages)} of things on the main campus, not read: {missing}")


if __name__ == "__main__":
    main()
