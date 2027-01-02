// The plants in pots, which the models have as a few flat green faces. On High a real shrub (dressing.ts) stands in their place.
import * as THREE from "three";
import { isLeaf, overTrim } from "../../../life/nature/kinds.ts";

/** Each kind of pot: how tall its shrub is, and how high over the floor it grows, m. Its stub of a trunk ends inside the pot. */
export const POTS: Record<string, [number, number]> = { tub_concrete: [0.6, 0.53], planter_round: [0.8, 0.8] };

/** A pot's model g, changed in place: without its leaves on High, and with leaves as dull as the hedges' on the other levels. */
export function potted(g: THREE.BufferGeometry, high: boolean) {
  const tint = g.attributes.color, at = g.index!;
  const leaf = Array.from({ length: tint.count }, (_, v) => isLeaf(overTrim([tint.getX(v), tint.getY(v), tint.getZ(v)])));
  if (high) g.setIndex(Array.from(at.array).filter((_, i) => !leaf[at.getX(3 * Math.floor(i / 3))]));
  else leaf.forEach((is, v) => is && tint.setXYZ(v, 0.6 * tint.getX(v), 0.5 * tint.getY(v), 0.5 * tint.getZ(v)));
  return g;
}
