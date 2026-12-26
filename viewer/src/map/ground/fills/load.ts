// Loads the map (bake/ground.ts): the main campus's fills first, then the rest of the ground, its paint and what stands upright on it.
// That is all Very low shows; the scenery on it (dressing.ts) comes when Scenery is on, at once or the first time it is.
import * as THREE from "three";
import { readBin } from "../../../bin";
import { gotWalks } from "../../../explore/spawn";
import type { File, Fills } from "../../../first/unpack";
import { unpacked } from "../../../first/unpacked";
import type { Road } from "../../../life/movers/lines";
import { addAll } from "../../../mesh";
import type { Stage } from "../../../stage";
import type { Marks } from "../osmGround";
import { meshes } from "./draw";

/** `near`: the main campus's ground is on the map. `all`: so is the rest that the Graphics settings ask for, fetched once `rest` has settled. */
export function loadMap(st: Stage, rest: Promise<unknown>): { near: Promise<void>; all: Promise<unknown> } {
  const { ground, redraw, graphics, onLevel, part } = st;
  /** The bus stops in plain colours, in the place of their models (dressing.ts) while Scenery is off; and the routes and numbers on the signs of both. */
  const plain = new THREE.Group(), signs = new THREE.Group();
  part("stops").add(plain, signs);
  /** The paths' ends over the asphalt: High's kerbs take them away (../kerb/draw.ts). */
  const mouths = new THREE.Group();
  ground.add(mouths);
  let scenery: Promise<unknown> | undefined;
  /** The bus stops' models while Scenery is on, from when they are in; else the plain ones. */
  const show = () => {
    const models = part("stops").children.filter((o) => o !== plain && o !== signs);
    plain.visible = !graphics().scenery || !models.length;
    for (const o of models) o.visible = !plain.visible;
    st.renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  /** The scenery, if the settings now ask for it. */
  const sync = async () => {
    if (graphics().scenery) scenery ??= import("../dressing").then((m) => m.loadScenery(st, mouths, show)).catch((e) => ((scenery = undefined), console.error("scenery.bin", e)));
    await scenery;
  };
  const draw = (file: Exclude<File, "terrain" | "plain">, after?: Promise<unknown>) => unpacked(file, after).then((got: Fills) => (addAll({ stops: plain, mouths }[file as string] ?? ground, meshes(got)), show()))
    .catch((e) => console.warn(`no ${file}.bin: run npm run bake`, e)); // the map is optional: buildings load without it
  const near = draw("ground"), far = Promise.all((["mouths", "stops", "ground_far", "paint", "upright"] as const).map((f) => draw(f, rest)));
  // where Explore can start: small, and not wanted before the map is drawn
  const walks = far.then(() => readBin<{ paths: Road[] }>("/bin/walks.bin")).then(({ head }) => gotWalks(head.paths)).catch((e) => console.warn("no walks.bin: run npm run bake", e));
  const written = far.then(() => Promise.all([import("../stopSigns"), fetch("/marks.json").then((r) => r.json() as Promise<Pick<Marks, "stops">>)] as const))
    .then(([m, { stops }]) => (m.stopSigns(st, stops, signs), redraw())).catch((e) => console.warn("no writing on the bus stop signs", e));
  onLevel(async () => (show(), sync()));
  return { near, all: Promise.all([far, walks, written, rest.then(sync, sync)]) };
}
