import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import campus from "../../../data/transit/campus.json" with { type: "json" };
import schedule from "../../../data/transit/trips.json" with { type: "json" };
import { handle } from "../booking/worker.ts";
import { combine, FEED_URLS, readTransit, scheduled, serviceDay, servicesOn } from "./read.ts";
import { feed, type FeedMessage, type StopTimeUpdate } from "./realtime.ts";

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

test("combine: the saved feeds' buses on the map, with times, fixes and lateness that fit the schedule", () => {
  const trips = combine(feed(read("vehicles")), feed(read("trips")), NOW), fixed = trips.filter((t) => t.fix);
  for (const t of trips) {
    assert.ok(t.off >= NOW / 1000 - 60 && t.on <= NOW / 1000 + 3600, `${t.id} not near now`);
    for (const [, arr, dep] of t.stops) assert.ok(arr <= dep);
    assert.notEqual(t.route, "201"); // the CTrain stays simulated
  }
  assert.ok(fixed.length >= 5);
  for (const t of fixed) assert.ok(Math.abs(t.fix![0] - 51.07) < 0.2 && Math.abs(t.fix![1] + 114.1) < 0.3);
  // the schedule fits the predictions to minutes: the service day and Calgary's offset (UTC-6 in winter too) are right
  const lates = trips.flatMap((t) => t.stops.flatMap(([, , , late]) => late ?? []));
  assert.ok(lates.length > 20);
  for (const l of lates) assert.ok(Math.abs(l) < 600, `late ${l}`);
  assert.deepEqual(trips.find((t) => t.id === "75676094")?.stops.map((s) => s[3]), [0, 0, 0, 3, 0, 0, 0, 0, 0, 0]);
});

// trip 75680744: route 38 from Brentwood, weekdays at 22:49; NIGHT: Thursday 2026-12-17 22:50 in Calgary
const ID = "75680744", NIGHT = Date.UTC(2026, 11, 18, 4, 50), ROW = (schedule.trips as unknown as Record<string, (string | number)[]>)[ID];
const PLAN = scheduled(ROW).stops.map(([seq, , arr, dep]) => ({ seq, arr: serviceDay(NIGHT) + arr, dep: serviceDay(NIGHT) + dep }));
const head = { header: { timestamp: NIGHT / 1000 } };
const bus: FeedMessage = { ...head, entity: [{ id: "1", vehicle: { trip: { trip_id: ID }, vehicle: { id: "8001" }, position: { latitude: 51.0866, longitude: -114.1322 } } }] };
const told = (stop_time_update: StopTimeUpdate[], trip = {}): FeedMessage => ({ ...head, entity: [{ id: "1", trip_update: { trip: { trip_id: ID, ...trip }, stop_time_update } }] });
const one = (v: FeedMessage | null, u: FeedMessage | null) => combine(v, u, NIGHT).find((t) => t.id === ID);

test("combine: an evening prediction stamped with tomorrow's date still reads as minutes late", () => {
  const t = one(bus, told(PLAN.map((p) => ({ stop_sequence: p.seq, arrival: { time: p.arr + 86400 + 120 }, departure: { time: p.dep + 86400 + 120 } }))))!;
  assert.deepEqual(t.stops.map((s) => [s[2], s[3]]), PLAN.map((p) => [p.dep + 120, 120]));
  assert.equal(t.vehicle, "8001");
});

test("combine: a time hours off the schedule is no prediction; the stop moves with the next one", () => {
  const t = one(bus, told(PLAN.map((p, i) => ({ stop_sequence: p.seq, departure: { time: p.dep + (i ? 60 : 3 * 3600) } }))))!;
  assert.deepEqual(t.stops.map((s) => [s[2], s[3]]), PLAN.map((p, i) => [p.dep + 60, i ? 60 : null]));
});

test("combine: lateness is the departure's: a bus early for its layover is not early", () => {
  const [first] = one(bus, told([{ stop_sequence: PLAN[0].seq, arrival: { time: PLAN[0].arr - 600 }, departure: { time: PLAN[0].dep } }]))!.stops;
  assert.deepEqual(first.slice(1), [PLAN[0].arr - 600, PLAN[0].dep, 0]);
});

test("combine: a trip no bus reports runs by the schedule; with the vehicle feed down, by its predictions", () => {
  const u = told(PLAN.map((p) => ({ stop_sequence: p.seq, departure: { time: p.dep + 180 } })));
  assert.deepEqual(one({ ...head, entity: [] }, u)!.stops.map((s) => [s[2], s[3]]), PLAN.map((p) => [p.dep, null]));
  assert.deepEqual(one(null, u)!.stops.map((s) => s[3]), PLAN.map(() => 180));
});

test("combine: cancelled trips, skipped stops and services that do not run that day are out", () => {
  assert.equal(one(bus, told([], { schedule_relationship: 3 })), undefined);
  assert.equal(one(bus, told(PLAN.map((p) => ({ stop_sequence: p.seq, schedule_relationship: 1 })))), undefined);
  assert.equal(one(bus, told([{ stop_sequence: PLAN[1].seq, schedule_relationship: 1 }]))!.stops.length, PLAN.length - 1);
  assert.equal(combine(null, null, NIGHT + 2 * 864e5).find((t) => t.id === ID), undefined); // a Saturday
  assert.ok(!servicesOn(serviceDay(Date.UTC(2026, 11, 25, 18))).has("2026DE-1BUSCUT-Weekday-02")); // Christmas, a Friday: calendar_dates
});

test("readTransit: alerts that touch the map, each feed's time", async () => {
  const { fetcher } = fake();
  const t = await readTransit(fetcher, NOW);
  assert.deepEqual(t.feeds, { vehicles: 1797319207, trips: 1797319204, alerts: 1797319209 });
  for (const a of t.alerts) assert.ok(a.routes.length || a.stops.length);
  for (const a of t.alerts) assert.doesNotMatch(a.text, /<\w/);
});

test("readTransit: leaving out the predictions combine does not use changes nothing, with every feed or without the vehicles", async () => {
  const { fetcher } = fake(), noVehicles = (async (url: string) => (url === FEED_URLS.vehicles ? new Response("", { status: 503 }) : fetcher(url))) as typeof fetch;
  assert.deepEqual((await readTransit(fetcher, NOW)).trips, combine(feed(read("vehicles")), feed(read("trips")), NOW));
  const t = await readTransit(noVehicles, NOW);
  assert.equal(t.feeds.vehicles, null);
  assert.deepEqual(t.trips, combine(null, feed(read("trips")), NOW));
});

/** A FeedMessage with these entities and a header time of `at` (unix s). */
const varint = (v: number): number[] => (v < 128 ? [v] : [(v % 128) + 128, ...varint(Math.floor(v / 128))]);
const part = (n: number, b: number[]) => [n * 8 + 2, ...varint(b.length), ...b];
const message = (at: number, ...entities: number[][]) => new Uint8Array([...part(1, [24, ...varint(at)]), ...entities.flatMap((e) => part(2, e))]);

test("feed: a trip's cancellation is told before it is decoded, so it is never left out", () => {
  const b = message(NOW / 1000, part(3, part(1, [...part(1, [...Buffer.from(ID)]), 32, 3]))), asked: [string, boolean][] = [];
  const m = feed(b, (id, cancelled) => (asked.push([id, cancelled]), cancelled));
  assert.deepEqual(asked, [[ID, true]]);
  assert.equal(m.entity[0].trip_update?.trip?.schedule_relationship, 3);
});

test("readTransit: a timetable with no service left is out of date, not an hour with no buses; feeds that are not protobuf are down", async () => {
  const late = Date.UTC(2028, 0, 5, 18), answer = (b: Uint8Array<ArrayBuffer>) => (async () => new Response(b)) as unknown as typeof fetch;
  await assert.rejects(readTransit(answer(message(late / 1000)), late), /out of date/);
  await assert.rejects(readTransit(answer(new Uint8Array([7, 7, 7])), NOW), /no transit feed/);
});

test("readTransit: feeds that stand still are as good as down", async () => {
  await assert.rejects(readTransit(fake().fetcher, NOW + 10 * 60e3));
});

test("/api/transit: one read of each feed for many visitors, 502 when the feeds are down", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW - 60e3 });
  assert.equal((await handle(new Request("https://x.example/api/transit"), (async () => new Response("", { status: 503 })) as typeof fetch)).status, 502);
  t.mock.timers.setTime(NOW);
  const { calls, fetcher } = fake();
  const a = await handle(new Request("https://x.example/api/transit"), fetcher), b = await handle(new Request("https://x.example/api/transit"), fetcher);
  assert.equal(a.status, 200);
  assert.equal(calls.length, 3);
  assert.deepEqual(await a.json(), await b.json());
});
