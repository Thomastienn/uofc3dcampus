"""AEDs, help phones, assembly points, outside doors and washroom flags -> data/findings/safety.json.

Usage: python3 scripts/build_safety.py   (after scripts/fetch_safety.py; prints every printed room our plans do not have)

A line that covers several floors gives one spot a floor, and one that lists several rooms one spot a room. "Main floor"
stays in the text only: which plan level it is differs by building. The lists never say that a device works, so neither
does this. Hand-made joins: data/records/safety_manual.json.
"""

import json
import re
from collections import defaultdict
from datetime import UTC, datetime

import findings
from build_layout import to_world
from fetch_amenities import building_at, footprints, near_building

DATA = findings.DATA
SAFEWALK = "https://www.ucalgary.ca/risk/campus-security/your-safety/safewalk"
ORDINAL = {"first": 1, "second": 2, "third": 3, "fourth": 4}
NUMBER = r"(\d+|first|second|third|fourth)(?:st|nd|rd|th)?"
ROOM = r"[A-Z]{0,2} ?\d[A-Z]\d{2}|[A-Z]{0,2} ?\d{2,4}[A-Za-z]{0,2}"
HOW_MANY = {"two": 2, "three": 3, "four": 4}


def floors(text):
    """Floor numbers a line states, in order; "basement" is "B"."""
    t = text.lower()
    n = lambda w: ORDINAL.get(w) or int(w)  # noqa: E731
    if m := re.search(rf"floors? (\d+)-(\d+)|{NUMBER} to {NUMBER} floors?", t):
        a, b = [g for g in m.groups() if g]
        return list(range(n(a), n(b) + 1))
    if m := re.search(r"floors? (\d+(?:, ?\d+)+)|\b(\d+(?:, ?\d+)+) floors?", t):
        return [int(x) for x in re.findall(r"\d+", m[0])]
    if m := re.search(rf"\b{NUMBER}(?: \(main\))? floor", t):
        return [n(m[1])]
    return ["B"] if "basement" in t else []


def level(floor, levels):
    """Stated floor -> the building's level code, or None where the plans have no such floor, or two basements."""
    hits = [v for v in levels if (v.startswith("B") if floor == "B" else re.fullmatch(rf"0?{floor}", v))]
    return hits[0] if len(hits) == 1 else None


def printed_rooms(text):
    """Room numbers in a line, as printed. Only a list ("rooms 3323, 3318") gives more than one."""
    t = re.sub(r"\+15|\b\d+-\d+\b|\b\d+(?:st|nd|rd|th)\b|science theatres \d+", "", text, flags=re.I)
    if m := re.search(rf"rooms ((?:{ROOM})(?:, ?(?:{ROOM}))+)", t):
        return re.split(r", ?", m[1])
    m = re.search(rf"(?<![\w.])(?:{ROOM})(?!\w)", re.sub(r"floors? [\d, ]+|[\d, ]+ floors?", "", t))
    return [m[0].strip()] if m else []


def plan_room(b, room, text, labels):
    """Printed room -> (label on our plan, level), or None. Labels differ in a block letter ("G 130" is 130 on block G's
    plan), a leading zero (basements) and, where the line says "Washroom 272", a last W: 272 and 272W can both be there."""
    r = room.replace(" ", "").upper()
    washroom = f"washroom {room}".lower() in text.lower()
    for v in (r, r.removeprefix(b), r.removeprefix(b[-1])):
        for w in (v, v.lstrip("0")):
            for x in (w + "W", w) if washroom else (w,):
                if len(hits := labels.get(x, [])) == 1:
                    return x, hits[0]
    return None


def how_many(text):
    m = re.search(r"\((\d) (?:phones|locations)\)|^(two|three|four) locations|^(\d) on ", text, re.I)
    return m and (HOW_MANY.get((m[2] or "").lower()) or int(m[1] or m[3]))


def line_places(b, text, plans):
    """One line in building b -> [(level or None, plan label or None, what to add to the name, note or None)]."""
    levels, labels, _ = plans[b]
    rooms = printed_rooms(text)
    said = floors(text)
    if rooms:
        out = []
        for room in rooms:
            hit = plan_room(b, room, text, labels)
            lev = hit[1] if hit else level(said[0], levels) if said else None
            out.append((lev, hit and hit[0], f"room {hit[0]}" if hit else "", None if hit else f"Room {room} is not on our plan."))
        return out
    out = []
    for f in said:
        lev = level(f, levels)
        name = "basement" if f == "B" else f"floor {f}"
        out.append((lev, None, name, None if lev else f"Our plan has no {name}, or more than one."))
    return out or [(None, None, "", None)]


def plans():
    """Building code -> (its level codes, room label -> the levels that have it, its name)."""
    out = {}
    for b in findings.buildings():
        doc, labels = json.loads((DATA / f"{b}.json").read_text()), defaultdict(list)
        for f in doc["floors"]:
            for s in f["spaces"]:
                if s.get("label"):
                    labels[s["label"].upper()].append(f["id"].split("/F")[1])
        out[b] = ([f["id"].split("/F")[1] for f in doc["floors"]], labels, doc["names"][0])
    return out


def records(name):
    return json.loads((DATA / "records" / f"{name}.json").read_text())


def fact(key, label, value, source, **more):
    return {"key": key, "label": label, "value": value, "mark": "unknown" if value is None else "fact", "sources": [source],
            **{k: v for k, v in more.items() if v is not None}}


def device_spots(kind, name, source, doc, manual, plan, where):
    """Lines of one list -> spots, one for each residence or lot whose floors we have no plan of. `where` is their middle."""
    out, groups, missing = [], defaultdict(list), []
    day = doc["siteMapDate"]
    for i, row in enumerate(doc["rows"]):
        head, text = row["heading"], row["text"]
        b = manual["lines"].get(text, {}).get("building") or manual["headings"].get(head)
        lot = re.match(r"(Lot \d+) - (.*)", text)
        if not b:
            if (at := lot[1] if lot else head) in where:
                groups[at].append(lot[2] if lot else text)
            elif head not in manual["unplaced"]:
                print(f"NOTE: safety_manual.json does not have the heading {head}: its {name} is left out")
            continue
        for lev, room, add, note in line_places(b, text, plan):
            if note and note.startswith("Room"):
                missing.append((kind, b, text))
            if row.get("cut"):
                note = " ".join(filter(None, ("One landmark is left out here.", note)))
            fs = [fact("where", "Where", text, source, asOf=day, note=note)]
            if n := how_many(text):
                fs.append(fact("how-many", "How many there", n, source, asOf=day))
            out.append({"id": f"{kind}-{len(out):03}", "kind": kind, "name": ", ".join(filter(None, (name, plan[b][2], add))),
                        "building": b, **({"floor": f"{b}/F{lev}"} if lev else {}), **({"room": room} if room else {}), "findings": fs})
    for head, texts in groups.items():
        out.append({"id": f"{kind}-{re.sub(r'\W+', '-', head.lower())}", "kind": kind, "name": f"{name}{'s' if len(texts) > 1 else ''}, {head}",
                    "at": where[head], "findings": [fact("where", "Where", "; ".join(texts), source, asOf=day,
                                                         note="The pin is the middle of the place, not the device.")]})
    return out, missing


def door_findings(rows, building):
    """Building -> how many of its surveyed outside doors open by themselves or by a button, and worked at the survey. The doors are on
    the map already (scripts/fetch_amenities.py). building: a row's building code, or None."""
    by = defaultdict(list)
    for r in rows:
        if (b := building(r)) and r["Automatic"] in ("Yes", "No"):
            by[b].append(r)
    out = {}
    for b, rs in by.items():
        auto = [r for r in rs if r["Automatic"] == "Yes"]
        broken = sum(r["In_Working_Order"] == "No" for r in auto)
        out[b] = fact("automatic-doors", "Outside doors that open by themselves or by a button", f"{len(auto) - broken} of {len(rs)} surveyed", "doors",
                      method="doors", asOf=max(datetime.fromtimestamp(r["CreationDate"] / 1000, UTC).strftime("%Y-%m") for r in rs),
                      note=f"{broken} more did not work when surveyed." if broken else None) | {"mark": "signal"}
    return out


def washroom_places(rows, shapes, plan):
    """Room places with the two flags, and the printed rooms not on the plan."""
    out, missing = {}, []
    for r in rows:
        (x, z), = to_world([r["at"]])
        b = building_at(x, z, shapes) or near_building(x, z, shapes).get("near")
        rooms = re.split(r", ?", r["Description"])
        note = f"The map gives one answer for {len(rooms)} washrooms here." if len(rooms) > 1 else None
        for room in rooms:
            if not b or not (hit := plan_room(b, room, f"washroom {room}", plan[b][1])):
                missing.append(("washroom", b, room))
                continue
            out[f"{b} {hit[0]}"] = [fact("washroom-accessible", "Accessible washroom", r["Accessible"], "washrooms", note=note),
                                    fact("washroom-baby-change", "Baby change table", r["BabyChange"], "washrooms", note=note)]
    return out, missing


def middles():
    """Residence or lot name -> [lat, lon] of its middle."""
    ways = {e["osm"]: e for e in json.loads((DATA / "osm_all.json").read_text())["elements"] if "line" in e}
    out = {}
    for name, way in records("safety_manual")["residences"].items():
        lats, lons = zip(*ways[way]["line"])
        out[name] = [round((min(lats) + max(lats)) / 2, 6), round((min(lons) + max(lons)) / 2, 6)]
    for lot in json.loads((DATA / "parking.json").read_text())["lots"]:
        out[lot["name"]] = [round(lot["lat"], 6), round(lot["lon"], 6)]
    return out


def drill_time(points):
    """("September", "2026") of the drills listed, whose days come without a year: the newest one in which most fall on their weekday."""
    read = int(points["read"][:4])
    days = [m.groups() for r in points["rows"] if (m := re.match(r"(\w+day), (\w{3})\w*\.? (\d+)", r["drill"]))]
    if not days:
        return None, str(read)
    fits = lambda y: sum(datetime.strptime(f"{m} {d} {y}", "%b %d %Y").strftime("%A") == weekday for weekday, m, d in days)  # noqa: E731
    year = max(range(read, read - 5, -1), key=fits)
    return datetime.strptime(days[0][1], "%b").strftime("%B"), str(year)


def main():
    aeds, phones, points = records("aeds"), records("help_phones"), records("assembly_points")
    month, year = drill_time(points)
    doors, rooms, manual, plan = records("exterior_doors"), records("washrooms_map_for_all"), records("safety_manual"), plans()
    shapes, where = footprints(json.loads((DATA / "campus.json").read_text())["buildings"]), middles()

    def source(name, doc, made):
        return {"name": name, "url": doc["source"], "licence": None, "read": doc["read"], "made": made}

    def dates(doc):
        return f"Page last changed {doc['siteMapDate']} by the site map; its own tag says {doc['pageTagDate']}"

    sources = {
        "aeds": source("University of Calgary Campus Security, AED locations", aeds, dates(aeds)),
        "phones": source("University of Calgary Campus Security, Help Phones", phones, dates(phones)),
        "safewalk": source("University of Calgary Campus Security, Safewalk", {"source": SAFEWALK, "read": "2026-12-21"}, "Page last changed 2022-03-01 by the site map"),
        "assembly": source("University of Calgary Emergency Management, Assembly Points and Evacuation Maps", points, f"Lists the {month} {year} drills" if month else None),
        "doors": source("UCalgary Map For All, Exterior_Door layer", doors, "Surveyed February to April 2024"),
        "washrooms": source("UCalgary Map For All, Washrooms layer", rooms, None),
    }
    places, missing = washroom_places(rooms["rows"], shapes, plan)
    by_code = {manual["assembly"].get(r["building"], {}).get("building", r["code"]): r["point"] for r in points["rows"]}
    for b in plan:
        places[b] = [fact("assembly-point", "Where to gather when it is evacuated", by_code.get(b), "assembly", asOf=year if b in by_code else None)]
    places["campus"] = [
        fact("safewalk", "Safewalk", "Free, 24 hours a day: call 403-220-5333 or use any campus help phone", "safewalk", asOf="2022-03-01"),
        fact("help-phone-use", "Using a help phone", "Push the button to reach the Security Operations Centre. They can tell where you are calling from",
             "phones", asOf=phones["siteMapDate"]),
        *([fact("aed-pad-recall", "AED pad recall", "The AED page warns of a fault in Philips M5071A and M5072A pads, and says every emergency box holds instructions",
                "aeds", asOf=aeds["siteMapDate"], note="The page does not say when the warning was written or whether it is over.")] if aeds["padWarning"] else []),
    ]

    def beside(row):
        (x, z), = to_world([row["at"]])
        return building_at(x, z, shapes) or near_building(x, z, shapes).get("near")

    for b, f in door_findings(doors["rows"], beside).items():
        places[b] = [*places.get(b, []), f]
    methods = {"doors": {"formula": "The surveyed outside doors in or right beside the building, counted. Doors the survey left blank are not in either number.",
                         "check": None, "wrongIf": "The survey missed doors, or a door was changed since 2024."}}
    spots = []
    for kind, name, src, doc in (("aed", "AED", "aeds", aeds), ("help-phone", "Help phone", "phones", phones)):
        got, gone = device_spots(kind, name, src, doc, manual, plan, where)
        spots, missing = spots + got, missing + gone
    for row in missing:
        print("not on the plan:", *row, sep=" | ")
    findings.write("safety", "Safety and access", sources, methods, places, spots)


if __name__ == "__main__":
    main()
