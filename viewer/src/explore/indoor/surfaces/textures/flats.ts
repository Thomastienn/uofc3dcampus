// The floor and ceiling textures of a building, 3.6 m square.
import { chance, finish, paint, SIZE } from "./grain.ts";
import { mix, type Look } from "../palette.ts";

/** Joints every 3.6 m / `n`. */
function grid(c: CanvasRenderingContext2D, n: number, color: string, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  for (let i = 0; i <= n; i++) {
    const t = i * SIZE / n;
    c.beginPath();
    c.moveTo(t, 0);
    c.lineTo(t, SIZE);
    c.moveTo(0, t);
    c.lineTo(SIZE, t);
    c.stroke();
  }
}

/** One of `colors` per tile, `n` tiles to 3.6 m. */
function checks(c: CanvasRenderingContext2D, n: number, a: string, b: string) {
  const s = SIZE / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    c.fillStyle = mix(a, b, chance(i + j * n + 1));
    c.fillRect(i * s, j * s, s, s);
  }
}

/** The corridors' floor. */
export function hallway({ floor, light }: Pick<Look, "floor" | "light">) {
  const c = paint();
  if (floor.kind === "tile") {
    checks(c, floor.n, floor.a, floor.b);
    grid(c, floor.n, floor.grout, floor.n > 8 ? 2 : 1.5);
  } else if (floor.kind === "terrazzo") {
    checks(c, 1, floor.color, floor.color);
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = floor.chips[i % 4];
      c.fillRect(chance(i) * SIZE, chance(i + 0.5) * SIZE, 1.5, 1.5);
    }
    grid(c, 3, floor.strip, 1.5);
  } else if (floor.kind === "vinyl") {
    // 30 cm tiles, their veins turned a quarter from one to the next
    checks(c, 12, floor.a, floor.b);
    const s = SIZE / 12;
    for (let i = 0; i < 1800; i++) {
      const x = chance(i) * SIZE, y = chance(i + 0.5) * SIZE, turned = (Math.floor(x / s) + Math.floor(y / s)) % 2, l = 4 + 9 * chance(i + 0.2);
      c.fillStyle = i % 2 ? "rgba(255,255,255,.14)" : "rgba(60,55,45,.1)";
      c.fillRect(x, y, turned ? l : 1.2, turned ? 1.2 : l);
    }
    grid(c, 12, "rgba(60,60,55,.2)", 1);
  } else {
    // clouds that wrap round the edges, one saw cut a bay
    checks(c, 1, floor.color, floor.color);
    for (let i = 0; i < 24; i++) {
      const r = 40 + 80 * chance(i + 0.7), x = chance(i) * SIZE, y = chance(i + 0.5) * SIZE;
      for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
        if (x + dx < -r || x + dx > SIZE + r || y + dy < -r || y + dy > SIZE + r) continue;
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r), tone = i % 2 ? "255,255,255" : "40,36,30";
        g.addColorStop(0, `rgba(${tone},.05)`);
        g.addColorStop(1, `rgba(${tone},0)`);
        c.fillStyle = g;
        c.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
      }
    }
    grid(c, 1, "rgba(40,36,30,.35)", 2);
  }
  return finish(c, 5, light);
}

/** The rooms' floor: carpet tiles in a quiet tint of the accent. */
export function carpet({ carpet }: Pick<Look, "carpet">) {
  const c = paint();
  checks(c, 6, mix(carpet, "#000000", 0.05), mix(carpet, "#ffffff", 0.06));
  return finish(c, 16);
}

/** Small tiles, 15 cm: washrooms, and with a tint and a larger scale the stairs. */
export function tiles() {
  const c = paint();
  checks(c, 24, "#dde3e2", "#eef2f1");
  grid(c, 24, "#a9b3b4", 1.5);
  return finish(c, 3);
}

/** A round pipe or duct along the bay, `w` px wide, lit from below. */
function pipe(c: CanvasRenderingContext2D, x: number, w: number, color: string) {
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, mix(color, "#000000", 0.45));
  g.addColorStop(0.45, mix(color, "#ffffff", 0.25));
  g.addColorStop(1, mix(color, "#000000", 0.5));
  c.fillStyle = "rgba(0,0,0,.28)";
  c.fillRect(x + w * 0.4, 0, w, SIZE); // its shadow on the slab
  c.fillStyle = g;
  c.fillRect(x, 0, w, SIZE);
}

export function ceiling({ ceiling: top, light }: Pick<Look, "ceiling" | "light">) {
  const c = paint();
  if (top.kind === "coffers") {
    // 1.8 m
    checks(c, 1, top.color, top.color);
    for (const x of [0, 256]) for (const y of [0, 256]) {
      for (const [inset, color] of [[24, mix(top.color, "#000000", 0.28)], [34, mix(top.color, "#000000", 0.1)]] as const) {
        c.fillStyle = color;
        c.fillRect(x + inset, y + inset, 256 - 2 * inset, 256 - 2 * inset);
      }
    }
  } else if (top.kind === "slats") {
    // 15 cm, with a dark gap between two
    for (let i = 0; i < 24; i++) {
      c.fillStyle = mix(top.a, top.b, chance(i + 7));
      c.fillRect(0, i * SIZE / 24, SIZE, SIZE / 24);
      c.fillStyle = top.gap;
      c.fillRect(0, i * SIZE / 24, SIZE, 5);
    }
  } else if (top.kind === "open") {
    checks(c, 1, top.color, top.color);
    for (let i = 0; i < 4; i++) { // beams across
      c.fillStyle = mix(top.color, "#000000", 0.18);
      c.fillRect(0, i * 128, SIZE, 26);
      c.fillStyle = mix(top.color, "#ffffff", 0.12);
      c.fillRect(0, i * 128 + 26, SIZE, 3);
    }
    pipe(c, 60, 78, top.duct);
    for (let y = 0; y < SIZE; y += 128) c.fillStyle = "rgba(0,0,0,.25)", c.fillRect(60, y + 60, 78, 3); // its joints
    pipe(c, 250, 13, mix(top.duct, "#b8433a", 0.55));
    pipe(c, 282, 9, top.duct);
    pipe(c, 400, 20, mix(top.duct, "#ffffff", 0.2));
  } else if (top.kind === "baffles") {
    checks(c, 2, top.color, mix(top.color, "#ffffff", 0.08));
    for (let i = 0; i < 6; i++) {
      const x = i * SIZE / 6;
      c.fillStyle = "rgba(0,0,0,.3)";
      c.fillRect(x + 12, 0, 16, SIZE);
      c.fillStyle = top.fin;
      c.fillRect(x, 0, 13, SIZE);
    }
  } else if (top.kind === "tiles") {
    checks(c, 6, mix(top.color, "#000000", 0.03), top.color);
    grid(c, top.n, top.joint, top.n > 4 ? 2 : 3);
  } else checks(c, 1, top.color, top.color);
  return finish(c, 3, light);
}
