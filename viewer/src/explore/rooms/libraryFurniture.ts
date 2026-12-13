import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { RoomKit } from "./kit";

const sides = [-1, 1], steel = 0x8b9faa, dark = 0x343943, white = 0xfdf9ee;
const orange = 0xf28327, olive = 0xb1b377, teak = 0x975735;
const bindings = [0x586381, 0xedbb50, 0xe66c58, 0x379099, 0xecdfb6, 0x545760, 0x854737];

// The distinctive open yellow room dividers have irregular polygonal cubbies.
// Clip the rectangle against every other cell's perpendicular bisector to get
// one Voronoi cell per point. Only the wooden webs are solid.
function divider(kit: RoomKit, random: () => number, floor: CanvasRenderingContext2D, x: number, z: number, yaw: number) {
  const w = 4.4, h = 2.28, depth = 0.4;
  const sites = Array.from({ length: 32 }, (_, i) => new THREE.Vector2(
    (i % 8 + random()) * w / 8 - w / 2, (Math.floor(i / 8) + random()) * h / 4));
  const pieces: THREE.BufferGeometry[] = [];
  const seen = new Set<string>();
  // A copy of each board, projected in the same direction as the window shadows.
  floor.save();
  floor.transform(Math.cos(yaw), -Math.sin(yaw), -1.2, 0.468, x, z);
  floor.beginPath();
  for (const p of sites) {
    let cell = [new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0),
      new THREE.Vector2(w / 2, h), new THREE.Vector2(-w / 2, h)];
    for (const q of sites) {
      if (q === p) continue;
      const next = [];
      for (let i = 0; i < cell.length; i++) {
        const a = cell[i], b = cell[(i + 1) % cell.length];
        const da = a.distanceToSquared(p) - a.distanceToSquared(q);
        const db = b.distanceToSquared(p) - b.distanceToSquared(q);
        if (da < 0) next.push(a);
        if ((da < 0) !== (db < 0)) next.push(a.clone().lerp(b, da / (da - db)));
      }
      cell = next;
    }
    for (let i = 0; i < cell.length; i++) {
      const a = cell[i], b = cell[(i + 1) % cell.length], mid = a.clone().lerp(b, 0.5);
      const key = mid.x.toFixed(4) + "," + mid.y.toFixed(4);
      if (seen.has(key)) continue;
      seen.add(key);
      floor.moveTo(a.x, a.y);
      floor.lineTo(b.x, b.y);
      const edge = new THREE.BoxGeometry(a.distanceTo(b) + 0.012, 0.039, depth);
      pieces.push(edge.rotateZ(Math.atan2(b.y - a.y, b.x - a.x)).translate(mid.x, mid.y, 0));
    }
  }
  floor.stroke();
  floor.restore();
  const mesh = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshLambertMaterial({ color: 0xffe897 }));
  mesh.rotation.y = yaw;
  mesh.position.set(x, 0, z);
  kit.add(mesh);
  kit.block(x, z, w, depth, yaw);
}

function notebook(kit: RoomKit, x: number, y: number, z: number, color: number) {
  kit.box(color, x, y + 0.02, z, 0.215, 0.04, 0.282, 0.18);
  kit.box(white, x + 0.004, y + 0.02, z, 0.215, 0.032, 0.276, 0.18);
  kit.box(dark, x + 0.064, y + 0.041, z - 0.012, 0.01, 0.003, 0.283, 0.18);
}

function laptop({ box, cylinder }: RoomKit, x: number, y: number, z: number) {
  box(steel, x, y + 0.009, z, 0.35, 0.018, 0.239);
  box(dark, x, y + 0.025, z - 0.031, 0.302, 0.012, 0.11);
  box(0xbac6ca, x, y + 0.019, z + 0.075, 0.1, 0.005, 0.066);
  box(dark, x, y + 0.12, z - 0.12, 0.351, 0.235, 0.013);
  box(0x42769a, x, y + 0.12, z - 0.112, 0.329, 0.212, 0.004);
  box(white, x + 0.02, y + 0.12, z - 0.109, 0.193, 0.172, 0.002);
  for (let i = 0; i < 5; i++) box(steel, x, y + 0.16 - i * 0.018, z - 0.107, 0.13, 0.005, 0.003);
  cylinder(white, x - 0.265, y + 0.075, z, 0.041, 0.15);
  cylinder(teak, x - 0.265, y + 0.077, z, 0.044, 0.065);
  cylinder(dark, x - 0.265, y + 0.155, z, 0.046, 0.015);
}

function chair({ box }: RoomKit, x: number, z: number, side: number, high: boolean) {
  const y = high ? 0.74 : 0.43, color = high ? orange : olive;
  box(color, x, y, z, 0.47, high ? 0.04 : 0.13, 0.45);
  box(color, x, y + 0.18, z + 0.21 * side, 0.47, high ? 0.33 : 0.43, high ? 0.04 : 0.11);
  for (const sx of sides) for (const sz of sides) {
    const thickness = high ? 0.018 : 0.042;
    box(high ? steel : teak, x + 0.19 * sx, y / 2, z + 0.18 * sz, thickness, y, thickness);
  }
  if (high) box(steel, x, 0.26, z - 0.18 * side, 0.39, 0.02, 0.02);
}

function bar(kit: RoomKit, maple: THREE.BufferGeometry[], x: number, z: number) {
  maple.push(new THREE.BoxGeometry(4.2, 0.106, 0.87).translate(x, 1.027, z));
  for (const s of sides) {
    maple.push(new THREE.BoxGeometry(0.11, 0.98, 0.87).translate(x + 2.045 * s, 0.49, z));
    kit.box(teak, x + 2.045 * s, 0.017, z, 0.112, 0.034, 0.873);
    for (const dx of [-1.44, -0.48, 0.48, 1.44]) chair(kit, x + dx, z + s * 0.64, s, true);
  }
  kit.block(x, z, 4.2, 1.75);
  notebook(kit, x - 1.4, 1.08, z + 0.13, 0x007879);
  notebook(kit, x + 0.08, 1.08, z - 0.13, dark);
  laptop(kit, x + 1.43, 1.08, z + 0.19);
}

function studyTables(kit: RoomKit, random: () => number) {
  const maple: THREE.BufferGeometry[] = [];
  for (const z of [-6, -0.8, 4.4]) bar(kit, maple, -0.55, z);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#ffae60";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const y = random() * 256;
    c.strokeStyle = `rgba(162,81,30,${random() * 0.23})`;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(40, y + random() * 4, 170, y - random() * 3, 256, y);
    c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  kit.add(new THREE.Mesh(mergeGeometries(maple), new THREE.MeshLambertMaterial({ map })));
}

function lounge(kit: RoomKit, x: number, z: number) {
  kit.block(x, z, 1.09, 3.42);
  for (const s of sides) {
    for (const dx of sides) kit.box(steel, x + dx * 0.43, 0.14, z + s * 1.56, 0.06, 0.28, 0.06);
    kit.box(0x027982, x, 0.295, z + s * 0.85, 1.05, 0.18, 1.695);
    kit.box(0x16bdc2, x, 0.375, z + s * 0.85, 1.09, 0.15, 1.695);
    kit.cylinder(steel, x + 0.4 * s, 0.55, z + s * 1.32, 0.022, 0.36);
    kit.cylinder(white, x + 0.4 * s, 0.745, z + s * 1.32, 0.215, 0.035);
  }
}

function cafe(kit: RoomKit, floor: CanvasRenderingContext2D, x: number, z: number, i: number) {
  kit.cylinder(steel, x, 0.02, z, 0.32, 0.04);
  kit.cylinder(steel, x, 0.38, z, 0.047, 0.72);
  kit.cylinder(i % 2 ? white : teak, x, 0.74, z, 0.49, 0.045, 32);
  for (const s of sides) chair(kit, x, z + s * 0.73, s, false);
  kit.block(x, z, 0.99, 1.91);
  floor.beginPath();
  floor.arc(x - 0.89, z + 0.35, 0.49, 0, 2 * Math.PI);
  for (const s of sides) floor.rect(x - 0.75, z + 0.73 * s - 0.06, 0.5, 0.46);
  floor.fill();
  if (i % 3 === 0) laptop(kit, x, 0.764, z + 0.15);
  notebook(kit, x + 0.08, 0.764, z - 0.22, bindings[i % bindings.length]);
}

// Book carts and computer carrels along the quieter side of the commons.
function stacks(kit: RoomKit, random: () => number, x: number, z: number) {
  kit.block(x, z, 3.9, 0.48);
  kit.box(dark, x, 0.81, z, 3.89, 1.62, 0.28);
  for (let s = -2; s <= 2; s++) kit.box(white, x + s * 0.96, 0.81, z, 0.046, 1.62, 0.48);
  for (let r = 0; r <= 4; r++) {
    const y = 0.078 + 0.383 * r;
    kit.box(white, x, y, z, 3.9, 0.045, 0.48);
    if (r === 4) continue;
    for (let s = -2; s < 2; s++) for (let i = 0; i < 13; i++) {
      const h = 0.215 + 0.11 * random(), dx = 0.96 * s + 0.062 + i * 0.069;
      kit.box(bindings[Math.floor(random() * bindings.length)], x + dx, y + 0.023 + h / 2, z, 0.065, h, 0.39 + 0.04 * random());
      if (random() < 0.4) kit.box(white, x + dx, y + 0.093, z, 0.056, 0.025, 0.439);
    }
  }
}

function carrels(kit: RoomKit, x: number, z: number) {
  kit.block(x, z, 4.8, 2.52);
  kit.box(white, x, 0.74, z, 4.8, 0.055, 1.43);
  kit.box(0xa4bdd4, x, 0.73, z, 4.81, 1.46, 0.08);
  for (let i = 0; i <= 4; i++) kit.box(white, x + i * 1.2 - 2.4, 0.64, z, 0.055, 1.28, 1.45);
  for (let i = 0; i < 4; i++) for (const s of sides) {
    const px = x + i * 1.2 - 1.8;
    chair(kit, px, z + s * 1.015, s, false);
    kit.box(dark, px, 0.87, z + 0.21 * s, 0.09, 0.21, 0.08);
    kit.box(dark, px, 1.095, z + 0.21 * s, 0.58, 0.36, 0.067);
    kit.box(0x27516b, px, 1.1, z + 0.246 * s, 0.55, 0.323, 0.008);
    kit.box(dark, px, 0.78, z + 0.51 * s, 0.44, 0.025, 0.15);
  }
}

export function furnish(kit: RoomKit, random: () => number, floor: CanvasRenderingContext2D) {
  divider(kit, random, floor, 7.75, -4.2, -0.44);
  divider(kit, random, floor, 7.75, 4.9, 0.28);
  for (const [i, z] of [-7.6, -4, -0.1, 3.4, 7.4].entries()) cafe(kit, floor, 11.7, z, i);
  for (const [i, z] of [-7.7, -1.6, 1.95, 7.5].entries()) cafe(kit, floor, 7.65, z, i + 3);
  studyTables(kit, random);
  for (const z of [-5.6, 0, 5.6]) carrels(kit, -9.7, z);
  for (const z of [-8.9, 8.9]) {
    stacks(kit, random, -9, z);
    stacks(kit, random, -3.8, z);
  }
  for (const s of sides) {
    lounge(kit, -4.42, 4.65 * s);
    kit.box(0xae1b39, -2.26, 2.46, 9.87 * s, 7.24, 1.38, 0.089);
    kit.text("Taylor Family Digital Library", white, -2.26, 2.46, 9.8 * s, 6.46, 0.59, s < 0 ? 0 : Math.PI);
  }
}
