// What the search list says, pure so it can be tested (SearchBar.tsx).
import { roomText, shortName } from "../../clubs/list.ts";
import { cutAway } from "../../map/places/cards/cutAway.ts";
import { heardIn, heardLongAgo } from "../../map/places/places.ts";
import { words } from "../../map/places/query/match.ts";
import type { Meant } from "../../map/places/query/meaning.ts";
import { SURE } from "../../map/places/query/needs.ts";
import { isKind } from "../../map/places/query/pool.ts";
import { FILLER } from "../../map/places/query/rank.ts";
import type { Spot } from "../store.ts";

/** A query's letters and digits; "" when there is nothing to search for. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** "Nothing matches" only once the list is for the query in the field: the list runs on a deferred copy of it (dq),
 *  which lags while the campus loads, and an empty stale list is not a miss. */
export const nothingMatches = (q: string, dq: string, hits: number) => hits === 0 && dq === q;

/** q asks for a kind of place and names nothing: every one goes above the courses with the word in their title. "food", "parking", "where can i eat". */
export const asksKind = (q: string) => words(q).every((w) => FILLER.has(w) || isKind(w));

/** q asks when something is open: "library hours", "when does the gym close". Not "close to the gym". */
export const asksHours = (q: string) => /\b(?:hours|open|opens|opening|closes|closed|closing|close(?! to\b))\b/i.test(q);

/** Places listed above the courses, when neither is all that was asked for. */
export const TOP = 3;
/** How many of the first places go above that subject's courses: those with the code as a word of a name. "art" is a
 *  building first; "cpsc" is no place, though Cascade is one typo off it. names: each place's, best match first. */
export function aboveSubject(code: string, names: string[][]): number {
  const n = names.slice(0, TOP).findIndex((ns) => !ns.some((name) => words(name).includes(norm(code))));
  return n < 0 ? TOP : n;
}

/** The lists besides the places, in the order they show among themselves. */
const LISTS = ["courses", "clubs", "staff", "degrees", "events", "dates"] as const;
/** asked: on top of everything; over: above the guesses; guess: the first of them, above those at a place; mid: among the places, under the first few; under: below them. */
type Where = "asked" | "over" | "guess" | "mid" | "under";
/** A list found by meaning goes above a guess at a place when it fits this much better than that and than the other such list. */
const LEAD = 0.05;
/** Which lists show where, in order. asked: the query asks for that list; typed: it has rows with the query's words as typed; meant: its rows are found by what the
 *  query means. alone: no place has those words and nothing else was asked for; guess: how well the guess at a place fits, 0 for none. */
export function arrange(lists: Record<(typeof LISTS)[number], { asked: boolean; typed: boolean; meant?: Meant }>, { alone, guess }: { alone: boolean; guess: number }) {
  const at = (l: (typeof LISTS)[number]): Where => {
    const { asked, typed, meant } = lists[l], other = lists[l === "courses" ? "clubs" : "courses"].meant;
    if (asked) return "asked";
    if (meant && (meant.asked || (!other?.asked && (!guess || meant.fit > Math.max(guess, other?.fit ?? 0) + LEAD)))) return "guess";
    if (l === "courses") return alone && typed && !meant ? "over" : "mid";
    return alone && typed && guess < SURE ? "over" : "under";
  };
  return (where: Where) => LISTS.filter((l) => at(l) === where);
}

/** Whether a search failed (GLOSSARY.md), so its words may be sent (report/missed.ts). none: no place has them; others: how many rows the lists besides have; fit: how well
 *  the guess at a place fits; lists: those that may be guesses too: meant, but not where weak says that some row has the words. */
export function failed(none: boolean, others: number, fit: number, lists: { hits: unknown[]; meant?: Meant; weak?: boolean }[]): boolean {
  const guessed = lists.filter((l) => l.meant && l.weak !== false);
  return none && others === guessed.reduce((n, l) => n + l.hits.length, 0) && Math.max(fit, ...guessed.map((l) => l.meant!.fit)) < SURE;
}

/** What a row says of a place in a list of its own kind (ShownPanel.tsx). The kind goes where every such place in the list has
 *  the same ("Café"): the list's name or the row's icon says it. A club has its room alone: its card says the rest. A washroom goes by whose it is, then its room and floor.
 *  tips: the list is of the places with a tip, so each says it. */
export function rowWords(spots: Spot[], tips = false): (s: Spot) => { label?: string; sub?: string; lines?: number } {
  const kindOf = (sub: string) => sub.split(" · ")[0], kinds = new Map<string, Set<string>>();
  for (const s of spots) if ("kind" in s) kinds.set(s.kind, (kinds.get(s.kind) ?? new Set()).add(kindOf(s.sub)));
  return (s) => {
    if (tips && "kind" in s && s.tip) return { sub: [(s.tip.heard ? `${heardIn(s.tip.heard)}${heardLongAgo(s.tip.heard) ? " (may have changed)" : ""}: ` : "") + s.tip.text,cutAway(s.sub).away].filter(Boolean).join(" · "), lines: 2 };
    if ("kind" in s && s.kind === "club") return { label: shortName(s.name), sub: [roomText(s), cutAway(s.sub).away].filter(Boolean).join(" · ") };
    if ("kind" in s) return kinds.get(s.kind)!.size === 1 && s.sub.includes(" · ") ? { sub: s.sub.slice(kindOf(s.sub).length + 3) } : {};
    if (!/washroom/i.test(s.note ?? "")) return {};
    const { sub: whose, away } = cutAway(s.note!);
    return { label: whose, sub: [`${s.b} ${s.room}`, `Floor ${s.level}`, away].filter(Boolean).join(" · ") };
  };
}
