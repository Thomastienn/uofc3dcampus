// Offline: the interior prop glbs by name, wherever they live under models/_interior (flat old kits, or the per-area
// folders models/_interior/<area>/ of the authored layouts, docs: local/redo/INDOOR_AUTHORING.md), and what bake.ts and
// scripts/indoor.ts need of each: triangles and footprint. Names are unique across folders: models.ts copies them all flat
// into data/models/_interior/, where interior/propMeshes.ts loads them by name.
import { readdirSync, readFileSync } from "node:fs";
import * as THREE from "three";

export const INTERIOR = new URL("../../models/_interior/", import.meta.url).pathname;

/** name -> absolute glb path, for models/_interior/*.glb and models/_interior/<area>/*.glb. Throws on a name used twice. */
export function interiorGlbs(root = INTERIOR): Map<string, string> {
  const out = new Map<string, string>();
  const add = (dir: string) => {
    for (const f of readdirSync(dir).sort()) {
      if (!f.endsWith(".glb")) continue;
      const name = f.slice(0, -4);
      if (out.has(name)) throw new Error(`interior model ${name}: both ${out.get(name)} and ${dir}${f}`);
      out.set(name, dir + f);
    }
  };
  add(root);
  for (const d of readdirSync(root, { withFileTypes: true })) if (d.isDirectory() && !d.name.startsWith("_") && d.name !== "renders") add(`${root}${d.name}/`);
  return out;
}

export interface GlbInfo {
  tris: number;
  /** Bounds in the glb's own frame (+z = front, y up), metres. */
  min: [number, number, number];
  max: [number, number, number];
  /** Relative URIs (textures, buffers) outside the glb. */
  external: string[];
}

/** Triangles and bounds of a binary glTF, from its JSON chunk only (accessor min/max under each node's transform). */
export function glbInfo(file: string): GlbInfo {
  const b = readFileSync(file);
  if (b.toString("latin1", 0, 4) !== "glTF") throw new Error(`${file}: not a binary glTF`);
  const j = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  const box = new THREE.Box3();
  let tris = 0;
  const walk = (i: number, parent: THREE.Matrix4) => {
    const n = j.nodes[i], m = new THREE.Matrix4();
    if (n.matrix) m.fromArray(n.matrix);
    else m.compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1])));
    m.premultiply(parent);
    for (const p of n.mesh !== undefined ? j.meshes[n.mesh].primitives : []) {
      const pos = j.accessors[p.attributes.POSITION];
      tris += (p.indices !== undefined ? j.accessors[p.indices].count : pos.count) / 3;
      box.union(new THREE.Box3(new THREE.Vector3(...pos.min), new THREE.Vector3(...pos.max)).applyMatrix4(m));
    }
    for (const c of n.children ?? []) walk(c, m);
  };
  for (const r of j.scenes[j.scene ?? 0].nodes) walk(r, new THREE.Matrix4());
  const external = [...(j.images ?? []), ...(j.buffers ?? [])].map((x: { uri?: string }) => x.uri).filter((u): u is string => !!u && !u.startsWith("data:"));
  return { tris, min: box.min.toArray(), max: box.max.toArray(), external };
}

/** Infos of every interior glb, by name. */
export function interiorInfos(root = INTERIOR): Map<string, GlbInfo> {
  return new Map([...interiorGlbs(root)].map(([n, f]) => [n, glbInfo(f)]));
}
