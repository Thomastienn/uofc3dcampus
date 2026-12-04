// A few animals on the main campus lawns: ground squirrels, magpies, a white-tailed jackrabbit or two and a small gaggle of
// Canada geese, each out in its season and time of day. Kept sparse on purpose (about two dozen in all), so it reads as a
// campus, not a zoo. Each species is one instanced draw call; they wander (wander.ts) and stand frozen where the scene holds still.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { daylight, season, sunAt, winter } from "../clock";
import { lookDate, onClock } from "../hooks";
import { fleet, glbMesh, movers } from "../movers/movers";
import { wander, type Gait, type Lawn } from "./wander";

/** Open lawns (OSM grass less paths and roads), centre x, z and radius in m, by the largest circle each holds (2026 OSM). */
const LAWNS: Lawn[] = [
  [171, 327, 30], [426, -3, 20], [-229, -241, 19], [-266, -331, 20], [405, -182, 17], [-135, 350, 15], [316, -63, 17],
  [-612, 81, 55], // the open field west of the residences
];

interface Species {
  /** Model in models/_animals (build_animals.py), life size, front local +z, feet at y 0. */
  kind: "gopher" | "magpie" | "hare" | "goose";
  gait: Gait;
  /** Lawn index and how many on it. */
  on: [number, number][];
  /** Out at this date (the scene's, as the Time of day and Seasons switches pin it). */
  out: (d: Date, light: number) => boolean;
  /** Nose-down tilt (rad, negative sits up) while still, s into its stop; seed varies it per animal. */
  pose: (still: number, seed: number) => number;
}

const SPECIES: Species[] = [
  { // Richardson's ground squirrels: up from hibernation in spring, back down by fall; sit up on their haunches to look round
    kind: "gopher", gait: { speed: 3, reach: 5, rest: 9, hop: 0.03, hops: 6 },
    on: [[0, 3], [1, 2], [2, 2], [4, 2], [7, 3]],
    out: (d, light) => light > 0.3 && (season(d) === "spring" || season(d) === "summer"),
    pose: (s) => -1.1 * Math.min(1, s * 3),
  },
  { // black-billed magpies: all year, by day; hop about and peck
    kind: "magpie", gait: { speed: 1.2, reach: 4, rest: 5, hop: 0.06, hops: 3 },
    on: [[0, 2], [3, 1], [5, 1], [7, 2]],
    out: (_, light) => light > 0.3,
    pose: (s, seed) => 0.7 * Math.max(0, Math.sin(s * 3 + seed)) ** 6,
  },
  { // white-tailed jackrabbits: all year, day and night; long bounds, then sit a good while
    kind: "hare", gait: { speed: 4, reach: 8, rest: 14, hop: 0.25, hops: 2.5 },
    on: [[2, 1], [5, 1], [6, 1], [7, 2]],
    out: () => true,
    pose: () => 0,
  },
  { // Canada geese: spring to fall, by day; a slow graze
    kind: "goose", gait: { speed: 0.4, reach: 4, rest: 10, hop: 0, hops: 0 },
    on: [[0, 4]],
    out: (d, light) => light > 0.3 && season(d) !== "winter",
    pose: (s, seed) => 0.35 * Math.min(1, s) * 0.5 * (1 + Math.sin(s * 0.4 + seed)),
  },
];
const HARE_COAT = { summer: new THREE.Color(0x8c7c68), winter: new THREE.Color(0xf2f2f0) };
/** Over life size, as the birds (movers/birds.ts): true size is a speck from the usual camera height. */
const SIZE = 1.5;

export function animals(st: Stage) {
  const m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, "YXZ");
  const herds: { sp: Species; n: number; im: THREE.InstancedMesh; each: Lawn[] }[] = [];
  const g = movers(st, "animals", (t) => {
    for (const { sp, im, each } of herds) {
      if (!im.count) continue;
      each.forEach((l, i) => {
        const seed = 31 * SPECIES.indexOf(sp) + i;
        const p = wander(l, sp.gait, seed, t);
        const tilt = p.still < 0 ? 0 : sp.pose(p.still, seed);
        e.set(tilt, p.heading, 0);
        // on the grass fill, as the map's trees stand (map/ground/dressing.ts); sitting up (tilt < 0) pivots at the feet, so lift the rear back out of the ground
        const y = st.y(p.x, p.z) + MAP_KINDS.grass.y + p.lift + 0.18 * Math.sin(Math.max(0, -tilt));
        im.setMatrixAt(i, m.makeRotationFromEuler(e).setPosition(p.x, y, p.z));
      });
      im.instanceMatrix.needsUpdate = true;
    }
  });
  const update = () => {
    const d = lookDate(), light = daylight(sunAt(d).elevation);
    for (const h of herds) {
      h.im.count = h.sp.out(d, light) ? h.n : 0;
      // the jackrabbit model is near-white: its instance colour is the coat, white in winter
      if (h.sp.kind === "hare") for (let i = 0; i < h.n; i++) h.im.setColorAt(i, winter(d) > 0.5 ? HARE_COAT.winter : HARE_COAT.summer);
      if (h.im.instanceColor) h.im.instanceColor.needsUpdate = true;
    }
    st.redraw();
  };
  Promise.all(SPECIES.map((sp) => glbMesh(`/models/_animals/${sp.kind}.glb`))).then((ms) => {
    ms.forEach(({ geo, mat }, k) => {
      const sp = SPECIES[k], n = sp.on.reduce((a, [, c]) => a + c, 0);
      const im = fleet(geo.scale(SIZE, SIZE, SIZE), mat, n);
      herds.push({ sp, n, im, each: sp.on.flatMap(([l, c]) => Array.from({ length: c }, () => LAWNS[l])) });
      g.add(im);
    });
    update();
    setInterval(update, 60e3);
    onClock(update);
  });
  const at = new THREE.Matrix4();
  return {
    /** ?dev: where the k-th animal out is (counting round all species), or null with none showing. */
    spot(k: number) {
      const out = g.visible ? herds.flatMap((h) => Array.from({ length: h.im.count }, (_, i) => [h.im, i] as const)) : [];
      if (!out.length) return null;
      const [im, i] = out[k % out.length];
      im.getMatrixAt(i, at);
      return new THREE.Vector3().setFromMatrixPosition(at);
    },
  };
}
