// Ground fit of built models: how far a model's bottom floats above, or sinks under, the drawn ground (data/terrain.json),
// placed the way the viewer places it (stage.ts baseY). Read-only. Also the model part of bake/auditGround.ts.
// The lawn lies 0.25 m under that ground (MAP_KINDS); bake/feet.ts covers a foot that ends so close over it.
// Usage: node bake/groundFit.ts CODE [CODE ...]   (npm run check:ground -- CODE)
// Exits 1 if any model (BR_* bridges skipped) floats or sinks more than FLAG m: walls stop short of the ground, or the ground covers them.
// shortcut: measured against the drawn 16 m terrain, not the 1 m LiDAR ground (not in the repo), so a float can be a
// terrain fault (terrain too low there) rather than a model fault; check lidar_heights.py before changing the model.
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { latLonToWorld } from "../src/campus/model.ts";
import { bottomEdges, bottomGap, columnMin } from "../src/dev/groundAudit.ts";
import { terrain, type TerrainFile } from "../src/map/ground/terrain.ts";

export const ROOT = new URL("../../", import.meta.url).pathname;
export const FLAG = 0.5; // m off the ground
export const read = (f: string) => JSON.parse(readFileSync(ROOT + f, "utf8"));
export const T = terrain(read("data/terrain.json") as TerrainFile);
export const baseY = (code: string, x: number, z: number) => T.base(code) ?? T.y(x, z); // stage.ts baseY

// three is "type": "module", so require() reads this CommonJS file as ESM and exports nothing: run its source instead
const DRACO = createRequire(import.meta.url).resolve("three/examples/jsm/libs/draco/gltf/draco_decoder.js");
const draco = await new Function("require", "__filename", "__dirname", readFileSync(DRACO, "utf8") + "\nreturn DracoDecoderModule;")(
  createRequire(DRACO), DRACO, dirname(DRACO))();

/** Local positions and triangle indices of every primitive of a .glb.
 *  looks: with each corner's place on the trim sheet (uv) and tint (col, rgba).
 *  shortcut: node transforms are ignored, the models (modelkit export) have none; upgrade if one ever does. */
export function glbMeshes(file: string, looks = false) {
  const b = readFileSync(file), n = b.readUInt32LE(12);
  const j = JSON.parse(b.toString("utf8", 20, 20 + n)), bin = b.subarray(28 + n);
  const out: { pos: number[]; tris: number[]; uv?: number[]; col?: number[]; mat?: string }[] = [];
  for (const m of j.meshes)
    for (const p of m.primitives) {
      const ext = p.extensions?.KHR_draco_mesh_compression;
      if (!ext) throw new Error(`${file}: primitive without Draco (bake/models.ts expects Draco)`);
      const v = j.bufferViews[ext.bufferView], data = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
      const dec = new draco.Decoder(), mesh = new draco.Mesh(), arr = new draco.DracoFloat32Array(), face = new draco.DracoInt32Array();
      if (!dec.DecodeArrayToMesh(data, data.byteLength, mesh).ok()) throw new Error(`${file}: Draco decode failed`);
      dec.GetAttributeFloatForAllPoints(mesh, dec.GetAttributeByUniqueId(mesh, ext.attributes.POSITION), arr);
      const pos = Array.from({ length: mesh.num_points() * 3 }, (_, i) => arr.GetValue(i)), tris: number[] = [];
      for (let f = 0; f < mesh.num_faces(); f++) dec.GetFaceFromMesh(mesh, f, face), tris.push(face.GetValue(0), face.GetValue(1), face.GetValue(2));
      const more = (name: string, n: number) => {
        const a = new draco.DracoFloat32Array();
        dec.GetAttributeFloatForAllPoints(mesh, dec.GetAttributeByUniqueId(mesh, ext.attributes[name]), a);
        const v = Array.from({ length: mesh.num_points() * n }, (_, i) => a.GetValue(i));
        draco.destroy(a);
        return v;
      };
      out.push({ pos, tris, ...(looks && { uv: more("TEXCOORD_0", 2), col: more("COLOR_0", 4), mat: j.materials[p.material].name as string }) });
      for (const o of [dec, mesh, arr, face]) draco.destroy(o);
    }
  return out;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** A model's hi .glb placed in the world, and its bottom float / sink (m) against the drawn ground. */
export function modelGround(code: string) {
  const meta = read(`models/${code}/meta.json`), ms = glbMeshes(`${ROOT}models/${code}/${code}.glb`);
  const [x, z] = latLonToWorld(...(meta.centroid_latlon as [number, number])), y = baseY(code, x, z);
  const min = Math.min(...ms.map((m) => Math.min(...m.pos.filter((_, i) => i % 3 === 1))));
  const g = bottomGap(ms.flatMap((m) => bottomEdges(m, [x, y, z], min)), y, T.y, columnMin(ms, [x, y, z]));
  return { meta, meshes: ms, at: [x, y, z],
    row: { code, on: T.base(code) === undefined ? "origin" : "base", y: r2(y), float: r2(g.float), sink: r2(g.sink), floatAt: g.floatAt.map(Math.round), sinkAt: g.sinkAt.map(Math.round) } };
}

if (import.meta.main) {
  const codes = process.argv.slice(2);
  if (!codes.length) throw new Error("usage: node bake/groundFit.ts CODE [CODE ...]");
  let bad = 0;
  for (const code of codes) {
    if (code.startsWith("BR_")) { console.log(`skip ${code}: bridge, its deck floats by design (auditGround.ts table b. checks the deck)`); continue; }
    if (!existsSync(`${ROOT}models/${code}/${code}.glb`)) { console.log(`FAIL ${code}: no built glb`); bad++; continue; }
    const r = modelGround(code).row, hit = r.float > FLAG || r.sink > FLAG;
    bad += +hit;
    console.log(`${hit ? "FAIL" : "ok  "} ${code}: float ${r.float} m at ${r.floatAt}, sink ${r.sink} m at ${r.sinkAt} (world x,z; y ${r.y} on ${r.on})`);
  }
  if (bad) console.error(`${bad} of ${codes.filter((c) => !c.startsWith("BR_")).length} models off the ground by more than ${FLAG} m`), (process.exitCode = 1);
}
