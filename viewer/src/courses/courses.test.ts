import assert from "node:assert/strict";
import { test } from "node:test";
import { addLoad, aside, classesNow, instructors, openTerms, outlinesByTerm, rateUrl, refetchDue, seasons, seatsLeft, termOrder, termStart, weekOf, when, type Section } from "./courses.ts";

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

test("past terms group by season", () => {
  assert.equal(seasons(["Fall 2024", "Winter 2025", "Fall 2025"]), "Fall 2024, 2025 · Winter 2025");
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
