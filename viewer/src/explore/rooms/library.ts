// A study commons vignette. Reference photographs by the University of Calgary, viewed 2026-12-11:
// https://esl.ucalgary.ca/ucalgary (UCalgary-TFDL_011A9731_F)
// https://teaching-learning.ucalgary.ca/strategic-initiatives/student-surveys (170912_TFDL-Studying-001)
// The double-height glazing, columns, carpet, suspended lights and furniture are
// based on the photos. Dimensions, arrangement, props and scenery are illustrative.
import * as THREE from "three";
import type { RoomKit } from "./kit";
import { furnish } from "./libraryFurniture.ts";

const white = 0xfffcf4, steel = 0x85949e, slate = 0x364753;

// Bake the weave, tile changes and shafts of light from the curtain wall into one floor.
function carpet(random: () => number) {
  const canvas = document.createElement("canvas");
  canvas.width = 28 * 64;
  canvas.height = 20 * 64;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(64, 64);
  ctx.fillStyle = "#495b72";
  ctx.fillRect(0, 0, 28, 20);
  for (let x = 0; x < 28; x++) for (let y = 0; y < 20; y++) {
    ctx.fillStyle = `rgba(210,231,241,${0.075 * random()})`;
    ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = "rgba(27,32,47,.09)";
    for (let i = 0; i < 64; i += 4) {
      if ((x + y) % 2) ctx.fillRect(x, y + i / 64, 1, 0.03);
      else ctx.fillRect(x + i / 64, y, 0.03, 1);
    }
  }
  const light = ctx.createLinearGradient(14, 0, 28, 0);
  light.addColorStop(0, "rgba(186,211,239,0)");
  light.addColorStop(1, "rgba(186,211,239,.32)");
  ctx.fillStyle = light;
  ctx.fillRect(14, 0, 14, 20);
  ctx.save();
  ctx.transform(1, -0.39, 0, 1, 28, 0);
  ctx.shadowBlur = 5;
  ctx.shadowColor = ctx.fillStyle = "rgba(255,250,218,.26)";
  for (let i = 0; i < 10; i++) {
    const y = 2 * i + (i % 3 === 0 ? 0.22 : 0.04);
    for (let j = 0; j < 4; j++) ctx.fillRect(-2.43 * (j + 1), y, 2.36, 2 * i + 1.93 - y);
  }
  ctx.restore();
  ctx.shadowBlur = 18;
  ctx.shadowColor = ctx.strokeStyle = "rgba(22,16,25,.55)";
  ctx.lineWidth = 0.33;
  ctx.strokeRect(0, 0, 28, 20);
  ctx.translate(14, 10);
  ctx.lineWidth = 0.066;
  ctx.shadowBlur = 3;
  ctx.shadowColor = ctx.strokeStyle = ctx.fillStyle = "rgba(18,32,56,.27)";
  return ctx;
}

function finishCarpet(kit: RoomKit, ctx: CanvasRenderingContext2D, random: () => number) {
  const { canvas } = ctx;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = random() * 20 - 10;
    for (let j = 0; j < 3; j++) image.data[i + j] += n;
  }
  ctx.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 20), new THREE.MeshLambertMaterial({ map }));
  floor.rotation.x = -Math.PI / 2;
  kit.add(floor);
}

function atrium(kit: RoomKit) {
  const { box, block } = kit;
  for (const s of [-1, 1]) {
    block(14 * s, 0, 0.28, 20.3);
    block(0, 10 * s, 28.3, 0.28);
    box(white, -5.5, 2, 10 * s, 17, 4, 0.2);
    box(slate, -5.5, 0.09, 9.89 * s, 17, 0.18, 0.06);
  }
  box(0xdbdad6, -14, 2, 0, 0.2, 4, 20);
  for (let z = -9.5; z < 10; z++) {
    box(0x628197, -13.88, 1.8, z, 0.08, 2.24, 0.96);
    box(0xc3d6df, -13.83, 1.56, z, 0.04, 0.49, 0.96);
    box(steel, -13.85, 1.8, z + 0.5, 0.12, 2.24, 0.046);
  }
  // Acoustical tiles and wire-suspended light bars on the low side.
  box(0xcecac2, -5.5, 4.1, 0, 17, 0.2, 20);
  for (let i = -13; i < 3; i++) box(steel, i, 4, 0, 0.014, 0.016, 20);
  for (let j = -9; j < 10; j++) box(steel, -5.5, 4, j, 17, 0.016, 0.014);
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(1.53, 0.025, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xfffbe4, toneMapped: false }), 25);
  let light = 0;
  for (let x = -12; x <= 1; x += 3) for (let z = -8; z <= 8; z += 4) {
    for (const dx of [-0.6, 0.6]) box(steel, x + dx, 3.7, z, 0.01, 0.6, 0.01);
    box(white, x, 3.4, z, 1.62, 0.072, 0.2);
    lights.setMatrixAt(light++, new THREE.Matrix4().makeTranslation(x, 3.356, z));
  }
  kit.add(lights);

  // Transoms and mullions wrap around both corners.
  box(white, 8.5, 8.1, 0, 11, 0.2, 20);
  box(0xadc5d3, 2.9, 6, 0, 0.15, 4, 20);
  box(white, 2.9, 4.1, 0, 0.36, 0.55, 20);
  for (let z = -10; z <= 10; z += 2) {
    box(steel, 14, 4, z, 0.15, 8, 0.079);
    box(white, 2.9, 6.1, z, 0.23, 3.8, 0.074);
    box(white, 8.5, 7.97, z, 11, 0.12, 0.11);
  }
  for (const s of [-1, 1]) for (let x = 4; x < 14; x += 2)
    box(steel, x, 4, 10 * s, 0.079, 8, 0.15);
  for (let y = 0.1; y < 8; y += 2) {
    box(steel, 14, y, 0, 0.17, 0.08, 20);
    if (y < 4) box(white, 3, y + 4, 0, 0.18, 0.12, 20);
    for (const s of [-1, 1]) box(steel, 8.5, y, 10 * s, 11, 0.08, 0.17);
  }
  for (const x of [-6, 2.7, 13.7]) for (let z = -9.7; z < 10; z += 6.4) {
    if (x === 2.7 && z > 0 && z < 5) continue;
    const height = x < 0 ? 4 : 8;
    box(white, x, height / 2, z, 0.46, height, 0.46);
    box(steel, x, 0.055, z, 0.47, 0.11, 0.47);
    block(x, z, 0.46, 0.46);
  }
}

// Sunlit haze and a trace of the coloured film along the upper edge.
function glazing(kit: RoomKit) {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 128;
  const c = canvas.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "rgba(59,112,164,.72)");
  g.addColorStop(0.23, "rgba(113,176,236,.44)");
  g.addColorStop(0.24, "rgba(252,254,255,.54)");
  g.addColorStop(0.62, "rgba(255,248,222,.22)");
  g.addColorStop(1, "rgba(200,232,255,.16)");
  c.fillStyle = g;
  c.fillRect(0, 0, 16, 128);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  function pane(x: number, z: number, width: number, yaw: number) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, 8), m);
    mesh.position.set(x, 4, z);
    mesh.rotation.y = yaw;
    kit.add(mesh);
  }
  pane(14, 0, 20, -Math.PI / 2);
  pane(8.5, -10, 11, 0);
  pane(8.5, 10, 11, Math.PI);
}

function courtyard(kit: RoomKit, random: () => number) {
  const { box, cylinder } = kit;
  box(0xe2ddce, 12, -0.22, 0, 56, 0.3, 60);
  // The glass reflects the sky. Pale blue window bands sit behind warm concrete fins.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    box(0x709ec0, 12, i * 3.7, 23 * s, 40, 3.7, 3);
    box(white, 12, i * 3.7 + 1.63, 21.45 * s, 40, 0.5, 0.5);
    if (i === 0) for (let x = -8; x < 32; x += 2) box(0xdedbd3, x, 8, 21.4 * s, 0.18, 16, 0.35);
  }
  box(0xbad2cf, 35, 1, 0, 2, 5, 50);
  for (let z = -20; z < 20; z += 1.5) box(0xbcbeb8, 21, -0.072, z, 14, 0.01, 0.025);
  const crowns = [];
  for (let z = -16; z <= 16; z += 4) {
    cylinder(0x876144, 20, 2.4, z, 0.15, 5);
    for (let i = 0; i < 8; i++)
      crowns.push([20 + random() * 3 - 1.5, 3 + 3 * random(), z + random() * 3 - 1.5, 1.8, i % 3 ? 0x95ae50 : 0xccbc56]);
  }
  for (let i = 0; i < 100; i++)
    crowns.push([15.4 + random(), 0.1, random() * 22 - 11, 0.4 + 0.4 * random(), i % 3 ? 0x668c51 : 0x99b55b]);
  for (let i = 0; i < 60; i++)
    crowns.push([3 + random() * 12, 0.1, (11.4 + random()) * (i % 2 ? -1 : 1), 0.44 + random() * 0.4, 0x8ca951]);
  const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial(), crowns.length);
  crowns.forEach(([x, y, z, r, color], i) => {
    leaves.setMatrixAt(i, new THREE.Matrix4().makeScale(r, r, r).setPosition(x, y, z));
    leaves.setColorAt(i, new THREE.Color(color));
  });
  kit.add(leaves);
}

export function library(kit: RoomKit) {
  let seed = 234;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const floor = carpet(random);
  atrium(kit);
  glazing(kit);
  courtyard(kit, random);
  furnish(kit, random, floor);
  finishCarpet(kit, floor, random);
  return { x: 4.1, z: 4.6, bearing: -0.07 };
}
