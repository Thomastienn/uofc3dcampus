import assert from "node:assert/strict";
import { test } from "node:test";
import { handle } from "../booking/worker.ts";
import birdCalgary from "./fixtures/bird-calgary-free-bike-status.json" with { type: "json" };
import birdTelAviv from "./fixtures/bird-telaviv-free-bike-status.json" with { type: "json" };
import birdTypes from "./fixtures/bird-vehicle-types.json" with { type: "json" };
import limeBikes from "./fixtures/lime-calgary-free-bike-status.json" with { type: "json" };
import limeTypes from "./fixtures/lime-vehicle-types.json" with { type: "json" };
import { FEEDS, LOST_S, STALE_S } from "./feeds.ts";
import { fetchScooters, metres, onCampus, readBikes, readTypes } from "./read.ts";

const [lime, bird] = FEEDS;
/** The Lime fixture is the feed as read at its last_updated; a few seconds later. */
const AT = (limeBikes.last_updated + 30) * 1000;
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const limeKinds = readTypes(limeTypes), birdKinds = readTypes(birdTypes);

test("campus filter: a point inside the radius, one outside", () => {
  assert.ok(Math.abs(metres([51, -114], [51.001, -114]) - 111.2) < 0.5);
  assert.ok(onCampus(51.0776, -114.13));
  assert.ok(onCampus(51.0776 + 0.0085, -114.13)); // about 945 m north
  assert.ok(!onCampus(51.0776 + 0.0095, -114.13)); // about 1056 m north
});

test("vehicle types: scooters and electric bikes only", () => {
  assert.deepEqual([...limeKinds], [["1", "scooter"], ["2", "scooter"], ["3", "e-bike"], ["4", null]]);
  assert.deepEqual([...birdKinds.values()], ["scooter", "e-bike"]);
});

test("Lime: the vehicles near campus, by kind, with no id", () => {
  const { state, vehicles } = readBikes(lime, limeBikes, limeKinds, AT);
  assert.deepEqual(state, { op: "lime", name: "Lime", site: lime.site, state: "ok", updated: limeBikes.last_updated, count: 4 });
  assert.deepEqual(vehicles.map((v) => v.kind).sort(), ["e-bike", "e-bike", "scooter", "scooter"]);
  assert.deepEqual(Object.keys(vehicles[0]).sort(), ["kind", "lat", "lon", "op", "range", "reported"]);
  assert.equal(vehicles[0].reported, 1797319201);
  assert.ok(vehicles.every((v) => v.range !== null && onCampus(v.lat, v.lon)));
});

test("a reserved or a disabled vehicle is not shown", () => {
  const j = clone(limeBikes);
  j.data.bikes[0].is_reserved = true;
  j.data.bikes[1].is_disabled = true;
  delete (j.data.bikes[2] as Record<string, unknown>).is_disabled; // a feed that does not say is not trusted
  assert.equal(readBikes(lime, j, limeKinds, AT).vehicles.length, 1);
});

test("a feed older than five minutes is dropped, and says so", () => {
  const fresh = readBikes(lime, limeBikes, limeKinds, (limeBikes.last_updated + STALE_S) * 1000);
  assert.equal(fresh.state.state, "ok");
  const stale = readBikes(lime, limeBikes, limeKinds, (limeBikes.last_updated + STALE_S + 1) * 1000);
  assert.deepEqual([stale.state.state, stale.state.updated, stale.state.count, stale.vehicles.length], ["stale", limeBikes.last_updated, 0, 0]);
  assert.equal(readBikes(lime, limeBikes, limeKinds, (limeBikes.last_updated - 120) * 1000).state.state, "stale"); // from the future
});

test("a list of vehicles with no time is dropped; an empty one with no time is none listed", () => {
  const { last_updated: _, ...noTime } = limeBikes;
  assert.equal(readBikes(lime, noTime, limeKinds, AT).state.state, "stale");
  const empty = readBikes(bird, birdCalgary, birdKinds, AT);
  assert.deepEqual(empty.state, { op: "bird", name: "Bird", site: bird.site, state: "ok", updated: null, count: 0 });
});

test("a feed that is not GBFS is down", () => {
  for (const j of [null, {}, { data: { bikes: "x" } }]) assert.equal(readBikes(lime, j, limeKinds, AT).state.state, "down");
});

test("Bird: types by id, a reserved scooter and one long unheard of are not shown", () => {
  const tel: [number, number] = [32.06, 34.78];
  const at = (birdTelAviv.last_updated + 10) * 1000;
  const all = readBikes(bird, birdTelAviv, birdKinds, at, tel, 5000);
  assert.deepEqual([all.state.count, all.vehicles.map((v) => v.kind)], [3, ["scooter", "scooter", "scooter"]]);
  const j = clone(birdTelAviv);
  j.data.bikes[1].last_reported = birdTelAviv.last_updated - LOST_S - 1;
  assert.equal(readBikes(bird, j, birdKinds, at, tel, 5000).vehicles.length, 2);
  assert.equal(readBikes(bird, birdTelAviv, birdKinds, at).vehicles.length, 0); // none of them is in Calgary
});

test("without vehicle_types, Lime's own kind on each vehicle is used; Bird's nearby vehicles make it down, not none listed", () => {
  assert.equal(readBikes(lime, limeBikes, null, AT).vehicles.length, 4);
  const tel: [number, number] = [32.06, 34.78], at = (birdTelAviv.last_updated + 10) * 1000;
  for (const kinds of [null, new Map([["another type", "scooter" as const]])]) {
    const { state, vehicles } = readBikes(bird, birdTelAviv, kinds, at, tel, 5000);
    assert.deepEqual([state.state, state.count, vehicles.length], ["down", 0, 0]);
  }
  assert.equal(readBikes(bird, birdTelAviv, null, at).state.state, "ok"); // none of them is in Calgary, whatever their kind
});

test("a type the map leaves out (a pedal bike) is none listed, not down", () => {
  const { state } = readBikes(lime, limeBikes, new Map([...limeKinds.keys()].map((id) => [id, null])), AT);
  assert.deepEqual([state.state, state.count], ["ok", 0]);
});

/** The feeds as a fetcher: path -> JSON, or a failure. */
const feeds = (answers: Record<string, unknown>) => (async (url: string) => {
  const a = answers[url];
  if (a === undefined) return new Response("", { status: 503 });
  return Response.json(a);
}) as typeof fetch;

test("fetchScooters: a feed that does not answer is down, the other still shows", async () => {
  const out = await fetchScooters(feeds({ [lime.bikes]: limeBikes, [lime.types]: limeTypes }), AT);
  assert.deepEqual(out.feeds.map((f) => [f.op, f.state, f.count]), [["lime", "ok", 4], ["bird", "down", 0]]);
  assert.equal(out.vehicles.length, 4);
});

test("GET /api/scooters: no vehicle id, the Worker's clock, never kept by the browser", async () => {
  const r = await handle(new Request("https://campus.example/api/scooters"), feeds({ [lime.bikes]: limeBikes, [lime.types]: limeTypes, [bird.bikes]: birdCalgary, [bird.types]: birdTypes }));
  const text = await r.text(), body = JSON.parse(text);
  assert.equal(r.headers.get("Cache-Control"), "no-store");
  assert.ok(Math.abs(body.now - Date.now()) < 5000);
  assert.deepEqual(body.feeds.map((f: { op: string }) => f.op), ["lime", "bird"]);
  assert.ok(!text.includes("bike_id") && !/[0-9a-f]{8}-[0-9a-f]{4}-/.test(text));
});
