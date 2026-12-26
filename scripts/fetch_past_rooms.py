#!/usr/bin/env python3
"""Where classes met in past terms: the university's old department course lists, as the Wayback Machine kept them (docs/research/class-schedule.md).

Usage: python3 scripts/fetch_past_rooms.py   (run again to resume; four requests at a time)
  -> local/contacts/<dept>_<term>.html (raw pages, kept out of git), term as the site wrote it: f22, w23
     local/contacts/search_<term>.tsv: winter 2016 and fall 2017 as the public class search showed them then, every subject

The lists (contacts.ucalgary.ca, and the sites of four faculties and schools whose lists it leaves out or has fewer of) showed a
room per section until the university blanked that column in 2023, so each page is read from its last capture before that. Fall
and winter only, from winter 2015 to winter 2024, the last term with rooms (some departments' lists of fall 2023 were kept in
time, and fewer of winter 2024; Education's stop at fall 2019).
"""
import gzip, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "local" / "contacts"
SITES = ["contacts.ucalgary.ca/info", "nursing.ucalgary.ca", "commfilm.ucalgary.ca", "werklund.ucalgary.ca", "sapl.ucalgary.ca"]
CDX = "https://web.archive.org/cdx/search/cdx?" + urllib.parse.urlencode([
    ("filter", "original:.*/courses/[fw][0-9][0-9]/?$"), ("filter", "statuscode:200"), ("fl", "timestamp,original"), ("to", "20230831")])
# a page's department, or its site, and its term; a few captures are of pages nested deeper, with no list
LIST = re.compile(r"(?:/info/([^/]+)|//(\w+)\.ucalgary\.ca(?::80)?(?:/\w+)?)/courses/([fw]\d\d)/?$")
# a student's copy of the public class search, 2017; it names teachers too, which save_search leaves out
SEARCH = "https://raw.githubusercontent.com/ttoocs/uofc-scraper/fa45a7684871e7eeeaa184f996029fa74c93d034/intellij/{}.str"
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


def search_rows(text):
    """(subject, number, kind, section, room) of each main campus class with a room."""
    for line in text.splitlines():
        p = line.split("`")
        if len(p) < 13 or p[0] != "SectionData" or "Main" not in p[6] or p[2] == "null":  # null: a class it has again under its kind
            continue
        room = p[5][:len(p[5]) // 2] if p[5][:len(p[5]) // 2] == p[5][len(p[5]) // 2:] else p[5]  # some pages printed it twice
        if re.fullmatch(r"[A-Z]{2,5} ?\d\w*", room.strip()):
            yield p[11], p[10], p[2].upper(), p[3], room.strip()


def save_search():
    for code, term in (("2161", "w16"), ("2177", "f17")):
        to = OUT / f"search_{term}.tsv"
        if not to.exists():
            to.write_text("".join("\t".join(r) + "\n" for r in search_rows(get(SEARCH.format(code)).decode(errors="replace"))))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    save_search()
    last = {}
    for line in "".join(get(f"{CDX}&url={site}/*").decode() for site in SITES).splitlines():
        ts, url = line.split()
        m = LIST.search(url)
        if m and m[3] in TERMS:
            last[m[1] or m[2], m[3]] = max(last.get((m[1] or m[2], m[3]), ("", "")), (ts, url))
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
