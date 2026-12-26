"""How busy a place is against its own busiest time, how sure that is, and how often it was right: past terms whose rooms are
known, each guessed from lists four years older. Reads local/contacts, for build_busy.py.

What is true here is where the classes met. How many came, and how people walk, is the same assumption on both sides. The old lists
carry no class sizes, so each class gets a made-up capacity the way Winter 2027's look, from the room it was really in: its seats
as often as busy_place.OWN says, else a number a department may have picked.
"""
import functools
import html
import re

import numpy as np

import build_class_buildings as past_lists
from busy_place import MOST, OWN, chances, picked
from busy_walk import HALVES, OPENS

ROW = re.compile(r'<td style="width:5em;padding-left:3px">(?:<a [^>]*></a><a [^>]*>)?([A-Z]+) (\w+)(?:</a>)?</td><td style="width:11em">(.*?)</td><td style="width:6em">(.*?)</td>', re.S)
TIME = re.compile(r"([MTWRF]+) (\d\d):(\d\d)\s*-\s*(\d\d):(\d\d)")
OPENED = {"MTH": "w23", "HNSC": "f22"}  # no class before then
STEADY, BUSY = 1 / 3, 2 / 3  # of its own busiest time
DAY = slice(0, 20)  # 8:00 to 18:00: nearly all classes, so the evening's many quiet hours do not flatter the test
IN_CLASS, PASSING = 100, 60  # students in class, people passing: with fewer at its busiest, a building or a hall is not guessed
TERMS = {"f22": "f18", "w23": "w19"}  # never used to choose the method
DRAWS = 40


def meets(times):
    """(day, half hour): 1 while a class meets. times: [(weekday 0 to 4, start, end)], minutes."""
    on, half = np.zeros((5, HALVES)), 30 * (np.arange(HALVES) + OPENS)
    for day, start, end in times:
        on[day] = np.maximum(on[day], (start < half + 30) & (end > half))
    return on


def daytime(week):
    """The DAY part of each of the five days in (..., day * half hour)."""
    return week.reshape(*week.shape[:-1], 5, -1)[..., DAY].reshape(*week.shape[:-1], -1)


def busiest(week):
    """A place's own busiest time, all but its top 2% of half hours."""
    return np.quantile(daytime(week), .98, axis=-1, keepdims=True) + 1e-9


def level(week):
    """0 quiet, 1 steady, 2 busy."""
    top = busiest(week)
    return (week >= STEADY * top).astype(int) + (week >= BUSY * top)


def draw(chance, rng):
    """(class, building): one made-up term, each class in one building."""
    pick = (rng.random((len(chance), 1)) > np.cumsum(chance, 1) / chance.sum(1, keepdims=True)).sum(1)
    return np.eye(chance.shape[1])[np.minimum(pick, chance.shape[1] - 1)]


def odds(ways, chance, students, on, places, judged, said, rng):
    """(judged building, half hour): the share of DRAWS made-up terms that have the level `said` there."""
    same = np.zeros(said.shape)
    for _ in range(DRAWS):
        people = ways.people(draw(chance, rng) * students[:, None], on, places)[0]
        same += level(people[judged]) == said
    return same / DRAWS


def lists():
    """{term: [(subject, number, kind, rooms, times)]}, a class taught together once."""
    out, seen = {}, set()
    for f in sorted(past_lists.PAGES.glob("*.html")):
        term, parts = f.stem.split("_")[1], past_lists.COURSE.split(f.read_text(errors="replace"))
        for subject, number, body in zip(parts[1::3], parts[2::3], parts[3::3]):
            for kind, _, when, where in ROW.findall(body):
                words = [html.unescape(re.sub("<[^>]+>", "", r)).split() for r in re.split(r"<br ?/?>", where)]
                rooms = tuple(sorted({" ".join(w[:2]) for w in words if len(w) > 1 and w[1] != "TBA" and w[0] not in past_lists.NOWHERE}))
                times = tuple(("MTWRF".index(d), int(a) * 60 + int(b), int(c) * 60 + int(e))
                              for days, a, b, c, e in TIME.findall(html.unescape(when).replace("\xa0", " ")) for d in days)
                if rooms and times and (term, rooms, times) not in seen:
                    seen.add((term, rooms, times))
                    out.setdefault(term, []).append((subject, number, kind, rooms, times))
    return out


def made_up(classes, seats_of, usual, rng):
    """(capacity, students) of each class of a past term."""
    capacity = np.empty(len(classes), int)
    for i, (_, _, kind, rooms, _) in enumerate(classes):
        seats = next((min(seats_of[r], MOST) for r in rooms if seats_of.get(r, 0) >= 5), None)
        capacity[i] = 20 if kind == "LAB" else seats if seats and rng.random() < OWN else rng.choice(MOST + 1, p=picked(np.array([seats]), usual)[0] if seats else usual)
    return capacity, np.round(capacity * rng.beta(4, 1.2, len(classes)))


def judge(true, guess):
    """right: levels that were right; off: two levels off; same: right by always saying the place's commonest level."""
    return {"right": (true == guess).mean(), "off": (abs(true - guess) == 2).mean(), "same": np.mean([np.bincount(x, minlength=3).max() / len(x) for x in true])}


def replay(ways, rooms, seats_of, usual, terms=TERMS):
    """{"halls", "buildings": judge(), "sure": {tens of the odds said: [right, of]}}, over the terms together.
    rooms: [(building, seats)] of the listed classrooms; seats_of: {"ST 140": seats} of every room known."""
    business, past_lists.BUSINESS = past_lists.BUSINESS, set()  # it had not moved to Mathison Hall yet
    order, rows, classes_of, scores, sure = past_lists.order, past_lists.past_rows(), lists(), {"halls": [], "buildings": []}, {}
    both = past_lists.by_both(past_lists.by_record(rows), past_lists.by_model(rows))
    for term, known in terms.items():
        classes, rng = classes_of[term], np.random.default_rng(1)
        rule = functools.cache(both(past_lists.history(rows, order(known)), known))
        guesses = [rule(*c[:3]) for c in classes]
        there = [{r.split()[0] for r in c[3]} for c in classes]
        open_ = [(b, s) for b, s in rooms if order(OPENED.get(b, "w15")) <= order(term)]
        places = sorted(set().union(*guesses, *there, {b for b, _ in open_}))
        past, truth = (np.array([[(g.get(b, 0) if g else 0) for b in places] for g in x], float) for x in (guesses, [dict.fromkeys(t, 1) for t in there]))
        past, truth = (x / np.maximum(x.sum(1, keepdims=True), 1e-9) for x in (past, truth))
        capacity, students = made_up(classes, seats_of, usual, rng)
        on = np.array([meets(c[4]) for c in classes])
        chance = chances(past, capacity, np.ones(len(classes), bool), np.array([c[2] == "LAB" for c in classes]),
                         np.array([places.index(b) for b, _ in open_]), np.minimum([s for _, s in open_], MOST), usual)
        (true, true_halls), (guess, halls) = (ways.people(q * students[:, None], on, places) for q in (truth, chance))
        # halls are judged at the changes between classes, a third of the busiest change or more: the quiet half hours are easy
        change = students @ np.abs(np.diff(np.pad(on, ((0, 0), (0, 0), (1, 1))), axis=2)).reshape(len(on), -1)
        rush = daytime(change >= busiest(change) / 3)
        used = busiest(halls)[:, 0] >= PASSING
        scores["halls"].append(judge(*(daytime(level(x[used]))[:, rush] for x in (true_halls, halls))))
        judged = np.flatnonzero(((chance * students[:, None]).T @ on.reshape(len(on), -1)).max(1) >= IN_CLASS)
        said, right = level(guess[judged]), level(true[judged]) == level(guess[judged])
        scores["buildings"].append(judge(daytime(level(true[judged])), daytime(said)))
        tens = np.minimum((odds(ways, chance, students, on, places, judged, said, rng) * 10).astype(int), 9)
        for t in range(3, 10):
            n = sure.setdefault(str(t * 10), [0, 0])
            n[0] += int(daytime(right & (tens == t)).sum())
            n[1] += int(daytime(tens == t).sum())
    past_lists.BUSINESS = business
    return {k: {m: round(float(np.mean([s[m] for s in v])), 3) for m in v[0]} for k, v in scores.items()} | {"sure": sure}
