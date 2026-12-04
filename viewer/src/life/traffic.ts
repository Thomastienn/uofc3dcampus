// Cars driving the main roads round main campus (high only): each keeps right on one OSM way, there and back at its class's speed.
import * as THREE from "three";
import { MAP_KINDS } from "../map/osmGround";
import { hash, pickTree, type Variant } from "../map/variants";
import type { Stage } from "../stage";
import { mapLines } from "./lines";
import { fleet, glbMesh, movers } from "./movers";
import { lane, path, share, type Path } from "./path";

/** m/s by highway class, and how many cars a metre of it gets against a residential street. */
const SPEED: Record<string, number> = { trunk: 19, primary: 16, secondary: 14, tertiary: 12, residential: 8 };
const BUSY: Record<string, number> = { trunk: 4, primary: 3, secondary: 3, tertiary: 1.5, residential: 0.4 };
const CARS = 120, GAP = 20, LANE = 1.8; // cars in all, m between cars on one lane loop, m off the centre line

// shortcut: no oneway, lanes or junctions in the data (osm_ground.json keeps the class only), so both ways of a dual carriageway
// carry cars both ways and cars turn round at each way's end; refetch with oneway to fix
export function traffic(st: Stage) {
  let asked = false;
  const fleets: { im: THREE.InstancedMesh; cars: { p: Path; s0: number; v: number }[] }[] = [];
  const m = new THREE.Matrix4(), o = [0, 0, 0, 0];
  const g = movers(st, (t) => {
    if (!asked) (asked = true), load().catch((e) => console.warn("no traffic", e));
    for (const { im, cars } of fleets) {
      for (let i = 0; i < cars.length; i++) {
        const { p, s0, v } = cars[i];
        lane(p, s0 + v * t, LANE, o);
        // a propkit car's front is local +z
        m.makeRotationY(Math.atan2(o[2], o[3])).setPosition(o[0], st.y(o[0], o[1]) + MAP_KINDS.road.y, o[1]);
        im.setMatrixAt(i, m);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  });
  async function load() {
    const [{ roads }, kinds] = await Promise.all([mapLines, fetch("/models/_vehicles/variants.json").then((r) => r.json() as Promise<Variant[]>)]);
    const paths = roads.map((r) => path(r.pts));
    const counts = share(paths.map((p, i) => p.len * BUSY[roads[i].hw]), paths.map((p) => Math.floor((2 * p.len) / GAP)), CARS);
    const by = new Map<Variant, { p: Path; s0: number; v: number; color?: THREE.Color }[]>();
    paths.forEach((p, i) => {
      for (let j = 0; j < counts[i]; j++) {
        const x = p.pts[0] + j * 7.3, z = p.pts[1] + i * 3.1; // a stable seed per car
        const v = pickTree(kinds, x, z), paint = v.paints?.[Math.floor(hash(x, z, 1) * v.paints.length)];
        // evenly round the loop, jittered under a gap's worth, so cars at one speed never close up
        const car = { p, s0: ((j + 0.6 * hash(x, z, 2)) * 2 * p.len) / counts[i], v: SPEED[roads[i].hw], color: paint ? new THREE.Color(paint) : undefined };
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
  }
}
