// Offline: what stands under the exterior models' walls (src/dev/feet.ts, against data/terrain.json) -> data/bin/feet.bin,
// drawn by src/campus/exteriors/footings.ts. Run after models.ts: node bake/feet.ts
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { STRIP, type Feet } from "../src/campus/exteriors/footings.ts";
import { feet } from "../src/dev/feet.ts";
import type { P3 } from "../src/dev/groundAudit.ts";
import { modelGround, ROOT, T } from "./groundFit.ts";

const codes: Feet["codes"] = [], cm: number[] = [];
for (const code of readdirSync(ROOT + "models").sort()) {
  if (/^(_|BR_)/.test(code) || !existsSync(`${ROOT}models/${code}/${code}.glb`)) continue; // a bridge stands on its own piers
  const { meshes, at } = modelGround(code), { strips, depth } = feet(meshes, at as P3, T.y);
  if (!depth.length) continue;
  codes.push([code, depth.length]);
  depth.forEach((low, i) => cm.push(...[...strips.slice(6 * i, 6 * i + 6), low].map((v) => Math.round(v * 100))));
}
const json = Buffer.from(JSON.stringify({ codes })), pad = Buffer.alloc((4 - (json.length % 4)) % 4, " ");
const len = Buffer.alloc(4);
len.writeUInt32LE(json.length + pad.length);
const gz = gzipSync(Buffer.concat([len, json, pad, Buffer.from(Int16Array.from(cm).buffer)]), { level: 9 });
mkdirSync(ROOT + "data/bin", { recursive: true });
writeFileSync(ROOT + "data/bin/feet.bin", gz);
console.log(`feet.bin: ${cm.length / STRIP} strips under ${codes.length} models, ${(gz.length / 1024).toFixed(0)} KB gzipped`);
