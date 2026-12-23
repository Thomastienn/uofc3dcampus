// A built floor to the GPU before it is first drawn: its shaders, textures and shapes. Left to its first frame, that frame waits for all of them.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { paced, LetGo, type Pace, type Steps } from "../../paced";

/** Shaders kept for the next floor: three drops one with the last material that uses it, and every floor brings its own materials. */
const kept = new WeakSet<object>();
const LONGEST = 2000; // ms to wait for the shaders: a driver that never reports them built must not keep a floor back

/** Build the shaders of all under `root` beside the main thread, for a root not drawn yet. */
export const compiled = ({ renderer, scene, camera }: Pick<Stage, "renderer" | "scene" | "camera">, root: THREE.Object3D) =>
  Promise.race([renderer.compileAsync(root, camera, scene), new Promise((r) => setTimeout(r, LONGEST))]);

export function toGpu({ renderer, scene, camera }: Pick<Stage, "renderer" | "scene" | "camera">) {
  const plain = new THREE.Scene(), target = new THREE.WebGLRenderTarget(1, 1);
  plain.overrideMaterial = new THREE.MeshBasicMaterial();

  function* send(meshes: THREE.Mesh[]): Steps<void> {
    const seen = new Set<THREE.Texture>();
    for (const { material } of meshes) for (const t of Object.values(material)) if (t instanceof THREE.Texture && !seen.has(t)) {
      seen.add(t);
      renderer.initTexture(t);
      yield;
    }
    for (const m of meshes) {
      // drawn unseen by a stand-in with one plain material: three uploads what it draws
      const stand = m instanceof THREE.InstancedMesh ? Object.assign(new THREE.InstancedMesh(m.geometry, m.material, 0), { count: m.count, instanceMatrix: m.instanceMatrix, instanceColor: m.instanceColor }) : new THREE.Mesh(m.geometry, m.material);
      stand.frustumCulled = false;
      plain.add(stand);
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(plain, camera);
      renderer.setRenderTarget(was);
      plain.remove(stand);
      yield;
    }
  }

  return async (root: THREE.Object3D, pace: Pace, name: string) => {
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => { if (o instanceof THREE.Mesh && o.layers.mask) meshes.push(o); }); // a plan's parts are drawn by their batch (floorBatch.ts)
    if (!meshes.length) return;
    await compiled({ renderer, scene, camera }, root);
    if (pace.gone) throw new LetGo(name);
    for (const { material } of meshes) {
      // shortcut: a program's count of users is three-internal (WebGLPrograms); recheck on a three upgrade
      const { programs } = renderer.properties.get(material) as { programs?: Map<string, { usedTimes: number }> }; // a glass one has two: back faces, then front
      for (const p of programs?.values() ?? []) if (!kept.has(p)) kept.add(p), p.usedTimes++;
    }
    await paced(send(meshes), pace, name);
  };
}
