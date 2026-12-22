// Search matching the way people type a place, not letters scattered anywhere: every word of the query starts a word
// of the text. "crai" finds Craigie Hall, "machall" MacEwan Hall, "tfdl" the Taylor Family Digital Library, "st148"
// ST 148; "lot" does not find Life Sciences Innovation Hub. Scores are a few coarse steps, so equal matches are left
// for search.ts to order by distance. Pure, so it can be tested.

/** A query word is a whole word of the text, starts one or is its plural, runs over the starts of several, or is one typo off. */
export const EXACT = 8;
const PREFIX = 6, HUMPS = 4, TYPO = 3;
/** Added when the match is at the text's first word: "hall" puts Hall of Fame over MacEwan Hall. Small, as few people start
 *  from the first word: "library" is the Taylor Family Digital Library before the Library book return (rank.ts). */
const FIRST = 1;

/** Lower-case words without accents or apostrophes ("carls" finds Carl's Jr., "stor" Stör), split at camelCase and at
 *  a letter-to-digit step too: MacEwan is mac, ewan and ST148 is st, 148; 104A stays one word. Prepare a text once. */
export const words = (s: string) => s.normalize("NFKD").replace(/[\p{M}'’]/gu, "").replace(/(\p{Ll})(?=\p{Lu})|(\p{L})(?=\p{N})/gu, "$1$2 ")
  .toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** term from p on is made of starts of the words from i on, in order, the first of them ws[i]: "machall" is mac + hall. */
function humps(term: string, p: number, ws: string[], i: number): boolean {
  const w = ws[i];
  let n = 0;
  while (n < w.length && p + n < term.length && w[n] === term[p + n]) n++;
  for (; n > 0; n--) {
    if (p + n === term.length) return true;
    for (let j = i + 1; j < ws.length; j++) if (ws[j][0] === term[p + n] && humps(term, p + n, ws, j)) return true;
  }
  return false;
}

/** term is one typo (a wrong, missing, extra or swapped letter) off the start of text. From 4 letters and not in
 *  numbers: shorter is off anything, and room 148 is not room 149. */
function typo(term: string, text: string): boolean {
  if (term.length < 4 || /\d/.test(term)) return false;
  let i = 0;
  while (i < term.length && term[i] === text[i]) i++;
  const rest = (a: number, b: number) => text.startsWith(term.slice(a), b);
  return rest(i + 1, i + 1) || rest(i + 1, i) || rest(i, i + 1) || (term[i] === text[i + 1] && term[i + 1] === text[i] && rest(i + 2, i + 2));
}

/** "washrooms" and "libraries" for washroom and library. */
const plural = (term: string, w: string) => w.length > 2 && (term === `${w}s` || (w.endsWith("y") && term === `${w.slice(0, -1)}ies`));

/** How well one word of a query matches a text's words, 0 for no match. typos: also one typo off, its first letter right.
 *  first: added at the text's first word; 0 compares only how the word matches. runs: also over the starts of several
 *  words, which suits a name and not a sentence: "mac hall" is not "Materials collected on all campuses".
 *  Up to three letters are initials, from the first word on: "es" is not MacEwan Student Centre. */
export function termScore(term: string, ws: string[], typos = false, first = FIRST, runs = true): number {
  let best = 0;
  for (let i = 0; i < ws.length && best < EXACT + first; i++) {
    const w = ws[i];
    if (w[0] !== term[0]) continue;
    // a typo is read against the words run together, so "macewna" is off MacEwan
    const s = w === term ? EXACT : w.startsWith(term) || plural(term, w) ? PREFIX : runs && (i === 0 || term.length > 3) && humps(term, 0, ws, i) ? HUMPS : typos && typo(term, ws.slice(i).join("")) ? TYPO : 0;
    if (s) best = Math.max(best, s + (i ? 0 : first));
  }
  return best;
}

/** How well text matches query, higher better, 0 for no match: each word of the query matches on its own ("hall mac"
 *  finds MacEwan Hall) and all must match. */
export function matchScore(query: string, text: string): number {
  const ws = words(text);
  let sum = 0;
  for (const term of words(query)) {
    const s = termScore(term, ws);
    if (!s) return 0;
    sum += s;
  }
  return sum;
}
