"""The printers students may use: where they are, what a side costs and how to print, copy and pay -> data/printers.json.

Usage: python3 scripts/fetch_printers.py   (then fetch_places.py, which makes each spot a place of data/places.json)

Reads the IT help article that lists them, whose site's robots.txt bars programs (owner's decision, 2027-01-02: one request a run, at most two a week), and
three answers of the library.
- blackWhite, colour: dollars a printed side; email, setup: where to send a file, and where to add the printer to a phone; account: where to
  add money; book: where a visitor books a library computer.
- send, collect, copy, load, guest: how to, in our words (SAYS), each only while its page still says it.
- spots: name as the article prints it, title ours; b, floorId, room: ours, or null; near: the article's words on where in it; x, z: world
  metres; precision as in fetch_places.py; guess: why we think it is on that floor, where the article does not say
  which; why: what kept it off the map, and then no x, z.
A page that is worded anew stops the script, so the last good file stays. A new line of the list that we cannot place is kept, with `why`.
"""

import datetime
import json
import re
import sys
from pathlib import Path

from shapely.geometry import shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from campus_places import middle  # noqa: E402
from fetch_lockers import flat, get  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "printers.json"
IT = "https://ucalgary.service-now.com/kb_view.do?sys_kb_id=5df1bd731325b6c08246f7b2e144b00c"
PRINT, LOAD, COPY = (f"https://library.ucalgary.ca/frequently-asked-questions/question/{n}" for n in (75502, 76183, 160279))
CREDITS = [("Student printers", "UCalgary Information Technologies: Student Printing", IT),
           ("Printing at the library, and guest cards", "UCalgary Libraries: How do I print from the library computers?", PRINT),
           ("Adding money for printing", "UCalgary Libraries: How do I load money onto my Unicard?", LOAD),
           ("Copying", "UCalgary Libraries: How do I photocopy at the library?", COPY)]
LEAST = 9  # lines of the list: 18 in January 2027, and fewer than half is a page that changed
# What a card says -> (our words, the page, what it must still say for them to hold)
SAYS = {
    "send": [
        ("Email: attach the file, from your @ucalgary address. Prints black and white, on both sides.", IT, [r"with your document attached", r"All emailed jobs print as black and white and double sided"]),
        ("Phone or laptop: on AirUC Wi-Fi, add the printer from its setup page. Prints in colour too.", IT, [r"iOS, Android, laptop", r"only works from on campus \(AirUC secure wifi\) and allows colour"]),
        ("Lab or library computer: print to “Student”.", IT, [r"Select the printer named \"Student\"", r"TFDL, and most computer labs"]),
    ],
    "collect": [
        ("Tap your Unicard on the reader, at the top right of the printer.", PRINT, [r"tap your Unicard on the card reader on the RIGHT of the top"]),
        ("Choose Print Release, then your file.", PRINT, [r"Select Print Release to open your jobs"]),
        ("Tap the card again to log out.", PRINT, [r"Tap card again or select LOGOUT"]),
    ],
    "copy": [
        ("Tap your Unicard, choose Copier, put the page on the glass or in the feeder, and press Start. Log out when done.", COPY, [r"Select Copier option", r"document feeder or open lid", r"Hit START", r"touch LOGOUT", r"\.08 for B/W and ?\.20 for colour"]),
    ],
    "load": [
        ("Online, by credit card, under My Account.", LOAD, [r"using a credit card by visiting the Unicard Homepage and selecting My Account"]),
        ("Cash, at the red Unicard machines: TFDL floor 1, outside the Bookstore in MacEwan Student Centre, and purEATery in HSC.", LOAD, [r"cash to load money.*red Unicard machines", r"1st floor of the TFDL, outside the Bookstore in MacEwan Student Cent\w+, and new purEATery in HSC"]),
        ("Cash or card, at the Campus Service Centre in International House.", LOAD, [r"debit/credit cards at the Campus Service Centre located in the main lobby of International House"]),
    ],
    "guest": [
        ("Only in TFDL. Book a library computer first.", PRINT, [r"Other users may also print in the TFDL", r"must reserve a computer workstation"]),
        ("Buy a guest card for $1, cash only and no change, at the red machine on floor 1, and add money to it.", PRINT, [r"Guest cards cost \$1 and", r"Only cash", r"first floor of the TFDL", r"does not provide change"]),
        ("Get a guest login at the service desk.", PRINT, [r"Obtain a Guest Login from the service desk"]),
        ("This works only in the hours on the booking page.", PRINT, [r"limits other users.{1,3}access to printing to the hours set forth on the above-linked booking page"]),
        ("To copy: swipe the guest card, press Login, then Copier.", COPY, [r"with a Guest Unicard", r"Swipe Guest Unicard on the Ricoh printer", r"Press login"]),
    ],
}
# A line that names no room, without its brackets -> our building, its floor, what we call it, and why where the floor is a guess. Read by hand on 2027-01-02.
FLOORS = {
    "Dining Centre 02": ("DC", "B1", "Printer (Dining Centre 02)", "The list says only “Dining Centre 02”. The rooms numbered 02 are in the basement."),
    "Downtown Campus - 2nd floor": ("DTC", "02", "Printer (DTC, floor 2)", None),
    "SH Basement": ("SH", "01", "Printer (SH, basement)", "The list says “Basement”. Floor 01 is the lowest on our plans."),
    "TFDL": ("TFDL", "01", "Printers (TFDL, every floor)", None),  # one place for its every floor, where LOAD has the Printer Stations area
}


def says_all(pages):
    """SAYS, once every page still says what each line goes by."""
    texts = {url: flat(re.sub(r"(?s)<(script|style)\b.*?</\1>", " ", page)).replace("“", '"').replace("”", '"') for url, page in pages.items()}
    for url, claims in [(url, claims) for lines in SAYS.values() for _, url, claims in lines] + [(PRINT, ["at least one printer on every floor of the TFDL", "Look for the Printer Station signs"])]:
        for c in claims:
            need(c, texts[url], c)
    return {k: [say for say, _, _ in lines] for k, lines in SAYS.items()}


def need(pattern, text, what):
    m = re.search(pattern, text, re.I | re.S)
    if not m:
        raise SystemExit(f"the printing pages no longer say {what!r}: nothing written")
    return m


def article(page):
    """The IT article -> (its prices and addresses, the lines of its list)."""
    body = need(r'<article id="article"[^>]*>(.*?)</article>', page, "the article")[1]
    text = flat(body)
    price = need(r"charge (\d+) cents per page for black and white and (\d+) cents per page for colour", text, "the price")
    need(r"black and white page double sided .{,80}you will be charged", text, "that the price is for a side")
    listed = [flat(x) for x in re.findall(r"(?s)<li\b[^>]*>(.*?)</li>", need(r"only works at specific printers at these locations.*", body, "where they are")[0])]
    if len(listed) < LEAST:
        raise SystemExit(f"{len(listed)} places in the list of printers: nothing written")
    return {"blackWhite": int(price[1]) / 100, "colour": int(price[2]) / 100,
            "email": need(r"[\w.]+@ucalgary\.ca", text, "where to email a file")[0],
            "setup": need(r"https://[\w.:-]+/setup", text, "where to add the printer")[0]}, listed


def place_line(line, campus, towers):
    """A line of the list -> its spot, without an id."""
    from build_layout import to_world
    what, near = re.fullmatch(r"(.+?)(?: \((.+)\))?", line).groups()
    near = near and near[0].upper() + near[1:]

    def spot(title, b=None, floor=None, room=None, at=None, precision="building", near=near, **more):
        return {"name": line, "title": title, "b": b, "floorId": floor, "room": room, **({"near": near} if near else {}),
                **({"x": round(float(at[0]), 1), "z": round(float(at[1]), 1), "precision": precision} if at is not None else {}), **more}

    if what in FLOORS:
        b, level, title, guess = FLOORS[what]
        return spot(title, b, campus.floor(b, level), at=campus.layout[b]["center"], near="By the Printer Station signs" if b == "TFDL" else near, **({"guess": guess} if guess else {}))
    if m := re.fullmatch(r"([A-Z]{2,5}) (\w*\d\w*)( hallway)?", what, re.I):
        b, number, hall = m.groups()
        number = number.lstrip("0")
        # a hallway is the number of a room beside it with a Z
        if b in campus.buildings and (hit := campus.room(b, number + "Z" if hall else number)):
            fid, label, x, z = hit
            return spot(f"Printer ({b} {number}{hall.lower() if hall else ''})", b, fid, label, (x, z), "room")
        return spot(f"Printer ({what})", why="no such room on our plans")
    if m := re.fullmatch(r"(Crowsnest Hall) Lobby", what):
        (x, z), = to_world([middle("CR")])
        return spot(f"Printer ({m[1]})", at=(x, z), near="Lobby")
    if what in towers:
        name, address, (lat, lon) = towers[what]
        (x, z), = to_world([[lat, lon]])
        return spot(f"Printers ({name})", at=(x, z), address=address)
    return spot(f"Printer ({what})", why="a line we have not placed")


def tower(code="UCDC1"):
    """The downtown building with no floor plan, off data/facilities.json: {code: (name, address, (lat, lon))}."""
    for f in json.loads((DATA / "facilities.json").read_text())["features"]:
        a = f["attributes"]
        if a["BLD_ID"] == code:
            c = shape(f["geometry"]).representative_point()
            return {code: (a["BuildingName"].removeprefix("University of Calgary "), a["BuildingAddress"], (c.y, c.x))}
    return {}


def places(campus):
    """-> (the spots as places of data/places.json, their credit), for fetch_places.py. One we could not place is no place."""
    doc = json.loads(OUT.read_text())
    out = []
    for s in doc["spots"]:
        if s.get("why"):
            continue
        name = campus.buildings[s["b"]]["names"][0] if s["b"] else ", ".join(filter(None, [s.get("address"), s.get("near")])).replace("Floors", "floors")
        out.append({"id": s["id"], "name": s["title"], "kind": "printer", "b": s["b"], "floorId": s["floorId"], "room": s["room"], "x": s["x"], "z": s["z"],
                    "precision": s["precision"], "source": doc["credits"][0]["what"], **({"note": name} if name else {})})
    return out, doc["credits"][0]


def main():
    from fetch_places import Campus, slug
    pages = {url: get(url) for _, _, url in CREDITS}
    use, listed = article(pages[IT])
    campus, towers = Campus(), tower()
    spots = [{"id": slug(s["title"], None), **s} for s in (place_line(line, campus, towers) for line in listed)]
    if len({s["id"] for s in spots}) < len(spots):
        raise SystemExit("two printers with one name: nothing written")
    today = datetime.date.today().isoformat()
    doc = {"formatVersion": 1, "read": today, "credits": [{"what": w, "source": s, "url": u, "read": today} for w, s, u in CREDITS],
           **use, "account": need(r'href="(https://[^"]+/unicard/my-account)"', pages[LOAD], "where to add money")[1],
           "book": need(r'href="(https://workrooms[^"]+)"[^>]*>[^<]*booking page', pages[PRINT], "where to book a computer")[1],
           **says_all(pages), "spots": spots}
    OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    for s in spots:
        if s.get("why"):
            print(f"NOTE: a printer not on the map, {s['name']}: {s['why']}")
    print(f"{len(spots)} printers listed; {use['blackWhite']} and {use['colour']} dollars a side")


if __name__ == "__main__":
    main()
