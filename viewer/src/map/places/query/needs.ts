// What someone needs, said in words that no name or kind here has: "latte", "fix my bike", "i lost my phone". Phrases written by hand
// (data/needs_manual.json), by the search that finds what they are for. A guess, so search lists what it finds apart from
// what matches (search.ts). A query fits a phrase by its words or by what they mean (meaning.ts), whichever fits better. Pure, so it can be tested.
import { termScore, words } from "./match.ts";
import { meaningFinder, SMALL, type Vectors } from "./meaning.ts";
import { kindOnly } from "./pool.ts";

/** Phrases by the search that finds what they are for: { "Tim Hortons": ["donuts", "iced capp"] }. */
export type Needs = Record<string, string[]>;
/** data/needs_manual.json. alike: phrases that names and kinds here find already, so they only show what a search means; subjects: the same for courses, by subject code;
 *  unsaid: phrases that find their need but are never shown, as what was typed may be far milder. */
export interface Phrases { needs: Needs; alike: Needs; subjects: Needs; unsaid: string[] }
/** A search to run for a need, its phrase that fits best (by) and how well, 1 when it says the same as the query, and the words of the query it does not have. */
export interface Need { key: string; by: string; fit: number; rest: string }

/** What the forms of a word share: "swimming" and "swim", "counsellor" and "counselling", "batteries" and "battery". */
export function stem(word: string): string {
  if (word.length < 4) return word;
  const one = word.replace(/([^s])s$/, "$1").replace(/(..)ie$/, "$1y");
  const end = /(?<=...)(?:ing|ed)$|(?<=....)ation$|(?<=.....)(?:ion|er|or|ist)$/.exec(one)?.[0] ?? "";
  return one.slice(0, one.length - end.length).replace(/(...)[ey]$/, "$1").replace(/(.)\1$/, "$1");
}

/** A word as typed, by its stem. */
type Word = [stem: string, typed: string];
/** All of them where none says anything: "where do i go". */
function read(s: string): Word[] {
  const all = words(s.replace(/\bcan ?not\b/gi, "cant")), ws = all.filter((w) => !SMALL.has(w));
  return [...new Map((ws.length ? ws : all).map((w): Word => [stem(w), w]))];
}

/** How much of a phrase is said counts for more than how much of the query it is: people say more than what they need, "i think i lost my phone". */
const PHRASE = 0.6;
/** Less of a phrase, or of both, than this is no guess: "exam" is not "eye exam". One this much under the best is left out. */
const HALF = 0.5, LEAST = 0.55, UNDER = 0.1;
/** The letters a word needs to be read as a typo: "salad" is no "salah". */
const MISTYPED = 6;

/** Whether a phrase says no more than another kind's word: "want to study here", at an office, is in every search for a place to study, so only
 *  who types just that means the office. "cash machine" does name the ATMs. */
const bare = (key: string, phrase: string) => kindOnly(phrase) && !kindOnly(key);

/** Finds the needs a query says, best first. exact: only those said by the same words, in any order. Else by enough of them, the last one
 *  maybe still being typed; typos: a word that no phrase has may be misspelled. */
function byWords(needs: Needs) {
  const phrases = Object.entries(needs).flatMap(([key, ps]) => ps.map((p) => ({ key, by: p, ws: read(p), whole: bare(key, p) }))), n = new Map<string, number>();
  for (const { ws } of phrases) for (const [s] of ws) n.set(s, (n.get(s) ?? 0) + 1);
  /** A word of few phrases, or of none, says more than one of many: "camera" more than "borrow". */
  const weight = (ws: Word[]) => ws.reduce((sum, [s]) => sum + Math.log(1 + phrases.length / (n.get(s) ?? 1)), 0);
  return (q: string, exact = false, typos = false): Need[] => {
    const asked = read(q), last = asked.at(-1), best = new Map<string, Need>();
    for (const { key, by, ws, whole } of phrases) {
      const typing = !exact && ws.length === asked.length && asked.slice(0, -1).every(([t]) => ws.some(([s]) => s === t));
      const same = ([s, w]: Word, a: Word) => s === a[0] || (typing && a === last && a[1].length > 2 && w.startsWith(a[1]))
        || (typos && !n.has(a[0]) && a[1].length >= MISTYPED && w.length <= a[1].length + 2 && termScore(a[1], [w], 2, 0, false) > 0);
      const has = ws.filter((w) => asked.some((a) => same(w, a))), rest = asked.filter((a) => !ws.some((w) => same(w, a)));
      if (!has.length || (exact ? rest.length || has.length < ws.length : whole)) continue;
      const common = weight(has), said = common / weight(ws), fit = PHRASE * said + (1 - PHRASE) * common / (common + weight(rest));
      if (said >= HALF && fit >= LEAST && fit > (best.get(key)?.fit ?? 0)) best.set(key, { key, by, fit, rest: rest.map(([, typed]) => typed).join(" ") });
    }
    const found = [...best.values()].sort((a, b) => b.fit - a.fit);
    return found.filter((x) => x.fit > found[0].fit - UNDER);
  };
}

/** A guess is worth listing from CUT, and from SURE goes above what only shares a word with the query. One this much (GAP) under the best is left out.
 *  A phrase's words count for a little less than its meaning (LEX). */
const CUT = 0.55, LEX = 0.85, GAP = 0.15;
export const SURE = 0.8;
/** A phrase that fits a query this well says its words are typed right. */
const NEAR = 0.7;

/** What search asks of the phrases. Without vectors it goes by words alone. */
export function needFinder({ needs, alike, unsaid }: Phrases, vectors: Vectors | null) {
  const own = Object.entries(needs).map(([key, ps]): [string, string[]] => [key, ps.filter((p) => !bare(key, p))]);
  const said = byWords(needs), texts = [...own, ...Object.entries(alike)].flatMap(([key, ps]) => [key, ...ps].map((p): [string, string] => [key, p]));
  const means = vectors ? meaningFinder(texts, vectors) : () => new Map<string, { fit: number; by: string }>(), hidden = new Set(unsaid);
  return {
    /** Whether a need's phrase tells someone more than its search does, and may be shown. */
    tells: ({ key, by }: Need) => by !== key && !hidden.has(by),
    /** The needs with a phrase that says the same words as q. full: the words that say nothing too, so "study" is not "want to study here". */
    exact: (q: string, full = false) => said(q, true).filter((n) => !full || needs[n.key].some((p) => words(p).join(" ") === words(q).join(" "))),
    /** What q may be for, best first. typos: a word of it may be misspelled. */
    maybe(q: string, typos = true): Need[] {
      const best = new Map([...means(q)].map(([key, m]): [string, Need] => [key, { key, ...m, rest: "" }]));
      for (const n of [...(typos ? said(q, false, true) : []), ...said(q)]) {
        const fit = LEX * n.fit, m = best.get(n.key);
        best.set(n.key, m && m.fit > fit ? { ...m, rest: n.rest } : { ...n, fit });
      }
      const all = [...best.values()].filter((n) => n.fit >= CUT).sort((a, b) => b.fit - a.fit);
      return all.filter((n) => n.fit >= all[0].fit - GAP);
    },
    /** Whether a word of q may be mistyped: one the vectors do not know ("chill" is no "child"); without them, unless a phrase is near. */
    odd: (q: string) => (vectors ? words(q).some((w) => vectors.find(w) === undefined) : !(said(q)[0]?.fit > NEAR)),
  };
}
