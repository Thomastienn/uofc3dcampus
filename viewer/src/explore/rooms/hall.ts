// MacEwan Student Centre. A walkable interpretation combining the food court and atrium.
// Dimensions, layout, shops and scenery are illustrative. The stair and gallery are scenery.
// Photos viewed 2026-12-11: UCalgary (stair, pendant lights and trim), Calgary Herald (galleries,
// planters and canteen furniture), Starcraft Construction (service counters).
// https://esl.ucalgary.ca/japanese/university-calgary-jp
// https://ca.news.yahoo.com/now-time-u-c-students-215154217.html
// https://starcraftconstruction.com/gallery-retail-machall-food-court.htm
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { RoomKit } from "./kit";
import { hallGarden } from "./hallGarden";
import { counters, seating } from "./hallCourt";
import { tiles, windows } from "./hallLight";

const cream = 0xffddaa, ivory = 0xfff4d7, wine = 0x903c31, dark = 0x602920;
const glass = 0x7dc9cd;
type Beam = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, roll?: number, yaw?: number) => void;

/** The return flight and the half-round landing. Shared pitch for glass, stringer and handrail. */
function stair({ box, cylinder, block }: RoomKit, beam: Beam) {
  const run = 4.5, rise = 2.12, landing = -5.1;
  block(-6.5, -8, 6.56, 3.78);
  for (const s of [-1, 1]) {
    const z = -8 + s * 0.95;
    const roll = s * Math.atan2(rise, run), length = Math.hypot(rise, run);
    for (let i = 0; i < 12; i++) {
      const x = landing - (11.5 - i) * run / 12;
      const y = rise - s * (11.5 - i) * rise / 12;
      box(0xb69274, x, y - 0.105, z, run / 12, 0.21, 1.83);
      box(ivory, x, y, z, run / 12 + 0.018, 0.038, 1.85);
      if (i % 3 === 1) for (const side of [-1, 1]) cylinder(cream, x, y + 0.49, z + side * 0.89, 0.022, 0.98, 7);
    }
    for (const side of [-1, 1]) {
      const edge = z + side * 0.89, x = landing - run / 2, y = rise - s * rise / 2;
      beam(wine, x, y - 0.05, edge, length + 0.12, 0.34, 0.121, roll);
      beam(glass, x, y + 0.54, edge, length, 0.77, 0.03, roll);
      beam(ivory, x, y + 1, edge, length + 0.055, 0.071, 0.074, roll);
    }
  }
  cylinder(wine, landing, 1, -8, 0.35, 2, 16);
  for (let i = 0; i < 22; i++) {
    const a = (i + 0.5) * Math.PI / 22;
    const u = Math.sin(a), v = Math.cos(a);
    box(cream, landing + 0.93 * u, rise - 0.084, -8 + 0.93 * v, 0.27, 0.18, 1.87, a);
    const x = landing + 1.84 * u, z = -8 + 1.84 * v;
    box(wine, x, rise - 0.05, z, 0.28, 0.34, 0.12, a);
    beam(glass, x, rise + 0.54, z, 0.263, 0.86, 0.03, 0, a);
    box(ivory, x, rise + 1, z, 0.274, 0.071, 0.074, a);
    if (i % 4 === 2) cylinder(cream, x, rise + 0.5, z, 0.022, 1, 7);
  }
}

/** Gently bowed galleries with a burgundy inlay and turquoise glass balustrades. */
function galleries({ box, cylinder, block, text }: RoomKit, beam: Beam) {
  for (const s of [-1, 1]) {
    box(cream, 13 * s, 4.2, 0, 0.2, 8.4, 32);
    block(13 * s, 0, 0.2, 32);
    for (const z of [-11.65, 1.85, 11.65]) {
      const x = 8.92 * s;
      block(x, z, 0.64, 0.64);
      cylinder(wine, x, 1.85, z, 0.36, 3.7);
      cylinder(0xafa698, x, 0.164, z, 0.386, 0.32);
      cylinder(dark, x, 3.31, z, 0.396, 0.17);
    }
    // Office fronts behind the upper walk.
    for (let i = -7; i <= 7; i++) {
      const z = i * 2;
      box(i % 4 ? 0x607682 : 0x46555b, 12.81 * s, 5.49, z, 0.08, 2.5, 1.97);
      box(0xd0ccbb, 12.74 * s, 5.49, z - 1, 0.11, 2.5, 0.068);
      box(0xc0c4bd, 12.72 * s, 5.17, z, 0.1, 0.039, 2);
    }
    box(wine, 12.79 * s, 6.87, 0, 0.2, 0.19, 32);
    const edge = (z: number) => 7.4 + 0.013 * z * z;
    for (let j = -13; j < 13; j++) {
      const x = s * (edge(j) + edge(j + 1)) / 2, z = j + 0.5;
      const delta = s * (edge(j + 1) - edge(j)), len = Math.hypot(1, delta);
      const yaw = Math.atan(delta);
      const rail = (color: number, y: number, w: number, h: number) => box(color, x, y, z, w, h, len + 0.017, yaw);
      // The inset deck runs into the fascia, keeping the outside edge smooth.
      box(cream, (x + 13 * s) / 2, 3.78, z, 13 - Math.abs(x), 0.8, 1);
      rail(cream, 3.81, 0.46, 0.9);
      rail(wine, 3.82, 0.48, 0.115);
      rail(ivory, 5.29, 0.075, 0.08);
      beam(glass, x, 4.76, z, 0.025, 1.03, len, 0, yaw);
      cylinder(0xa79b80, s * edge(j), 4.74, j, 0.02, 1.06, 6);
    }
    box(cream, 0, 3.77, 14.5 * s, 26, 0.96, 3.15);
    box(wine, 0, 3.8, 12.9 * s, 26, 0.12, 0.1);
    beam(glass, 0, 4.76, 13 * s, 19.2, 1.02, 0.025);
    box(ivory, 0, 5.29, 13 * s, 19.2, 0.08, 0.08);
    for (let k = -8; k <= 8; k++) cylinder(0xa79b80, k * 1.1, 4.74, 13 * s, 0.022, 1.06, 6);
  }
  // Suspended lettering above the railing, visible from the entrance over the tree canopy.
  for (const x of [-4.2, 4.2]) cylinder(dark, x, 7.59, -12.79, 0.025, 1.61, 7);
  box(dark, 0, 6.28, -12.79, 10.4, 1.13, 0.18);
  box(0xf0b655, 0, 5.74, -12.67, 10.4, 0.08, 0.04);
  text("MacEwan Student Centre", ivory, 0, 6.28, -12.68, 9.5, 0.76);
}

function canopy({ box, cylinder, block, text }: RoomKit, beam: Beam) {
  // Wood-panelled wall and glazed entries opposite the main windows.
  block(0, 16, 26, 0.2);
  box(0xbc8258, 0, 4.2, 16, 26, 8.4, 0.2);
  for (let x = -12; x <= 12; x++) box(0xa36345, x, 4.2, 15.86, 0.035, 8.4, 0.07);
  for (const x of [-7, 0, 7]) {
    box(0x4e5658, x, 1.2, 15.77, 3.5, 2.4, 0.1);
    for (let i = -2; i <= 2; i++) box(0xc3baae, x + i * 0.846, 1.21, 15.68, 0.06, 2.44, 0.14);
    for (const y of [0.21, 1, 2.4]) box(0xc3baae, x, y, 15.68, 3.45, 0.08, 0.14);
    for (const u of [-0.12, 0.12]) cylinder(0xe6d2ab, x + u, 1.09, 15.57, 0.028, 0.5, 9);
  }
  text("F O O D   C O U R T", dark, 0, 3.63, 12.84, 4.3, 0.34, Math.PI);
  box(0xd6ccbb, 0, 8.48, 0, 26, 0.16, 32);
  for (let z = -15; z <= 15; z += 2) {
    box(ivory, 0, 8.34, z, 26, 0.13, 0.09);
    if (z % 4 === 1 || z % 4 === -3) for (let x = -10; x <= 10; x += 4) beam(ivory, x, 8.31, z, 1.26, 0.09, 1.26);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) box(0xb78c66, s * 12.83, 1.69, -15 + i * 0.94, 0.05, 3.34, 0.028);
    for (let j = -1; j <= 1; j++) {
      const z = -10.4 + j * 2.6;
      box(0x5d6d7a, 12.79 * s, 1.15, z, 0.08, 2.25, 2.14);
      for (const dz of [-1, 0, 1]) box(0x403b36, 12.72 * s, 1.15, z + dz, 0.12, 2.34, 0.09);
      for (const y of [0.17, 1.1, 2.27]) box(0x403b36, 12.72 * s, y, z, 0.12, 0.13, 2.11);
    }
    box(wine, 5.12 * s, 8.24, 0, 0.16, 0.37, 32);
    for (let z = -12; z <= 12; z += 4) {
      cylinder(0x847261, 5.12 * s, 7.04, z, 0.016, 2.09, 7);
      cylinder(dark, 5.12 * s, 6.03, z, 0.16, 0.095);
      beam(ivory, 5.12 * s, 5.56, z, 0.49, 0.89, 0.49);
      cylinder(cream, 5.12 * s, 5.09, z, 0.12, 0.054);
    }
  }
}

export function hall(kit: RoomKit) {
  const groups = new Map<number, THREE.BufferGeometry[]>();
  const beam: Beam = (color, x, y, z, w, h, d, roll = 0, yaw = 0) => {
    if (!groups.has(color)) groups.set(color, []);
    groups.get(color)!.push(new THREE.BoxGeometry(w, h, d).rotateZ(roll).rotateY(yaw).translate(x, y, z));
  };
  tiles(kit);
  const light = (color: number, x: number, y: number, z: number, power: number, distance: number) => {
    const lamp = new THREE.PointLight(color, power, distance);
    lamp.position.set(x, y, z);
    kit.add(lamp);
  };
  light(0xdceaff, 3, 4, -12, 82, 15);
  light(0xfff1d6, -4, 5.3, 2.5, 34, 14);
  for (const side of [-1, 1]) light(0xffefca, 9.5 * side, 2.5, 2, 13, 9);
  windows(kit);
  galleries(kit, beam);
  canopy(kit, beam);
  stair(kit, beam);
  hallGarden(kit);
  counters(kit);
  seating(kit);
  for (const [color, gs] of groups) {
    const glazing = color === glass;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: glazing, opacity: glazing ? 0.38 : 1, depthWrite: !glazing });
    kit.add(new THREE.Mesh(mergeGeometries(gs), mat));
  }
  return { x: -2.35, z: 8.55, bearing: 0.07 };
}
