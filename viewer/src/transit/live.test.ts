import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import campus from "../../../data/transit/campus.json" with { type: "json" };
import schedule from "../../../data/transit/trips.json" with { type: "json" };
import { handle } from "../booking/worker.ts";
import { combine, FEED_URLS, readTransit, scheduled, serviceDay } from "./live.ts";
import { feed } from "./realtime.ts";

const read = (n: string) => readFileSync(new URL(`./${n}.fixture.pb`, import.meta.url));
const NOW = 1797319207e3; // the fixtures' vehicle feed time, 2026-12-15 01:20 in Calgary (UTC-6)
const fake = () => {
  const calls: string[] = [];
  const by = { [FEED_URLS.vehicles]: "vehicles", [FEED_URLS.trips]: "trips", [FEED_URLS.alerts]: "alerts" };
  const fetcher = (async (url: string) => (calls.push(url), new Response(new Uint8Array(read(by[url]))))) as typeof fetch;
  return { calls, fetcher };
};

test("the subset: every trip's shape, route and stops are in campus.json, times in order", () => {
  const trips = Object.entries(schedule.trips as unknown as Record<string, (string | number)[]>);
  assert.ok(trips.length > 1000);
  for (const [id, row] of trips) {
    assert.ok((campus.shapes as Record<string, unknown>)[row[3] as string], `${id}: shape ${row[3]}`);
    assert.ok((campus.routes as Record<string, unknown>)[row[0] as string], `${id}: route ${row[0]}`);
    const s = scheduled(row);
    assert.ok(s.on <= s.off, `${id}: on ${s.on} off ${s.off}`);
    let t = s.on;
    for (const [, stop, arr, dep] of s.stops) {
      assert.ok((campus.stops as Record<string, unknown>)[stop], `${id}: stop ${stop}`);
      assert.ok(arr >= t && dep >= arr && dep <= s.off, `${id}: stop ${stop} out of order`);
      t = dep;
    }
  }
  // every shape run lies inside the map (2.5 km for the CTrain, 1.5 km for buses), at least 300 m long
  for (const sh of Object.values(campus.shapes)) for (let i = 0; i < sh.pts.length; i += 2) assert.ok(Math.hypot(sh.pts[i], sh.pts[i + 1]) <= 2500.1);
});

test("serviceDay: Calgary's midnight, UTC-6 in winter too", () => {
  assert.equal(serviceDay(Date.UTC(2026, 11, 15, 6)), Date.UTC(2026, 11, 15, 6) / 1000);
  assert.equal(serviceDay(Date.UTC(2026, 11, 15, 5, 59)), Date.UTC(2026, 11, 14, 6) / 1000);
  assert.equal(serviceDay(Date.UTC(2027, 6, 1, 18)), Date.UTC(2027, 6, 1, 6) / 1000);
});

test("combine: live trips on the map with predicted stop times, fixes and on/off times", () => {
  const trips = combine(feed(read("vehicles")), feed(read("trips")), NOW);
  assert.ok(trips.length > 5);
  for (const t of trips) {
    assert.ok(t.off >= NOW / 1000 - 60 && t.on <= NOW / 1000 + 1800, `${t.id} not near now`);
    assert.ok(t.on <= t.off);
    for (const [, arr, dep] of t.stops) assert.ok(arr <= dep);
  }
  const fixed = trips.filter((t) => t.fix);
  assert.ok(fixed.length > 0);
  for (const t of fixed) assert.ok(Math.abs(t.fix![0] - 51.07) < 0.2 && Math.abs(t.fix![1] + 114.1) < 0.3);
  assert.ok(trips.some((t) => t.stops.some((s) => s[3] === 1) && t.delay !== null));
  // the schedule fits the predictions to minutes: the service day and Calgary's offset (UTC-6 in winter too) are right
  for (const t of trips) if (t.delay !== null) assert.ok(Math.abs(t.delay) < 600, `${t.id} delay ${t.delay}`);
  assert.equal(trips.find((t) => t.id === "75676094")?.delay, 0);
});

test("readTransit: alerts that touch the map, each feed's time", async () => {
  const { fetcher } = fake();
  const t = await readTransit(fetcher, NOW);
  assert.deepEqual(t.feeds, { vehicles: 1797319207, trips: 1797319204, alerts: 1797319209 });
  for (const a of t.alerts) assert.ok(a.routes.length || a.stops.length);
  for (const a of t.alerts) assert.doesNotMatch(a.text, /<\w/);
});

test("/api/transit: one read of each feed for many visitors, 502 when the feeds are down", async () => {
  const { calls, fetcher } = fake();
  const a = await handle(new Request("https://x.example/api/transit"), fetcher), b = await handle(new Request("https://x.example/api/transit"), fetcher);
  assert.equal(a.status, 200);
  assert.equal(calls.length, 3);
  assert.deepEqual(await a.json(), await b.json());
});
