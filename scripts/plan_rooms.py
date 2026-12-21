"""Rooms as public pages print them -> the room on our plans. Imported by build_units.py and instructor_match.py."""
import json
import re

from findings import DATA, buildings

# Names pages use for a building our plans have a code for. A name that covers several plan buildings is left out: "Craigie Hall
# 310" or "Engineering 231" does not say which block.
NAMES = {
    "scurfield hall": "SH", "mathison hall": "MTH", "social sciences": "SS", "social science": "SS", "biological sciences": "BI", "earth sciences": "ES",
    "science a": "SA", "science b": "SB", "science theatres": "ST", "math sciences": "MS", "math science": "MS", "mathematical sciences": "MS",
    "murray fraser hall": "MFH", "professional faculties": "PF", "administration": "AD", "admin": "AD", "education tower": "EDT",
    "education classroom block": "EDC", "education block": "EDC", "macewan hall": "MH", "macewan student centre": "MSC",
    "taylor family digital library": "TFDL", "taylor institute": "TI", "kinesiology a": "KNA", "kinesiology b": "KNB", "reeve theatre": "RT", "rozsa centre": "RC",
    "mackimmie tower": "MT", "hunter student commons": "HNSC", "information and communications technology": "ICT", "ict": "ICT",
    "art building": "AB", "arts building": "AB", "mechanical engineering building": "MEB", "engineering a block": "ENA", "engineering b block": "ENB", "engineering c block": "ENC",
    "engineering d block": "END", "engineering e block": "ENE", "engineering f block": "ENF", "engineering g block": "ENG",
}
BLOCKS = {f"{two} {x}": two + x for two, xs in (("CH", "CDEFG"), ("EN", "ABCDEFG"), ("KN", "AB")) for x in xs}


def plans():
    """{building code: room labels on its plans}."""
    out = {}
    for code in buildings():
        doc = json.loads((DATA / f"{code}.json").read_text())
        out[code] = {s["label"] for f in doc["floors"] for s in f["spaces"] if s.get("label")}
    return out


def on_plan(room, labels):
    """The plan's own label for a printed room number: "07" is "7", "706-015" is inside "706", "350-8" inside "350". None when
    the plan has neither the room nor the one it is part of."""
    bare = room.upper().replace(" ", "")
    by_bare = {label.upper().lstrip("0"): label for label in sorted(labels, reverse=True)}
    for want in (bare, bare.replace("-", ""), re.sub(r"-.*", "", bare), re.match(r"\d*", bare)[0]):
        if want in labels:
            return want
        if want.lstrip("0") in by_bare and want.strip("0"):
            return by_bare[want.lstrip("0")]
    return None


def tidy(text, codes):
    """Undo what gluing a page's pieces does to a location: "MacKimmie TowerMT 403", "Engineering F Block335", "Craigie Hall D 414"."""
    text = re.sub(r"\s+", " ", text.replace(" ", " "))
    text = re.sub(rf"([a-z])(?=(?:{'|'.join(sorted(codes, key=len, reverse=True))})[ -]?\d)", r"\1 ", text)
    return re.sub(r"Craigie Hall,? ?(?:Room )?([C-G])[ -]*(?=\d)", r"CH\1 ", text)


def read_room(text, codes):
    """[(building code, room as printed)] a location names, in order. A building without a room gives (code, None): by its full
    name, or by its code where a room number follows that our plans never use ("HRIC 4C62"). Calgary's "AB" is not a building."""
    text = tidy(text, codes)
    names = "|".join(sorted({*codes, *BLOCKS}, key=len, reverse=True))
    number = r"(?:room |rm\.? ?|office |suite )?#?(\d{1,4}(?:(?: ?[A-Z]|[a-z])(?![A-Za-z0-9]))?(?:-(?:\d{1,3}|[A-Z]))?)(?![\dA-Za-z])"
    aside = r"(?: ?\([^)]*\))?[ ,:–)-]{0,3}"
    found = []
    for m in re.finditer(rf"(?<![A-Za-z])({names}){aside}{number}", text):
        found.append((m.start(), BLOCKS.get(m[1], m[1]), m[2]))
    for m in re.finditer(rf"(?<![A-Za-z])({'|'.join(sorted(NAMES, key=len, reverse=True))})(?: building| bldg\.?)?{aside}{number}", text, re.I):
        found.append((m.start(), NAMES[m[1].lower()], m[2]))
    if not found:
        found = [(m.start(), m[1], None) for m in re.finditer(rf"(?<![A-Za-z])({names})(?=[ -]?[A-Z0-9]{{0,3}}\d)", text) if m[1] != "AB"]
        found += [(m.start(), NAMES[m[1].lower()], None) for m in re.finditer(rf"(?<![A-Za-z])({'|'.join(NAMES)})(?![A-Za-z])", text, re.I)]
    return list(dict.fromkeys((code, room and room.replace(" ", "").upper()) for _, code, room in sorted(found, key=lambda f: f[0])))
