import json
import sys
from pathlib import Path

import pymupdf
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_outline_facts as fof  # noqa: E402
from outline_facts import activities, facts, people  # noqa: E402
from outline_page import Char, Line, Table, read, words  # noqa: E402
from outline_parts import cutoffs, kind, parts, when  # noqa: E402
from outline_terms import mark  # noqa: E402


def line(text, x=73.0, y=100.0, page=0, bold=False, size=8.1):
    return Line(text, x, y, bold, size, page)


# BIOL 211, Fall 2025
OLD_HEAD = ["Component", "Weight", "Due Date", "Modality", "Location"]
BIOL211 = [Table([OLD_HEAD, ["D2L Practice Quizzes ‹1›", "5%", "Ongoing", "", ""], ["Laboratory ‹2›", "20%", "Ongoing", "", ""], ["Lab Exam ‹3›", "10%", "Ongoing", "", ""],
                  ["Lecture Midterm Exam 1 ‹4›", "17.5%", "Oct 04 2025 at 10:00 am (90 Minutes)", "in-person", ""],
                  ["Lecture Midterm Exam 2 ‹5›", "17.5%", "Nov 01 2025 at 10:00 am (90 Minutes)", "in-person", ""],
                  ["Registrar Scheduled Final Exam‹6›", "30%", "Final Exams Schedule", "in person", "Final Exams Schedule"]], 43, 3),
           line("‹1› Released weekly to check your understanding of the lecture material. You will have 2 attempts at each quiz, which randomly draws", 76, 179, 3),
           line("questions from a pool.", 76, 191, 3), line("‹4› On lecture material covered between September 3 and September 29", 76, 231, 3),
           line("Each piece of work (reports, assignments, quizzes, midterm exam(s) or final examination) submitted by the student will be assigned a grade.", 73, 275, 3)]
OLD_LETTERS = Table([["", "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D"],
                     ["Minimum % Required", "95 %", "88 %", "84 %", "80%", "76%", "72 %", "68 %", "64%", "60%", "55 %", "50 %"]], 93, 4)
# CHEM 373, Fall 2026: the table goes on after a page break, under its header again
NEW_HEAD = ["Assessment", "Due Date / Location", "Weight"]
CHEM373 = [Table([NEW_HEAD, ["Midterm", "Nov 04 2026 Out-of-class", "25%"], ["Laboratory", "A total of 6 laboratory exercises will be graded. All labs will have the same weight.", "25%"]], 600, 1),
           Table([NEW_HEAD, ["Quizzes", "A total of 5 tutorial quizzes will be graded.", "25%"], ["Registrar Final Exam", "Scheduled by Registrar", "25%"]], 47, 2)]


def test_footnotes_leave_the_name_and_become_the_note():
    got, bonus, unread = parts(BIOL211)
    assert unread is None and bonus == []
    assert [(p["name"], p["weight"], p["kind"]) for p in got] == [
        ("D2L Practice Quizzes", 5, "quiz"), ("Laboratory", 20, "lab"), ("Lab Exam", 10, "exam"), ("Lecture Midterm Exam 1", 17.5, "exam"),
        ("Lecture Midterm Exam 2", 17.5, "exam"), ("Registrar Scheduled Final Exam", 30, "final")]
    assert got[0]["note"].endswith("which randomly draws questions from a pool.")
    assert got[3] == {"name": "Lecture Midterm Exam 1", "weight": 17.5, "kind": "exam", "due": "Oct 04 2025 at 10:00 am (90 Minutes)", "date": "2025-10-04",
                      "time": "10:00", "minutes": 90, "how": "in-person", "note": "On lecture material covered between September 3 and September 29"}


def test_a_note_ends_where_the_policy_starts():
    # MATH 211 and PHYS 449, Fall 2024: notes and policy at one edge, apart by a gap or a page break
    table = Table([["Course Component", "Weight"], ["Midterm‹1›", "55%"], ["Final Exam‹2›", "45%"]], 191, 1)
    small = lambda text, y, page=1: line(text, 51.9, y, page, size=8.4)
    policy = "Each piece of work (reports, assignments, quizzes, midterm exam(s) or final examination) submitted by the student will be"
    notes = [small("‹1› Group work. The 3 lowest", 361), small("grades will be dropped.", 373), small("‹2› Multiple-choice exam", 384)]
    for after in ([small(policy, 415), small("assigned a grade.", 425)], [small("Each of the above components will be given a letter grade", 405)], [small(policy, 44, 2)]):
        assert [p["note"] for p in parts([table, *notes, *after])[0]] == ["Group work. The 3 lowest grades will be dropped.", "Multiple-choice exam"]


@pytest.mark.parametrize("second", [CHEM373[1], CHEM373[1]._replace(rows=CHEM373[1].rows[1:])])
def test_a_table_over_a_page_break_with_and_without_its_header(second):
    got, _, unread = parts([CHEM373[0], second])
    assert unread is None and [p["name"] for p in got] == ["Midterm", "Laboratory", "Quizzes", "Registrar Final Exam"]
    assert got[0] == {"name": "Midterm", "weight": 25, "kind": "exam", "due": "Nov 04 2026 Out-of-class", "date": "2026-11-04", "where": "Out-of-class"}


def test_the_letters_are_no_weights():
    assert len(parts([*BIOL211, OLD_LETTERS])[0]) == 6
    assert cutoffs([OLD_LETTERS])[0] == {"A+": 95, "A": 88, "A-": 84, "B+": 80, "B": 76, "B-": 72, "C+": 68, "C": 64, "C-": 60, "D+": 55, "D": 50}
    odd = OLD_LETTERS._replace(rows=[OLD_LETTERS.rows[0], ["", "95 %", "88 %", "90 %"]])
    assert cutoffs([odd])[0] is None and cutoffs([]) == (None, None)


def test_a_bonus_is_apart_and_any_other_total_is_not_read():
    # as in CPSC 331 and DATA 599.1 of Winter 2027
    extra = CHEM373[1]._replace(rows=[*CHEM373[1].rows, ["CPC bonus credit", "", "4%"]])
    got, bonus, unread = parts([CHEM373[0], extra])
    assert (len(got), [(p["name"], p["weight"]) for p in bonus], unread) == (4, [("CPC bonus credit", 4)], None)
    over = CHEM373[1]._replace(rows=[*CHEM373[1].rows, ["Assignment 4", "", "12%"]])
    got, bonus, (why, saw) = parts([CHEM373[0], over])
    assert got is None and bonus == [] and why == "the weights do not add up to 100%" and saw.startswith("112%: Midterm 25%")
    assert parts([line("This is a PASS/FAIL course.")])[2] == ("no table of weights", "This is a PASS/FAIL course.")


@pytest.mark.parametrize("name, want", [
    ("Final Project", "project"), ("Final paper", "paper"), ("Final Report", "paper"), ("Final Quiz", "quiz"), ("Final presentation", "presentation"),
    ("Registrar Final Exam", "final"), ("Final Exam", "final"), ("Final", "final"), ("Final (take-home) Exam", "final"), ("Final Package", "other"),
    ("Lab Final Exam", "exam"), ("Lab final", "exam"), ("Lab Bell Ringer Final", "exam"), ("Final Lab Team Project", "project"), ("Labatorials [8]", "lab"),
    ("Miderm", "exam"), ("Class activities pre-midterm 1", "assignment"), ("Midterm Report", "paper"), ("Midterm1", "exam"), ("Lab Quizzes (5)", "quiz"), ("Group formation", "other")])
def test_kind(name, want):
    assert kind(name) == want


def test_a_date_only_where_the_cell_is_one_day():
    assert when("Saturday, October 4, 2025 at 10:00 am")["date"] == "2025-10-04"
    assert when("Mar 10 2027 at 7:00 pm (2 Hours)") == {"date": "2027-03-10", "time": "19:00", "minutes": 120, "where": None}
    assert when("Oct 22 2025 at 04:00 pm ( 110 Minutes)")["minutes"] == 110  # BCEM 471, Fall 2025
    assert when("Feb 07 2025 at 12:00 am (50 Minutes)") == {"date": "2025-02-07", "time": None, "minutes": 50, "where": None}  # CHEM 433: the form's own midnight
    for said in ("Tutorials occur weekly starting Jan 18 2027.", "Mar 22 2027 - Mar 26 2027 Tutorial time", "Ongoing", "Feb 31 2027", ""):
        assert when(said) == {}


def outline(books, *more):
    """The new layout, down to what a test is about."""
    big = lambda text, y, page=0: line(text, 84, y, page, True, 10.5)
    return [line("BCEM 341 - Biochemistry of Life Processes", 72, 71, 0, True, 15.8), line("COURSE OUTLINE - Winter 2027", 72, 95, 0, True, 10.8),
            line("A. COURSE INFORMATION", 63, 123, 0, True, 10.5), big("4. Course Resources", 254), *books, big("5. Assessment Components", 400), *CHEM373,
            big("6. Letter Grade Conversion", 100, 2), line("Grade Limiting Statement", 90, 120, 2, True, 9.4),
            line("To pass the course, students must achieve a minimum grade of 50% in the laboratory component.", 90, 140, 2, size=9.4),
            big("7. Missed Course Assessments", 200, 2),
            Table([["Assessment", "What to Do", "Options/Next Steps"], ["Lab Reports (6 x 3%)", "Students must email the course coordinator", "18%"]], 220, 2),
            line("Approval Date: Dec 17 2026 07:41", 90, 400, 2, size=9.4), *more]


def test_an_outline_of_the_new_layout():
    head, text = line("Optional Textbook", 90, 322, 0, True, 9.4), "Justin K. Hines, Catherine Reinke, John Tymoczko, Biochemistry: A Short Course, 5th Edition: Macmillan."
    got, unread = facts(outline([head, line(text, 90, 341, size=9.4), line("Lectures will not be recorded.", 90, 366, size=9.4)]))
    assert unread is None and (got["title"], got["term"], got["approved"]) == ("BCEM 341 - Biochemistry of Life Processes", "Winter 2027", "2026-12-17")
    assert got["textbooks"] == [{"text": text, "need": "optional"}] and got["sections"]["Course Resources"] == ["Lectures will not be recorded."]
    assert len(got["parts"]) == 4  # and none from the table of what to do
    assert got["passRule"].startswith("To pass the course") and got["examPolicy"] is None and got["cutoffs"] is None


def test_no_textbook_needed_is_not_the_same_as_none_named():
    head = line("Textbooks", 90, 322, 0, True, 9.4)
    for said in ("No textbooks are required.", "This term we will not adopt any textbook.", "There is no text for this course.", "We won't use a textbook: I am using the course content"):
        assert facts(outline([head, line(said, 90, 341, size=9.4)]))[0]["textbooks"] == [], said
    assert facts(outline([]))[0]["textbooks"] is None


def test_a_table_cut_by_a_page_break_has_no_line_over_it():
    # as the new site's PDFs draw it: the edges of the columns start at the top of the page, and one row is left
    with pymupdf.open() as doc:
        page = doc.new_page()
        for x in (90, 263, 451, 533):
            page.draw_line((x, 47), (x, 71))
        page.draw_line((90, 71), (533, 71))
        for x, text in ((99, "Midterm 1"), (270, "Feb 05 2027 in Lecture"), (470, "25%")):
            page.insert_text((x, 62), text, fontsize=9)
        assert [i.rows for i in read(doc.tobytes()) if isinstance(i, Table)] == [[["Midterm 1", "Feb 05 2027 in Lecture", "25%"]]]


def test_a_cell_with_a_line_missing_keeps_its_words():
    # MATH 267, Winter 2027: over the second column nothing closes the title
    with pymupdf.open() as doc:
        page = doc.new_page()
        for a, b in (((90, 47), (228, 47)), ((90, 71), (533, 71)), ((90, 96), (533, 96)), ((90, 47), (90, 96)), ((228, 47), (228, 96)), ((533, 71), (533, 96))):
            page.draw_line(a, b)
        for x, y, text in ((112, 62, "Out-of-Class Activity"), (348, 62, "Day/Time"), (99, 86, "Term test 1"), (237, 86, "Friday, February 26, 2027 at 6:00 pm (90 Minutes)")):
            page.insert_text((x, y), text, fontsize=9)
        assert [i.rows for i in read(doc.tobytes()) if isinstance(i, Table)] == [
            [["Out-of-Class Activity", "Day/Time"], ["Term test 1", "Friday, February 26, 2027 at 6:00 pm (90 Minutes)"]]]


@pytest.mark.parametrize("tables", [
    # CPSC 471, BCEM 551 and MATH 251: the title alone before the page break, no title at all, and an empty column from the frame
    [Table([["Out-of-Class Activity", "Day/Time"]], 670, 0), Table([["Exam 1", "Friday, March 12, 2027 at 6:30 pm (90 Minutes)", ""]], 47, 1)],
    [Table([["Exam 1", "Friday, March 12, 2027 at 6:30 pm (90 Minutes)", ""]], 47, 1)],
    [Table([["Out-of-Class Activity", "Day/Time", ""], ["Exam 1", "Friday, March 12, 2027 at 6:30 pm (90 Minutes)", ""]], 621, 0)]])
def test_activities_outside_class_over_a_page_break(tables):
    lectures = Table([["Activity", "Day/Time"], ["Lecture 01", "MWF 10:00 - 10:50"]], 509, 0)
    assert activities([lectures, *tables]) == [
        {"activity": "Exam 1", "when": "Friday, March 12, 2027 at 6:30 pm (90 Minutes)", "date": "2027-03-12", "time": "18:30", "minutes": 90, "place": None}]


@pytest.mark.parametrize("number, term, days, off", [
    ("413", "Winter 2026", ["2025-02-10", "2025-03-17"], [0, 1]),  # CMMB 413, an old year left in
    ("591", "Fall 2024", ["2024-09-25", "2023-10-16"], [1]),
    ("203", "Winter 2026", ["2025-10-24"], [0]),  # CHEM 203, the outline of the fall before
    ("581", "Fall 2025", ["2025-08-03", "2025-12-12"], [0]),
    ("177", "Fall 2024", ["2024-08-28"], []),  # block week
    ("311", "Summer 2024", ["2024-08-23", "2024-09-20"], []),  # weeks past the end
    ("502A.1", "Fall 2024", ["2025-04-14"], []), ("502B.1", "Winter 2025", ["2024-09-26"], []), ("530A", "Spring 2026", ["2026-08-12"], []),
    ("503.05", "Fall 2025", ["2025-09-19", "2026-04-09"], []),  # one number, work over both terms
    ("507.01", "Summer 2026", ["2026-05-22", "2026-06-15"], [])])
def test_a_day_that_cannot_belong_to_its_term_is_marked(number, term, days, off):
    o = {"term": term, "parts": [{"name": "Midterm", "date": d} for d in days], "bonus": [], "outOfClass": [{"activity": "Midterm", "date": days[0]}]}
    for _ in range(2):  # and marked again the same way
        mark({URL: o}, [{"url": URL, "number": number, "term": term}])
        assert [n for n, p in enumerate(o["parts"]) if p.get("dateOff")] == off
        assert o["outOfClass"][0].get("dateOff", False) == (0 in off) and "termOff" not in o


def test_the_day_in_a_parts_name_wins_over_the_forms():
    # ERTH 580A, Fall 2026
    o = {"term": "Fall 2026", "parts": [{"name": "Written Report (Due: Apr 13 2027)", "date": "2026-12-04"}, {"name": "Talk (Due: Dec 4 2026)", "date": "2026-12-04"}],
         "bonus": [], "outOfClass": []}
    mark({URL: o}, [{"url": URL, "number": "580A", "term": "Fall 2026"}])
    assert [p.get("dateOff") for p in o["parts"]] == [True, None]


def test_text_under_the_list_of_people_names_nobody():
    # CPSC 393, Fall 2024: the numbered lines of the text stand as far in as the names
    titles = [line("Instructor", 46), line("Email", 150), line("Phone", 240), line("Office", 320), line("Hours", 380)]
    row = [line("Janet Leahy", 46, 112), line("a@ucalgary.ca", 150, 112), line("TBA", 240, 112), line("ICT 655", 320, 112), line("By appointment", 380, 112)]
    text = [line("The time expectations are as follows.", 36, 140), line("1. Expect to spend between 6 to 8 hours", 46, 160)]
    assert [p["name"] for p in people(titles + row + text, "Lecture 01")] == ["Janet Leahy"]


def test_an_outline_of_another_term_is_marked_but_not_the_second_half_of_a_course():
    o = {"term": "Fall 2025", "parts": None, "bonus": [], "outOfClass": []}
    mark({URL: o}, [{"url": URL, "number": "502B", "term": "Winter 2026"}])
    assert "termOff" not in o
    mark({URL: o}, [{"url": URL, "number": "203", "term": "Winter 2026"}])
    assert o["termOff"] is True


def test_a_footnotes_number_in_small_print_leaves_the_name():
    # PHYS 211, Fall 2025: a file printed at 6 points, whose raised numbers are less than a point smaller
    letters = lambda text, size, flags: [Char(c, (n, 0, n + 1, 1), flags, size) for n, c in enumerate(text)]
    assert words(letters("Final Exam", 5.93, 0) + letters("5", 5.08, 1)) == "Final Exam‹5›"
    # PHYS 521, Winter 2025: the number alone on the second line of its cell
    assert words(letters("2", 6.57, 1), 8.09) == "‹2›" and words(letters("2", 8.09, 0), 8.09) == "2"


URL = "https://science.ucalgary.ca/x/BIOL211-F2025-ALL-LEC-outline.pdf"


@pytest.fixture
def store(tmp_path, monkeypatch):
    for name in ("OUT", "TEXT"):
        monkeypatch.setattr(fof, name, tmp_path / f"{name}.json")
    return fof.Store()


def held(**more):
    return {"parts": [1], "cutoffs": None, "people": [], "classes": [], "sections": {"A": ["own words", "the same words"]}} | more


def test_an_answer_that_lost_the_parts_changes_nothing(store):
    assert store.put(URL, held(), None, "2026-12-01")
    assert not store.put(URL, held(parts=None), ("the weights do not add up to 100%", "90%"), "2026-12-29")
    assert store.facts[URL]["parts"] == [1] and store.days() == {URL: "2026-12-01"} and not store.unread


def test_a_second_run_gives_the_same_files(store):
    for n in range(fof.MANY):
        store.put(f"{URL}{n}", held(sections={"A": [f"own words {n}", "the same words"]}), None, "2026-12-01")
    store.save("2026-12-29")
    once = fof.OUT.read_text(), fof.TEXT.read_text()
    fof.Store().save("2026-12-29")
    assert once == (fof.OUT.read_text(), fof.TEXT.read_text())
    doc = json.loads(once[1])
    assert doc["shared"] == ["the same words"] and doc["outlines"][f"{URL}3"]["sections"] == {"A": ["own words 3", 0]}


def test_a_run_without_the_full_wording_keeps_every_fact(store):
    # GitHub's daily run: the wording is not ours to publish, so local/ is not there
    store.put(URL, held(cutoffs={"A": 90}), None, "2026-12-01")
    store.save("2026-12-01")
    before = json.loads(fof.OUT.read_text())["outlines"]
    fof.TEXT.unlink()
    again = fof.Store()
    again.put(f"{URL}2", held(), None, "2026-12-29")
    again.save("2026-12-29")
    after = json.loads(fof.OUT.read_text())["outlines"]
    assert after[URL] == before[URL] and after.keys() == {URL, f"{URL}2"}


def test_only_new_outlines_and_those_of_a_term_not_over_are_asked_for():
    terms = {"new": "Fall 2024", "over": "Fall 2025", "fresh": "Winter 2027", "old": "Winter 2027"}
    days = {"over": "2025-09-01", "fresh": "2026-12-23", "old": "2026-12-01"}
    assert fof.wanted(terms, days, "2026-12-29") == (["new"], ["old"])


def test_an_answer_that_is_no_whole_pdf_fails():
    for answer in (b"<html>Sign in</html>", b"%PDF-1.4 and then cut off"):
        with pytest.raises(ValueError):
            fof.whole(answer)
    assert fof.whole(b"%PDF-1.4 ... %%EOF\n")


def test_nobodys_email_is_published():
    said = {"people": [{"name": "A B", "email": "a.b@ucalgary.ca"}], "note": "Ask a.b@ucalgary.ca, or robin@ucalgary,ca, or (liaos@uc", "due": "Fridays @ 10:30 (@4pm), 2 @5% each"}
    assert fof.unmailed(said) == {"people": [{"name": "A B"}], "note": "Ask [email], or [email], or ([email]", "due": said["due"]}
    assert not fof.EMAIL.search(fof.OUT.read_text())


def test_the_committed_file_is_whole():
    assert fof.ROOT / "local" in fof.TEXT.parents  # the full wording is not ours to publish
    doc = json.loads(fof.OUT.read_text())
    for url, o in doc["outlines"].items():
        assert o["parts"] is None or abs(sum(p["weight"] for p in o["parts"]) - 100) < 0.015, url
        assert (o["parts"] is None) == any(u["url"] == url for u in doc["unread"]), url
    assert sum(bool(o["parts"]) for o in doc["outlines"].values()) > 0.9 * len(doc["outlines"])
