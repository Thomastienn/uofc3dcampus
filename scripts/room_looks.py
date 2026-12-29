"""What classrooms look like, read by eye off the photos of UCalgary's Classroom Search Tool (local/refs/rooms/gar, not ours to
commit): data/interiors/looks/<CODE>.json, drawn in Explore 3D (viewer/src/explore/indoor/surfaces/looks.ts).

    python3 -I scripts/room_looks.py sample <picture> <x> <y> [<white x> <white y>]   the colour there, and as it would be in white light
    python3 -I scripts/room_looks.py check [<CODE>...]                                every file, or these, against the shape below

One room: walls {all, front, back, left, right: {kind, color, rail, dado}}, floor and ceiling {kind, color}, table, chair, boards, lamps,
layout, windows, doors, photos, sure, note. `front` is the wall with the main board, `left` and `right` as seen from the seats facing it.
A colour is that of the paint, not of the picture: the lamps' tint taken out. What no photo shows is left out, never guessed.
"""

import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOOKS = os.path.join(ROOT, "data", "interiors", "looks")
SIDES = {"front", "back", "left", "right"}
KINDS = {
    "wall": {"paint", "block", "brick", "boards", "panel", "concrete"},
    "floor": {"carpet", "vinyl", "tile", "poured", "terrazzo", "wood"},
    "ceiling": {"tiles", "open", "smooth", "slats", "coffers"},
}
ONE_OF = {
    "boards": {"white", "black", "green", "both", "none"},
    "lamps": {"panels", "strips", "spots"},
    "layout": {"rows", "pods", "u", "boardroom", "tiered"},
    "sure": {"high", "low"},
}
HEX = re.compile(r"#[0-9a-f]{6}$")
FIELDS = {"walls", "floor", "ceiling", "table", "chair", "windows", "doors", "photos", "note", *ONE_OF}


def surface(at, kind, s, extra=()):
    if not isinstance(s, dict):
        return [f"{at}: not an object"]
    out = [f"{at}: unknown field {k}" for k in s.keys() - {"kind", "color", *extra}]
    if s.get("kind") not in KINDS[kind]:
        out.append(f"{at}: kind {s.get('kind')!r} is none of {sorted(KINDS[kind])}")
    return out + [f"{at}.{k}: {s.get(k)!r} is not #rrggbb" for k in ("color", *extra) if (k == "color" or k in s) and not HEX.match(str(s.get(k)))]


def wrong(at, r):
    """What is wrong with one room, in words."""
    out = [f"{at}: unknown field {k}" for k in r.keys() - FIELDS]
    walls = r.get("walls", {})
    if walls and "all" not in walls:
        out.append(f"{at}.walls: no `all`, the walls the others differ from")
    for side, w in walls.items():
        out += surface(f"{at}.walls.{side}", "wall", w, ("rail", "dado")) if side in SIDES | {"all"} else [f"{at}.walls: unknown side {side}"]
    for k in ("floor", "ceiling"):
        out += surface(f"{at}.{k}", k, r[k]) if k in r else []
    out += [f"{at}.{k}: {r[k]!r} is not #rrggbb" for k in ("table", "chair") if k in r and not HEX.match(str(r[k]))]
    out += [f"{at}.{k}: {r[k]!r} is none of {sorted(v)}" for k, v in ONE_OF.items() if k in r and r[k] not in v]
    out += [f"{at}.{k}: {r[k]!r} is not a list of sides" for k in ("windows", "doors") if k in r and not (isinstance(r[k], list) and set(r[k]) <= SIDES)]
    if not r.get("photos"):
        out.append(f"{at}: names no photo")
    if r.get("sure") not in ONE_OF["sure"]:
        out.append(f"{at}: says not how sure it is")
    return out


def check(codes):
    names = sorted(n for n in os.listdir(LOOKS) if n.endswith(".json") and (not codes or n[:-5] in codes))
    out = [f"{c}: no file" for c in codes if f"{c}.json" not in names]
    for n in names:
        with open(os.path.join(LOOKS, n)) as f:
            rooms = json.load(f)
        with open(os.path.join(ROOT, "data", n)) as f:
            labels = {str(s.get("label")).upper() for floor in json.load(f)["floors"] for s in floor["spaces"]}
        for room, r in rooms.items():
            out += wrong(f"{n[:-5]} {room}", r) + ([] if room in labels else [f"{n[:-5]} {room}: no room of that number on the plans"])
    return out


def sample(picture, x, y, white=None):
    def patch(px, py):
        got = subprocess.run(["magick", picture, "-crop", f"17x17+{max(0, px - 8)}+{max(0, py - 8)}", "+repage", "-resize", "1x1!", "-depth", "8", "rgb:-"], capture_output=True, check=True)
        return list(got.stdout[:3])

    raw = patch(x, y)
    print("as pictured", "#%02x%02x%02x" % tuple(raw))
    if white:
        ref = patch(*white)
        print("in white light", "#%02x%02x%02x" % tuple(min(255, round(238 * c / max(w, 1))) for c, w in zip(raw, ref)))


if __name__ == "__main__":
    if len(sys.argv) in (5, 7) and sys.argv[1] == "sample":
        n = [int(v) for v in sys.argv[3:]]
        sample(sys.argv[2], n[0], n[1], n[2:] or None)
    elif len(sys.argv) > 1 and sys.argv[1] == "check":
        bad = check(sys.argv[2:])
        print("\n".join(bad) or "all good")
        sys.exit(bool(bad))
    else:
        sys.exit(__doc__)
