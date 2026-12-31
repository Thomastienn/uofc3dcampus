import assert from "node:assert/strict";
import { test } from "node:test";
import type { PoiRef } from "../../../ui/store.ts";
import { hoursSay, iconSays, rowLine } from "./rowLine.ts";

const at = new Date("2027-01-13T19:00:00Z"), hour = (h: number) => new Date(at.getTime() + h * 3600e3);
const poi = (kind: PoiRef["kind"], sub: string, more: Partial<PoiRef> = {}): PoiRef => ({ kind, name: "x", sub, x: 0, z: 0, placeId: "p", ...more });
const text = (...a: Parameters<typeof rowLine>) => { const { sub, hours } = rowLine(...a); return [sub, hours?.say].filter(Boolean).join(" · "); };

test("open is quiet and says whose hours they are; closing soon and closed have a colour", () => {
  assert.deepEqual(hoursSay({ state: "open", until: hour(7) }, at), { say: "until 20:00" });
  assert.deepEqual(hoursSay({ state: "open", until: hour(7), building: true }, at), { say: "building until 20:00" });
  assert.deepEqual(hoursSay({ state: "open", until: null, building: true }, at), { say: "building open" });
  assert.deepEqual(hoursSay({ state: "open", until: hour(0.5), building: true }, at), { say: "building closes in 30 min", tone: "yellow" });
  assert.deepEqual(hoursSay({ state: "closed", until: hour(18) }, at), { say: "closed, opens Thu 07:00", tone: "red" });
  assert.equal(hoursSay({ state: "unknown", until: null }, at), null);
});

test("a place's line is where it is and its hours; closed goes before where, if only one fits", () => {
  const cafe = poi("cafe", "Café · MSC floor 01, room 120 · 168 m"), open = { state: "open", until: hour(7), building: true } as const, shut = { ...open, state: "closed" } as const;
  assert.equal(text(cafe, { open, at }), "MSC floor 01 · building until 20:00");
  assert.equal(text(cafe, { open: shut, at }), "Building closed, opens 20:00");
  assert.equal(text(cafe), "MSC floor 01");
  assert.equal(text(cafe, { first: "For “late lunch”" }), "For “late lunch” · MSC floor 01");
  assert.equal(text(poi("cafe", "Café · Foothills campus · HSC floor 01"), { open, at }), "HSC, Foothills campus");
  const washroom = (note: string) => ({ b: "SB", bName: "Science B", f: "SB/F01", level: "01", room: "103W", note });
  assert.equal(text(washroom("Women's washroom"), { open, at }), "Women's washroom · building until 20:00");
  assert.equal(text(washroom("Washroom · gender not listed"), { open, at }), "Washroom, gender not listed · Floor 01");
});

test("what a line leaves out of a place's sub, and what it keeps", () => {
  assert.equal(text(poi("microwave", "Microwave · MSC · floor and exact spot not known · 126 m", { within: "MSC" })), "MSC, floor not known");
  assert.equal(text(poi("study", "Study spot · Chairs · 82 seats · TFDL floor 02, room 260")), "TFDL floor 02 · 82 seats");
  assert.equal(text(poi("study", "Study spot · Chairs · 82 seats · TFDL floor 02, room 260"), { inside: true }), "Floor 02 · 82 seats");
  assert.equal(text(poi("service", "Post box · MSC floor 02")), "Post box · MSC floor 02");
  assert.equal(text(poi("water", "Drinking water · ICT floor 01 (floor not confirmed)", { placeId: undefined })), "ICT floor 01 (floor not confirmed)");
  assert.equal(text(poi("lot", "Parking · Hourly, Annual permit · 90 m", { placeId: undefined })), "Hourly, Annual permit");
  assert.equal(text(poi("stop", "Bus stop 5408 · Routes 9, 20", { placeId: undefined })), "Bus stop 5408 · Routes 9, 20");
  assert.equal(text(poi("art", "Public art", { placeId: undefined })), "Public art");
  assert.equal(text(poi("art", "Public art", { placeId: undefined }), { listed: true }), "");
  assert.equal(text({ b: "MS", bName: "Mathematical Sciences", f: "MS/F02", level: "02", room: "211", note: "Classroom · 50 seats · 275 m" }), "Classroom, 50 seats · Floor 02");
  assert.equal(text({ b: "MS", bName: "Mathematical Sciences", f: "MS/F02", level: "02", room: "211Y" }), "Mathematical Sciences · Floor 02");
});

test("a kind the line leaves out is there for a screen reader", () => {
  assert.equal(iconSays(poi("microwave", "Microwave · MSC floor 02 · 126 m")), "Microwave");
  assert.equal(iconSays(poi("service", "Post box · MSC floor 02")), undefined, "the line says it");
  assert.equal(iconSays({ b: "MS", bName: "Mathematical Sciences", f: "MS/F02", level: "02", room: "211" }), undefined);
});
