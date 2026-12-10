// Offline: the up-facing triangles of every models/<CODE>/<CODE>.glb -> local/roof_tris.json
// ({ CODE: [[x,y,z, x,y,z, x,y,z], ...] } in model metres, y up), read by scripts/fit_roof_lean.py.
// Run: node bake/roofTris.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import * as THREE from "three";

const ROOT = new URL("../../", import.meta.url).pathname;
// three ships the Draco decoder as a plain script (no exports), so evaluate it for its factory
const src = readFileSync(new URL("../node_modules/three/examples/jsm/libs/draco/draco_decoder.js", import.meta.url), "utf8");
const D = await new Function("require", "__dirname", `${src}; return DracoDecoderModule;`)(() => ({}), ".")();

const out: Record<string, number[][]> = {};
for (const code of readdirSync(ROOT + "models").sort()) {
  const file = `${ROOT}models/${code}/${code}.glb`;
  if (code.startsWith("_") || !existsSync(file)) continue;
  const f = readFileSync(file), n = f.readUInt32LE(12), j = JSON.parse(f.toString("utf8", 20, 20 + n)), bin = f.subarray(20 + n + 8);
  const tris: number[][] = [];
  const visit = (ni: number, parent: THREE.Matrix4) => {
    const nd = j.nodes[ni], m = new THREE.Matrix4();
    if (nd.matrix) m.fromArray(nd.matrix);
    else m.compose(new THREE.Vector3(...(nd.translation ?? [0, 0, 0])), new THREE.Quaternion(...(nd.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(nd.scale ?? [1, 1, 1])));
    m.premultiply(parent);
    for (const pr of nd.mesh == null ? [] : j.meshes[nd.mesh].primitives) {
      const ext = pr.extensions?.KHR_draco_mesh_compression;
      if (!ext) throw new Error(`${code}: primitive without Draco`);
      const bv = j.bufferViews[ext.bufferView], buf = new D.DecoderBuffer(), dec = new D.Decoder(), mesh = new D.Mesh();
      const bytes = new Int8Array(bin.buffer, bin.byteOffset + (bv.byteOffset ?? 0), bv.byteLength);
      buf.Init(bytes, bytes.length);
      if (!dec.DecodeBufferToMesh(buf, mesh).ok()) throw new Error(`${code}: Draco decode failed`);
      const fa = new D.DracoFloat32Array(), ia = new D.DracoInt32Array(), V: THREE.Vector3[] = [];
      dec.GetAttributeFloatForAllPoints(mesh, dec.GetAttributeByUniqueId(mesh, ext.attributes.POSITION), fa);
      for (let i = 0; i < mesh.num_points(); i++) V.push(new THREE.Vector3(fa.GetValue(3 * i), fa.GetValue(3 * i + 1), fa.GetValue(3 * i + 2)).applyMatrix4(m));
      for (let t = 0; t < mesh.num_faces(); t++) {
        dec.GetFaceFromMesh(mesh, t, ia);
        const [a, b, c] = [0, 1, 2].map((k) => V[ia.GetValue(k)]);
        const nn = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (nn.length() > 1e-6 && nn.y > 0.9 * nn.length()) tris.push([a, b, c].flatMap((v) => v.toArray().map((x) => Math.round(x * 100) / 100)));
      }
      for (const o of [fa, ia, mesh, dec, buf]) D.destroy(o);
    }
    for (const c of nd.children ?? []) visit(c, m);
  };
  for (const r of j.scenes[j.scene ?? 0].nodes) visit(r, new THREE.Matrix4());
  out[code] = tris;
}
mkdirSync(ROOT + "local", { recursive: true });
writeFileSync(ROOT + "local/roof_tris.json", JSON.stringify(out));
console.log(`${Object.keys(out).length} models, ${Object.values(out).reduce((s, t) => s + t.length, 0)} roof triangles -> local/roof_tris.json`);
