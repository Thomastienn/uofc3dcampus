// The canvas under every finish: its size, still random numbers, and the grain and the tone of the light over it.
import * as THREE from "three";

export const SIZE = 512;

export function paint(width = SIZE, height = SIZE) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true })!; // finish() reads it back
}

/** A still random number 0..1 for a brick, a plank or a tile. */
export const chance = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;

/** Fine surface grain. A fixed seed keeps it still between visits. `light`: the tone of the lamps. */
export function finish(c: CanvasRenderingContext2D, grain: number, light?: string) {
  if (light) {
    c.globalCompositeOperation = "multiply";
    c.fillStyle = light;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  }
  const pixels = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
  let seed = 98;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    const n = seed * grain / 2147483648;
    pixels.data[i] += n;
    pixels.data[i + 1] += n;
    pixels.data[i + 2] += n;
  }
  const t = new THREE.DataTexture(pixels.data, c.canvas.width, c.canvas.height); // not the canvas: the browser would read that once more to send it
  t.flipY = t.generateMipmaps = t.needsUpdate = true;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
