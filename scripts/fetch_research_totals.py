#!/usr/bin/env python3
"""Whole-university research totals -> data/records/openalex_ucalgary.json (works and awards, from OpenAlex) and
data/records/canada_research_chairs.json (chairs by tier and by agency).

Usage: python3 scripts/fetch_research_totals.py <cache folder outside the repo>

Counts only: no work, award, chair title or person is kept, and a group of one award is inside "merged". OpenAlex groups 200 at
most a question, so only short lists are asked for. On 2026-12-21 it answered 401 to a second page of its award list, which is
not needed here; any error ends the run, and the site is not asked again.
"""
import html
import json
import re
import sys
import time
import urllib.request
from collections import Counter
from datetime import date
from pathlib import Path

RECORDS = Path(__file__).resolve().parent.parent / "data" / "records"
AGENT = {"User-Agent": "Mozilla/5.0 (compatible; campus-map-research)"}
UNIVERSITY = "I168635309"
API = "https://api.openalex.org"
WORKS = f"{API}/works?filter=authorships.institutions.lineage:{UNIVERSITY}&group_by="
AWARDS = f"{API}/awards?filter=institution_awarded.id:{UNIVERSITY}&group_by="
ASK = {"worksByYear": WORKS + "publication_year", "worksByField": WORKS + "primary_topic.field.id", "worksByType": WORKS + "type",
       "worksByAccess": WORKS + "open_access.oa_status", "awardsByFunder": AWARDS + "funder.id", "awardsByStartYear": AWARDS + "start_year",
       "awardsByField": AWARDS + "primary_topic.field.id"}
CHAIRS = "https://www.chairs-chaires.gc.ca/chairholders-titulaires/index-eng.aspx"


def read(name, url, cache):
    path = cache / name
    if not path.exists():
        time.sleep(1.5)
        path.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60).read())
    return path.read_text(errors="replace")


def groups(answer, awards=False):
    """{name: count}, largest first, or by year; for awards, groups of one are put together as "merged"."""
    cells = {g["key_display_name"]: g["count"] for g in answer["group_by"] if g["count"]}
    if awards and (ones := [k for k, n in cells.items() if n == 1]):
        cells = {k: n for k, n in cells.items() if n > 1} | {"merged": len(ones)}
    by_year = all(re.fullmatch(r"\d{4}|merged", k) for k in cells)
    return dict(sorted(cells.items(), key=(lambda kv: kv[0]) if by_year else (lambda kv: (kv[0] == "merged", -kv[1]))))


def chairs(page):
    """(chairs by tier, by agency, the day the page was last changed) for the University of Calgary."""
    rows = [[html.unescape(re.sub(r"<[^>]+>", "", c)).strip() for c in re.findall(r"(?s)<td[^>]*>(.*?)</td>", r)] for r in re.findall(r"(?s)<tr[^>]*>(.*?)</tr>", page)]
    ours = [r for r in rows if "University of Calgary" in r]
    tier = Counter(f"Tier {c}" for r in ours for c in r if c in ("1", "2"))
    agency = Counter(c for r in ours for c in r if "Research Council" in c or "Institutes of Health" in c)
    assert len(ours) == sum(tier.values()) == sum(agency.values()), "the table's columns changed"
    made = re.search(r'Label_DateModified\w*"[^>]*>\s*(\d{4}-\d\d-\d\d)', page)
    return dict(sorted(tier.items())), dict(agency.most_common()), made and made[1]


def write(name, doc):
    (RECORDS / f"{name}.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    answers = {k: json.loads(read(f"{k}.json", url, cache)) for k, url in ASK.items()}
    day = date.fromtimestamp((cache / "worksByYear.json").stat().st_mtime).isoformat()
    write("openalex_ucalgary", {
        "formatVersion": 1, "read": day,
        "credits": [{"what": "Counts of works and awards", "source": "OpenAlex", "url": f"{API}/institutions/{UNIVERSITY}", "licence": "CC0"}],
        "note": "Works by anyone at the University of Calgary or one of its institutes, all campuses. OpenAlex's page for the university gives another total (223,990 on the same day); this is the total of its works list.",
        "works": answers["worksByYear"]["meta"]["count"], "awards": answers["awardsByFunder"]["meta"]["count"],
        **{k: groups(a, k.startswith("awards")) for k, a in answers.items()}})
    tier, agency, made = chairs(read("chairs.html", CHAIRS, cache))
    write("canada_research_chairs", {
        "formatVersion": 1, "read": date.fromtimestamp((cache / "chairs.html").stat().st_mtime).isoformat(), "made": made,
        "credits": [{"what": "Canada Research Chairs held at the university", "source": "Canada Research Chairs, chairholders", "url": CHAIRS, "licence": None}],
        "note": "Counts only, all campuses.", "chairs": sum(tier.values()), "byTier": tier, "byAgency": agency})
    print(answers["worksByYear"]["meta"]["count"], "works,", sum(tier.values()), "chairs")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
