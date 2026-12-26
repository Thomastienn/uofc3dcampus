// Offline: the low tier of every exterior model (data/models.json) without its materials -> data/bin/plain.bin, drawn at Very low by
// src/campus/exteriors/plain.ts, with the concrete under its walls (src/dev/feet.ts). And where on those walls the entrances are
// (data/entrances.json) -> data/shutters.json, for src/campus/closedLook.ts. Run after bake.ts and models.ts: node bake/plain.ts
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import * as THREE from "three";
// @ts-expect-error @types/three leaves this module out
import { MeshoptSimplifier } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import type { ModelManifest } from "../../schema/model";
import { onWall, REACH, type Entrance } from "../src/campus/closedLook.ts";
import { packShapes, STEP, type PlainHead, type Shape } from "../src/campus/exteriors/shapes.ts";
import { modelPosition } from "../src/campus/model.ts";
import { feet } from "../src/dev/feet.ts";
import { tierUrl } from "../src/quality.ts";
import { baseY, glbMeshes, read, ROOT, T } from "./groundFit.ts";

const SLACK = 0.02; // m a surface may move: flat walls lose the seams between their panels; at 0.05 the legs of bike racks went too
await MeshoptSimplifier.ready;

/** The meshes as one shape: corners at one place are one corner, whatever their materials. */
function welded(meshes: { pos: number[]; tris: number[] }[]): Shape {
  const at = new Map<string, number>(), pos: number[] = [], tris: number[] = [];
  for (const m of meshes) {
    const ids = Array.from({ length: m.pos.length / 3 }, (_, i) => {
      const p = m.pos.slice(3 * i, 3 * i + 3).map((v) => Math.round(v / STEP)), key = p.join();
      if (p.some((v) => Math.abs(v) > 32767)) throw new Error("a model reaches past the int16 range: raise STEP");
      return at.get(key) ?? (at.set(key, at.size), pos.push(...p), at.size - 1);
    });
    for (let i = 0; i < m.tris.length; i += 3) {
      const [a, b, c] = m.tris.slice(i, i + 3).map((k) => ids[k]);
      if (a !== b && b !== c && c !== a) tris.push(a, b, c);
    }
  }
  return { pos, tris };
}
const lighter = ({ pos, tris }: Shape): Shape =>
  ({ pos, tris: [...MeshoptSimplifier.simplify(Uint32Array.from(tris), Float32Array.from(pos, (v) => v * STEP), 3, 0, SLACK, ["ErrorAbsolute"])[0]] });

/** The triangles in an order where each shares corners with the few before it: the corner numbers are then small and gzip well. */
function chained({ pos, tris }: Shape): Shape {
  const at = new Map<number, number[]>(), used = new Set<number>(), when = new Map<number, number>(), out: number[] = [];
  tris.forEach((v, i) => at.get(v)?.push(i - (i % 3)) ?? at.set(v, [i - (i % 3)]));
  let recent: number[] = [], first = 0, now = 0;
  while (out.length < tris.length) {
    let next = -1, best = 0;
    for (const v of recent) for (const t of at.get(v)!) {
      if (used.has(t)) continue;
      const score = [0, 1, 2].reduce((s, k) => s + (when.has(tris[t + k]) ? 0.5 + 1 / (1 + now - when.get(tris[t + k])!) : 0), 0);
      if (score > best) (best = score), (next = t);
    }
    if (next < 0) {
      while (used.has(first)) first += 3;
      next = first;
    }
    used.add(next);
    for (const v of tris.slice(next, next + 3)) out.push(v), when.set(v, now++), (recent = [...recent.filter((r) => r !== v), v].slice(-12));
  }
  return { pos, tris: out };
}

const { models, tiers } = JSON.parse(readFileSync(`${ROOT}data/models.json`, "utf8")) as ModelManifest, low = new Set(tiers);
const codes: PlainHead["codes"] = [], shapes: Shape[] = [];
for (const m of models) {
  const walls = chained(lighter(welded(glbMeshes(`${ROOT}data${tierUrl(m.url, "low", low)}`)))), [x, , z] = modelPosition(m);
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

const walls = models.map((m, i) => {
  const { pos, tris } = shapes[2 * i], [x, , z] = modelPosition(m);
  const mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v * STEP), 3)).setIndex(tris));
  mesh.position.set(x, baseY(m.code, x, z), z);
  mesh.updateMatrixWorld();
  return mesh;
});
const ray = new THREE.Raycaster();
ray.far = REACH + 1;
const hit = (from: THREE.Vector3, dir: THREE.Vector3) => (ray.set(from, dir), ray.intersectObjects(walls, false)[0]?.distance ?? null);
const doors = Object.entries(read("data/entrances.json") as Record<string, Entrance[]>).map(([b, list]) =>
  [b, list.map((e) => onWall(e, baseY(b, e[0], e[1]) + e[4] + 1.2, hit).map((v) => Math.round(v * 1000) / 1000))]);
writeFileSync(`${ROOT}data/shutters.json`, JSON.stringify(Object.fromEntries(doors)));
