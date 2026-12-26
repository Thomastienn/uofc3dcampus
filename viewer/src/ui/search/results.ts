// What the search list says, pure so it can be tested (SearchBar.tsx).
import { roomText, shortName } from "../../clubs/list.ts";
import { WORDS as AMENITY_WORDS } from "../../map/places/amenities.ts";
import { cutAway } from "../../map/places/cards/cutAway.ts";
import { LIFT_WORDS } from "../../map/places/lifts.ts";
import { TRANSIT_WORDS, WORDS as KIND_WORDS } from "../../map/places/places.ts";
import { words } from "../../map/places/query/match.ts";
import { FILLER } from "../../map/places/query/rank.ts";
import type { Spot } from "../store.ts";

/** A query's letters and digits; "" when there is nothing to search for. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** "Nothing matches" only once the list is for the query in the field: the list runs on a deferred copy of it (dq),
 *  which lags while the campus loads, and an empty stale list is not a miss. */
export const nothingMatches = (q: string, dq: string, hits: number) => hits === 0 && dq === q;

const KINDS = new Set([...Object.keys(KIND_WORDS), ...Object.keys(AMENITY_WORDS), ...Object.values(TRANSIT_WORDS).flat(), ...LIFT_WORDS].flatMap(words));
/** q asks for a kind of place and names nothing: every one goes above the courses with the word in their title. "food", "parking", "where can i eat". */
export const asksKind = (q: string) => words(q).every((w) => FILLER.has(w) || KINDS.has(w) || KINDS.has(w.replace(/s$/, "")));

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

/** What a row says of a place in a list of its own kind (ShownPanel.tsx). The kind goes where every such place in the list has
 *  the same ("Café"): the list's name or the row's icon says it. A club has its room alone: its card says the rest. A washroom goes by whose it is, then its room and floor. */
export function rowWords(spots: Spot[]): (s: Spot) => { label?: string; sub?: string } {
  const kindOf = (sub: string) => sub.split(" · ")[0], kinds = new Map<string, Set<string>>();
  for (const s of spots) if ("kind" in s) kinds.set(s.kind, (kinds.get(s.kind) ?? new Set()).add(kindOf(s.sub)));
  return (s) => {
    if ("kind" in s && s.kind === "club") return { label: shortName(s.name), sub: [roomText(s), cutAway(s.sub).away].filter(Boolean).join(" · ") };
    if ("kind" in s) return kinds.get(s.kind)!.size === 1 && s.sub.includes(" · ") ? { sub: s.sub.slice(kindOf(s.sub).length + 3) } : {};
    if (!/washroom/i.test(s.note ?? "")) return {};
    const { sub: whose, away } = cutAway(s.note!);
    return { label: whose, sub: [`${s.b} ${s.room}`, `Floor ${s.level}`, away].filter(Boolean).join(" · ") };
  };
}
