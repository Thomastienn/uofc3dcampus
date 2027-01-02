import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { CourseIndex, Term, Topics } from "../courses.ts";
import { courseMeanings, topicOf } from "./about.ts";
import { findCourses, inTerm, listCourses, listTerms } from "./find.ts";

const ix: CourseIndex = {
  credits: [], fetched: "2026-12-10", terms: [], load: {}, names: {},
  subjects: { ART: [["231", "Drawing I"]], ARTS: [["501", "Topics"]], CPSC: [["217", "Intro I"], ["219", "Intro II"], ["502B", "Project"], ["599.01", "Topic"]] },
};
const term = (id: string, name: string): Term => ({ id, name, from: "", to: "", fetched: "" }), WINTER = term("2271", "Winter 2027");
const labels = (q: string) => findCourses(ix, q).hits.map((h) => ("count" in h ? `${h.subject}:${h.count}` : h.subject + h.number));

test("a code with a number lists the courses starting so, above places", () => {
  assert.deepEqual(labels("cpsc 219"), ["CPSC219"]);
  assert.deepEqual(labels("CPSC21"), ["CPSC217", "CPSC219"]);
  assert.deepEqual(labels("cpsc-502b"), ["CPSC502B"]);
  assert.deepEqual(labels("cpsc 599.0"), ["CPSC599.01"]);
  assert.equal(findCourses(ix, "cpsc 219").first, true);
});

test("a subject alone is one row; its start lists subjects under places", () => {
  assert.deepEqual(labels("art"), ["ART:1"]);
  assert.deepEqual([findCourses(ix, "art").first, findCourses(ix, "art").subject], [false, true], "may be a place too");
  assert.deepEqual(labels("cps"), ["CPSC:4"]);
  assert.equal(findCourses(ix, "cps").first, false);
});

test("a start that more subjects share than are listed says how many", () => {
  const three = { ...ix, subjects: { ...ix.subjects, ARTX: ix.subjects.ART } };
  assert.deepEqual([findCourses(three, "art").subjects, findCourses(three, "arts").subjects], [undefined, undefined]);
  const four = { ...ix, subjects: { ENCH: ix.subjects.ART, ENCI: ix.subjects.ART, ENCM: ix.subjects.ART } };
  assert.deepEqual([findCourses(four, "enc").hits.length, findCourses(four, "enc").subjects, findCourses(four, "enc courses").hits.length], [2, 3, 3]);
});

test("'courses' lists every subject, with a subject its courses", () => {
  assert.deepEqual(labels("courses"), ["ART:1", "ARTS:1", "CPSC:4"]);
  assert.deepEqual(["courses", "cpsc courses"].map((q) => findCourses(ix, q).all), [true, undefined]);
  assert.deepEqual(labels("cpsc courses"), ["CPSC217", "CPSC219", "CPSC502B", "CPSC599.01"]);
  assert.deepEqual(labels("courses ar"), ["ART:1", "ARTS:1"]);
});

test("'no prerequisites' lists only the free courses, alone or with a subject", () => {
  const free = { ...ix, terms: [WINTER], next: "2271", free: { 2271: { subjects: { ART: ix.subjects.ART, CPSC: ix.subjects.CPSC.slice(0, 1) } } } };
  const of = (q: string) => findCourses(free, q).hits.map((h) => ("count" in h ? `${h.subject}:${h.count}` : h.subject + h.number));
  for (const q of ["no prerequisites", "courses no prereqs", "Without prerequisite"]) assert.deepEqual(of(q), ["ART:1", "CPSC:1"], q);
  assert.deepEqual(of("cpsc courses no prerequisites"), ["CPSC217"]);
  assert.deepEqual(of("cpsc courses"), ["CPSC217", "CPSC219", "CPSC502B", "CPSC599.01"]);
  assert.deepEqual(labels("no prereqs"), []); // an index without the list
});

test("'no final' lists only the courses without one, alone, with a subject or with no prerequisites, and names the list even when none is on it", () => {
  const { ART, CPSC } = ix.subjects, lists = { ...ix, terms: [WINTER], next: "2271", free: { 2271: { subjects: { ART, CPSC: CPSC.slice(0, 1) } } }, noFinal: { 2271: { subjects: { CPSC: CPSC.slice(0, 2) }, of: 9, read: "2026-12-29" } } };
  const of = (q: string) => findCourses(lists, q), names = (q: string) => of(q).hits.map((h) => ("count" in h ? `${h.subject}:${h.count}` : h.subject + h.number));
  for (const q of ["no final", "courses with no final exam", "without a final", "no finals", "No-final exams"]) assert.deepEqual([names(q), of(q).only], [["CPSC:2"], ["noFinal"]], q);
  for (const q of ["no final project", "no final papers"]) assert.equal(of(q).only, undefined, q);
  assert.deepEqual(names("cpsc no final exam"), ["CPSC217", "CPSC219"]);
  assert.deepEqual(names("no prerequisites no final"), ["CPSC:1"]);
  assert.deepEqual([names("arts no final"), of("arts no final").first, of("arts no final").only], [[], true, ["noFinal"]]);
  for (const q of ["final exam", "cpsc final", "finals week"]) assert.equal(of(q).only, undefined, q);
});

const { ART: ART_ALL, CPSC: CPSC_ALL } = ix.subjects;
/** Winter is under way, spring the next to start; only winter and fall have outlines. */
const termed: CourseIndex = { ...ix, terms: [WINTER, term("2273", "Spring 2027"), term("2277", "Fall 2027")], next: "2273",
  free: { 2271: { subjects: { CPSC: CPSC_ALL.slice(0, 1) } }, 2273: { subjects: { ART: ART_ALL } }, 2277: { subjects: { ART: ART_ALL, CPSC: CPSC_ALL.slice(1, 3) } } },
  noFinal: { 2271: { subjects: { CPSC: CPSC_ALL.slice(0, 2) }, of: 9, read: "2027-01-20" }, 2273: { subjects: {}, of: 0, read: "2027-01-20" }, 2277: { subjects: { CPSC: CPSC_ALL.slice(2, 3) }, of: 1, read: "2027-01-20" } } };

test("the lists are of the next term, or of the one a search names, which is no subject, number or title", () => {
  const names = (q: string) => { const c = findCourses(termed, q); return [c.term?.name, ...c.hits.map((h) => ("count" in h ? `${h.subject}:${h.count}` : h.subject + h.number))]; };
  for (const q of ["courses no prerequisites", "no prereqs spring 2027"]) assert.deepEqual(names(q), ["Spring 2027", "ART:1"], q);
  for (const q of ["courses no prerequisites fall 2027", "No prereqs in Fall  2027", "fall 2027 courses without prerequisites"]) assert.deepEqual(names(q), ["Fall 2027", "ART:1", "CPSC:2"], q);
  assert.deepEqual(names("no final exam"), ["Winter 2027", "CPSC:2"], "the next term has no outlines yet");
  assert.deepEqual(names("cpsc courses no prerequisites fall 2027"), ["Fall 2027", "CPSC219", "CPSC502B"]);
  assert.deepEqual(names("cpsc 21 no prereqs fall 2027"), ["Fall 2027", "CPSC219"]);
  assert.deepEqual(names("no prereqs no final fall 2027"), ["Fall 2027", "CPSC:1"], "on both lists of that term");
  for (const q of ["no prerequisites fall 2031", "no final spring 2027"]) assert.deepEqual([names(q), findCourses(termed, q, true).hits], [[undefined], []], `${q}: another term's are not given for it`);
  assert.equal(findCourses(termed, "cpsc fall 2027").only, undefined, "a term alone asks for no list");
});

test("a course opened from a list opens on its term, and the picker changes the term alone", () => {
  assert.deepEqual(findCourses(termed, "cpsc no prereqs fall 2027").hits[0], { subject: "CPSC", number: "219", title: "Intro II", term: "2277" });
  assert.deepEqual(findCourses(termed, "art no prereqs").hits, [{ subject: "ART", number: "231", title: "Drawing I", term: "2273" }]);
  assert.equal("term" in findCourses(termed, "cpsc 219").hits[0], false);
  assert.deepEqual([listTerms(termed, ["free"]), listTerms(termed, ["noFinal"]), listTerms(termed, ["free", "noFinal"])].map((ts) => ts.map((t) => t.id)), [["2271", "2273", "2277"], ["2271", "2277"], ["2271", "2277"]]);
  assert.equal(inTerm(termed, ["free"], "CPSC courses no prerequisites", "2277"), "CPSC courses no prerequisites fall 2027");
  assert.equal(inTerm(termed, ["free"], "CPSC courses no prerequisites fall 2027", "2271"), "CPSC courses no prerequisites winter 2027");
  assert.equal(inTerm(termed, ["free"], "CPSC no prereqs in Fall 2027", "2273"), "CPSC no prereqs", "the next term needs no name");
});

test("an index cached when it had one term's lists offers none", () => {
  const old = { ...ix, terms: [WINTER], free: { term: "Winter 2027", subjects: ix.subjects }, noFinal: { term: "Winter 2027", subjects: ix.subjects, of: 9, read: "2026-12-29" } } as unknown as CourseIndex;
  assert.deepEqual([listTerms(old, ["free"]), listTerms(old, ["noFinal"])], [[], []]);
  for (const q of ["no prerequisites", "cpsc no final", "no prereqs winter 2027"]) assert.deepEqual(listCourses(old, q).hits, [], q);
  assert.equal(findCourses(old, "cpsc courses").hits.length, 4);
});

test("place searches list no course", () => {
  for (const q of ["", "ict 114", "110", "es", "ar", "coffee msc", "intro", "art parkade", "drawing room", "where is drawing"]) assert.deepEqual(labels(q), [], q);
});

const many: CourseIndex = {
  ...ix, names: { CPSC: "Computer Science", DATA: "Data Science", ENSF: "Software Engineering", MATH: "Mathematics", PSYC: "Psychology" },
  subjects: {
    CPSC: [["217", "Introduction to Computer Science for Multidisciplinary Studies I", 9], ["319", "Data Structures, Algorithms, and Their Applications", 4], ["413", "Design and Analysis of Algorithms I", 2], ["433", "Artificial Intelligence", 2], ["518", "Quantum Algorithms"], ["617", "Distributed Algorithms", 1], ["619", "Randomized Algorithms", 1]],
    DATA: [["211", "Programming with Data", 6]],
    MATH: [["211", "Linear Methods I", 8], ["249", "Introductory Calculus", 3], ["265", "University Calculus I", 8], ["267", "University Calculus II", 6], ["311", "Linear Methods II", 4]],
    PSYC: [["200", "Principles of Psychology I", 7], ["201", "Principles of Psychology II", 5], ["300", "Research Methods and Data Analysis in Psychology", 9]],
  },
};
/** alone: as when no place matches. */
const found = (q: string, alone = false, topics?: Topics) => findCourses(many, q, alone, topics).hits.map((h) => ("count" in h ? h.subject : h.subject + h.number));

test("a word of a title lists its courses under the first places: those with classes, by year, a few with how many there are", () => {
  const { hits, first, more } = findCourses(many, "algorithm");
  assert.deepEqual([hits.length, first, more], [4, false, 5]);
  assert.deepEqual(found("algorithm"), ["CPSC319", "CPSC413", "CPSC617", "CPSC619"]);
  assert.deepEqual(found("courses about algorithm"), ["CPSC319", "CPSC413", "CPSC617", "CPSC619", "CPSC518"], "every one, those with no classes last");
  assert.deepEqual(found("algorithm design"), ["CPSC413"], "every word");
});

test("the Courses card lists something for half a word", () => {
  const of = (q: string) => listCourses(many, q).hits.map((h) => ("count" in h ? h.subject : h.subject + h.number));
  assert.deepEqual([of("").length, of("s"), of("ma"), of("cps")], [4, ["CPSC", "DATA"], ["MATH"], ["CPSC"]]);
  assert.deepEqual([of("data"), of("cpsc 319"), of("CPSC courses").length, of("zzzz")], [["DATA211"], ["CPSC319"], 7, []]);
});

test("a numeral is a number, and how far a course goes ranks but does not have to match", () => {
  assert.deepEqual(found("calculus 2"), ["MATH267", "MATH249", "MATH265"]);
  assert.deepEqual(found("intro to psychology"), ["PSYC", "PSYC200", "PSYC201", "PSYC300"]);
  assert.deepEqual(found("linear algebra"), ["MATH211", "MATH311"], "called by what students say");
  assert.deepEqual(found("ai"), ["CPSC433"]);
});

test("a subject's name works as its code", () => {
  for (const q of ["comp sci 217", "computer science 217", "cs 217", "cpsc 217 lab"]) assert.deepEqual([found(q), findCourses(many, q).first], [["CPSC217"], true], q);
  assert.deepEqual(found("psychology courses"), ["PSYC200", "PSYC201", "PSYC300"]);
});

test("only when no place matches: a typo in a title, then a word of a description, which the row says", () => {
  assert.deepEqual([found("algoritm"), found("algoritm", true)[0]], [[], "CPSC319"]);
  const topics = { python: ["CPSC 217", "DATA 211"], msc: ["CPSC 619"] };
  assert.deepEqual([found("python"), found("python", true, topics)], [[], ["CPSC217", "DATA211"]]);
  assert.deepEqual(findCourses(many, "python", true, topics).hits[1], { subject: "DATA", number: "211", title: "Programming with Data", said: "python" });
  assert.deepEqual(found("programming python", true, topics), [], "several words that only descriptions have are there by chance");
  assert.deepEqual(found("starbucks msc", true, topics), [], "a word no course has");
  assert.deepEqual(["algoritm", "python", "algorithm"].map((q) => !!findCourses(many, q, true, topics).weak), [true, true, false], "found so, they go under a guess at a place");
});

test("only when no title has the words: what they mean, before the words of descriptions, and never as asked for", () => {
  // robots and thinking machines on one axis, the mind on the other
  const on: Record<string, number[]> = { artificial: [1, 0], intelligence: [1, 0], robots: [1, 0], think: [0.8, 0.6], mind: [0, 1], psychology: [0, 1], brain: [0, 1] };
  const meanings = courseMeanings(many, { PSYC: ["how the brain works"] }, {
    find: (w) => (w in on ? Object.keys(on).indexOf(w) : undefined),
    of: (ws) => { const v = [0, 1].map((i) => ws.reduce((s, w) => s + (on[w]?.[i] ?? 0), 0)), size = Math.hypot(...v); return size ? new Float32Array(v.map((x) => x / size)) : null; },
  });
  const by = (q: string, alone = true) => findCourses(many, q, alone, { robots: ["MATH 249"] }, meanings), first = by("robots");
  assert.deepEqual(first.hits, [{ subject: "CPSC", number: "433", title: "Artificial Intelligence" }]);
  assert.ok(first.weak && !first.first && first.meant!.fit > 0.9 && !first.meant!.asked);
  assert.ok(by("mind").hits.some((h) => "count" in h && h.subject === "PSYC"), "a subject, by its phrases too");
  assert.deepEqual([by("robots", false).hits, by("zzzz").hits, by("zzzz").meant], [[], [], undefined], "not beside places, and none for what nobody knows");
  const learn = by("learn robots");
  assert.deepEqual([learn.hits, learn.meant!.asked, learn.weak], [first.hits, true, true], "classes about it are asked for");
  const both = by("psychology classes");
  assert.deepEqual([both.meant?.asked, both.weak], [true, false], "a title has the word too");
  assert.deepEqual([by("mind department").hits, by("study in the mind").meant?.asked], [[], false], "a unit is a place, and a place to study no class");
  assert.deepEqual([by("algorithms").meant,by("algorithms").weak], [undefined, undefined], "a title with the words is no guess");
  assert.equal(findCourses(many, "robots courses", true, null, meanings).first, false, "asked for, but only guessed at");
});

test("what a search asks classes about", () => {
  for (const [q, want] of [["becoming a vet", "vet"], ["i want to learn spanish", "spanish"], ["elective about movies", "movies"], ["stuff on climate class", "climate"], ["study room", ""], ["class", ""], ["robots", ""]]) assert.equal(topicOf(q), want, q);
});

test("courses are asked for only when there are some", () => {
  assert.deepEqual([findCourses(many, "basket courses").first, findCourses(many, "algorithms courses").first], [false, true]);
});

test("no subject code is a building code, so a subject on top never hides a building", () => {
  const data = (f: string) => JSON.parse(readFileSync(new URL("../../../../data/" + f, import.meta.url), "utf8"));
  const subjects = new Set<string>(data("courses.json").courses.map((c: { subject: string }) => c.subject));
  assert.deepEqual(data("campus.json").buildings.map((b: { id: string }) => b.id.toUpperCase()).filter((id: string) => subjects.has(id)), []);
});
