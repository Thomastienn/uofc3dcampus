// Search matching the way people type a place, not letters scattered anywhere: every word of the query starts a word
// of the text. "crai" finds Craigie Hall, "machall" MacEwan Hall, "tfdl" the Taylor Family Digital Library, "st148"
// ST 148; "lot" does not find Life Sciences Innovation Hub. Scores are a few coarse steps, so equal matches are left
// for search.ts to order by distance. Pure, so it can be tested.

/** A query word is a whole word of the text, starts one or is its plural, runs over the starts of several, or is one typo off. */
export const EXACT = 8, PREFIX = 6;
const HUMPS = 4, TYPO = 3;
/** Added when the match is at the text's first word: "hall" puts Hall of Fame over MacEwan Hall. Small, as few people start
 *  from the first word: "library" is the Taylor Family Digital Library before the Library book return (rank.ts). */
const FIRST = 1;

/** Lower-case words without accents or apostrophes ("carls" finds Carl's Jr., "stor" Stör), split at camelCase and at
 *  a letter-to-digit step too: MacEwan is mac, ewan and ST148 is st, 148; 104A stays one word. Two letters with an "and"
 *  between are one word, however typed: A&W, "a & w", "a and w". Prepare a text once. */
export const words = (s: string) => s.normalize("NFKD").replace(/[\p{M}'’]/gu, "").replace(/(?<![\p{L}\p{N}])(\p{L})\s*(?:&|\band\b)\s*(\p{L})(?![\p{L}\p{N}])/giu, (_, a, b) => (a + b).toLowerCase())
  .replace(/(\p{Ll})(?=\p{Lu})|(\p{L})(?=\p{N})/gu, "$1$2 ").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

const SMALL = new Set(["of", "and", "the", "for", "in", "at"]);
/** term is the initials of the words from i on, the last word also its start: "tfdl", "tfdlib". Of the words but the small ones, four letters or more skip
 *  one, fewer none: "nap" is not "NW and Entrance to Parking", nor "scan" "South of Crowchild Trail NW and Charleswood Drive NW". */
function initials(term: string, ws: string[], i: number): boolean {
  let p = 0, skips = term.length < 4 ? 0 : 1;
  for (let j = i; j < ws.length && p < term.length; j++) {
    if (p > 1 && ws[j].startsWith(term.slice(p))) return true;
    if (ws[j][0] === term[p]) p++;
    else if (!SMALL.has(ws[j]) && !skips--) return false;
  }
  return p === term.length;
}

/** term from p on is made of whole words from the one at i on, in order, or of their starts from three letters: "machall" is
 *  mac + hall, "scib" sci + b, but "math" is not Material Handling. The last may be shorter, still being typed: two letters ("biosc"), or one after whole words ("mach"). */
function joined(term: string, p: number, ws: string[], i: number, whole = true): boolean {
  const w = ws[i];
  let n = 0;
  while (n < w.length && p + n < term.length && w[n] === term[p + n]) n++;
  for (; n > 0; n--) {
    const all = n === w.length, end = p + n === term.length;
    if (!all && n < 3 && !(end && (whole || n === 2))) continue;
    if (end) return true;
    for (let j = i + 1; j < ws.length; j++) if (ws[j][0] === term[p + n] && joined(term, p + n, ws, j, whole && all)) return true;
  }
  return false;
}

/** term is at most k typos (a wrong, missing, extra or swapped letter) off the start of text. */
function near(term: string, text: string, k: number): boolean {
  let i = 0;
  while (i < term.length && term[i] === text[i]) i++;
  if (i === term.length) return true;
  if (!k) return false;
  const rest = (a: number, b: number) => near(term.slice(i + a), text.slice(i + b), k - 1);
  return rest(1, 1) || rest(1, 0) || rest(0, 1) || (term[i] === text[i + 1] && term[i + 1] === text[i] && rest(2, 2));
}
/** From 4 letters and not in numbers: shorter is off anything, and room 148 is not room 149. Of 4 letters only two swapped: "tdfl" is TFDL,
 *  but a letter of so few changed is another word, as "beer" is not beef. A second typo only from TWO_TYPOS. "Mc" for "Mac" is not counted: "mckewan". */
export const TWO_TYPOS = 8;
const typo = (term: string, text: string, k: number): boolean => !/\d/.test(term) && (term.length === 4
  ? [1, 2].some((i) => text.startsWith(term.slice(0, i) + term[i + 1] + term[i] + term.slice(i + 2)))
  : term.length > 4 && [term, term.replace(/^mc/, "mac")].some((t) => near(t, text, term.length < TWO_TYPOS ? 1 : k)));
/** The other ways to write w: SS 018 is our plan's 18; "advisor" is Advising, "pharmacist" Pharmacy; "timmys" is Timmies. */
function variant(term: string, w: string): boolean {
  if (/^\d+$/.test(term)) return /^\d+$/.test(w) && +term === +w;
  const stem = term.replace(/(?:ing|[eo]rs?|ists?)$/, "");
  return (stem !== term && stem.length >= 5 && w.startsWith(stem)) || (term.length > 4 && term.endsWith("ys") && w === `${term.slice(0, -2)}ies`);
}

/** "washrooms" and "libraries" for washroom and library. */
const plural = (term: string, w: string) => w.length > 2 && (term === `${w}s` || (w.endsWith("y") && term === `${w.slice(0, -1)}ies`));

/** How well one word of a query matches a text's words, 0 for no match. typos: also so many typos off, 1 or 2, its first letter right.
 *  first: added at the text's first word; 0 compares only how the word matches. runs: also over the starts of several
 *  words, which suits a name and not a sentence: "mac hall" is not "Materials collected on all campuses".
 *  Up to three letters are initials, from the first word on: "es" is not MacEwan Student Centre. */
export function termScore(term: string, ws: string[], typos = 0, first = FIRST, runs = true): number {
  let best = 0;
  for (let i = 0; i < ws.length && best < EXACT + first; i++) {
    const w = ws[i];
    if (w[0] !== term[0] && !(typos && (term[0] === "0" || w[0] === "0"))) continue; // 018 is 18
    // a typo in a name is read against its words run together, so "macewna" is off MacEwan; elsewhere against one whole word: "charger" is not "change rooms", nor "soup" the start of "supper"
    const s = w === term ? EXACT : w.startsWith(term) || plural(term, w) ? PREFIX : runs && (i === 0 || term.length > 3) && (initials(term, ws, i) || joined(term, 0, ws, i)) ? HUMPS
      : typos && (variant(term, w) || typo(term, runs ? ws.slice(i).join("") : w.length <= term.length + typos ? w : "", typos)) ? TYPO : 0;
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
