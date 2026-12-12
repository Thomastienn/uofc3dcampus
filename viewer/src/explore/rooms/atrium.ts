// Schulich atrium, visual interpretation of the seating court. Dimensions, placements, glazing
// and the scene beyond are illustrative. The stairs and upper levels are scenery.
// Photo references viewed 2026-12-11:
// https://schulich.ucalgary.ca/about/office-dean/schulich-zoom-backgrounds (Engineering Complex 3, ENG Fourth Floor)
// https://www.rjc.ca/project-details/cnrl-engineering-complex.html (the stair and gallery axis)
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { RoomKit } from "./kit";
import { courtSurfaces } from "./atriumSurfaces";
import { courtSeats } from "./atriumSeats";

const WHITE = 0xfdfdfd, METAL = 0x858d92, YELLOW = 0xffd41e, INK = 0x343538;
const LEVEL = 4.1;

/** A pinboard of abstract student posters. No event names or dates are implied. */
function notices({ box, block }: RoomKit, z: number) {
  box(0x6c6764, -10.69, 1.62, z, 0.21, 1.64, 4.6);
  box(0x827566, -10.56, 1.62, z, 0.08, 1.52, 4.48);
  const colors = [0xffefce, 0x192f54, 0x259c98, 0xed5566, 0x86ccf0, 0xfca556, 0xe9e9e9];
  for (let i = 0; i < 18; i++) {
    const y = (i < 9 ? 1.99 : 1.31) + 0.04 * Math.sin(i * 2), p = z + (i % 9 - 4) * 0.48;
    if (i === 3 || i === 16) continue;
    box(colors[i % 7], -10.5, y, p, 0.042, 0.61, 0.41);
    box(colors[(i + 3) % 7], -10.47, y + 0.12, p, 0.025, 0.22, 0.35);
    for (let j = 0; j < 4; j++)
      box(i % 7 === 1 ? WHITE : INK, -10.47, y - 0.05 * (j + 1), p, 0.025, 0.017, j < 3 ? 0.32 : 0.18);
  }
  // Sorting bins below, with inset openings.
  for (let j = -1; j <= 1; j++) {
    const p = z + j * 0.58;
    box(0x989fa4, -10.19, 0.4, p, 0.58, 0.8, 0.565);
    box([0x36789e, 0x54855b, INK][j + 1], -10.19, 0.83, p, 0.59, 0.075, 0.57);
    box(0x1c2126, -10.19, 0.872, p, 0.27, 0.012, 0.38);
  }
  block(-10.19, z, 0.59, 1.74);
}

/** A pair of flights between each central landing and the return on either side. */
function stairs(kit: RoomKit, beam: Beam) {
  const { box, cylinder, block } = kit;
  block(0, -17.5, 21.6, 5);
  for (const s of [-1, 1]) {
    for (const x of [1.98, 7]) box(WHITE, s * x, 8.2, -15.28, 0.34, 16.4, 0.34);
    for (let i = 0; i < 6; i++) {
      const y = i * LEVEL / 2, z = i % 2 ? -18.22 : -16.25;
      const a = i % 2 ? 2 : 5.96, b = 7.96 - a;
      if (!(i % 2)) box(WHITE, 7.1 * s, y - 0.15, -17.25, 2.3, 0.3, 3.9);
      for (let j = 0; j < 12; j++) {
        const x = (a + (b - a) * (j + 0.5) / 12) * s, h = y + (j + 1) * LEVEL / 24;
        box(0xb7b3ac, x, h - 0.11, z, 0.331, 0.22, 1.82);
        box(0xebe9e5, x, h - 0.02, z, 0.34, 0.04, 1.83);
        for (const dz of [-0.84, 0.84]) cylinder(METAL, x, h + 0.46, z + dz, 0.017, 0.94, 6);
      }
      for (const dz of [-0.86, 0.86]) {
        beam(WHITE, a * s, y - 0.12, b * s, y + LEVEL / 2 - 0.12, z + dz, 0.24, 0.17);
        beam(INK, a * s, y + 1.01, b * s, y + LEVEL / 2 + 1.01, z + dz, 0.052, 0.052);
      }
      if (s > 0 && i % 2) {
        box(WHITE, 0, y - 0.16, -17.25, 4, 0.32, 3.9);
        box(METAL, 0, y + 1, -15.32, 4, 0.055, 0.055);
        for (let j = -9; j <= 9; j++) cylinder(METAL, j * 0.2, y + 0.5, -15.32, 0.017, 1, 6);
      }
    }
  }
}

/** Tinted glass balustrades, high-back seats and the yellow office wall. */
function galleries(kit: RoomKit, glass: (x: number, y: number, z: number, w: number, d: number) => void) {
  const { box, cylinder, block } = kit;
  for (const s of [-1, 1]) {
    const wall = 10.9 * s;
    box(s < 0 ? YELLOW : 0xe9e4de, wall, 8.2, 0, 0.2, 16.4, 40);
    block(wall, 0, 1, 40);
    box(INK, 10.77 * s, 0.08, 0, 0.06, 0.16, 40);
    for (let i = 0; i < 4; i++) {
      const y = LEVEL * i;
      for (let j = -2; j <= 2; j++) {
        const z = j * 7;
        if (s < 0) {
          if (!i && (j === 1 || j === -1)) {
            notices(kit, z);
            continue;
          }
          // Dark window returns and mullions against the painted recess.
          box(0x947029, -10.79, y + 1.72, z, 0.08, 1.41, 4.5);
          box(0x445052, -10.73, y + 1.72, z, 0.08, 1.25, 4.36);
          box(0x707c79, -10.68, y + 2.16, z, 0.025, 0.29, 4.36);
          for (const dz of [-2.17, -0.72, 0.72, 2.17]) box(0x283332, -10.64, y + 1.72, z + dz, 0.08, 1.25, 0.048);
          box(YELLOW, -10.62, y + 1.06, z, 0.37, 0.07, 4.5);
          box(0x947029, -10.76, y + 1.25, z - 3.35, 0.12, 2.5, 1.26);
          box(0xffca19, -10.68, y + 1.21, z - 3.35, 0.07, 2.42, 1.14);
          box(0x474034, -10.63, y + 1.68, z - 3.35, 0.03, 0.79, 0.18);
          box(METAL, -10.58, y + 1, z - 3, 0.09, 0.045, 0.24);
        } else {
          box(0x998e7f, 10.78, y + 1.92, z, 0.08, 3.84, 6.98);
          for (let k = -2; k <= 2; k++)
            box(k % 2 ? 0xded8cc : 0xe4dfd5, 10.68, y + 1.92, z + k * 1.4, 0.18, 3.8, 1.37);
          if (!i) {
            box(INK, 10.53, 1.28, z, 0.12, 2.56, 2.12);
            for (const d of [-1, 1]) {
              box(0x996442, 10.45, 1.23, z + d * 0.5, 0.08, 2.46, 0.98);
              box(0x535957, 10.39, 1.69, z + d * 0.5, 0.04, 0.62, 0.6);
              cylinder(0xd3d4d3, 10.31, 1.09, z + d * 0.17, 0.025, 0.59);
            }
          }
        }
      }
      if (!i) continue;
      box(WHITE, 9 * s, y - 0.51, 0, 3.7, 1.02, 40);
      box(0xcacfd0, 9 * s, y - 1.06, 0, 3.7, 0.085, 40);
      box(0xc8cacf, 7.13 * s, y - 0.08, 0, 0.09, 0.06, 40);
      box(0xbcb9b5, 10.74 * s, y - 1.17, 0, 0.18, 0.18, 40);
      box(METAL, 7.2 * s, y + 1.04, 0, 0.085, 0.055, 40);
      glass(7.2 * s, y + 0.52, 0, 0.018, 40);
      for (let j = -12; j <= 12; j++) {
        box(0xa3c0c6, 7.2 * s, y + 0.52, j * 1.58, 0.025, 1.04, 0.016);
        box(0xfaf5e0, 9.6 * s, y - 1.12, j * 1.58, 0.18, 0.04, 1.25);
        if (j % 3 || i !== 1) continue;
        box(0xdd2b22, 8.36 * s, y + 0.74, j * 1.58, 0.16, 0.95, 0.66);
        box(INK, 8 * s, y + 0.45, j * 1.58, 0.68, 0.15, 0.66);
        cylinder(METAL, 8 * s, y + 0.2, j * 1.58, 0.05, 0.4);
      }
    }
    for (let j = -2; j <= 2; j++) {
      cylinder(WHITE, s * 7, 8.2, j * 6, 0.24, 16.4, 24);
      cylinder(0xb7bbc0, s * 7, 0.08, j * 6, 0.25, 0.16, 24);
      for (let i = 1; i < 4; i++) {
        cylinder(0xd0d5d9, s * 7, i * LEVEL - 0.14, j * 6, 0.256, 0.15);
        box(0xd0d5d9, s * 7, i * LEVEL - 0.55, j * 6, 0.22, 0.6, 0.55);
      }
      block(s * 7, j * 6, 0.48, 0.48);
    }
  }
}

type Beam = (color: number, x1: number, y1: number, x2: number, y2: number, z: number, h: number, d: number) => void;

export function atrium(kit: RoomKit) {
  const { box, block, add, text } = kit;
  const beams: THREE.BufferGeometry[] = [], panes: THREE.BufferGeometry[] = [];
  const beam: Beam = (color, x1, y1, x2, y2, z, h, d) => {
    const g = new THREE.BoxGeometry(Math.hypot(x2 - x1, y2 - y1), h, d);
    g.rotateZ(Math.atan2(y2 - y1, x2 - x1)).translate((x1 + x2) / 2, (y1 + y2) / 2, z);
    const tint = new THREE.Color(color), colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    beams.push(g);
  };
  courtSurfaces(kit);
  // Cool diffuse fill from the skylight.
  add(new THREE.HemisphereLight(0xc9e6ff, 0xddefff, 0.79));
  galleries(kit, (x, y, z, w, d) => panes.push(new THREE.BoxGeometry(w, 1.04, d).translate(x, y, z)));
  stairs(kit, beam);
  courtSeats(kit);

  // South glazing, braced behind the cross-gallery, and the open skylight.
  block(0, 20, 22, 0.3);
  for (let i = -6; i <= 6; i++) box(METAL, i * 1.7, 8.2, 19.95, 0.08, 16.4, 0.1);
  for (let i = 0; i <= 8; i++) box(METAL, 0, 2.05 * i, 19.95, 22, 0.06, 0.1);
  for (const s of [-1, 1]) {
    beam(WHITE, 7 * s, 0, 0, 8.2, 19.7, 0.32, 0.28);
    beam(WHITE, 0, 8.2, 7 * s, 16.4, 19.7, 0.32, 0.28);
    box(WHITE, 9 * s, 16.1, 0, 4.2, 0.65, 40);
  }
  for (let i = 1; i < 4; i++) {
    const y = i * LEVEL;
    box(WHITE, 0, y - 0.5, 18.75, 14.4, 1, 2.5);
    box(METAL, 0, y + 1.04, 17.5, 14.4, 0.055, 0.08);
    panes.push(new THREE.BoxGeometry(14.4, 1.04, 0.018).translate(0, y + 0.52, 17.5));
    if (i !== 2) {
      box(WHITE, 0, y - 0.52, -14.5, 14.4, 1.04, 1.7);
      box(METAL, 0, y + 1.04, -13.73, 14.4, 0.055, 0.08);
      panes.push(new THREE.BoxGeometry(14.4, 1.04, 0.018).translate(0, y + 0.52, -13.73));
    }
    for (const s of [-1, 1]) {
      if (i === 2 && s < 0) continue;
      const z = s < 0 ? -13.73 : 17.51;
      box(0xb6bbbf, 0, y - 1.08, z, 14.4, 0.09, 0.18);
      for (let j = -5; j <= 5; j++) box(0x778789, j * 1.28, y + 0.52, z, 0.016, 1.05, 0.025);
    }
  }
  for (let i = -6; i <= 6; i++) box(WHITE, 0, 16, 3 * i, 14, 0.38, 0.17);
  for (let i = -3; i <= 3; i++) box(WHITE, 2 * i, 16.25, 0, 0.115, 0.18, 40);
  box(WHITE, 0, 13.8, -17.5, 14.4, 0.8, 5);
  text("Schulich School of Engineering", INK, 0, 3.58, -13.64, 9, 0.57);
  add(new THREE.Mesh(mergeGeometries(beams), new THREE.MeshLambertMaterial({ vertexColors: true })));
  add(new THREE.Mesh(mergeGeometries(panes),
    new THREE.MeshBasicMaterial({ color: 0x83bac3, transparent: true, opacity: 0.18, depthWrite: false })));
  return { x: 0, z: 12.3, bearing: 0 };
}
