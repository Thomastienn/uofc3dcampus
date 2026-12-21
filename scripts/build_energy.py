#!/usr/bin/env python3
"""How much energy each building used in 2018/19 and its solar panels -> data/findings/energy.json, from data/records/energy_plan.json and energy_manual.json.

Usage: python3 scripts/build_energy.py [--areas]
--areas only prints the check: total kWh over kWh per m2 is a floor area, set against the one in data/records/built_history.json
and against the rooms on our floor plans, whose outlines leave out walls and shafts, so a little less is right.
"""

import json
import statistics
import sys

from campus_places import DATA, record, split
from findings import write

KINDS = {"Classrooms": "classroom building", "Laboratory": "laboratory building", "Offices": "office building",
         "Other Athletic/Student Services": "sports or student services building", "Residences": "residence"}
NEAR = 5  # percent: closer than this is "about the same"
SOLAR = "https://ucalgary.ca/sustainability/our-sustainable-campus/climate-and-energy"


def medians(plan, manual):
    """Kind -> (median kWh per m2, how many buildings) over the main campus; a complex with one number counts once."""
    main = {b["name"] for b in manual["buildings"] if b["main"]}
    by = {}
    for b in plan["buildings"]:
        if b["name"] in main and b["kwhPerM2"]:
            by.setdefault(b["kind"], []).append(b["kwhPerM2"])
    return {k: (statistics.median(v), len(v)) for k, v in by.items()}


def against(value, middle, kind):
    percent = round(100 * (value / middle - 1))
    if abs(percent) < NEAR:
        return f"About the same as the middle {KINDS[kind]}"
    return f"{abs(percent)}% {'more' if percent > 0 else 'less'} than the middle {KINDS[kind]}"


def build(plan, manual):
    """{code or campus: findings}"""
    use, mids, out = {b["name"]: b for b in plan["buildings"]}, medians(plan, manual), {}
    fact = {"mark": "fact", "sources": ["plan"], "asOf": plan["year"]}
    for b in manual["buildings"]:
        row = use[b["name"]]
        for code in b["codes"]:
            shared = {"note": b["why"]} if len(b["codes"]) > 1 else {}
            if not row["kwhPerM2"]:
                out[code] = [{"key": "energy-per-m2", "label": "Energy per square metre in a year", "value": None, "mark": "unknown", "sources": ["plan"], "asOf": plan["year"], "note": b["why"]}]
                continue
            out[code] = [{"key": "energy-total", "label": "Energy used in a year", "value": row["kwh"], "unit": "kWh"} | fact | shared,
                         {"key": "energy-per-m2", "label": "Energy per square metre in a year", "value": row["kwhPerM2"], "unit": "kWh/m²"} | fact | shared]
            if b["main"]:
                middle, n = mids[row["kind"]]
                out[code].append({"key": "energy-vs-kind", "label": "Energy per square metre against its kind", "value": against(row["kwhPerM2"], middle, row["kind"]),
                                  "mark": "signal", "sources": ["plan"], "asOf": plan["year"], "method": "median",
                                  "note": f"The middle one of {n} uses {middle:g} kWh/m². The plan sets the kind."})
    for s in manual["solar"]:
        out.setdefault(s["code"], []).append({"key": "solar-power", "label": "Solar panels", "value": s["value"], "mark": "fact", "sources": ["solar"], "note": s["note"]}
                                             | ({"asOf": s["asOf"]} if s["asOf"] else {}))
    main = [use[b["name"]] for b in manual["buildings"] if b["main"] and use[b["name"]]["kwh"]]
    out["campus"] = [{"key": "energy-total-campus", "label": "Energy used in a year by main campus buildings", "value": sum(b["kwh"] for b in main), "unit": "kWh", "mark": "signal",
                      "sources": ["plan"], "asOf": plan["year"], "method": "sum", "note": f"{len(main)} buildings and complexes in the plan, not all of campus."}]
    return out


def plan_area(code):
    """m2 of all rooms and halls on a building's floor plans, or None where one has no scale."""
    total = 0
    for f in json.loads((DATA / f"{code}.json").read_text())["floors"]:
        if not (scale := f["scale"]["metersPerPoint"]):
            return None
        for s in f["spaces"]:
            p = s.get("polygon") or []
            total += abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(p, p[1:] + p[:1]))) / 2 * scale ** 2
    return total


def areas(plan, manual, history):
    """[(name, area from energy, {other source: area})]"""
    use, out = {b["name"]: b for b in plan["buildings"]}, []
    printed = {tuple(sorted(p["codes"])): p["areaM2"] for p in history["pages"] if p.get("areaM2")}
    for b in manual["buildings"]:
        row = use[b["name"]]
        if not b["main"] or not row["kwhPerM2"] or not b["codes"]:
            continue
        others = {"Built History": printed.get(tuple(sorted(b["codes"])))}
        if all((DATA / f"{c}.json").exists() for c in b["codes"]):
            parts = [plan_area(c) for c in b["codes"]]
            others["floor plans"] = None if None in parts else sum(parts)
        out.append((b["name"], row["kwh"] / row["kwhPerM2"], {k: v for k, v in others.items() if v}))
    return out


def main():
    plan, manual = record("energy_plan"), record("energy_manual")
    if "--areas" in sys.argv:
        for name, area, others in areas(plan, manual, record("built_history")):
            print(f"{name:42}{area:8,.0f}  " + "  ".join(f"{k} {v:,.0f} ({100 * (v / area - 1):+.0f}%)" for k, v in others.items()))
        return
    sources = {
        "plan": {"name": "University of Calgary, Energy Demand Management Plan, Appendices D and E", "url": plan["url"], "licence": None, "read": plan["read"], "made": "October 2021, energy of 2018/19"},
        "solar": {"name": "University of Calgary, Climate and Energy page (a 2026 copy)", "url": SOLAR, "licence": None, "read": plan["read"], "made": None}}
    methods = {
        "median": {"formula": "The building's kWh per m² against the median of the main campus buildings the plan puts in the same kind.", "check": manual["check"],
                   "wrongIf": "The plan's kinds are broad: a hall with a pool, a kitchen or many labs uses more than its neighbours for good reason. The year is 2018/19."},
        "sum": {"formula": "The plan's totals added up for its main campus buildings.", "check": "All 51 totals in the plan add up to 428,766,870 kWh; it prints 428,766,875.",
                "wrongIf": "The plan leaves out a building or counts one twice."}}
    places, spots = split(build(plan, manual))
    write("energy", "Energy", sources, methods, places, spots)


if __name__ == "__main__":
    main()
