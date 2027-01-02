// The courses a search finds: by code, subject or title, and when nothing else matches by what they are about (about.ts) or a word of
// their description (titles.ts). Pure, so it can be tested.
import { termScore, words } from "../../map/places/query/match.ts";
import type { Meant } from "../../map/places/query/meaning.ts";
import { FILLER } from "../../map/places/query/rank.ts";
import type { CourseHit, CourseIndex, Term, Topics } from "../courses.ts";
import { FEW, topicOf, type courseMeanings } from "./about.ts";
import { asTyped, byTitle, byTopic, soft, titlesOf, type Titled } from "./titles.ts";

/** Subjects listed when the query did not ask for them. */
const FEW_SUBJECTS = 2;
/** A query with one of these asks for a place, whatever else it names: "chemistry building". */
const PLACE = /\b(bldg|building|rooms?|rm|wheres?|near\w*|closest|department|dept|faculty|school of|office)\b/i;
/** And with one of these no course is guessed at either: "biology department" is Biological Sciences. */
const UNIT = /\b(bldg|building|department|dept|faculty|school of|office)\b/i;
/** The lists of a term's courses the index has, by what a search asks a course not to have: "no prereqs", "without a final exam". */
export type Only = "free" | "noFinal";
const ASKS: Record<Only, RegExp> = {
  free: /\b(NO|WITHOUT)[\s-]+PRE-?REQ(UISITE)?S?\b/,
  noFinal: /\b(?:(?:WITH|HAVE|HAS)\s+)?(?:NO|WITHOUT(?:\s+AN?)?)[\s-]+FINALS?(?:[\s-]+EXAM(?:INATION)?S?)?\b(?![\s-]+(?:PROJ|PAPER|ESSAY|REPORT|PRESENT|ASSIGN))/,
};
/** The term a search for one of them is for: "no prerequisites fall 2027". */
const TERM = /\b(?:(?:IN|FOR)\s+)?((?:WINTER|SPRING|SUMMER|FALL)\s+\d{4})\b/i;
export const termSaid = (q: string) => TERM.exec(q)?.[1] ?? "";
/** The terms with a course on each of the lists asked for. */
export const listTerms = (ix: CourseIndex, only: Only[]) => ix.terms.filter((t) => only.every((k) => Object.keys(ix[k]?.[t.id]?.subjects ?? {}).length));
/** Of those, the one a search that names none is for: the next to start, or the first there is when that one has no list yet. */
const usual = (ix: CourseIndex, terms: Term[]) => terms.find((t) => t.id === ix.next) ?? terms[0];
/** q, which asks for those lists, for another of their terms: what else it says stays. */
export function inTerm(ix: CourseIndex, only: Only[], q: string, id: string) {
  const terms = listTerms(ix, only), bare = q.replace(TERM, " ").replace(/\s+/g, " ").trim();
  return usual(ix, terms)?.id === id ? bare : `${bare} ${terms.find((t) => t.id === id)!.name.toLowerCase()}`;
}
/** A term's courses on every one of those lists. */
function onAll(ix: CourseIndex, only: Only[], { id }: Term): CourseIndex["subjects"] {
  const [first = {}, ...more] = only.map((k) => ix[k]?.[id]?.subjects ?? {});
  return Object.fromEntries(Object.entries(first).map(([s, list]) => [s, list.filter(([n]) => more.every((m) => m[s]?.some(([x]) => x === n)))] as const).filter(([, list]) => list.length));
}
/** Courses about what a query asks classes about go first when they fit it this well. */
const TOPIC = 0.7;
/** Courses for a search. By code: "cpsc 219" and "CPSC2" list courses, "cpsc" its subject (one row), "cps" the subjects starting so
 *  (3+ letters: shorter is a building code), "courses" every subject, "cpsc courses" every CPSC course. A subject's name does as well:
 *  "computer science courses", "psych 200". Then by title: "algorithms", "calculus 2", and by title only with "courses about". "no prerequisites" or "no final exam"
 *  with any of these lists from those (Only) alone. first: the query names courses, so they list above places. subject: it is a subject's code and nothing
 *  more, which may be a place too ("art", "law"). more: how many titles match, when hits has the first few; subjects: how many subjects do. all: it asks for every subject.
 *  only: the lists it asks for, and term: the term they are of, which its courses open on; none when it names one without them. alone: no place matches, so a word may be shorter or have a typo, or else they may be found by what q means,
 *  or with topics by a word of their descriptions; weak: all of them were found so. meant: some were found by what q means; asked: it asks for classes about that. */
export function findCourses(ix: CourseIndex, q: string, alone = false, topics?: Topics | null, meanings?: ReturnType<typeof courseMeanings>): Courses {
  const by = byWords(ix, q, alone, topics), c = by.term ? { ...by, hits: by.hits.map((h) => ("number" in h ? { ...h, term: by.term!.id } : h)) } : by, said = c.hits.some((h) => "said" in h && h.said);
  // a term named with a list is no word to guess by: "fall"
  const typed = c.hits.length > 0 && !c.weak && !said, means = alone && !(typed && c.first) && !UNIT.test(q) && !(c.only && termSaid(q)) ? meanings : undefined, topic = means ? topicOf(q) : "";
  const about = topic && means?.(topic, TOPIC);
  if (about) {
    const key = (h: CourseHit) => `${h.subject} ${"number" in h ? h.number : ""}`, has = new Set(about.hits.map(key));
    return { hits: [...about.hits, ...(typed ? c.hits.filter((h) => !has.has(key(h))) : [])].slice(0, FEW), first: false, weak: !typed, meant: { fit: about.fit, asked: true } };
  }
  if (typed) return c;
  if (c.only?.includes("noFinal")) return { ...c, first: true }; // none here: the list says which courses it covers
  const near = means?.(topic || q);
  if (near) return { hits: near.hits, first: false, weak: true, meant: { fit: near.fit, asked: false } };
  // one word of a description may be what a course is about; several, in none of their titles, are there by chance
  if (said && words(q).filter((w) => w.length > 2).length > 1) return { hits: [], first: false };
  return { ...c, first: false, weak: true };
}
/** What the Courses card lists for what is typed in it, half a word too: as a search for courses, or else the subjects with a word that starts so, or else by a looser match. */
export function listCourses(ix: CourseIndex, q: string): Courses {
  const said = /\bcourses?\b/i.test(q) ? q : `${q} courses`, start = /^\s*([a-z]+)\s*$/i.exec(q)?.[1].toLowerCase();
  const typed = start && start.length < 3 ? null : findCourses(ix, said);
  if (typed?.hits.length) return typed;
  const starting = start ? findCourses(ix, "courses").hits.filter(({ subject: s }) => [s.toLowerCase(), ...words(ix.names[s] ?? "")].some((w) => w.startsWith(start))) : [];
  return starting.length ? { hits: starting, first: true } : findCourses(ix, said, true);
}
interface Courses { hits: CourseHit[]; first: boolean; subject?: boolean; weak?: boolean; more?: number; subjects?: number; all?: boolean; only?: Only[]; term?: Term; meant?: Meant }
function byWords(ix: CourseIndex, q: string, alone: boolean, topics?: Topics | null): Courses {
  const typed = q.toUpperCase(), only = (Object.keys(ASKS) as Only[]).filter((k) => ASKS[k].test(typed)), codes = only.reduce((s, k) => s.replace(ASKS[k], " COURSES "), only.length ? typed.replace(TERM, " ") : typed);
  const terms = only.length ? listTerms(ix, only) : [], when = termSaid(typed).replace(/\s+/, " "), term = when ? terms.find((t) => t.name.toUpperCase() === when) : usual(ix, terms);
  const from = !only.length ? ix.subjects : term ? onAll(ix, only, term) : {}, is = only.length ? { only, term } : {};
  const all = codes.split(/[^A-Z0-9.]+/).filter(Boolean), rest = all.filter((w) => !/^COURSES?$/.test(w));
  const asked = rest.length < all.length, none = { hits: [], first: false, ...is };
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
  const of = whole.length ? whole : named;
  return { hits: [...of.slice(0, FEW_SUBJECTS).map(row), ...courses.slice(0, FEW)], first: false, ...(weak && { weak }), ...(courses.length > FEW && { more: courses.length }), ...(of.length > FEW_SUBJECTS && { subjects: of.length }) };
}
