import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import type { Enrolled } from "./pulse.ts";
import { classesIn, guessOf, named, why, type Where } from "./where.ts";

const s = (subject: string, number: string, component: string, days: string, start: string, end: string, location = "Main UofC Campus"): Enrolled => ({
  subject, number, section: "01", component, session: "Regular", location, classNbr: subject + number + component, enrolled: 10, capacity: null,
  meetings: [{ days, start, end, from: "2027-01-11", to: "2027-04-13" }],
});
const w: Where = {
  credits: [{ what: "", source: "", url: "" }], captured: ["2018-06-06", "2023-08-22"], tested: { LAB: { right: 92, of: 100 }, TUT: { right: 99, of: 100 } },
  courses: { "BIOL 241": { LAB: { in: ["BI"], terms: 9, last: "Winter 2023" } }, "ACCT 217": { LEC: { in: ["SH", "MTH"], terms: 2, last: "Fall 2023" } } },
};
// Jan 11, 2027 is a Monday
const all = [s("BIOL", "241", "LAB", "MoWe", "09:00", "11:50"), s("BIOL", "241", "LEC", "Mo", "09:00", "09:50"), s("ACCT", "217", "LEC", "Mo", "14:00", "15:15"), s("BIOL", "241", "LAB", "Mo", "08:00", "08:50", "Web Based Course")];
const dates: AcademicDates = {
  formatVersion: 1, source: "", fetched: "", credits: [], covers: ["2026-08-24", "2027-08-22"], closures: [{ from: "2027-02-15", name: "Family Day" }], breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term Break" }], terms: [],
};
const at = (id: string, date: string, time: number) => {
  const r = classesIn(id, w, all, dates, date, time * 60);
  return r && [r.date, ...r.list.map((x) => `${x.s.subject} ${x.s.component} ${x.start} ${x.on ? "on" : "later"}${x.or ? ` or ${x.or}` : ""}`)];
};

test("a building lists the classes guessed to be in it: on now, later today, or on the next day with any", () => {
  assert.deepEqual(at("BI", "2027-01-11", 8), ["2027-01-11", "BIOL LAB 09:00 later"]);
  assert.deepEqual(at("BI", "2027-01-11", 10), ["2027-01-11", "BIOL LAB 09:00 on"]);
  assert.deepEqual(at("BI", "2027-01-11", 12), ["2027-01-13", "BIOL LAB 09:00 later"]);
  assert.deepEqual(at("BI", "2026-12-17", 12), ["2027-01-11", "BIOL LAB 09:00 later"]);
  assert.deepEqual(at("BI", "2027-02-15", 10), ["2027-02-22", "BIOL LAB 09:00 later"]); // Family Day, then the term break
  assert.equal(at("BI", "2027-05-01", 12), null);
  assert.equal(at("ST", "2027-01-11", 9), null);
});

test("a class in either of two buildings is listed in both, with the other one named", () => {
  assert.deepEqual(at("SH", "2027-01-11", 14), ["2027-01-11", "ACCT LEC 14:00 on or MTH"]);
  assert.deepEqual(at("MTH", "2027-01-11", 14), ["2027-01-11", "ACCT LEC 14:00 on or SH"]);
  assert.equal(named(w.courses["ACCT 217"].LEC, [{ id: "SH", name: "Scurfield Hall" }, { id: "MTH", name: "Mathison Hall" }]), "Scurfield Hall or Mathison Hall");
});

test("a guess is by kind of class, and says how good it is", () => {
  assert.equal(guessOf(w, all[1]), undefined);
  assert.match(why(w, "LAB", w.courses["BIOL 241"].LAB), /9 past terms, the latest Winter 2023\. .*9 times in 10/);
});

test("every guessed building is one the map has, and no row names a room or a person", () => {
  const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));
  const file: Where = data("class_buildings.json"), ids = new Set(data("campus.json").buildings.map((b: { id: string }) => b.id));
  const guesses = Object.values(file.courses).flatMap((c) => Object.values(c));
  assert.ok(guesses.length > 300);
  for (const g of guesses) {
    assert.ok(g.in.every((id) => ids.has(id)), String(g.in));
    assert.ok(Object.keys(g).every((k) => ["in", "terms", "last"].includes(k)));
  }
  // PRODUCT.md: at least 8 right in 10 for the kind; business lectures, in one of two buildings, have their own test
  for (const c of Object.values(file.courses)) for (const [k, g] of Object.entries(c)) {
    if (g.in.length > 1) continue;
    const t = file.tested[k === "SEM" ? "TUT" : k];
    assert.ok(t && t.right / t.of >= 0.8 && g.last, k);
  }
});
