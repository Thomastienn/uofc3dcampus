"""Every claim of the hand-made files: which text of which page each says. Imported by fetch_page_facts.py.

From places_list.py, places_printed.py and places_su.py, data/su_awards_manual.json, data/records/units_manual.json and data/parking_manual.json; and, for the pages whose facts are
in our own words, data/work_terms_manual.json, data/needs_manual.json and places_tips.py.
"""

import json
import re

from findings import DATA
from page_facts import claim
from places_list import LIVE, PAGES_READ, PLACES, READ_LATER, SOURCES
from places_printed import place_claims
from places_su import SU_READ, SU_SOURCES, service_claims
from places_tips import PAGE_SOURCES, TIPS_READ


def manual(name):
    return json.loads((DATA / name).read_text())


def unit_claims(entry):
    """[(field, our words, claim)] of a unit: its rooms, its hours and the names of its instruments."""
    out = [("rooms", r, claim(r, entry["building"])) for r in entry["rooms"]]
    if entry.get("hours"):
        out.append(("hours", entry["hours"], claim(entry.get("printed", entry["hours"]))))
    parts = [p for ps in entry.get("instruments", {}).values() for i in ps for p in re.split(r" \(|\)", i) if p]
    return out + [("instruments", p, claim(p)) for p in parts]


def parking_claims(doc):
    """[(url, claim)] of the car parks: the lists of lots, the year of the rates and each amount."""
    find, rates = doc["sources"]["find"], doc["sources"]["rates"]
    return [*((find, claim(k["printed"])) for k in doc["kinds"]), (rates, claim(doc["ratesYear"])),
            *((rates, claim(p)) for r in doc["rates"] for p in r["printed"])]


def award_claims(doc):
    """[(url, claim)] of the Students' Union's awards and funds."""
    return [(url, claim(p)) for a in doc["awards"] for url, printed in a["claims"].items() for p in printed]


def printed_claims():
    """{url: (the day it was read by hand, {key: claim})}; the oldest day where two files read the same page."""
    out = {}

    def add(url, read, c):
        day, claims = out.get(url, (read, {}))
        if claims.setdefault(c.key, c) != c:
            raise ValueError(f"{url}: two claims are called {c.key}")
        out[url] = (min(day, read), claims)

    for entry in PLACES:
        source = entry[-1]
        for _, c in place_claims(entry):
            add(SOURCES[source][2], READ_LATER.get(source, PAGES_READ), c)
    for source, c in service_claims():
        add(SU_SOURCES[source][2], SU_READ, c)
    funds = manual("su_awards_manual.json")
    for url, c in award_claims(funds):
        add(url, funds["read"], c)
    units = manual("records/units_manual.json")
    for e in units["units"] + units["labs"]:
        for _, _, c in unit_claims(e):
            add(e["url"], units["read"], c)
    parking = manual("parking_manual.json")
    for url, c in parking_claims(parking):
        add(url, parking["checked"], c)
    return out


def own_words():
    """{url: (the day it was read by hand, whether we wrote down any number of it)} for the pages told in our own words."""
    needs, work = manual("needs_manual.json"), manual("work_terms_manual.json")
    return {**{url: (TIPS_READ, False) for _, _, url in PAGE_SOURCES.values()}, **{url: (needs["read"], False) for url in needs["sources"]},
            **{s["url"]: (work["read"], True) for s in [*(s for p in work["programs"] for s in p["sources"]), work["international"]]}}
