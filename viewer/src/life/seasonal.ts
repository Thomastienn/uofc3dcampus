// Seasonal scenery: snow ducks by the buildings in winter, beach umbrellas on Bermuda Shorts Day, pumpkins and straw bales by
// the doors in October and raked leaf piles under the trees once the leaves are down.
import * as THREE from "three";
import type { Stage } from "../stage";
import { MAP_KINDS } from "../map/ground/osmGround";
import { bsd, ducksOut, harvest, leafPiles } from "./clock";
import { lookDate, onClock, onDressed } from "./hooks";
import { fleet, glbMesh, movers } from "./movers/movers";

// What a duck stands on, m over the terrain height: each is the surface drawn there (checked against the baked map and plans)
const GRASS = MAP_KINDS.grass.y, PAVED = MAP_KINDS.plaza.y + 0.01; // OSM fills; paving lies 0.01 over its fill (osmGround.ts)
const LAND = -1; // no fill: the bare terrain mesh (stage.ts hills)
const SIDEWALK = -0.3; // a building's plan ground, on its pad (campus/building.ts GROUND_Y)
/** x, z, yaw, height over the terrain (m): one of the surfaces above, or a seat top. */
const DUCKS: [number, number, number, number][] = [
  // Math Sciences: both sides of the south entrance, farther along the south wall
  [145.5, -235.8, 1.42, LAND], [145.2, -235.8, 1.67, LAND], [144.8, -235.8, 1.38, LAND],
  [150.3, -235.9, -1.62, GRASS], [150.6, -235.9, -1.77, GRASS], [150.9, -235.9, -1.55, GRASS],
  [154.4, -236, -1.39, GRASS], [154.7, -236, -1.74, GRASS], [155, -236, -1.69, GRASS],
  [-6, 61.8, -0.29, PAVED], [-5.9, 62, 2.73, PAVED], [-5.8, 62.3, 0.47, PAVED], // TFDL
  [-127.7, 20.9, -1.23, SIDEWALK], [-127.5, 20.7, -1.25, SIDEWALK], [-127.2, 20.6, -1.15, SIDEWALK], // MacEwan Student Centre
  [202.4, -220, 1.18, GRASS], [202.1, -219.9, -2.33, GRASS], [201.8, -219.8, -3.06, GRASS], // Science Theatres
  [32.5, -236.8, 1.43, GRASS], [32.2, -236.8, 1.66, GRASS], [31.9, -236.8, 1.54, GRASS], // ICT
  [187.1, -120.55, 0.52, 0.1], [187.3, -120.2, 0.52, 0.1], [187.5, -119.85, 0.52, 0.1], // Social Sciences: a row on a seat block
  [108, -89, -0.9, SIDEWALK], [108.3, -89.2, -0.95, SIDEWALK], // Science A
  [62.3, -127.5, 2.1, 0.38], [62.6, -127.5, -0.4, 0.38], // Science B: on a bench
  [87.2, 150.1, -3.1, LAND], [87.2, 150.4, -3.13, LAND], // Craigie Hall
];
/** x, z of the umbrellas on the open lawn northeast of MacEwan Student Centre, on its grass. */
const UMBRELLAS: [number, number][] = [
  [-75.6, 53.1], [-79.7, 52], [-77.3, 46.7], [-69.6, 48.5], [-73.5, 43.9], [-80.3, 43.1], [-82, 47.1], [-73.9, 50.5],
];
/** Harvest decor, by three doors the snow ducks also use: a straw bale (x, z, yaw, surface) with a pumpkin either side and one on top. */
const BALES: [number, number, number, number][] = [
  [-127.4, 20.8, -1.2, SIDEWALK], // MacEwan Student Centre
  [-3, 60, 0.4, GRASS], // TFDL, on the lawn off its glass front
  [152.6, -236, 0, GRASS], // Math Sciences, south
];
const BALE_TOP = 0.35; // m: straw_bale's height (models/_props/props_fall.py)
const PUMPKINS = BALES.flatMap(([x, z, yaw, dy]) => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[-0.85, 0, 0.3], [0.8, 0, -1.1], [0.15, BALE_TOP, 2]].map(([u, up, turn]) => [x + u * c, z - u * s, yaw + turn, dy + up]);
});
/** x, z of raked leaf piles, a couple of metres off a broadleaf tree's trunk (the trees batch, not needle kinds). */
const LEAF_PILES: [number, number][] = [
  [-98.8, 47.2], [-124.8, 85.5], [-117.8, 110.2], [-37.8, 95.3], [-138.8, 79.3], [-57.8, -1.8],
];
// the model's white stripes take the instance colour: red and white, yellow and red, pink and red
const CANOPY = [0xffffff, 0xffff4d, 0xff99d9].map((c) => new THREE.Color(c));
/** x, z of a parked car on Lots 19, 24 and 4 that every level with cars draws (its map/dressing.ts thin is under 0.05): the car
 *  nearest each takes a row of ducks across its roof. */
const CARS: [number, number][] = [[105.3, -144], [262.7, -202], [-67.6, 234.7]];
/** Each roof duck: m across the car from its middle, yaw off the car's. */
const ROW = [[-0.3, 0.5], [0, -0.3], [0.3, 0.2]];
/** Over life size, as the animals (animals.ts). */
const SIZE = 1.5;

export function seasonal(st: Stage) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  // shortcut: the bench ducks float if Street furniture is off while Animals is on; split them out if anyone notices
  const sets = [
    { part: "animals" as const, url: "/models/_animals/snow_duck.glb", size: SIZE, out: ducksOut,
      at: DUCKS.map(([x, z, yaw, dy]) => [x, st.y(x, z) + dy, z, yaw]) },
    { part: "furniture" as const, url: "/models/_props/beach_umbrella.glb", size: 1, out: bsd,
      at: UMBRELLAS.map(([x, z]) => [x, st.y(x, z) + MAP_KINDS.grass.y, z, 0]), tint: CANOPY },
    { part: "furniture" as const, url: "/models/_props/straw_bale.glb", size: 1, out: harvest,
      at: BALES.map(([x, z, yaw, dy]) => [x, st.y(x, z) + dy, z, yaw]) },
    { part: "furniture" as const, url: "/models/_props/pumpkin.glb", size: 1, out: harvest,
      at: PUMPKINS.map(([x, z, yaw, dy]) => [x, st.y(x, z) + dy, z, yaw]) },
    { part: "furniture" as const, url: "/models/_props/leaf_pile.glb", size: 1, out: leafPiles,
      at: LEAF_PILES.map(([x, z], i) => [x, st.y(x, z) + GRASS, z, i * 2.4]) },
  ];
  const onRoofs = carRoofs();
  const ims: [THREE.InstancedMesh, (d: Date) => boolean, number][] = [];
  const update = () => {
    for (const [im, out, n] of ims) im.count = out(lookDate()) ? n : 0;
    st.redraw();
  };
  Promise.all(sets.map((s) => glbMesh(s.url))).then((ms) => {
    ms.forEach(({ geo, mat }, k) => {
      const s = sets[k], im = fleet(geo.scale(s.size, s.size, s.size), mat, s.at.length);
      s.at.forEach(([x, y, z, yaw], i) => {
        im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, yaw), one));
        if (s.tint) im.setColorAt(i, s.tint[i % s.tint.length]);
      });
      movers(st, s.part, () => {}).add(im);
      ims.push([im, s.out, s.at.length]);
    });
    const roof = fleet(ms[0].geo, ms[0].mat, CARS.length * ROW.length);
    movers(st, "animals", () => onRoofs(roof)).add(roof);
    ims.push([roof, ducksOut, CARS.length * ROW.length]);
    update();
    setInterval(update, 60e3);
    onClock(update);
  });
}

/** Ducks on parked cars (map/dressing.ts parks them in one BatchedMesh, again on a level change): at the height the car's own
 *  model has under each. The returned call, each frame, hides a car's ducks while the car is not drawn. */
function carRoofs() {
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), car = new THREE.Matrix4(), p = new THREE.Vector3();
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), none = new THREE.Matrix4().makeScale(0, 0, 0);
  let lot: THREE.BatchedMesh | undefined, cars: number[] = [], spots: THREE.Matrix4[] = [], shown = "-";
  onDressed((url, [b]) => {
    if (url !== "/models/_vehicles/batch.glb") return;
    const l = (lot = b as THREE.BatchedMesh);
    l.updateMatrixWorld(true);
    const at = Array.from({ length: l.instanceCount }, (_, i) => new THREE.Vector3().setFromMatrixPosition(l.getMatrixAt(i, car)));
    const d = (i: number, [x, z]: [number, number]) => Math.hypot(at[i].x - x, at[i].z - z);
    cars = CARS.map((c) => at.reduce((best, _, i) => (d(i, c) < d(best, c) ? i : best), 0));
    // every car still shows and is at its full tier: nothing has drawn the new batch yet
    spots = cars.flatMap((i) => {
      l.getMatrixAt(i, car).premultiply(l.matrixWorld);
      const yaw = Math.atan2(car.elements[8], car.elements[10]);
      return ROW.map(([x, turn]) => {
        ray.set(p.set(x, 5, 0).applyMatrix4(car), down);
        const hit = ray.intersectObject(l).find((h) => h.batchId === i);
        return hit ? new THREE.Matrix4().compose(hit.point, q.setFromAxisAngle(up, yaw + turn), one) : none;
      });
    });
    shown = "-";
  });
  return (im: THREE.InstancedMesh) => {
    const on = cars.map((i) => !!lot?.parent?.visible && lot.getVisibleAt(i)), key = on.join();
    if (key === shown) return;
    shown = key;
    for (let k = 0; k < im.instanceMatrix.count; k++) im.setMatrixAt(k, on[Math.floor(k / ROW.length)] ? spots[k] : none);
    im.instanceMatrix.needsUpdate = true;
  };
}
