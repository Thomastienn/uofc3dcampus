"""Where a term's classes probably meet, for the totals of build_busy.py: each course's past buildings, weighed with what a class's
capacity says of the room it needs. Reads and writes nothing.

A row here is one class, and its capacity can name its room, so a row never leaves these scripts: only the sum over all classes
of a building or a hall does (PRODUCT.md, sourcing rules).
"""
import numpy as np

MOST = 450  # seats and capacities above this count as this
# How often a capacity is the number of seats of the class's own room, from Winter 2027's capacities against the seats of the
# rooms lectures were held in before: about 1 in 5. The rest are numbers a department picked, often round.
OWN = .2
ANYWHERE = .08  # the chance of a building the course never met in, shared by classrooms
UNLISTED = .12  # in a building with listed classrooms, the chance of a room the list leaves out
# how common a capacity is at each share of its room's seats: most classes fill over half, few pass the seats
FULL = ([0, .2, .4, .6, .8, 1, 1.1, 1.25], [.02, .1, .35, .75, 1, .6, .15, .05])


def common(capacities):
    """How common each capacity is, 0 to MOST, round numbers more: the ones seen, spread a little over their neighbours."""
    seen, c = np.bincount(np.minimum(capacities, MOST), minlength=MOST + 1).astype(float), np.arange(MOST + 1)
    near = np.exp(-.5 * ((c[:, None] - c) / np.maximum(2, c * .12)) ** 2)
    out = .7 * seen + .3 * near / near.sum(0) @ seen + 1e-3
    out[0] = 0
    return out / out.sum()


def picked(seats, usual):
    """(room, capacity): the chance of each capacity where it is not the room's own number."""
    share = np.arange(MOST + 1) / seats[:, None]
    p = usual * np.interp(share, *FULL)
    p[share > FULL[0][-1]] = 0
    return p / np.maximum(p.sum(1, keepdims=True), 1e-300)


def fits(capacity, exact, seats, usual):
    """(class, room): how likely such a capacity is in that room. exact: whether it is a real capacity, not worked out from the students."""
    same = OWN * (capacity[:, None] == seats)
    return np.where(exact[:, None], same + (1 - OWN) * picked(seats, usual)[:, capacity].T, picked(seats, usual)[:, capacity].T)


def chances(past, capacity, exact, lab, room_in, seats, usual):
    """(class, building): the chance of each building. past: the same from the course's past alone, a row of zeros where it has none;
    room_in, seats: each listed classroom's building and seats. Labs keep their past, as their rooms are not on the list."""
    n, places = past.shape
    rooms = np.bincount(room_in, minlength=places)
    anywhere, known = rooms / rooms.sum(), past.sum(1) > 0
    before = np.where(known[:, None], (1 - ANYWHERE) * past + ANYWHERE * anywhere, anywhere)
    unlisted = np.where(rooms > 0, UNLISTED, 1)
    capacity = np.minimum(capacity, MOST)
    each = (before * (1 - unlisted) / np.maximum(rooms, 1))[:, room_in] * fits(capacity, exact, seats, usual)
    out = before * unlisted * usual[capacity][:, None]
    np.add.at(out.T, room_in, each.T)
    out /= out.sum(1, keepdims=True)
    labs = past[lab & known].sum(0)
    out[lab] = np.where(known[lab][:, None], past[lab], labs / max(labs.sum(), 1e-9))
    return out
