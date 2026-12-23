import assert from "node:assert/strict";
import { test } from "node:test";
import type { Color, PathPrimitive, Point, Primitive } from "../../../../schema/floorplan";
import type { Batch } from "../../geometry.ts";
import { cutaway } from "./cutaway.ts";

const grey = (v: number): Color => [v / 255, v / 255, v / 255];
const box = (x: number, y: number, w: number, h: number): PathPrimitive["commands"] => [["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]];
const path = (id: string, commands: PathPrimitive["commands"], fill: Color | null, stroke: Color | null = grey(110)) =>
  ({ id, kind: "path", commands, fill, stroke, fillOpacity: 1, strokeOpacity: 1, strokeWidth: 0.7, lineCap: 0, lineJoin: 0, dashes: "[] 0", evenOdd: true }) as PathPrimitive;
const text = (t: string, x: number, y: number) => ({ id: t, kind: "text", text: t, origin: [x, y] }) as unknown as Primitive;
const x = { mpp: 1, origin: [0, 0] as [number, number] }, H = 1.2;

/** m2 of a batch's triangles, all of them or those around a point. */
function area({ fillPos: p }: Batch, at?: Point) {
  let sum = 0;
  for (let i = 0; i < p.length; i += 9) {
    const [ax, az, bx, bz, cx, cz] = [p[i], p[i + 2], p[i + 3], p[i + 5], p[i + 6], p[i + 8]], side = (px: number, pz: number, qx: number, qz: number) => (qx - px) * (at![1] - pz) - (qz - pz) * (at![0] - px);
    const s = at ? [side(ax, az, bx, bz), side(bx, bz, cx, cz), side(cx, cz, ax, az)] : [1];
    if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) sum += Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) / 2;
  }
  return sum;
}
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`);

const plan = [
  path("plate", box(0, 0, 100, 50), grey(178)),
  path("small", box(0.5, 0.5, 10, 10), grey(245)),
  path("named", box(40.5, 0.5, 49.5, 40), grey(245)),
  path("hall", box(10.7, 0.5, 29.6, 40), grey(245)),
  path("corridor", box(0.5, 41, 89.5, 8.5), [1, 252 / 255, 240 / 255]),
  path("wash", box(0.5, 10.7, 10, 29.8), [65 / 255, 143 / 255, 222 / 255]),
  text("102", 60, 25),
];
const cut = (prims: Primitive[] = plan) => cutaway({ primitives: prims }, x, H, "ICT")!;

test("each space is laid by what it is; a large room without a number is a hall, one with its number in it is a room", () => {
  const c = cut();
  near(area(c.room), 100 + 49.5 * 40);
  near(area(c.hall), 29.6 * 40 + 89.5 * 8.5);
  near(area(c.wet), 298);
  near(area(c.fill), 5000);
});

test("the wall tops fill what is between the spaces, at the height of the cut, and no space", () => {
  const { top } = cut();
  assert.ok(top.fillPos.every((v, i) => i % 3 !== 1 || v === H));
  for (const p of [[0.25, 20], [10.6, 20], [40.4, 20]] as Point[]) assert.ok(area(top, p) > 0, `a wall at ${p}`);
  for (const p of [[5, 5], [60, 25], [20, 20], [50, 45]] as Point[]) near(area(top, p), 0);
});

test("a part of the building the plan leaves unnamed is open floor inside its walls", () => {
  const { top, rim } = cut(); // x 90 to 100: no space
  assert.ok(area(top, [90.3, 25]) > 0 && area(top, [99.8, 25]) > 0);
  near(area(top, [95, 25]), 0);
  assert.ok(rim.wallSeg.some((v, i) => i % 6 === 0 && Math.abs(v - 90.6) < 0.01), "the inner side of its walls is drawn");
});

test("a scanned page, with no floor plate, has no cut plan", () => assert.equal(cut(plan.slice(1)), null));
