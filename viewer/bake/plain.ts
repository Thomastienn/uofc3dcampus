// Offline: the low tier of every exterior model (data/models.json) without its materials -> data/bin/plain.bin, drawn at Very low by
// src/campus/exteriors/plain.ts, with the concrete under its walls (src/dev/feet.ts). Run after bake.ts and models.ts: node bake/plain.ts
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { ModelManifest } from "../../schema/model";
import { packShapes, STEP, type PlainHead, type Shape } from "../src/campus/exteriors/shapes.ts";
import { chained, lighter, welded } from "../src/campus/exteriors/simpler.ts";
import { modelPosition } from "../src/campus/model.ts";
import { feet } from "../src/dev/feet.ts";
import { tierUrl } from "../src/quality.ts";
import { baseY, glbMeshes, ROOT, T } from "./groundFit.ts";

const { models, tiers } = JSON.parse(readFileSync(`${ROOT}data/models.json`, "utf8")) as ModelManifest, low = new Set(tiers);
const codes: PlainHead["codes"] = [], shapes: Shape[] = [];
for (const m of models) {
  const walls = chained(lighter(glbMeshes(`${ROOT}data${tierUrl(m.url, "low", low)}`))), [x, , z] = modelPosition(m);
  // a bridge stands on its own piers. The strips are seen from both sides, so each is there twice
  const { strips, depth } = m.code.startsWith("BR_") ? { strips: [], depth: [] } : feet([{ pos: walls.pos.map((v) => v * STEP), tris: walls.tris }], [x, baseY(m.code, x, z), z], T.y);
  const foot = chained(welded([{ pos: depth.flatMap((y, i) => { const [ax, ay, az, bx, by, bz] = strips.slice(6 * i, 6 * i + 6); return [ax, ay, az, bx, by, bz, bx, y, bz, ax, y, az]; }),
    tris: depth.flatMap((_, i) => [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0].map((k) => 4 * i + k)) }]));
  shapes.push(walls, foot);
  codes.push([m.code, 0, 0, 0, 0]);
}
const { counts, bytes } = packShapes(shapes);
codes.forEach((c, i) => c.splice(1, 4, ...counts[2 * i], ...counts[2 * i + 1]));
const json = Buffer.from(JSON.stringify({ codes })), len = Buffer.alloc(4);
len.writeUInt32LE(json.length);
const gz = gzipSync(Buffer.concat([len, json, bytes]), { level: 9 }), sum = (k: 2 | 4) => codes.reduce((s, c) => s + c[k], 0);
writeFileSync(`${ROOT}data/bin/plain.bin`, gz);
console.log(`plain.bin: ${codes.length} models, ${sum(2)} triangles and ${sum(4)} under the walls, ${(gz.length / 1024).toFixed(0)} KB gzipped`);
