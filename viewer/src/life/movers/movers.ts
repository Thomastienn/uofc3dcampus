// What the moving things (train.ts, traffic.ts, birds.ts) share: a group shown only while they move, and their models.
import * as THREE from "three";
import { loadGlb } from "../../campus/exterior";
import { NO_AO } from "../../post";
import { reflectSky } from "../../lighting/sky";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { surface } from "../hooks";
import type { Stage } from "../../stage";
import type { ModelKind } from "../../ui/settings/models";

/** A group in kind's part (stage.ts), shown only from st.animate while that part shows, and hidden on every level change until the
 *  next frame. Where the scene holds still (dt 0) it stands frozen. step(t, dt) moves it each frame it
 *  shows; show(on) hears each switch. */
export function movers(st: Stage, kind: ModelKind, step: (t: number, dt: number) => void, show?: (on: boolean) => void) {
  const g = new THREE.Group();
  g.visible = false;
  const part = st.part(kind);
  part.add(g);
  const set = (on: boolean) => {
    if (g.visible === on) return;
    g.visible = on;
    show?.(on);
  };
  st.animate((t, dt) => {
    set(part.visible);
    if (!g.visible) return;
    step(t, dt);
    for (const o of g.children) o.userData.sort?.(st.camera.position); // farTier.ts
  });
  st.onLevel(() => set(false));
  return g;
}

/** A model's one mesh with its node transform baked in, at the full tier, as map/dressing.ts model() does. */
export async function glbMesh(url: string) {
  const root = await loadGlb(url);
  const one = root.getObjectByProperty("isMesh", true) as THREE.Mesh;
  root.updateMatrixWorld();
  // its own copy of the shared material: an instanced mesh on the buildings' material makes three look the shader up again
  // on every switch between the two, every frame
  return { geo: one.geometry.clone().applyMatrix4(one.matrixWorld), mat: surface(reflectSky((one.material as THREE.Material).clone())) };
}

const turn = new THREE.Euler(0, 0, 0, "YXZ");
/** Into m: a vehicle standing on the road at x, z, heading dx, dz (a propkit vehicle's front is local +z), pitched as the ground under
 *  its two ends (reach m either way) is; nod, lean: rad its body dips at the front and to its right over that. */
export function ride(st: Stage, m: THREE.Matrix4, x: number, z: number, dx: number, dz: number, reach: number, nod = 0, lean = 0) {
  const a = st.y(x + dx * reach, z + dz * reach), b = st.y(x - dx * reach, z - dz * reach);
  return m.makeRotationFromEuler(turn.set(nod - Math.atan2(a - b, 2 * reach), Math.atan2(dx, dz), lean)).setPosition(x, (a + b) / 2 + MAP_KINDS.road.y, z);
}

/** An instanced mesh of movers: no shadows or AO (both are static) and never culled (its instances move off any fixed bounds). */
export function fleet(geo: THREE.BufferGeometry, mat: THREE.Material, n: number) {
  const im = new THREE.InstancedMesh(geo, mat, n);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  im.layers.set(NO_AO);
  im.count = 0;
  return im;
}
