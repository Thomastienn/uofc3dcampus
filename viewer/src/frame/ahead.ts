// The shaders of what only a view from near the ground draws, built beside the page once the map shows. A draw whose shader is not there yet stops
// the page until it is, and until the GPU has done all it was asked before: the first zoom to the street stood still for over half a second.
import * as THREE from "three";
import { onBuilt, onDressed } from "../life/hooks.ts";
import type { Stage } from "../stage";

type Drawing = Pick<Stage, "renderer" | "scene" | "camera">;
/** An object, and the material it will be drawn with. */
export type Look = [THREE.Object3D, THREE.Material];

const asks: (() => Promise<void>)[] = [];
/** Have f ask for shaders too (built), once the map shows and after each change of the graphics settings. */
export const beforehand = (f: () => Promise<void>) => void asks.push(f);

const idle = () => new Promise<unknown>((done) => ("requestIdleCallback" in globalThis ? requestIdleCallback(done, { timeout: 500 }) : setTimeout(done, 100))); // Safari has none

const texture = new THREE.WebGLRenderTarget(1, 1);
/** Build what draws the looks in scene, whose lights and fog are part of a shader: in the picture, or aside into a texture. */
export async function built({ renderer, scene, camera }: Drawing, looks: Look[], aside = false) {
  const drawn = looks.map(([o, material]) => Object.assign(Object.create(o) as THREE.Object3D, { material }));
  const all = Object.assign(new THREE.Group(), { traverse: (f: (o: THREE.Object3D) => void) => drawn.forEach(f) }), was = renderer.getRenderTarget();
  if (aside) renderer.setRenderTarget(texture);
  const ready = renderer.compileAsync(all, camera, scene);
  renderer.setRenderTarget(was);
  await ready;
  // the first use of a shader asks where its inputs are, and waits for the answer: now, not while the camera moves
  // shortcut: a material's programs are three-internal (WebGLRenderer); recheck on a three upgrade
  for (const m of new Set(looks.map(([, m]) => m))) for (const p of (renderer.properties.get(m) as { programs?: Map<string, { getUniforms(): unknown; getAttributes(): unknown }> }).programs?.values() ?? []) {
    await idle();
    p.getUniforms();
    p.getAttributes();
  }
}

const THROWN = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
/** The view of a depth material for each kind, kept: three holds on to the shaders of each it has met. */
const plain = new THREE.MeshDepthMaterial(), views = new Map<string, THREE.MeshDepthMaterial>();
/** What throws shadows, one of each kind, with what three draws it into the shadow map with (WebGLShadowMap getDepthMaterial). */
export function throwers(scene: THREE.Scene): Look[] {
  const kinds = new Map<string, Look>();
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.castShadow) return;
    for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
      const own = o.customDepthMaterial ?? plain, side = m.shadowSide ?? THROWN[m.side], b = o as Partial<THREE.BatchedMesh & THREE.InstancedMesh> & { _colorsTexture?: unknown };
      const key = [own.uuid, side, m.map?.channel, m.alphaMap?.channel, m.alphaTest > 0, b.isBatchedMesh, !!b._colorsTexture, b.isInstancedMesh, !!b.instanceColor, ...Object.keys(o.geometry.attributes).sort()].join();
      if (kinds.has(key)) continue;
      const view = views.get(key) ?? (Object.create(own) as THREE.MeshDepthMaterial); // not a copy: three sets these on the one material before each draw
      views.set(key, Object.assign(view, { side, map: m.map ?? null, alphaMap: m.alphaMap ?? null, alphaTest: m.alphaTest }));
      kinds.set(key, [o, view]);
    }
  });
  return [...kinds.values()];
}

/** What has not been drawn yet, as the kerbs hidden from afar, one of each material. */
function unseen({ renderer, scene }: Drawing): Look[] {
  const found = new Map<THREE.Material, Look>();
  scene.traverse((o) => {
    for (const m of [(o as THREE.Mesh).material ?? []].flat()) if (!found.has(m) && !(renderer.properties.get(m) as { currentProgram?: unknown }).currentProgram) found.set(m, [o, m]);
  });
  return [...found.values()];
}

/** The scenes the shadow maps are drawn as: three does it before it looks for this drawing's lights, so with those of the one before, which are none after the lawns' map (lawnMap.ts). */
const shadowed = (scene: THREE.Scene) => [Object.assign(Object.create(scene) as THREE.Scene, { fog: null }), new THREE.Scene().add(Object.assign(new (class extends THREE.Light {})(), { castShadow: true }))];

/** Ask for all of them: now, as models come in, and after each change of the graphics settings. */
export function buildAhead(st: Drawing & Pick<Stage, "rendered" | "onLevel" | "graphics">) {
  let asked = false;
  const again = async () => {
    if (asked) return;
    asked = true;
    await st.rendered(); // what the settings in use changed is in by then
    await idle();
    asked = false;
    if (!st.graphics().lighting || st.graphics().ultra) return;
    await Promise.all([built(st, unseen(st)), ...shadowed(st.scene).map((scene) => built({ ...st, scene }, throwers(st.scene), true)), ...asks.map((f) => f())]);
  };
  void again();
  st.onLevel(() => void again());
  onBuilt(() => void again());
  onDressed(() => void again());
}
