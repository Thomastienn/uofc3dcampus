#!/usr/bin/env python3
"""Where classes met in past terms: the university's old department course lists, as the Wayback Machine kept them (docs/research/class-schedule.md).

Usage: python3 scripts/fetch_past_rooms.py   (run again to resume; four requests at a time)
  -> local/contacts/<dept>_<term>.html (raw pages, kept out of git), term as the site wrote it: f22, w23

The lists (contacts.ucalgary.ca) showed a room per section until the university blanked that column in 2023, so each page is
read from its last capture before that. Fall and winter only, from winter 2015 to winter 2024, the last term with
rooms (six departments' lists of fall 2023 were kept in time, and four of winter 2024).
"""
import gzip, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "local" / "contacts"
CDX = "https://web.archive.org/cdx/search/cdx?" + urllib.parse.urlencode([
    ("url", "contacts.ucalgary.ca/info/*"), ("filter", "original:.*/courses/[fw][0-9][0-9]/?$"), ("filter", "statuscode:200"),
    ("fl", "timestamp,original"), ("to", "20230831")])
TERMS = [f"{s}{y}" for y in range(15, 24) for s in "wf"] + ["w24"]


def get(url):
    for wait in (15, 60, 180, None):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; python-urllib)"})
            page = urllib.request.urlopen(req, timeout=120).read()
            return gzip.decompress(page) if page[:2] == b"\x1f\x8b" else page  # some captures are kept as they were sent, packed
        except OSError as e:
            if wait is None:
                raise
            print("retry in", wait, "s:", e, flush=True)
            time.sleep(wait)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    last = {}
    for line in get(CDX).decode().splitlines():
        ts, url = line.split()
        m = re.search(r"/info/([^/]+)/courses/([fw]\d\d)/?$", url)  # a few captures are of pages nested deeper, with no list
        if m and m[2] in TERMS:
            last[m[1], m[2]] = max(last.get((m[1], m[2]), ("", "")), (ts, url))
    print(len(last), "pages", flush=True)

    def save(item):
        (dept, term), (ts, url) = item
        to = OUT / f"{dept}_{term}.html"
        if to.exists():
            return True
        try:
            page = get(f"https://web.archive.org/web/{ts}id_/{url}")
        except OSError as e:
            print("FAILED", dept, term, e, flush=True)
            return False
        to.write_bytes(f"<!-- {ts} {url} -->\n".encode() + page)
        time.sleep(1.5)
        return True

    with ThreadPoolExecutor(4) as pool:  # the archive answers slowly, and blocks an address that asks for much more at once
        sys.exit(0 if all(list(pool.map(save, sorted(last.items())))) else 1)


if __name__ == "__main__":
    main()
