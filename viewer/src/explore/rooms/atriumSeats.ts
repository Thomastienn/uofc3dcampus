// The orange circular booths and red X benches in Schulich's seating court.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { RoomKit } from "./kit";

const { cos, sin, PI } = Math;
const STEEL = 0x7f868c, BLACK = 0x323238;

function table({ cylinder, block, box }: RoomKit, x: number, z: number, laptop: boolean) {
  block(x, z, 1.02, 1.02);
  cylinder(STEEL, x, 0.029, z, 0.38, 0.058, 32);
  cylinder(STEEL, x, 0.36, z, 0.056, 0.65);
  cylinder(0x8a8a85, x, 0.69, z, 0.6, 0.04, 40);
  cylinder(0xfdfcf7, x, 0.721, z, 0.6, 0.024, 40);
  if (!laptop) return;
  box(0x9ba1ae, x, 0.745, z, 0.37, 0.02, 0.25);
  box(0x435465, x, 0.759, z - 0.03, 0.32, 0.01, 0.14);
  box(0xb5bec5, x, 0.87, z - 0.124, 0.37, 0.245, 0.019);
  box(0x2e3545, x, 0.87, z - 0.111, 0.348, 0.218, 0.008);
  for (let i = 0; i < 6; i++) {
    const w = 0.09 + 0.09 * sin(i * 2);
    box(i % 2 ? 0x96ead2 : 0xffb774, x - 0.15 + w / 2, 0.94 - i * 0.024, z - 0.105, w, 0.007, 0.002);
  }
  cylinder(0xeee5dc, x + 0.36, 0.81, z, 0.042, 0.154);
  cylinder(0xb57e55, x + 0.36, 0.81, z, 0.043, 0.078);
  cylinder(BLACK, x + 0.36, 0.89, z, 0.046, 0.019);
}

function studyGroup(kit: RoomKit, x: number, z: number, a: number) {
  const { box, cylinder, block } = kit;
  table(kit, x, z, true);
  for (let i = 0; i < 3; i++) {
    const yaw = a + i * 2 * PI / 3, px = x + sin(yaw), pz = z + cos(yaw);
    box(BLACK, px, 0.45, pz, 0.5, 0.06, 0.48, yaw);
    box(BLACK, px + sin(yaw) * 0.22, 0.666, pz + cos(yaw) * 0.22, 0.49, 0.38, 0.048, yaw);
    block(px, pz, 0.5, 0.52, yaw);
    for (const u of [-0.19, 0.19]) for (const v of [-0.19, 0.19])
      cylinder(STEEL, px + u * cos(yaw) + v * sin(yaw), 0.22, pz + v * cos(yaw) - u * sin(yaw), 0.017, 0.44, 6);
  }
}

function cross({ block, box }: RoomKit, x: number, z: number, yaw: number) {
  for (let i = 0; i < 4; i++) {
    const a = yaw + i * PI / 2, px = x + cos(a) * 1.07, pz = z - sin(a) * 1.07;
    box(0x831722, px, 0.06, pz, 1.42, 0.12, 0.68, a);
    box(0xd51b32, px, 0.24, pz, 1.39, 0.36, 0.72, a);
    box(0xe32b3f, px, 0.44, pz, 1.39, 0.05, 0.71, a);
    if (i < 2) block(x, z, 3.55, 0.72, a);
  }
  box(0xdb182f, x, 0.256, z, 0.733, 0.425, 0.733, yaw);
}

export function courtSeats(kit: RoomKit) {
  // Bevelled annular cushions. Leave a wider opening at the aisle.
  const parts: THREE.BufferGeometry[] = [];
  function booth(x: number, z: number, yaw: number, laptop: boolean) {
    table(kit, x, z, laptop);
    for (let i = 0; i < 5; i++) {
      const start = yaw + i * PI / 3 + 0.02, end = start + PI / 3 - 0.06;
      const segment = (r: number, y: number, h: number) => {
        const shape = new THREE.Shape();
        shape.absarc(0, 0, 1.91, start, end, false);
        shape.absarc(0, 0, r, end, start, true);
        shape.closePath();
        const g = new THREE.ExtrudeGeometry(shape, {
          depth: h, curveSegments: 7, bevelEnabled: true, bevelThickness: 0.023, bevelSize: 0.022, bevelSegments: 2,
        }).rotateX(-PI / 2);
        // Darken the seams and the fabric toward the floor.
        const p = g.attributes.position, colors = new Float32Array(p.count * 3);
        const low = new THREE.Color(0xc6540b), top = new THREE.Color(0xff941b);
        for (let k = 0; k < p.count; k++) (p.getY(k) <= 0 ? low : top).toArray(colors, k * 3);
        g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        parts.push(g.translate(x, y, z));
      };
      segment(1.32, 0.035, 0.38);
      if (!(i % 2)) segment(1.74, 0.46, 0.26);
      for (let j = 0; j < 3; j++) {
        const a = start + (end - start) * (j + 0.5) / 3;
        kit.block(x + cos(a) * 1.62, z - sin(a) * 1.62, 0.63, 0.59, a);
      }
    }
  }
  booth(-3.3, 7.3, 0.64, true);
  booth(3.5, 1.6, 3.56, true);
  booth(-3.5, -4.5, 0.4, true);
  booth(3.3, -10.5, 3.55, false);
  cross(kit, 3.5, 7.4, 0.69);
  cross(kit, -3.3, 1, 0.32);
  cross(kit, -3.4, -10.3, 0.76);
  studyGroup(kit, 3.6, -4.5, 0.14);
  studyGroup(kit, 3.3, 13, 0.63);
  kit.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
}
