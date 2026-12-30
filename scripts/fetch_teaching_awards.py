#!/usr/bin/env python3
"""The Students' Union's Teaching Excellence Awards -> data/records/teaching_awards.json: who won, by year, as its pages print them.

Usage: python3 scripts/fetch_teaching_awards.py

Read: the program's page and every page under it (a new year's has an address of its own), and two of the SU's news posts, as its pages
for those years name few or none. Three requests in all. year: the school year, so what a page calls "2020" is 2019-20.
Teaching assistants are left out: they are students. Names stay as printed; faculty is null where the page gives none.

It stops, and writes nothing, at a page with no winners, one that does not say who the teaching assistants are, or a line it cannot read.
"""
import html
import json
import re
import urllib.request
from datetime import date
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "records" / "teaching_awards.json"
API = "https://su.ucalgary.ca/wp-json/wp/v2/"
FIELDS = "_fields=id,link,modified,title,content"
AGENT = {"User-Agent": "Mozilla/5.0 (compatible; campus-map-research)"}
POSTS = ["2022-students-union-teaching-excellence-awards-winners", "su-announces-2023-students-union-teaching-excellence-award-winners"]
# pages under the program's that list no winners: a form, a video (past-winners has that year), and three names of a gallery that is gone (POSTS has them all)
NO_LIST = {"teaching-excellence-nomination-form", "2021-award-winners", "2022-award-winners"}
# pages of several years, each under its own heading; not all of those lists have teaching assistants
MANY_YEARS = {"teaching-excellence-awards", "past-winners"}

FACULTIES = {
    "Architecture": r"SAPL|School of Architecture, Planning and Landscape", "Arts": r"Arts", "Business": r"Business|Haskayne(?: School of Business)?",
    "Education": r"Education|Werklund(?: School of Education)?", "Engineering": r"Engineering|Schulich(?: School of Engineering)?",
    "Kinesiology": r"Kines(?:iology)?", "Law": r"Law", "Medicine": r"Medicine|Cumming(?: School of Medicine)?", "Nursing": r"Nursing",
    "Science": r"Science", "Social Work": r"Social Work", "Veterinary Medicine": r"Veterinary Medicine",
}
ASSISTANT = re.compile(r"teaching assistant|\bTAs?\b", re.I)
HEADING = re.compile(r"(winners|award winner|teaching (excellence|assistant)|honou?rable mention|hall of fame|TAs?\b)", re.I)
YEAR = re.compile(r"(20\d\d)(?:\s*[-–/]\s*(?:20)?(\d\d))?\b(.*)")
SKIP = re.compile(r"name\b.*|faculty|_+|missing:?|not shown\W*|no hall of fame awards", re.I)
NAME = re.compile(r"[^\W\d_][^\d:!?@_/]*")
LONG = 80  # letters: a sentence, no name or heading


def faculty(text):
    """The faculty a text names in full, as the app calls it; else None."""
    text = re.sub(r"^Faculty of ", "", text.strip())
    return next((f for f, p in FACULTIES.items() if re.fullmatch(p, text, re.I)), None)


def school_year(first, second=None):
    """"2025-26" of 2025 and 26, or of 2026 alone: the awards are given in April."""
    start = int(first) if second else int(first) - 1
    if second and int(second) != (start + 1) % 100:
        raise SystemExit(f"no school year: {first}-{second}")
    return f"{start}-{(start + 1) % 100:02}"


def lines(content):
    """A page's text by line; the cells of a table's row are one line, split by tabs. Shortcodes the site left in are taken out."""
    text = re.sub(r"(?s)<(style|script)\b.*?</\1>|<!--.*?-->", "", content)
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"</td>", "\t", re.sub(r"</?(?!(?:td|a|span|strong|b|em|i|img|sup)\b)\w[^>]*>", "\n", text))
    text = html.unescape(re.sub(r"<[^>]*>", "", text))
    text = re.sub(r"\[vc_tta_section title=[\"”“″](.*?)[\"”“″][^\]]*\]", r"\n\1\n", text)
    text = re.sub(r"\[/?(?:vc_|half|rl_)[^\]]*\]", "\n", text)
    return [x for x in (re.sub(r"[ \xa0]+", " ", x).strip() for x in text.split("\n")) if x.strip()]


def person(text):
    """(name, faculty) of "Ann Lee (Arts)", "Ann Lee – Arts" or "Ann Lee, Faculty of Arts"; None for a teaching assistant."""
    text = text.strip()
    m = re.fullmatch(r"(.+?)\s+[-–]\s+(.+)|(.+?)\s*\(([^()]+)\)", text)
    name, of = (m[1] or m[3], m[2] or m[4]) if m else (text, None)
    if of and ASSISTANT.search(of):
        return None
    if of and not faculty(of):
        raise SystemExit(f"no faculty we know: {text!r}")
    if not of and (m := re.fullmatch(r"(.+?), (.+)", text)) and faculty(m[2]):
        name, of = m[1], m[2]
    if not NAME.fullmatch(name) or len(name.split()) < 2:
        raise SystemExit(f"no name: {text!r}")
    return name, of and faculty(of)


def people(line):
    """The entries of one line: a table's row has a name and its faculty, in either order, or a name in each cell."""
    line = re.sub(r"^(missing|not shown)\W+", "", line, flags=re.I)
    cells = [c.strip() for c in line.split("\t") if c.strip()]
    if len(cells) == 2 and (of := [c for c in cells if faculty(c)]):
        name = next((c for c in cells if c not in of), "")
        return [person(name) and (person(name)[0], faculty(of[0]))]
    if len(cells) == 1 and "," in line:  # "Missing: Ann Lee, Bo Ek"
        parts = line.split(", ")
        if not faculty(line.split(", ", 1)[1]) and all(len(p.split()) > 1 for p in parts):
            cells = parts
    return [person(c) for c in cells]


def winners(content, year=None):
    """{year: [winner]} of a page. year: the one it is about; None for a page of several, whose headings say."""
    out, now, kind, seen = {}, year, None, False
    for line in lines(content):
        text = line.replace("\t", " ").strip()
        if SKIP.fullmatch(text):
            continue
        if len(text) > LONG:
            if seen:  # what follows a list is no part of it, such as who signed the post
                kind = None
            continue
        if not year and (m := YEAR.match(text)):
            now, seen = school_year(m[1], m[2]), False
            if m[3].strip():
                kind = None
            continue
        if not now:  # what the program is, before the lists
            continue
        if HEADING.match(text):
            low = text.lower()
            kind, seen = ("assistant" if ASSISTANT.search(text) else "honourable" if "mention" in low else "hall of fame" if "hall of fame" in low else "winner"), False
            continue
        if not kind:
            continue
        seen = True
        if kind == "assistant":
            continue
        for who in people(line):
            if who:
                out.setdefault(now, []).append({"name": who[0], "faculty": who[1], "award": kind})
    return out


def year_of(page):
    """The year a page is about: two years as anywhere on it, else the one in its title or address."""
    slug = page["link"].rstrip("/").split("/")[-1]
    text = "\n".join([html.unescape(page["title"]["rendered"]), slug, *lines(page["content"]["rendered"])])
    if m := re.search(r"\b(20\d\d)\s*[-–/]\s*(?:20)?(\d\d)\b", text):
        return school_year(m[1], m[2])
    if m := re.search(r"\b20\d\d\b", text):
        return school_year(m[0])
    raise SystemExit(f"{page['link']}: says no year")


def build(pages, today):
    """The file, of the pages as the site's interface gives them."""
    years, sources = {}, []
    for page in pages:
        slug, content = page["link"].rstrip("/").split("/")[-1], page["content"]["rendered"]
        if slug in NO_LIST:
            continue
        many = slug in MANY_YEARS
        found = winners(content, None if many else year_of(page))
        if not found or not many and sum(w["award"] == "winner" for w in next(iter(found.values()))) < 10:
            raise SystemExit(f"{page['link']}: lists no winners, or too few")
        if not many and not any(HEADING.match(x) and ASSISTANT.search(x) for x in lines(content)):
            raise SystemExit(f"{page['link']}: does not say who the teaching assistants are")
        sources.append({"url": page["link"], "changed": page["modified"][:10]})
        for year, got in found.items():
            y = years.setdefault(year, {"year": year, "url": page["link"], "winners": []})
            y["winners"] += [w for w in got if (w["name"], w["award"]) not in {(x["name"], x["award"]) for x in y["winners"]}]
    return {"formatVersion": 1, "read": today, "sources": sources, "years": [years[y] for y in sorted(years, reverse=True)]}


def ask(path):
    with urllib.request.urlopen(urllib.request.Request(f"{API}{path}&{FIELDS}", headers=AGENT), timeout=60) as r:
        return json.load(r)


def main():
    [program] = ask("pages?slug=teaching-excellence-awards")
    under = ask(f"pages?parent={program['id']}&per_page=100")
    posts = ask(f"posts?slug={','.join(POSTS)}")
    if len(posts) != len(POSTS) or not any("past-winners" in p["link"] for p in under):
        raise SystemExit("a page or post with past winners is gone")
    doc = build([program, *under, *posts], date.today().isoformat())
    OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {OUT.name}: " + ", ".join(f"{y['year']} {len(y['winners'])}" for y in doc["years"]))


if __name__ == "__main__":
    main()
