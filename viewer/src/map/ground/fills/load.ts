// Loads the map (bake/ground.ts): the main campus's fills first, then the rest of the ground, its paint and what stands upright on it.
// That is all Very low shows; the scenery on it (dressing.ts) comes when Scenery is on, at once or the first time it is.
import * as THREE from "three";
import { readBin } from "../../../bin";
import { gotWalks } from "../../../explore/spawn";
import type { Road } from "../../../life/movers/lines";
import { addAll } from "../../../mesh";
import type { Stage } from "../../../stage";
import type { TerrainFile } from "../terrain";
import { meshes } from "./draw";
import type { Ask, Got } from "./unpack";

/** `heights`: the ground the stage has (setTerrain). Resolves when all is in that the Graphics settings ask for. */
export async function loadMap(st: Stage, heights: TerrainFile | null) {
  const { ground, redraw, graphics, onLevel, part } = st;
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
  const files = ["ground", "stops", "ground_far", "paint", "upright"], worker = new Worker(new URL("./unpack.ts", import.meta.url), { type: "module" });
  let all = () => {};
  const rest = new Promise<void>((done) => (all = done));
  await new Promise<void>((first, failed) => {
    let left = files.length;
    worker.onmessage = ({ data }: MessageEvent<Got>) => {
      if (data.error) console.warn(`no ${data.file}.bin: run npm run bake`, data.error);
      addAll(data.file === "stops" ? plain : ground, meshes(data));
      if (data.file === "ground") first();
      if (!--left) worker.terminate(), all();
      show();
    };
    worker.onerror = (e) => failed(new Error(e.message));
    worker.postMessage({ heights, files } satisfies Ask);
  });
  onLevel(async () => (show(), sync()));
  // where Explore can start: small, and not wanted before the map is drawn
  const walks = rest.then(() => readBin<{ paths: Road[] }>("/bin/walks.bin")).then(({ head }) => gotWalks(head.paths)).catch((e) => console.warn("no walks.bin: run npm run bake", e));
  await Promise.all([walks, sync()]);
}
