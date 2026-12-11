import assert from "node:assert/strict";
import { test } from "node:test";
import { closedOnWay, eta, stateAt, warnings } from "./closed.ts";
import type { HoursRow } from "./hours.ts";

const row = (regular: string, weekend: string, door: string | null = null): HoursRow => ({ place: "X", door, regular, weekend });
const at = (s: string) => new Date(`2026-12-${s}:00-07:00`); // December: Calgary is UTC-7; the 14th is a Monday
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
  assert.deepEqual([...closedOnWay(find, rows, at("14T18:56"), "normal", 1)], ["AD"]);
  assert.deepEqual([...closedOnWay(find, rows, at("14T12:00"), "normal")], []);
});

test("warnings: closed on arrival, only in time at a fast pace, closing soon; each building once", () => {
  const rows = (b: string) => (b === "AD" ? AD : undefined), ad = [{ b: "AD", meters: 800, seconds: 0 }];
  assert.deepEqual(warnings(ad, rows, at("14T12:00"), "normal"), []);
  assert.deepEqual(warnings(ad, rows, at("14T18:40"), "normal"), [{ b: "AD", kind: "closing", at: at("14T18:50"), change: at("14T19:00") }]);
  assert.deepEqual(warnings(ad, rows, at("14T18:51"), "normal"), [{ b: "AD", kind: "hurry", at: at("14T19:01"), change: at("14T19:00") }]);
  assert.deepEqual(warnings([...ad, ...ad], rows, at("14T18:55"), "normal"), [{ b: "AD", kind: "closed", at: at("14T19:05"), change: at("15T06:00") }]);
  assert.deepEqual(warnings([{ b: "ZZ", meters: 1, seconds: 0 }], rows, at("14T23:00"), "normal"), [], "unknown hours: nothing said");
});
