import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { findCourses, openTerms, times, when, type CourseIndex, type Section } from "./courses.ts";

const ix: CourseIndex = {
  credits: [], terms: [],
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

test("a subject alone is one row; its start lists subjects under places", () => {
  assert.deepEqual(labels("art"), ["ART:1"]);
  assert.equal(findCourses(ix, "art").first, true);
  assert.deepEqual(labels("cps"), ["CPSC:4"]);
  assert.equal(findCourses(ix, "cps").first, false);
});

test("'courses' lists every subject, with a subject its courses", () => {
  assert.deepEqual(labels("courses"), ["ART:1", "ARTS:1", "CPSC:4"]);
  assert.deepEqual(labels("cpsc courses"), ["CPSC217", "CPSC219", "CPSC502B", "CPSC599.01"]);
  assert.deepEqual(labels("courses ar"), ["ART:1", "ARTS:1"]);
});

test("place searches list no course", () => {
  for (const q of ["", "ict 114", "110", "es", "ar", "coffee msc", "drawing", "intro", "art parkade", "cpsc 219 lab"]) assert.deepEqual(labels(q), [], q);
});

test("no subject code is a building code, so a subject on top never hides a building", () => {
  const data = (f: string) => JSON.parse(readFileSync(new URL("../../../data/" + f, import.meta.url), "utf8"));
  const subjects = new Set<string>(data("courses.json").courses.map((c: { subject: string }) => c.subject));
  assert.deepEqual(data("campus.json").buildings.map((b: { id: string }) => b.id.toUpperCase()).filter((id: string) => subjects.has(id)), []);
});

test("section times: each once, dates off the regular session, the place off main campus", () => {
  const s = (over: Partial<Section>): Section => ({ subject: "A", number: "1", section: "01", component: "LEC", session: "Regular", location: "Main UofC Campus", meetings: [], ...over });
  assert.equal(when({ days: "MoWeFr", start: "09:00", end: "09:50" }), "Mon Wed Fri 09:00–09:50");
  assert.equal(when({ time: "TBA" }), "Time to be announced");
  assert.equal(times(s({ meetings: [{ days: "MoWe", start: "14:00", end: "14:50" }, { days: "Fr", start: "14:00", end: "14:50" }] })), "Mon Wed 14:00–14:50, Fri 14:00–14:50");
  const one = (d: string) => ({ days: "We", start: "14:00", end: "16:45", from: d, to: d });
  assert.equal(times(s({ session: "Part B", meetings: [one("2027-01-27"), one("2027-04-07")] })), "Wed 14:00–16:45 · Jan 27 to Apr 7");
  assert.equal(times(s({ location: "Web Based Course", meetings: [{ time: "TBA" }] })), "Time to be announced · Web Based Course");
});

test("terms not over are shown, else the last", () => {
  const terms = [{ id: "2267", name: "Fall 2026", to: "2026-12-18" }, { id: "2271", name: "Winter 2027", to: "2027-05-21" }];
  assert.deepEqual(openTerms(terms, "2026-12-10").map((t) => t.id), ["2267", "2271"]);
  assert.deepEqual(openTerms(terms, "2027-01-05").map((t) => t.id), ["2271"]);
  assert.deepEqual(openTerms(terms, "2027-09-01").map((t) => t.id), ["2271"]);
});
