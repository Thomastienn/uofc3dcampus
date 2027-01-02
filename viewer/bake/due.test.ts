import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { DERIVED, inFiles, reminders, SOURCES, states, type Data, type Source } from "./due.ts";

const data = (files: Record<string, unknown>): Data => ({
  has: (f) => f in files,
  list: (folder) => Object.keys(files).filter((f) => f.startsWith(folder + "/")).sort(),
  read: (f) => files[f],
});
const term = (id: string, name: string, from: string, to: string, fetchedAt: string) =>
  ({ [`sections/${id}.json`]: { term: id, termName: name, fetchedAt, sections: [{ session: "Regular", meetings: [{ from, to }] }] } });
const FALL = term("2267", "Fall 2026", "2026-09-08", "2026-12-18", "2026-12-01T09:00:00+00:00"), WINTER = term("2271", "Winter 2027", "2027-01-11", "2027-04-13", "2026-12-15T09:00:00+00:00");
/** A source of the table, with the ones in `beside`. */
const of = (id: string, files: Record<string, unknown>, today: string, beside: string[] = []) =>
  states(SOURCES.filter((s) => s.id === id || beside.includes(s.id)), data({ "pass.json": PASS, "academic_dates.json": DATES, ...files }), today).find((s) => s.source.id === id)!;
const PASS = { schedules: [{ term: "Fall 2026", fetched: "2026-12-19" }] };
const DATES = { terms: [{ name: "Fall 2026", classes: ["2026-09-08", "2026-12-08"], exams: ["2026-12-11", "2026-12-22"] }, { name: "Winter 2027", classes: ["2027-01-11", "2027-04-13"], exams: ["2027-04-16", "2027-04-27"] }] };

test("a source is due once it is as old as its limit, and late at twice that or 10 days past it, whichever is longer", () => {
  const source = (id: string, days: number): Source => ({ id, group: "daily", files: [`${id}.json`], days, run: [], minutes: 1 });
  const on = (days: number, today: string, read = "2026-12-01") => { const s = states([source("a", days)], data({ "a.json": { fetched: read } }), today)[0]; return [!!s.why, s.age, s.late]; };
  assert.deepEqual(on(7, "2026-12-07"), [false, 6, false]);
  assert.deepEqual(on(7, "2026-12-08"), [true, 7, false]);
  assert.deepEqual(on(7, "2026-12-18"), [true, 17, false]); // 10 days past
  assert.deepEqual(on(7, "2026-12-19"), [true, 18, true]);
  assert.deepEqual(on(30, "2027-01-30"), [true, 60, false]); // twice
  assert.deepEqual(on(30, "2027-01-31"), [true, 61, true]);
  assert.equal(states([source("b", 7)], data({}), "2026-12-01")[0].why, "never read");
});

test("sections are read daily from 21 days before a term to 21 after, else weekly; a term that is over is not read", () => {
  const read = (day: string) => ({ ...FALL, ...term("2271", "Winter 2027", "2027-01-11", "2027-04-13", day) });
  assert.equal(of("sections", read("2026-12-19"), "2026-12-19").days, 7);
  assert.equal(of("sections", read("2026-12-19"), "2026-12-20").why, undefined);
  assert.equal(of("sections", read("2026-12-20"), "2026-12-21").why, "Winter 2027: read 1 days ago, limit 1");
  assert.match(of("sections", read("2027-01-31"), "2027-02-01").why!, /limit 1$/);
  assert.equal(of("sections", read("2027-02-01"), "2027-02-02").why, undefined);
  assert.match(of("sections", read("2027-02-01"), "2027-02-08").why!, /limit 7$/);
  assert.match(of("sections", read("2027-04-10"), "2027-05-01").why!, /^Winter 2027/); // all over: the next one may be out
  assert.equal(of("sections", {}, "2026-12-01").why, "never read");
});

test("Science's outlines are read daily around the start of a term, else weekly", () => {
  const read = (day: string) => ({ ...FALL, ...term("2271", "Winter 2027", "2027-01-11", "2027-04-13", day), "outlines.json": { fetched: day } });
  assert.equal(of("outlines", read("2026-12-18"), "2026-12-19").why, undefined);
  assert.equal(of("outlines", read("2026-12-20"), "2026-12-21").days, 1);
  assert.match(of("outlines", read("2027-01-31"), "2027-02-01").why!, /limit 1$/);
  assert.equal(of("outlines", read("2027-02-01"), "2027-02-02").why, undefined);
});

test("what new outlines say is read in the same run as their links", () => {
  const files = { ...FALL, ...WINTER, "outlines.json": { fetched: "2026-12-15" }, "outline_facts.json": { fetched: "2026-12-12" } };
  assert.equal(of("outline_facts", files, "2026-12-18", ["outlines"]).why, undefined);
  assert.match(of("outline_facts", files, "2026-12-19", ["outlines"]).why!, /limit 7$/);
  assert.equal(of("outlines", files, "2026-12-19", ["outline_facts"]).why, "outline_facts needs it");
  assert.equal(of("outline_facts", files, "2026-12-21").days, 1);
});

test("enrolment is asked for the open terms that are due, and only after their sections", () => {
  const files = { ...FALL, ...WINTER, "enrolment/2267.json": { from: "2026-12-01T00:00" }, "enrolment/2271.json": { from: "2026-12-15T00:00" } };
  const run = (today: string, more = {}) => { const s = of("enrolment", { ...files, ...more }, today); return s.why ? (s.source.run as (due: typeof s.due, today: string) => string[])(s.due, today) : []; };
  assert.deepEqual(run("2026-12-20"), []); // Fall is over
  assert.deepEqual(run("2027-01-04"), ["python3 scripts/fetch_enrolment.py 2271 --before 2027-01-04"]);
  assert.deepEqual(run("2026-12-20", term("2273", "Spring 2027", "2027-05-03", "2027-06-15", "2026-12-20")), ["python3 scripts/fetch_enrolment.py 2273 --before 2026-12-20"]);
  const fresh = { ...files, ...term("2271", "Winter 2027", "2027-01-11", "2027-04-13", "2027-02-05") };
  assert.equal(of("sections", fresh, "2027-02-06", ["enrolment"]).why, "enrolment needs it");
});

test("PASS is asked for daily while the next term's schedule may be out", () => {
  assert.equal(of("pass", {}, "2026-12-30").why, undefined);
  assert.equal(of("pass", {}, "2027-01-04").why, "the Winter 2027 schedule may be out: read 16 days ago, limit 1");
  assert.equal(of("pass", { "pass.json": { schedules: [...PASS.schedules, { term: "Winter 2027", fetched: "2027-01-04" }] } }, "2027-01-10").why, undefined); // the newest held counts
});

test("the pages facts were copied from are read weekly, and one not confirmed for half a year is late by name", () => {
  const files = { "page_facts.json": { fetched: "2026-12-22", pages: { "https://a.ca/": { read: "2026-12-22" }, "https://b.ca/": { read: "2026-07-01" } }, whole: { "https://c.ca/": { read: "2026-12-01" } } } };
  const on = (today: string) => { const s = of("page_facts", files, today); return [s.why, s.late]; };
  assert.deepEqual(on("2026-12-28"), ["https://b.ca/: read 180 days ago, limit 90", false]);
  assert.deepEqual(on("2026-12-29"), ["read 7 days ago, limit 7; https://b.ca/: read 181 days ago, limit 90", true]);
});

test("the dining list is a reminder", () => {
  assert.deepEqual(reminders(data({ "dining.json": { fetched: "2026-11-01" } }), "2026-12-28").map((r) => r.split(" was ")[0]), ["data/dining.json"]);
});

test("a guess of how busy campus is must be from its term's latest enrolment, and only a term ahead may have none", () => {
  const SPRING = term("2273", "Spring 2027", "2027-05-03", "2027-06-15", "2027-03-01"), read = (day: string) => ({ from: `${day}T00:00` }), guess = (day: string) => ({ credits: [{ read: day }] });
  const on = (today: string, more = {}) => reminders(data({ ...FALL, ...WINTER, ...SPRING, "enrolment/2271.json": read("2027-02-01"), "enrolment/2273.json": read("2027-03-01"), ...more }), today).map((r) => r.slice(0, 20));
  const winter = { "busy/2271.json": guess("2027-02-01") };
  assert.deepEqual(on("2027-03-02", winter), []);
  assert.deepEqual(on("2027-03-02"), ["data/busy/2271.json "]);
  assert.deepEqual(on("2027-03-02", { ...winter, "busy/2273.json": guess("2027-02-20") }), ["data/busy/2273.json "], "an older enrolment");
  assert.deepEqual(on("2027-05-03", winter), ["data/busy/2273.json "], "it has started");
});

test("every public record is read again, or docs/auto-refresh.md says why not", () => {
  const root = new URL("../../", import.meta.url), doc = readFileSync(new URL("docs/auto-refresh.md", root), "utf8");
  const records = readdirSync(new URL("data/records", root)).filter((f) => !f.endsWith("_manual.json"));
  assert.ok(records.length > 20);
  assert.deepEqual(records.filter((f) => !SOURCES.some((s) => inFiles(`records/${f}`, s.files)) && !doc.includes(`\`${f}\``)), []);
});

test("the table names no term, its needs come first in the same group, and its scripts are there", () => {
  const ids = SOURCES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const [i, s] of SOURCES.entries()) for (const n of s.needs ?? []) assert.ok(SOURCES.slice(0, i).some((x) => x.id === n && x.group === s.group), `${s.id} needs ${n}`);
  for (const c of [...SOURCES.flatMap((s) => (typeof s.run === "function" ? s.run([{ id: "TERM" }], "2027-01-01") : s.run)), ...DERIVED.map((d) => d.run)]) {
    const script = c.split(" ").find((w) => w.startsWith("scripts/"))!;
    assert.ok(existsSync(new URL(`../../${script}`, import.meta.url)), c);
    assert.doesNotMatch(c, /\b2\d{3}\b(?!-)/);
  }
});
