import * as THREE from "three";
import type { RoomKit } from "./kit";

/** Planar architectural finishes, painted once in metre coordinates. */
function surface(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w * 48;
  canvas.height = h * 48;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.scale(48, 48);
  draw(c);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map }));
}

function terrazzo(c: CanvasRenderingContext2D) {
  const light = c.createLinearGradient(0, 0, 22, 0);
  for (const [at, tint] of [[0, "#635848"], [0.025, "#928377"], [0.17, "#a19990"], [0.18, "#c8c6c0"],
    [0.35, "#e3e1de"], [0.67, "#dedfe0"], [0.82, "#bdbec1"], [0.83, "#a7a29f"], [0.97, "#9c9389"], [1, "#57544f"]] as const)
    light.addColorStop(at, tint);
  c.fillStyle = light;
  c.fillRect(0, 0, 22, 40);
  const shade = c.createLinearGradient(0, 0, 0, 40);
  shade.addColorStop(0, "#1c1e2d94");
  shade.addColorStop(0.14, "#1c1e2d00");
  shade.addColorStop(0.8, "#1c1e2d00");
  shade.addColorStop(0.92, "#1c1e2d38");
  shade.addColorStop(1, "#ffffff58");
  c.fillStyle = shade;
  c.fillRect(0, 0, 22, 40);

  // Oblique pools of light from the glazed roof and south wall, with mullion shadows.
  c.save();
  c.filter = "blur(3px)";
  c.fillStyle = "#fff9d866";
  c.transform(1, 0.17, -0.14, 1, 6.8, 3.1);
  c.beginPath();
  for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) c.rect(2 * i, j * 3, 1.86, 2.74);
  c.fill();
  c.restore();
  c.save();
  c.transform(1, 0, 0.46, 1, 11, 40);
  c.fillStyle = "#fffbe278";
  for (let i = -5; i < 6; i++) c.fillRect(1.7 * i, -4.8, 1.62, 4.8);
  c.restore();
  c.fillStyle = "#28252621";
  for (let i = 0; i < 22; i++) c.fillRect(i, 0, 0.012, 40);
  for (let i = 0; i < 40; i++) c.fillRect(0, i, 22, 0.012);
  for (const x of [4, 18]) for (let z = 8; z < 34; z += 6) {
    const shadow = c.createRadialGradient(x, z, 0, x, z, 1.3);
    shadow.addColorStop(0, "#22253570");
    shadow.addColorStop(1, "#22253500");
    c.fillStyle = shadow;
    c.fillRect(x - 1.3, z - 1.3, 2.6, 2.6);
  }
  // A repeated fleck pattern keeps the initial paint inexpensive.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  const t = tile.getContext("2d")!;
  let seed = 53;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (const color of ["#46352a36", "#fffdfa58"]) {
    t.fillStyle = color;
    for (let i = 0; i < 800; i++) t.fillRect(tile.width * random(), tile.height * random(), 0.76, 1.1);
  }
  c.resetTransform();
  c.fillStyle = c.createPattern(tile, "repeat")!;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
}

/** The stairs sit against a buff brick wall. The distant façades give the glazed wall parallax. */
export function courtSurfaces({ add, box }: RoomKit) {
  const floor = surface(22, 40, terrazzo);
  floor.rotation.x = -Math.PI / 2;
  add(floor);
  const rear = surface(22, 17, (c) => {
    c.fillStyle = "#c39d82";
    c.fillRect(0, 0, 22, 17);
    for (let i = 0; i < 170; i++) for (let j = -1; j < 80; j++) {
      c.fillStyle = ["#9c5f44", "#935942", "#884f35", "#9d6142", "#ac7350"][Math.floor(2.5 + 2.4 * Math.sin(i * 253 + j * 91))];
      c.fillRect((j + (i % 2) / 2) * 0.28, i * 0.1, 0.276, 0.094);
    }
    const light = c.createLinearGradient(0, 0, 0, 17);
    light.addColorStop(0, "#ffffeb6e");
    light.addColorStop(0.7, "#ffc4780c");
    light.addColorStop(1, "#1916218f");
    c.fillStyle = light;
    c.fillRect(0, 0, 22, 17);
  });
  rear.position.set(0, 8.5, -19.98);
  add(rear);
  box(0xc6c9bf, 0, -0.1, 47, 100, 0.19, 55);
  for (const x of [-21, 0, 21]) {
    const z = x === 0 ? 48 : 41;
    box(0xe2d4be, x, 6, z, 21, 12, 14);
    for (let j = 0; j < 3; j++) {
      const y = 2.1 + j * 3.8;
      box(0x637f91, x, y, z - 7.1, 20.8, 2.4, 0.4);
      box(0xf1eadd, x, y + 1.29, z - 7.54, 20.8, 0.14, 1.2);
      for (let i = -6; i <= 6; i++) box(0xc0cbd2, x + 1.53 * i, y, z - 7.34, 0.11, 2.5, 0.18);
    }
  }
}
