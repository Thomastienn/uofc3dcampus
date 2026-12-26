import assert from "node:assert/strict";
import { test } from "node:test";
import type { AcademicDates } from "./hours/academic.ts";
import { withHours, type Facts } from "./facts.ts";

const row = (holiday?: string) => ({ place: "AD", door: null, regular: "M-F 0600-1900", weekend: "Sat/Sun Secured", holiday });
const file = { formatVersion: 1, fetched: "2026-12-10", credits: [], hoursUpdated: "Updated April 2026", hoursFetched: "2026-12-11", buildings: { AD: { address: "1 Way", hours: [row("Secured April 3rd")] }, OLD: { address: "2 Way", hours: [row()] } } } as Facts;
const live = (fetched: string) => ({ updated: "Updated December 2026", fetched, buildings: { AD: [row("Secured Dec 25th")], NEW: [row()] } });

test("a live list read later takes the place of the file's, whole, and each row gets its dates", () => {
  const f = withHours(file, live("2026-12-25"), null);
  assert.deepEqual([f.hoursUpdated, f.hoursFetched, f.buildings.AD!.address], ["Updated December 2026", "2026-12-25", "1 Way"]);
  assert.deepEqual(f.buildings.AD!.hours![0].dates, { "2026-12-25": "secured" });
  assert.deepEqual([f.buildings.OLD!.hours, f.buildings.NEW!.hours!.length], [undefined, 1], "a building the new list leaves out has no hours, one it adds has");
});

test("a live list no newer, or none, leaves the file's", () => {
  for (const l of [undefined, live("2026-12-11"), live("2026-12-01")]) {
    const f = withHours(file, l, null);
    assert.deepEqual([f.hoursUpdated, f.buildings.AD!.hours![0].dates], ["Updated April 2026", { "2026-04-03": "secured" }]);
  }
});

test("the Registrar's closures are days the hours do not say", () => {
  const f = withHours(file, undefined, { closures: [{ from: "2027-02-15", name: "Family Day" }] } as unknown as AcademicDates);
  assert.equal(f.buildings.OLD!.hours![0].dates!["2027-02-15"], "unknown");
});
