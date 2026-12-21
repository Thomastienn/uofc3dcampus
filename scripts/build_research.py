#!/usr/bin/env python3
"""Research money and output -> data/findings/research.json, from data/records: nserc_ucalgary.json (scripts/fetch_nserc.py),
openalex_ucalgary.json and canada_research_chairs.json (scripts/fetch_research_totals.py).

Usage: python3 scripts/build_research.py

NSERC names a department, never a building, so a building gets the money of the departments based there (nserc_manual.json says
where, and why), and what no building gets is on campus: the two add up to NSERC's total for the year, which is checked here.
"""
import json
from collections import defaultdict

import findings
from fetch_nserc import department

RECORDS = findings.DATA / "records"
# NSERC's files hold the university's Canada Research Chairs in full, 3 to 4 million dollars a year, only from this year on.
CHAIRS_FROM = 2010
HOME = {
    "formula": "The dollars NSERC paid in the fiscal year to awards of each department, put on the building the department is based in: where its own contact page puts its office, or else as nserc_manual.json explains. A department with a single award that year is counted on campus instead.",
    "wrongIf": "The department's people and labs are also in other buildings, which most departments' are, or it has moved since."}


def home_check(joins, instructors):
    """Test the buildings against something that did not choose them: the offices instructors' public pages print."""
    home = {d["department"]: d["building"] for d in joins if d["building"]}
    seen = defaultdict(lambda: defaultdict(set))
    for person in instructors.values():
        for e in (person, *person.get("also", [])):
            unit = "Haskayne" if "Haskayne" in e["unit"] else e["unit"].split(", ")[-1] if "Schulich" in e["unit"] else e["unit"]
            if (dep := department(unit, joins)) in home:
                seen[dep][e["building"]].add(json.dumps([e["title"], e["url"], e.get("room")]))
    tested = {d: {b: len(s) for b, s in at.items()} for d, at in seen.items() if sum(map(len, at.values())) >= 5}
    most = {d: max(at, key=lambda b: (at[b], b == home[d])) for d, at in tested.items()}
    off = "; ".join(f"{d}: {most[d]}, not {home[d]}" for d in sorted(most) if most[d] != home[d])
    return (f"For {sum(most[d] == home[d] for d in most)} of {len(most)} departments the building also holds the most offices of their "
            f"instructors, or as many as any other, as their public pages print them" + (f" ({off})." if off else "."))


def load(name):
    return json.loads((RECORDS / f"{name}.json").read_text())


def dollars(n):
    return f"${n / 1e6:.1f} million" if n >= 1e6 else f"${n / 1e3:.0f} thousand"


def split(nserc, joins):
    """{building or None: {year: {department: [awards, dollars]}}}; None holds what no building gets, merged cells too."""
    home = {d["department"]: d["building"] for d in joins}
    out = defaultdict(lambda: defaultdict(dict))
    for year, t in nserc["byDepartment"].items():
        for dep, cell in t["cells"].items():
            out[home.get(dep)][int(year)][dep] = cell
        if t["merged"][0]:
            out[None][int(year)]["Departments with one award that year"] = t["merged"]
        placed = sum(c[1] for years in out.values() for c in years.get(int(year), {}).values())
        assert placed == nserc["years"][year][1], f"{year}: {placed} is not NSERC's total"
    return out


def runs(points, anew=None):
    """One series per unbroken run of years, so that a year we lack is a gap and not a line drawn across it, and a new one from the
    year the source began to count something else."""
    out = []
    for y, v in sorted(points.items()):
        if not out or y != out[-1]["points"][-1][0] + 1 or y == anew:
            out.append({**({"label": f"counted from {anew} on"} if anew and y >= anew else {}), "points": []})
        out[-1]["points"].append([y, v])
    return out


def money(key, label, years, last, note, **more):
    now = years.get(last, {})
    return {"key": key, "label": label, "value": sum(c[1] for c in now.values()), "unit": "$", "mark": "fact", "sources": ["nserc"],
            "asOf": f"fiscal year {last}", "note": note, "series": runs({y: sum(c[1] for c in cs.values()) for y, cs in years.items()}, CHAIRS_FROM), **more}


def by_size(cells):
    return "; ".join(f"{d} {dollars(c[1])}, {c[0]} awards" for d, c in sorted(cells.items(), key=lambda kv: -kv[1][1]))


def buildings(parts, last):
    out = {}
    for code, years in parts.items():
        if not code or last not in years:
            continue
        out[code] = [
            money("nserc-money", "Federal science research money", years, last,
                  "For departments based here. Their work may happen in other buildings too.", mark="signal", method="department-home"),
            {"key": "nserc-departments", "label": "Departments based here", "value": by_size(years[last]), "mark": "signal", "sources": ["nserc"],
             "asOf": f"fiscal year {last}", "method": "department-home"}]
    return out


def campus(nserc, parts, last):
    total = {int(y): {"": v} for y, v in nserc["years"].items()}
    subjects = {k: c for k, c in nserc["bySubject"][str(last)]["cells"].items() if k != "Not available"}
    unnamed = nserc["bySubject"][str(last)]["cells"].get("Not available", [0, 0])
    fact = {"mark": "fact", "sources": ["nserc"], "asOf": f"fiscal year {last}"}
    return [
        money("nserc-total", "Federal science research money, whole university", total, last, f"From NSERC, all campuses. From {CHAIRS_FROM} its files also count Canada Research Chairs, 3 to 4 million dollars a year."),
        {"key": "nserc-awards", "label": "Science awards paid in the year", "value": nserc["years"][str(last)][0], **fact},
        money("nserc-no-building", "Part of it we put on no building", parts[None], last,
              "Medicine, veterinary medicine, university offices, joint awards, and departments with a single award that year."),
        {"key": "nserc-no-building-parts", "label": "What that part is", "value": by_size(parts[None][last]), **fact},
        {"key": "nserc-subjects", "label": "Largest subjects by money", "value": by_size(dict(sorted(subjects.items(), key=lambda kv: -kv[1][1])[:8])), **fact,
         "note": f"NSERC names no subject for {dollars(unnamed[1])} of the total."}]


def openalex(doc):
    """Whole-university totals. The current year is not over, so it is left out of the series."""
    fact = {"mark": "fact", "sources": ["openalex"], "asOf": doc["read"]}
    works, access = doc["worksByYear"], doc["worksByAccess"]
    this = int(doc["read"][:4])
    open_share = 100 * (1 - access["closed"] / sum(access.values()))
    top = lambda cells, n: "; ".join(f"{k}: {v:,}" for k, v in list(cells.items())[:n])  # noqa: E731
    return [
        {"key": "works", "label": "Papers, theses and other works by its researchers", "value": doc["works"], **fact,
         "note": "All campuses, all years, as OpenAlex counts them. Medicine is the largest field.",
         "series": runs({int(y): n for y, n in works.items() if 1966 <= int(y) < this})},
        {"key": "works-fields", "label": "Largest fields by works", "value": top(doc["worksByField"], 8), **fact},
        {"key": "works-open", "label": "Works free to read", "value": round(open_share, 1), "unit": "%", **fact},
        {"key": "awards-funders", "label": "Research awards on record, by funder", "value": top(doc["awardsByFunder"], 6), **fact}]


def chairs(doc):
    fact = {"mark": "fact", "sources": ["chairs"], "asOf": doc["made"]}
    return [{"key": "research-chairs", "label": "Canada Research Chairs", "value": doc["chairs"], **fact},
            {"key": "research-chairs-split", "label": "Chairs by tier and by federal agency",
             "value": "; ".join(f"{k}: {v}" for part in (doc["byTier"], doc["byAgency"]) for k, v in part.items()), **fact}]


def main():
    nserc, alex, crc = load("nserc_ucalgary"), load("openalex_ucalgary"), load("canada_research_chairs")
    parts = split(nserc, load("nserc_manual")["departments"])
    last = max(map(int, nserc["years"]))
    credit = lambda d, made: {"name": d["credits"][0]["source"], "url": d["credits"][0]["url"], "licence": d["credits"][0]["licence"], "read": d["read"], "made": made}  # noqa: E731
    sources = {"nserc": credit(nserc, f"fiscal years {min(nserc['years'])} to {last}"), "openalex": credit(alex, None), "chairs": credit(crc, crc["made"])}
    offices = json.loads((findings.DATA / "instructor_offices.json").read_text())
    methods = {"department-home": {**HOME, "check": home_check(load("nserc_manual")["departments"], offices)}}
    print(methods["department-home"]["check"])
    places = {**buildings(parts, last), "campus": campus(nserc, parts, last) + openalex(alex) + chairs(crc)}
    findings.write("research", "Research", sources, methods, places)


if __name__ == "__main__":
    main()
