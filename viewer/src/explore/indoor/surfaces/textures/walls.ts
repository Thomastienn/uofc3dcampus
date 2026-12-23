// The wall texture of a building: a row for each kind of space, one bay wide and a storey high.
import { SHELL_H } from "../../../../campus/building.ts";
import { chance, finish, paint } from "./grain.ts";
import { mix, type Look } from "../palette.ts";

/** Rows of the wall texture, top to bottom, each a whole storey high. */
const ROWS = { corridor: 0, room: 1, washroom: 2, stair: 3 };
export type Row = keyof typeof ROWS;
const COUNT = Object.keys(ROWS).length, ROW = 512; // px a row
const W = 256; // px a bay, 3.6 m
/** Texture v of a height (m) on a wall of this row, half a pixel inside it. */
export const wallV = (row: Row, h: number) => 1 - (ROWS[row] + 1 - Math.min(1 - 1 / ROW, Math.max(1 / ROW, h / SHELL_H))) / COUNT;

/** A strip between two heights in metres, over part of the bay (px). */
type Band = (low: number, high: number, color: string, x?: number, w?: number) => void;

/** The material of the corridors' walls. */
function material(band: Band, { wall, accent }: Look) {
  if (wall.kind === "brick") {
    // running bond, 22.5 by 7.5 cm
    band(0, SHELL_H, mix(wall.a, "#cfc3b2", 0.55));
    for (let j = 0; j * 0.075 < SHELL_H; j++) for (let i = -1; i < 16; i++)
      band(j * 0.075 + 0.01, j * 0.075 + 0.072, mix(wall.a, wall.b, chance(j * 31 + (i + 16) % 16)), i * 16 + (j % 2) * 8, 15);
  } else if (wall.kind === "block") {
    // 45 by 20 cm
    const high = wall.top ? 2.4 : SHELL_H;
    band(0, SHELL_H, wall.top ?? wall.color);
    band(0, high, mix(wall.color, "#000000", 0.22));
    for (let j = 0; j * 0.2 < high; j++) for (let i = -1; i < 8; i++)
      band(j * 0.2 + 0.012, Math.min(high, j * 0.2 + 0.2), mix(wall.color, "#ffffff", 0.12 * chance(j * 17 + (i + 8) % 8)), i * 32 + (j % 2) * 16, 31);
    if (wall.stripe) band(2.4, 2.52, wall.stripe);
  } else if (wall.kind === "pebble") {
    band(0, SHELL_H, wall.color);
    for (let i = 0; i < 9000; i++) {
      const h = chance(i + 0.3) * SHELL_H, size = 0.012 + 0.014 * chance(i + 0.6);
      band(h, h + size, ["#5d5a55", "#aaa69d", "#77736c", "#c4c0b6"][i % 4], chance(i) * W, 1 + i % 2);
    }
    for (const x of [0, 128]) band(0, SHELL_H, "#5d5a55", x, 2);
  } else if (wall.kind === "concrete") {
    // cast panels with their joints and tie holes, and a painted stripe that runs the length of the hall
    band(0, SHELL_H, mix(wall.color, accent, 0.04));
    for (let i = 0; i < 2; i++) band(0, SHELL_H, `rgba(255,255,255,${0.05 + 0.08 * i})`, i * 128, 128);
    for (const i of [0, 128]) band(0, SHELL_H, "#8f8e89", i, 1.5);
    for (const h of [0.6, 1.8, 2.7]) for (const i of [28, 98, 156, 226]) band(h, h + 0.04, "#85847f", i, 3);
    band(2.2, 2.215, "#8f8e89");
    band(1.0, 1.13, mix(accent, "#8f8e89", 0.15));
  } else if (wall.kind === "panel") {
    // large panels with open joints, and a fine line at the door heads
    band(0, SHELL_H, wall.color);
    for (const i of [0, 128]) band(0, SHELL_H, "#c6c9c9", i, 1.5);
    band(2.24, 2.3, accent);
  } else if (wall.kind === "paint") {
    band(0, SHELL_H, wall.color);
    if (wall.dado === "wood") {
      for (let i = 0; i < 32; i++) band(0, 1.05, mix("#b98457", "#cfa074", chance(i + 3)), i * 8, 8);
      for (let i = 0; i < W; i += 64) band(0, 1.05, "#7f5434", i, 1);
    } else if (wall.dado) band(0, 1.05, wall.dado);
    if (wall.rail) {
      band(1.0, 1.13, wall.rail === "accent" ? accent : wall.rail);
      band(1.0, 1.015, "rgba(0,0,0,.3)");
      band(1.1, 1.13, "rgba(255,255,255,.3)");
    }
  } else {
    // lying boards, 15 cm
    for (let j = 0; j * 0.15 < SHELL_H; j++) {
      const from = chance(j + 5) * W;
      for (const [k, x] of [0, from].entries()) band(j * 0.15, j * 0.15 + 0.15, mix(wall.color, k ? "#ffffff" : "#5a3a20", 0.14 * chance(j * 7 + k)), x, W - x);
      band(j * 0.15, j * 0.15 + 0.012, mix(wall.color, "#2c1c10", 0.6));
    }
  }
}

export function walls(l: Look) {
  const c = paint(W, ROW * COUNT), px = ROW / SHELL_H;
  let top = 0;
  const band: Band = (low, high, color, x = 0, w = W) => {
    c.fillStyle = color;
    c.fillRect(x, top + ROW - high * px, w, (high - low) * px);
  };
  function row(name: Row, color: string, base = l.frame) {
    top = ROWS[name] * ROW;
    band(0, SHELL_H, color);
    // light falls off towards the floor, and a shadow line parts the wall from the ceiling
    const g = c.createLinearGradient(0, top, 0, top + ROW);
    g.addColorStop(0.1, "rgba(30,26,22,.2)");
    g.addColorStop(0.2, "rgba(30,26,22,0)");
    g.addColorStop(0.55, "rgba(30,26,22,.02)");
    g.addColorStop(1, "rgba(30,26,22,.16)");
    return () => {
      c.fillStyle = g;
      c.fillRect(0, top, W, ROW);
      band(0, 0.1, mix(base, "#22252a", 0.45));
    };
  }

  const hall = row("corridor", l.paint);
  material(band, l);
  hall();
  row("room", mix(l.paint, "#ffffff", 0.25))();
  const wet = row("washroom", "#c9d2d3");
  for (let j = 0; j < 16; j++) for (let i = 0; i < 24; i++) // 15 cm tiles
    band(j * 0.15 + 0.008, j * 0.15 + 0.146, j === 8 ? l.accent : mix("#eef3f3", "#dfe8e9", chance(i + j * 24)), i * W / 24, W / 24 - 1);
  band(2.4, SHELL_H, "#f0f2f0");
  wet();
  const stair = row("stair", l.paint);
  band(0, 1.25, mix(l.accent, "#ffffff", 0.12));
  band(1.25, 1.29, mix(l.accent, "#000000", 0.35));
  stair();
  return finish(c, 4, l.light);
}
