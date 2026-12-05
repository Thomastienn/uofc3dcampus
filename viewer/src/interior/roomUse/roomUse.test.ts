import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, NavGraph, Point, Prop } from "../../../../schema/floorplan";
import { inside } from "../../geometry.ts";
import { gap, overlap, type Rect } from "../roomProps.ts";
import type { RoomUse } from "./recipes.ts";
import { roomUseProps } from "./roomUse.ts";

const x = { origin: [0, 0], mpp: 1 } as never;
const rect = (w: number, d: number): Point[] => [[0, 0], [w, 0], [w, d], [0, d]];
const floor = (poly: Point[]) => ({ id: "X/F01", spaces: [{ id: "s", kind: "room", label: "101", polygon: poly }] }) as unknown as Floor;
const graph = (door: Point, centre: Point): NavGraph => ({
  nodes: [{ id: "s", floorId: "X/F01", point: centre, kind: "space" }, { id: "d", floorId: "X/F01", point: door, kind: "door", rot: 0 }],
  edges: [{ from: "s", to: "d", kind: "walk", meters: 1, accessible: true }],
}) as unknown as NavGraph;
const SIZE: Record<string, [number, number]> = { rm_chair: [0.5, 0.52], rm_table2: [1.5, 0.6], rm_counter: [1.2, 0.5], rm_exam: [0.75, 0.5],
  rm_podium: [1, 0.7], rm_screen: [2.7, 0.06], rm_board: [2.4, 0.06], rm_boardtable: [3.6, 1.2],
  rm_labbench: [1.8, 0.9], rm_island: [4, 1.5], rm_fumehood: [1.8, 0.9], rm_stool: [0.4, 0.4], rm_pcdesk: [1.5, 0.75], rm_mmstation: [1.35, 0.9],
  rm_upright: [1.5, 0.6], rm_grand: [1.5, 1.9], rm_stand: [0.5, 0.37], rm_barre: [2, 0.25], rm_mirror: [2, 0.03], rm_easel: [0.7, 0.7],
  rm_worktable: [2.4, 1.2], rm_drafting: [1.2, 0.8] };

/** One footprint per instance, runs expanded as interior/propMeshes.ts draws them. */
const pieces = (props: Prop[]) => props.flatMap((p) => {
  if (p.kind !== "item") return [];
  const [w, d] = SIZE[p.model], n = p.n ?? 1;
  return Array.from({ length: n }, (_, i) => {
    const o = (i - (n - 1) / 2) * (p.step ?? 0);
    return { model: p.model, r: { x: p.x + Math.cos(p.rot) * o, z: p.z - Math.sin(p.rot) * o, ux: Math.sin(p.rot), uz: Math.cos(p.rot), hw: (w * (p.w ?? 1)) / 2, hd: d / 2 } as Rect };
  });
});
const count = (f: ReturnType<typeof pieces>, model: string) => f.filter((p) => p.model === model).length;

/** A room (9 x 12 m), its door in the middle of the near wall, furnished as `room`. */
function furnish(room: RoomUse, taken: Prop[] = [], poly = rect(9, 12)) {
  const [w, d] = poly[2], door: Point = [w / 2, 0], centre: Point = [w / 2, d / 2];
  const { props } = roomUseProps(floor(poly), x, graph(door, centre), (l) => (l === "101" ? room : undefined), taken);
  return { props, f: pieces(props), poly, door, centre };
}

/** Every piece in the room, off the door and the walking line, and apart from the others. */
function sound({ f, poly, door, centre }: ReturnType<typeof furnish>) {
  for (const { model, r } of f) {
    for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const hx = s * (r.hw - 0.02), hz = t * (r.hd - 0.02);
      assert.ok(inside([r.x + hx * r.uz + hz * r.ux, r.z - hx * r.ux + hz * r.uz], poly), `${model} in the room`);
    }
    assert.ok(gap(door, r) >= 0.9, `${model} off the door`);
    if (model !== "rm_boardtable") for (let k = 0; k <= 1; k += 0.05) assert.ok(gap([door[0] + k * (centre[0] - door[0]), door[1] + k * (centre[1] - door[1])], r) >= 0.25, `${model} off the route`);
  }
  const big = f.filter((p) => p.model !== "rm_chair"), chairs = f.filter((p) => p.model === "rm_chair");
  for (const [i, p] of big.entries()) for (const q of big.slice(i + 1)) assert.ok(!overlap(p.r, q.r), `${p.model} apart from ${q.model}`);
  for (const [i, p] of chairs.entries()) for (const q of chairs.slice(i + 1)) assert.ok(!overlap(p.r, q.r), "chairs apart");
}

test("a classroom gets exactly its capacity in table rows, and a teaching wall", () => {
  const o = furnish({ use: "CLAS", cap: 20 });
  assert.equal(count(o.f, "rm_chair"), 20);
  assert.ok(count(o.f, "rm_table2") >= 10 && count(o.f, "rm_table2") <= 11);
  assert.equal(count(o.f, "rm_screen"), 1);
  assert.equal(count(o.f, "rm_board"), 2);
  assert.equal(count(o.f, "rm_podium"), 1);
  assert.ok(o.props.some((p) => p.kind === "item" && p.n! > 1), "neighbours share one prop");
  sound(o);
});

test("a classroom over what fits gets what fits, clear of walls, door, walking line and each other", () => {
  const o = furnish({ use: "CLAS", cap: 500 });
  const n = count(o.f, "rm_chair");
  assert.ok(n > 20 && n < 80, `${n} chairs`);
  sound(o);
});

test("desk types: counters, exam tables, tablet-arm seats", () => {
  const c = furnish({ use: "CLAS", cap: 30, desk: "fixed continuous table" });
  assert.ok(count(c.f, "rm_counter") > 0 && count(c.f, "rm_chair") === 30);
  sound(c);
  const e = furnish({ use: "CLAS", cap: 24, desk: "examination table", boards: 1, screens: 0, podium: false });
  assert.equal(count(e.f, "rm_exam"), 24);
  assert.equal(count(e.f, "rm_podium") + count(e.f, "rm_screen"), 0);
  sound(e);
  const t = furnish({ use: "CLAS", cap: 40, desk: "fixed tablet arm" });
  const seats = t.props.filter((p) => p.kind === "seating").reduce((s, p) => s + Math.round((p as { w: number }).w / 0.54), 0);
  assert.equal(seats, 40);
});

test("a meeting room gets one boardroom table with its chairs", () => {
  const o = furnish({ use: "MEETING ROOM", cap: 10 }, [], rect(5, 8));
  assert.equal(count(o.f, "rm_boardtable"), 1);
  assert.equal(count(o.f, "rm_chair"), 10);
  sound(o);
});

test("a seminar room of 20 gets a U of tables", () => {
  const o = furnish({ use: "SMNR", cap: 20 });
  assert.ok(count(o.f, "rm_table2") >= 6 && count(o.f, "rm_chair") >= 15);
  sound(o);
});

test("a CLAS room the Classroom Search Tool calls a seminar room gets the seminar recipe", () => {
  const o = furnish({ use: "CLAS", cap: 10, room: "Seminar" }, [], rect(5, 8));
  assert.equal(count(o.f, "rm_boardtable"), 1);
  sound(o);
});

test("skips: furnished rooms, unknown uses and theatres not known flat", () => {
  const seat: Prop = { kind: "seating", x: 4, z: 6, rot: 0, w: 0.54, d: 0.8 };
  assert.equal(furnish({ use: "CLAS", cap: 20 }, [seat]).props.length, 0);
  assert.ok(furnish({ use: "CLAS", cap: 20 }, [{ kind: "door", x: 4.5, z: 6, rot: 0 }]).props.length > 0, "a door is not furniture");
  assert.equal(furnish({ use: "DEPT", cap: 20 }).props.length, 0);
  assert.equal(furnish({ use: "THEATRE", cap: 40 }).props.length, 0);
  assert.ok(furnish({ use: "THEATRE", cap: 40, tiered: false, desk: "combination movable" }).props.length > 0);
});

test("a tiered room without tread seating gets flat tablet rows, whatever its desk", () => {
  const o = furnish({ use: "LCTR", cap: 60, tiered: true, desk: "combination movable" });
  assert.ok(o.props.some((p) => p.kind === "seating"));
  assert.equal(count(o.f, "rm_table2"), 0);
  sound(o);
});

test("a dry lab gets bench pairs, four chairs each, and stations on the side walls", () => {
  const o = furnish({ use: "LAB", cap: 24 });
  const chairs = count(o.f, "rm_chair");
  assert.ok(chairs >= 12 && chairs <= 24 && chairs % 4 === 0, `${chairs} chairs`);
  assert.ok(count(o.f, "rm_labbench") >= chairs / 2 + 4, "pairs and stations");
  sound(o);
});

test("a wet lab gets islands with a stool every metre a side and fume hoods; a chemistry LAB the islands alone", () => {
  const o = furnish({ use: "WET LAB", cap: 24 }, [], rect(16, 12));
  assert.equal(count(o.f, "rm_stool"), 24);
  assert.equal(count(o.f, "rm_island"), 3);
  assert.ok(count(o.f, "rm_fumehood") >= 2);
  sound(o);
  const l = furnish({ use: "LAB", cap: 16, building: "EEEL" });
  assert.equal(count(l.f, "rm_island"), 2);
  assert.equal(count(l.f, "rm_fumehood") + count(l.f, "rm_labbench"), 0);
  sound(l);
});

test("a wet lab with doors on a side wall still works every island from both sides (BI 123)", () => {
  const poly = rect(16, 12), doors: Point[] = [[8, 0], [16, 8], [0, 8]];
  const g = { nodes: [{ id: "s", floorId: "X/F01", point: [8, 7], kind: "space" }, ...doors.map((p, i) => ({ id: `d${i}`, floorId: "X/F01", point: p, kind: "door", rot: 0 }))],
    edges: doors.map((_, i) => ({ from: "s", to: `d${i}`, kind: "walk", meters: 1, accessible: true })) } as unknown as NavGraph;
  const f = pieces(roomUseProps(floor(poly), x, g, () => ({ use: "WET LAB", cap: 24 }), []).props);
  const isl = f.filter((p) => p.model === "rm_island");
  assert.ok(isl.length >= 2);
  for (const i of isl) for (const s of [1, -1]) {
    const across = (p: (typeof f)[number]) => s * ((p.r.x - i.r.x) * i.r.ux + (p.r.z - i.r.z) * i.r.uz);
    const side = f.filter((p) => p.model === "rm_stool" && across(p) > 0.5 && across(p) < 1.5);
    assert.equal(side.length, 4, `island at ${i.r.x},${i.r.z} side ${s}`);
  }
});

test("computer and multimedia labs: a station a seat in rows", () => {
  const c = furnish({ use: "COMPUTER LAB", cap: 24 });
  assert.equal(count(c.f, "rm_chair"), 24);
  assert.equal(count(c.f, "rm_pcdesk"), 13, "12 two-station desks and the instructor's");
  sound(c);
  const m = furnish({ use: "MULTIMEDIA LAB", cap: 10 });
  assert.equal(count(m.f, "rm_chair"), 10);
  assert.equal(count(m.f, "rm_mmstation"), 10);
  sound(m);
});

test("music rooms: a practice room's upright and stands, an ensemble's arcs with shared stands and a grand, a choral room's arcs", () => {
  const p = furnish({ use: "STUDIO - MUSIC", cap: 3 }, [], rect(3.5, 4));
  assert.equal(count(p.f, "rm_upright"), 1);
  assert.ok(count(p.f, "rm_chair") >= 1 && count(p.f, "rm_chair") === count(p.f, "rm_stand"));
  sound(p);
  const e = furnish({ use: "STUDIO - MUSIC", cap: 20 });
  const chairs = count(e.f, "rm_chair");
  assert.ok(chairs >= 15 && chairs <= 20, `${chairs} chairs`);
  assert.equal(count(e.f, "rm_grand"), 1);
  assert.ok(count(e.f, "rm_stand") >= chairs / 2 && count(e.f, "rm_stand") <= chairs / 2 + 2, "a stand per two and the teacher's");
  sound(e);
  const c = furnish({ use: "STUDIO", cap: 75, building: "CHF" }, [], rect(14, 16));
  assert.ok(count(c.f, "rm_chair") >= 60, `${count(c.f, "rm_chair")} chairs`);
  assert.equal(count(c.f, "rm_stand"), 1);
  sound(c);
  assert.equal(furnish({ use: "STUDIO", cap: 30, building: "CHE" }).props.length, 0, "no reference for other studios");
});

test("a dance studio gets mirrors on a long wall, barres, and no seats", () => {
  const o = furnish({ use: "STUDIO - DANCE", cap: 22 }, [], rect(12, 9));
  assert.ok(count(o.f, "rm_mirror") >= 4);
  const barres = count(o.f, "rm_barre");
  assert.ok(barres >= 6 && barres <= 10, `${barres} barres`);
  assert.equal(count(o.f, "rm_chair"), 0);
  // the mirrors on the long wall away from the door
  assert.ok(o.f.filter((p) => p.model === "rm_mirror").every((p) => p.r.z > 8.5));
  sound(o);
});

test("wall pieces step in off a jagged wall", () => {
  // the far long wall has a 0.08 m step in along its middle half (CHD 520's facade)
  const o = furnish({ use: "STUDIO - DANCE", cap: 22 }, [], [[0, 0], [12, 0], [12, 9], [9, 9], [9, 8.92], [3, 8.92], [3, 9], [0, 9]]);
  assert.ok(count(o.f, "rm_mirror") >= 4);
  assert.ok(o.f.filter((p) => p.model === "rm_mirror").every((p) => p.r.z > 8.5));
  sound(o);
});

test("art and design studios: easels in rows; drafting tables with stools and layout tables", () => {
  const a = furnish({ use: "ART STUDIO", cap: 27 });
  const easels = count(a.f, "rm_easel");
  assert.ok(easels >= 10 && easels <= 27, `${easels} easels`);
  sound(a);
  const d = furnish({ use: "DESIGN STUDIO", cap: 20 });
  assert.ok(count(d.f, "rm_drafting") >= 10 && count(d.f, "rm_drafting") === count(d.f, "rm_stool"));
  assert.ok(count(d.f, "rm_worktable") >= 1);
  sound(d);
});
