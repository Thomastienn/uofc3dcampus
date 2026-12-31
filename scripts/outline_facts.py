"""Everything a course outline of the Faculty of Science says, as plain values, for fetch_outline_facts.py, which writes them down.

Pure: facts() takes the lines and tables of outline_page.py. Wording stays as printed. A field is null where the outline does not say or could not
be read, and an empty list where it says there is none.
"""
import re
from datetime import datetime

from outline_page import Line, Table, join, plain
from outline_parts import MINUTES, cutoffs, footnotes, parts, when
from outline_sections import FIRST, NEW, paragraphs, split, template

TERM = r"(Fall|Winter|Spring|Summer) (\d{4})"
CLASS = re.compile(r"((?:Lecture|Lab|Tutorial|Tut|Seminar|Sem)\w* \d+)\b\s*:?\s*(.*)")
BOOKS = re.compile(r"(Required|Recommended|Optional) Textbooks?\s*(?:\(s\))?\s*:?\s*(.*)", re.I)
NO_BOOK = re.compile(
    r"\bno (formal |required |assigned |official |course |specific |mandatory |set )*text ?books?\b|\btext ?books? (is|are) not required|"
    r"\bthere is no text\b|(\bnot|n['’]t) (use|adopt|have|require) (a|any) text ?books?\b", re.I)
APPROVED = re.compile(r"(?:Electronically Approved -|Approval Date:) (\w{3} \d\d \d{4})")
# a sentence that says what a grade needs besides points
PASS = re.compile(
    r"\b(to|must|not) pass (the|this|both|each|all|a|in)\b|\bpassing (grade|mark)|\bto (pass|receive|obtain|earn|get|achieve|be eligible|qualify) .*\b(course|grade)\b.*\bmust\b|"
    r"\bmust (pass|achieve|obtain|earn|receive|complete|score|attain)\b|\b(maximum|highest|minimum) .*(letter |final |course )grade|\bgrade (higher|better|above|of C- or) |"
    r"\b(receive|result in|assigned|given|earn|get) (a|an)( final| course| letter| maximum| overall)* (grade of )?[“\"']?(F|D\+?)\b", re.I)
COLUMNS = {"Email": "email", "Phone": "phone", "Office": "office", "Hours": "hours", "Student/Office Hours": "hours"}
TAKEN = {"Course Coordinator(s)", "Lecture Section(s)", "Lab and Tutorial Sections", "Examination Policy", "Exam Policy", "Grade Limiting Statement",
         "Approved Mandatory & Optional Course Supplemental Fees", "Mandatory Supplemental Fees", "Optional Supplemental Fees"}


def tables(items):
    return [i for i in items if isinstance(i, Table)]


def lines(items):
    return [i for i in items if isinstance(i, Line)]


def stacks(column):
    """Lines of one column as cells, [(page, middle, text)]: those of one cell stand closer together than two rows do."""
    out = []
    for i in column:
        if out and out[-1][-1].page == i.page and i.y - out[-1][-1].y < 1.25 * i.size:
            out[-1].append(i)
        else:
            out.append([i])
    return [(c[0].page, (c[0].y + c[-1].y) / 2, plain(join(i.text for i in c))) for c in out]


def people(items, role):
    """The people of a list with no borders, under the titles of COLUMNS. A name stands at the middle of its row."""
    out, columns, held, titles = [], [], [], []

    def close():
        found = [stacks(c) for c in held]
        for page, y, name in found[0] if found else []:
            row = {k: next((t for p, at, t in cells if p == page and abs(at - y) < 6), None) for k, cells in zip(titles, found)}
            m = re.fullmatch(r"(\S+@\S+) ([\d ()x.-]+)?(.*)", row["email"] or "")  # columns with no gap between them are one line
            if m:
                row = row | {"email": m[1], "phone": (m[2] or "").strip() or row.get("phone"), "office": m[3] or row.get("office")}
            out.append({"role": role} | row | {"name": name})

    for i in lines(items):
        if i.text in ("Name", "Instructor"):
            close()
            columns, held, titles = [i.x], [[]], ["name"]
        elif columns and i.text in COLUMNS and not held[0]:
            columns.append(i.x)
            held.append([])
            titles.append(COLUMNS[i.text])
        elif i.bold or CLASS.match(i.text) and " : " in f"{i.text} ":
            close()
            columns, held, titles = [], [], []
            role = CLASS.match(i.text)[1] if CLASS.match(i.text) else role
        elif columns and i.x < columns[0] - 5:  # text under the list, whose numbered lines stand as far in as the names
            close()
            columns, held, titles = [], [], []
        elif columns:
            held[max(range(len(columns)), key=lambda n: (columns[n] <= i.x + 5, columns[n]))].append(i)
    close()
    return out


def once(found):
    """People who are listed for several classes, once each: role "Lecture 01" and "Lecture 02" become roles."""
    out = {}
    for p in found:
        role = p.pop("role")
        out.setdefault(tuple(p.items()), []).append(role)
    return [{"roles": roles} | {k: v for k, v in p if v} for p, roles in out.items()]


def classes(said):
    """[{name, time}] of "Lab 01 T 08:30 - 11:20"."""
    return [{"name": m[1], "time": m[2] or None} for m in map(CLASS.fullmatch, said) if m]


def activities(items):
    """What is held outside class time: [{activity, when (as printed), date, time, minutes, place}]."""
    out, columns = [], None
    for t in tables(items):
        rows = t.rows
        if columns is None or len(rows[0]) != len(columns):  # the frame around some tables makes one more column, with nothing in it
            rows = [list(r) for r in zip(*(c for c in zip(*rows) if any(c)))]
        if re.search(r"^(Out-of-Class )?Activity$", rows[0][0]) and len(rows[0]) > 1:
            columns, rows = [c.lower() for c in rows[0]], rows[1:]
        elif rows and len(rows[0]) == 2 and when(rows[0][1]):  # its header is all that stands on the page before
            columns = ["out-of-class activity", "day/time"]
        if not columns or "out-of" not in columns[0] and "duration" not in columns or rows and len(rows[0]) != len(columns):
            continue
        for row in rows:
            cell = dict(zip(columns, map(plain, row)))
            said = cell.get("date and time") or cell.get("day/time")
            at, long = when(said or ""), re.fullmatch(r"(\d+(?:\.\d+)?) (Minute|Hour|Day)s?", cell.get("duration", ""))
            if row[0]:
                out.append({"activity": plain(row[0]), "when": said or None, "date": at.get("date"), "time": at.get("time"),
                            "minutes": round(float(long[1]) * MINUTES[long[2].lower()]) if long else at.get("minutes"), "place": cell.get("location") or None})
    return out


def textbooks(sections):
    """([{text, need}] | [] | None, {heading: the items after the books}). need: required, recommended or optional, as printed."""
    books, left, none = [], {}, False
    for heading, items in sections:
        under = BOOKS.fullmatch(heading)
        if under or heading == "Textbooks":
            books += [{"text": b, "need": under[1].lower()} for b in entries(items, lambda i, last: i.y - last.y < 1.35 * i.size and not i.bold)] if under else []
            if under:
                items = items[next((n for n, i in enumerate(items) if n and not (isinstance(i, Line) and i.page == items[n - 1].page and i.y - items[n - 1].y < 1.35 * i.size)), len(items)):]
        elif heading == "Course Site & Materials":
            for n, i in enumerate(items):
                m = isinstance(i, Line) and BOOKS.fullmatch(plain(i.text))
                if m:
                    after = [i._replace(text=m[2])] * bool(m[2]) + items[n + 1:]
                    books += [{"text": b, "need": m[1].lower()} for b in entries(after, lambda b, last, label=i.x: b.x > label + 8)]
            items = [i for n, i in enumerate(items) if not (isinstance(i, Line) and BOOKS.fullmatch(plain(i.text)))]
        else:
            continue
        said = paragraphs(items)
        none = none or any(NO_BOOK.search(p) for p in said)
        left[heading] = [p for p in said if not any(p in b["text"] or b["text"] in p for b in books)]
    return books or ([] if none else None), left


def entries(items, belongs):
    """The books of a list: each ends with its publisher and a full stop."""
    out, last = [], None
    for i in items:
        if not isinstance(i, Line) or last and i.page == last.page and not belongs(i, last) or not last and not belongs(i, i):
            break
        if out and not out[-1][-1].endswith("."):
            out[-1].append(i.text)
        else:
            out.append([i.text])
        last = i
    return [plain(join(e)) for e in out]


def heading_of(items, kind):
    """(title, term) as the first page prints them: "BIOL 211 - Biomolecules and Cellular Systems", "Fall 2025"."""
    top = " ".join(i.text for i in lines(items) if (i.y > 30 if kind == NEW else i.bold or kind == FIRST) and i.page == 0)
    m = re.search(rf"(.*?) COURSE OUTLINE - {TERM}" if kind == NEW else rf"(.*?) - {TERM}", top, re.I)
    return (plain(m[1]), f"{m[2].capitalize()} {m[3]}") if m else (None, None)


def facts(items):
    """(facts, unread): unread is None, or (why the parts could not be read, what was seen)."""
    kind = template(items)
    if not kind:
        said = " ".join(i.text for i in lines(items))
        return None, ("laid out in none of the three ways" if said else "a picture with no text", said[:200])
    new, sections = kind == NEW, split(items)
    first = {}
    for heading, body in sections:
        first.setdefault(heading, body)
    of = lambda *names: next((first[n] for n in names if n in first), [])
    text = {}
    for heading, body in sections:
        if heading not in TAKEN:
            text.setdefault(heading, []).extend(paragraphs(body))

    graded = of("Assessment Components")
    share, bonus, unread = parts(graded)
    notes = set(footnotes(graded).values())
    text["Assessment Components"] = [p for p in paragraphs(lines(graded)) if p not in notes and not any(p in n for n in notes)]
    letters, _ = cutoffs(graded if kind == FIRST else of("Letter Grade Conversion"))
    if letters and kind != FIRST:
        text["Letter Grade Conversion"] = paragraphs(lines(of("Letter Grade Conversion")))
    books, left = textbooks(sections)
    for heading in [h for h in text if BOOKS.fullmatch(h) or h == "Textbooks"]:
        text.pop(heading)
    for heading, said in left.items():
        text["Course Resources" if new else heading] = text.get("Course Resources", []) * new + said

    rule = paragraphs(of("Grade Limiting Statement"))
    for heading in ("Assessment & Grading", "Assessment Components", "Letter Grade Conversion"):
        found = [p for p in text.get(heading, []) if PASS.search(p)]
        rule += found
        text[heading] = [p for p in text.get(heading, []) if p not in found]
    held = "Course Activities" if new else "Scheduled Out-Of-Class Activities"
    text[held] = paragraphs(lines(of(held)))
    if new:
        who = [{"name": plain(r[1]), "role": plain(r[0])} for t in tables(of("Instructional Team")) for r in t.rows if r[1] != "Name" and r[1]]
        text.pop("Instructional Team", None)
        met = classes(f"{r[0]} {r[1]}".strip() for t in tables(of(held)) for r in t.rows if len(r) > 1)
    else:
        who = people(of("Course Coordinator(s)"), "Coordinator") + people(of("Lecture Section(s)"), None)
        met = classes([i.text for i in lines(of("Lecture Section(s)", "Course Coordinator(s)")) if i.bold or kind == FIRST] + [c for t in tables(of("Lab and Tutorial Sections")) for r in t.rows for c in r])
    approved = [datetime.strptime(m[1], "%b %d %Y").date().isoformat() for i in lines(items) for m in [APPROVED.search(i.text)] if m]
    title, term = heading_of(of("Course Coordinator(s)" if kind == FIRST else ""), kind)
    text[""] = [p for p in text.get("", []) if not re.search(rf"{TERM}$|COURSE OUTLINE", p, re.I) and p != title]
    exam = [p for p in paragraphs(of("Exam Policy" if new else "Examination Policy")) if not p.startswith("See also Section G of the Calendar")]
    fees = [p for h in ("Approved Mandatory & Optional Course Supplemental Fees", "Mandatory Supplemental Fees", "Optional Supplemental Fees") for p in paragraphs(of(h))]
    done = lambda p: APPROVED.search(p) or re.fullmatch(r"(Department|Associate Dean's) Approval", p)
    return {
        "title": title, "term": term, "approved": max(approved, default=None), "parts": share, "bonus": bonus, "cutoffs": letters,
        "textbooks": books, "examPolicy": "\n".join(exam) or None, "passRule": "\n".join(rule) or None, "fees": "\n".join(fees) or None,
        "outOfClass": activities(of(held)), "people": once(who), "classes": met,
        "sections": {h: said for h, said in ((h, [p for p in t if not done(p)]) for h, t in text.items()) if said},
    }, unread
