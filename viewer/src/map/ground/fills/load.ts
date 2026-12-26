// Loads the map (bake/ground.ts): the main campus's fills first, then the rest of the ground, its paint and what stands upright on it.
// That is all Very low shows; the scenery on it (dressing.ts) comes when Scenery is on, at once or the first time it is.
import * as THREE from "three";
import { addAll } from "../../../mesh";
import type { Stage } from "../../../stage";
import { readGround } from "./draw";

const rest = (e: unknown) => console.warn("part of the map is missing: run npm run bake", e);

/** Resolves when all is in that the Graphics settings ask for. */
export async function loadMap(st: Stage) {
  const { ground, y, redraw, graphics, onLevel, part } = st;
  // drawn as each comes, but unpacked one at a time, the nearest first, with the page free in between
  const files = ["ground", "stops", "ground_far", "paint", "upright"].map((f) => fetch(`/bin/${f}.bin`));
  for (const f of files) f.catch(() => {}); // told of below, in its turn
  const add = async (i: number, to: THREE.Object3D) => (addAll(to, await readGround(files[i], y)), redraw());
  await add(0, ground);
  /** The bus stops in plain colours, in the place of their models (dressing.ts) while Scenery is off. */
  const plain = new THREE.Group();
  part("stops").add(plain);
  let scenery: Promise<unknown> | undefined;
  const show = () => {
    for (const o of part("stops").children) o.visible = (o === plain) !== (graphics().scenery && !!scenery);
    st.renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  /** The scenery, if the settings now ask for it. */
  const sync = async () => {
    if (graphics().scenery) scenery ??= import("../dressing").then((m) => m.loadScenery(st)).catch((e) => ((scenery = undefined), console.error("scenery.bin", e)));
    await scenery;
    show();
  };
  onLevel(async () => (show(), sync()));
  await Promise.all([sync(), (async () => {
    await add(1, plain).catch(rest);
    for (const i of [2, 3, 4]) await add(i, ground).catch(rest);
    st.renderer.shadowMap.needsUpdate = true;
  })()]);
}
