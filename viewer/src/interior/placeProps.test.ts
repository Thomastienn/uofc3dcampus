import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, Prop } from "../../../schema/floorplan";
import { inside } from "../geometry.ts";
import type { Place } from "../map/places/places.ts";
import { nearestWall, placeProps } from "./placeProps.ts";

const x = { origin: [0, 0], mpp: 1, rotation: 0 } as never;
const square = (w: number, d: number): [number, number][] => [[0, 0], [w, 0], [w, d], [0, d]];
const floor = (poly: [number, number][], kind = "room") => ({ id: "X/F01", spaces: [{ id: "s", kind, polygon: poly, centroid: [0, 0] }] }) as unknown as Floor;
const place = (name: string, kind: Place["kind"], at: [number, number]): Place =>
  ({ name, kind, b: "X", floorId: "X/F01", room: null, x: at[0], z: at[1], precision: "point" });
const models = (p: Prop[]) => p.flatMap((q) => (q.kind === "item" ? [q.model] : []));
const items = (p: Prop[]) => p.filter((q) => q.kind === "item");

test("a food stall gets a counter, kitchen and name board inside its room", () => {
  const poly = square(6, 6), out = placeProps(floor(poly), x, null, [place("Carl's Jr.", "food", [3, 3])]);
  for (const m of ["counter", "kitchen", "register", "fascia"]) assert.ok(models(out).includes(m), m);
  assert.deepEqual(out.flatMap((p) => (p.kind === "sign" ? [p.text] : [])), ["Carl's Jr."]);
  for (const p of items(out)) assert.ok(inside([p.x, p.z], poly), p.model);
});

test("a gym place only gets its name board: recProps.ts fits out the room", () => {
  const out = placeProps(floor(square(30, 20)), x, null, [place("Gold Gym", "gym", [5, 5])]);
  assert.deepEqual(models(out), ["fascia"]);
  assert.deepEqual(out.flatMap((p) => (p.kind === "sign" ? [p.text] : [])), ["Gold Gym"]);
});

test("study and lounge places get no hanging name board, in a room or not: the map label names them", () => {
  const p = place("Study area (ST 138)", "service", [3, 3]);
  assert.deepEqual(placeProps(floor(square(6, 6)), x, null, [p]), []);
  assert.deepEqual(placeProps(floor(square(6, 6), "corridor"), x, null, [p]), []);
});

test("machines at one spot stand apart against the wall", () => {
  const out = placeProps(floor(square(20, 4), "corridor"), x, null, [place("TD ATM", "atm", [10, 0.5]), place("RBC ATM", "atm", [10, 0.5])]);
  const [a, b] = items(out).filter((p) => p.model === "atm_bank");
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 0.9);
  assert.equal(a.z, 0.35);
});

test("a place with no known floor or spot gets nothing", () => {
  const p = place("Tim Hortons", "cafe", [3, 3]);
  assert.deepEqual(placeProps(floor(square(6, 6)), x, null, [{ ...p, precision: "building" }, { ...p, floorId: null }]), []);
});

test("nearestWall faces into the polygon", () => {
  const w = nearestWall([5, 1], [square(10, 10)])!;
  assert.deepEqual([w.q, w.nz], [[5, 0], 1]);
});

test("support offices get a map label only", () => {
  const names = ["Women's Resource Centre", "Sexual and Gender-Based Violence Support", "Office of Equity, Diversity and Inclusion"];
  assert.deepEqual(placeProps(floor(square(6, 6)), x, null, names.map((n) => place(n, "service", [3, 3]))), []);
});
