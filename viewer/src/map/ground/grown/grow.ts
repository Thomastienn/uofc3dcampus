// One kind of tree grown branch by branch in the shape of its model: its skeleton (branching.ts, whorls.ts), then its skin (skin.ts).
import * as THREE from "three";
import type { Steps } from "../../../paced.ts";
import { rng } from "../instancing/foliage.ts";
import { branching } from "./branching.ts";
import { crownOf } from "./crown.ts";
import { HABITS } from "./habits.ts";
import { Skeleton, stubs, trunk } from "./skeleton.ts";
import { leaves, wood } from "./skin.ts";
import { whorls } from "./whorls.ts";

export interface Grown { wood: THREE.BufferGeometry; sizes: Float32Array; leaves: THREE.BufferGeometry | null }
/** One kind, from its model. bloom: 1, 2 for a kind that flowers (dressing.ts BLOOM). */
export function* grow(kind: string, model: THREE.BufferGeometry, evergreen: boolean, bloom: number, seed: number): Steps<Grown> {
  const h = HABITS[kind], r = rng(seed * 7919), c = crownOf(model);
  let s: Skeleton;
  if (h.whorl) s = yield* whorls(c, h, r);
  else if (h.cards) s = yield* branching(c, h, r);
  else {
    // a dead tree, its top snapped off
    s = new Skeleton();
    const line = trunk(c, c.top * 0.97, 0.3, r, 0.05);
    line.forEach((p, i) => s.grow(p, i - 1, c.trunk * (1 - 0.5 * (i / line.length))));
    s.r[line.length - 1] *= 0.25;
    stubs(s, line.length, h.stubs!, c.top * 0.25, c.top * 0.9, 1.7, r);
  }
  const { geo, sizes } = yield* wood(s, c, h, r, model);
  yield;
  const leafy = s.cards.length ? leaves(s, c, h, evergreen, r) : null;
  leafy?.setAttribute("bloom", new THREE.BufferAttribute(new Uint8Array(leafy.attributes.position.count).fill(bloom), 1));
  yield;
  return { wood: geo, sizes, leaves: leafy };
}
