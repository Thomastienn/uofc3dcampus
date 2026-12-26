// The courses a search finds: by code, subject or title, and when nothing else matches by what they are about (about.ts) or a word of
// their description (titles.ts). Pure, so it can be tested.
import { termScore, words } from "../../map/places/query/match.ts";
import { FILLER } from "../../map/places/query/rank.ts";
import type { CourseHit, CourseIndex, Topics } from "../courses.ts";
import { FEW, type courseMeanings } from "./about.ts";
import { asTyped, byTitle, byTopic, soft, titlesOf, type Titled } from "./titles.ts";

/** Subjects listed when the query did not ask for them. */
const FEW_SUBJECTS = 2;
/** A query with one of these asks for a place, whatever else it names: "chemistry building". */
const PLACE = /\b(bldg|building|rooms?|rm|wheres?|near\w*|closest)\b/i;
/** Courses for a search. By code: "cpsc 219" and "CPSC2" list courses, "cpsc" its subject (one row), "cps" the subjects starting so
 *  (3+ letters: shorter is a building code), "courses" every subject, "cpsc courses" every CPSC course. A subject's name does as well:
 *  "computer science courses", "psych 200". Then by title: "algorithms", "calculus 2", and by title only with "courses about". "no prerequisites" or "no prereqs"
 *  with any of these lists from ix.free only. first: the query names courses, so they list above places. subject: it is a subject's code and nothing
 *  more, which may be a place too ("art", "law"). more: how many titles match, when hits has the first few. all: it asks for every subject.
 *  free: it asks for no prerequisites. alone: no place matches, so a word may be shorter or have a typo, or else they may be found by what q means,
 *  fit: how well, or with topics by a word of their descriptions; weak: they were found so. */
export function findCourses(ix: CourseIndex, q: string, alone = false, topics?: Topics | null, meanings?: ReturnType<typeof courseMeanings>): Courses {
  const c = byWords(ix, q, alone, topics), said = c.hits.some((h) => "said" in h && h.said);
  if (c.hits.length && !c.weak && !said) return c;
  const about = alone && meanings?.(q);
  if (about) return { ...about, first: false, weak: true };
  // one word of a description may be what a course is about; several, in none of their titles, are there by chance
  if (said && words(q).filter((w) => w.length > 2).length > 1) return { hits: [], first: false };
  return { ...c, first: false, weak: true };
}
interface Courses { hits: CourseHit[]; first: boolean; subject?: boolean; weak?: boolean; more?: number; all?: boolean; free?: boolean; fit?: number }
function byWords(ix: CourseIndex, q: string, alone: boolean, topics?: Topics | null): Courses {
  const codes = q.toUpperCase().replace(/\b(NO|WITHOUT)[\s-]+PRE-?REQ(UISITE)?S?\b/, " COURSES "), free = codes !== q.toUpperCase();
  const from = free ? ix.free?.subjects ?? {} : ix.subjects, is = free ? { free } : {};
  const all = codes.split(/[^A-Z0-9.]+/).filter(Boolean), rest = all.filter((w) => !/^COURSES?$/.test(w));
  const asked = rest.length < all.length, none = { hits: [], first: false };
  const row = (s: string): CourseHit => ({ subject: s, name: ix.names[s], count: from[s].length });
  const listed = (s: string, number = "") => (from[s] ?? []).filter(([n]) => n.startsWith(number)).map(([n, title]): CourseHit => ({ subject: s, number: n, title }));
  if (!rest.length) return asked ? { hits: Object.keys(from).sort().map(row), first: true, all: true, ...is } : none;
  // what comes after a whole number is about the course: "cpsc 219 lab"
  const about = rest.includes("ABOUT"), m = about ? null : /^([A-Z]+)(\d[\dA-Z.]*)?$/.exec(rest.slice(0, rest.findIndex((w) => /\d{3}/.test(w)) + 1 || undefined).join(""));
  if (m && from[m[1]]) return m[2] || asked ? { hits: listed(m[1], m[2]), first: true, ...is } : { hits: [row(m[1])], first: false, subject: true };

  const queries = asTyped(codes), number = /^\d{3}/.test(rest.at(-1)!) ? rest.at(-1)! : "", code = rest.join("");
  if (!queries.length || PLACE.test(q)) return none;
  const nameOf = (s: string) => words(ix.names[s] ?? "").filter((w) => !FILLER.has(w)), bare = queries.map((ts) => ts.filter((t) => !soft(t) && !(number && /^\d/.test(t))));
  let named: string[] = [], titles: Titled[] = [], weak = false;
  for (const typos of alone ? [0, 1, 2] : [0]) {
    weak = typos > 0;
    // every word starts the name's own in its place: "comp sci" is Computer Science
    if (!about) named = Object.keys(from).filter((s) => {
      const name = nameOf(s);
      return ((asked || code.length > 2) && s.startsWith(code)) || bare.some((ts) => ts.join("").length > 2 && ts.every((t, i) => name[i] && termScore(t, [name[i]], typos, 0, false)));
    }).sort((a, b) => from[b].length - from[a].length || a.localeCompare(b));
    titles = byTitle(titlesOf(from, ix.names), queries, typos, alone ? 3 : 4);
    if (named.length || titles.length) break;
  }
  const numbered = number ? named.flatMap((s) => listed(s, number)) : [];
  if (numbered.length) return { hits: numbered, first: true, ...is };
  const whole = named.filter((s) => bare.some((ts) => ts.join(" ") === nameOf(s).join(" ")));
  if (asked && whole.length) return { hits: whole.flatMap((s) => listed(s)), first: true, ...is };
  const courses = alone && topics && !named.length && !titles.length ? byTopic(titlesOf(from, ix.names), queries[0], topics) : titles.map(({ subject, number, title }): CourseHit => ({ subject, number, title }));
  if (asked) return { hits: [...named.map(row), ...courses], first: true, ...(weak && { weak }), ...is };
  return { hits: [...(whole.length ? whole : named).slice(0, FEW_SUBJECTS).map(row), ...courses.slice(0, FEW)], first: false, ...(weak && { weak }), ...(courses.length > FEW && { more: courses.length }) };
}
