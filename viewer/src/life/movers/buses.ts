// Calgary Transit buses on the roads past the stops (high only): each route there and back in its kerb lane, halting at its
// stops; how many run follows the clock (rush.ts busRush), with a service-hours floor.
import * as THREE from "three";
import { MAP_KINDS } from "../../map/ground/osmGround";
import type { Stage } from "../../stage";
import { sceneDate } from "../clock";
import { busLane, mapLines } from "./lines";
import { fleet, glbMesh, movers } from "./movers";
import { lane, path, roundTrip, type Path } from "./path";
import { busRush } from "./rush";

/** m/s by highway class (a bus cruises a little under the cars), m/s², s at each stop, s between a route's buses at the peak. */
const SPEED: Record<string, number> = { trunk: 16, primary: 14, secondary: 13, tertiary: 11, unclassified: 8 };
const A = 1.2, DWELL = 18, EVERY = 300;

/** One bus: its route's path, lap and lane offset; t0 its place in the lap, rank against the rush level, its last lap and if it shows. */
interface Bus { p: Path; at: (t: number) => number; time: number; off: number; t0: number; rank: number; lap: number; on: boolean }

export function buses(st: Stage) {
  let asked = false, level = 1, im: THREE.InstancedMesh | undefined;
  const all: Bus[] = [];
  const m = new THREE.Matrix4(), o = [0, 0, 0, 0], gone = new THREE.Matrix4().makeScale(0, 0, 0);
  const tick = () => (level = busRush(sceneDate(location.search)));
  tick();
  setInterval(tick, 60e3);
  const g = movers(st, "traffic", (t) => {
    if (!asked) (asked = true), load().catch((e) => console.warn("no buses", e));
    if (!im) return;
    for (let i = 0; i < all.length; i++) {
      const b = all[i], u = t + b.t0, lap = Math.floor(u / b.time);
      // a bus joins or leaves only at its route's start, so the count eases with no pops
      if (lap !== b.lap) (b.lap = lap), (b.on = b.rank < level);
      if (!b.on) {
        im.setMatrixAt(i, gone);
        continue;
      }
      lane(b.p, b.at(u), b.off, o);
      // a propkit vehicle's front is local +z
      m.makeRotationY(Math.atan2(o[2], o[3])).setPosition(o[0], st.y(o[0], o[1]) + MAP_KINDS.road.y, o[1]);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  async function load() {
    const [{ bus = [] }, { geo, mat }] = await Promise.all([mapLines, glbMesh("/models/_vehicles/city_bus.glb")]);
    bus.forEach((r, i) => {
      const p = path(r.pts), trip = roundTrip(p.len, r.there, r.back, SPEED[r.hw] ?? 10, A, DWELL);
      // evenly round the lap: buses on one route share a schedule, so they never close up; at least 2, one each way
      // each route its own phase, else every bus starts at a route end (mostly the map's edge) at load
      const n = Math.max(2, Math.round(trip.time / EVERY)), ph = (i * 0.618034) % 1;
      for (let k = 0; k < n; k++) {
        all.push({ p, ...trip, off: busLane(r.hw, r.w), t0: ((k + ph) * trip.time) / n, rank: (k * 0.618034 + i * 0.381966 + 0.05) % 1, lap: NaN, on: false });
      }
    });
    im = fleet(geo, mat, all.length);
    im.count = all.length;
    g.add(im);
  }
}
