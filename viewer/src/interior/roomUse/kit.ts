// The teaching wall (local/refs/rooms/gar/LAYOUTS.md "Shared pieces"): projector screens centred on the front wall,
// whiteboards either side of them, and the podium at a front corner angled toward the class. Runs of pieces on any wall.
import type { Point } from "../../../../schema/floorplan";
import { at, rect, type Frame } from "./front.ts";
import type { Plan } from "./recipes.ts";
import type { Piece } from "./rows.ts";

const SCREEN = 2.7; // m, rm_screen width
const BOARD = 2.4, BOARD_MIN = 1.2; // m, rm_board width (it scales), narrowest worth placing
const GAP = 0.3; // m, between wall pieces, and from the side walls
const DEEP = 0.06; // m, wall piece depth
export const OFF = 0.03; // m, a wall piece's back off the wall
// m, further in tried when a piece does not fit: the frame's edge is a jagged wall's outermost point (CHD 520's facade steps)
const INSET = [0, 0.05, 0.1, 0.15, 0.2];
const PODIUM = { w: 1.0, d: 0.7 }; // rm_podium
const CORNER = 1.3; // m, podium centre in from the side wall and the front wall
const ANGLE = 0.5; // rad, podium turned from facing straight back toward the room's middle

/** Checks a piece and keeps it, so later ones keep clear of it. */
export type Take = (pc: Piece) => boolean;
/** Pieces a use places before its seats (wall runs, pianos), that fit: roomUse.ts FIXTURES. */
export type Fixture = (f: Frame, cap: number, take: Take) => Piece[];

/** The frame turned to face wall k: 0 the front, 1 the right (+u), 2 the back, 3 the left. */
export const turned = (f: Frame, k: number): Frame =>
  [f, { ...f, fx: f.fz, fz: -f.fx, w: f.d, d: f.w }, { ...f, fx: -f.fx, fz: -f.fz }, { ...f, fx: -f.fz, fz: f.fx, w: f.d, d: f.w }][k % 4];

/** Up to n pieces w x d `step` apart on wall k, their backs `off` off it (or INSET more), facing into the room; from the wall's middle out. */
export function onWall(f: Frame, k: number, model: string, w: number, d: number, step: number, n: number, take: Take, off = OFF): Piece[] {
  const g = turned(f, k), m = Math.floor((g.w - 2 * GAP - w) / step + 1e-9) + 1, out: Piece[] = [];
  const us = Array.from({ length: Math.max(0, m) }, (_, i) => (i - (m - 1) / 2) * step).sort((a, b) => Math.abs(a) - Math.abs(b));
  for (const u of us) {
    const pc = out.length < n && INSET.map((i): Piece => ({ model, r: rect(g, u, g.d / 2 - off - i - d / 2, w, d, Math.PI), step })).find(take);
    if (pc) out.push(pc);
  }
  return out;
}

/** Wall pieces and podium that fit. */
export function kit(f: Frame, p: Plan, doors: Point[], take: Take): Piece[] {
  const out: Piece[] = [], v = f.d / 2 - OFF - DEEP / 2, edge = f.w / 2 - GAP;
  const wall = (model: string, u: number, w: number, scale?: number) => {
    const pc = INSET.map((i): Piece => ({ model, r: rect(f, u, v - i, w, DEEP, Math.PI), step: w, ...(scale && scale !== 1 ? { w: Math.round(scale * 1000) / 1000 } : {}) })).find(take);
    if (pc) out.push(pc);
  };
  let screens = p.screens, span = 0;
  while (screens && (span = screens * SCREEN + (screens - 1) * GAP) > 2 * edge) screens--, (span = 0);
  for (let i = 0; i < screens; i++) wall("rm_screen", -span / 2 + SCREEN / 2 + i * (SCREEN + GAP), SCREEN);
  // boards: centred when there is no screen, then alternately right and left of what is there
  let left = -span / 2 - (screens ? GAP : 0), right = span / 2 + (screens ? GAP : 0);
  for (let i = 0; i < p.boards; i++) {
    if (!screens && i === 0) {
      const w = Math.min(BOARD, 2 * edge);
      if (w >= BOARD_MIN) wall("rm_board", 0, w, w / BOARD);
      (left = -w / 2 - GAP), (right = w / 2 + GAP);
      continue;
    }
    const r = i % 2 === (screens ? 0 : 1), room = r ? edge - right : edge + left, w = Math.min(BOARD, room);
    if (w < BOARD_MIN) continue;
    wall("rm_board", r ? right + w / 2 : left - w / 2, w, w / BOARD);
    if (r) right += w + GAP;
    else left -= w + GAP;
  }
  if (p.podium) {
    // the front corner farther from the room's doors first
    const near = (s: number) => {
      const [cx, cz] = at(f, s * edge, f.d / 2);
      return Math.min(99, ...doors.map(([x, z]) => Math.hypot(x - cx, z - cz)));
    };
    for (const s of near(1) >= near(-1) ? [1, -1] : [-1, 1]) {
      const pc: Piece = { model: "rm_podium", r: rect(f, s * (f.w / 2 - CORNER), f.d / 2 - CORNER, PODIUM.w, PODIUM.d, Math.PI + s * ANGLE), step: PODIUM.w };
      if (take(pc)) {
        out.push(pc);
        break;
      }
    }
  }
  return out;
}
