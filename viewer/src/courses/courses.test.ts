import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { addLoad, aside, classesNow, courseMeanings, findCourses, instructors, openTerms, outlinesByTerm, rateUrl, refetchDue, seasons, seatsLeft, termOrder, termStart, weekOf, when, type CourseIndex, type Section, type Topics } from "./courses.ts";

const ix: CourseIndex = {
  credits: [], fetched: "2026-12-10", terms: [], load: {}, names: {},
  subjects: { ART: [["231", "Drawing I"]], ARTS: [["501", "Topics"]], CPSC: [["217", "Intro I"], ["219", "Intro II"], ["502B", "Project"], ["599.01", "Topic"]] },
};
const labels = (q: string) => findCourses(ix, q).hits.map((h) => ("count" in h ? `${h.subject}:${h.count}` : h.subject + h.number));

test("a code with a number lists the courses starting so, above places", () => {
  assert.deepEqual(labels("cpsc 219"), ["CPSC219"]);
  assert.deepEqual(labels("CPSC21"), ["CPSC217", "CPSC219"]);
  assert.deepEqual(labels("cpsc-502b"), ["CPSC502B"]);
  assert.deepEqual(labels("cpsc 599.0"), ["CPSC599.01"]);
  assert.equal(findCourses(ix, "cpsc 219").first, true);
});

test("a section's instructors are listed once each, without the search's commas and its 'To be Announced'", () => {
  const of = (names?: string[]) => instructors({ instructors: names } as Section);
  assert.deepEqual(of(["Ada B Example,", "Ada B Example", "To be Announced", "Bo Sample"]), ["Ada B Example", "Bo Sample"]);
  assert.deepEqual(of(["To be Announced"]), []);
  assert.deepEqual(of(), []);
  assert.equal(rateUrl("Zoë O'Example & Co"), "https://www.ratemyprofessors.com/search/professors/1416?q=Zo%C3%AB%20O'Example%20%26%20Co");
});

test("a subject alone is one row; its start lists subjects under places", () => {
  assert.deepEqual(labels("art"), ["ART:1"]);
  assert.deepEqual([findCourses(ix, "art").first, findCourses(ix, "art").subject], [false, true], "may be a place too");
  assert.deepEqual(labels("cps"), ["CPSC:4"]);
  assert.equal(findCourses(ix, "cps").first, false);
});

test("'courses' lists every subject, with a subject its courses", () => {
  assert.deepEqual(labels("courses"), ["ART:1", "ARTS:1", "CPSC:4"]);
  assert.deepEqual(labels("cpsc courses"), ["CPSC217", "CPSC219", "CPSC502B", "CPSC599.01"]);
  assert.deepEqual(labels("courses ar"), ["ART:1", "ARTS:1"]);
});

test("'no prerequisites' lists only the free courses, alone or with a subject", () => {
  const free = { ...ix, free: { term: "Winter 2027", subjects: { ART: ix.subjects.ART, CPSC: ix.subjects.CPSC.slice(0, 1) } } };
  const of = (q: string) => findCourses(free, q).hits.map((h) => ("count" in h ? `${h.subject}:${h.count}` : h.subject + h.number));
  for (const q of ["no prerequisites", "courses no prereqs", "Without prerequisite"]) assert.deepEqual(of(q), ["ART:1", "CPSC:1"], q);
  assert.deepEqual(of("cpsc courses no prerequisites"), ["CPSC217"]);
  assert.deepEqual(of("cpsc courses"), ["CPSC217", "CPSC219", "CPSC502B", "CPSC599.01"]);
  assert.deepEqual(labels("no prereqs"), []); // an index without the list
});

test("a course has seats left only when every kind of section has an open one", () => {
  const s = (component: string, status: string) => ({ component, status }) as Section;
  assert.equal(seatsLeft([s("LEC", "Closed"), s("LEC", "Open"), s("LAB", "Open")]), true);
  assert.equal(seatsLeft([s("LEC", "Open"), s("LAB", "Wait List")]), false);
  assert.equal(seatsLeft([]), false);
});

test("past terms group by season", () => {
  assert.equal(seasons(["Fall 2024", "Winter 2025", "Fall 2025"]), "Fall 2024, 2025 · Winter 2025");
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
  assert.ok(first.weak && !first.first && first.fit! > 0.9);
  assert.ok(by("mind").hits.some((h) => "count" in h && h.subject === "PSYC"), "a subject, by its phrases too");
  assert.deepEqual([by("robots", false).hits, by("zzzz").hits, by("zzzz").fit], [[], [], undefined], "not beside places, and none for what nobody knows");
  assert.deepEqual([by("algorithms").fit, by("algorithms").weak], [undefined, undefined], "a title with the words is no guess");
  assert.equal(findCourses(many, "robots courses", true, null, meanings).first, false, "asked for, but only guessed at");
});

test("courses are asked for only when there are some", () => {
  assert.deepEqual([findCourses(many, "basket courses").first, findCourses(many, "algorithms courses").first], [false, true]);
});

test("no subject code is a building code, so a subject on top never hides a building", () => {
  const data = (f: string) => JSON.parse(readFileSync(new URL("../../../data/" + f, import.meta.url), "utf8"));
  const subjects = new Set<string>(data("courses.json").courses.map((c: { subject: string }) => c.subject));
  assert.deepEqual(data("campus.json").buildings.map((b: { id: string }) => b.id.toUpperCase()).filter((id: string) => subjects.has(id)), []);
});

test("section times, with dates off the regular session and the place off main campus", () => {
  const s = (over: Partial<Section>): Section => ({ subject: "A", number: "1", section: "01", component: "LEC", session: "Regular", location: "Main UofC Campus", meetings: [], ...over });
  assert.equal(when({ days: "MoWeFr", start: "09:00", end: "09:50" }), "Mon Wed Fri 09:00–09:50");
  assert.equal(when({ time: "TBA" }), "Time to be announced");
  assert.equal(aside(s({ meetings: [{ days: "MoWe", start: "14:00", end: "14:50", from: "2027-01-11", to: "2027-04-13" }] })), "");
  const one = (d: string) => ({ days: "We", start: "14:00", end: "16:45", from: d, to: d });
  assert.equal(aside(s({ session: "Part B", meetings: [one("2027-01-27"), one("2027-04-07")] })), "Jan 27 to Apr 7");
  assert.equal(aside(s({ location: "Web Based Course", meetings: [{ time: "TBA" }] })), "Web Based Course");
});

test("terms not over are shown, else the last", () => {
  const terms = [{ id: "2267", name: "Fall 2026", to: "2026-12-18", fetched: "" }, { id: "2271", name: "Winter 2027", to: "2027-05-21", fetched: "" }];
  assert.deepEqual(openTerms(terms, "2026-12-10").map((t) => t.id), ["2267", "2271"]);
  assert.deepEqual(openTerms(terms, "2027-01-05").map((t) => t.id), ["2271"]);
  assert.deepEqual(openTerms(terms, "2027-09-01").map((t) => t.id), ["2271"]);
});

test("sections are due again a week before a term starts, after add/drop, and when one term is left", () => {
  const term = (name: string, start: string, to: string, fetched: string) => ({ id: name, name, start, to, fetched });
  const terms = [term("Fall", "2026-09-01", "2026-12-18", "2026-12-10"), term("Winter", "2027-01-11", "2027-05-21", "2026-12-10")];
  assert.deepEqual(refetchDue(terms, "2026-12-10"), []);
  assert.deepEqual(refetchDue(terms, "2026-12-18"), []);
  assert.deepEqual(refetchDue(terms, "2026-12-24"), ["the next term may be out"]); // Fall over, 2 weeks since the fetch
  const winter = (fetched: string) => [term("Winter", "2027-01-11", "2027-05-21", fetched), term("Spring", "2027-05-03", "2027-06-25", fetched)];
  assert.deepEqual(refetchDue(winter("2026-12-10"), "2027-01-04"), ["Winter: its final timetable is out"]);
  assert.deepEqual(refetchDue(winter("2027-01-04"), "2027-01-24"), []);
  assert.deepEqual(refetchDue(winter("2027-01-04"), "2027-01-25"), ["Winter: add/drop is over"]);
  assert.deepEqual(refetchDue(winter("2027-01-25"), "2027-04-01"), []);
  // a term fetched after its start owes nothing
  assert.deepEqual(refetchDue(winter("2027-02-01"), "2027-02-02"), []);
});

test("a term starts on the day most of its Regular sections first meet", () => {
  const s = (session: string, from: string): Section => ({ subject: "A", number: "1", section: "01", component: "LEC", session, location: "", meetings: [{ from }] });
  assert.equal(termStart([s("Regular", "2027-01-11"), s("Regular", "2027-01-11"), s("Regular", "2027-02-22"), s("Block Wk", "2027-01-04"), s("Block Wk", "2027-01-04"), s("Block Wk", "2027-01-04")]), "2027-01-11");
});

test("class load: main campus classes per half hour, on the dates and week days they meet", () => {
  const s = (location: string, days: string, start: string, end: string): Section =>
    ({ subject: "A", number: "1", section: "01", component: "LEC", session: "Regular", location, meetings: [{ days, start, end, from: "2027-01-11", to: "2027-01-17" }, { time: "TBA" }] });
  const load = {};
  // 2027-01-11 is a Monday
  addLoad(load, [s("Main UofC Campus", "MoWe", "09:00", "09:50"), s("Main UofC Campus", "Mo", "09:30", "10:45"), s("Web Based Course", "Mo", "09:00", "09:50")]);
  assert.deepEqual(Object.keys(load).sort(), ["2027-01-11", "2027-01-13"]);
  const on = (date: string, min: number) => classesNow(load, null, date, min);
  assert.deepEqual(on("2027-01-11", 9 * 60 + 10), { now: 1, peak: 2, at: "9:30" });
  assert.deepEqual(on("2027-01-11", 10 * 60 + 40), { now: 1, peak: 2, at: "9:30" });
  assert.equal(on("2027-01-11", 11 * 60)!.now, 0);
  assert.equal(on("2027-01-13", 9 * 60 + 49)!.now, 1);
  assert.equal(on("2027-01-12", 9 * 60), null);
  // a closure that Monday: none, though the schedule counts them
  const dates = { formatVersion: 1 as const, source: "", fetched: "", credits: [], covers: ["2027-01-01", "2027-04-30"] as [string, string], closures: [{ from: "2027-01-11", name: "x" }], breaks: [], terms: [] };
  assert.equal(classesNow(load, dates, "2027-01-11", 9 * 60 + 10), null);
  assert.equal(classesNow(load, dates, "2027-01-13", 9 * 60 + 10)!.now, 1);
  assert.equal(findCourses(ix, "courses").all, true);
  assert.equal(findCourses(ix, "cpsc courses").all, undefined);
});

test("a course's outlines go by term, newest first, each link once", () => {
  const o = (term: string, sections: string | null) => ({ subject: "MATH", term, sections, url: `${term} ${sections}` });
  const link = (term: string, sections: string | null) => ({ sections, url: `${term} ${sections}` });
  assert.deepEqual(outlinesByTerm([o("Fall 2025", "LEC 9"), o("Fall 2026", "LEC 1"), o("Winter 2026", "LEC 1"), o("Fall 2026", null), o("Fall 2026", "LEC 1")]), [
    { term: "Fall 2026", links: [link("Fall 2026", "LEC 1"), link("Fall 2026", null)] },
    { term: "Winter 2026", links: [link("Winter 2026", "LEC 1")] },
    { term: "Fall 2025", links: [link("Fall 2025", "LEC 9")] }]);
  const order = ["Fall 2025", "Winter 2026", "Spring 2026", "Summer 2026", "Fall 2026", "Winter 2027"];
  assert.deepEqual([...order].sort((a, b) => termOrder(a) - termOrder(b)), order);
});

test("a list of sections has a weekend column only where one of them meets then", () => {
  const list = (...days: (string | null)[]) => days.map((d) => ({ meetings: [{ days: d }] }) as Section);
  assert.deepEqual(weekOf(list("MoWe", null)), ["Mo", "Tu", "We", "Th", "Fr"]);
  assert.deepEqual(weekOf(list("MoWe", "Sa")), ["Mo", "Tu", "We", "Th", "Fr", "Sa"]);
});
