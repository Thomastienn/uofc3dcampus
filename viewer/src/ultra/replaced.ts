// What the photo city draws itself, left out when the app's scene goes over it. It still casts the app's shadows, so a bus or an open
// floor is shaded by the buildings round it.
import * as THREE from "three";
import type { ModelKind } from "../ui/models";

/** Scene objects by name, and the part(kind) groups. */
const NAMES = new Set(["exterior", "sky", "shadow catcher"]), KINDS: ModelKind[] = ["surroundings", "trees", "cars"];
/** On the ground, but the app's alone (life/winter/banks.ts); the land, map fills and building pads beside it are the city's. */
export const SNOWBANKS = "snowbanks";

/** past: the map shows a past year, whose counted cars only the app has. */
export function replaced(scene: THREE.Scene, ground: THREE.Group, parts: Map<ModelKind, THREE.Group>, past: boolean) {
  const own = new Set<THREE.Object3D>([...parts].filter(([k]) => !KINDS.includes(k) || (past && k === "cars")).map(([, g]) => g));
  return [...scene.children.filter((o) => NAMES.has(o.name)), ...ground.children.filter((o) => !own.has(o) && o.name !== SNOWBANKS)].filter((o) => o.visible);
}

/** Draw the scene without `out`, which still casts shadows: three lists what to draw before it renders the shadow map, so they come
 *  back as the sun's shadow camera is set up. */
export function renderWithout(out: THREE.Object3D[], sun: THREE.DirectionalLight, render: () => void) {
  const { shadow } = sun, aim = shadow.updateMatrices, show = () => out.forEach((o) => (o.visible = true));
  out.forEach((o) => (o.visible = false));
  shadow.updateMatrices = (...a) => (show(), aim.apply(shadow, a));
  try {
    render();
  } finally {
    shadow.updateMatrices = aim;
    show();
  }
}
