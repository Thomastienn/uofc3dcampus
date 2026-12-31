#!/usr/bin/env python3
"""The Students' Union's Teaching Excellence Awards of the newest year -> data/findings/teaching-awards.json: how many, for the campus and
each faculty, from data/records/teaching_awards.json (scripts/fetch_teaching_awards.py). The names go to the app by viewer/bake/findings.ts.

Usage: python3 scripts/build_teaching_awards.py
"""
import json
from collections import Counter

import findings

WHAT = {"winner": ("teaching-award-winners", "Teaching Excellence Award winners"),
        "honourable": ("teaching-award-honourable", "Honourable mentions"),
        "hall of fame": ("teaching-award-hall-of-fame", "Named to the Hall of Fame")}


def build(doc):
    """(sources, places) of the newest year."""
    year = doc["years"][0]
    changed = next(s["changed"] for s in doc["sources"] if s["url"] == year["url"])
    source = {"name": f"Students' Union, Teaching Excellence Awards {year['year']}", "url": year["url"], "licence": None, "read": doc["read"], "made": f"Page changed {changed}"}
    fact = {"mark": "fact", "sources": ["su"], "asOf": year["year"]}
    of = {a: [w["faculty"] for w in year["winners"] if w["award"] == a] for a in WHAT}
    campus = [{"key": key, "label": label, "value": len(of[a]), **fact} for a, (key, label) in WHAT.items() if of[a]]
    campus[0]["note"] = "Students nominate and choose them. Teaching assistants are honoured too, but are not counted here."
    by = Counter(of["winner"])
    unsaid = by.pop(None, 0)
    ranked = sorted(by.items(), key=lambda kv: (-kv[1], kv[0]))
    campus.insert(1, {"key": "teaching-award-faculties", "label": "Winners by faculty", **fact,
                      "value": "; ".join([f"{f}: {n}" for f, n in ranked] + ([f"No faculty given: {unsaid}"] if unsaid else []))})
    key, label = WHAT["winner"]
    return {"su": source}, {"campus": campus, **{f"faculty:{f}": [{"key": key, "label": label, "value": n, **fact}] for f, n in ranked}}


if __name__ == "__main__":
    sources, places = build(json.loads((findings.DATA / "records" / "teaching_awards.json").read_text()))
    findings.write("teaching-awards", "Teaching awards", sources, {}, places)
