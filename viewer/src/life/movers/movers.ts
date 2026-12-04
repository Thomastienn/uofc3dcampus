// What the moving things (train.ts, traffic.ts, birds.ts) share: a group shown only while they move, and their models.
import * as THREE from "three";
import { loadGlb } from "../../campus/exterior";
import type { Stage } from "../../stage";
import type { ModelKind } from "../../ui/models";

/** A group in kind's part (stage.ts), shown only from st.animate while that part shows, and hidden on every level change until the
 *  next frame. Where the scene holds still (dt 0) it stands frozen, or hides if `holds` is false. step(t, dt) moves it each frame it
 *  shows; show(on) hears each switch. */
export function movers(st: Stage, kind: ModelKind, step: (t: number, dt: number) => void, show?: (on: boolean) => void, holds = true) {
  const g = new THREE.Group();
  g.visible = false;
  const part = st.part(kind);
  part.add(g);
  const set = (on: boolean) => {
    if (g.visible === on) return;
    g.visible = on;
    show?.(on);
  };
  st.animate((t, dt) => (set(part.visible && (holds || dt > 0)), g.visible && step(t, dt)));
  st.onLevel(() => set(false));
  return g;
}

/** A model's one mesh with its node transform baked in, at the full tier, as map/dressing.ts model() does. */
export async function glbMesh(url: string) {
  const root = await loadGlb(url);
  const one = root.getObjectByProperty("isMesh", true) as THREE.Mesh;
  root.updateMatrixWorld();
  return { geo: one.geometry.clone().applyMatrix4(one.matrixWorld), mat: one.material as THREE.Material };
}

/** An instanced mesh of movers: no shadows (the shadow map is static) and never culled (its instances move off any fixed bounds). */
export function fleet(geo: THREE.BufferGeometry, mat: THREE.Material, n: number) {
  const im = new THREE.InstancedMesh(geo, mat, n);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  im.count = 0;
  return im;
}
