"""What an outline's tables say about grades: the parts of the final grade and the percent each letter needs. Used by outline_facts.py.

Pure: takes the tables outline_page.py read, and gives back a value or why there is none. No number is repaired: parts that do not add up to
100% are not given at all.
"""
import re
from datetime import datetime

from outline_page import Line, plain, unnumbered

DATE = r"(?:[A-Z][a-z]+day, )?([A-Z][a-z]{2})[a-z]* (\d{1,2}), ?(\d{4})|([A-Z][a-z]{2}) (\d\d) (\d{4})"
# a cell that is a day and nothing more: a day inside a sentence may be a start or an end
WHEN = re.compile(rf"(?:{DATE})(?: at (\d{{1,2}}:\d\d [ap]m))?(?: \( ?(\d+(?:\.\d+)?) (Minute|Hour|Day)s?\))?(?: ((?:in|out|on|at)\b[\w -]*))?", re.I)
MINUTES = {"minute": 1, "hour": 60, "day": 1440}
PERCENT = re.compile(r"(\d+(?:\.\d+)?)\s*%")
LETTERS = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D"]
EXTRA = re.compile(r"\bbonus\b|\bextra\b|\badditional \d", re.I)

# what a part is, by the first that its name fits
KINDS = [(kind, re.compile(words, re.I)) for kind, words in (
    ("final", r"^(?!.*\b(lab|laboratory|practical|bell)\b).*(\bregistrar|\bfinal (\(?(written|oral|take[- ]?home|cumulative|comprehensive)\)? )*exam)"),
    ("exam", r"^(?!.*project).*(\bexam|\btests?\b|\b(lab|laboratory|practical) finals?$|(?<!pre-)(?<!post-)(mid?-?\s?t|mid)erms?(?![a-z])(?!.*\b(report|presentation|check|outline|project|paper|proposal|discussion|review|reflection)\b)|\bpractical (assessment|evaluation)|\bpracticums?\b|bell ?ringer)"),
    ("quiz", r"quiz"),
    ("participation", r"participat|attendance|engagement|top ?hat|clicker|citizenship|exit ticket|classroom responses"),
    ("presentation", r"presentation|\bposter|seminar|\btalks?\b|debate|\bpitch|showcase|\boral\b"),
    ("project", r"project|capstone|\bdemos?\b|milestone|prototype|design challenge"),
    ("lab", r"\blabs?\b|laborator|labatorial|experiment|field (trip|work|school)"),
    ("paper", r"paper|essay|report|thesis|literature|proposal|manuscript|critique|writing|reflection|review|abstract|\bdraft"),
    ("assignment", r"assignment|homework|webwork|problem|exercise|worksheet|case stud|activit|tutorial|portfolio|\bsets?\b|\btasks?\b|discussion|journal"),
)]


def kind(name):
    """The kind of a part. A "Final" that says no more is an exam."""
    if re.fullmatch(r"(lecture |cumulative |comprehensive )*final( test)?|take[- ]?home final", name, re.I):
        return "final"
    return next((k for k, words in KINDS if words.search(name)), "other")


def when(text):
    """{date, time, minutes, where} of a cell that is one full day; {} for anything else. No test starts at "12:00 am": the form puts it there."""
    m = WHEN.fullmatch(text.strip())
    if not m:
        return {}
    try:
        day = datetime.strptime(" ".join((m[1] or m[4], m[2] or m[5], m[3] or m[6])).title(), "%b %d %Y")
    except ValueError:
        return {}
    time = m[7] and datetime.strptime(m[7].upper(), "%I:%M %p").strftime("%H:%M")
    return {"date": day.date().isoformat(), "time": None if time and time < "01:00" else time,
            "minutes": m[8] and round(float(m[8]) * MINUTES[m[9].lower()]), "where": m[10]}


def footnotes(items):
    """{number: text} of the notes printed under a table. The section's own text goes on after them: further left, or, where both start at
    the same edge, after a gap."""
    notes, last, left, above = {}, None, 0, None
    edge = min((i.x for i in items if isinstance(i, Line) and i.text[0] != "‹"), default=0)
    for i in items:
        if not isinstance(i, Line):
            last = None
            continue
        m = re.match(r"‹(\d+)›\s*(.*)", i.text)
        if m:
            last, left = m[1], i.x
            notes[last] = m[2]
        elif last and i.x > left - 1 and not i.text.startswith("Each piece of work (") and (left > edge + 1 or i.x > left + 4 or (i.y - above.y < 1.6 * i.size if i.page == above.page else above.text[-1] not in ".:!?")):
            notes[last] += " " + i.text
        else:
            last = None
        above = i
    return {n: plain(t) for n, t in notes.items()}


def weight_table(items):
    """(header, rows) of the table of weights, followed over page breaks; (None, []) when there is none."""
    header, rows, page, first = None, [], None, {}
    for i in items:
        first.setdefault(i.page, i)
    for t in items:
        if isinstance(t, Line) or not t.rows:
            continue
        head = [plain(c).lower() for c in t.rows[0]]
        if "weight" in head and header in (None, head):
            header, more = head, t.rows[1:]
        elif header and t.page == page + 1 and first[t.page] is t and len(head) == len(header):
            more = t.rows
        else:
            continue
        page = t.page
        for row in more:
            at = header.index("weight")
            if rows and not row[at] and not row[0] and any(row):  # the rest of a row that the page break cut
                rows[-1] = [" ".join(filter(None, pair)) for pair in zip(rows[-1], row)]
            elif any(row):
                rows.append(row)
    return header, rows


def parts(items):
    """(parts, bonus, None), or (None, [], (why, what was seen)) of the section Assessment Components."""
    header, rows = weight_table(items)
    if not rows:
        return None, [], ("no table of weights", " ".join(i.text for i in items if isinstance(i, Line))[:200])
    notes, out = footnotes(items), []
    for row in rows:
        name, cell = row[0], lambda title: next((unnumbered(row[n]) for n, h in enumerate(header) if h.startswith(title)), "")
        weight = PERCENT.fullmatch(cell("weight"))
        if not weight:
            return None, [], ("a weight that is not one number", f"{unnumbered(name)}: {cell('weight') or 'none'}"[:200])
        due = cell("due date")
        at = when(due)
        number = float(weight[1])
        part = {"name": unnumbered(name), "weight": int(number) if number.is_integer() else number, "kind": kind(unnumbered(name)), "due": due or None}
        more = {**at, "where": cell("location") or at.get("where"), "how": cell("modality"), "note": " ".join(notes[n] for n in re.findall(r"‹(\d+)›", name) if n in notes)}
        out.append(part | {k: v for k, v in more.items() if v})
    whole = lambda some: abs(sum(p["weight"] for p in some) - 100) < 0.015  # 3 x 33.33
    extra = [p for p in out if EXTRA.search(p["name"])]
    if whole(out):
        return out, [], None
    rest = [p for p in out if p not in extra]
    if extra and whole(rest):
        return rest, extra, None
    return None, [], ("the weights do not add up to 100%", f"{round(sum(p['weight'] for p in out), 2)}%: " + ", ".join(f"{p['name']} {p['weight']}%" for p in out)[:300])


def cutoffs(items):
    """({letter: percent}, None), or (None, what was seen) of the section Letter Grade Conversion; (None, None) where it has no such table."""
    rows = [r for t in items if not isinstance(t, Line) for r in t.rows]
    at = next((n for n, r in enumerate(rows) if "A+" in r or "A" in r and "B" in r), None)
    if at is None:
        return None, None
    values = rows[at + 1] if at + 1 < len(rows) else []
    said = {letter: v for letter, v in zip(rows[at], values) if letter in LETTERS and v}
    seen = ", ".join(f"{k} {v}" for k, v in said.items())
    found = {letter: re.fullmatch(r"(\d+(?:\.\d+)?)\s*%?", v) for letter, v in said.items()}
    if not found or not all(found.values()):
        return None, seen or "no percents"
    out = {letter: float(m[1]) for letter, m in found.items()}
    if list(out.values()) != sorted(out.values(), reverse=True) or max(out.values()) > 100:
        return None, seen
    return {k: int(v) if v.is_integer() else v for k, v in out.items()}, None
