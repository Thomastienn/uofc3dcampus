import assert from "node:assert/strict";
import { mock, test } from "node:test";
import "../../dev/nodeImports.ts";

mock.timers.enable({ apis: ["setInterval"] });
const kept = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
const { graphicsSetting } = await import("./graphics.ts");
const { PRESETS } = await import("../../quality.ts");
const { ui } = await import("../store.ts");
const start = () => graphicsSetting(true, { look() {}, resize() {}, redraw() {}, city: () => null as never });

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
