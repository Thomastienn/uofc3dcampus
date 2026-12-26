import assert from "node:assert/strict";
import { mock, test } from "node:test";
import "../../dev/nodeImports.ts";
import type { Graphics } from "../../quality.ts";

mock.timers.enable({ apis: ["setInterval"] });
const kept = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
const { graphicsSetting } = await import("./graphics.ts");
const { PRESETS } = await import("../../quality.ts");
const { ui } = await import("../store.ts");
const start = (look: (g: Graphics) => void = () => {}) => graphicsSetting(true, { look, resize() {}, redraw() {}, city: null as never });

test("Custom with nothing saved keeps the graphics in use, after a reload too", () => {
  kept.set("quality", "low");
  const g = start();
  g.setQuality("custom");
  assert.equal(ui.get().quality, "custom");
  assert.deepEqual(g.now, PRESETS.low);
  assert.deepEqual(start().now, PRESETS.low);
});

test("Custom goes back to the settings saved for it", () => {
  const g = start();
  g.pick({ ...PRESETS.low, trees: 1 });
  g.setQuality("medium");
  g.setQuality("custom");
  assert.deepEqual(g.now, { ...PRESETS.low, trees: 1 });
});

test("a level shows once what it needs is in, at once when it needs nothing, and the last one picked wins", async () => {
  kept.clear(); // very low
  const shown: Graphics[] = [];
  const g = start((l) => void shown.push(l));
  let arrive = () => {};
  const code = new Promise<void>((r) => (arrive = r));
  g.needs((l) => (l.scenery ? code : undefined));
  g.setQuality("medium");
  assert.deepEqual(shown, []);
  g.setQuality("verylow"); // back before medium's code came
  assert.deepEqual(shown, [PRESETS.verylow]);
  arrive();
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(shown, [PRESETS.verylow, PRESETS.verylow]);
});

test("Moving scenery alone brings in what it needs, and is no level change", () => {
  kept.set("quality", "low");
  let levels = 0, moving = 0;
  const g = start(() => void levels++);
  g.needs((l) => void (l.motion && moving++));
  assert.deepEqual([levels, moving], [0, 0]);
  g.pick({ ...PRESETS.low, motion: true });
  assert.deepEqual([levels, moving], [0, 1]);
});
