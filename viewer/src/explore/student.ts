// A student dressed for the Calgary weather. Dimensions and joint offsets in
// millimetres. Each moving part is a single draw, including all its trim.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const scarlet = 0xd03235, burgundy = 0x942133, ivory = 0xffeed4, white = 0xfffff6;
const denim = 0x364563, navy = 0x1e283c, teal = 0x247480, leather = 0xdf8944;
const hair = 0x432b30, skin = 0xffb37e, ink = 0x251c29;
const sides = [-1, 1];

class Part {
  pieces: THREE.BufferGeometry[] = [];

  add(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, roll = 0) {
    g.rotateZ(roll).translate(x, y, z);
    const n = g.getAttribute("normal"), tint = new THREE.Color(color);
    const colors = new THREE.BufferAttribute(new Float32Array(n.count * 3), 3);
    for (let i = 0; i < n.count; i++) {
      const shade = 0.92 + 0.18 * n.getY(i);
      colors.setXYZ(i, tint.r * shade, tint.g * shade, tint.b * shade);
    }
    g.setAttribute("color", colors);
    this.pieces.push(g.index ? g.toNonIndexed() : g);
  }

  oval(color: number, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0) {
    this.add(new THREE.SphereGeometry(1, 12, 8).scale(w, h, d), color, x, y, z, roll);
  }

  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, radius = 0, roll = 0) {
    const g = radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d);
    this.add(g, color, x, y, z, roll);
  }

  // Horizontal rings, given bottom to top as [height, radius].
  profile(color: number, depth: number, ...rings: [number, number][]) {
    const g = new THREE.LatheGeometry(rings.map(([y, r]) => new THREE.Vector2(r, y)), 20);
    this.add(g.scale(1, 1, depth), color, 0, 0, 0);
  }

  band(color: number, y: number, radius: number, height: number, depth = 1) {
    this.profile(color, depth, [y, 0], [y, radius], [y + height, radius], [y + height, 0]);
  }
}

function head(p: Part) {
  p.oval(hair, 0, 183, 26, 169, 168, 154);
  p.oval(skin, 0, 162, -26, 156, 146, 142);
  for (const s of sides) {
    p.oval(skin, s * 153, 140, -15, 28, 36, 28);
    p.oval(hair, s * 141, 198, -69, 27, 75, 38, s * 0.25);
    p.oval(hair, s * 86, 247, -125, 54, 46, 33, s * 0.6);
    p.oval(ink, s * 63, 152, -155, 13, 23, 9);
    p.oval(white, s * 63 - 3, 160, -164, 4, 5, 3);
    p.oval(hair, s * 64, 189, -154, 24, 6, 6, -s * 0.1);
    p.oval(0xed8060, s * 85, 116, -133, 21, 10, 10);
    p.oval(0x963c39, s * 11, 89, -146, 14, 4, 7, s * 0.24);
    for (let i = 0; i < 3; i++) p.oval(hair, s * (30 + i * 44), 107 + i * 13, 129 - i * 18, 49, 65, 45);
  }
  p.oval(0xf29260, 0, 122, -164, 15, 13, 13);
  p.oval(hair, 11, 245, -146, 79, 38, 34, -0.22);
  // Ribbed toque with a folded edge and a little sewn-on label.
  p.profile(0xf55b20, 1.01, [252, 176], [312, 180], [371, 157], [413, 111], [438, 55], [444, 0]);
  p.profile(0xff781f, 1.01, [221, 145], [223, 183], [233, 194], [296, 194], [310, 184], [310, 155]);
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    p.oval(0xff8226, 189 * Math.cos(a), 265, 191 * Math.sin(a), 10, 41, 10);
  }
  p.box(ivory, 0, 252, -200, 65, 46, 8, 4);
  p.box(leather, 0, 252, -206, 19, 19, 3, 0, Math.PI / 4);
  p.oval(0xffbc4a, 0, 454, 9, 60, 54, 60);
}

function jacket(p: Part) {
  p.profile(scarlet, 0.76, [-12, 0], [0, 165], [75, 198], [232, 182], [409, 204], [480, 158], [520, 87], [520, 0]);
  p.band(burgundy, -8, 185, 67, 0.76);
  p.band(ivory, 14, 186, 13, 0.765);
  p.box(burgundy, 0, 251, -144, 27, 405, 23, 10);
  for (let i = 0; i < 5; i++) p.oval(ivory, 0, 83 + i * 83, -156, 10, 10, 4);
  for (const s of sides) {
    p.box(ivory, s * 110, 151, -108, 19, 124, 26, 9, -s * 0.43);
    p.box(navy, s * 147, 346, -72, 53, 283, 66, 24, -s * 0.12);
    p.box(teal, s * 157, 451, 2, 57, 90, 207, 26);
    p.box(0x79a7ad, s * 151, 354, -108, 52, 23, 12, 5);
  }
  p.oval(skin, 0, 526, -7, 78, 90, 78);
  p.oval(burgundy, 0, 494, 19, 172, 56, 145);
  p.oval(scarlet, 0, 521, 38, 157, 52, 134);
}

function backpack(p: Part) {
  p.box(navy, 0, 215, 0, 81, 62, 33, 14);
  p.box(0x154257, 0, 0, 0, 334, 427, 189, 74);
  p.box(teal, 0, 9, 43, 319, 387, 159, 62);
  p.box(0xb76638, 0, -163, 33, 321, 103, 178, 41);
  p.box(0x143d4f, 0, -63, 128, 270, 154, 66, 32);
  p.box(0x398995, 0, -75, 135, 270, 126, 72, 29);
  p.box(ivory, 0, -13, 156, 225, 8, 7);
  p.box(leather, 85, -33, 172, 14, 44, 9, 4, -0.17);
  // Diamond lash tab above the zip, stitched straps and a flask in a side pocket.
  p.box(leather, 0, 111, 125, 61, 61, 10, 5, Math.PI / 4);
  for (const s of sides) {
    p.box(0x763f2b, s * 10, 111, 132, 6, 26, 4);
    p.box(navy, s * 104, 123, 104, 23, 135, 31, 9);
    p.box(0x9bb6ba, s * 104, 80, 122, 35, 24, 12, 5);
    p.box(0x195569, s * 159, -67, 10, 91, 158, 124, 39);
  }
  p.box(ivory, 167, 41, 10, 79, 154, 79, 39);
  p.box(0xff9c2c, 167, 109, 10, 65, 28, 65, 13);
}

function sleeve(p: Part) {
  p.profile(ivory, 1.08, [-298, 0], [-272, 65], [-230, 77], [-133, 74], [-27, 88], [35, 75], [65, 42], [71, 0]);
  p.band(scarlet, -111, 83, 25, 1.08);
  p.band(scarlet, -136, 79, 11, 1.08);
}

function forearm(p: Part) {
  p.profile(ivory, 1.03, [-204, 50], [-177, 71], [-59, 73], [0, 69], [45, 49], [65, 0]);
  p.band(burgundy, -230, 58, 48);
  p.band(ivory, -212, 59, 10);
  p.oval(skin, 0, -274, -2, 47, 67, 54);
  p.oval(skin, 0, -253, -49, 29, 34, 24);
}

function thigh(p: Part) {
  p.profile(denim, 1.17, [-390, 0], [-353, 66], [-278, 75], [-69, 86], [27, 86], [62, 0]);
}

function shin(p: Part) {
  p.profile(denim, 1.06, [-318, 59], [-136, 73], [0, 69], [44, 54], [64, 0]);
  p.band(0x52688a, -320, 68, 43);
  p.band(ivory, -356, 50, 36);
}

function sneaker(p: Part) {
  p.box(navy, 0, -77, -58, 148, 36, 288, 18);
  p.box(white, 0, -56, -58, 152, 49, 292, 24);
  p.box(scarlet, 0, -22, -54, 138, 80, 263, 39);
  p.box(burgundy, 0, 6, 6, 142, 81, 155, 37);
  p.box(ivory, 0, 8, 80, 41, 49, 12, 6);
  for (let i = 0; i < 3; i++) p.box(white, 0, 19, -128 + i * 24, 78, 9, 12, 4);
}

export function student() {
  const root = new THREE.Group();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const geometries: THREE.BufferGeometry[] = [];
  function joint(parent: THREE.Object3D, x: number, y: number, z: number, sculpt: (p: Part) => void) {
    const part = new Part();
    sculpt(part);
    const geometry = mergeGeometries(part.pieces);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const hips = joint(root, 0, 0, 0, (p) => p.oval(denim, 0, 0, 0, 166, 90, 112));
  hips.scale.setScalar(0.001);
  const chest = joint(hips, 0, 0, 0, jacket);
  const neck = joint(chest, 0, 530, -12, head);
  const bag = joint(chest, 0, 262, 200, backpack);
  const limbs = sides.map((side) => {
    const shoulder = joint(chest, side * 207, 425, 0, sleeve);
    const elbow = joint(shoulder, 0, -251, 0, forearm);
    const hip = joint(hips, side * 86, 0, 0, thigh);
    const knee = joint(hip, 0, -345, 0, shin);
    const ankle = joint(knee, 0, -345, 0, sneaker);
    return { side, shoulder, elbow, hip, knee, ankle };
  });
  return {
    root, hips, chest, neck, bag, limbs,
    dispose() {
      root.removeFromParent();
      for (const geometry of geometries) geometry.dispose();
      material.dispose();
    },
  };
}
