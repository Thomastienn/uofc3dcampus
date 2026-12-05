"""Room uses for the bake: local/astra/RoomList.xlsx (UCalgary Astra room list, exported by hand while signed in) and
local/refs/rooms/gar/rooms.json (scraped UCalgary Classroom Search Tool pages) -> local/astra/rooms.json, read by
viewer/bake/bake.ts when present. Both inputs stay local (not ours to commit), so the output does too.

    python3 -I scripts/astra_rooms.py

Output: {"<building id> <room label upper-case>": {use, cap, [desk, chair, tiered, podium, desks, boards, screens]}}.
"""

import json
import os
import re

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOCAL = os.path.join(ROOT, "local")

# The Classroom Search Tool's desk type, where its own photos show otherwise (local/refs/rooms/gar/LAYOUTS.md)
DESK_FIX = {"EDC 384": "combination movable", "SA 121": "combination movable", "SA 235": "combination movable"}


def num(v):
    m = re.match(r"\s*(\d+)", str(v or ""))
    return int(m.group(1)) if m else 0


def main():
    out = {}
    rows = list(openpyxl.load_workbook(os.path.join(LOCAL, "astra", "RoomList.xlsx"), read_only=True).active.iter_rows(values_only=True))
    for room, code, campus, use, cap in rows[1:]:
        if campus != "MAIN" or not room or "(EXPIRED)" in room.upper() or " " not in room:
            continue
        label = room.split(" ", 1)[1].strip().upper()
        out[f"{code} {label}"] = {"use": (use or "").strip(), "cap": num(cap)}
    gar = os.path.join(LOCAL, "refs", "rooms", "gar", "rooms.json")
    for g in json.load(open(gar)) if os.path.exists(gar) else []:
        key = g["room"].upper()
        o = g.get("other", {})
        r = out.setdefault(key, {"use": "", "cap": g.get("capacity") or 0})
        r.update({
            "desk": DESK_FIX.get(key, g.get("deskTypeNorm") or ""),
            "chair": g.get("chairTypeNorm") or "",
            "room": g.get("roomTypeNorm") or "",
            "tiered": g.get("tiered") == "Yes",
            "podium": "No Podium" not in (g.get("podium") or "No Podium"),
            "desks": num(o.get("deskCount")),
            "boards": num(o.get("blackboardCount")) + num(o.get("whiteboardCount")),
            "screens": num(o.get("projectorScreenCount")),
        })
    with open(os.path.join(LOCAL, "astra", "rooms.json"), "w") as f:
        json.dump(out, f, indent=0, sort_keys=True)
    print(len(out), "rooms,", sum("desk" in r for r in out.values()), "with Classroom Search Tool detail")


main()
