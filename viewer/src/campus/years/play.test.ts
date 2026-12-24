import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mock, test } from "node:test";
import type { Actions } from "../../ui/actions.ts";
import { bind, ui } from "../../ui/store.ts";
import type { Facts } from "../facts/facts.ts";
import { onYearCars, setYear, THIS_YEAR } from "./past.ts";
import { onRise, play, stay } from "./play.ts";
import { completedIn, FIRST_YEAR, stood } from "./years.ts";

const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
const facts: Facts = data("building_info.json");
const names = (data("campus.json").buildings as { id: string; names: string[] }[]).map((b) => ({ id: b.id, name: b.names[0] }));
const dated = names.filter((b) => stood(b.id, THIS_YEAR, facts, names)).map((b) => b.id);

/** What rose, with the year on the map a moment later; `up`: rising now. */
const rose: [string, number | null][] = [], cars: (number[] | null)[] = [];
let up: string[] = [];
onRise({ up: (codes) => { up = codes; queueMicrotask(() => codes.forEach((c) => rose.push([c, ui.get().year]))); }, stand: () => void (up = []) });
onYearCars(async (c) => void cars.push(c));
globalThis.fetch = async () => { throw new Error("no network"); };
bind({ selectBuilding: () => ui.set({ building: null }) } as unknown as Actions);
/** Runs the clock on, letting what waits between two timers happen. */
async function run(ms: number) {
  for (let t = 0; t < ms; t += 10) mock.timers.tick(10), await null;
}
/** A fresh start on a year, or today. */
function reset(year: number | null) {
  play.stop();
  ui.set({ facts, buildings: names, route: null });
  void setYear(year);
  rose.length = cars.length = 0;
}
const total = Array.from({ length: THIS_YEAR - FIRST_YEAR }, (_, i) => stay(completedIn(FIRST_YEAR + i, facts, names).length)).reduce((a, b) => a + b, 0);
mock.timers.enable({ apis: ["setTimeout"] });

test("every dated building rises once, in its year, and one with no known year never does", async () => {
  reset(FIRST_YEAR);
  assert.equal(play.get().status, "off", "never on its own");
  play.start();
  await run(total + 100);
  assert.deepEqual(rose.map(([c]) => c).sort(), [...dated].sort());
  for (const [c, y] of rose) assert.ok(completedIn(y ?? THIS_YEAR, facts, names).some((b) => b.id === c), `${c} in ${y}`);
  assert.equal(names.filter((b) => stood(b.id, FIRST_YEAR, facts, names) === null).some((b) => rose.some(([c]) => c === b.id)), false);
  assert.deepEqual([play.get(), ui.get().year], [{ status: "done", fresh: [] }, null], "it ends at today");
  assert.equal(cars.at(-1), null, "with today's cars");
  play.start();
  await run(50);
  assert.deepEqual([play.get().status, ui.get().year], ["playing", FIRST_YEAR], "and plays again");
});

test("it takes 25 to 40 seconds, and an empty year a moment", () => {
  assert.ok(total > 25_000 && total < 40_000, `${total} ms`);
  assert.ok(stay(0) < 200);
});

test("a pause holds the year with its buildings up, and playing goes on with the next", async () => {
  reset(FIRST_YEAR);
  play.start();
  await run(stay(2) + stay(2) - 50);
  assert.deepEqual([ui.get().year, up], [1961, ["KNA", "KNB"]]);
  play.pause();
  assert.deepEqual([play.get().status, up], ["paused", []]);
  await run(5000);
  assert.equal(ui.get().year, 1961);
  play.start();
  assert.deepEqual([ui.get().year, play.get().fresh], [1962, ["KNA", "KNB"]], "the last names stay through empty years");
});

test("a drag stops it at the year dragged to, and playing goes on from there", async () => {
  reset(FIRST_YEAR);
  play.start();
  await run(300);
  void setYear(1985);
  assert.deepEqual([play.get(), up], [{ status: "off", fresh: [] }, []]);
  await run(5000);
  assert.equal(ui.get().year, 1985);
  play.start();
  assert.equal(ui.get().year, 1986);
  void setYear(null);
  await run(5000);
  assert.deepEqual([play.get().status, ui.get().year], ["off", null], "Back to today ends it");
});

test("a route ends it, and the card it leaves at today", async () => {
  reset(FIRST_YEAR);
  play.start();
  ui.set({ route: {} as never });
  assert.deepEqual([play.get().status, ui.get().year], ["off", null]);
  reset(2020);
  play.start();
  await run(3000);
  assert.equal(play.get().status, "done");
  ui.set({ route: {} as never });
  assert.equal(play.get().status, "off");
});
