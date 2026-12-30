"""The headed sections of a course outline of the Faculty of Science, from what outline_page.py read. Used by outline_facts.py.

Three templates, told apart by their first heading:
- FIRST, up to Fall 2024: "3. Grading:" at the left edge, with bold headings of its own under it (UNDER_FIRST)
- OLD, Winter 2025 to Summer 2026: "7." stands beside a bold heading of one to three lines
- NEW, from Fall 2026: "5. Assessment Components" in one line, with bold headings of its own under it (UNDER)
"""
import re

from outline_page import Line, join, plain

FIRST, OLD, NEW = "until Fall 2024", "Winter 2025 to Summer 2026", "from Fall 2026"
HEADINGS = {  # of OLD, whose lines may stand on two pages
    "Course Coordinator(s)", "Lecture Section(s)", "Lab and Tutorial Sections", "Scheduled Out-Of-Class Activities", "Additional Course Delivery Details",
    "Course Site & Materials", "Approved Mandatory & Optional Course Supplemental Fees", "Requisites", "Course Learning Outcomes", "Assessment Components",
    "Assessment & Grading", "Examination Policy", "Missed Components of Term Work", "Letter Grade Conversion", "Equity Diversity & Inclusion",
    "Course Communication", "Academic Integrity and Misconduct", "Acceptable & Prohibited Tools and Resources", "Writing Across the Curriculum",
    "Academic Accommodations", "Instructor Intellectual Property.", "Recording of Lecture", "Freedom of Information & Privacy",
    "Human & Living Organism Studies Statements", "Additional Course Policies or Procedures"}
NAMES = {  # of FIRST, by what the later ones call the same
    "Course": "Course Coordinator(s)", "Grading": "Assessment Components", "Course Materials": "Course Site & Materials",
    "Academic Assessment & Examination Policy": "Examination Policy", "Missed Components Of Term Work": "Missed Components of Term Work",
    "Scheduled Out-of-Class Activities": "Scheduled Out-Of-Class Activities", "Writing Across The Curriculum Statement": "Writing Across the Curriculum",
    "Approved Mandatory And Optional Course Supplemental Fees": "Approved Mandatory & Optional Course Supplemental Fees"}
UNDER_FIRST = re.compile(r"(Course Site|Equity Diversity & Inclusion|(In Person|Online) Delivery Details|Course Outcomes):")
UNDER = re.compile(  # of NEW
    r"Course Site|(Optional |Required )?Textbooks?|Technology Required|(Mandatory|Optional) Supplemental Fees|Grade Limiting Statement|Group Work Assessment|"
    r"Lab Exemption|Acceptable & Prohibited Tools & Resources|Exam Policy|Resources & Support|Informal Review|Formal Grade Reappraisal Request|"
    r"Accommodations for Disability or Medical Conditions|Accommodations Based on Other Protected Grounds|Other Required Course Materials|"
    r"Laboratory Safety (Course|Policies)|Academic Accommodations in the Lab")


def template(items):
    """FIRST, OLD, NEW, or None for a file laid out as none of them."""
    for i in items:
        if isinstance(i, Line) and i.text.startswith("1. Course: "):
            return FIRST
        if isinstance(i, Line) and re.fullmatch(r"A\. COURSE INFORMATION", i.text, re.I):
            return NEW if i.bold else OLD
    return None


def beside(number, before):
    """How many of the bold lines before a number are its heading."""
    rest = number.text.partition(".")[2].strip()
    tail = []
    while len(tail) < 3 and len(tail) < len(before) and isinstance(before[-1 - len(tail)], Line) and before[-1 - len(tail)].bold:
        tail.insert(0, before[-1 - len(tail)])
    for n in range(len(tail) + 1):
        if join([i.text for i in tail[len(tail) - n:]] + [rest]) in HEADINGS:
            return n
    return 0


def split(items):
    """[(heading, items)] of an outline, the part above the first heading under ""."""
    kind, out, items = template(items), [("", [])], list(items)
    new = kind == NEW
    while items:
        i = items.pop(0)
        before = out[-1][1]
        if isinstance(i, Line) and kind == FIRST:
            m = i.x < 45 and re.match(r"\d\. ([A-Z].*?):\s*(.*)", i.text)
            if m or i.bold and UNDER_FIRST.fullmatch(i.text):
                out.append((NAMES.get(m[1], m[1]) if m else i.text[:-1], [i._replace(text=m[2])] if m and m[2] else []))
                continue
        elif isinstance(i, Line):
            if new and i.bold and i.x < 93 and (i.size > 10.2 and re.match(r"(\d+|[A-D])\. ", i.text) or UNDER.fullmatch(i.text)):
                out.append((re.sub(r"^\w+\. ", "", i.text), []))
                continue
            if not new and i.x < 45 and re.match(r"[A-F]\. ", i.text):
                out.append((i.text[3:], []))
                continue
            if not new and 45 < i.x < 66 and re.match(r"\d+\.( |$)", i.text):
                # the heading's last line may be read before or after its number
                if len(i.text) < 4 and items and isinstance(items[0], Line) and items[0].bold and abs(items[0].y - i.y) < 3:
                    i = i._replace(text=f"{i.text} {items.pop(0).text}")
                n = beside(i, before)
                if i.x < 55 and not n and i.text.partition(".")[2].strip() not in HEADINGS:  # some files are printed smaller, further to the left
                    before.append(i)
                    continue
                tail = [before.pop() for _ in range(n)][::-1]
                out.append((join([t.text for t in tail] + [i.text.partition(".")[2].strip()]), []))
                continue
        before.append(i)
    return out


def paragraphs(items):
    """The text of a section, a string for each paragraph, list item or row of a table."""
    out, last = [], None
    for i in items:
        if not isinstance(i, Line):
            out += [[" | ".join(plain(c) for c in row if c)] for row in i.rows if any(row)]
            last = None
            continue
        if last and i.page == last.page and abs(i.y - last.y) < 3:  # further along the same line
            out[-1][-1] += (" " if i.x - last.x < 15 else " | ") + i.text
            continue
        if last and i.page == last.page:
            goes_on = i.y - last.y < 1.35 * i.size and abs(i.x - last.x) < 4
        else:
            goes_on = last and abs(i.x - last.x) < 4 and not re.search(r"[.:;?!]$", last.text)
        if goes_on and not re.match(r"(\d+[.)]|[-•–*]) ", i.text):
            out[-1].append(i.text)
        else:
            out.append([i.text])
        last = i
    return [t for t in (plain(join(p)) for p in out) if t]
