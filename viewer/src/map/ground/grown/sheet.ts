// The sheet of leaf sprays the cards of a grown tree are cut from (habits.ts CELL), drawn once: a twig from the foot of its cell up, with its
// leaves or needles. r: leaf there, g: its lightness, b: a number of each leaf's own (both times r), a: twig there. No colour: the tree's own
// and the season's go on in the shader (leafLook.ts).
import * as THREE from "three";
import type { Steps } from "../../../paced.ts";
import { rng } from "../instancing/foliage.ts";
import { CELL } from "./habits.ts";

/** px of a cell; the sheet is 4 by 2. */
export const SIDE = 512;
type Pen = CanvasRenderingContext2D;
type Shape = (g: Pen, l: number, w: number, half: number) => void;

/** Half of a leaf's outline, foot at 0, tip at l, on the side `half` (1 or -1). */
const oval: Shape = (g, l, w, half) => (g.moveTo(0, 0), g.bezierCurveTo(l * 0.08, half * w * 0.75, l * 0.5, half * w * 0.85, l, 0));
const heart: Shape = (g, l, w, half) => (g.moveTo(0.06 * l, 0), g.bezierCurveTo(-l * 0.12, half * w * 0.7, l * 0.3, half * w * 1.05, l * 0.7, half * w * 0.42), g.quadraticCurveTo(l * 0.88, half * w * 0.18, l, 0));
const lobed: Shape = (g, l, w, half) => {
  g.moveTo(0, 0);
  for (const [x, y] of [[0.08, 0.2], [0.2, 0.62], [0.32, 0.3], [0.42, 0.95], [0.58, 0.36], [0.72, 0.62], [0.82, 0.24]]) g.lineTo(l * x, half * w * y * 0.62);
  g.lineTo(l, 0);
};

export function* drawSheet(): Steps<THREE.DataTexture> {
  const W = 4 * SIDE, H = 2 * SIDE, r = rng(11), canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE }), g = canvas.getContext("2d", { willReadFrequently: true })!;
  const data = new Uint8Array(W * H * 4), S = SIDE;
  let twigs: [number, number, number, number, number][] = [], leaves: (() => void)[] = [];
  const at = (x: number, y: number, a: number) => g.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x * S, y * S);
  /** A twig from x, y (shares of the cell) along a for l, w px thick at its foot; its end. */
  const twig = (x: number, y: number, a: number, l: number, w: number): [number, number] => (twigs.push([x, y, a, l, w]), [x + Math.cos(a) * l, y + Math.sin(a) * l]);
  const leaf = (x: number, y: number, a: number, l: number, w: number, shape: Shape, tone = 0.42 + 0.4 * r()) => {
    const own = Math.round(255 * r()), lit = r() < 0.5 ? 1 : -1;
    leaves.push(() => {
      at(x, y, a);
      const ink = (v: number) => `rgb(255,${Math.round(255 * Math.min(1, Math.max(0, v)))},${own})`;
      // folded along its rib: one half takes more light
      for (const half of [1, -1]) {
        g.fillStyle = ink(tone * (half === lit ? 1.14 : 0.86));
        g.beginPath(), shape(g, l * S, w * S, half), g.closePath(), g.fill();
      }
      if (l * S < 24) return;
      g.strokeStyle = ink(tone * 1.4), g.lineWidth = Math.max(1, S * 0.0028);
      g.beginPath(), g.moveTo(0, 0), g.lineTo(l * S * 0.96, 0), g.stroke();
      g.strokeStyle = ink(tone * 1.18), g.lineWidth = 1;
      g.beginPath();
      for (let k = 1; k < 6; k++) for (const half of [1, -1]) g.moveTo(l * S * 0.14 * k, 0), g.lineTo(l * S * (0.14 * k + 0.13), half * w * S * 0.33 * Math.sin(0.5 + 0.42 * k));
      g.stroke();
    });
  };
  const needle = (x: number, y: number, a: number, l: number, w: number, tone: number) => {
    const own = Math.round(255 * r());
    leaves.push(() => {
      at(x, y, a);
      g.fillStyle = `rgb(255,${Math.round(255 * Math.min(1, tone))},${own})`;
      g.beginPath(), g.moveTo(0, -w * S), g.lineTo(l * S * 0.8, -w * S * 0.7), g.lineTo(l * S, 0), g.lineTo(l * S * 0.8, w * S * 0.7), g.lineTo(0, w * S), g.fill();
    });
  };
  const UP = Math.PI / 2;
  /** A forked twig for leaves to stand on: calls `on` at each spot with the way out there. What a bare card shows in winter. */
  const spray = (arms: number, on: (x: number, y: number, a: number, k: number) => void) => {
    let k = 0;
    const [x1, y1] = twig(0.5, 0, UP + 0.06 * (r() - 0.5), 0.5, 5);
    twig(x1, y1, UP + 0.1 * (r() - 0.5), 0.34, 3);
    for (let q = 0; q < arms; q++) {
      const u = 0.12 + (0.66 * q) / arms, w = q % 2 ? 1 : -1, a = UP + w * (1.15 - 0.75 * u + 0.25 * (r() - 0.5)), l = 0.43 * (1 - 0.5 * u) * (0.85 + 0.25 * r()), x = 0.5 + 0.01 * (r() - 0.5), y = u;
      twig(x, y, a, l, 3);
      for (let j = 1; j < 5; j++) {
        const d = (j / 4) * l, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, v = j % 2 ? 1 : -1;
        if (j < 4) {
          const m = l * (0.46 - 0.07 * j), b = a + v * 0.75;
          twig(px, py, b, m, 2), twig(px + Math.cos(b) * m * 0.45, py + Math.sin(b) * m * 0.45, b - v * 0.6, m * 0.5, 2);
        }
        on(px, py, a + v * (0.8 + 0.4 * r()), k++);
      }
      on(x + Math.cos(a) * l, y + Math.sin(a) * l, a, k++);
    }
    for (let j = 0; j < 6; j++) on(0.5, 0.45 + 0.07 * j, UP + (j % 2 ? 1 : -1) * (0.9 - 0.1 * j), k++);
  };
  /** Nothing of a leaf may leave the cell. */
  const inside = (x: number, y: number, a: number, l: number) => Math.min(1, ...[x + Math.cos(a) * l, y + Math.sin(a) * l].map((v) => (v > 0.97 ? Math.max(0, 1 - (v - 0.97) / l) : v < 0.03 ? Math.max(0, 1 - (0.03 - v) / l) : 1)));
  const single = (arms: number, l: number, w: number, shape: Shape) => () => spray(arms, (x, y, a) => {
    for (const d of r() < 0.45 ? [0, 0.7] : [0]) {
      const b = a + (d ? -d * (r() + 0.6) : 0.3 * (r() - 0.5)), m = l * (0.75 + 0.5 * r()), k = inside(x, y, b, m * 1.15), s = 0.12 * m;
      if (k > 0.45) twig(x, y, b, s * k, 2), leaf(x + Math.cos(b) * s * k, y + Math.sin(b) * s * k, b, m * k, w * k * (0.65 + 0.4 * r()), shape);
    }
  });
  const draw: Record<keyof typeof CELL, () => void> = {
    compound: () => {
      // opposite pairs of feathered leaves, seven leaflets on each
      twig(0.5, 0, UP, 0.62, 6);
      for (const [y, w, l] of [[0.1, -1, 0.42], [0.13, 1, 0.42], [0.3, 1, 0.42], [0.33, -1, 0.42], [0.5, -1, 0.36], [0.52, 1, 0.36], [0.62, 0.12, 0.33]]) {
        const a = UP - w * (1.12 - 0.5 * y) + 0.12 * (r() - 0.5), [x0, y0] = twig(0.5, y, a, l, 3);
        // the bare forks between them, seen in winter
        twig(0.5 + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, a + 0.6 * Math.sign(w), l * 0.35, 2), twig(0.5 + Math.cos(a) * l * 0.25, y + Math.sin(a) * l * 0.25, a - 0.65 * Math.sign(w), l * 0.4, 2);
        for (let j = 0; j < 3; j++) for (const v of [1, -1]) {
          const d = l * (0.34 + 0.26 * j), px = 0.5 + Math.cos(a) * d, py = y + Math.sin(a) * d, b = a + v * (1.05 - 0.12 * j) + 0.15 * (r() - 0.5), m = 0.15 * (0.85 + 0.3 * r()), k = inside(px, py, b, m);
          if (k > 0.4) leaf(px, py, b, m * k, 0.066 * k, oval);
        }
        const k = inside(x0, y0, a, 0.15);
        if (k > 0.4) leaf(x0, y0, a, 0.15 * k, 0.07 * k, oval);
      }
    },
    round: single(9, 0.092, 0.092, heart),
    oval: single(9, 0.125, 0.07, oval),
    lobed: single(7, 0.15, 0.15, lobed),
    spruce: () => {
      // a flat frond: side shoots off one stem, needles thick all round each
      const shoot = (x: number, y: number, a: number, l: number, w: number) => {
        twig(x, y, a, l, w);
        for (let d = 0.01; d < l; d += 0.0062) for (const v of [1, -1, 0.35, -0.35]) {
          const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, b = a + v * (0.85 + 0.35 * r()) * (1 - 0.45 * (d / l)), m = 0.05 * (0.75 + 0.5 * r()), k = inside(px, py, b, m);
          if (k > 0.3) needle(px, py, b, m * k, 0.0032, Math.abs(v) < 1 ? 0.62 + 0.35 * r() : 0.3 + 0.35 * r());
        }
      };
      for (let k = 0; k < 13; k++) {
        const u = 0.03 + 0.066 * k, w = k % 2 ? 1 : -1, l = Math.min(0.42, 0.52 * (1 - u) ** 0.8) * (0.85 + 0.25 * r());
        shoot(0.5, u, UP + w * (0.92 - 0.3 * u), l, 3);
      }
      shoot(0.5, 0, UP, 0.93, 5);
    },
    pine: () => {
      // long needles in pairs, in a brush round the end of the twig
      twig(0.5, 0, UP, 0.62, 7);
      for (const w of [-1, 1]) twig(0.5, 0.22, UP + w * 0.7, 0.34, 4);
      const brush = (x: number, y: number, a: number, l: number, n: number) => {
        for (let k = 0; k < n; k++) {
          const u = k / n, px = x + Math.cos(a) * l * u, py = y + Math.sin(a) * l * u, b = a + (r() - 0.5) * 2.9 * (1 - 0.35 * u), m = 0.2 * (0.7 + 0.5 * r()), q = inside(px, py, b, m);
          if (q > 0.4) for (const v of [0, 0.09]) needle(px, py, b + v, m * q, 0.0033, 0.25 + 0.6 * u * r() + 0.2 * r());
        }
      };
      // sky between the needles: closed brushes make the crown a heap of dark balls
      for (const w of [-1, 1]) brush(0.5 - Math.sin(w * 0.7) * 0.12, 0.36, UP + w * 0.7, 0.26, 48);
      brush(0.5, 0.24, UP, 0.42, 95);
    },
    larch: () => {
      // soft rosettes along thin twigs
      const rosette = (x: number, y: number) => {
        for (let k = 0; k < 26; k++) {
          const b = (k / 26) * 6.283 + r() * 0.3, m = 0.05 * (0.7 + 0.5 * r()), q = inside(x, y, b, m);
          if (q > 0.3) needle(x, y, b, m * q, 0.0032, 0.4 + 0.5 * r());
        }
      };
      twig(0.5, 0, UP, 0.92, 5);
      for (let y = 0.05; y < 0.95; y += 0.075) rosette(0.5 + 0.02 * (r() - 0.5), y);
      for (let k = 0; k < 10; k++) {
        const u = 0.05 + 0.08 * k, a = UP + (k % 2 ? 1 : -1) * (0.95 - 0.35 * u), l = 0.44 * (1 - u) ** 0.7;
        twig(0.5, u, a, l, 3);
        for (let d = 0.08; d <= l; d += 0.07) rosette(0.5 + Math.cos(a) * d, u + Math.sin(a) * d);
      }
    },
    berries: () => {
      for (let k = 0; k < 34; k++) {
        const a = UP + (r() - 0.5) * 1.1, d = 0.4 + 0.5 * r(), x = 0.5 + Math.cos(a) * d, y = Math.sin(a) * d, m = 0.05 + 0.012 * r(), own = Math.round(255 * r());
        twig(0.5, 0, a, d, 2);
        leaves.push(() => {
          g.resetTransform();
          for (const [q, v] of [[1, 0.42], [0.72, 0.62], [0.3, 0.95]]) g.fillStyle = `rgb(255,${Math.round(255 * v)},${own})`, g.beginPath(), g.arc((x - (1 - q) * 0.02) * S, (y + (1 - q) * 0.02) * S, m * q * S, 0, 7), g.fill();
        });
      }
    },
  };
  const clear = () => (g.resetTransform(), (g.fillStyle = "#000"), g.fillRect(0, 0, S, S));
  for (const [name, cell] of Object.entries(CELL) as [keyof typeof CELL, number][]) {
    (twigs = []), (leaves = []);
    draw[name]();
    clear();
    g.fillStyle = "#fff";
    for (const [x, y, a, l, w] of twigs) at(x, y, a), g.beginPath(), g.moveTo(0, -w / 2), g.lineTo(l * S, -w / 4), g.lineTo(l * S, w / 4), g.lineTo(0, w / 2), g.fill();
    const wood = g.getImageData(0, 0, S, S).data;
    clear();
    // the dark ones lie under the light ones
    for (let k = 0; k < leaves.length; k++) if ((leaves[k](), k % 400 === 399)) yield;
    const got = g.getImageData(0, 0, S, S).data, x0 = (cell % 4) * S, y0 = (cell >> 2) * S;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = 4 * (y * S + x), j = 4 * ((y0 + y) * W + x0 + x);
      (data[j] = got[i]), (data[j + 1] = got[i + 1]), (data[j + 2] = got[i + 2]), (data[j + 3] = wood[i]);
    }
    yield;
  }
  const t = new THREE.DataTexture(data, W, H);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  t.anisotropy = 4;
  return t;
}
