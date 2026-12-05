// Seasonal scenery: snow ducks by the buildings in winter, and beach umbrellas on Bermuda Shorts Day.
import * as THREE from "three";
import type { Stage } from "../stage";
import { MAP_KINDS } from "../map/ground/osmGround";
import { bsd, ducksOut } from "./clock";
import { lookDate, onClock } from "./hooks";
import { fleet, glbMesh, movers } from "./movers/movers";

/** x, z, yaw, height over the terrain (m), to the drawn ground or plan pad (often off the terrain by a metre or two), or a bench top. */
const DUCKS: [number, number, number, number][] = [
  // Math Sciences: both sides of the south entrance, farther along the south wall
  [145.5, -235.8, 1.42, -0.41], [145.2, -235.8, 1.67, -0.42], [144.8, -235.8, 1.38, -0.44],
  [150.3, -235.9, -1.62, -0.14], [150.6, -235.9, -1.77, -0.12], [150.9, -235.9, -1.55, -0.1],
  [154.4, -236, -1.39, -0.06], [154.7, -236, -1.74, -0.05], [155, -236, -1.69, -0.05],
  [-6, 61.8, -0.29, -0.08], [-5.9, 62, 2.73, -0.06], [-5.8, 62.3, 0.47, -0.04], // TFDL
  [-127.7, 20.9, -1.23, 0], [-127.5, 20.7, -1.25, 0], [-127.2, 20.6, -1.15, 0], // MacEwan Student Centre
  [202.4, -220, 1.18, 1.86], [202.1, -219.9, -2.33, 1.83], [201.8, -219.8, -3.06, 1.81], // Science Theatres
  [32.5, -236.8, 1.43, -1], [32.2, -236.8, 1.66, -1], [31.9, -236.8, 1.54, -1], // ICT
  [187.1, -120.55, 0.52, 0.1], [187.3, -120.2, 0.52, 0.1], [187.5, -119.85, 0.52, 0.1], // Social Sciences: a row on a seat block
  [108, -89, -0.9, -0.3], [108.3, -89.2, -0.95, -0.3], // Science A
  [62.3, -127.5, 2.1, 0.38], [62.6, -127.5, -0.4, 0.38], // Science B: on a bench
  [87.2, 150.1, -3.1, 1.06], [87.2, 150.4, -3.13, 1.06], // Craigie Hall
];
/** x, z of the umbrellas on the open lawn northeast of MacEwan Student Centre, on its grass. */
const UMBRELLAS: [number, number][] = [
  [-75.6, 53.1], [-79.7, 52], [-77.3, 46.7], [-69.6, 48.5], [-73.5, 43.9], [-80.3, 43.1], [-82, 47.1], [-73.9, 50.5],
];
// the model's white stripes take the instance colour: red and white, yellow and red, pink and red
const CANOPY = [0xffffff, 0xffff4d, 0xff99d9].map((c) => new THREE.Color(c));
/** Over life size, as the animals (animals.ts). */
const SIZE = 1.5;

export function seasonal(st: Stage) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  // shortcut: the bench ducks float if Street furniture is off while Animals is on; split them out if anyone notices
  const sets = [
    { part: "animals" as const, url: "/models/_animals/snow_duck.glb", size: SIZE, out: ducksOut,
      at: DUCKS.map(([x, z, yaw, dy]) => [x, st.y(x, z) + dy, z, yaw]) },
    { part: "furniture" as const, url: "/models/_props/beach_umbrella.glb", size: 1, out: bsd,
      at: UMBRELLAS.map(([x, z]) => [x, st.y(x, z) + MAP_KINDS.grass.y, z, 0]) },
  ];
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
        if (s.part === "furniture") im.setColorAt(i, CANOPY[i % CANOPY.length]);
      });
      movers(st, s.part, () => {}).add(im);
      ims.push([im, s.out, s.at.length]);
    });
    update();
    setInterval(update, 60e3);
    onClock(update);
  });
}
