import * as THREE from "three";
import type { RoomKit } from "./kit";

/** A folded leaf with a bright vein and a drooping tip. One mesh for all the greenery in the atrium. */
export function hallGarden({ box, cylinder, add, block }: RoomKit) {
  const positions: number[] = [], colors: number[] = [];
  const greens = [0x358453, 0x4f974c, 0x77ae50, 0x346749, 0x1c5841];
  const gold = Math.PI * (3 - Math.sqrt(5));
  function rosette(x: number, y: number, z: number, size: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = gold * i + x + z, u = Math.sin(a), v = Math.cos(a);
      const len = size * (0.7 + 0.28 * Math.cos(i * 21.1));
      const height = size * (0.53 - i / count), color = new THREE.Color(greens[i % greens.length]);
      const point = (t: number, lateral: number, tint: number) => {
        const flex = Math.sin(t * Math.PI), width = flex * lateral * len * 0.19;
        positions.push(x + len * t * u + width * v, y + t * height + len * flex * (lateral ? 0.21 : 0.28), z + len * t * v - width * u);
        const light = tint * (0.52 + t * 0.75);
        colors.push(color.r * light, color.g * light, color.b * light);
      };
      for (const side of [-1, 1]) {
        const tint = side < 0 ? 1 : 0.68;
        point(0, 0, tint); point(0.52, 0, tint); point(0.52, side, tint);
        point(0.52, side, tint); point(0.52, 0, tint); point(1, 0, tint);
      }
    }
  }

  function planter(x: number, z: number, tree: boolean) {
    block(x, z, 1.8, 1.8);
    box(0x925a48, x, 0.28, z, 1.78, 0.5, 1.78);
    box(0xc3bcb5, x, 0.09, z, 1.8, 0.18, 1.8);
    box(0xefe6da, x, 0.53, z, 1.85, 0.09, 1.85);
    box(0x513933, x, 0.58, z, 1.57, 0.04, 1.57);
    for (let i = 0; i < 10; i++) {
      const u = x + 0.6 * Math.cos(i * gold), v = z + 0.6 * Math.sin(i * gold);
      rosette(u, 0.68, v, 0.52 + 0.12 * Math.sin(i), 13);
      if (i % 3 === 0) {
        cylinder(0x488742, u, 0.82, v, 0.025, 0.42, 5);
        for (let k = 0; k < 5; k++) cylinder(0xfa7064, u + 0.05 * Math.cos(k * gold), 1.05, v + 0.05 * Math.sin(k * gold), 0.05, 0.09, 5);
      }
    }
    if (tree) {
      cylinder(0x825234, x, 1.7, z, 0.07, 2.25, 9);
      for (let i = 0; i < 6; i++) {
        const u = x + 0.36 * Math.cos(i * gold), v = z + 0.36 * Math.sin(i * gold);
        cylinder(0x815741, u, 1.14 + i * 0.125, v, 0.04, 1.2 + i * 0.25, 7);
        rosette(u, 1.74 + i * 0.25, v, 1, 26);
      }
      rosette(x, 2.85, z, 1.32, 24);
    } else rosette(x, 0.72, z, 1.1, 30);
  }
  planter(-0.92, -2.8, true);
  planter(0.92, -2.8, false);
  planter(0.92, -0.96, true);

  // Ivy trails spill over the gallery fascia on both sides.
  for (const s of [-1, 1]) for (let i = -7; i <= 7; i++) {
    const z = i * 1.7, x = s * (7.4 + 0.013 * z * z);
    rosette(x - 0.18 * s, 4.33, z, 0.53, 17);
    for (let j = 0; j < 3; j++) {
      const n = Math.round(4 + 2 * Math.sin(z + j * 16.3));
      for (let k = 0; k < n; k++) {
        rosette(x - 0.32 * s, 4.26 - k * 0.105, z + j * 0.16 + Math.sin(k) * 0.05, 0.24, 6);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}
