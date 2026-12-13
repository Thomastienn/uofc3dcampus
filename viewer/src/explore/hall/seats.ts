// The court's orange ring booths and red crosses (photos, 2016) and the floor cushions on the steps. Shaded once
// by their normals like the rest of the hall (parts.ts), so they stay lit at night. The seat spacing and the cushion count are guesses.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CHAIRS, SEATS, TOP, TREAD, STAIR_Z, stepTop, SOUTH } from "./plan";

const { PI, cos, sin } = Math;
const R_OUT = 1.35, R_IN = 0.78, DRUM = 0.6;

function tinted(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
  const c = new THREE.Color(), { normal } = g.attributes, n = normal.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.setHex(color).multiplyScalar(normal.getY(i) > 0.7 ? 1 : 0.66 + 0.14 * Math.abs(normal.getX(i))).toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g.translate(x, y, z);
}

/** A ring sector from the inner to the outer radius, as an extrusion up from y. */
function sector(a0: number, a1: number, r0: number, r1: number, h: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, a0, a1, false);
  s.absarc(0, 0, r0, a1, a0, true);
  return new THREE.ExtrudeGeometry(s, { depth: h, curveSegments: 6, bevelEnabled: false }).rotateX(-PI / 2);
}

function booth(x: number, z: number, yaw: number): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a0 = yaw + i * PI / 3 + 0.015, a1 = a0 + PI / 3 - 0.03;
    parts.push(tinted(sector(a0, a1, R_IN, R_OUT, 0.44), 0xf0701c, x, 0, z));
    if (i % 2 === 0) parts.push(tinted(sector(a0, a1, R_OUT - 0.18, R_OUT, 0.42), 0xe0620f, x, 0.44, z));
  }
  parts.push(tinted(new THREE.CylinderGeometry(DRUM, DRUM, 0.48, 28), 0x7d7872, x, 0.24, z));
  parts.push(tinted(new THREE.CylinderGeometry(DRUM, DRUM, 0.02, 28), 0xe9e8e4, x, 0.49, z));
  return parts;
}

function cross(x: number, z: number, yaw: number): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [tinted(new THREE.BoxGeometry(0.62, 0.45, 0.62).rotateY(yaw), 0xc8232f, x, 0.225, z)];
  for (let i = 0; i < 4; i++) {
    const a = yaw + i * PI / 2;
    parts.push(tinted(new THREE.BoxGeometry(0.72, 0.45, 0.62).rotateY(a), 0xc8232f, x + cos(a) * 0.65, 0.225, z - sin(a) * 0.65));
  }
  return parts;
}

/** Flat floor chairs in red, orange, yellow and magenta on the steps and by the stair. */
function cushions(): THREE.BufferGeometry[] {
  const colors = [0xd8142b, 0xf58220, 0xf7b500, 0xd6197f];
  const at: [number, number, number][] = [[1, -273.4, 0], [1, -275.9, 1], [2, -272.6, 2], [2, -277.2, 3], [3, -274.2, 1], [3, -276.5, 0],
    [4, -273, 3], [4, -275.2, 2], [5, -277.2, 0], [5, -272.8, 1], [6, -274.8, 3], [6, -276.6, 2], [2, -274.9, 1]];
  return at.map(([k, z, c]) => tinted(new THREE.BoxGeometry(0.62, 0.07, 0.95), colors[c],
    TOP + (k - 0.5) * TREAD, stepTop(k) + 0.04, Math.min(Math.max(z, STAIR_Z[1] + 0.8), SOUTH - 0.7)));
}

function armchair(x: number, z: number): THREE.BufferGeometry[] {
  return [tinted(new THREE.BoxGeometry(0.78, 0.4, 0.72), 0xe8571b, x, 4.22, z), tinted(new THREE.BoxGeometry(0.78, 0.55, 0.14), 0xd94d14, x, 4.7, z + 0.32),
    tinted(new THREE.BoxGeometry(0.12, 0.2, 0.7), 0xd94d14, x - 0.4, 4.5, z), tinted(new THREE.BoxGeometry(0.12, 0.2, 0.7), 0xd94d14, x + 0.4, 4.5, z)];
}

export function seats() {
  const parts = [...CHAIRS.flatMap(([x, z]) => armchair(x, z)), ...SEATS.flatMap(({ kind, x, z }, i) => kind === "booth" ? booth(x, z, 0.5 + i) : cross(x, z, PI / 4 + 0.05 * (i % 3))), ...cushions()];
  return new THREE.Mesh(mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g)), new THREE.MeshBasicMaterial({ vertexColors: true }));
}
