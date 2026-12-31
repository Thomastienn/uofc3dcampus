import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Actions } from "../../ui/actions.ts";
import { bind, ui } from "../../ui/store.ts";
import type { Facts } from "../facts/facts.ts";
import { gone, onYear, onYearCars, setYear, THIS_YEAR } from "./past.ts";
import { fresh, later, onSites, play } from "./play.ts";
import { BUILD, schedule, stay, under, yearAt } from "./schedule.ts";
import { completedIn, FIRST_YEAR, stood } from "./years.ts";

const data = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/${f}`, import.meta.url), "utf8"));
const facts: Facts = data("building_info.json");
const names = (data("campus.json").buildings as { id: string; names: string[] }[]).map((b) => ({ id: b.id, name: b.names[0] }));
const dated = names.filter((b) => stood(b.id, THIS_YEAR, facts, names)).map((b) => b.id).sort();
const whole = schedule(FIRST_YEAR, THIS_YEAR, facts, names);

test("every dated building goes up once, in its whole time, and is finished while its year shows", () => {
  assert.deepEqual(whole.works.map((w) => w.code).sort(), dated);
  for (const w of whole.works) {
    assert.ok(w.from >= 0 && w.to - w.from === BUILD && w.to <= whole.end, w.code);
    assert.equal(yearAt(whole, w.to), w.year, w.code);
    assert.ok(completedIn(w.year, facts, names).some((b) => b.id === w.code));
  }
});

test("the play takes 30 to 40 s: several sites at once in the sixties, few in the quiet years", () => {
  assert.ok(whole.end > 30_000 && whole.end < 40_000, `${whole.end} ms`);
  const busy = (year: number) => under(whole, whole.at[year - FIRST_YEAR]).size;
  assert.ok(busy(1966) >= 6, `${busy(1966)} in 1966`);
  assert.ok(busy(1977) <= busy(1966) / 2 && busy(2017) <= 2, `${busy(1977)} in 1977`);
  assert.ok(stay(0) < stay(1) && stay(1) < stay(5));
});

test("from a later year its buildings stand, and the next ones have their whole time", () => {
  const p = schedule(1964, THIS_YEAR, facts, names);
  assert.deepEqual([yearAt(p, 0), p.works.some((w) => w.year <= 1964), Math.min(...p.works.map((w) => w.from))], [1964, false, 0]);
});

test("a building of the year shown is under way until it is finished, with no time to build none ever is", () => {
  const w = whole.works.find((x) => x.code === "MT")!;
  assert.equal(under(whole, w.from - 1).has("MT"), false);
  assert.equal(under(whole, w.from + BUILD / 2).get("MT"), 0.5);
  assert.equal(under(whole, w.to).has("MT"), false);
  const still = schedule(FIRST_YEAR, THIS_YEAR, facts, names, 0);
  for (const at of still.at) assert.ok([...under(still, at + 1000).values()].every((k) => k === 0));
});

// ---------- the clock, over the store ----------

let now = 0, next: ((t: number) => void) | null = null, sites = new Map<string, number>(), told = 0;
const cars: (number[] | null)[] = [];
Object.assign(globalThis, { requestAnimationFrame: (f: typeof next) => ((next = f), 1), cancelAnimationFrame: () => (next = null) });
globalThis.fetch = async () => { throw new Error("no network"); };
performance.now = () => now;
/** As sites.ts: what is drawn of a playback goes for good once it is over. */
let kept = new Set<string>();
onSites({ plan() {}, show: (w) => { for (const c of sites.keys()) if (!w.has(c) && !kept.has(c)) assert.fail(`${c} was let go of before it left the map`); (sites = new Map(w)), (kept = new Set(w.keys())); } });
play.subscribe(() => { if (play.get().status !== "playing") kept.clear(); });
onYearCars(async (c) => void cars.push(c));
onYear(() => (told++, ui.set({ models: { ...ui.get().models } }))); // as main.ts does, which every subscriber hears
bind({ selectBuilding: () => ui.set({ building: null }) } as unknown as Actions);
/** Runs the clock on in frames of 20 ms. */
function run(ms: number, each = () => {}) {
  for (let t = 0; t < ms && next; t += 20) {
    const f = next;
    next = null;
    f((now += 20));
    each();
  }
}
function reset(year: number | null) {
  play.stop();
  ui.set({ facts, buildings: names, route: null });
  void setYear(year);
  cars.length = 0;
}

test("played through, each building stands from its finish on, and it ends at today with no site left", () => {
  reset(FIRST_YEAR);
  assert.equal(play.get().status, "off", "never on its own");
  told = 0;
  play.start();
  assert.ok(told, "the map is told that they are gone");
  assert.equal(gone("SA"), true, "1960's own buildings go up first");
  const stands = new Map<string, number | null>();
  run(whole.end + 100, () => {
    for (const c of dated) if (!stands.has(c) && !gone(c)) stands.set(c, ui.get().year);
    for (const c of sites.keys()) assert.ok(gone(c), `${c} is not named while it goes up`);
  });
  for (const [c, y] of stands) assert.ok(completedIn(y ?? THIS_YEAR, facts, names).some((b) => b.id === c), `${c} in ${y}`);
  assert.deepEqual([stands.size, play.get(), ui.get().year, sites.size, cars.at(-1)], [dated.length, { status: "done", fresh: [] }, null, 0, null]);
  play.start();
  assert.deepEqual([play.get().status, ui.get().year], ["playing", FIRST_YEAR], "and plays again");
});

/** Half way through 1965, with sites of three years on the map. */
function midway() {
  reset(FIRST_YEAR);
  play.start();
  run(whole.at[5] + 200);
  assert.equal(ui.get().year, 1965);
  assert.ok(sites.size >= 5);
}
const clean = (year: number | null) => {
  assert.equal(sites.size, 0, "no site is left");
  for (const c of dated) assert.equal(gone(c), stood(c, year ?? THIS_YEAR, facts, names) === false, c);
};

test("a pause leaves the year with its buildings whole, and playing goes on from there", () => {
  midway();
  told = 0;
  play.pause();
  assert.deepEqual([play.get(), ui.get().year], [{ status: "paused", fresh: [] }, 1965]);
  clean(1965);
  assert.ok(told, "the map is told");
  assert.equal(next, null);
  play.start();
  assert.equal(ui.get().year, 1965);
  run(BUILD);
  assert.ok((ui.get().year ?? 0) > 1965);
});

test("a drag on or back, Back to today and a route each end it at once", () => {
  for (const to of [1985, 1961, null]) {
    midway();
    void setYear(to);
    assert.deepEqual([play.get().status, ui.get().year], ["off", to]);
    clean(to);
    run(5000);
    assert.equal(ui.get().year, to);
  }
  midway();
  ui.set({ route: {} as never });
  assert.deepEqual([play.get().status, ui.get().year], ["off", null]);
  clean(null);
});

test("opening a building pauses it at the year shown", () => {
  midway();
  ui.set({ building: { id: "SA", name: "", floors: [] } });
  assert.deepEqual([play.get().status, ui.get().year], ["paused", 1965]);
  clean(1965);
  ui.set({ building: null });
});

test("at rest a building is there, new that year or still to come; while the years play it rises instead, and today none is marked", () => {
  const marks = () => ["CHE", "CHF", "TFDL"].map((c) => (later(c) ? "later" : fresh(c) ? "new" : ""));
  reset(1966);
  assert.deepEqual(marks(), ["", "new", "later"]);
  play.start();
  assert.deepEqual(marks(), ["", "", ""]);
  play.pause();
  assert.deepEqual(marks(), ["", "new", "later"]);
  reset(null);
  assert.deepEqual(marks(), ["", "", ""]);
});

test("a slow frame holds the clock instead of skipping years", () => {
  midway();
  now += 5000;
  run(20);
  assert.equal(ui.get().year, 1965);
});
