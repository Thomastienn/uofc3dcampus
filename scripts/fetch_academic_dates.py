#!/usr/bin/env python3
"""The Registrar's academic dates -> data/academic_dates.json, every entry as printed.

Usage: python3 scripts/fetch_academic_dates.py   (each term, when the page gets new dates; then scripts/build_sources.py)

Four lists, each entry once, days as "2026-12-25" with "to" only where the page prints a range:
- closures: days the university is closed ("Labour Day (university closure)"), by name
- breaks: days with no classes ("Term break (no classes)"), by name
- terms: the first and last day of classes and of final exams. null: the page does not print that day
- other: the rest. An entry with several ranges is one row per range; from is null where the page says TBD
covers: the first and last day the page has anything on; a day outside is not known.
"""
import datetime
import html
import json
import re
import urllib.request
from pathlib import Path

URL = "https://www.ucalgary.ca/registrar/dates"
OUT = Path(__file__).resolve().parent.parent / "data" / "academic_dates.json"
MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
SPAN = re.compile(r"(?:([A-Z][a-z]+)\.? )?(\d{1,2})(?: ?[-–—] ?(?:([A-Z][a-z]+)\.? )?(\d{1,2}))?")
EDGE = re.compile(r"(First day|Start|Last day|End) of (Fall|Winter|Spring|Summer)(?: Term)? (classes|final exams)", re.I)


def text(markup):
    """Its words, without tags and with single spaces."""
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", markup)).split())


def spans(printed):
    """[{from, to?}] of a printed date: "Dec. 25–31, 2026", "March 23-24, 30-31, and April 1-2, 2027"; [{from: None}] for "TBD:".
    Anything else fails: a date half read would be a wrong day."""
    if printed.startswith("TBD"):
        return [{"from": None}]
    days, _, year = printed.rpartition(", ")
    out, month = [], None
    for part in re.split(r",? and |, ", days):
        m = SPAN.fullmatch(part)
        assert m and re.fullmatch(r"\d{4}", year), f"date not understood: {printed}"
        ends = []
        for name, d in (m.group(1, 2), m.group(3, 4)):
            month = MONTHS.index(name[:3].lower()) + 1 if name else month
            if d:
                ends.append(datetime.date(int(year), month, int(d)).isoformat())
        assert ends == sorted(ends), f"date not understood: {printed}"
        out.append({"from": ends[0], **({"to": ends[1]} if len(ends) > 1 else {})})
    return out


def entries(page):
    """[{from, to?, text, term}] in the page's order: each term is an accordion of a date in bold over its list."""
    out = []
    for title, body in re.findall(r'minimal-accordion-item-title".*?<a[^>]*>(.*?)<span.*?minimal-accordion-item-body">(.*?)</div>', page, re.S):
        term, at = text(title).split(" (")[0], None
        for date, item in re.findall(r"<strong>(.*?)</strong>|<li>(.*?)</li>", body, re.S):
            if date:
                at = spans(text(date))
            else:
                out += [{**s, "text": text(item), "term": term} for s in at]
    return out


def build(page, fetched):
    found, names = entries(page), []
    closures, breaks, other, terms = [], [], [], {}
    for e in found:
        if e["term"] not in names:
            names.append(e["term"])
        edge = EDGE.fullmatch(e["text"])
        named = {k: e[k] for k in ("from", "to") if k in e} | {"name": e["text"].split(" (")[0]}
        if "university closure" in e["text"].lower():
            closures.append(named)
        elif "no classes" in e["text"].lower():
            breaks.append(named)
        elif edge:
            assert e["term"].startswith(edge[2]), e
            days = terms.setdefault(e["term"], {"classes": [None, None], "exams": [None, None]})
            days["classes" if edge[3].lower() == "classes" else "exams"][edge[1].lower() in ("last day", "end")] = e["from"]
        else:
            other.append(e)
    # a term with no first day of classes or of exams would read as no term at all
    assert names and list(terms) == names and all(t["classes"][0] and all(t["exams"]) for t in terms.values()), terms
    assert closures and breaks, "no closures or breaks: the page's words changed"
    days = sorted(d for e in found for d in (e["from"], e.get("to")) if d)
    return {"formatVersion": 1, "source": URL, "fetched": fetched,
            "credits": [{"what": "Holidays, term breaks and exam dates", "source": "University of Calgary Registrar, Academic dates", "url": URL}],
            "covers": [days[0], days[-1]], "closures": closures, "breaks": breaks,
            "terms": [{"name": n, **t} for n, t in terms.items()], "other": other}


if __name__ == "__main__":
    page = urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})).read().decode()
    doc = build(page, datetime.date.today().isoformat())
    OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"{doc['covers'][0]} to {doc['covers'][1]}: {len(doc['closures'])} closures, {len(doc['breaks'])} breaks, {len(doc['terms'])} terms, {len(doc['other'])} other entries")
