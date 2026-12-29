#!/usr/bin/env python3
"""The City of Calgary's building, trade, tenancy and development permits on the main campus -> data/records/city_permits.json.

Usage: python3 scripts/fetch_city_permits.py   (answers cached in local/osint/permits, delete that folder for fresh ones)
After: python3 scripts/build_works.py

- Each permit gets `codes` (our building codes) and `group`: from its address in data/records/works_manual.json, unless its own
  text names another place there (`permits`). Several codes, or none, mean the City does not say which building.
- kind of a building permit: "event" (tents and one-day events), "systems" (what keeps a building running and safe), else "work".
- Left out: names of applicants and contractors, inspections with their results, and the text and kind of a permit about safety
  systems or one that ties a room to a person (`withheld`: true). locationsgeojson and point repeat locationswkt.
- latitude and longitude are the middle of the land parcel, so nearly the same for all of campus.
"""

import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent))
from osint_web import CACHE, get  # noqa: E402

RECORDS = Path(__file__).resolve().parent.parent / "data" / "records"
HOST = "https://data.calgary.ca"
SETS = {"building": ("c2es-76ed", "Building permits"), "tenancy": ("wrtt-2nqs", "Tenancy change permits"), "development": ("6933-unw5", "Development permits")}
TRADES = {"electrical": ("vxgy-id5s", "issueddate", "completeddate"), "plumbing": ("5pvv-k7hn", "issueddate", "completeddate"),
          "gas": ("tg24-jt7r", "issueddate", "completeddate"), "heating": ("cdrc-r4u8", "permitissueddate", "permitcompleteddate")}
STREETS = ("CAMPUS PL NW", "CAMPUS DR NW", "CAMPUS LN NW", "COLLEGIATE BV NW", "COLLEGIATE PL NW", "COLLEGIATE CO NW", "UNIVERSITY WY NW",
           "UNIVERSITY CO NW", "UNIVERSITY GA NW", "HASKAYNE PL NW", "SWANN MALL WK NW")
BARRED = {"applicantname", "applicant", "contractorname", "contractor", "locationsgeojson", "point"}
SAFETY = re.compile(r"alarm|security|sprinkler|life safety|fire (dep|sup|prot)|switchgear|voltage|electric|\bpower|generator|boiler|microgrid|data cent|HVAC", re.I)
# a room named for one person, or a religious space
PRIVATE = re.compile(r"\b(?!Science|Reserach|Research)[A-Z][a-z]+ Lab\b(?=.*Renov)|\bFaith\b")
EVENT = re.compile(r"\btents?\b|special (function|event)|bbq|northwestival|lunch event|petroleum geologists", re.I)
DEVELOPMENT = ("DP2026-05079", "DP2024-08645", "DP2014-5517", "DP2023-05522")


def street(address):
    """"#115 424 COLLEGIATE BV NW" -> ("115", "424 COLLEGIATE BV NW")"""
    m = re.fullmatch(r"(?:#(\S+) )?(.+)", (address or "").strip().upper())
    return (m[1], m[2]) if m else (None, "")


def place(permit, address, applied, manual):
    """{codes, group, joined} of a permit, or None when its address is not on campus."""
    at = manual["addresses"].get(street(address)[1])
    if own := manual["permits"].get(permit):
        return {"codes": own["codes"], "group": own.get("group"), "joined": "text"}
    if not at:
        return None
    alone = at.get("alone")
    if alone and applied[:10] < alone["before"]:
        return {"codes": [alone["code"]], "group": None, "joined": "address"}
    return {"codes": at["codes"], "group": at.get("group"), "joined": "address"}


def kind(row):
    text = f"{row.get('description') or ''} {row.get('workclass') or ''}"
    if re.match(r"71\d\d", row.get("permitclass") or "") or EVENT.search(text):
        return "event"
    return "systems" if SAFETY.search(text) else "work"


def clean(row):
    out = {k: v for k, v in row.items() if k not in BARRED and not k.startswith(":@")}
    text = out.get("description") or ""
    if SAFETY.search(f"{text} {out.get('workclass')}") or PRIVATE.search(text):
        out |= {"description": None, "withheld": True} | {k: None for k in ("workclass", "workclassgroup", "workclassmapped") if SAFETY.search(out.get(k) or "")}
    return out


def trade_permits(rows, trade, issued, completed, manual):
    """One row a permit from the City's one row an inspection."""
    out = {}
    for r in rows:
        where = place(r["permitnum"], r["originaladdress"], (r.get(issued) or "9")[:10], manual)
        if where:
            out[r["permitnum"]] = {"permitnum": r["permitnum"], "trade": trade, "originaladdress": r["originaladdress"], "statuscurrent": r["statuscurrent"],
                                   "issued": (r.get(issued) or "")[:10] or None, "completed": (r.get(completed) or "")[:10] or None} | where
    return sorted(out.values(), key=lambda p: p["permitnum"])


def rows(dataset, **query):
    url = f"{HOST}/resource/{dataset}.json?{urlencode({'$' + k: v for k, v in (query | {'limit': 50000, 'order': ':id'}).items()})}"
    out = json.loads(get(url, f"permits/{dataset}.json"))
    if len(out) == 50000:
        raise SystemExit(f"{dataset}: more rows than one answer holds")
    return out


def main():
    manual = json.loads((RECORDS / "works_manual.json").read_text())
    tails = [f"like '%{s}'" for s in STREETS] + [f"like '%{a}'" for a in manual["addresses"] if not a.endswith(STREETS)]
    near = lambda field: " OR ".join(f"{field} {t}" for t in tails)  # noqa: E731
    doc = {"formatVersion": 1, "source": "The City of Calgary, Open Calgary", "read": None, "sets": {}}
    for name, (dataset, title) in SETS.items():
        doc["sets"][name] = {"name": title, "url": f"{HOST}/d/{dataset}"}
        if name == "development":
            doc[name] = [clean(r) for r in rows(dataset, where=f"permitnum in({','.join(repr(p) for p in DEVELOPMENT)})")]
            continue
        found, off = [], set()
        for r in rows(dataset, where=near("originaladdress")):
            where = place(r["permitnum"], r["originaladdress"], r.get("applieddate") or "9", manual)
            if where:
                found.append(clean(r) | where | ({"kind": kind(r)} if name == "building" else {}))
            else:
                off.add(street(r["originaladdress"])[1])
        doc[name] = sorted(found, key=lambda p: (p["applieddate"], p["permitnum"]))
        print(f"{name}: {len(found)} permits on campus")
        if new := sorted(off - set(manual["offCampus"])):
            print(f"NOTE: works_manual.json does not have these addresses, so their {name} permits are left out: {', '.join(new)}")
    doc["trades"] = []
    for trade, (dataset, issued, completed) in TRADES.items():
        doc["sets"][trade] = {"name": f"{trade.capitalize()} permits", "url": f"{HOST}/d/{dataset}"}
        got = trade_permits(rows(dataset, where=near("originaladdress"), select=f"permitnum,originaladdress,statuscurrent,{issued},{completed}"), trade, issued, completed, manual)
        doc["trades"] += got
        print(f"{trade}: {len(got)} permits")
    doc["read"] = date.fromtimestamp((CACHE / "permits" / "c2es-76ed.json").stat().st_mtime).isoformat()
    (RECORDS / "city_permits.json").write_text(json.dumps(doc, indent=0, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
