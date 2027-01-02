// Offline: the ground one can walk on under the exterior models (src/explore/under.ts) and what of them is low enough to step or jump onto
// -> data/bin/under.bin and low.bin, opened in Explore's outdoor map of roofs (src/explore/collision.ts). Run after bake.ts (data/doors.json) and models.ts: node bake/under.ts
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { collisions } from "../src/explore/collision.ts";
import { behind, low, under } from "../src/explore/under.ts";
import { inside } from "../src/geometry.ts";
import { exteriorKind } from "../src/ui/settings/models.ts";
import type { Door } from "../src/explore/doors.ts";
import { modelGround, read, ROOT, T } from "./groundFit.ts";
import { plans } from "./linkPlans.ts";

const LEVEL = 1.5; // m: how far off the ground a floor can lie and still be level with it

const models = readdirSync(ROOT + "models").filter((code) => !code.startsWith("_") && exteriorKind(code) === "buildings" && existsSync(`${ROOT}models/${code}/${code}.glb`)).sort().map((code) => {
  const { meshes, at } = modelGround(code), out: number[] = [];
  for (const { pos, tris } of meshes) for (const i of tris) for (let k = 0; k < 3; k++) out.push(at[k] + pos[3 * i + k]);
  return { code, tris: Float64Array.from(out) };
});
const map = collisions((f) => { for (const { code, tris: t } of models) for (let i = 0; i < t.length; i += 9) f(code, t[i], t[i + 2], t[i + 3], t[i + 5], t[i + 6], t[i + 8]); });
const p = plans(), spaces = p.all().flatMap((id) => {
  const { f, y } = p.floor(id);
  return (f.areas ?? []).filter((a) => a.kind).map(({ ring }) => {
    const xs = ring.map((q) => q[0]), zs = ring.map((q) => q[1]);
    return { y, ring, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
});
/** Whether a plan has a room or corridor there, level with the ground. A bridge's own floor can lie on such a plan too, so alone it shuts nothing. */
const planned = (x: number, z: number) => spaces.some((a) => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1 && inside([x, z], a.ring) && Math.abs(a.y - T.y(x, z)) < LEVEL);
const free = under(models.map((m) => m.tris), T.y);
const doors: Door[] = existsSync(ROOT + "data/doors.json") ? read("data/doors.json") : []; // no graph yet: bake.ts writes none
const shut = behind(doors.filter((d) => !d.to), (x, z) => free(x, z) && planned(x, z));
const pairs = map.covered((x, z) => free(x, z) && !shut(x, z));
const top = low(models.map((m) => m.tris), T.y), steps = map.covered((x, z) => top(x, z) != null), { w, x0, z0, step } = map.grid, SIXTEEN = [...Array(16).keys()];
const lows = Array.from({ length: steps.length / 2 }, (_, n) => {
  const cell = steps[2 * n], at = SIXTEEN.flatMap((k) => top(x0 + (cell % w + (k % 4 + 0.5) / 4) * step, z0 + (Math.floor(cell / w) + ((k >> 2) + 0.5) / 4) * step) ?? []);
  return [cell, steps[2 * n + 1], at.length < 8 ? 0 : Math.round(100 * Math.max(...at))]; // a cell it covers less than half of is the ground beside it
}).flat();
mkdirSync(ROOT + "data/bin", { recursive: true });
function write(name: string, list: number[]) {
  const head = Buffer.from("{}  "), len = Buffer.alloc(4); // four bytes, so that the body starts on a multiple of four
  len.writeUInt32LE(head.length);
  const gz = gzipSync(Buffer.concat([len, head, Buffer.from(Uint32Array.from(list).buffer)]), { level: 9 });
  writeFileSync(`${ROOT}data/bin/${name}.bin`, gz);
  return `${(gz.length / 1024).toFixed(0)} KB gzipped`;
}
console.log(`under.bin: ground under roofs in ${pairs.length / 2} half-metre cells, ${write("under", pairs)}`);
console.log(`low.bin: steps, terraces and low walls in ${lows.length / 3} of them, ${write("low", lows)}`);
