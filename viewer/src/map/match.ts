// Fuzzy search scoring the way fzf (and Telescope's fzf sorter) does it, so results rank best first: "ES" puts Earth
// Sciences (ES) on top, "machall" finds MacEwan Hall, and a match with long gaps ("lot" in Life Sciences Innovation
// Hub) ranks far below a tight one ("Lot 10"). Pure, so it can be tested.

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

/** fzf v1: the first in-order match of term, shrunk from its end to the shortest window, then scored. 0: no match. */
function termScore(term: string, text: string, t: string): number {
  let k = 0, end = -1;
  for (let i = 0; i < t.length && end < 0; i++) if (t[i] === term[k] && ++k === term.length) end = i;
  if (end < 0) return 0;
  let start = end;
  for (let i = end, j = term.length - 1; j >= 0; i--) if (t[i] === term[j]) (start = i), j--;
  let score = 0, run = 0, first = 0, gap = false;
  for (let i = start, j = 0; i <= end; i++) {
    if (t[i] !== term[j]) {
      score += gap ? GAP_EXTEND : GAP_START;
      (gap = true), (run = 0), (first = 0);
      continue;
    }
    let b = bonus(text, i);
    if (run === 0) first = b;
    else {
      if (b >= BOUNDARY && b > first) first = b;
      b = Math.max(b, first, CONSECUTIVE);
    }
    score += MATCH + (j === 0 ? b * FIRST_MULT : b);
    (gap = false), run++, j++;
  }
  return score;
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
