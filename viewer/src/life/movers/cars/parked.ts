// The shade parked cars stand in, High only: the sky's light their bodies hide from the ground under and beside them, laid as for the moving
// ones (../shade.ts). The sun's shade is in the shadow maps already.
import type { Stage } from "../../../stage.ts";
import type { shades } from "../shade.ts";
import type { Shape } from "../shape.ts";

/** m from the eye out to which they have it (it is under a pixel dark beyond), and m the eye goes before they are picked again. */
const UNTIL = 160, STEP = 6;

export interface Parked { shape: Shape; x: number; z: number; turn: number }

/** Keeps `shade` under the lots' cars: `there` says whether the i-th stands there now. Call `changed` when that is not what it was. */
export function parkedShade(st: Pick<Stage, "camera" | "animate">, shade: Pick<ReturnType<typeof shades>, "mesh" | "begin" | "add" | "done">) {
  const geo = shade.mesh.geometry as unknown as { instanceCount: number };
  let cars: Parked[] = [], there: (i: number) => boolean = () => true, ex = Infinity, ez = 0;
  st.animate(() => {
    const n = geo.instanceCount, { x, z } = st.camera.position;
    if (!shade.begin()) return void (ex = Infinity);
    if (Math.hypot(x - ex, z - ez) < STEP) return void (geo.instanceCount = n); // where they stand holds; begin() has the light of now
    (ex = x), (ez = z);
    cars.forEach((c, i) => Math.hypot(c.x - x, c.z - z) < UNTIL && there(i) && shade.add(c.shape, c.x, c.z, Math.sin(c.turn), Math.cos(c.turn)));
    shade.done();
  });
  return {
    set(all: Parked[], stands: (i: number) => boolean) {
      (cars = all), (there = stands), (ex = Infinity);
    },
    changed: () => void (ex = Infinity),
  };
}
