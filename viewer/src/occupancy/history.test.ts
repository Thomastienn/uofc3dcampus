import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../booking/worker.ts";
import type { Store } from "../events/feeds.ts";
import { record, serveHistory, type History, type Reading } from "./history.ts";
import { MIN_WEEKS, usual, usualLine, usualSource } from "./usual.ts";

const memory = (): Store & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  return { map, get: async (k) => map.get(k) ?? null, put: async (k, v) => void map.set(k, v) };
};
/** A campus wall time in ms. */
const ms = (iso: string) => Date.parse(`${iso}:00-06:00`);
/** Tuesday */
const DAY = "2026-12-15", KEY = `occupancy/tfdl/${DAY}`;

/** The library: open 7am to 8pm on DAY, its page counted at `at`. Records the addresses asked. */
function sources(at: number) {
  const asked: string[] = [];
  const unit = { lid: 2624, name: "TFDL" }, times = { status: "open", hours: [{ from: "7am", to: "8pm" }] };
  const wall = new Date(at - 6 * 3600e3).toISOString();
  const tr = (name: string, depth: number, percent: number) => `<tr><td style="--depth: ${depth};">${name}</td><td>Not Busy</td><td><div style="--percentage: ${percent}">${percent}%</div></td></tr>`;
  const fetcher = (async (url: string) => {
    asked.push(new URL(url).pathname);
    if (url.includes("hours_today")) return Response.json({ locations: [{ ...unit, times, rendered: "7am - 8pm" }] });
    if (url.includes("hours_grid")) return Response.json({ locations: [{ ...unit, weeks: [{ Tuesday: { date: DAY, times, rendered: "7am - 8pm" } }] }] });
    if (url.includes("occupancy")) return new Response(`<table>${tr("1st Floor", 0, 10)}${tr("2nd Floor", 0, 30)}${tr("TFDL 2nd FLR", 1, 99)}</table><p>Last Updated: Tuesday, 15 December 2026 ${wall.slice(11, 19)} MST</p>`);
    return new Response("down", { status: 503 });
  }) as typeof fetch;
  return { asked, fetcher };
}
const stored = (s: ReturnType<typeof memory>) => JSON.parse(s.map.get(KEY) ?? "[]") as Reading[];

test("record: one reading per timer time, however often it runs; the next one is added to the same day", async () => {
  const s = memory(), t = ms(`${DAY}T14:00`);
  await record(s, t, sources(t - 60e3).fetcher);
  await record(s, t, sources(t + 60e3).fetcher);
  assert.deepEqual(stored(s), [{ t, at: t - 60e3, rows: { "1st Floor": [0, 10, "Not Busy"], "2nd Floor": [0, 30, "Not Busy"], "TFDL 2nd FLR": [1, 99, "Not Busy"] } }]);
  await record(s, t + 600e3, sources(t + 600e3).fetcher);
  assert.deepEqual(stored(s).map((r) => r.t), [t, t + 600e3]);
  assert.deepEqual([...s.map.keys()], [KEY]);
});

test("record: nothing while closed, and the counts are not even asked for", async () => {
  const s = memory();
  for (const time of ["06:50", "20:00", "23:50"]) {
    const { asked, fetcher } = sources(ms(`${DAY}T${time}`));
    await record(s, ms(`${DAY}T${time}`), fetcher);
    assert.ok(!asked.some((p) => p.includes("occupancy")), time);
  }
  assert.equal(s.map.size, 0);
  await record(s, ms(`${DAY}T07:00`), sources(ms(`${DAY}T07:00`)).fetcher);
  assert.equal(stored(s).length, 1);
});

test("record: nothing from a page that stopped counting, nor from a run long after its time", async () => {
  const s = memory(), t = ms(`${DAY}T14:00`);
  await record(s, t, sources(t - 20 * 60e3).fetcher);
  await record(s, t, sources(t + 20 * 60e3).fetcher);
  assert.equal(s.map.size, 0);
});

test("the Worker's timer: a feed that fails does not cost the reading", async () => {
  const s = memory(), t = ms(`${DAY}T14:00`), real = globalThis.fetch;
  globalThis.fetch = sources(t).fetcher;
  try { await assert.rejects(async () => worker.scheduled({ scheduledTime: t }, { EVENTS: s }), /503/); }
  finally { globalThis.fetch = real; }
  assert.deepEqual(stored(s).map((r) => r.t), [t]);
});

test("/api/occupancy/history: the past 8 weeks of today's weekday, without today; no store is a 503", async () => {
  const s = memory();
  for (const d of ["2026-10-13", "2026-10-20", "2026-12-07", "2026-12-08", DAY]) s.map.set(`occupancy/tfdl/${d}`, `[{"t":1}]`);
  const r = await serveHistory(s, new Date(ms(`${DAY}T23:30`))); // already Wednesday in UTC
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { "2026-10-20": [{ t: 1 }], "2026-12-08": [{ t: 1 }] });
  assert.deepEqual(await (await serveHistory(memory())).json(), {});
  assert.equal((await serveHistory(undefined)).status, 503);
});

/** A day with one reading at `time`: floors at full - 10 and full + 10, and an area that must not count. */
const day = (date: string, time: string, full: number): History =>
  ({ [date]: [{ t: ms(`${date}T${time}`), at: 0, rows: { "1st Floor": [0, full - 10, ""], "2nd Floor": [0, full + 10, ""], "TFDL 2nd FLR": [1, 100, ""] } }] });
const TUESDAYS = { ...day("2026-11-24", "14:00", 70), ...day("2026-12-01", "14:10", 20), ...day("2026-12-08", "13:50", 74) };

test("usual: nothing below the minimum of weeks, the middle of them from there", () => {
  const at = new Date(ms(`${DAY}T14:07`)), { "2026-12-08": _, ...two } = TUESDAYS;
  assert.equal(Object.keys(two).length, MIN_WEEKS - 1);
  assert.equal(usual({}, at), null);
  assert.equal(usual(two, at), null);
  assert.deepEqual(usual(TUESDAYS, at), { percent: 70, weeks: 3, from: "2026-11-24", to: "2026-12-08", time: "14:00" }); // not 55: one odd day
  assert.equal(usual({ ...TUESDAYS, ...day("2026-11-17", "14:00", 60) }, at)?.percent, 65); // an even count: between the two middle ones
});

test("usual: other weekdays, other times and today itself do not count", () => {
  const { "2026-12-08": _, ...two } = TUESDAYS, at = new Date(ms(`${DAY}T14:00`));
  for (const more of [day("2026-12-09", "14:00", 50), day("2026-12-08", "14:20", 50), day(DAY, "14:00", 50)]) assert.equal(usual({ ...two, ...more }, at), null);
  assert.equal(usual(TUESDAYS, new Date(ms("2026-12-16T14:00"))), null);
  assert.equal(usual(TUESDAYS, new Date(ms(`${DAY}T18:00`))), null);
});

test("the words: an estimate, with its dates, and a guess in Sources", () => {
  const u = usual(TUESDAYS, new Date(ms(`${DAY}T14:07`)))!;
  assert.match(usualLine(u), /^Floors are usually about 70% full on Tuesdays at 14:00 \(estimate from past readings, Nov\.? 24 to Dec\.? 8\)$/);
  const s = usualSource(u);
  assert.equal(s.kind, "guess");
  assert.match(s.date, /Nov\.? 24, 2026 to Dec\.? 8, 2026/);
});
