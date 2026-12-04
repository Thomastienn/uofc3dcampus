// Calgary Transit buses on their real routes (high only; lines.ts, from OpenStreetMap): each direction one way in its kerb lane,
// halting at its stops, a bus sent every timetable.ts headway by the clock; in and out at the map's edge or the route's end.
import * as THREE from "three";
import { MAP_KINDS } from "../../map/ground/osmGround";
import type { Stage } from "../../stage";
import { sceneDate } from "../clock";
import { busLane, mapLines } from "./lines";
import { fleet, glbMesh, movers } from "./movers";
import { lane, path, schedule, type Path } from "./path";
import { busSigns } from "./signs";
import { busiest, headway, routeNumber } from "./timetable";

/** m/s by highway class (a bus cruises a little under the cars), m/s², s at each stop. */
const SPEED: Record<string, number> = { trunk: 16, primary: 14, secondary: 13, tertiary: 11, unclassified: 8 };
const A = 1.2, DWELL = 18;
/** Models: [0] every route, [1] MAX (ref "MO"). */
const MODELS = ["/models/_vehicles/city_bus.glb", "/models/_vehicles/city_bus_max.glb"];

/** A bus line's run: path, schedule, lane offset and model; next: when its next bus sets off (scene s), every: s between them (0: none). */
interface Run { ref: string; p: Path; at: (t: number) => number; time: number; off: number; model: number; next: number; every: number }

export function buses(st: Stage) {
  let asked = false, ims: THREE.InstancedMesh[] = [], signs: ReturnType<typeof busSigns> | undefined;
  const runs: Run[] = [], out: { r: number; t0: number }[] = []; // buses on the road: run index, when it set off
  const m = new THREE.Matrix4(), o = [0, 0, 0, 0];
  const tick = () => {
    const d = sceneDate(location.search);
    for (const r of runs) r.every = headway(r.ref, d);
  };
  setInterval(tick, 60e3);
  const g = movers(st, "traffic", (t) => {
    if (!asked) (asked = true), load().catch((e) => console.warn("no buses", e));
    if (!ims.length) return;
    runs.forEach((r, i) => {
      // back-filled at load (or back on show after a while): the line already has its buses, staggered between lines
      if (r.next < t - r.time) r.next = t - r.time + ((i * 0.618034) % 1) * (r.every || 60);
      for (; r.next <= t; r.next += r.every || 60) if (r.every) out.push({ r: i, t0: r.next });
    });
    for (const im of ims) im.count = 0;
    let k = 0;
    for (const b of out) {
      const r = runs[b.r], s = r.at(t - b.t0);
      if (s < 0) continue; // off the line's end
      out[k++] = b;
      lane(r.p, s, r.off, o);
      // a propkit vehicle's front is local +z
      m.makeRotationY(Math.atan2(o[2], o[3])).setPosition(o[0], st.y(o[0], o[1]) + MAP_KINDS.road.y, o[1]);
      const im = ims[r.model], i = im.count++;
      im.setMatrixAt(i, m);
      signs!.place(k - 1, m, b.r); // one label per run
    }
    out.length = k;
    for (const im of ims) im.instanceMatrix.needsUpdate = true;
    signs!.done(k);
  });
  async function load() {
    // city_bus_max.glb may not be built yet: the plain bus then
    const [{ bus = [] }, ...ms] = await Promise.all([mapLines, glbMesh(MODELS[0]), glbMesh(MODELS[1]).catch(() => glbMesh(MODELS[0]))]);
    const cap = [0, 0];
    for (const l of bus) {
      const p = path(l.pts), model = +(l.ref === "MO");
      runs.push({ ref: l.ref, p, ...schedule(p.len, l.stops, SPEED[l.hw] ?? 10, A, DWELL), off: busLane(l.hw, l.w), model, next: -Infinity, every: 0 });
      cap[model] += Math.ceil(runs[runs.length - 1].time / busiest(l.ref)) + 1;
    }
    tick();
    signs = busSigns(bus.map((l) => ({ num: routeNumber(l.ref), to: l.to })), Math.max(1, cap[0] + cap[1]));
    ims = ms.map(({ geo, mat }, i) => fleet(geo, mat, Math.max(1, cap[i])));
    g.add(...ims, signs.mesh);
  }
  const at = new THREE.Matrix4();
  return {
    /** ?dev: where the k-th bus on the road is (counting round), or null with none showing. */
    spot(k: number) {
      const n = g.visible && signs ? signs.mesh.count : 0;
      if (!n) return null;
      signs!.mesh.getMatrixAt(k % n, at); // the signs ride every bus of both models
      return new THREE.Vector3().setFromMatrixPosition(at);
    },
  };
}
