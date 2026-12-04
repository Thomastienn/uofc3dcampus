// Cars driving the main roads round main campus (high only): each keeps right on one OSM way, there and back at its class's speed;
// how many drive follows the clock (rush.ts). They are the parked cars: the lots draw as many fewer (hooks.ts driving).
import * as THREE from "three";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { hash, pickTree, type Variant } from "../../map/ground/variants";
import type { Stage } from "../../stage";
import { sceneDate } from "../clock";
import { driving } from "../hooks";
import { carLane, mapLines } from "./lines";
import { fleet, glbMesh, movers } from "./movers";
import { lane, path, share, type Path } from "./path";
import { rush } from "./rush";

/** m/s by highway class, and how many cars a metre of it gets against a residential street. */
const SPEED: Record<string, number> = { trunk: 19, primary: 16, secondary: 14, tertiary: 12, residential: 8 };
const BUSY: Record<string, number> = { trunk: 4, primary: 3, secondary: 3, tertiary: 1.5, residential: 0.4 };
const CARS = 1600, GAP = 12; // cars in all at the PM peak (a fifth of the ~8400 parked), m between cars on one lane loop
const FLOOR = 0.35; // share of CARS still driving at the quietest hour, so the roads are never near empty

// shortcut: no oneway, lanes or junctions in the data (osm_ground.json keeps the class only), so both ways of a dual carriageway
// carry cars both ways and cars turn round at each way's end; refetch with oneway to fix
/** One car: path, loop start and speed, lane offset, rank against the rush level, the loop half it was last on and if it shows. */
interface Car { p: Path; s0: number; v: number; off: number; rank: number; half: number; on: boolean }

export function traffic(st: Stage) {
  let asked = false, level = 1, shown = false;
  const fleets: { im: THREE.InstancedMesh; cars: Car[] }[] = [];
  const m = new THREE.Matrix4(), o = [0, 0, 0, 0], gone = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Tell the lots how many cars are out: those ranked under the level (some still finishing a loop), none while hidden. */
  const drive = () => driving(shown ? fleets.reduce((n, f) => n + f.cars.filter((c) => c.rank < level).length, 0) : 0);
  const tick = () => ((level = Math.max(FLOOR, rush(sceneDate(location.search)))), drive());
  tick();
  setInterval(tick, 60e3);
  const g = movers(st, "traffic", (t) => {
    if (!asked) (asked = true), load().catch((e) => console.warn("no traffic", e));
    for (const { im, cars } of fleets) {
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i], u = c.s0 + c.v * t, half = Math.floor(u / c.p.len);
        // a car joins or leaves only as it turns round at a way end, so the count eases with no pops
        if (half !== c.half) (c.half = half), (c.on = c.rank < level);
        if (!c.on) {
          im.setMatrixAt(i, gone);
          continue;
        }
        lane(c.p, u, c.off, o);
        // a propkit car's front is local +z
        m.makeRotationY(Math.atan2(o[2], o[3])).setPosition(o[0], st.y(o[0], o[1]) + MAP_KINDS.road.y, o[1]);
        im.setMatrixAt(i, m);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }, (on) => ((shown = on), drive()));
  async function load() {
    const [{ roads }, kinds] = await Promise.all([mapLines, fetch("/models/_vehicles/variants.json").then((r) => r.json() as Promise<Variant[]>)]);
    const paths = roads.map((r) => path(r.pts));
    const counts = share(paths.map((p, i) => p.len * BUSY[roads[i].hw]), paths.map((p) => Math.floor((2 * p.len) / GAP)), CARS);
    const by = new Map<Variant, (Car & { color?: THREE.Color })[]>();
    paths.forEach((p, i) => {
      for (let j = 0; j < counts[i]; j++) {
        const x = p.pts[0] + j * 7.3, z = p.pts[1] + i * 3.1; // a stable seed per car
        const v = pickTree(kinds, x, z), paint = v.paints?.[Math.floor(hash(x, z, 1) * v.paints.length)];
        // evenly round the loop, jittered under a gap's worth, so cars at one speed never close up
        const car = {
          p, s0: ((j + 0.6 * hash(x, z, 2)) * 2 * p.len) / counts[i], v: SPEED[roads[i].hw], off: carLane(roads[i].hw, roads[i].w, roads[i].bus),
          // rank: below the rush level it drives; golden-ratio spaced so each road keeps its share at any level
          rank: (j * 0.618034 + hash(x, z, 3)) % 1, half: -1, on: false, color: paint ? new THREE.Color(paint) : undefined,
        };
        by.get(v)?.push(car) ?? by.set(v, [car]);
      }
    });
    await Promise.all([...by].map(async ([v, cars]) => {
      const { geo, mat } = await glbMesh(`/models/_vehicles/${v.kind}.glb`);
      const im = fleet(geo, mat, cars.length);
      im.count = cars.length;
      cars.forEach((c, i) => c.color && im.setColorAt(i, c.color));
      fleets.push({ im, cars });
      g.add(im);
    }));
    drive();
  }
}
