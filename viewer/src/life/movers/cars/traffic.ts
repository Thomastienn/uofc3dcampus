// Cars driving the main roads round main campus (high only): they run the road graph (graph.ts) as drive.ts moves them, on trips
// between the lots and the map's edge (route.ts), queueing and stopping for red at the signals; how many drive and where to follows
// the clock (rush.ts), or how many the Traffic setting picks. They are the parked cars: the lots draw as many fewer (hooks.ts driving).
import * as THREE from "three";
import { MAP_KINDS } from "../../../map/ground/osmGround";
import { hash, pickTree, type Variant } from "../../../map/ground/instancing/variants";
import type { Stage } from "../../../stage";
import { sceneDate } from "../../clock";
import { driving } from "../../hooks";
import { dark } from "../../light/night";
import { lights } from "../../light/signals";
import { drive, type Car } from "./drive";
import { carLamps, type Lamps } from "./lamps";
import { base, BUSY, roadGraph, stopLines, type Graph, type Signs } from "./graph";
import { mapLines } from "../lines";
import { fleet, glbMesh, movers } from "../movers";
import { share } from "../path";
import { plan, pickDest, route } from "./route";
import { carShare, lotTrips } from "./rush";
import { ui } from "../../../ui/store";

// cars in all at the PM peak (a ninth of the ~8400 parked: more and queues back up across the junctions the rules hold them at),
// m between cars on one lane at the start
const CARS = 900, GAP = 12;
const EASE = 10; // 1/s: how fast a drawn car closes on its pose, rounding the corners where edges and lanes meet
const STEP = 0.03; // s between the drivers' decisions, the costly part: cars slide from pose to pose on the frames between them

/** A car as drawn: its instanced mesh and slot, its kind (variants.json index, for its lamps) and its eased pose (y: heading in
 *  rad; fresh: snap to the pose next frame); was: its x, z, dx, dz at the decision before the last. */
interface Drawn { im: THREE.InstancedMesh; i: number; kind: number; x: number; z: number; y: number; fresh: boolean; was: [number, number, number, number] }

export function traffic(st: Stage) {
  let asked = false, level = 1, shown = false, g: Graph | null = null, seen = -1, held = false, night = -1, since = STEP, step = STEP;
  let signs: Signs | undefined;
  const cars: Car[] = [], drawn: Drawn[] = [], ims: THREE.InstancedMesh[] = [];
  let lamps: ReturnType<typeof carLamps> | null = null;
  const m = new THREE.Matrix4(), gone = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Tell the lots how many cars are out: those ranked under the level (some still finishing a trip), none while hidden. */
  const out = () => driving(shown ? cars.filter((c) => c.rank < level).length : 0);
  const tick = () => {
    const d = sceneDate(location.search), { traffic, academic } = ui.get();
    (level = carShare(traffic, d, academic)), g && (g.trips = lotTrips(d, academic)), out();
  };
  tick();
  setInterval(tick, 60e3);
  let { traffic: picked, academic: dates } = ui.get();
  ui.subscribe(() => {
    const s = ui.get();
    if (picked !== s.traffic || dates !== s.academic) (picked = s.traffic), (dates = s.academic), tick();
  });
  const group = movers(st, "traffic", (t, dt) => {
    if (!asked) (asked = true), load().catch((e) => console.warn("no traffic", e));
    // held still (dt 0): place the cars once, not on every frame that renders, and again when night falls or lifts (their lamps)
    if (!g || (!dt && held && night === dark.value)) return;
    (held = !dt), (night = dark.value);
    if (seen !== lights.n) (seen = lights.n), stopLines(g, lights.js, signs);
    since += dt;
    if (since >= STEP || !dt) {
      cars.forEach((c, j) => { const w = drawn[j].was; (w[0] = c.x), (w[1] = c.z), (w[2] = c.dx), (w[3] = c.dz); });
      drive(g, cars, lights.js, t, dt && Math.min(since, 0.1), level);
      (step = since), (since = 0);
    }
    const k = 1 - Math.exp(-EASE * dt), f = dt ? Math.min(1, since / step) : 1; // f: how far from the pose before to the last
    cars.forEach((c, j) => {
      const d = drawn[j], w = d.was;
      if (c.e < 0) return void ((d.fresh = true), d.im.setMatrixAt(d.i, gone), lamps?.off(j));
      // a propkit car's front is local +z
      if (d.fresh) (w[0] = c.x), (w[1] = c.z), (w[2] = c.dx), (w[3] = c.dz);
      const x = w[0] + (c.x - w[0]) * f, z = w[1] + (c.z - w[1]) * f, y = Math.atan2(w[2] + (c.dx - w[2]) * f, w[3] + (c.dz - w[3]) * f);
      if (d.fresh) Object.assign(d, { x, z, y, fresh: false });
      else (d.x += (x - d.x) * k), (d.z += (z - d.z) * k), (d.y += Math.atan2(Math.sin(y - d.y), Math.cos(y - d.y)) * k);
      m.makeRotationY(d.y).setPosition(d.x, st.y(d.x, d.z) + MAP_KINDS.road.y, d.z);
      d.im.setMatrixAt(d.i, m);
      // each car's blinker on its own beat, not the whole road's in step
      lamps?.place(d.kind, j, m, c.brake, c.blink, t + c.rank * 10);
    });
    for (const im of ims) im.instanceMatrix.needsUpdate = true;
    lamps?.done();
  }, (on) => ((shown = on), out()));
  async function load() {
    const [{ roads, parked = [], signs: s }, kinds] = await Promise.all([mapLines, fetch("/models/_vehicles/variants.json").then((r) => r.json() as Promise<(Variant & { lamps: Lamps })[]>)]);
    const gr = roadGraph(roads), E = gr.edges;
    plan(gr, parked);
    gr.trips = lotTrips(sceneDate(location.search), ui.get().academic);
    const counts = share(E.map((e, i) => (gr.cut.has(i) ? 0 : e.p.len * BUSY[base(e.hw)])), E.map((e) => Math.floor(e.p.len / GAP)), CARS);
    const by = new Map<(typeof kinds)[number], (Car & { color?: THREE.Color })[]>();
    E.forEach((e, i) => {
      for (let j = 0; j < counts[i]; j++) {
        const x = e.p.pts[0] + j * 7.3, z = e.p.pts[1] + i * 3.1; // a stable seed per car
        const v = pickTree(kinds, x, z), paint = v.paints?.[Math.floor(hash(x, z, 1) * v.paints.length)];
        // rank: below the rush level it drives (from here at the start, in from the map's edge later); golden-ratio spaced so
        // each road keeps its share at any level. Spread evenly along the edge, jittered under a gap's worth
        const rank = (j * 0.618034 + hash(x, z, 3)) % 1, on = rank < level;
        const car = {
          e: on ? i : -1, n: -1, p: -1, s: ((j + 0.6 * hash(x, z, 2)) * e.p.len) / counts[i], v: 0,
          lane: Math.floor(hash(x, z, 5) * 2), rank, wait: 0, ghost: 0, still: 0, x: 0, z: 0, dx: 0, dz: 1,
          color: paint ? new THREE.Color(paint) : undefined, dest: on ? pickDest(gr, i, Math.random) : -1, blink: 0, brake: 0, acc: 0, lag: 0, hold: 0, go: -1, halt: -1,
        };
        if (on) car.n = route(gr, car, i, hash(x, z, 4));
        by.get(v)?.push(car) ?? by.set(v, [car]);
      }
    });
    await Promise.all([...by].map(async ([v, list]) => {
      // moving cars are seen in motion along the perimeter roads: the _md tier cuts ~200k triangles with identical look
      const { geo, mat } = await glbMesh(`/models/_vehicles/${v.kind}_md.glb`);
      const im = fleet(geo, mat, list.length);
      im.count = list.length;
      const kind = kinds.indexOf(v);
      list.forEach((c, i) => (c.color && im.setColorAt(i, c.color), cars.push(c), drawn.push({ im, i, kind, x: 0, z: 0, y: 0, fresh: true, was: [0, 0, 0, 1] })));
      ims.push(im);
    }));
    lamps = carLamps(kinds.map((k) => k.lamps), cars.length, (x, z) => st.y(x, z) + MAP_KINDS.road.y, dark);
    // only now: till g is set nothing places them, and a fleet's instances start at the identity (a pile at the origin)
    group.add(...ims, lamps.group);
    (g = gr), (signs = s);
    out();
  }
}
