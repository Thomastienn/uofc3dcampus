import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, NavGraph, Point, Prop } from "../../../schema/floorplan";
import { inside } from "../geometry.ts";
import type { Place } from "../map/places.ts";
import { CAP, gap, roomProps, SIZE } from "./roomProps.ts";

const x = { origin: [0, 0], mpp: 1 } as never;
const rect = (w: number, d: number, x0 = 0, z0 = 0): Point[] => [[x0, z0], [x0 + w, z0], [x0 + w, z0 + d], [x0, z0 + d]];
const floor = (poly: Point[], kind = "room") => ({ id: "X/F01", spaces: [{ id: "s", kind, polygon: poly }] }) as unknown as Floor;
/** A room whose node sits at `centre`, walked into through the door at `door`. */
const graph = (door: Point, centre: Point): NavGraph => ({
  nodes: [{ id: "s", floorId: "X/F01", point: centre, kind: "room" }, { id: "d", floorId: "X/F01", point: door, kind: "door", rot: 0 }],
  edges: [{ from: "s", to: "d", kind: "walk", meters: 1, accessible: true }],
}) as unknown as NavGraph;

/** One footprint per instance, rows expanded as interior/propMeshes.ts draws them. */
const fixtures = (props: Prop[]) => props.flatMap((p) => {
  if (p.kind !== "item") return [];
  const [w, d] = SIZE[p.model as keyof typeof SIZE], n = p.n ?? 1;
  return Array.from({ length: n }, (_, i) => {
    const o = (i - (n - 1) / 2) * (p.step ?? 0);
    return { model: p.model, x: p.x + Math.cos(p.rot) * o, z: p.z - Math.sin(p.rot) * o, ux: Math.sin(p.rot), uz: Math.cos(p.rot), hw: w / 2, hd: d / 2 };
  });
});
const count = (f: ReturnType<typeof fixtures>, model: string) => f.filter((p) => p.model === model).length;

/** Every footprint inside the room, apart from the others, clear of the door and the walking line to it. */
function sound(f: ReturnType<typeof fixtures>, poly: Point[], door: Point, centre: Point) {
  for (const p of f) {
    for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const hx = s * (p.hw - 0.02), hz = t * (p.hd - 0.02);
      assert.ok(inside([p.x + hx * p.uz + hz * p.ux, p.z - hx * p.ux + hz * p.uz], poly), `${p.model} in the room`);
    }
    assert.ok(gap(door, p) >= 0.9, `${p.model} off the door`);
    for (let k = 0; k <= 1; k += 0.05) assert.ok(gap([door[0] + k * (centre[0] - door[0]), door[1] + k * (centre[1] - door[1])], p) >= 0.25, `${p.model} off the route`);
    for (const q of f) if (q !== p) assert.ok(gap([q.x, q.z], p) > 0.2, `${p.model} apart from ${q.model}`);
  }
}

test("a washroom gets a row of cubicles and basins that leave its door and walking line free", () => {
  const poly = rect(6, 5), door: Point = [3, 0], centre: Point = [3, 2.5];
  const out = roomProps(floor(poly, "washroom"), x, graph(door, centre), [], []), f = fixtures(out);
  assert.ok(count(f, "stall") >= 3 && count(f, "stall") <= CAP.stall);
  assert.ok(count(f, "basin") >= 1 && count(f, "basin") <= CAP.basin);
  assert.ok(out.some((p) => p.kind === "item" && p.n! > 1), "neighbours share one prop");
  sound(f, poly, door, centre);
});

test("a rotated washroom is laid out the same way", () => {
  const turn = ([a, b]: Point): Point => [0.8 * a - 0.6 * b, 0.6 * a + 0.8 * b];
  const poly = rect(6, 5).map(turn), door = turn([3, 0]), centre = turn([3, 2.5]);
  const f = fixtures(roomProps(floor(poly, "washroom"), x, graph(door, centre), [], []));
  assert.ok(count(f, "stall") >= 3);
  sound(f, poly, door, centre);
});

test("a washroom that may be a single or accessible room gets no cubicles", () => {
  const f = fixtures(roomProps(floor(rect(4, 3.4), "washroom"), x, graph([2, 0], [2, 1.7]), [], []));
  assert.deepEqual(f.map((p) => p.model).sort(), ["basin", "toilet"]);
});

test("a single washroom gets one open toilet and a basin", () => {
  const poly = rect(2.5, 2.4), f = fixtures(roomProps(floor(poly, "washroom"), x, graph([1.25, 0], [1.25, 1.2]), [], []));
  assert.deepEqual(f.map((p) => p.model).sort(), ["basin", "toilet"]);
  sound(f, poly, [1.25, 0], [1.25, 1.2]);
});

test("rooms and corridors with nothing to say what they are stay empty", () => {
  for (const kind of ["room", "corridor", "unknown"]) assert.deepEqual(roomProps(floor(rect(20, 15), kind), x, null, [], []), [], kind);
});

test("a room holding a listed eating area gets tables; study areas, other rooms and desks do not", () => {
  const poly = rect(20, 12), door: Point = [10, 0], centre: Point = [10, 6];
  const place = (name: string): Place => ({ name, kind: "service", b: "X", floorId: "X/F01", room: null, x: 10, z: 6, precision: "point" });
  const f = fixtures(roomProps(floor(poly), x, graph(door, centre), [place("Eating area (X 101)")], []));
  assert.ok(count(f, "table") > 8 && count(f, "table") <= CAP.table);
  sound(f, poly, door, centre);
  for (const name of ["Study area (X 101)", "Arts Student Lounge", "IT Support Centre"]) assert.deepEqual(roomProps(floor(poly), x, null, [place(name)], []), [], name);
  assert.deepEqual(roomProps(floor(poly), x, null, [], []), []);
});

test("a mapped refill station stands against the nearest wall, beside a door in the way", () => {
  const poly = rect(20, 4), door: Point = [10, 0];
  const g = { nodes: [{ id: "d", floorId: "X/F01", point: door, kind: "door", rot: 0 }], edges: [] } as unknown as NavGraph;
  const f = fixtures(roomProps(floor(poly, "corridor"), x, g, [], [{ floorId: "X/F01", x: 10, z: 0.8, floorConfirmed: true }]));
  assert.equal(f.length, 1);
  assert.ok(f[0].z < 0.3 && gap(door, f[0]) >= 0.9);
  assert.deepEqual(roomProps(floor(rect(30, 30)), x, null, [], [{ floorId: "X/F01", x: 15, z: 15, floorConfirmed: true }]), []);
  assert.deepEqual(roomProps(floor(poly, "corridor"), x, g, [], [{ floorId: "X/F01", x: 10, z: 0.8, floorConfirmed: false }]), [], "guessed floor");
});
