#!/usr/bin/env python3
"""What is being built or was planned on the main campus -> data/findings/planned.json, from data/records/capital_projects.json, city_permits.json and planned_manual.json.

Usage: python3 scripts/build_planned.py   (after scripts/fetch_capital_projects.py and scripts/fetch_city_permits.py)
"""

from campus_places import dollars, record, split
from findings import write

STATUS = {"Hold": "On hold", "In Circulation": "Under review", "Released": "Approved and released"}  # any other in the City's words


def spending(project, reports):
    """Budget and spending of one project over the yearly reports that list it, newest first in words; [] when none does."""
    rows = [(r["year"], p) for r in reports for p in r["projects"] if p["name"] in project["reports"]]
    if not rows:
        return []
    year, last = rows[-1]
    return [{"key": f"{project['key']}-spent", "label": f"{project['name']}, spent so far", "value": f"{dollars(last['toDate'])} of {dollars(last['budget'])}", "mark": "fact",
             "sources": [f"report-{year}"], "asOf": f"March {year}",
             "series": [{"label": "Spent that year", "unit": "$", "points": [[y, p["thisYear"]] for y, p in rows]}, {"label": "Budget", "unit": "$", "points": [[y, p["budget"]] for y, p in rows]}]}
            | ({"note": project["note"]} if "note" in project else {})]


def listed(project, alberta):
    """The province's word on a project: stage, cost in $ million and last year; [] once it is off the list, as finished ones are."""
    p = next((x for x in alberta if x["id"] == project["alberta"]), None)
    if not p:
        print(f"NOTE: {project['name']} is no longer on Alberta's list")
        return []
    parts = [p["StageWithSubStage"], p["cost"] and dollars(p["cost"] * 1e6), p["scheduleEnd"] and f"to end in {p['scheduleEnd']}"]
    return [{"key": f"{project['key']}-alberta", "label": f"{project['name']}, on Alberta's list", "value": ", ".join(x for x in parts if x), "mark": "fact", "sources": ["alberta"]}]


def permitted(project, development):
    p = next((x for x in development if x["permitnum"] == project["permit"]), None)
    if not p:
        print(f"NOTE: the City no longer lists {project['permit']}, of {project['name']}")
        return []
    return [{"key": f"{project['key']}-permit", "label": f"{project['name']}, City development permit", "value": STATUS.get(p["statuscurrent"], p["statuscurrent"]), "mark": "fact",
             "sources": ["development"], "asOf": p["applieddate"][:10], "note": f"{p['permitnum']}. The date is when it was asked for."}]


def unknown(capital, manual):
    """The projects in the newest report and on Alberta's list that planned_manual.json does not have: the card leaves them out."""
    names = {*manual["otherCampuses"], *(n for p in manual["projects"] for n in p.get("reports", []))}
    ids = {p.get("alberta") for p in manual["projects"]}
    return [p["name"] for p in capital["reports"][-1]["projects"] if p["name"] not in names] + [p["name"] for p in capital["alberta"] if p["id"] not in ids]


def build(capital, development, manual):
    """{code or campus: findings}"""
    out = {}
    add = lambda places, *fs: [out.setdefault(p, []).extend(fs) for p in places]  # noqa: E731
    for project in manual["projects"]:
        if "reports" in project:
            add(project["places"], *spending(project, capital["reports"]))
        if "alberta" in project:
            add(project["places"], *listed(project, capital["alberta"]))
        if "permit" in project:
            add(project["places"], *permitted(project, development))
    for f in manual["facilities"]:
        add(["campus"], {"key": f"{f['key']}-finish", "label": f["label"], "value": f["value"], "mark": "fact", "sources": [f"page-{f['key']}"], "asOf": manual["read"], "note": f["note"]})
    for t in manual["told"]:
        add(t["places"], {k: v for k, v in t.items() if k not in ("places", "source")} | {"mark": "fact", "sources": [t["source"]]})
    for p in manual["plan2019"]["projects"]:
        key = "planned-2019" + (f"-{p['key']}" if "key" in p else "")
        cost = {"value": f"{p['what']}, {dollars(p['value'])}", "mark": "fact"} if p["value"] else {"value": None, "mark": "unknown"}
        add(p["places"], {"key": key, "label": "Planned in 2019" if p["value"] else f"Planned in 2019: {p['what']}, cost not set"} | cost
            | {"sources": ["plan-2019"], "asOf": "2019", "note": f"Number {p['rank']} of 10 in the plan. It does not say the project went ahead."})
    put_off = [[r["year"], r["maintenancePutOff"]] for r in capital["reports"] if r["maintenancePutOff"]]
    add(["campus"], {"key": "maintenance-put-off", "label": "Building maintenance put off", "value": put_off[-1][1], "unit": "$", "mark": "fact", "sources": [f"report-{put_off[-1][0]}"],
                     "asOf": f"March {put_off[-1][0]}", "note": "For the whole university. 2013 and 2014 are round figures in the reports.", "series": [{"unit": "$", "points": put_off}]})
    return out


def main():
    capital, permits, manual = record("capital_projects"), record("city_permits"), record("planned_manual")
    for name in unknown(capital, manual):
        print(f"NOTE: planned_manual.json does not have the project {name}: left out")
    findings, read = build(capital, permits["development"], manual), capital["read"]
    page = lambda name, url, made=None, licence=None, read=read: {"name": name, "url": url, "licence": licence, "read": read, "made": made}  # noqa: E731
    sources = {f"report-{r['year']}": page(f"University of Calgary, Management Discussion and Analysis {r['year']}", r["url"], f"Year ended March 31, {r['year']}") for r in capital["reports"]} | {
        "alberta": page("Alberta Major Projects", "https://majorprojects.alberta.ca/"),
        "development": page("City of Calgary, development permits", permits["sets"]["development"]["url"], licence="Open Government Licence - City of Calgary", read=permits["read"]),
        "board": page("University of Calgary, Board of Governors open minutes", capital["minutes"]),
        "plan-2019": page("University of Calgary, Comprehensive Institutional Plan 2019, Appendix H", manual["plan2019"]["url"], "2019", read=manual["read"])} | {
        f"page-{f['key']}": page("University of Calgary Facilities, building page", f["url"], read=manual["read"]) for f in manual["facilities"]}
    used = {s for fs in findings.values() for f in fs for s in f["sources"]}
    places, spots = split(findings)
    write("planned", "Plans and projects", {k: v for k, v in sources.items() if k in used}, {}, places, spots)


if __name__ == "__main__":
    main()
