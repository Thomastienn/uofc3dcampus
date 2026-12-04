// Low-poly bodies of the ground animals, built in code: a few squashed spheres and boxes per animal, coloured per vertex,
// merged so each species is one instanced draw call. Front local +z, feet at y 0, a little over life size so they read from afar.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Over life size, as the birds (movers/birds.ts): true size is a speck from the usual camera height. */
const SIZE = 1.5;

/** A sphere squashed to radii rx, ry, rz at x, y, z in one colour; few segments, as they are seen small. */
const blob = (rx: number, ry: number, rz: number, x: number, y: number, z: number, hex: number) =>
  paint(new THREE.SphereGeometry(1, 8, 6).scale(rx, ry, rz).translate(x, y, z), hex);
/** A box w, h, d at x, y, z, its front end raised by pitch (rad, about x; negative raises the back). */
const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, pitch = 0) =>
  paint(new THREE.BoxGeometry(w, h, d).rotateX(-pitch).translate(x, y, z), hex);

function paint(g: THREE.BufferGeometry, hex: number) {
  const c = new THREE.Color(hex), n = g.attributes.position.count;
  return g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
}
const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs).scale(SIZE, SIZE, SIZE);

/** Richardson's ground squirrel ("gopher"), ~30 cm, sandy. Sits up on its haunches (rotate about x at its rear) when still. */
export const gopher = () => merge([
  blob(0.07, 0.065, 0.12, 0, 0.065, 0, 0xa88457),
  blob(0.045, 0.045, 0.05, 0, 0.1, 0.12, 0xa88457),
  blob(0.012, 0.012, 0.012, 0, 0.1, 0.17, 0x2a2018), // nose
  box(0.025, 0.02, 0.07, 0, 0.05, -0.13, 0x8a6a45, -0.4), // tail
]);

/** White-tailed jackrabbit, ~55 cm; near-white so the material's colour turns it grey-brown in summer, white in winter. */
export const hare = () => merge([
  blob(0.1, 0.11, 0.19, 0, 0.14, 0, 0xffffff),
  blob(0.06, 0.06, 0.08, 0, 0.24, 0.18, 0xffffff),
  box(0.025, 0.15, 0.04, -0.03, 0.36, 0.15, 0xffffff, 0.3), // ears
  box(0.025, 0.15, 0.04, 0.03, 0.36, 0.15, 0xffffff, 0.3),
  box(0.027, 0.03, 0.042, -0.03, 0.425, 0.128, 0x222222, 0.3), // black ear tips, as in winter coat too
  box(0.027, 0.03, 0.042, 0.03, 0.425, 0.128, 0x222222, 0.3),
  blob(0.04, 0.04, 0.03, 0, 0.17, -0.19, 0xf4f4f4), // tail
]);

/** Black-billed magpie on the ground, ~45 cm with its long tail: black, white belly and wing patches. */
export const magpie = () => merge([
  blob(0.055, 0.06, 0.1, 0, 0.12, 0, 0x16181c),
  blob(0.045, 0.04, 0.07, 0, 0.1, -0.01, 0xf2f2f2), // belly
  box(0.115, 0.03, 0.06, 0, 0.14, 0, 0xf2f2f2), // white scapulars, either side
  blob(0.04, 0.04, 0.045, 0, 0.17, 0.09, 0x16181c),
  box(0.012, 0.012, 0.04, 0, 0.165, 0.14, 0x16181c), // bill
  box(0.04, 0.012, 0.24, 0, 0.15, -0.19, 0x1a2a40, -0.25), // tail, blue-green sheen
  box(0.01, 0.07, 0.01, -0.02, 0.035, 0, 0x16181c),
  box(0.01, 0.07, 0.01, 0.02, 0.035, 0, 0x16181c),
]);

/** Canada goose, ~90 cm: brown-grey body, black neck and head, white chinstrap, dark legs. Tips forward to graze when still. */
export const goose = () => merge([
  blob(0.15, 0.13, 0.26, 0, 0.36, 0, 0x7a6d5c),
  blob(0.11, 0.06, 0.12, 0, 0.3, -0.18, 0xece8e0), // white under the tail
  box(0.05, 0.36, 0.05, 0, 0.56, 0.24, 0x141414, -0.25), // neck
  blob(0.04, 0.045, 0.07, 0, 0.74, 0.3, 0x141414),
  blob(0.042, 0.03, 0.03, 0, 0.72, 0.29, 0xf0f0f0), // chinstrap
  box(0.025, 0.02, 0.06, 0, 0.73, 0.38, 0x141414), // bill
  box(0.025, 0.24, 0.025, -0.06, 0.12, 0.02, 0x202020),
  box(0.025, 0.24, 0.025, 0.06, 0.12, 0.02, 0x202020),
]);
