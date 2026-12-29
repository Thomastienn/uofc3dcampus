// How well a query names one thing search can list, so what most people look for comes first: a building, a food outlet
// or a service over a bench, a bus stop or a jogging loop that shares the word; what a thing is called over what kind it
// is, and both over where it is. Words around the question ("where is the …") need not match. Pure, so it can be tested.
import { EXACT, termScore, words } from "./match.ts";

/** One thing to match. keys: its names (a room's is its number); tags: its category words; said: what OpenStreetMap says
 *  of it; context: what the place it is in is called; line: a place's line under its name; beside: words
 *  that find it only next to one of its names or tags; tip: its tip's (places.ts Tip), all as words (match.ts).
 *  rank: a unit inside a building lists as that building; a minor thing is seldom what someone types a name for.
 *  floor: "3" or "b1"; none for a building or outdoors. */
export interface Entry {
  keys: string[][]; tags: string[][]; said: string[][]; context: string[][]; line?: string[]; beside?: string[]; tip?: string[];
  rank: "building" | "unit" | "room" | "place" | "minor";
  floor?: string;
}
/** codes: the terms that are a building's whole code. within: how well each term matches a context, which a building's rooms share. */
export interface Query { terms: string[]; floor?: string; codes?: Set<string>; within?: Map<string[][], number[]> }

/** A category word scores under the same match in another thing's name, as Algolia ranks a match in a more important
 *  field first: the washrooms' "loo" goes under "Lot 10" for "lo", but whole "toilet" still beats the start of a name. */
const TAG_PENALTY = 1.5;
/** But a whole one is the search for that kind, over a name with the word in it: "food" is places to eat, not Food Lockers.
 *  Not for a room: "computer science" is its department before a computer lab in Science A. Nor, in a guess (loose), for a
 *  minor thing: "legal help" is Student Legal Assistance before the help phones. */
const TAG_WHOLE = 0.25;
/** A result no query word names itself, found only by its context, goes under every one that is named. */
const CONTEXT_ONLY = 1 / 100;
/** Where a thing is says less of it than its name or kind: "computer science" is its department before the computer labs
 *  of Science A. */
const CONTEXT_PENALTY = 2;
/** And a tip, often one student's word, less still: "quiet study" is the quiet rooms before desks someone calls quiet. */
const TIP_PENALTY = 3;
/** By its name. A building goes half a step up: "sci b" is Science B before room B001 of Health Sciences. */
const NAMED: Record<Entry["rank"], number> = { building: 0.5, place: 0, room: 0, unit: -1.5, minor: -3 };
/** By where it is: "msc" lists MacEwan Student Centre, its food and services, then its rooms. */
const WITHIN: Record<Entry["rank"], number> = { building: 0, place: 0, unit: 0, room: -2, minor: -3 };
/** Closest matches (loose): a query word matched counts for more than how well any one matches. */
const TERM = 20;

/** Query words that need not match: "washroom in es", "room 110", "where is the library", "when does the library close on sunday", "admin building", "where can i eat late". */
export const FILLER = new Set(("a an and any are at bldg building by campus can closest do does find for from get go here how i in is me my near nearby nearest of on or "
  + "rm room the there to uofc ucalgary what whats when where wheres best cheap free good looking need place places should some somewhere spot spots stuff things want with "
  + "am be been could department dept faculty has have im its ive our please school that this us we which who will would you your " // not "it": "it help"
  + "close closes closing hours late night now open opening opens today tomorrow tonight weekend monday tuesday wednesday thursday friday saturday sunday").split(" "));

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth"];
const FLOOR = /\b(?:(?:floor|level)\s*([bgmp]?\d{1,2})|([bgmp]?\d{1,2})(?:st|nd|rd|th)?\s*(?:floor|level)|(basement))\b/;
/** A floor's level as a query says it: "3" for "03", "b1" for "B1". */
export const floorKey = (level: string) => level.toLowerCase().replace(/^0+(?=\d)/, "");

/** "Lecture hall" is a lecture theatre, also half typed; as a category word its "hall" would match every hall. */
const LECTURE = /\blecture ha?l{0,2}s?\b/i;

/** The query's words, and the floor it names beside them ("tfdl 3rd floor"). */
export function readQuery(typed: string): Query {
  const q = typed.replace(LECTURE, "lecture theatre");
  const said = q.toLowerCase().replace(new RegExp(`\\b(${ORDINALS.join("|")})(?= (floor|level)\\b)`), (w) => `${ORDINALS.indexOf(w) + 1}`);
  const m = FLOOR.exec(said), rest = m ? words(said.replace(m[0], " ")) : [];
  return m && rest.some((t) => !FILLER.has(t)) ? { terms: rest, floor: floorKey(m[1] ?? m[2] ?? "b1") } : { terms: words(q) };
}

/** How t matches the best of ws, not counting where in it. */
const best = (t: string, ws: string[][], typos: number, runs: boolean) => Math.max(0, ...ws.map((w) => termScore(t, w, typos, 0, runs)));
const top = (t: string, ws: string[][], typos: number, runs: boolean) => ws.reduce((s, w) => Math.max(s, termScore(t, w, typos, undefined, runs)), 0);

/** How well e matches the query, 0 for no match: each word takes its best match in e, and all but fillers must match.
 *  A building's whole code names that one where things are: "ms 160" is not in MSC; and with a floor beside it, the building too.
 *  typos: names and category words match so many typos off too, and a room's building, but not a place's: "study" is not Student Centre. loose: some words may match nothing, the more the lower.
 *  A name the query spells out whole is one step up: "lot 1" lists Lot 1 before Lot 1 East. */
export function score(e: Entry, query: Query, typos = 0, loose = false): number {
  const { terms, floor, codes } = query, near = e.rank === "room" ? typos : 0, all = (query.within ??= new Map());
  let within = all.get(e.context);
  if (!within) all.set(e.context, (within = []));
  if (floor && e.rank !== "building" && e.floor !== floor) return 0;
  const asked = terms.some((t) => !FILLER.has(t)), named: string[] = [], runs = e.rank !== "unit";
  let sum = 0, own = false, kind = false, beside = false, matched = 0;
  for (const [i, t] of terms.entries()) {
    const filler = asked && FILLER.has(t);
    let s = top(t, e.keys, typos, runs);
    const g = Math.max(top(t, e.tags, typos, false), top(t, e.said, 0, false)), code = !!codes?.has(t);
    let c = Math.max((within[near * terms.length + i] ??= best(t, e.context, near, true)), e.line ? termScore(t, e.line, 0, 0, false) : 0);
    const told = c < EXACT && !!e.tip && (e.tip.includes(t) || e.tip.includes(`${t}s`)); // whole words: "print" is not its 3D printers
    if (told) c = EXACT;
    if (code && c < EXACT) c = 0;
    if (!s && !g && !c && e.beside?.includes(t)) (c = EXACT), (beside = true);
    if (code && floor && e.rank === "building" && s < EXACT) return 0;
    // "a" is not the start of Administration, unless it is still being typed; a guess (loose) is by whole words only
    if ((loose || (filler && i < terms.length - 1)) && Math.max(s, g, c) < EXACT) continue;
    // a word that names e's kind as well as its name does (whole word, start, typo; not where in the name) is a
    // category search: e scores as every one of its kind, "Water fountain" as "Bottle refill station" on "water"
    if (g && Math.max(best(t, e.tags, typos, false), best(t, e.said, 0, false)) >= best(t, e.keys, typos, runs)) (s = g >= EXACT && (e.rank === "place" || (e.rank === "minor" && !loose)) ? g + TAG_WHOLE : g - TAG_PENALTY), (kind ||= !filler);
    else if (s) named.push(t);
    if (s > 0 && !filler) own = true;
    // "building" only breaks a tie: "st building" is Science Theatres, not the unit "Storage and processing building"
    if (s > 0 || c > 0) (sum += Math.max(s, c - (told ? TIP_PENALTY : CONTEXT_PENALTY)) / (filler && t === "building" ? EXACT : 1)), (matched += filler ? 0 : 1);
    else if (!filler && !loose) return 0;
  }
  if (!own) return loose || beside || !sum ? 0 : Math.max(0.5, sum + WITHIN[e.rank]) * CONTEXT_ONLY;
  // a name may hold a category word ("gold gym" is Gold Gym before Gold Fitness Alcove), but not be only that: "parking"
  const whole = e.keys.some((k) => k.every((w) => terms.includes(w)) && k.some((w) => named.includes(w)));
  return Math.max(1, sum + (whole ? 1 : 0) + ((kind || whole) && e.rank === "minor" ? 0 : NAMED[e.rank])) + (loose ? matched * TERM : 0);
}

/** Whether a score is of a thing found only by where it is. */
export const onlyWithin = (s: number) => s < 1;

/** Whether every word of the query is a whole word of what e is called, is or is in: "work out" starts Outdoor Centre, and is not said by it. */
export function wholly(e: Entry, { terms }: Query): boolean {
  const all = [...e.keys, ...e.tags, ...e.said, ...e.context, e.line ?? [], e.beside ?? [], e.tip ?? []];
  return terms.every((t) => FILLER.has(t) || best(t, all, 0, true) >= EXACT);
}
