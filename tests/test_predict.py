import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import predict as p  # noqa: E402


def asks(n, seed=0):
    """The right answer is the one with the largest first number, nine times in ten; the second number is noise."""
    r = random.Random(seed)
    for i in range(n):
        c = {k: (r.random(), r.random()) for k in "ABCD"}
        yield p.Ask("f22", f"C{i}", c, frozenset({max(c, key=lambda k: c[k][0]) if r.random() < 0.9 else r.choice("ABCD")}))


def test_the_model_learns_which_number_matters_and_its_chances_add_up_to_1():
    model = p.fit(asks(400))
    assert model.weights[0] > 10 * abs(model.weights[1])
    assert sum(p.misses(list(asks(200, 1)), model)) < 40
    assert abs(sum(model({"A": (0.1, 0), "B": (0.9, 0)}).values()) - 1) < 1e-9
    assert model({}) == {}


def test_a_question_with_no_right_candidate_teaches_nothing_but_counts_as_a_miss():
    lost = p.Ask("f22", "X", {"A": (0.9, 0), "B": (0.1, 0)}, frozenset({"Z"}))
    assert p.fit([*asks(50), lost]).weights == p.fit(asks(50)).weights
    assert p.misses([lost], lambda c: dict.fromkeys(c, 1), 2) == [1]


def test_equal_scores_go_by_name():
    assert p.first({"B": 1, "A": 1, "C": 2}, 2) == ["C", "A"]


def test_a_gain_is_sure_only_when_it_holds_over_many_subjects():
    many = [str(i) for i in range(200)]
    assert p.better([1] * 200, [0] * 100 + [1] * 100, many)[1] > 0
    gain, low, _ = p.better([1] * 200, [0] * 100 + [1] * 100, ["one"] * 100 + ["two"] * 100)  # the same gain, all on one course
    assert gain == 0.5 and low == 0


def test_bands_only_rise_and_are_big_enough():
    table = p.bands([(0.1, False)] * 150 + [(0.2, True)] * 30 + [(0.3, True)] * 60 + [(0.3, False)] * 60 + [(0.9, True)] * 100)
    assert [r for _, r in table] == sorted(r for _, r in table)
    assert p.odds(table, 0.05) == p.odds(table, 0.1) == 0
    assert p.odds(table, 0.95) == 1 and p.tens(1) == 90 and p.tens(0.04) == 0


def test_a_term_is_tested_on_the_odds_of_the_other_terms():
    scored = [("f22", "LAB", 0.9, True)] * 100 + [("w23", "LAB", 0.9, False)] * 100
    assert p.hold(scored) == {"LAB": {0: [100, 100], 90: [0, 100]}}
