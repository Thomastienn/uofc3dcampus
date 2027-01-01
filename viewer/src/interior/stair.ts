// Procedural stair for one stair prop (planProps/stairs.ts): steps, nosings, landings and handrails as boxes in world
// metres over the floor it climbs from. Built here, not in Blender, because every stair has its own flights. Pure;
// interior/propMeshes.ts turns the pieces into geometry.
import type { BoxProp, StairRun } from "../../../schema/floorplan";

/** Box centred on (x, y, z), size w x h x d, turned by rot about y, then tilted by pitch (rad) so its +z end rises. */
export interface Piece { x: number; y: number; z: number; w: number; h: number; d: number; rot?: number; pitch?: number; part: "step" | "nosing" | "landing" | "rail" }
export type Stair = Pick<BoxProp, "runs" | "pads" | "tiers">;

const RISER = 0.18; // m, max riser: a plan can draw fewer treads than the storey needs
const RAIL_H = 0.92, RAIL = 0.05; // m, handrail height above the nosing line, rail section
const SLAB = 0.2; // m, waist under each step and landing thickness
const STAND = 0.6; // m, the walking line starts and ends this far off the flights

/** Each flight with its risers and the heights of its foot and head: the rise shared out by the tread lines drawn. */
export function levels(runs: StairRun[], rise: number) {
  const all = runs.reduce((s, r) => s + r.n, 0);
  let y = 0;
  return runs.map((r) => {
    const up = (rise * r.n) / all, risers = Math.max(2, r.n, Math.ceil(up / RISER - 1e-6)), foot = y;
    y += up;
    return { r, risers, h: up / risers, foot, head: y, sx: Math.sin(r.rot), cz: Math.cos(r.rot) };
  });
}

/** rise: floor to floor. */
export function stairPieces({ runs = [], pads = [], tiers = [] }: Stair, rise: number): Piece[] {
  const out: Piece[] = [], at = levels(runs, rise);
  const beside = tiers.map((r) => ({ ...at[r.beside], r, risers: r.n, h: (at[r.beside].head - at[r.beside].foot) / r.n }));
  for (const { r, risers, h, foot, sx, cz } of [...at, ...beside]) {
    const steps = risers - 1, go = r.d / steps; // the last riser steps onto a landing or the upper floor
    /** A piece v across and u along the flight. */
    const put = (part: Piece["part"], v: number, y: number, u: number, w: number, ph: number, d: number, pitch?: number) =>
      out.push({ part, x: r.x + v * cz + u * sx, y, z: r.z - v * sx + u * cz, w, h: ph, d, rot: r.rot, ...(pitch !== undefined && { pitch }) });
    for (let i = 0; i < steps; i++) {
      const top = foot + (i + 1) * h, u = -r.d / 2 + i * go, bottom = Math.max(0, top - h - SLAB);
      put("step", 0, (top + bottom) / 2, u + go / 2, r.w, top - bottom, go);
      put("nosing", 0, top + 0.003, u + 0.025, r.w, 0.006, 0.05);
    }
    if ("beside" in r) continue; // no rails on seats
    // a rail on each side, parallel to the nosing line, first to last nosing, plus a post at each end
    const dy = (steps - 1) * h, dz = (steps - 1) * go;
    for (const v of [-r.w / 2 + RAIL, r.w / 2 - RAIL]) {
      put("rail", v, foot + h + dy / 2 + RAIL_H, (dz - r.d) / 2, RAIL, RAIL, Math.hypot(dy, dz) + RAIL, Math.atan2(dy, dz));
      for (const k of [0, steps - 1]) put("rail", v, foot + (k + 1) * h + RAIL_H / 2, k * go - r.d / 2, RAIL, RAIL_H, RAIL);
    }
  }
  for (const p of pads) out.push({ part: "landing", x: p.x, y: at[p.after].head - SLAB / 2, z: p.z, w: p.w, h: SLAB, d: p.d, rot: p.rot });
  return out;
}

/** Walking line up the stair stairPieces builds, as [x, t, z] (t: share of the rise climbed): from the floor before the first
 *  flight, up the middle of each and round the landings between, to the floor after the last. */
export function stairWalk({ runs = [] }: Stair, rise: number): [number, number, number][] {
  const at = levels(runs, rise), out: [number, number, number][] = [];
  at.forEach(({ r, foot, head, sx, cz }, i) => {
    const p = (u: number, y: number): [number, number, number] => [r.x + u * sx, y / rise, r.z + u * cz];
    const last = at[i - 1], back = last && last.sx * sx + last.cz * cz < -0.9;
    if (!i || back) out.push(p(-r.d / 2 - STAND, foot)); // a turn back goes round on the landing
    out.push(p(-r.d / 2, foot), p(r.d / 2, head));
    const next = at[i + 1];
    if (!next || next.sx * sx + next.cz * cz < -0.9) out.push(p(r.d / 2 + STAND, head));
  });
  return out;
}
