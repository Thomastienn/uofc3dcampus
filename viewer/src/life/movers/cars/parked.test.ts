import assert from "node:assert/strict";
import { test } from "node:test";
import { parkedShade } from "./parked.ts";

test("cars near the eye that stand there have a shade, picked again when the eye goes on or a car leaves; none below High", () => {
  const ticks: (() => void)[] = [], position = { x: 0, z: 0 }, geometry = { instanceCount: 0 }, gone = new Set<number>();
  let high = true;
  const shade = { mesh: { geometry }, begin: () => ((geometry.instanceCount = 0), high), add: () => void geometry.instanceCount++, done() {} };
  const p = parkedShade({ camera: { position }, animate: (f: () => void) => ticks.push(f) } as never, shade as never);
  const drawn = () => (ticks[0](), geometry.instanceCount);
  p.set([0, 50, 300].map((x) => ({ shape: {} as never, x, z: 0, turn: 0 })), (i) => !gone.has(i));
  assert.equal(drawn(), 2);
  gone.add(0);
  assert.equal(drawn(), 2);
  p.changed();
  assert.equal(drawn(), 1);
  position.x = 200;
  assert.equal(drawn(), 2);
  high = false;
  assert.equal(drawn(), 0);
  high = true;
  assert.equal(drawn(), 2);
});
