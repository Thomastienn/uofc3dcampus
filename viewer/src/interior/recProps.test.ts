import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { BuildingFile, Floor, Prop } from "../../../schema/floorplan";
import { inside } from "../geometry.ts";
import { REC, REC_SIZE, recProps, type Spot } from "./recProps.ts";

const x = { origin: [0, 0], mpp: 1, rotation: 0 } as never;
const square = (w: number, d: number): [number, number][] => [[0, 0], [w, 0], [w, d], [0, d]];
const floor = (poly: [number, number][]) => ({ id: "X/F01", spaces: [{ id: "s", label: "1", kind: "room", polygon: poly }] }) as unknown as Floor;
const run = (w: number, d: number, what: object) => recProps(floor(square(w, d)), x, null, [{ floor: "X/F01", room: "1", ...what } as Spot]);
const items = (p: Prop[]) => p.filter((q) => q.kind === "item");

test("equipment zones fill a small room without overlapping, models taking turns", () => {
  const out = items(run(9.8, 6.4, { fill: ["rec_free", "rec_machines"] }));
  assert.equal(out.length, 4);
  assert.equal(new Set(out.map((p) => p.model)).size, 2);
  for (const p of out) {
    assert.ok(inside([p.x, p.z], square(9.8, 6.4)));
    for (const q of out) if (q !== p) assert.ok(Math.abs(p.x - q.x) >= 2.6 || Math.abs(p.z - q.z) >= 2.6);
  }
});

test("a venue lies along the room's long axis and is left out where it does not fit", () => {
  const [court] = items(run(10, 7, { model: "rec_squash" }));
  assert.ok(Math.abs(Math.abs(Math.sin(court.rot)) - 1) < 0.01);
  assert.deepEqual(run(5, 5, { model: "rec_squash" }), []);
});

test("wall modules stand side by side along the long wall", () => {
  const out = items(run(5, 16, { wall: "rec_mirror" }));
  assert.equal(out.length, 7);
  assert.equal(new Set(out.map((p) => p.x)).size, 1);
});

// the committed plans: a re-parsed plan or re-fitted layout must not drop a facility silently
const DATA = new URL("../../../data/", import.meta.url).pathname;
test("every facility in the table is placed on the real plans", { skip: !existsSync(DATA + "layout.json") }, () => {
  const layout = JSON.parse(readFileSync(DATA + "layout.json", "utf8")).buildings;
  const placed = new Map<string, number>();
  for (const spot of REC) {
    const [b] = spot.floor.split("/"), d: BuildingFile = JSON.parse(readFileSync(`${DATA}${b}.json`, "utf8"));
    const f = d.floors.find((f) => f.id === spot.floor)!, g = JSON.parse(readFileSync(`${DATA}graph/${b}.json`, "utf8"));
    const out = recProps(f, layout[b].floors[spot.floor], g, [spot]);
    assert.ok(out.length, `${spot.floor} ${spot.room} got nothing`);
    for (const p of items(out)) assert.ok(REC_SIZE[p.model], p.model), placed.set(p.model, (placed.get(p.model) ?? 0) + 1);
  }
  assert.equal(placed.get("rec_squash"), 7);
  assert.equal(placed.get("rec_racquet"), 3);
  assert.ok(placed.get("rec_func")! >= 6, "Gold alcove and track end");
});
