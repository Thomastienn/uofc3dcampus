// Fuzzy search scoring the way fzf (and Telescope's fzf sorter) does it, so results rank best first: "ES" puts Earth
// Sciences (ES) on top, "machall" finds MacEwan Hall, and a match with long gaps ("lot" in Life Sciences Innovation
// Hub) ranks far below a tight one ("Lot 10"). Plus VS Code's rule that a match starts at a word. Pure, so it can be
// tested.

// fzf's constants (junegunn/fzf, src/algo/algo.go)
const MATCH = 16, GAP_START = -3, GAP_EXTEND = -1, BOUNDARY = 8, CAMEL = BOUNDARY + GAP_EXTEND, CONSECUTIVE = -(GAP_START + GAP_EXTEND), FIRST_MULT = 2;

/** Without accents or apostrophes, so "carls" finds Carl's Jr. and "stor" finds Stör; case kept for camelCase. */
const fold = (s: string) => s.normalize("NFKD").replace(/[\p{M}'’]/gu, "");
/** A text folded and lower-cased: prepare once what is scored on every key press. */
export type Prepared = [text: string, lower: string];
const folded = new Map<string, Prepared>();
export function prep(s: string): Prepared {
  let f = folded.get(s);
  if (!f) {
    const t = fold(s);
    folded.set(s, (f = [t, t.toLowerCase()]));
  }
  return f;
}
/** 0: space or punctuation, 1: lower case, 2: upper case, 3: digit. */
const kind = (c: string | undefined) => !c ? 0 : c >= "a" && c <= "z" ? 1 : c >= "A" && c <= "Z" ? 2 : c >= "0" && c <= "9" ? 3
  : !/[\p{L}\p{N}]/u.test(c) ? 0 : /\p{N}/u.test(c) ? 3 : c === c.toLowerCase() ? 1 : 2;
/** fzf's bonus for a match at t[i]: after a space or punctuation (a word start), at a lower-to-upper or letter-to-digit step. */
function bonus(t: string, i: number) {
  const p = kind(t[i - 1]), c = kind(t[i]);
  return p === 0 && c !== 0 ? BOUNDARY : (p === 1 && c === 2) || (p !== 0 && p !== 3 && c === 3) ? CAMEL : 0;
}

/** Score rows, reused across calls: search scores ~20k keys per key press. */
let H = [0], C = [0], P = [0], D = [0];
/** fzf v2 (its default): the best-scoring in-order match of term, not the first one, so "lot" in "Lost & Lot" takes
 *  the tight "Lot". As in VS Code and clangd, the term's first letter must start a word (a boundary or camel bonus):
 *  "lo" does not find "Taylor" or "Block". 0: no match. */
function termScore(term: string, text: string, t: string): number {
  const n = t.length, m = term.length;
  for (let i = 0, k = 0; k < m; i++, k++) if ((i = t.indexOf(term[k], i)) < 0) return 0; // not even in order
  if (H.length < n) (H = Array(n)), (C = Array(n)), (P = Array(n)), (D = Array(n));
  for (let j = 0; j < n; j++) {
    const b = t[j] === term[0] ? bonus(text, j) : 0;
    (H[j] = b > 0 ? MATCH + b * FIRST_MULT : -Infinity), (C[j] = b);
  }
  for (let i = 1; i < m; i++) {
    [P, H] = [H, P], ([D, C] = [C, D]);
    let gap = -Infinity; // best of P[k] for k < j - 1, less its gap to j
    for (let j = 0; j < n; j++) {
      if (j >= 2) gap = Math.max(gap + GAP_EXTEND, P[j - 2] + GAP_START);
      if (j < i || t[j] !== term[i]) { (H[j] = -Infinity), (C[j] = 0); continue; }
      const b = bonus(text, j), viaGap = gap + MATCH + b;
      let first = D[j - 1];
      if (b >= BOUNDARY && b > first) first = b;
      const viaRun = P[j - 1] + MATCH + Math.max(b, first, CONSECUTIVE); // fzf: a run keeps its first letter's bonus
      (H[j] = Math.max(viaRun, viaGap)), (C[j] = viaRun >= viaGap ? first : b);
    }
  }
  let best = 0;
  for (let j = m - 1; j < n; j++) best = Math.max(best, H[j]);
  return best;
}

/** How well text matches query, higher better, 0 for no match. Like fzf, each word of the query matches on its own
 *  ("hall mac" finds MacEwan Hall) and all must match. */
let lastQuery = "", lastTerms: string[] = [];
export function matchScore(query: string, text: string | Prepared): number {
  if (query !== lastQuery) (lastQuery = query), (lastTerms = prep(query)[1].split(/\s+/).filter(Boolean));
  const terms = lastTerms, [t, lower] = typeof text === "string" ? prep(text) : text;
  if (!terms.length) return 0;
  let sum = 0;
  for (const term of terms) {
    const s = termScore(term, t, lower);
    if (!s) return 0;
    sum += s;
  }
  return sum - t.length / 1e4; // fzf's default tiebreak: the shorter text wins an equal match
}
