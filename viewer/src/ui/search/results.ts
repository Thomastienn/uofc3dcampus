// What the search list says, pure so it can be tested (SearchBar.tsx).
import { words } from "../../map/places/match.ts";

/** A query's letters and digits; "" when there is nothing to search for. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** "Nothing matches" only once the list is for the query in the field: the list runs on a deferred copy of it (dq),
 *  which lags while the campus loads, and an empty stale list is not a miss. */
export const nothingMatches = (q: string, dq: string, hits: number) => hits === 0 && dq === q;

/** Places listed above a subject typed by its code alone. */
const TOP = 3;
/** How many of the first places go above that subject's courses: those with the code as a word of a name. "art" is a
 *  building first; "cpsc" is no place, though Cascade is one typo off it. names: each place's, best match first. */
export function aboveSubject(code: string, names: string[][]): number {
  const n = names.slice(0, TOP).findIndex((ns) => !ns.some((name) => words(name).includes(norm(code))));
  return n < 0 ? TOP : n;
}
