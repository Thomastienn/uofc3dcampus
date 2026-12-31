"""What a public page prints that someone once copied out by hand, and what scripts/fetch_page_facts.py last found there. Imported by
the scripts that read the hand-made files, to take a page's new value and its day.

data/page_facts.json: pages: {url: {"read": the day all its claims were last confirmed, "claims": {key: claim}}}. A claim has its shape, the
text just before and after it, and, where they apply: "now", its new value, with "since"; "gone": the day the page was first seen without it.
whole: {url: {"read", "of", "hash", "gone"}} for the pages whose facts we wrote in our own words: "hash" is of the page's text on the
day `of` it was read by hand.
"""

import json
import re
from dataclasses import dataclass
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "page_facts.json"
DAY = r"(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*"
SHAPES = {
    "room": re.compile(r"[A-Z]{0,2}\d{1,4}[A-Z]?(?:-\d{1,3})?"),
    "hours": re.compile(rf"(?=.*(?:\d ?[ap]\.?m|\d:\d\d|noon))(?:{DAY}|weekdays?|weekends?|daily|holidays?|closed|noon|open|from|to|and|on|at|except"
                        r"|[ap]\.?m\.?|\d{1,2}(?::\d\d)?|[\s,;:&/().–—-])++", re.I | re.S),
    "money": re.compile(r"\$\d[\d,]*(?:\.\d\d)?"),
    "date": re.compile(r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?,? 20\d\d"),
    "year": re.compile(r"20\d\d/20\d\d"),
}


@dataclass(frozen=True)
class Claim:
    """text: as the page prints it; label: the words the page has just before it, where the text alone could be anywhere: only one place
    may fit them, and a "$" in them is any price."""
    text: str
    shape: str
    label: str = ""
    building: str | None = None  # of a room

    @property
    def key(self):
        return f"{self.building} {self.text}" if self.shape == "room" and not self.label else self.label + self.text


def claim(printed, building=None):
    """"Hourly lots: |$5.50" -> the claim: before the bar its label, after it the text, whose shape it looks like. A name is only text."""
    label, _, text = printed.rpartition("|")
    shape = next((s for s, r in SHAPES.items() if r.fullmatch(text) and (s != "room" or building)), "text")
    return Claim(text, shape, label, building if shape == "room" else None)


def load():
    return json.loads(OUT.read_text()) if OUT.exists() else {"formatVersion": 1, "pages": {}, "whole": {}}


def now(doc, url, c):
    """The value the page has now in the claim's place; None while it is the one we copied, or not known."""
    return doc["pages"].get(url, {}).get("claims", {}).get(c.key, {}).get("now")


def seen_own(doc, url, start):
    """seen, for a page told in our own words."""
    page = doc["whole"].get(url, {"read": start})
    return {"read": max(start, page["read"]), **({"changed": page["gone"]} if "gone" in page else {})}


def seen(doc, url, start):
    """{"read": day} of a page read by hand on `start`, with "changed": the day it was first seen without something we copied."""
    page = doc["pages"].get(url, {"read": start, "claims": {}})
    gone = min((c["gone"] for c in page["claims"].values() if "gone" in c), default=None)
    return {"read": max(start, page["read"]), **({"changed": gone} if gone else {})}
