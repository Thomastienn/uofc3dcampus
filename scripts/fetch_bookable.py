#!/usr/bin/env python3
"""The library's bookable spaces (Springshare LibCal at workrooms.ucalgary.ca) and engineering's study rooms (its own LibCal) -> data/bookable.json.

Usage: python3 scripts/fetch_bookable.py

Every item the booking pages list, with all the fields the page gives it, grouped as the library groups them. The
library hides some groups from its menus (meeting rooms, the adaptive workroom...): those are found through the
availability grid of a whole location (gid=0) and kept with "listed": false. A group with a page of its own
(/reserve/...) carries its address ("page") and what it says above the grid ("about").

Per group, the booking form is read by adding one free slot to a cart and asking for the form, as the page does.
Nothing is submitted: the held slot lapses on its own after a few minutes. Which rooms on our plans the items are in
is not here: src/booking/match.ts matches room numbers, data/bookable_manual.json holds the rest.
"""
import datetime
import html as entities
import http.cookiejar
import json
import re
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BASE = "https://workrooms.ucalgary.ca"
PAGES = ["/reserve/workrooms", "/spaces?lid=0", "/reserve/eeel"]  # the pages the library links to; EEEL's from its FAQ 207146
# engineering's rooms, booked after a UCalgary sign-in; its workshops and labs, for trained members, are left out. Its hidden rooms
# show free hours, but their own pages say "temporarily unavailable", so only what its pages list is kept.
SCHULICH, SCHULICH_PAGES = "https://schulich.libcal.com", ["/reserve/studyrooms", "/reserve/clubs-meeting-room"]
AHEAD = 21  # days: some groups open weeks after the holidays
OUT = Path(__file__).resolve().parent.parent / "data" / "bookable.json"


class Site:
    def __init__(self, base=BASE):
        self.base = base
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def get(self, path, data=None, referer=None):
        time.sleep(10)  # the crawl delay its robots.txt asks for
        body = urllib.parse.urlencode(data, doseq=True).encode() if data is not None else None
        # LibCal answers 403 without a Referer
        h = {"User-Agent": "Mozilla/5.0", "Referer": referer or self.base + PAGES[0], "X-Requested-With": "XMLHttpRequest"}
        return self.op.open(urllib.request.Request(self.base + path, data=body, headers=h)).read().decode()


def flat(d, p=""):
    """PHP-style form fields: {"a": {"b": 1}} -> [("a[b]", 1)]."""
    if isinstance(d, dict):
        return [x for k, v in d.items() for x in flat(v, f"{p}[{k}]" if p else k)]
    if isinstance(d, list):
        return [x for i, v in enumerate(d) for x in flat(v, f"{p}[{i}]")]
    return [(p, "" if d is None else d)]


def js_value(v):
    v = v.strip().rstrip(",")
    try:
        return json.loads(v)
    except ValueError:
        return v


def resources(html):
    """The page's resource list: one {field: value} per item, every field as the page writes it."""
    out = []
    for block in re.findall(r'\{(\s*id: "eid_\d+",.*?)\}', html, re.S):  # resources.push({...}) or resources = [{...}]
        item = {}
        for k, v in re.findall(r"^\s*(\w+):\s*(.+?),?\s*$", block, re.M):
            item[k] = js_value(v)
        if "eid" in item:
            out.append(item)
    return out


def options(html, sid):
    m = re.search(rf'<select[^>]*id="{sid}"[^>]*>(.*?)</select>', html, re.S)
    return {int(v): re.sub(r"\s+", " ", t).strip() for v, t in re.findall(r'value="(\d+)"[^>]*>([^<]+)', m.group(1))} if m else {}


def hidden(slots, known, lid, before=()):
    """The items of a location's grid that no menu lists, and those the last run found (before): a group closed for the holidays
    shows no slot. A location with no slot at all cannot be read, and a file made then would lose its hidden groups and the forms."""
    assert slots, f"location {lid} opens on none of the next {AHEAD} days: run again once it does"
    return sorted(({s["itemId"] for s in slots} | set(before)) - set(known))


def as_shown(html):
    """The form without the inputs its own script takes out before a visitor sees it (traps for robots, named "Zip", "DOB"...)."""
    for box in re.findall(r'getElementById\("([^"]+)"\);\s*element\.parentNode\.removeChild', html):
        html = re.sub(rf'<div[^>]*id="{re.escape(box)}".*?</div>', "", html, flags=re.S)
    return html


def questions(html):
    """What the form asks beside name and email, in its words: a trailing * marks the ones to answer."""
    text = lambda h: re.sub(r"\s+", " ", entities.unescape(re.sub(r"<[^>]+>", " ", h))).strip()
    out = []
    for block in re.split(r'(?=<div[^>]*class="[^"]*\bs-lc-eq-q\d+)', html)[1:]:
        label = text(re.search(r"<(label|legend)[^>]*>(.*?)</\1>", block, re.S)[2])
        tag, name = re.search(r'<(input|select|textarea)[^>]*?name="(q\d+(?:\[\])?)"', block).groups()
        kind = re.search(r'<input[^>]*type="(\w+)"', block)[1] if tag == "input" else tag
        if kind in ("radio", "checkbox"):
            options = [entities.unescape(v) for v in re.findall(rf'<input[^>]*name="{re.escape(name)}"[^>]*value="([^"]*)"', block)]
        else:
            options = [text(t) for a, t in re.findall(r"<option([^>]*)>(.*?)</option>", block, re.S) if 'value=""' not in a]
        out.append({"name": name, "label": label.rstrip("* "), "kind": kind, "options": options, "required": label.endswith("*")})
    return out


def domains(html):
    """The email endings the form's script accepts, as it writes them: "@ucalgary.ca" or "ucalgary.ca"."""
    return re.findall(r"email\.search\(/(@?[^/]+)/i\)", html)


def form(site, lid, gid, slot, d0, d1):
    """The form the library asks for when booking this group: field names, which are required, its questions, email domains."""
    ref = f"{site.base}/spaces?lid={lid}&gid={gid}"
    add = dict(eid=slot["itemId"], seat_id=0, gid=gid, lid=lid, start=slot["start"][:16], checksum=slot["checksum"])
    a = json.loads(site.get("/spaces/availability/booking/add", flat(dict(add=add, lid=lid, gid=gid, start=d0, end=d1)), ref))
    bk = [{k: b.get(k) for k in ["id", "eid", "seat_id", "gid", "lid", "start", "end", "checksum"]} for b in a["bookings"]]
    t = json.loads(site.get("/ajax/space/times", flat(dict(patron="", patronHash="", returnUrl="/", bookings=bk, method=11)), ref))
    html = as_shown(t.get("html", ""))
    tags = re.findall(r"<(?:input|select|textarea)[^>]*>", html)
    names = lambda req: list(dict.fromkeys(n for tag in tags if not req or "required" in tag for n in re.findall(r'name="([^"]+)"', tag)))
    terms = re.search(r'id="s-lc-eq-terms".*?</form>', html, re.S)
    return {
        "fields": names(False),
        "required": names(True),
        "questions": questions(html),
        "emailDomains": domains(html),
        "redirect": t.get("redirect"),  # set when the library sends the patron to sign in first
        "limitIssues": a.get("limitIssues"),
        "endOptions": len(a["bookings"][0].get("options") or []) if a["bookings"] else 0,
        "terms": re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", terms.group(0))).strip() if terms else None,
    }


def gather(site, pages, last, unlisted=True):
    """The groups with their forms, and the items, of one LibCal site. last: the file of the last run. unlisted: with what its menus hide."""
    today = datetime.date.today()
    d0, d1 = today.isoformat(), (today + datetime.timedelta(days=AHEAD)).isoformat()
    items, groups, locations = {}, {}, {}
    held = {g["gid"]: g["form"] for g in last["groups"]}
    off_menu = {g["gid"] for g in last["groups"] if not g["listed"]}
    for page in pages:
        html = site.get(page)
        locations.update(options(html, "lid"))
        own = {"listed": True}
        if page.startswith("/reserve/"):
            about = re.search(r'id="s-lc-group-description".*?>(.*?)</div>', html, re.S)
            own |= {"page": site.base + page, "about": re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", about[1])).strip() if about else None}
        for r in resources(html):
            items[r["eid"]] = r
            groups.setdefault((r["lid"], r["gid"]), {"name": r.get("grouping"), **own})
    for lid in sorted({lid for lid, _ in groups}) if unlisted else []:  # hidden groups: in a location's full grid, not in its menus
        grid = json.loads(site.get("/spaces/availability/grid", dict(lid=lid, gid=0, eid=-1, seat=0, seatId=0, zone=0, start=d0, end=d1, pageIndex=0, pageSize=100)))
        for eid in hidden(grid["slots"], items, lid, [i["eid"] for i in last["items"] if i["lid"] == lid and i["gid"] in off_menu]):
            found = resources(site.get(f"/space/{eid}"))
            for r in found:
                items[r["eid"]] = r
                groups.setdefault((r["lid"], r["gid"]), {"name": r.get("grouping"), "listed": False})
    for (lid, gid), g in sorted(groups.items()):
        grid = json.loads(site.get("/spaces/availability/grid", dict(lid=lid, gid=gid, eid=-1, seat=0, seatId=0, zone=0, start=d0, end=d1, pageIndex=0, pageSize=100)))
        free = [s for s in grid["slots"] if "className" not in s]
        g.update(lid=lid, gid=gid, location=locations.get(lid), items=sum(1 for i in items.values() if i["gid"] == gid))
        # no free hour: the form of the last run, as the app offers no booking for a group without one (viewer/src/booking/match.ts)
        g["form"] = form(site, lid, gid, free[len(free) // 2], d0, d1) if free else held.get(gid)
    return list(groups.values()), list(items.values())


def schulich(last):
    groups, items = gather(Site(SCHULICH), SCHULICH_PAGES, last, unlisted=False)
    return [{**g, "site": SCHULICH} for g in groups], items


if __name__ == "__main__":
    today, last = datetime.date.today(), json.loads(OUT.read_text())
    with ThreadPoolExecutor() as pool:  # two servers, each at its own pace
        found = list(pool.map(lambda read: read(last), [lambda l: gather(Site(), PAGES, l), schulich]))
    groups, items = [g for gs, _ in found for g in gs], [i for _, its in found for i in its]
    out = {
        "source": BASE + PAGES[0],
        "fetched": today.isoformat(),
        "note": "University of Calgary Libraries booking system (Springshare LibCal) and Schulich School of Engineering's, fetched " + today.isoformat()
                + ". Items with every field the page gives; groups with the form each one asks for (read, never submitted).",
        "groups": groups,
        "items": sorted(items, key=lambda i: (i["lid"], i["gid"], i["eid"])),
    }
    assert len(items) > 40 and any(g["name"] == "Workrooms" and g["items"] == 20 for g in groups), "the booking pages changed"
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(items)} items in {len(groups)} groups, {sum(not g['listed'] for g in groups)} groups hidden from menus")
