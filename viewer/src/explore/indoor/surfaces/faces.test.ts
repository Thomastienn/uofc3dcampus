import assert from "node:assert/strict";
import { test } from "node:test";
import type { Area } from "../../../campus/selection/underTap.ts";
import type { BuiltFloor } from "../../../campus/scene";
import type { NavGraph } from "../../../../../schema/floorplan";
import { atOnce } from "../../../paced.ts";
import { clearOf, doorSets } from "./doorSets.ts";
import { faces, without } from "./faces.ts";

type P = [number, number];
const box = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const lines = (r: P[]) => r.flatMap((p, i) => [...p, ...r[(i + 1) % r.length]]);
const glazing = { head: 2.5, width: Infinity, pier: 0 };

/** A 20 x 10 m slab with walls 0.3 m thick: a corridor on the north side, and two rooms south of it. */
function floor(kinds: Area["kind"][], y = 4) {
  const rings = [box(0.3, 0.3, 19.7, 3), box(0.3, 3.3, 9.8, 9.7), box(10.1, 3.3, 19.7, 9.7)];
  const inner = rings.flatMap(lines), walls = Float32Array.from([...inner, ...lines(box(0, 0, 20, 10))]);
  const f = { id: "MS/F02", y, areas: rings.map((ring, i) => ({ ring, kind: kinds[i] })) } as unknown as BuiltFloor;
  return { f, walls, shell: inner.length };
}
const windowsOf = (kinds: Area["kind"][], y?: number, glassy = false) => {
  const { f, walls, shell } = floor(kinds, y);
  return atOnce(faces(f, walls, shell, glazing, glassy)).flatMap((a) => a.panes.map((p) => ({ ...p, kind: a.space!.kind, nx: Math.round(a.nx) + 0, nz: Math.round(a.nz) + 0 })));
};

test("a face belongs to the space beside it and looks into it", () => {
  const { f, walls, shell } = floor(["corridor", "room", "room"]);
  const north = atOnce(faces(f, walls, shell, glazing, false)).filter((a) => a.space?.kind === "corridor" && Math.abs(a.nz) > 0.5);
  assert.deepEqual(north.map((a) => [a.z.toFixed(1), Math.round(a.nz)]), [["0.3", 1], ["3.0", -1]]);
});

test("only walls with the outside behind them have windows, never a washroom or a basement", () => {
  const all = windowsOf(["corridor", "room", "washroom"]);
  assert.deepEqual(all.map((p) => [p.kind, p.nx, p.nz]), [["corridor", 0, 1], ["corridor", -1, 0], ["corridor", 1, 0], ["room", 0, -1], ["room", 1, 0]]);
  for (const p of all) assert.ok(Math.abs(p.deep - 0.3) < 1e-3);
  assert.deepEqual(windowsOf(["corridor", "room", "room"], -4), []);
});

test("in a glass building only the corridors are glass to the floor", () =>
  assert.deepEqual([...new Set(windowsOf(["corridor", "room", "room"], 4, true).map((p) => `${p.kind} ${p.full}`))], ["corridor true", "room false"]));

test("no wall face stands in a door the plan draws shut, and the windows beside it stay", () => {
  const { f, walls, shell } = floor(["corridor", "room", "room"]);
  const all = atOnce(faces(f, walls, shell, { head: 2.5, width: 1, pier: 1 }, false));
  // a door between the corridor and a room, its wall faces 0.3 m apart, and one in the north wall, which has windows
  const graph = { nodes: [[5, 3.15], [11, 0.3]].map((point) => ({ floorId: f.id, kind: "door", point, rot: 0, w: 1 })) } as unknown as NavGraph;
  const left = clearOf(all, doorSets(f, graph, all, () => false));
  const at = (x: number, z: number) => left.filter((a) => Math.abs(a.nz) > 0.5 && Math.abs(a.z - z) < 0.01 && Math.min(a.x, a.x + a.ux * a.length) < x && Math.max(a.x, a.x + a.ux * a.length) > x).length;
  assert.deepEqual([at(5, 3), at(5, 3.3), at(11, 0.3)], [0, 0, 0]);
  assert.deepEqual([at(4.4, 3), at(5.6, 3.3), at(10.4, 0.3)], [1, 1, 1]);
  const panes = (fs: typeof all) => fs.flatMap((a) => a.panes.map((p) => (a.x + a.ux * (p.from + p.to) / 2).toFixed(2) + a.z.toFixed(1).padStart(4)));
  const kept = panes(left);
  assert.deepEqual(panes(all).filter((p) => !kept.includes(p)), ["11.01 0.3"]);
});

test("without cuts the glass stretches out of a wall", () =>
  assert.deepEqual(without(new Float32Array([0, 0, 10, 0, 10, 0, 10, 5]), [[6, 0, 4, 0], [0, 2, 3, 2]]), [0, 0, 4, 0, 6, 0, 10, 0, 10, 0, 10, 5]));

test("both faces of a wall thinner than an outline can be off keep their own space", () => {
  const rings = [box(0.3, 0.3, 19.7, 3), box(0.3, 3.08, 19.7, 9.7)], inner = rings.flatMap(lines);
  // the baked outlines are whole decimetres: both now claim the wall
  const areas = [box(0.3, 0.3, 19.7, 3.1), box(0.3, 3, 19.7, 9.7)].map((ring, i) => ({ ring, kind: i ? "room" : "corridor" }));
  const all = atOnce(faces({ id: "MS/F02", y: 4, areas } as unknown as BuiltFloor, Float32Array.from([...inner, ...lines(box(0, 0, 20, 10))]), inner.length, glazing, false));
  assert.deepEqual(all.filter((a) => a.z > 2.9 && a.z < 3.2 && Math.abs(a.nz) > 0.5).map((a) => [a.z.toFixed(2), a.space!.kind, Math.round(a.nz)]), [["3.00", "corridor", -1], ["3.08", "room", 1]]);
});

test("a wall the plan draws twice, there and back, is one wall", () => {
  const { f, walls, shell } = floor(["corridor", "room", "room"]), [ax, az, bx, bz] = walls, twice = Float32Array.from([bx, bz, ax, az, ...walls]);
  assert.equal(atOnce(faces(f, twice, shell + 4, glazing, false)).length, atOnce(faces(f, walls, shell, glazing, false)).length);
});
