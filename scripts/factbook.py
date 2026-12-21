"""Read the tables of a University of Calgary Fact Book, and check each against the totals printed in it. Imported by fetch_factbooks.py.

A number is as printed. Nothing is repaired: a total that its rows do not add up to is reported with the table.
"""

import re

CELL = re.compile(r"-|\(? ?\d{1,3}(?:[ ,]\d{3})*(?:\.\d+)?\)?|\(?\d+(?:\.\d+)?\)?")
FOOT = re.compile(r"\s*(\([a-z]\)\s|Source:|May not add|University appointed)")
YEAR = r"(?:19|20)\d\d(?:-\d\d)?"
# kind -> what the first lines of its pages say
KINDS = {
    "students": r"FULL-TIME STUDENTS BY (DEGREE SOUGHT|FACULTY)",
    "degrees": r"DEGREES AND DIPLOMAS GRANTED( \(CONTINUED\))? (TOTAL )?" + r"\d{4} \d{4} \d{4} \d{4}",
    "staff": r"FULL-TIME EQUIVALENT (ACADEMIC AND SUPPORT )?STAFF( \(A\))? \d{4}-\d\d \d{4}-\d\d \d{4}-\d\d",
    "staff-by-faculty": r"FULL-TIME (EQUIVALENT )?(ACADEMIC STAFF|FACULTY) IN FACULTIES BY RANK",
    "research": r"SPONSORED RESEARCH( REVENUE)?( AND SPECIAL PURPOSE .*?)? BY FACULTY",
    "revenue": r"REVENUES? (AND|&) EXPEN(DITURES|SES?)",
    "space-by-building": r"SPACE (INVENTORY )?BY BUILDING",
    "space-by-faculty": r"SPACE (INVENTORY )?BY FACULTY AND USE",
}
USES = ["Instructional", "Office", "Research", "Other", "Total"]


def flat(text):
    return re.sub(r"\s+", " ", text).strip()


def number(cell):
    """A printed cell as a number: a dash is nought, brackets are a minus."""
    if cell == "-":
        return 0
    digits = re.sub(r"[ ,()]", "", cell)
    n = float(digits) if "." in digits else int(digits)
    return -n if cell.startswith("(") else n


def cells(line):
    """(label, [(right edge, number)]) of a line; what stands before the first number is the label."""
    if re.search(r"\d,\d{3}", line):  # thousands marked by commas: a single space parts two numbers
        gap = r"\(?\d[\d,.]*\)?(?=\s|$)|-(?=\s|$)|\S+"
    elif re.search(r"\d\.\d", line):  # one decimal ends a number, whatever space follows
        gap = r"\d{1,3}(?: \d{3})*\.\d+(?=\s|$)|-(?=\s|$)|\S+"
    else:
        gap = r"\S+(?: \S+)*"
    parts = [(m.start(), m.group()) for m in re.finditer(gap, line)]
    label, out = "", []
    for at, text in parts:
        if CELL.fullmatch(text) and (label or at > 25):
            out.append((at + len(text), number(text)))
        elif not out:
            label = f"{label} {text}".strip()
    return label, out


def columns(kind, lines):
    """(index of the line that heads the columns, [(name, right edge or None)])."""
    for i, line in enumerate(lines):
        if kind == "space-by-faculty":
            if "INSTRUCTIONAL" in line:
                return i, [("Athletic facilities" if u == "Other" and "ATHLETIC" in lines[i - 1] else u, None) for u in USES]
            continue
        years = [(m.group(), m.end()) for m in re.finditer(YEAR, line)]
        if years and not re.sub(YEAR + r"|\(.\)|SINCE|FACULTY|FIELD OF STUDY", "", line).strip():
            if kind == "degrees":
                return i, [(f"{y} {s}", None) for y, _ in years for s in ("spring", "fall")] + [("since 1967", None)]
            return i, years
    return 0, []


def rows(page, cols):
    """[label, value, ...] a line, and [label] for a heading. A line short of cells is matched by where they stand: a blank stays None."""
    out = []
    for line in page.split("\n"):
        label, got = cells(line)
        if out and len(out[-1]) == 1 and is_total(out[-1][0]) and " " in out[-1][0] and got:  # a total's name on two lines
            label = f"{out.pop()[0]} {label}"
        if got and len(got) == len(cols):
            out.append([label, *(v for _, v in got)])
        elif got and label and len(got) < len(cols) and all(e for _, e in cols):
            vals = [None] * len(cols)
            for end, v in got:
                vals[min(range(len(cols)), key=lambda i: abs(cols[i][1] - end))] = v
            out.append([label, *vals])
        elif label and not got:
            out.append([label])
    return out


def is_total(label):
    return bool(re.match(r"(GRAND |SUB)?TOTAL", label.upper()))


def check(table):
    """Every total row against its rows. -> (totals tried, [what is off]).

    A total stands for some run of rows and smaller totals right above it. The rows it stands for are not marked, so it passes
    where one such run adds up to it in every column, and then takes that run's place for the next total."""
    stack, tried, off = [], 0, []
    slack = 2 if table["rounded"] else 0  # only where the page itself says rounding keeps it from adding up
    # programs closed before the printed years are in the count since 1967 but have no row
    n = len(table["columns"]) - (table["kind"] == "degrees")
    for r in table["rows"]:
        if len(r) == 1:
            continue
        want = [v or 0 for v in r[1:n + 1]]
        if is_total(r[0]):
            tried, add, best = tried + 1, [0] * n, None
            for k in range(len(stack) - 1, -1, -1):
                add = [round(x + (y or 0), 1) for x, y in zip(add, stack[k][1:])]
                gap = max(abs(x - y) for x, y in zip(add, want))
                best = min(best or (gap, k, add), (gap, k, add), key=lambda b: b[0])
            if best and best[0] <= slack:
                del stack[best[1]:]
            else:
                off.append(f"{r[0]}: printed {want}, the nearest its rows add up to is {best and best[2]}")
                while stack and not is_total(stack[-1][0]):
                    stack.pop()
        if table["kind"] == "space-by-faculty" and not r[0].startswith("PERCENT"):
            tried += 1
            if abs(sum(r[1:5]) - r[5]) > slack:
                off.append(f"{r[0]}: its uses add up to {sum(r[1:5])}, printed {r[5]}")
        stack.append(r)
    return tried, off


def read(kind, edition, text):
    """The one table of this kind in an edition's text (pdftotext -layout), its pages joined; None where it has none."""
    table = None
    for n, page in enumerate(text.split("\f"), 1):
        head = flat(page[:1500])[:420].upper()
        if n < 12 or "CONTENTS" in head[:60] or not re.search(KINDS[kind], head):
            continue
        lines = page.split("\n")
        first, cols = columns(kind, lines)
        if not cols and "CONTINUED" in head and table:
            first, cols = next(i for i, x in enumerate(lines) if "ontinued" in x), [(c, None) for c in table["columns"]]
        if not cols or kind == "students" and len(cols) < 8:
            continue
        if table is None:
            unit = re.search(r"Assignable Square Metres|Net Square Metres|\$000'?S", page, re.I)
            table = {"kind": kind, "edition": edition, "pages": [], "title": flat(" ".join(lines[:first])),
                     "unit": unit and unit.group(), "columns": [c for c, _ in cols], "rows": [], "notes": [],
                     "rounded": bool(re.search(r"may not add to total", page, re.I))}
        if [c for c, _ in cols] == table["columns"]:
            table["pages"].append(n)
            foot = next((i for i, x in enumerate(lines) if i > first and FOOT.match(x)), len(lines))
            table["rows"] += rows("\n".join(lines[first + 1:foot]), cols)
            table["notes"] += filter(None, [flat(" ".join(lines[foot:]))])
    return table
