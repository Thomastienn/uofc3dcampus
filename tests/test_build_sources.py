import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_sources as bs  # noqa: E402

ROWS = json.loads((bs.DATA / "sources.json").read_text())["sources"]


def test_registry_is_up_to_date():
    assert ROWS == bs.build()["sources"], "run python3 scripts/build_sources.py"


def test_every_row_is_whole():
    for r in ROWS:
        assert r["name"] and r["gives"] and r["url"].startswith("https://") and " " not in r["url"], r
        assert r["fetched"] in (None, "live") or re.fullmatch(r"\d{4}-\d\d-\d\d", r["fetched"]), r
        assert (bs.ROOT / r["script"]).is_file() if r["script"] else r.get("note"), r


def test_every_credit_in_the_data_has_a_row():
    files = subprocess.check_output(["git", "ls-files", "data/*.json"], cwd=bs.ROOT, text=True).split()
    urls = {r["url"] for r in ROWS}
    for f in files:
        if not (bs.ROOT / f).exists():  # a refresh deletes the files of a term that is over, and asks before it stages that
            continue
        doc = json.loads((bs.ROOT / f).read_text())
        for c in doc.get("credits", []) if isinstance(doc, dict) else []:
            assert not isinstance(c, dict) or c["url"].split(" ")[0] in urls, (f, c)


def test_every_script_that_reads_the_web_has_a_row():
    scripts = {r["script"] for r in ROWS}
    reads = re.compile(r"urllib\.request|vsicurl|^(import|from) .*\b(osint_web|yearly)\b", re.M)
    texts = {f"scripts/{p.name}": p.read_text() for p in (bs.ROOT / "scripts").glob("fetch_*.py")} | \
        {f"scripts/{p.name}": p.read_text() for p in (bs.ROOT / "scripts").glob("*.py") if "urllib.request" in p.read_text() or "vsicurl" in p.read_text()}
    missing = {name for name, text in texts.items() if reads.search(text) and "Imported, not run" not in text} - scripts
    assert not missing


def test_every_source_of_a_finding_has_a_row():
    urls = {r["url"] for r in ROWS}
    for path in (bs.DATA / "findings").glob("*.json"):
        for s in json.loads(path.read_text())["sources"].values():
            assert s["url"] in urls or s["url"].startswith("https://www.openstreetmap.org/"), (path.name, s["url"])


def test_every_event_feed_and_offer_has_a_row():
    text = (bs.ROOT / "viewer/src/events/feeds.ts").read_text()
    assert len(bs.feeds()) == text.count('{ id: "') + text.count("offer: {") > 1
