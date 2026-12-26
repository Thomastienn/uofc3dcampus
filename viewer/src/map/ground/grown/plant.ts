// Plants the grown trees (near.ts) over the map's far crowns: grows each kind in short turns while the page goes on, then shows them all at once.
import * as THREE from "three";
import { LetGo, paced, type Pace } from "../../../paced.ts";
import type { Stage } from "../../../stage";
import type { Copy } from "../instancing/tierBatch.ts";
import type { Variant } from "../instancing/variants.ts";
import { barkTexture, woodMaterial, woodShadow } from "./bark.ts";
import { leafMaterial, leafShadows } from "./leafLook.ts";
import { grow, type Grown } from "./grow.ts";
import { nearTrees } from "./near.ts";
import { drawSheet } from "./sheet.ts";

type Kind = { variant: Variant; model: THREE.BufferGeometry; evergreen: boolean; bloom: number };
/** The pictures and materials, made once. */
let made: Promise<{ wood: THREE.Material; leaves: THREE.Material; woodShadow: THREE.Material; leafShadow: THREE.Material }> | undefined;
/** Each kind as grown, kept: its model never changes. */
const grown = new Map<string, Grown>();
let look: ((c: THREE.Camera) => void) | undefined;

export async function plantNear(st: Stage, kinds: Kind[], copies: Copy[], far: THREE.BatchedMesh, pace: Pace) {
  made ??= (async () => {
    const bark = barkTexture(st.redraw), sheet = await paced(drawSheet(), {}, "tree sheet");
    await bark.ready.catch((e) => console.warn("no bark", e)); // plain bark then
    return { wood: woodMaterial(bark.texture), leaves: leafMaterial(sheet, !!st.renderer.getContextAttributes()?.antialias), woodShadow: woodShadow(), leafShadow: leafShadows(sheet) };
  })();
  try {
    const mats = await made;
    for (const [i, { variant: { kind }, model, evergreen, bloom }] of kinds.entries())
      if (!grown.has(kind)) grown.set(kind, await paced(grow(kind, model, evergreen, bloom, i + 1), pace, "tree"));
    if (pace.gone) return null;
    const near = nearTrees(kinds.map((k) => grown.get(k.variant.kind)!), copies, mats, far);
    if (!look) st.animate(() => look?.(st.camera));
    look = near.look;
    look(st.camera);
    // the far crowns fade where the grown trees take over (life/nature/trees.ts)
    const crown = far.material as THREE.Material;
    (crown.defines ??= {}).TREE_GROWN = "";
    crown.needsUpdate = true;
    st.part("trees").add(near.wood, near.leaves);
    return () => {
      for (const b of [near.wood, near.leaves]) b.removeFromParent(), b.dispose();
      if (look === near.look) look = undefined;
    };
  } catch (e) {
    if (e instanceof LetGo) return null;
    throw e;
  }
}
