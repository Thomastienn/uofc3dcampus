import assert from "node:assert/strict";
import { test } from "node:test";
import { framed, northMap, projection } from "./minimap.ts";

const extent = { x: -200, z: -25, width: 1800, depth: 1750 };

test("map picking reverses drawing at every size and zoom, with north up and no stretching", () => {
  for (const map of [projection(128, 104, 83, -67, 0.8), projection(190, 150, 83, -67, 1.2),
    framed(280, 280, extent, 1, { x: 83, z: -67 }), framed(650, 650, extent, 5, { x: 83, z: -67 })]) {
    const { width, height } = map, center = map.pick(0.5, 0.5);
    const px = map.pixel(center.x + 8, center.z - 8);
    assert.ok(px.z < height / 2 && Math.abs(px.x - width / 2 + px.z - height / 2) < 1e-8);
    const point = map.pick(px.x / width, px.z / height);
    assert.ok(Math.hypot(point.x - center.x - 8, point.z - center.z + 8) < 1e-8);
  }
});

test("the large map shows all of campus zoomed out, and closer in stops at its edge", () => {
  const all = framed(650, 650, extent, 1, { x: 700, z: 850 });
  assert.ok(all.pixel(-1100, -900).x > 0 && all.pixel(700, 850).z < 650);
  const close = framed(650, 650, extent, 5, { x: 83, z: -67 }).pick(0.5, 0.5);
  assert.ok(Math.hypot(close.x - 83, close.z + 67) < 1e-8);
  const corner = framed(650, 650, extent, 5, { x: 5000, z: 5000 }).pixel(700, 850);
  assert.ok(Math.abs(corner.x - 634) < 1e-6 && Math.abs(corner.z - 634) < 1e-6);
});

test("zoom holds the spot under the pointer and stops at its limits, a drag moves the map, and a press lands where its find says", (t) => {
  const context: object = new Proxy({}, { get: (_, key) => key === "measureText" ? () => ({ width: 20 }) :
    key === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}, set: () => true });
  const canvas = { clientWidth: 600, clientHeight: 600, width: 0, height: 0, getContext: () => context };
  const page = globalThis as Record<string, unknown>;
  page.getComputedStyle = () => ({ color: "#000", backgroundColor: "#fff", fontFamily: "x" });
  page.document = { createElement: () => ({ ...canvas }) };
  t.after(() => { delete page.getComputedStyle; delete page.document; });
  const door = { x: 1, z: 2 };
  const map = northMap(canvas as unknown as HTMLCanvasElement, { bounds: extent, span: 100, open: 2, paint() {}, names() {},
    spot: (at) => at.x > -100 ? { id: "A", name: "Hall", at: door } : undefined });
  map.draw(-200, -25, 0);
  const near = (a: { x: number; z: number }, b: { x: number; z: number }) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6);
  const held = map.pick(0.3, 0.4);
  map.zoom(1.5, 0.3, 0.4);
  near(map.pick(0.3, 0.4), held);
  map.pan(60, 0); // a tenth of the map: what was under 0.3 is now under 0.4
  near(map.pick(0.4, 0.4), held);
  assert.equal(map.point(0.99, 0.5), "Hall");
  near(map.pick(0.99, 0.5), door);
  assert.equal(map.point(), undefined);
  map.zoom(1e-6);
  near(map.pick(0.5, 0.5), { x: -200, z: -25 }); // all of it, so in the middle
  const all = map.pick(0, 0.5).x;
  map.zoom(1e-6);
  assert.equal(map.pick(0, 0.5).x, all);
});

test("the dark theme darkens the ground under the names, at once when it comes on over a walker who stands still", (t) => {
  const log: string[] = [];
  const context: object = new Proxy({} as Record<string, unknown>, { get: (o, key: string) => key === "measureText" ? () => ({ width: 20 }) :
    key === "createRadialGradient" ? () => ({ addColorStop() {} }) : key === "fillRect" ? () => log.push(`${o.globalCompositeOperation}`) : () => {} });
  const canvas = { clientWidth: 190, clientHeight: 150, width: 0, height: 0, getContext: () => context };
  const page = globalThis as Record<string, unknown>, look = { color: "#000", backgroundColor: "#fff", fontFamily: "x", colorScheme: "light" };
  page.getComputedStyle = () => look;
  page.document = { createElement: () => ({ ...canvas }) };
  t.after(() => { delete page.getComputedStyle; delete page.document; });
  const map = northMap(canvas as unknown as HTMLCanvasElement, { bounds: extent, span: 100, paint() {}, names: () => log.push("names"), spot: () => undefined });
  map.draw(0, 0, 0);
  assert.deepEqual(log.splice(0), ["names"]);
  look.colorScheme = "dark";
  map.again();
  assert.deepEqual(log, ["multiply", "names"]);
});
