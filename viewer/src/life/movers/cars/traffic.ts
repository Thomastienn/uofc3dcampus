// Cars driving the main roads round main campus (high only): they run the road graph (graph.ts) as drive.ts moves them, on trips
// between the lots and the map's edge (route.ts), with the buses (../buses.ts) among them; how many drive and where to follows
// the clock (rush.ts), or how many the Traffic setting picks. They are the parked cars: the lots draw as many fewer (hooks.ts driving).
import * as THREE from "three";
import { loadCarKinds } from "../../../campus/model";
import { MAP_KINDS } from "../../../map/ground/osmGround";
import { hash, pickTree } from "../../../map/ground/instancing/variants";
import type { Stage } from "../../../stage";
import { sceneDate } from "../../clock";
import { driving } from "../../hooks";
import { dark } from "../../light/night";
import { farJunctions } from "../../light/junctions";
import { lights } from "../../light/signals";
import { busways, street } from "../busway";
import { drive, newCar, type Car } from "./drive";
import { carLamps } from "./lamps";
import { base, BUSY, roadGraph, stopLines, type Graph, type Signs } from "./graph";
import { mapLines } from "../lines";
import { farTier } from "../farTier";
import { fleet, glbMesh, movers, ride } from "../movers";
import { shades } from "../shade";
import { shapeOf, type Shape } from "../shape";
import { share } from "../path";
import { glossy, paintOnly } from "./paint";
import { plan, pickDest, route } from "./route";
import { carShare, lotTrips } from "./rush";
import { ui } from "../../../ui/store";

// cars in all at the PM peak (a ninth of the ~8400 parked: more and queues back up across the junctions the rules hold them at),
// m between cars on one lane at the start
const CARS = 900, GAP = 12;
const FAR = 300; // m from the camera a car changes to its plainest model
const STEP = 0.03; // s between steps of the driving: cars slide from pose to pose on the frames between them
// a body on its springs: rad it dips per m/s² of braking and leans per m/s² round a bend, and how fast it gives (1/s)
const NOD = 0.007, LEAN = 0.009, GIVE = 6;

/** A car as drawn: its instanced mesh and slot, its kind (variants.json index, for its lamps), its shape for its shade, how its body dips and leans (rad);
 *  was: its x, z, dx, dz at the step before the last. */
interface Drawn { im: THREE.InstancedMesh; i: number; kind: number; shape: Shape; nod: number; lean: number; was: number[] }

export function traffic(st: Stage) {
  let asked = false, level = 1, shown = false, g: Graph | null = null, seen = -1, held = false, night = -1, since = STEP, step = STEP;
  let signs: Signs | undefined, signals: number[] | undefined, js: number[][] = [];
  const cars: Car[] = [], drawn: Drawn[] = [], ims: THREE.InstancedMesh[] = [];
  let lamps: ReturnType<typeof carLamps> | null = null;
  const road = (x: number, z: number) => st.y(x, z) + MAP_KINDS.road.y, shade = shades(st, CARS, (x, z) => road(x, z) + 0.05);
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
    if (seen !== lights.n) (seen = lights.n), (js = [...lights.js, ...farJunctions(lights.js, signals)]), stopLines(g, js, signs);
    since += dt;
    if (since >= STEP || !dt) {
      cars.forEach((c, j) => { const w = drawn[j].was; c.e >= 0 && ((w[0] = c.x), (w[1] = c.z), (w[2] = c.dx), (w[3] = c.dz)); });
      drive(g, street.buses.length ? [...cars, ...street.buses] : cars, js, t, dt && Math.min(since, 0.1), level);
      (step = since), (since = 0);
    }
    const f = (street.f = dt ? Math.min(1, since / step) : 1), k = 1 - Math.exp(-GIVE * dt); // f: how far from the pose before to the last
    shade.begin();
    cars.forEach((c, j) => {
      const d = drawn[j], w = d.was;
      if (c.e < 0) return void ((w[2] = w[3] = 0), d.im.setMatrixAt(d.i, gone), lamps?.off(j));
      // just come on: from where it is, not from where it left the map
      if (!w[2] && !w[3]) (w[0] = c.x), (w[1] = c.z), (w[2] = c.dx), (w[3] = c.dz), (d.nod = d.lean = 0);
      d.nod += (-NOD * c.acc - d.nod) * k;
      // the cross of its headings is how far it turned: leftward (+x of a car heading +z) leans it right
      d.lean += (LEAN * c.v * (dt ? (w[3] * c.dx - w[2] * c.dz) / step : 0) - d.lean) * k;
      const x = w[0] + (c.x - w[0]) * f, z = w[1] + (c.z - w[1]) * f, dx = w[2] + (c.dx - w[2]) * f, dz = w[3] + (c.dz - w[3]) * f, l = Math.hypot(dx, dz) || 1;
      ride(st, m, x, z, dx, dz, 1.4, d.nod, d.lean);
      shade.add(d.shape, x, z, dx / l, dz / l);
      d.im.setMatrixAt(d.i, m);
      // each car's blinker on its own beat, not the whole road's in step
      lamps?.place(d.kind, j, m, c.brake, c.blink, t + c.rank * 10);
    });
    for (const im of ims) im.instanceMatrix.needsUpdate = true;
    lamps?.done();
    shade.done();
  }, (on) => ((shown = on), out()));
  /** High only: each kind's finest model for the cars by the eye, as the parked cars there have, and paint and glass that mirror what is round them. */
  const closeUp: ((high: boolean) => Promise<unknown>)[] = [], gloss = { value: 0 };
  const fine = () => {
    const high = st.level() === "high";
    gloss.value = +high;
    Promise.all(closeUp.map((f) => f(high))).catch((e) => console.warn("no fine cars", e));
  };
  st.onLevel(fine);
  async function load() {
    const [{ roads, bus = [], drives = [], signals: far, parked = [], signs: s }, kinds] = await Promise.all([mapLines, loadCarKinds()]);
    const ways = [...roads, ...drives], gr = roadGraph([...ways, ...busways(bus.map((l) => l.pts), ways)]), E = gr.edges;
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
        const car = Object.assign(newCar({ e: on ? i : -1, s: ((j + 0.6 * hash(x, z, 2)) * e.p.len) / counts[i], lane: Math.floor(hash(x, z, 5) * e.lanes.length), rank,
          dest: on ? pickDest(gr, i, Math.random) : -1 }), { color: paint ? new THREE.Color(paint) : undefined });
        if (on) car.n = route(gr, car, i, hash(x, z, 4));
        by.get(v)?.push(car) ?? by.set(v, [car]);
      }
    });
    await Promise.all([...by].map(async ([v, list]) => {
      // moving cars are seen in motion along the perimeter roads: the _md tier cuts ~200k triangles with identical look
      const [{ geo, mat }, far] = await Promise.all(["md", "lo"].map((t) => glbMesh(`/models/_vehicles/${v.kind}_${t}.glb`)));
      const im = farTier(fleet(geo, glossy(paintOnly(mat), gloss), list.length), far.geo, FAR, st.camera), size = (geo.computeBoundingBox(), geo.boundingBox!).getSize(new THREE.Vector3()), shape = shapeOf(geo);
      // a hand's room at its ends; its mirrors stick out of the width; the axles where most vehicles have them
      const fit = { len: size.z + 0.6, half: size.x / 2 - 0.1, base: size.z * 0.6, nose: size.z * 0.3 };
      im.count = list.length;
      let best: Promise<{ geo: THREE.BufferGeometry }> | undefined;
      closeUp.push(async (high) => {
        const geo = high ? (await (best ??= glbMesh(`/models/_vehicles/${v.kind}.glb`))).geo : undefined;
        if (high === (st.level() === "high")) im.userData.fine = geo; // else the level changed meanwhile
      });
      const kind = kinds.indexOf(v);
      list.forEach((c, i) => (Object.assign(c, fit), c.color && im.setColorAt(i, c.color), cars.push(c), drawn.push({ im, i, kind, shape, nod: 0, lean: 0, was: [0, 0, 0, 0] })));
      ims.push(im);
    }));
    lamps = carLamps(kinds.map((k) => k.lamps), cars.length, road, dark);
    // only now: till g is set nothing places them, and a fleet's instances start at the identity (a pile at the origin)
    group.add(...ims, lamps.group, shade.mesh);
    (street.cars = cars), (g = street.g = gr), (signs = s), (signals = far);
    out();
    fine();
  }
}
