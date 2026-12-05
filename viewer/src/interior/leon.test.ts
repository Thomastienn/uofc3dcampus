import assert from "node:assert/strict";
import { test } from "node:test";
import type { BoxProp } from "../../../schema/floorplan";
import { FRAMES, leonPanels } from "./leon.ts";

const stair = (x: number, z: number, rot = 0): BoxProp => ({ kind: "stair", x, z, rot, w: 3.4, d: 6 });
const floor = (id: string, order: number) => ({ id, order });

test("one panel per SS floor on the main stair, frames climbing from the bottom floor", () => {
  const ids = ["SS/F13", "SS/FB2", "SS/F02", "SS/F07", "SS/FB1", "SS/F03", "SS/F04", "SS/F05", "SS/F06", "SS/F08", "SS/F09", "SS/F10", "SS/F11", "SS/F12"];
  const order = (id: string) => (id.includes("B") ? -Number(id.slice(-1)) : Number(id.slice(-2)));
  const ps = leonPanels([
    ...ids.map((id) => ({ f: floor(id, order(id)), p: stair(210.1, -154.1) })),
    { f: floor("SS/F05", 5), p: stair(235.7, -108.2) }, // the far stair
    { f: floor("SS/F14", 14), p: stair(211.2, -151.9) }, // the roof floor's stair, drawn differently
    { f: floor("AB/F01", 1), p: stair(210.2, -154) }, // another building
  ]);
  assert.deepEqual(ps.map((p) => p.f.id), [...ids].sort((a, b) => order(a) - order(b)));
  const frames = ps.map((p) => p.frame);
  assert.equal(frames[0], 0);
  assert.equal(frames.at(-1), FRAMES - 1);
  assert.ok(frames.every((k, i) => i === 0 || k - frames[i - 1] <= 1 && k >= frames[i - 1]), `${frames}`);
  assert.equal(new Set(frames).size, FRAMES);
});

test("on the stair's -z end wall, just inside it, facing in", () => {
  const [a] = leonPanels([{ f: floor("SS/F02", 2), p: stair(210.2, -154) }]);
  assert.ok(Math.abs(a.x - 210.2) < 1e-9 && Math.abs(a.z - (-154 - 3 + 0.02)) < 1e-9);
  const [b] = leonPanels([{ f: floor("SS/F02", 2), p: stair(210.2, -154, Math.PI / 2) }]);
  assert.ok(Math.abs(b.x - (210.2 - 3 + 0.02)) < 1e-9 && Math.abs(b.z + 154) < 1e-9 && b.rot === Math.PI / 2);
});
