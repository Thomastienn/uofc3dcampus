// How well a search query matches a name, so results rank best first: "ES" puts Earth Sciences (ES) on top and
// "machall" finds MacEwan Hall. Pure, so it can be tested.

/** Score tiers, best first; 0 is no match. */
export const EXACT = 5, START = 4, WORD = 3, INSIDE = 2, LETTERS = 1;

/** Words in upper case without accents or punctuation: "Carl's Jr." -> ["CARLS", "JR"]. */
const words = (s: string) => s.normalize("NFKD").toUpperCase().replace(/[\p{M}'’]/gu, "").split(/[^A-Z0-9&]+/).filter(Boolean);

/** How text matches query: the whole of it, its start, a word's start, inside it, or (3+ letters) its letters in order
 *  from a word's start, as "machall" in "MacEwan Hall". */
export function matchScore(query: string, text: string): number {
  const q = words(query).join(""), ws = words(text), t = ws.join("");
  if (!q || !t) return 0;
  if (t === q) return EXACT;
  if (t.startsWith(q)) return START;
  const starts = ws.map((_, i) => ws.slice(0, i).join("").length);
  if (starts.some((i) => t.startsWith(q, i))) return WORD;
  if (t.includes(q)) return INSIDE;
  return q.length >= 3 && starts.some((i) => t[i] === q[0] && inOrder(q, t, i)) ? LETTERS : 0;
}

/** q's letters appear in t in order from index i. */
function inOrder(q: string, t: string, i: number) {
  let k = 0;
  for (; i < t.length && k < q.length; i++) if (t[i] === q[k]) k++;
  return k === q.length;
}

/** Items scoring above 0, best first (ties keep their order), at most n. */
export function ranked<T>(items: T[], score: (x: T) => number, n: number): T[] {
  return items.map((x) => [x, score(x)] as const).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([x]) => x);
}
