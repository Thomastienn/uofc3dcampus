#!/usr/bin/env python3
"""Each building's energy use in 2018/19, from the university's 2021 Energy Demand Management Plan -> data/records/energy_plan.json.

Usage: python3 scripts/fetch_energy_plan.py   (needs pdftotext; the PDF is cached in local/osint)
After: python3 scripts/build_energy.py

Appendix D gives each building's kind and kWh per m2, Appendix E its total kWh and the savings aimed at. Names in Appendix E run over
several lines, so its rows are read by their numbers and named in order from data/records/energy_manual.json; the printed total checks them.
Left out: Appendices F to H and the actions suggested, which say how the buildings are controlled.
"""

import json
import re
import subprocess
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from osint_web import CACHE, get  # noqa: E402

RECORDS = Path(__file__).resolve().parent.parent / "data" / "records"
URL = "https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/138/2021.10.07%20EDMP%20Final.pdf"
KINDS = ("Classrooms", "Laboratory", "Offices", "Other Athletic/Student Services", "Residences")


def number(text):
    return int(text.replace(",", ""))


def intensities(text):
    """[(name, kind, kWh per m2 or None)] of Appendix D; the plan prints 0 where it has no data."""
    rows = re.findall(rf"^ *(\S.*?) {{2,}}({'|'.join(map(re.escape, KINDS))}) +([\d,]+)\s*$", text, re.M)
    return [(re.sub(r"\s+", " ", n), kind, number(v) or None) for n, kind, v in rows]


def totals(text):
    """[(kWh, 5-year saving in %, 10-year saving in %)] of Appendix E in its order, and the total it prints."""
    text, _, rest = text.partition(" Total   ")
    rows = []
    for line in text.splitlines():
        if m := re.search(r"(?<![\d,])(\d{1,3}(?:,\d{3})+) +(.*%.*)", line):
            five, ten = re.search(r"(?<![\d.])(\d+)%", m[2]), re.search(r"(\d+\.\d)%", m[2])  # only the 10-year shares have a decimal
            rows.append((number(m[1]), five and int(five[1]), ten and float(ten[1])))
    return rows, number(re.search(r"[\d,]{9,}", rest)[0])


def main():
    get(URL, "edmp.pdf")
    text = subprocess.run(["pdftotext", "-layout", str(CACHE / "edmp.pdf"), "-"], capture_output=True, text=True, check=True).stdout
    d = text.rsplit("APPENDIX D: BUILDING LIST", 1)[1].split("APPENDIX E:")[0]
    e = re.sub(r"(?m)^[\f ]*Total +5.year.*$", "", text.rsplit("APPENDIX E: BUILDING", 1)[1].split("APPENDIX F:")[0])
    use = {n: (kind, v) for n, kind, v in intensities(d)}
    rows, printed = totals(e)
    named = [b for b in json.loads((RECORDS / "energy_manual.json").read_text())["buildings"] if b["name"] != "MacKimmie Library Tower"]
    if len(rows) != len(named) or abs(sum(r[0] for r in rows) - printed) > 50:
        raise SystemExit(f"{len(rows)} rows for {len(named)} names, sum {sum(r[0] for r in rows)}, printed total {printed}")
    kwh = {b["name"]: r for b, r in zip(named, rows)}
    out = [{"name": n, "kind": k, "kwhPerM2": v, "kwh": kwh.get(n, (None,))[0], "saving5Percent": kwh[n][1] if n in kwh else None,
            "saving10Percent": kwh[n][2] if n in kwh else None} for n, (k, v) in use.items()]
    doc = {"formatVersion": 1, "source": "University of Calgary, Energy Demand Management Plan, October 2021, Appendices D and E", "url": URL,
           "read": date.fromtimestamp((CACHE / "edmp.pdf").stat().st_mtime).isoformat(), "year": "2018/19", "printedTotalKwh": printed, "buildings": out}
    (RECORDS / "energy_plan.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(out)} buildings, {len(rows)} with a total; they add up to {sum(r[0] for r in rows):,} kWh, printed {printed:,}")


if __name__ == "__main__":
    main()
