import assert from "node:assert/strict";
import { test } from "node:test";
import { FIELDS, type Frames, frames } from "./frames.ts";

/** The slabs at x, z as paving.ts reads them from the cell there. */
function at(f: Frames, x: number, z: number) {
  const k = f.data[Math.floor(z - f.z0) * f.w + Math.floor(x - f.x0)];
  if (!k) return undefined;
  const [gx, gz, u, r, v, n] = new Float32Array(f.data.buffer, 4 * (f.w * f.h + (k - 1) * FIELDS), FIELDS);
  return { u: gx * x + gz * z + u, v: r * (gx * z - gz * x) + v + n, n };
}
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-3, `${a} is not ${b}`);

test("frames: whole slabs along a path from its start to its end, and across it from edge to edge", () => {
  const f = frames([{ w: 3, pts: [100, 50, 130, 90] }])!; // 50 m long, along (0.6, 0.8)
  const start = at(f, 100, 50)!, end = at(f, 130, 90)!;
  near(start.u, 0), near(end.u, Math.round(50 / 1.5));
  near(start.v, 1), near(end.v, 1); // the middle of 2 slabs
  near(at(f, 115 - 0.8 * 1.5, 70 + 0.6 * 1.5)!.v, 2);
  near(at(f, 115 + 0.8 * 1.5, 70 - 0.6 * 1.5)!.v, 0);
});

test("frames: slabs run on round a bend; none away from a path", () => {
  const f = frames([{ w: 2, pts: [0, 0, 20, 0, 20, 20] }])!;
  const n = Math.round(40 / 1.5);
  near(at(f, 10, 0)!.u, n / 4), near(at(f, 20, 10)!.u, (3 * n) / 4);
  assert.equal(at(f, 5, 15), undefined);
  assert.equal(frames([]), undefined);
});
