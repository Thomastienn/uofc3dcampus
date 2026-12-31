import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { ROOM_NEAR } from "../campus/tags.ts";
import { ui } from "../ui/store.ts";
import { fitView, FLOORS, framer } from "./fit.ts";

/** The screen px each point lands on, seen as fitView says along `back`, with the view shifted into the free area as stage.ts does. */
function onScreen(points: Vector3[], back: Vector3, w: number, h: number, insets: { top: number; bottom: number; left: number }, edge = 0) {
  const { at, away } = fitView(points, new Vector3(), back, 45, w, h, insets, edge), camera = new PerspectiveCamera(45, w / h, 1, 20000);
  camera.position.copy(back).setLength(away).add(at);
  camera.lookAt(at);
  camera.setViewOffset(w, h, -insets.left / 2, (insets.bottom - insets.top) / 2, w, h);
  camera.updateMatrixWorld();
  return points.map((p) => { const v = p.clone().project(camera); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; });
}
const tilted = new Vector3(0, 0.9, 0.7), turned = new Vector3(0.7, 0.9, 0);
const across = [new Vector3(-250, 0, 60), new Vector3(250, 12, -60)], along = [new Vector3(-20, 0, -300), new Vector3(20, 0, 300)];

test("both ends of a route show between a phone's search bar and its sheet, whichever way it runs or the map is turned", () => {
  for (const ends of [across, along]) for (const back of [tilted, turned])
    for (const [x, y] of onScreen(ends, back, 390, 844, { top: 60, bottom: 190, left: 0 })) assert.ok(x > 30 && x < 360 && y > 90 && y < 844 - 220, `${x}, ${y}`);
});

test("with a building open they end short of the floor list", () => {
  for (const ends of [across, along]) for (const back of [tilted, turned])
    for (const [x] of onScreen(ends, back, 390, 844, { top: 60, bottom: 190, left: 0 }, FLOORS)) assert.ok(x > 30 && x < 390 - FLOORS - 30, `${x}`);
});

test("on a desktop they show beside the panel, clear of the minimap at the top right", () => {
  const ends = [new Vector3(-300, 0, 200), new Vector3(300, 0, -200)];
  for (const [x, y] of onScreen(ends, tilted, 1280, 800, { top: 0, bottom: 0, left: 432 })) {
    assert.ok(x > 460 && x < 1250 && y > 30 && y < 770, `${x}, ${y}`);
    assert.ok(x < 1280 - 200 || y > 200, `under the minimap: ${x}, ${y}`);
  }
});

test("a screen all but covered still gets a finite view", () => {
  assert.ok(fitView(across, new Vector3(), tilted, 45, 390, 844, { top: 60, bottom: 780, left: 0 }).away < 4000);
});

test("a room on a phone is seen from near enough for its neighbours' numbers, though the floor list is open", () => {
  Object.assign(globalThis, { addEventListener() {}, innerWidth: 390, innerHeight: 844 });
  ui.set({ insets: { top: 60, bottom: 330, left: 0 }, building: { id: "MS", name: "", floors: [] } });
  let from = Infinity;
  framer(new PerspectiveCamera(45), (_, size) => void (from = size * tilted.length()), () => tilted)([new Vector3(5, 0, 5)], () => true);
  assert.ok(from < ROOM_NEAR, `${from} m`);
});
