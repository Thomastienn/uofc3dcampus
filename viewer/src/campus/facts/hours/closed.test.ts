import assert from "node:assert/strict";
import { test } from "node:test";
import { closedOnWay, eta, hoursNotes, leaveSay, shutSay, stateAt, throughSay, warnings, warningSay, type HoursWarning } from "./closed.ts";
import type { HoursRow } from "./hours.ts";

const row = (regular: string, weekend: string, door: string | null = null): HoursRow => ({ place: "X", door, regular, weekend });
const at = (s: string) => new Date(`2026-12-${s}:00-06:00`); // Calgary is UTC-6 all year; the 14th is a Monday
const AD = [row("M-F 0600-1900", "Sat/Sun Secured")];

test("open, closed and unknown, with when it changes", () => {
  assert.deepEqual(stateAt(AD, at("14T12:00")), { state: "open", until: at("14T19:00") });
  assert.deepEqual(stateAt(AD, at("14T19:00")), { state: "closed", until: at("15T06:00") }, "closed from the closing minute");
  assert.deepEqual(stateAt(AD, at("14T05:00")), { state: "closed", until: at("14T06:00") });
  assert.deepEqual(stateAt(AD, at("19T12:00")), { state: "closed", until: at("21T06:00") }, "Saturday: secured till Monday");
  assert.deepEqual(stateAt([row("Secured 24Hrs", "Secured 24Hrs")], at("14T12:00")), { state: "closed", until: null });
  assert.equal(stateAt(undefined, at("14T12:00")).state, "unknown");
  assert.equal(stateAt([row("whenever", "")], at("14T12:00")).state, "unknown", "a row not read is never closed");
  assert.equal(stateAt([row("M-F 0600-1900", "")], at("19T12:00")).state, "unknown", "silent about Saturday");
  // one door open is a way in; one row not read makes the building unknown
  const two = [row("M-F 0600-1900", "Sat/Sun Secured", "North"), row("M-F 0600-2200", "Sat/Sun Secured", "South")];
  assert.deepEqual(stateAt(two, at("14T20:00")), { state: "open", until: at("14T22:00") });
  assert.equal(stateAt([...two, row("??", "")], at("14T23:00")).state, "unknown");
});

test("past closures longer than a week, up to a day the list does not say", () => {
  const shut = (to: number) => Object.fromEntries(Array.from({ length: to - 13 }, (_, i) => [`2026-12-${14 + i}`, "secured" as const]));
  assert.deepEqual(stateAt([{ ...AD[0], dates: shut(27) }], at("14T12:00")), { state: "closed", until: at("28T06:00") });
  assert.deepEqual(stateAt([{ ...AD[0], dates: { ...shut(16), "2026-12-17": "unknown" } }], at("14T12:00")), { state: "closed", until: null });
  assert.equal(stateAt([{ ...AD[0], dates: { "2026-12-14": "unknown" } }], at("14T12:00")).state, "unknown");
});

test("eta walks the metres at the pace and adds the climbing", () => {
  assert.deepEqual(eta(at("14T18:00"), { meters: 800, seconds: 60 }, "normal"), at("14T18:11"));
  assert.deepEqual(eta(at("14T18:00"), { meters: 800, seconds: 0 }, "fast"), at("14T18:08"));
});

test("route round the buildings closed when the route gets there, at most a few passes", () => {
  const rows = (b: string) => (b === "AD" || b === "SS" ? AD : undefined);
  // through AD at 400 m, else through SS at 800 m, else outside
  const find = (closed: ReadonlySet<string>) => ({ entries: !closed.has("AD") ? [{ b: "AD", meters: 400, seconds: 0 }] : !closed.has("SS") ? [{ b: "SS", meters: 800, seconds: 0 }] : [] });
  assert.deepEqual([...closedOnWay(find, rows, at("14T18:50"), "normal")], [], "AD closes 19:00, got to at 18:55: open");
  assert.deepEqual([...closedOnWay(find, rows, at("14T18:56"), "normal")], ["AD", "SS"]);
  assert.deepEqual([...closedOnWay(find, rows, at("14T18:56"), "normal", [], 1)], ["AD"]);
  assert.deepEqual([...closedOnWay(() => null, rows, at("14T22:00"), "normal", ["AD", "SS", "ZZ"])], ["AD", "SS"], "closed till morning: routed round up front");
  assert.deepEqual([...closedOnWay(() => null, rows, at("15T05:30"), "normal", ["AD"])], [], "opens at 06:00, within a walk: left to the route's own time");
  assert.deepEqual([...closedOnWay(find, rows, at("14T12:00"), "normal")], []);
});

test("warnings: closed on arrival, only in time at a fast pace, closing soon; each building once", () => {
  const rows = (b: string) => (b === "AD" ? AD : undefined), ad = [{ b: "AD", meters: 800, seconds: 0 }];
  assert.deepEqual(warnings(ad, rows, at("14T12:00"), "normal"), []);
  assert.deepEqual(warnings(ad, rows, at("14T18:40"), "normal"), [{ b: "AD", kind: "closing", at: at("14T18:50"), change: at("14T19:00") }]);
  assert.deepEqual(warnings(ad, rows, at("14T18:51"), "normal"), [{ b: "AD", kind: "hurry", at: at("14T19:01"), change: at("14T19:00") }]);
  assert.deepEqual(warnings([...ad, ...ad], rows, at("14T18:55"), "normal"), [{ b: "AD", kind: "closed", at: at("14T19:05"), change: at("15T06:00") }]);
  assert.deepEqual(warnings([{ b: "ZZ", meters: 0, seconds: 0 }], rows, at("14T23:00"), "normal"), [{ b: "ZZ", kind: "unknown", at: at("14T23:00"), change: null }]);
});

test("warnings, gone-round buildings and the leave time in words, in campus time", () => {
  assert.equal(warningSay({ b: "AD", kind: "closed", at: at("14T19:05"), change: at("15T06:00") }), "AD closed when you get there (19:05), opens Tue 06:00");
  assert.equal(warningSay({ b: "AD", kind: "closed", at: at("14T05:30"), change: at("14T06:00") }), "AD closed when you get there (05:30), opens 06:00");
  assert.equal(warningSay({ b: "CC", kind: "closed", at: at("14T12:00"), change: null }), "CC closed when you get there (12:00)");
  assert.equal(warningSay({ b: "TFDL", kind: "closed", at: at("14T20:30"), change: at("15T07:00") }), "TFDL closed when you get there (20:30), Unicard needed until Tue 07:00");
  assert.equal(warningSay({ b: "AD", kind: "closed", at: at("14T12:00"), change: at("28T06:00") }), "AD closed when you get there (12:00), opens Mon Dec 28 06:00");
  const [w] = warnings([{ b: "TFDL", meters: 1, seconds: 0 }], () => [{ ...AD[0], dates: { "2026-12-14": "secured" } }], at("14T12:00"), "normal");
  assert.equal(warningSay(w), "TFDL closed when you get there (12:00), opens Tue 06:00", "a Unicard may not open it over a holiday");
  assert.equal(warningSay({ b: "AD", kind: "hurry", at: at("14T19:01"), change: at("14T19:00") }), "AD closes 19:00: in time only at a fast pace");
  assert.equal(warningSay({ b: "AD", kind: "closing", at: at("14T18:50"), change: at("14T19:00") }), "AD closes 19:00, you get there 18:50");
  assert.equal(shutSay(["AD"]), "Goes round AD (closed)");
  assert.equal(shutSay(["AD", "SS", "MS"]), "Goes round AD, SS and MS (closed)");
  assert.equal(shutSay(["AD", "SS", "MS", "ST", "ES"]), "Goes round AD, SS, MS and 2 more (closed)");
  const closed = (b: string): HoursWarning => ({ b, kind: "closed", at: at("14T22:30"), change: null });
  assert.deepEqual(hoursNotes([closed("MSC"), closed("ENF"), { b: "ENG", kind: "closing", at: at("14T21:50"), change: at("14T22:00") }, closed("EEEL")], ["SA"], "EEEL"), [
    { text: "Goes through MSC and ENF, closed then: card needed", closed: true },
    { text: "ENG closes 22:00, you get there 21:50", closed: false },
    { text: "EEEL closed when you get there (22:30)", closed: true },
    { text: "Goes round SA (closed)", closed: true, quiet: true },
  ]);
  const unknown = (b: string): HoursWarning => ({ b, kind: "unknown", at: at("14T12:00"), change: null });
  assert.deepEqual(hoursNotes([unknown("ERR"), unknown("URC")], [], "URC"), [{ text: "ERR and URC may be closed when you get there: hours not known", closed: false }]);
  assert.deepEqual(hoursNotes([], [], "AD"), [], "nothing to say: no lines");
  assert.equal(throughSay(["MH", "ES"]), "Through MH and ES (closed)");
  assert.equal(leaveSay(null, at("14T12:00")), "Leave now");
  assert.equal(leaveSay(at("14T18:30"), at("14T12:00")), "Leave 18:30");
  assert.equal(leaveSay(at("18T08:00"), at("14T12:00")), "Leave Fri 08:00");
});
