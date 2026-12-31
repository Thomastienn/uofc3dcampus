import assert from "node:assert/strict";
import { test } from "node:test";
import { addLoad, aside, classesNow, instructors, openTerms, outlinesByTerm, plusDays, rateUrl, seasons, seatsLeft, skipsWeeks, subjectPages, subjectsByFaculty, termOrder, termStart, weekOf, when, type CourseIndex, type Section } from "./courses.ts";

test("a section's instructors are listed once each, without the search's commas and its 'To be Announced'", () => {
  const of = (names?: string[]) => instructors({ instructors: names } as Section);
  assert.deepEqual(of(["Ada B Example,", "Ada B Example", "To be Announced", "Bo Sample"]), ["Ada B Example", "Bo Sample"]);
  assert.deepEqual(of(["To be Announced"]), []);
  assert.deepEqual(of(), []);
  assert.equal(rateUrl("Zoë O'Example & Co"), "https://www.ratemyprofessors.com/search/professors/1416?q=Zo%C3%AB%20O'Example%20%26%20Co");
});

test("a course has seats left only when every kind of section has an open one", () => {
  const s = (component: string, status: string) => ({ component, status }) as Section;
  assert.equal(seatsLeft([s("LEC", "Closed"), s("LEC", "Open"), s("LAB", "Open")]), true);
  assert.equal(seatsLeft([s("LEC", "Open"), s("LAB", "Wait List")]), false);
  assert.equal(seatsLeft([]), false);
});

test("a subject is under each faculty that gives a quarter of its courses", () => {
  const give = (subject: string, ...faculties: string[]) => faculties.map((faculty) => ({ subject, faculty }));
  const [sc, en, ha] = ["SC - Faculty of Science", "EN - Schulich School of Engineering", "HA"]; // some have the code alone
  assert.deepEqual(subjectsByFaculty([...give("SENG", sc, en, en), ...give("MATH", sc, sc, sc, sc, ha), ...give("DATA", sc, sc, sc, ha)]), { SC: ["DATA", "MATH", "SENG"], HA: ["DATA"], EN: ["SENG"] });
});

test("the Courses card has a page for each faculty with subjects, and one for the subjects of none", () => {
  const ix = { subjects: { UNIV: [], COOP: [], MATH: [], SENG: [] }, faculties: { SC: ["MATH", "SENG"], EN: ["SENG"], UCALG: ["COOP", "UNIV"] } } as unknown as CourseIndex;
  assert.deepEqual([...subjectPages(ix, ["EN", "LA", "SC"])], [["EN", ["SENG"]], ["SC", ["MATH", "SENG"]], ["other", ["COOP", "UNIV"]]]);
  assert.equal(subjectPages({ ...ix, faculties: undefined }, ["SC"]).size, 0); // an index cached before it said so
});

test("past terms group by season", () => {
  assert.equal(seasons(["Fall 2024", "Winter 2025", "Fall 2025"]), "Fall 2024, 2025 · Winter 2025");
});

test("section times, with dates off the regular session and the place off main campus", () => {
  const s = (over: Partial<Section>): Section => ({ subject: "A", number: "1", section: "01", component: "LEC", session: "Regular", location: "Main UofC Campus", meetings: [], ...over });
  assert.equal(when({ days: "MoWeFr", start: "09:00", end: "09:50" }), "Mon Wed Fri 09:00–09:50");
  assert.equal(when({ time: "TBA" }), "Time to be announced");
  assert.equal(aside(s({ meetings: [{ days: "MoWe", start: "14:00", end: "14:50", from: "2027-01-11", to: "2027-04-13" }] })), "");
  const one = (d: string) => ({ days: "We", start: "14:00", end: "16:45", from: d, to: d });
  assert.equal(aside(s({ session: "Part B", meetings: [one("2027-01-27"), one("2027-02-03")] })), "Jan 27 to Feb 3");
  assert.equal(aside(s({ location: "Web Based Course", meetings: [{ time: "TBA" }] })), "Web Based Course");
});

test("a class that skips weeks says so, not one that only stops for the reading week", () => {
  const weeks = (days: string, ...from: string[]) => ({ meetings: from.map((d) => ({ days, start: "12:00", end: "14:50", from: d, to: plusDays(d, 6) })) });
  // CHEM 201 B01, every other week
  assert.equal(skipsWeeks(weeks("Tu", "2027-01-11", "2027-01-25", "2027-02-08", "2027-03-01", "2027-03-15", "2027-03-29")), true);
  const run = (from: string, to: string) => ({ days: "MoWe", start: "09:00", end: "09:50", from, to });
  assert.equal(skipsWeeks({ meetings: [run("2027-01-11", "2027-02-13"), run("2027-02-21", "2027-04-13")] }), false);
  assert.equal(skipsWeeks({ meetings: [run("2027-01-11", "2027-02-07"), run("2027-02-22", "2027-04-13")] }), false, "a studio's week off beside it");
  assert.equal(skipsWeeks({ meetings: [{ ...run("2027-01-13", "2027-01-13"), days: "Mo" }, { time: "TBA" }] }), false, "no day of its own in it");
  const s = { ...weeks("Tu", "2027-01-11", "2027-02-22"), session: "Regular", location: "Main UofC Campus" } as Section;
  assert.equal(aside(s), "Not every week");
});

test("terms not over are shown, else the last", () => {
  const terms = [{ id: "2267", name: "Fall 2026", to: "2026-12-18", fetched: "" }, { id: "2271", name: "Winter 2027", to: "2027-05-21", fetched: "" }];
  assert.deepEqual(openTerms(terms, "2026-12-10").map((t) => t.id), ["2267", "2271"]);
  assert.deepEqual(openTerms(terms, "2027-01-05").map((t) => t.id), ["2271"]);
  assert.deepEqual(openTerms(terms, "2027-09-01").map((t) => t.id), ["2271"]);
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
