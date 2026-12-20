// What the search list says, pure so it can be tested (SearchBar.tsx).

/** A query's letters and digits; "" when there is nothing to search for. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** "Nothing matches" only once the list is for the query in the field: the list runs on a deferred copy of it (dq),
 *  which lags while the campus loads, and an empty stale list is not a miss. */
export const nothingMatches = (q: string, dq: string, hits: number) => hits === 0 && dq === q;
