import assert from "node:assert/strict";
import { test } from "node:test";
import type { Listed } from "./events.ts";
import type { CampusEvent } from "./read.ts";
import { buttonText, dateOf, heading, partsOf, whatsOn, when, withPerk, type Week } from "./week.ts";

const NOW = Date.UTC(2027, 0, 13, 19), H = 3600e3; // Wednesday, 13:00 in Calgary
const at = (title: string, hours: number, long = 1) => ({ title, host: "Club", place: "", tags: [], start: NOW + hours * H, end: NOW + (hours + long) * H, later: [], where: { kind: "none" } }) as unknown as Listed;
const titles = (es: Listed[]) => es.map((e) => e.title);
/** The titles of the days that have any, by the day of the month. */
const byDay = (w: Week) => Object.fromEntries(w.days.filter(([, es]) => es.length).map(([day, es]) => [Number(day.slice(8)), titles(es)]));

test("a list for today and each of the six days after it, a repeating event on each of its days once, later ones once after them", () => {
  const w = whatsOn([at("Chess", 2), at("Chess", 4), at("Film", 30), at("Chess", 50), at("Gala", 24 * 7), at("Gala", 24 * 9), at("Chess", 24 * 14)], NOW);
  assert.deepEqual(w.days.map(([day]) => day), ["2027-01-13", "2027-01-14", "2027-01-15", "2027-01-16", "2027-01-17", "2027-01-18", "2027-01-19"]);
  assert.deepEqual([byDay(w), titles(w.later)], [{ 13: ["Chess"], 14: ["Film"], 15: ["Chess"] }, ["Gala"]]);
  assert.deepEqual(w.days[2][1][0].later.map((x) => (x.start - NOW) / H), [2, 4, 24 * 14]); // each has the others under it
  assert.equal(buttonText(w), "1 event today");
});

test("with nothing today the button counts the week, and an empty week has only later ones, without a count", () => {
  assert.equal(buttonText(whatsOn([at("Film", 30), at("Quiz", 40)], NOW)), "2 events this week");
  const w = whatsOn([at("Gala", 24 * 9)], NOW);
  assert.deepEqual([byDay(w), titles(w.later), buttonText(w)], [{}, ["Gala"], "Events"]);
});

test("one that ends past midnight is its evening's, on today too while it lasts, and one of days is on each of them", () => {
  assert.deepEqual(byDay(whatsOn([at("Party", 32, 5), at("Retreat", 51, 43)], NOW)), { 14: ["Party"], 15: ["Retreat"], 16: ["Retreat"], 17: ["Retreat"] });
  assert.deepEqual(byDay(whatsOn([at("Party", 8, 5)], NOW + 11.5 * H)), { 14: ["Party"] }); // half past midnight
});

test("only those with free food, a repeating one at its dates that have it, its other dates kept", () => {
  const fed = (title: string, hours: number) => ({ ...at(title, hours), perks: ["food" as const] });
  const w = withPerk(whatsOn([fed("Quiz", 1), at("Chess", 2), at("Film", 30), fed("Chess", 50), at("Talk", 60), at("Chess", 24 * 9), fed("Gala", 24 * 9), fed("Talk", 24 * 10)], NOW), "food", NOW);
  assert.deepEqual([byDay(w), titles(w.later)], [{ 13: ["Quiz"], 15: ["Chess"] }, ["Gala", "Talk"]]);
  assert.deepEqual(w.days[2][1][0].later.map((x) => (x.start - NOW) / H), [2, 24 * 9]);
});

test("one that runs for months is listed apart, and no day counts it", () => {
  const w = whatsOn([at("Season", -500, 1400), at("Chess", 2)], NOW);
  assert.deepEqual([titles(w.running), byDay(w), buttonText(w)], [["Season"], { 13: ["Chess"] }, "1 event today"]);
});

test("the left of a row says the start over the end, or what is known of them", () => {
  const at = (day: number, h: number) => Date.UTC(2026, 11, day, h + 6), now = at(14, 13); // 13:00 in Calgary
  const say = (start: number, end: number, more: Partial<CampusEvent> = {}, day?: string) => when({ title: "x", start, end, place: "", url: "", host: "", tags: [], ...more }, now, day).join(" ");
  assert.equal(say(at(14, 9), at(14, 16)), "Now until 16:00");
  assert.equal(say(at(14, 17), at(14, 19)), "17:00 to 19:00");
  assert.equal(say(at(15, 21), at(16, 2)), "21:00 to 02:00");
  assert.equal(say(at(14, 17), at(14, 17)), "17:00");
  assert.equal(say(at(14, 12), at(14, 12), { missing: "end" }), "12:00 started");
  assert.equal(say(at(14, 12), at(14, 12), { missing: "time" }), "Time not given");
  assert.equal(say(at(14, 0), at(15, 0), { allDay: true }), "All day");
  assert.equal(say(at(15, 0), at(18, 0), { allDay: true }, "2026-12-16"), "All day to Dec 17");
  assert.equal(say(at(15, 0), at(18, 0), { allDay: true }, "2026-12-17"), "All day");
  assert.equal(say(at(15, 16), at(17, 11)), "16:00 to Dec 17");
  assert.equal(say(at(15, 16), at(17, 11), {}, "2026-12-16"), "Dec 15 to Dec 17");
  assert.equal(say(at(15, 16), at(17, 11), {}, "2026-12-17"), "Dec 15 to 11:00");
  assert.equal(say(at(1, 8), at(30, 23)), "Dec 30 last day");
});

test("a later event's date, with its year from a year ahead on", () => {
  const on = (hours: number) => dateOf(at("x", hours), NOW);
  assert.deepEqual([on(24 * 9), on(24 * 364), on(24 * 365)], [["Jan 22", "Fri"], ["Jan 12", "Wed"], ["Jan 13", "2028"]]);
});

test("the headings of the list, those with events only, in its order", () => {
  const w = whatsOn([at("Season", -500, 1400), at("Chess", 2), at("Film", 30), at("Quiz", 50), at("Gala", 24 * 9)], NOW);
  assert.deepEqual(partsOf(w).map(([name]) => heading(name, NOW)), ["Today", "Tomorrow", "Friday, January 15", "Later", "Running for a while"]);
});
