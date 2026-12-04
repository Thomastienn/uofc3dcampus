import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, ItemProp, Point, SignProp } from "../../../schema/floorplan";
import type { Place } from "../map/places/places.ts";
import { authoredProps, checkInteriors, fromFrame, toFrame, type AuthoredPlace, type Bounds } from "./authored.ts";

const x = { origin: [0, 0], mpp: 1, rotation: 0 } as never;
const rect = (w: number, d: number): Point[] => [[0, 0], [w, 0], [w, d], [0, d]];
const floor = { id: "X/F01", spaces: [{ id: "s", kind: "room", label: "101", polygon: rect(10, 6) }] } as unknown as Floor;
const place: Place = { id: "atm-x", name: "ATM", kind: "atm", b: "X", floorId: "X/F01", room: "101", x: 5, z: 3, precision: "room" };
const places = new Map([[place.id, place]]);
const models = new Map<string, Bounds>([["atm", { min: [-0.4, 0, -0.3], max: [0.4, 1.8, 0.3] }]]);
const entry = (o: Partial<AuthoredPlace> = {}): AuthoredPlace =>
  ({ id: "atm-x", frame: { origin: [0, 0], rot: 0 }, refs: [{ url: "https://example.org/p.jpg", shows: "the ATM" }], items: [], ...o });

test("the room frame turns like a three.js group's rotation.y, and fromFrame undoes it", () => {
  const f = { origin: [10, 20] as Point, rot: 90 };
  const [wx, wz] = toFrame(f, 1, 0);
  assert.ok(Math.abs(wx - 10) < 1e-9 && Math.abs(wz - 19) < 1e-9, "local +x is world -z at 90 degrees");
  const [lx, lz] = fromFrame(f, toFrame(f, 2.5, -1));
  assert.ok(Math.abs(lx - 2.5) < 1e-9 && Math.abs(lz + 1) < 1e-9);
});

test("checkInteriors names unknown places and models, a place twice, missing refs and bad ref indexes", () => {
  const ok = { a: { area: "a", places: [entry({ items: [{ model: "atm", x: 1, z: 1, refs: [0] }] })] } };
  assert.deepEqual(checkInteriors(ok, places, models), []);
  const bad = checkInteriors({
    a: { area: "a", places: [entry({ items: [{ model: "sofa", x: 1, z: 1 }, { model: "atm", x: 1, z: 1, refs: [3] }] }), entry({ id: "nope" })] },
    b: { area: "b", places: [entry({ refs: [] })] },
  }, places, models);
  for (const s of ["unknown model sofa", "refs index out of range", "nope: no such place", "also in a", "needs refs"]) assert.ok(bad.some((e) => e.includes(s)), s);
});

test("authored items land in world metres with the frame's turn added, and signs keep their colour", () => {
  const e = entry({
    frame: { origin: [2, 0], rot: 90 },
    items: [{ model: "atm", x: -1, z: 1, rot: 180, n: 2, step: 0.9 }],
    signs: [{ text: "ATM", x: -1, z: 1.3, y: 2, w: 1, c: "#003a70" }],
  });
  const { props, warnings } = authoredProps(floor, x, [e], places, models);
  const [it, s] = props as [ItemProp, SignProp];
  assert.deepEqual([it.model, it.x, it.z, it.n, it.step], ["atm", 3, 1, 2, 0.9]);
  assert.equal(it.rot, Math.round(1.5 * Math.PI * 1000) / 1000);
  assert.deepEqual([s.text, s.place, s.c, s.y], ["ATM", "atm", "#003a70", 2]);
  assert.deepEqual(warnings, []);
});

test("an item leaving its room is warned about unless loose; other floors' entries are skipped", () => {
  const out = entry({ items: [{ model: "atm", x: 9.8, z: 3 }] });
  assert.equal(authoredProps(floor, x, [out], places, models).warnings.length, 1);
  assert.deepEqual(authoredProps(floor, x, [{ ...out, items: [{ ...out.items[0], loose: true }] }], places, models).warnings, []);
  assert.deepEqual(authoredProps(floor, x, [{ ...out, floor: "X/F02" }], places, models).props, []);
});

test("an item whose top stays under the plan overlay is warned about", () => {
  const paint = new Map<string, Bounds>([["paint", { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] }]]);
  const flat = (y: number, h: number) => authoredProps(floor, x, [entry({ items: [{ model: "paint", x: 5, z: 3, y, h }] })], places, paint).warnings;
  assert.match(flat(0, 0.1)[0], /hidden under the plan overlay/);
  assert.deepEqual(flat(0.1, 0.04), []);
});
