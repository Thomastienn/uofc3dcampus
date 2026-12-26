// Courses by the words of their titles, and, when no title has them, by a word only their descriptions have (find.ts).
import { EXACT, PREFIX, termScore, words } from "../../map/places/query/match.ts";
import { FILLER } from "../../map/places/query/rank.ts";
import type { CourseHit, CourseIndex, CourseRef, Topics } from "../courses.ts";

/** What students type for a course or a subject's name: MATH 211, the first course of linear algebra, is "Linear Methods I". */
const SHORT: Record<string, string> = {
  ai: "artificial intelligence", ml: "machine learning", os: "operating systems", stats: "statistics", orgo: "organic chemistry", "diff eq": "differential equations",
  cs: "computer science", compsci: "computer science", polisci: "political science", "linear algebra": "linear methods", "lin alg": "linear methods",
};
const NUMERALS = ["", "i", "ii", "iii", "iv"];
/** A title's words, or a query's, numerals as digits: "Calculus II" is "calculus 2". */
const titleWords = (s: string) => words(s).map((w, i) => (i && NUMERALS.includes(w) ? `${NUMERALS.indexOf(w)}` : w));
/** The words of q that name a course, as typed and with SHORT's in full. */
export const asTyped = (q: string) => {
  const full = Object.entries(SHORT).reduce((s, [k, v]) => s.replace(new RegExp(`\\b${k}\\b`), v), q.toLowerCase());
  return [...new Set([q, full])].map((s) => titleWords(s).filter((w) => !FILLER.has(w) && !/^(about|courses?|class|classes)$/.test(w))).filter((ts) => ts.length);
};
/** Says how far a course goes, not what it is about: an intro to psychology is "Principles of Psychology I", and calculus 1 is several courses. */
export const soft = (w: string) => /^(\d|first|year|intro\w*|basics?|beginners?|principles?|fundamentals?|foundations?)$/.test(w);
/** What such a word adds where the title has it: "calculus 2" is Calculus II before a first course of calculus, but an intro is any first course. */
const step = (w: string) => (/\d/.test(w) ? 2 : 0.5);

/** A course as search matches it: by the words of its title. beside: its number, its subject's code and name, which find nothing alone. */
export interface Titled extends CourseRef { classes: number; ws: string[]; beside: string[] }
const titled = new WeakMap<CourseIndex["subjects"], Titled[]>();
export function titlesOf(from: CourseIndex["subjects"], names: CourseIndex["names"]): Titled[] {
  let all = titled.get(from);
  if (!all) titled.set(from, (all = Object.entries(from).flatMap(([subject, list]) => {
    const own = words(`${subject} ${names[subject] ?? ""}`);
    return list.map(([number, title, classes = 0]) => ({ subject, number, title, classes, ws: titleWords(title), beside: [number.toLowerCase(), ...own] }));
  })));
  return all;
}
/** Those with classes first, then by year, then the ones with the most classes. */
const byYear = (a: Titled, b: Titled) => +!!b.classes - +!!a.classes || a.number[0].localeCompare(b.number[0]) || b.classes - a.classes || a.number.localeCompare(b.number);
/** The courses with every word of a query in their title, those whose title says nothing else first. least: a shorter word must be whole. */
export function byTitle(all: Titled[], queries: string[][], typos: number, least: number): Titled[] {
  const fits = (c: Titled) => (terms: string[]) => {
    const about = terms.filter((t) => !soft(t));
    let sum = 0, own = false;
    for (const t of about) {
      let s = termScore(t, c.ws, typos, 0);
      if (s < EXACT && t.length < least) s = 0;
      if (!s && !termScore(t, c.beside, 0, 0, false)) return 0;
      own ||= s > 0 && !/^\d/.test(t);
      sum += Math.min(s, PREFIX); // "algorithm" names "Algorithms" as well as "algorithms" does
    }
    if (!own) return 0;
    const steps = terms.filter((t) => soft(t) && termScore(t, c.ws, 0, 0)).reduce((n, t) => n + step(t), 0);
    return sum / about.length + steps + (c.ws.every((w) => soft(w) || FILLER.has(w) || terms.some((t) => w.startsWith(t))) ? 1 : 0);
  };
  return all.map((c) => ({ c, fit: Math.max(...queries.map(fits(c))) })).filter((x) => x.fit).sort((a, b) => b.fit - a.fit || byYear(a.c, b.c)).map((x) => x.c);
}

/** The courses whose description has the terms that are in no title, those with the others in their title first. None when a
 *  term is in neither: "starbucks msc" is no search for the courses of an MSc. */
export function byTopic(all: Titled[], typed: string[], topics: Topics): CourseHit[] {
  const known = Object.keys(topics), terms = typed.filter((t) => !soft(t)), has = (c: Titled, t: string) => termScore(t, c.ws, 0, 0, false) > 0, inTitle = (c: Titled) => terms.filter((t) => has(c, t)).length;
  const said = terms.filter((t) => !all.some((c) => has(c, t))).map((t) => new Map(known.filter((w) => termScore(t, [w], 0, 0, false) >= (t.length > 4 ? PREFIX : EXACT)).flatMap((w) => topics[w].map((c) => [c, w] as const))));
  if (!said.length) return [];
  return all.filter((c) => said.every((by) => by.has(`${c.subject} ${c.number}`))).sort((a, b) => inTitle(b) - inTitle(a) || byYear(a, b))
    .map(({ subject, number, title }) => ({ subject, number, title, said: said[0].get(`${subject} ${number}`) }));
}
