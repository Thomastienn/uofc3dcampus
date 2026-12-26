import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import "../dev/nodeImports.ts";
import { PRESETS, type Graphics } from "../quality.ts";

// the effects' code, which the test answers for
registerHooks({ resolve: (spec, at, next) => (spec === "./life" ? { url: "data:text/javascript,export const life = (st) => globalThis.effects(st)", shortCircuit: true } : next(spec, at)) });
Object.assign(globalThis, { location: new URL("http://localhost/?weather=snow"), localStorage: { getItem: () => null, setItem() {} } });
const { startLife } = await import("./start.ts");

test("the effects start with the first level that shows any, once, and after a failure at the next change", async (t) => {
  let needs!: (g: Graphics) => Promise<void> | undefined, made = 0, down = true;
  const st = { needs: (f: typeof needs) => void (needs = f) }, effects = { buses: 3 };
  Object.assign(globalThis, { effects: (got: object) => { if (made++, down) throw new Error("offline"); assert.equal(got, st); return effects; } });
  const said = t.mock.method(console, "error", () => {}).mock;
  const running = startLife(st as never);
  assert.equal(needs(PRESETS.verylow), undefined);
  await needs(PRESETS.low);
  assert.deepEqual([running(), made, said.callCount()], [undefined, 1, 1]);
  down = false;
  await Promise.all([needs(PRESETS.low), needs(PRESETS.medium)]);
  assert.deepEqual([running(), made], [effects, 2]);
  await needs(PRESETS.high);
  assert.equal(made, 2);
});
