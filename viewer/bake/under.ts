// Offline: the ground one can walk on under the exterior models (src/explore/under.ts) -> data/bin/under.bin, opened in Explore's outdoor
// map of roofs (src/explore/collision.ts). Run after models.ts: node bake/under.ts
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { collisions } from "../src/explore/collision.ts";
import { under } from "../src/explore/under.ts";
import { exteriorKind } from "../src/ui/settings/models.ts";
import { modelGround, ROOT, T } from "./groundFit.ts";

const models = readdirSync(ROOT + "models").filter((code) => !code.startsWith("_") && exteriorKind(code) === "buildings" && existsSync(`${ROOT}models/${code}/${code}.glb`)).sort().map((code) => {
  const { meshes, at } = modelGround(code), out: number[] = [];
  for (const { pos, tris } of meshes) for (const i of tris) for (let k = 0; k < 3; k++) out.push(at[k] + pos[3 * i + k]);
  return { code, tris: Float64Array.from(out) };
});
const map = collisions((f) => { for (const { code, tris: t } of models) for (let i = 0; i < t.length; i += 9) f(code, t[i], t[i + 2], t[i + 3], t[i + 5], t[i + 6], t[i + 8]); });
const pairs = map.covered(under(models.map((m) => m.tris), T.y));
const head = Buffer.from("{}  "), len = Buffer.alloc(4); // four bytes, so that the body starts on a multiple of four
len.writeUInt32LE(head.length);
const gz = gzipSync(Buffer.concat([len, head, Buffer.from(Uint32Array.from(pairs).buffer)]), { level: 9 });
mkdirSync(ROOT + "data/bin", { recursive: true });
writeFileSync(ROOT + "data/bin/under.bin", gz);
console.log(`under.bin: ground under roofs in ${pairs.length / 2} half-metre cells, ${(gz.length / 1024).toFixed(0)} KB gzipped`);
