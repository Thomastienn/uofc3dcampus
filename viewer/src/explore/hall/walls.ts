// The two stone walls of the hall: the north wall of old block C and the slanted east face of old block A
// (hall_plans.png, hall_section_NS.png, ad_Schulich-Atrium2_.jpg and the east-side photos).
import * as THREE from "three";
import { rail } from "./galleries";
import type { Parts } from "./parts";
import { BASEMENT, COLUMN_R, NORTH, NORTH_COLUMN, SLAB, SOUTH, TOP, WEST, faceX } from "./plan";

const STONE = 0xd9d3c7, PIER = 0xe1dbcf, DARK = 0x3a3b3f, SLIT = 0x3a3e42, DOOR = 0x66676b, BRICK = 0x9a5a3e, CAP = 0x2a2b2e, WARM = 0xf3e6c8;
export const STONE_TOP = 8; // the east face rises to the deck of floor 03
export const NORTH_TOP = 7.4; // the north wall carries a dark cap, and the gallery of floor 03 sits on it
/** Piers of the north wall (FACTS table); the openings to corridor ENC 100Z lie between them. */
const PIERS: [number, number][] = [[-147.9, -145.3], [-143.2, -140.3], [-138, -135.2], [-133.1, -130.1], [-128, -125.1], [-122.9, -121.3]];

/** `c1`: stands in for corridor ENC 100Z while floor 01 of block C is not drawn. */
export function northWall(s: Parts, under: Parts, c1: Parts) {
  const x0 = PIERS[0][0], x1 = PIERS.at(-1)![1];
  for (const [a, b] of PIERS) s.box(PIER, a, 0, NORTH - 0.25, b, NORTH_TOP - 0.4, NORTH + 0.18);
  s.box(CAP, x0, NORTH_TOP - 0.4, NORTH, x1, NORTH_TOP, NORTH + 0.3);
  under.wall(DARK, TOP, NORTH, x1, NORTH, BASEMENT, SLAB);
  s.wall(DARK, TOP, NORTH, x1, NORTH, SLAB, 0); // down into the pit, beside the steps
  for (let i = 0; i + 1 < PIERS.length; i++) {
    const a = PIERS[i][1], b = PIERS[i + 1][0];
    c1.wall(DOOR, a, NORTH - 0.25, b, NORTH - 0.25, 0, 2.5); // opening to corridor ENC 100Z, recessed
    s.box(STONE, a, 2.5, NORTH - 0.25, b, NORTH_TOP - 0.4, NORTH);
    // Tall slit windows between stone fins above it.
    for (let k = 1; k < 4; k++) s.box(SLIT, a + k * (b - a) / 4 - 0.11, 2.7, NORTH - 0.06, a + k * (b - a) / 4 + 0.11, NORTH_TOP - 0.4, NORTH + 0.06);
  }
}

/** West of the piers the hall is open to corridor ENC 100Z on floors 01 and 02 (hall_plans.png, s2.jpg).
 *  The depth, the back wall and the rail on floor 01 are guesses: the corridor belongs to block C, and `c` gives way to its floors 01 and 02 once they are drawn. */
export function northWest(s: Parts, g: Parts, c: Parts[]) {
  const x1 = PIERS[0][0], back = -285.5;
  for (const y of [0, 4]) {
    const own = c[y / 4];
    own.floor(0xc6c7c3, WEST, back, x1, NORTH + (y ? 0 : 0.9), y);
    own.wall(STONE, WEST, back, x1, back, y, y + 3.4);
    for (const x of [WEST, x1]) own.wall(STONE, x, back, x, NORTH, y, y + 3.4);
    if (y) rail(s, g, WEST, NORTH, x1, NORTH, y);
  }
  s.box(0xf4f4f1, WEST, 3.4, back, x1, 3.98, NORTH); // slab of floor 02; the gallery of floor 03 covers the one above
  s.box(0xf4f4f1, WEST - 0.25, 0, NORTH - 0.1, WEST + 0.1, 15.2, NORTH + 0.95); // end post of the stair frame, closes the gap to this corner
  s.column(0xf4f4f1, ...NORTH_COLUMN, 0, 7.4, COLUMN_R);
}

/** Face of block A: dark piers over the open basement, then two rows of four openings, with the name band between. */
export function eastFace(s: Parts, g: Parts, under: Parts) {
  const bays = 4, pier = 0.74, open = (SOUTH - NORTH - pier * (bays + 1)) / bays;
  const z = (i: number) => NORTH + i * (pier + open); // start of pier i
  const quad = (c: number, za: number, zb: number, y0: number, y1: number, dx = 0, to = s) =>
    to.face(c, [faceX(za) + dx, y0, za], [faceX(zb) + dx, y0, zb], [faceX(zb) + dx, y1, zb], [faceX(za) + dx, y1, za]);
  const rows: [number, number, number][] = [[0.1, 3.1, 0x9aa0a4], [4.3, 7.3, BRICK]]; // low, high, wall behind the openings
  for (let i = 0; i <= bays; i++) {
    const a = z(i), b = a + pier, c = b + open;
    quad(PIER, a, b, 0, STONE_TOP); // pier, all the way up
    quad(DARK, a, b, BASEMENT, SLAB, 0, under);
    quad(DARK, a, b, SLAB, 0);
    if (i === bays) break;
    quad(STONE, b, c, 3.1, 4.3); // band between the rows
    quad(STONE, b, c, 7.3, STONE_TOP);
    quad(STONE, b, c, 0, 0.1);
    quad(WARM, b, c, BASEMENT, SLAB, 1.6, under);
    quad(DARK, b, c, SLAB, 0); // lit room behind the open basement
    for (const [y0, y1, wall] of rows) {
      quad(wall, b, c, y0, y1, 0.9);
      s.face(0xb5b3ad, [faceX(b), y0, b], [faceX(c), y0, c], [faceX(c) + 0.9, y0, c], [faceX(b) + 0.9, y0, b]);
      g.face(0xffffff, [faceX(b) - 0.02, y0, b], [faceX(c) - 0.02, y0, c], [faceX(c) - 0.02, y0 + 1.05, c], [faceX(b) - 0.02, y0 + 1.05, b]);
      s.box(0x8d9499, faceX(b) - 0.04, y0 + 1.05, b, faceX(c), y0 + 1.1, c);
    }
  }
  s.box(CAP, faceX(NORTH) - 0.05, STONE_TOP - 0.05, NORTH, faceX(SOUTH) + 0.1, STONE_TOP + 0.05, SOUTH);
}

/** "Schulich School of Engineering" on the stone band (photo), drawn on a canvas. */
export function bandText() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 96;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#6c675f";
  c.font = "56px serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("SCHULICH SCHOOL OF ENGINEERING", 512, 48, 1000);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.5), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  const k = (faceX(SOUTH) - faceX(NORTH)) / (SOUTH - NORTH), z = -276.6;
  mesh.rotation.y = Math.atan2(-1, k);
  mesh.position.set(faceX(z) - 0.03, 3.7, z);
  return mesh;
}
