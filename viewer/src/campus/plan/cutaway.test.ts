import assert from "node:assert/strict";
import { test } from "node:test";
import type { Color, PathPrimitive, Primitive } from "../../../../schema/floorplan";
import { cutaway, WALL_ALPHA } from "./cutaway.ts";

const grey = (v: number): Color => [v / 255, v / 255, v / 255];
const box = (x: number, y: number, w: number, h: number): PathPrimitive["commands"] => [["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]];
const path = (id: string, commands: PathPrimitive["commands"], fill: Color, stroke: Color | null = grey(110)) =>
  ({ id, kind: "path", commands, fill, stroke, fillOpacity: 1, strokeOpacity: 1, strokeWidth: 0.7, lineCap: 0, lineJoin: 0, dashes: "[] 0", evenOdd: true }) as PathPrimitive;
const text = (t: string, x: number, y: number) => ({ id: t, kind: "text", text: t, origin: [x, y] }) as unknown as Primitive;
const hex = (c: Color) => "#" + c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
const fills = (ps: Primitive[], id: string) => ps.flatMap((p) => (p.id === id && p.kind === "path" && p.fill ? [hex(p.fill)] : []));
const f = { x: { mpp: 1, origin: [0, 0] as [number, number] }, rooms: [["101", 5, 5, "r1"], ["102", 60, 25, "r2"]] as [string, number, number, string][] };

const plan = [
  path("plate", box(0, 0, 100, 50), grey(178)),
  path("small", box(1, 1, 10, 10), grey(245)),
  path("named", box(40, 1, 50, 40), grey(245)),
  path("hall", [...box(12, 1, 20, 40), ...box(20, 20, 1, 1)], grey(245)),
  path("corridor", box(1, 42, 90, 5), [1, 252 / 255, 240 / 255]),
  path("halo", box(5, 5, 2, 2), grey(255)),
  text("101", 5, 5), text("102", 60, 25), text("Building", 20, 10), text("103B", 20, 45),
];

test("spaces take the shared colours; a large room without a number is a corridor, one with its number in it is not", () => {
  const out = cutaway(plan, f);
  assert.deepEqual([fills(out, "small"), fills(out, "named"), fills(out, "corridor"), fills(out, "hall")[0]], [["#ffffff"], ["#ffffff"], ["#ffeebc"], "#ffeebc"]);
  assert.equal(fills(out, "hall").length, 2, "the pillar in the hall is painted on its floor");
  assert.deepEqual(out.flatMap((p) => (p.kind === "text" ? [p.text] : [])), ["103B"], "only the number no tag shows");
  assert.ok(!out.some((p) => p.id === "halo"));
});

test("the walls are cut to WALL_ALPHA in one stroke, before the spaces are painted over them", () => {
  const out = cutaway(plan, f), cut = out.filter((p) => p.op === "destination-out") as PathPrimitive[];
  assert.equal(cut.length, 1);
  assert.equal(cut[0].strokeOpacity, 1 - WALL_ALPHA);
  assert.ok(out.indexOf(cut[0]) < out.findIndex((p) => p.id === "small"));
});

test("a scanned page, with no floor plate, is drawn as it is", () => {
  const scan = plan.slice(1);
  assert.equal(cutaway(scan, f), scan);
});
