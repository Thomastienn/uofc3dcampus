import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fields, int } from "./pb.ts";
import { feed } from "./realtime.ts";

// Calgary Transit's three feeds as saved 2026-12-15 01:20 in Calgary (UTC-6;scripts/fetch_transit.py notes the URLs)
const read = (n: string) => new Uint8Array(readFileSync(new URL(`./${n}.fixture.pb`, import.meta.url)));

test("varints, negative int32s, floats and nested bytes", () => {
  // field 1 varint 300; field 2 varint -5 (10 bytes, sign-extended); field 3 fixed32 1.5; field 4 bytes "hi"
  const buf = new Uint8Array([0x08, 0xac, 0x02, 0x10, 0xfb, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x01,
    0x1d, 0x00, 0x00, 0xc0, 0x3f, 0x22, 0x02, 0x68, 0x69]);
  const f = fields(buf);
  assert.deepEqual(f.map((x) => [x.n, x.wire]), [[1, 0], [2, 0], [3, 5], [4, 2]]);
  assert.equal(f[0].v, 300);
  assert.equal(int(f[1]), -5);
  assert.equal(new DataView(f[2].bytes!.buffer, f[2].bytes!.byteOffset).getFloat32(0, true), 1.5);
  assert.equal(new TextDecoder().decode(f[3].bytes), "hi");
});

test("a truncated buffer throws instead of reading garbage", () => {
  assert.throws(() => fields(new Uint8Array([0x22, 0x05, 0x68])), /truncated/);
  assert.throws(() => fields(new Uint8Array([0x08, 0xff])), /truncated/);
});

test("vehicle positions: trip id, lat/lon and vehicle id, no bearing or time", () => {
  const m = feed(read("vehicles"));
  assert.equal(m.header.gtfs_realtime_version, "0.1");
  assert.equal(m.header.timestamp, 1797319207);
  assert.equal(m.entity.length, 57);
  const v = m.entity[0].vehicle!;
  assert.equal(v.trip?.trip_id, "75670305");
  assert.equal(v.vehicle?.id, "8618");
  assert.ok(Math.abs(v.position!.latitude - 51.07646) < 1e-4 && Math.abs(v.position!.longitude + 113.9409) < 1e-4);
  assert.equal(v.position!.bearing, undefined);
  assert.equal(v.timestamp, undefined);
});

test("trip updates: route id and per-stop predicted times", () => {
  const m = feed(read("trips"));
  assert.equal(m.entity.length, 80);
  const u = m.entity[0].trip_update!;
  assert.deepEqual(u.trip, { trip_id: "75670305", schedule_relationship: 0, route_id: "48" });
  assert.equal(u.stop_time_update.length, 15);
  assert.deepEqual(u.stop_time_update[0], { stop_sequence: 21, arrival: { time: 1797319088 }, departure: { time: 1797319200 }, stop_id: "6702", schedule_relationship: 0 });
  // the CTrain lines run in this feed (not in the vehicle positions)
  assert.ok(m.entity.some((e) => e.trip_update!.trip?.route_id === "201"));
});

test("alerts: periods, informed stops and routes, HTML text", () => {
  const m = feed(read("alerts"));
  assert.equal(m.entity.length, 17);
  const a = m.entity[0].alert!;
  assert.deepEqual(a.active_period, [{ start: 1767268800, end: 1798750800 }]);
  assert.deepEqual(a.informed_entity, [{ agency_id: "Calgary Transit", route_id: "5", stop_id: "5941" }]);
  assert.match(a.description_text![0].text, /data-effect="STOP_MOVED"/);
  assert.ok(m.entity.some((e) => /ACCESSIBILITY_ISSUE/.test(e.alert!.description_text?.[0]?.text ?? "")));
});
