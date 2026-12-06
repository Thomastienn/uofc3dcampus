// Sidewalk plows clearing the campus paths while snow lies: three all day, all six out in the morning round. They follow
// the footways and cycleways (movers/lines.ts paths) slowly, going straight on more often than turning, never doubling back
// but at a dead end.
import * as THREE from "three";
import { MAP_KINDS } from "../../map/ground/osmGround";
import type { Stage } from "../../stage";
import { lookDate } from "../hooks";
import { pickNext, roadGraph, type Graph } from "../movers/cars/graph";
import { mapLines } from "../movers/lines";
import { fleet, glbMesh, movers } from "../movers/movers";
import { sample } from "../movers/path";
import { snowU } from "./snow";

const SPEED = 2.4; // m/s, a brisk walk with the blade down
const EASE = 4; // 1/s: how fast the drawn plow closes on its pose, rounding the corners
/** Where each plow starts (x east, z south, m), spread over the main campus; the first DAY stay out all day. */
const STARTS = [[0, 0], [250, -60], [-300, -150], [-200, 250], [300, 250], [100, -350]];
const DAY = 3;
const MORNING = [5, 12]; // h the whole crew is out

export function plows(st: Stage) {
  let g: Graph | null = null, im: THREE.InstancedMesh | undefined, asked = false;
  const units = STARTS.map(() => ({ e: -1, s: 0, x: 0, z: 0, y: 0, fresh: true }));
  const o = [0, 0, 0, 0], m = new THREE.Matrix4();
  const group = movers(st, "traffic", (_t, dt) => {
    if (!snowU.value) return void (im && (im.count = 0));
    if (!asked) (asked = true), load().catch((e) => console.warn("no sidewalk plow", e));
    if (!g || !im) return;
    const h = lookDate().getHours(), k = 1 - Math.exp(-EASE * dt);
    im.count = h >= MORNING[0] && h < MORNING[1] ? units.length : DAY;
    units.slice(0, im.count).forEach((u, i) => {
      const E = g!.edges;
      u.s += SPEED * Math.min(dt, 0.1);
      // shortcut: a path cut at the map's edge (no next) sends the plow back to its start edge, out of sight that far out
      while (u.s > E[u.e].p.len) (u.s -= E[u.e].p.len), (u.e = pickNext(g!, u.e, Math.random())), u.e < 0 && (u.e = start(STARTS[i]));
      sample(E[u.e].p, u.s, o);
      const y = Math.atan2(o[2], o[3]); // a propkit vehicle's front is local +z
      if (u.fresh) Object.assign(u, { x: o[0], z: o[1], y, fresh: false });
      else (u.x += (o[0] - u.x) * k), (u.z += (o[1] - u.z) * k), (u.y += Math.atan2(Math.sin(y - u.y), Math.cos(y - u.y)) * k);
      im!.setMatrixAt(i, m.makeRotationY(u.y).setPosition(u.x, st.y(u.x, u.z) + MAP_KINDS.path.y, u.z));
    });
    im.instanceMatrix.needsUpdate = true;
  });
  /** The path edge that starts nearest p. */
  const start = ([x, z]: number[]) => {
    let best = 0, d = Infinity;
    g!.edges.forEach((e, i) => {
      const di = Math.hypot(e.p.pts[0] - x, e.p.pts[1] - z);
      if (di < d) (d = di), (best = i);
    });
    return best;
  };
  async function load() {
    const [{ paths }, { geo, mat }] = await Promise.all([mapLines, glbMesh("/models/_vehicles/sidewalk_plow.glb")]);
    if (!paths?.length) return;
    // every path weighs the same: pickNext's class weights are for roads, so all count as one class here
    g = roadGraph(paths.map((p) => ({ ...p, hw: "residential" })));
    units.forEach((u, i) => (u.e = start(STARTS[i])));
    im = fleet(geo, mat, units.length);
    group.add(im);
  }
  const at = new THREE.Vector3();
  return {
    /** ?dev: where the first plow is, or null with none showing. */
    spot: () => (group.visible && im?.count ? at.set(units[0].x, st.y(units[0].x, units[0].z), units[0].z).clone() : null),
  };
}
