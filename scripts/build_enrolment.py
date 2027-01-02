#!/usr/bin/env python3
"""data/enrolment/<term>.json and data/seats/<term>.json from the branch data/seats, where .github/workflows/seats.yml keeps the newest read of each subject.

Usage: python3 scripts/build_enrolment.py TERM [DIR]   (DIR: a checkout of that branch; default: it is fetched)
The same files fetch_enrolment.py writes, without an hour of asking the class search again. A subject not read yet is missing, and the
file says of how many it has: subjects, subjectsOf.
"""
import collections, json, subprocess, sys, tempfile
from pathlib import Path

import fetch_enrolment as E
import fetch_sections as F


def build(term, folder):
    listed = json.loads((F.OUT / f"{term}.json").read_text())["sections"]
    want = collections.Counter(s["subject"] for s in listed if s["location"] == E.MAIN)
    done = [d for p in sorted((Path(folder) / term).glob("*.json")) if (d := json.loads(p.read_text()))["subject"] in want]
    assert done, f"the branch data/seats has nothing of {term} yet"
    E.write(term, done, want, listed)
    print(f"{term}: {len(done)} of {len(want)} subjects, read from {min(d['fetchedAt'] for d in done)}")


if __name__ == "__main__":
    if len(sys.argv) > 2:
        build(*sys.argv[1:])
    else:
        with tempfile.TemporaryDirectory() as tmp:
            origin = subprocess.check_output(["git", "remote", "get-url", "origin"], cwd=F.ROOT, text=True).strip()
            subprocess.run(["git", "clone", "-q", "--depth=1", "--branch=data/seats", origin, tmp], check=True)
            build(sys.argv[1], tmp)
