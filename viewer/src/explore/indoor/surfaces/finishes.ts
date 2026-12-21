// Illustrative interior finishes, drawn once per floor. Small repeating textures
// keep the texel density independent of the size of the building.
import * as THREE from "three";
import type { Fixture } from "../lighting";

const SIZE = 512;
export const BAY = 3.6; // six 60 cm tiles per light

// Only these three maps are common to every floor. Keep them on the GPU
// between storeys, and release them when the session ends.
let palette: { wall: THREE.CanvasTexture; floor: THREE.CanvasTexture; ceiling: THREE.CanvasTexture } | undefined;
export function finishes() {
  return palette ??= { wall: plaster(), floor: terrazzo(), ceiling: acousticTiles() };
}

export function disposeFinishes() {
  if (palette) for (const map of Object.values(palette)) map.dispose();
  palette = undefined;
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  return canvas.getContext("2d")!;
}

/** Fine surface grain. A fixed seed keeps it still between visits. */
function finish(c: CanvasRenderingContext2D, grain: number) {
  const pixels = c.getImageData(0, 0, SIZE, SIZE);
  let seed = 98;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    const n = seed * grain / 2147483648;
    pixels.data[i] += n;
    pixels.data[i + 1] += n;
    pixels.data[i + 2] += n;
  }
  c.putImageData(pixels, 0, 0);
  const t = new THREE.CanvasTexture(c.canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Vertical soft pools of light and shadows painted across the bays. */
function glow(c: CanvasRenderingContext2D, y: number, bright: string, dim: string) {
  const g = c.createRadialGradient(256, y, 0, 256, y, 257);
  g.addColorStop(0, bright);
  g.addColorStop(1, dim);
  c.fillStyle = g;
  c.fillRect(0, 0, SIZE, SIZE);
}

function plaster() {
  const c = paint();
  glow(c, 126, "#fff9eb", "#d4ccbf");
  function stripe(y: number, height: number, color: string) {
    c.fillStyle = color;
    c.fillRect(0, y, SIZE, height);
  }
  // Cornice, birch panels, brushed steel chair rail and dark rubber base.
  const shadow = c.createLinearGradient(0, 56, 0, 106);
  shadow.addColorStop(0, "rgba(48,34,25,.4)");
  shadow.addColorStop(1, "rgba(48,34,25,0)");
  c.fillStyle = shadow;
  c.fillRect(0, 56, SIZE, 50);
  stripe(57, 5, "#f2eadf");
  stripe(62, 2, "#9f978e");
  stripe(366, 146, "#c49368");
  for (let i = 0; i < 512; i++) {
    c.fillStyle = `rgba(92,43,0,${0.1 + Math.sin(i * 123) * 0.068 + Math.cos(i * 0.16) * 0.044})`;
    c.fillRect(i, 366, 1, 146);
  }
  for (let x = 0; x < 512; x += 128) {
    c.fillStyle = "#835334";
    c.fillRect(x, 366, 1, 146);
    c.fillStyle = "#e5b789";
    c.fillRect(x + 1, 366, 1, 146);
  }
  stripe(359, 11, "#52493f");
  stripe(360, 5, "#eee6d9");
  stripe(362, 5, "#bfb3a6");
  stripe(370, 4, "rgba(54,38,28,.22)");
  stripe(491, 21, "#424347");
  stripe(492, 2, "#75746c");
  stripe(505, 7, "#313135");
  return finish(c, 4);
}

function grid(c: CanvasRenderingContext2D, dark: string, width: number) {
  c.strokeStyle = dark;
  c.lineWidth = width;
  for (let i = 0; i <= 6; i++) {
    const t = i * SIZE / 6;
    c.beginPath();
    c.moveTo(t, 0);
    c.lineTo(t, SIZE);
    c.moveTo(0, t);
    c.lineTo(SIZE, t);
    c.stroke();
  }
}

function terrazzo() {
  const c = paint();
  glow(c, 256, "#dedcd6", "#d2d1cd");
  grid(c, "rgba(63,52,48,.18)", 1);
  return finish(c, 3);
}

function acousticTiles() {
  const c = paint();
  glow(c, 256, "#f3f1eb", "#e9e8e4");
  grid(c, "#b7b6af", 1.5);
  return finish(c, 2);
}

/** Soft contact shading along all walls, shared by the floor and ceiling.
 * One channel at up to ~10 pixels per metre, even on large plans. */
export function occlusion(walls: Float32Array, x: number, z: number, span: number, lights: Fixture[]) {
  const size = Math.min(1024, Math.ceil(span * 10));
  const c = paint();
  c.canvas.width = c.canvas.height = size;
  c.fillStyle = lights.length ? "#c8c8c8" : "#fff";
  c.fillRect(0, 0, size, size);
  c.scale(size / span, size / span);
  c.translate(-x, -z);
  for (const { x, z, length } of lights) {
    const r = 1.6 + length * 0.65;
    const g = c.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, "#fff");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(x-r, z-r, 2*r, 2*r);
  }
  c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i < walls.length; i += 4) {
    c.moveTo(walls[i], walls[i + 1]);
    c.lineTo(walls[i + 2], walls[i + 3]);
  }
  for (const width of [1.1, 0.74, 0.47, 0.28, 0.16]) {
    c.lineWidth = width;
    c.strokeStyle = "rgba(0,0,0,.18)";
    c.stroke();
  }
  const t = new THREE.CanvasTexture(c.canvas);
  t.format = THREE.RedFormat;
  t.channel = 1;
  return t;
}
