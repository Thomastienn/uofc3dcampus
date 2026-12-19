import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import type { Enrolled } from "./pulse/pulse.ts";
import { classesIn, guessOf, named, odds, rest, why, type Where } from "./where.ts";

const s = (subject: string, number: string, component: string, days: string, start: string, end: string, location = "Main UofC Campus"): Enrolled => ({
  subject, number, section: "01", component, session: "Regular", location, classNbr: subject + number + component, enrolled: 10, capacity: null,
  meetings: [{ days, start, end, from: "2027-01-11", to: "2027-04-13" }],
});
const w: Where = {
  credits: [{ what: "", source: "", url: "" }], captured: ["2018-06-06", "2023-08-22"], tested: {},
  courses: {
    "BIOL 241": { LAB: { at: [{ in: ["BI"], pct: 90 }], by: "course", terms: 9, last: "Winter 2023" }, LEC: { at: [{ in: ["ST"], pct: 30 }, { in: ["BI"], pct: 10 }], by: "course", terms: 1, last: "Fall 2022" } },
    "ACCT 217": { LEC: { at: [{ in: ["SH", "MTH"], pct: 90 }], by: "school" } },
  },
};
// Jan 11, 2027 is a Monday
const all = [s("BIOL", "241", "LAB", "MoWe", "09:00", "11:50"), s("BIOL", "241", "LEC", "Mo", "09:00", "09:50"), s("ACCT", "217", "LEC", "Mo", "14:00", "15:15"), s("BIOL", "241", "LAB", "Mo", "08:00", "08:50", "Web Based Course")];
const dates: AcademicDates = {
  formatVersion: 1, source: "", fetched: "", credits: [], covers: ["2026-08-24", "2027-08-22"], closures: [{ from: "2027-02-15", name: "Family Day" }], breaks: [{ from: "2027-02-14", to: "2027-02-20", name: "Term Break" }], terms: [],
};
const at = (id: string, date: string, time: number) => {
  const r = classesIn(id, w, all, dates, date, time * 60);
  return r && [r.date, ...r.list.map((x) => `${x.s.subject} ${x.s.component} ${x.start} ${x.on ? "on" : "later"} ${x.pct}${x.or ? ` or ${x.or}` : ""}`)];
};

test("a building lists the classes that may be in it: on now, later today, or on the next day with any", () => {
  assert.deepEqual(at("BI", "2027-01-11", 8), ["2027-01-11", "BIOL LAB 09:00 later 90", "BIOL LEC 09:00 later 10"]);
  assert.deepEqual(at("BI", "2027-01-11", 9.5), ["2027-01-11", "BIOL LAB 09:00 on 90", "BIOL LEC 09:00 on 10"]);
  assert.deepEqual(at("BI", "2027-01-11", 12), ["2027-01-13", "BIOL LAB 09:00 later 90"]);
  assert.deepEqual(at("ST", "2026-12-17", 12), ["2027-01-11", "BIOL LEC 09:00 later 30"]);
  assert.deepEqual(at("ST", "2027-02-15", 10), ["2027-02-22", "BIOL LEC 09:00 later 30"]); // Family Day, then the term break
  assert.equal(at("BI", "2027-05-01", 12), null);
  assert.equal(at("ES", "2027-01-11", 9), null);
});

test("a class in either of two buildings is listed in both, with the other one named", () => {
  assert.deepEqual(at("SH", "2027-01-11", 14), ["2027-01-11", "ACCT LEC 14:00 on 90 or MTH"]);
  assert.deepEqual(at("MTH", "2027-01-11", 14), ["2027-01-11", "ACCT LEC 14:00 on 90 or SH"]);
  assert.equal(named(w.courses["ACCT 217"].LEC.at[0], [{ id: "SH", name: "Scurfield Hall" }, { id: "MTH", name: "Mathison Hall" }]), "Scurfield Hall or Mathison Hall");
});

test("a guess is by kind of class, and says its odds and what it goes by", () => {
  assert.equal(guessOf(w, s("BIOL", "241", "TUT", "Mo", "09:00", "09:50")), undefined);
  const all = [{ id: "BI", name: "Biological Sciences" }], { LAB, LEC } = w.courses["BIOL 241"];
  assert.equal(rest(LAB, all), undefined);
  assert.equal(rest(LEC, all), "Or Biological Sciences 10%, or elsewhere");
  assert.equal(rest({ at: [{ in: ["BI"], pct: 20 }], by: "course" }, all), "Or elsewhere");
  assert.match(rest(w.courses["ACCT 217"].LEC, all)!, /2023 and winter 2024 alone/);
  assert.equal(odds({ pct: 30 }), "30%");
  assert.equal(odds({ pct: 0 }), "under 10%");
  assert.match(why(w.courses["BIOL 241"].LAB, "BIOL"), /9 past terms, the latest Winter 2023\./);
  assert.match(why(w.courses["BIOL 241"].LEC, "BIOL"), /1 past term,/);
  assert.match(why({ at: [], by: "kind" }, "PHYS"), /other PHYS classes/);
  assert.match(why(w.courses["ACCT 217"].LEC, "ACCT"), /only two terms ahead/);
});

test("every guess gives its odds, likeliest first, and no row names a room or a person", () => {
  const file: Where = JSON.parse(readFileSync(new URL("../../../data/class_buildings.json", import.meta.url), "utf8"));
  const guesses = Object.values(file.courses).flatMap((c) => Object.values(c));
  assert.ok(guesses.length > 1500);
  for (const g of guesses) {
    assert.ok(Object.keys(g).every((k) => ["at", "by", "terms", "last"].includes(k)));
    assert.ok(g.at.length >= 1 && g.at.length <= 3);
    g.at.forEach((p, i) => {
      assert.ok(p.in.every((id) => /^[A-Z]{2,5}$/.test(id)), String(p.in));
      assert.ok(p.pct % 10 === 0 && p.pct <= 90 && (i === 0 || (p.pct > 0 && p.pct <= g.at[i - 1].pct)));
    });
  }
});
