import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_academic_dates as ad  # noqa: E402


def term(title, *dates):
    """One accordion of the page, as its markup is."""
    body = "".join(f"<p><strong>{d}</strong></p><ul>{''.join(f'<li>{t}</li>' for t in items)}</ul>" for d, *items in dates)
    return (f'<h4 class="minimal-accordion-item-title"><a class="collapsed" href="#c">{title}\n <span aria-hidden="true"></span></a></h4>'
            f'<div id="c"><div class="minimal-accordion-item-body">\n{body}\n</div></div>')


FALL = term(
    "Fall 2026 (late August through December)",
    ("Sept. 1, 2026", "First day of Fall classes"),
    ("Sept. 30, 2026", "National Day for Truth and Reconciliation (University closure)", '<a href="/x">Jason Lang Scholarship</a> (Alberta Student Aid) application closes'),
    ("Nov. 8–14, 2026", "Term break (no classes)"),
    ("Dec. 4, 2026", 'Last day to <a href="/x">withdraw</a> from a Fall course', "Last day of Fall classes"),
    ("Dec. 8, 2026", 'Start of Fall <a href="/x">final exams</a>'),
    ("Dec. 18, 2026", "End of Fall final exams"),
    ("Dec. 25–31, 2026", "Holiday observance (university closure)"))
SPRING = term(
    "Spring 2027 (May through June)",
    ("TBD:", "First-year student registration", "Open Studies course registration"),
    ("May 3, 2027", "First day of Spring Term classes"),
    ("June 18, 2027", "First day of Spring Term final exams"),
    ("June 22, 2027", "End of Spring Term final exams"))


def test_spans_reads_days_ranges_and_lists_of_ranges():
    assert ad.spans("Sept. 7, 2026") == [{"from": "2026-09-07"}]
    assert ad.spans("Dec. 25–31, 2026") == [{"from": "2026-12-25", "to": "2026-12-31"}]
    assert ad.spans("Feb. 28–March 2, 2027") == [{"from": "2027-02-28", "to": "2027-03-02"}]
    assert ad.spans("March 23-24, 30-31, and April 1-2, 2027") == [
        {"from": "2027-03-23", "to": "2027-03-24"}, {"from": "2027-03-30", "to": "2027-03-31"}, {"from": "2027-04-01", "to": "2027-04-02"}]
    assert ad.spans("TBD:") == [{"from": None}]


@pytest.mark.parametrize("printed", ["Early May, 2027", "May 3", "Dec. 28–Jan. 2, 2027", "May 33, 2027", ""])
def test_a_date_not_understood_fails(printed):
    with pytest.raises((AssertionError, ValueError)):
        ad.spans(printed)


def test_build_sorts_every_entry_once():
    doc = ad.build(FALL + SPRING, "2026-12-18")
    assert doc["fetched"] == "2026-12-18" and doc["covers"] == ["2026-09-01", "2027-06-22"]
    assert doc["closures"] == [{"from": "2026-09-30", "name": "National Day for Truth and Reconciliation"},
                               {"from": "2026-12-25", "to": "2026-12-31", "name": "Holiday observance"}]
    assert doc["breaks"] == [{"from": "2026-11-08", "to": "2026-11-14", "name": "Term break"}]
    assert doc["terms"] == [{"name": "Fall 2026", "classes": ["2026-09-01", "2026-12-04"], "exams": ["2026-12-08", "2026-12-18"]},
                            {"name": "Spring 2027", "classes": ["2027-05-03", None], "exams": ["2027-06-18", "2027-06-22"]}]
    assert doc["other"] == [
        {"from": "2026-09-30", "text": "Jason Lang Scholarship (Alberta Student Aid) application closes", "term": "Fall 2026"},
        {"from": "2026-12-04", "text": "Last day to withdraw from a Fall course", "term": "Fall 2026"},
        {"from": None, "text": "First-year student registration", "term": "Spring 2027"},
        {"from": None, "text": "Open Studies course registration", "term": "Spring 2027"}]


def test_build_fails_when_the_page_changed():
    with pytest.raises(AssertionError):
        ad.build("<p>moved</p>", "2026-12-18")
    with pytest.raises(AssertionError):
        ad.build(FALL.replace("Start of Fall", "Beginning of Fall"), "2026-12-18")


def test_the_committed_file_is_whole():
    doc = json.loads(ad.OUT.read_text())
    names = {c["name"]: c["from"] for c in doc["closures"]}
    assert names["Family Day"] == "2027-02-15" and names["Holiday observance"] == "2026-12-25"
    assert [t["name"] for t in doc["terms"]] == ["Fall 2026", "Winter 2027", "Spring 2027", "Summer 2027"]
    for t in doc["terms"]:
        days = [d for d in t["classes"] + t["exams"] if d]
        assert days == sorted(days), t
