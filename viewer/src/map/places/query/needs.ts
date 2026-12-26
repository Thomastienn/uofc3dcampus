// What someone needs, said in words that no name or kind here has: "latte", "fix my bike", "i lost my phone". Phrases written by hand
// (data/needs_manual.json), by the search that finds what they are for. A guess, so search lists what it finds apart from
// what matches (search.ts). Pure, so it can be tested.
import { termScore, words } from "./match.ts";

/** Phrases by the search that finds what they are for: { "Tim Hortons": ["donuts", "iced capp"] }. */
export type Needs = Record<string, string[]>;
/** A search to run for a need, how well its best phrase fits, 1 when it says the same as the query, and the words of the query it does not have. */
export interface Need { key: string; fit: number; rest: string }

/** Words that say nothing of what is needed. "free", "no" and "cannot" do: "free food", "cannot sleep". */
const SMALL = new Set(("a an the and or of for to in on at by with from is are am be do does did can could would should will i im ive my me we our us you your it its this that "
  + "there here some any somewhere anywhere get got go find need want where wheres what whats how which when who have has feel feeling late place places spot spots near nearest closest campus ucalgary uofc please").split(" "));

/** What the forms of a word share: "swimming" and "swim", "counsellor" and "counselling", "batteries" and "battery". */
export function stem(word: string): string {
  if (word.length < 4) return word;
  const one = word.replace(/([^s])s$/, "$1").replace(/(..)ie$/, "$1y");
  const end = /(?<=...)(?:ing|ed)$|(?<=....)ation$|(?<=.....)(?:ion|er|or|ist)$/.exec(one)?.[0] ?? "";
  return one.slice(0, one.length - end.length).replace(/(...)[ey]$/, "$1").replace(/(.)\1$/, "$1");
}

/** A word as typed, by its stem. */
type Word = [stem: string, typed: string];
const read = (s: string): Word[] => [...new Map(words(s.replace(/\bcan ?not\b/gi, "cant")).filter((w) => !SMALL.has(w)).map((w): Word => [stem(w), w]))];

/** How much of a phrase is said counts for more than how much of the query it is: people say more than what they need, "i think i lost my phone". */
const PHRASE = 0.6;
/** Less of a phrase, or of both, than this is no guess: "exam" is not "eye exam". One this much under the best is left out. */
const HALF = 0.5, LEAST = 0.55, UNDER = 0.1;
/** The letters a word needs to be read as a typo: "salad" is no "salah". */
const MISTYPED = 6;

/** Finds the needs a query may be for, best first. exact: only those said by the same words, in any order. Else by enough of them, the last one
 *  maybe still being typed; typos: a word that no phrase has may be misspelled. */
export function needFinder(needs: Needs) {
  const phrases = Object.entries(needs).flatMap(([key, ps]) => ps.map((p) => ({ key, ws: read(p) }))), n = new Map<string, number>();
  for (const { ws } of phrases) for (const [s] of ws) n.set(s, (n.get(s) ?? 0) + 1);
  /** A word of few phrases, or of none, says more than one of many: "camera" more than "borrow". */
  const weight = (ws: Word[]) => ws.reduce((sum, [s]) => sum + Math.log(1 + phrases.length / (n.get(s) ?? 1)), 0);
  return (q: string, exact = false, typos = false): Need[] => {
    const asked = read(q), last = asked.at(-1), best = new Map<string, Need>();
    for (const { key, ws } of phrases) {
      const typing = !exact && ws.length === asked.length && asked.slice(0, -1).every(([t]) => ws.some(([s]) => s === t));
      const same = ([s, w]: Word, a: Word) => s === a[0] || (typing && a === last && a[1].length > 2 && w.startsWith(a[1]))
        || (typos && !n.has(a[0]) && a[1].length >= MISTYPED && w.length <= a[1].length + 2 && termScore(a[1], [w], 2, 0, false) > 0);
      const has = ws.filter((w) => asked.some((a) => same(w, a))), rest = asked.filter((a) => !ws.some((w) => same(w, a)));
      if (!has.length || (exact && (rest.length || has.length < ws.length))) continue;
      const common = weight(has), said = common / weight(ws), fit = PHRASE * said + (1 - PHRASE) * common / (common + weight(rest));
      if (said >= HALF && fit >= LEAST && fit > (best.get(key)?.fit ?? 0)) best.set(key, { key, fit, rest: rest.map(([, typed]) => typed).join(" ") });
    }
    const found = [...best.values()].sort((a, b) => b.fit - a.fit);
    return found.filter((x) => x.fit > found[0].fit - UNDER);
  };
}
