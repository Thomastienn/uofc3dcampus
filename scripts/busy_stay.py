"""People who are on campus but not in class, for build_busy.py: how many in each half hour, and where they eat or sit. Reads
data/places.json.

The timetable says when each class meets, not who takes which. So made-up students each take four or five courses of the term that do
not clash, one section of each kind, and their gaps between classes are read off. Nobody counts these people, so what a gap means is
set by the one count of this campus by the hour, its Wi-Fi users in 2006, and what they do in it by counts from elsewhere
(docs/research/busy.md).
"""
import collections
import random
from typing import NamedTuple

import numpy as np

import analysis_data as data

STUDENTS, FOUR = 6000, .4  # made-up students, and the share of them who take four courses, not five
# set so that people on campus by the hour are like the Wi-Fi users (docs/research/busy.md): the share
# of a gap spent on campus; of those who are there half an hour before their first class, and of them another half hour before; of those
# who stay on after their last, and of them another half hour on
GAP, EARLY, BEFORE, LINGER, ON = .5, .3, .8, .3, .9
# hour -> of those people, the share where food is sold: a dining building's part of the people in all buildings but the lecture one, IIIT
# Delhi (I-BLEND), an hour earlier, as lunch is. After 16:00 our guess: most outlets here close, and there it is the residents' dinner
EAT = ([8, 9, 10, 11, 11.5, 12, 12.5, 13, 13.5, 14, 16, 18, 20, 22], [.3, .25, .21, .25, .28, .31, .36, .32, .27, .23, .25, .25, .15, .1])
MEALS = {"source": "I-BLEND, IIIT Delhi", "url": "https://doi.org/10.6084/m9.figshare.6007652", "read": "2026-12-30"}  # of EAT; CC0
SEATS = {"source": "Waitz, the live count of TFDL", "url": "https://waitz.io/ucalgary", "read": "2026-12-30"}
LIBRARY = "TFDL", 995  # seats: the capacities SEATS gives for floors 2 to 6, added up; the map lists 156


class Days(NamedTuple):
    """Of the students of a term, by the change of the week (as in busy_walk.at_changes): how many go straight from class to class, and of
    the others whose class ends, or starts, the share who stay on campus, or were on it. free: people not in class in each half hour."""
    straight: np.ndarray
    stay: np.ndarray
    was: np.ndarray
    free: np.ndarray


def weeks(courses, on, students, seed=1):
    """(made-up student, day, half hour): 0, or 1 and the row of the class they are in. courses: of each class, its course and its kind."""
    parts = collections.defaultdict(lambda: collections.defaultdict(list))
    for i, (course, kind) in enumerate(courses):
        if students[i] >= 1 and on[i].any():
            parts[course][kind].append(i)
    held = [[*kinds.values()] for kinds in parts.values()]
    size = np.array([max(sum(students[i] for i in rows) for rows in kinds) for kinds in held], float)
    busy = [sum(1 << int(k) for k in np.flatnonzero(week)) for week in on.reshape(len(on), -1)]
    pick, draw = np.random.default_rng(seed), random.Random(seed)
    out = np.zeros((STUDENTS, on[0].size), int)
    for who in out:
        taken, left = 0, 4 if draw.random() < FOUR else 5
        for c in pick.choice(len(held), min(12, len(held)), replace=False, p=size / size.sum()):
            mine, then = [], taken
            for rows in held[c]:
                open_ = [i for i in rows if not busy[i] & then]
                if not open_:
                    break
                mine.append(draw.choices(open_, [students[i] for i in open_])[0])
                then |= busy[mine[-1]]
            else:
                for i in mine:
                    who[on[i].ravel() > 0] = i + 1
                taken, left = then, left - 1
            if not left:
                break
    return out.reshape(STUDENTS, *on.shape[1:])


def days(courses, on, students):
    """The Days of a term."""
    who = weeks(courses, on, students)
    each = (students @ on.reshape(len(on), -1)).sum() / max((who > 0).sum(), 1)  # students for each made-up one
    edge = np.zeros((*who.shape[:2], 1), int)
    before, after = np.concatenate([edge, who], 2), np.concatenate([who, edge], 2)
    had, more = np.cumsum(before > 0, 2) > 0, np.cumsum(after[..., ::-1] > 0, 2)[..., ::-1] > 0
    count = lambda x: x.sum(0) * each
    ended, starting = (before > 0) & (after == 0), (before == 0) & (after > 0)
    last, first = count(ended & ~more), count(starting & ~had)
    free = GAP * count((who == 0) & had[..., :-1] & more[..., :-1])
    came = stayed = np.zeros(len(free))
    for k in range(free.shape[1]):
        stayed = ON * stayed + LINGER * last[:, k]
        free[:, k] += stayed
        came = BEFORE * came + EARLY * first[:, -1 - k]
        free[:, -1 - k] += came
    share = lambda gap, edge_, part: ((GAP * count(gap) + part * edge_) / np.maximum(count(gap) + edge_, 1e-9)).ravel()
    return Days(count((before > 0) & (after > 0) & (before != after)).ravel(), share(ended & more, last, LINGER), share(starting & had, first, EARLY), free.ravel())


def eating(hour):
    return np.interp(hour, *EAT)


def spots():
    """({building: share of the places that sell food}, {building: share of the seats to sit in between classes})."""
    food, seats = collections.Counter(), collections.Counter()
    for p in data.read("places.json")["places"]:
        if p["b"] and p["kind"] in ("food", "cafe"):
            food[p["b"]] += 1
        elif p["b"] and p["kind"] == "study":
            seats[p["b"]] += (p.get("attrs") or {}).get("CAPACITY") or 0
    seats[LIBRARY[0]] = LIBRARY[1]
    return tuple({b: n / sum(c.values()) for b, n in c.items() if n} for c in (food, seats))
