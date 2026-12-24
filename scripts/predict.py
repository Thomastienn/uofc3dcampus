"""How this project guesses: every guess is a question with candidate answers, put to a rule and to a trained model, and the
better of the two on past questions is used. Imported by the scripts that guess; reads and writes nothing.

- A rule is a function of a question's candidates, written by hand.
- The model (fit) is trained: a weighted sum of each candidate's numbers, turned into chances that add up to 1 over the
  candidates of a question. Its weights can be read, and a rule's own score can be one of its numbers.
- Both answer only questions newer than all they learned from. better() compares them question by question, and the model is
  used only when its gain is more than chance. Otherwise the rule stays.
- The odds shown (bands, odds, tens) are how often answers with such a score were right on past questions, never the score itself.
"""
import collections
from typing import NamedTuple

import numpy as np
from scipy.optimize import minimize

BAND = 100


class Ask(NamedTuple):
    """One past question. when: its term, year...; about: what it asks of (a course, a lot), whose questions are not independent;
    candidates: {answer: its numbers}, the same numbers in the same order everywhere; right: the answers that came true, which
    need not be among the candidates."""
    when: str
    about: str
    candidates: dict
    right: frozenset


def fit(asks, pull=1.0):
    """The trained model: chances({answer: numbers}) -> {answer: chance}. pull: how strongly weights are held to 0.
    A question whose right answer is no candidate teaches nothing and is skipped."""
    asks = [a for a in asks if a.right & a.candidates.keys()]
    x = np.array([v for a in asks for v in a.candidates.values()], float)
    good = np.array([c in a.right for a in asks for c in a.candidates])
    sizes = np.array([len(a.candidates) for a in asks])
    starts, of = np.cumsum(sizes) - sizes, np.repeat(np.arange(len(asks)), sizes)
    mean, spread = x.mean(0), x.std(0)
    spread[spread == 0] = 1
    x = (x - mean) / spread

    def loss(w):
        s = x @ w
        every, hit = np.logaddexp.reduceat(s, starts), np.logaddexp.reduceat(np.where(good, s, -np.inf), starts)
        slope = np.exp(s - every[of]) - np.where(good, np.exp(s - hit[of]), 0)
        return (every - hit).sum() + pull * w @ w / 2, x.T @ slope + pull * w

    w = minimize(loss, np.zeros(x.shape[1]), jac=True, method="L-BFGS-B").x

    def chances(candidates):
        if not candidates:
            return {}
        s = (np.array(list(candidates.values()), float) - mean) / spread @ w
        p = np.exp(s - np.logaddexp.reduce(s))
        return dict(zip(candidates, p.tolist()))
    chances.weights = w.tolist()  # per spread of each number: the larger, the more it counts
    return chances


def first(scores, n=1):
    """The n likeliest answers of {answer: score}; equal scores by name."""
    return sorted(scores, key=lambda c: (-scores[c], c))[:n]


def misses(asks, scorer, n=1):
    """1 for each question whose right answer is not among the scorer's first n, else 0."""
    return [0 if a.right & set(first(scorer(a.candidates), n)) else 1 for a in asks]


def better(old, new, about, weights=None, rounds=2000):
    """(gain, low, high): how much smaller new's average error is than old's, and the range 95% of redraws of the questions fall in.
    old, new: each one's error on the same questions; about: Ask.about of each, redrawn whole. Use new only when low > 0."""
    names, of = np.unique(np.array(about), return_inverse=True)
    w = np.ones(len(old)) if weights is None else np.array(weights, float)
    gain, size = (np.bincount(of, v, len(names)) for v in ((np.array(old, float) - np.array(new, float)) * w, w))
    draw = np.random.default_rng(0).integers(len(names), size=(rounds, len(names)))
    low, high = np.percentile(gain[draw].sum(1) / size[draw].sum(1), [2.5, 97.5])
    return float(gain.sum() / size.sum()), float(low), float(high)


def bands(scored):
    """[(lowest raw odds, how often right)]: guesses in order of raw odds, pooled until each band is BAND or more and beats the one below."""
    out = []
    for raw, right in sorted(scored):
        if out and out[-1][0] == raw:
            out[-1][1] += right
            out[-1][2] += 1
        else:
            out.append([raw, int(right), 1])
        # a band is judged once the next one starts, so equal raw odds stay together
        while len(out) > 2 and (out[-3][2] < BAND or out[-3][1] * out[-2][2] >= out[-2][1] * out[-3][2]):
            _, r, of = out.pop(-2)
            out[-2][1] += r
            out[-2][2] += of
    while len(out) > 1 and (out[-1][2] < BAND or out[-2][2] < BAND or out[-2][1] * out[-1][2] >= out[-1][1] * out[-2][2]):
        _, r, of = out.pop()
        out[-1][1] += r
        out[-1][2] += of
    return [(raw, right / of) for raw, right, of in out]


def odds(table, raw):
    return next((rate for low, rate in reversed(table) if raw >= low), table[0][1])


def tens(rate):
    """Shown in tens, as the test is no finer, and never as certain."""
    return min(90, round(rate * 10) * 10)


def hold(scored):
    """{kind: {odds given: [right, guesses]}} from [(term, kind, raw odds, right)]: each term's odds set by the other terms alone."""
    n = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0]))
    for out, k in sorted({x[:2] for x in scored}):
        others = bands([(raw, right) for term, kind, raw, right in scored if kind == k and term != out])
        for term, kind, raw, right in scored:
            if others and (term, kind) == (out, k):
                n[k][tens(odds(others, raw))][0] += right
                n[k][tens(odds(others, raw))][1] += 1
    return {k: dict(sorted(v.items())) for k, v in sorted(n.items())}
