// Rows of desks and seats facing a room's front wall (recipes.ts Rows), and the props of the pieces placed.
import type { Prop } from "../../../../schema/floorplan";
import { runs, type Rect } from "../roomProps.ts";
import { rect, type Frame } from "./front.ts";
import type { Rows } from "./recipes.ts";

/** Whether a footprint fits the room: walls, doors, pillars, pieces already placed; walk false: it may stand on a walking line. */
export type Fits = (r: Rect, walk?: boolean) => boolean;
/** One model placed: `step` its spacing when neighbours join into one run, `w` its scale along local x. */
export interface Piece { model: string; r: Rect; step: number; w?: number }
/** A seat and the desk it sits at (one desk object shared by its seats): placed together, seats in fill order. */
export interface Seat { chair: Piece; desk?: Piece }
/** A layout: the seats that fit the room facing `f`, in fill order (the first `cap` are placed). */
export type Layout = (f: Frame, cap: number, fits: Fits) => Seat[];

export const CHAIR = { w: 0.5, d: 0.52 }; // rm_chair footprint
/** rm_chair's shell is near white to take a tint: black, the most common in the Classroom Search Tool photos. */
const CHAIR_C = "#2a2a2c";
const TUCK = 0.2; // m, chair centre behind a desk's back edge (its front tucked a little under)
const SIDE = 0.9; // m, side aisle along each side wall
const BACK = 0.6; // m, free floor behind the last row
const SEAT_PITCH = 0.54; // m, interior/propMeshes.ts SEAT: a seating prop of width w draws round(w / SEAT) seats

/** Centres of `n` units w wide in blocks of at most `group`, `aisle` apart, as many as fit in span, centred on 0, block by block. */
export function slots(span: number, w: number, group: number, aisle: number): number[][] {
  for (let b = 1; b <= 20; b++) {
    const n = Math.floor((span - (b - 1) * aisle) / w + 1e-9);
    if (n < b) return [];
    if (Math.ceil(n / b) > group) continue;
    const sizes = Array.from({ length: b }, (_, i) => Math.floor(n / b) + (i < n % b ? 1 : 0));
    let u = -(n * w + (b - 1) * aisle) / 2;
    return sizes.map((k) => {
      const c = Array.from({ length: k }, (_, i) => u + (i + 0.5) * w);
      u += k * w + aisle;
      return c;
    });
  }
  return [];
}

/** Straight rows from the front (spec.front off the front wall) to the back, blocks split by aisles; the front row first,
 * each row's seats from the centre out. */
export function rows(f: Frame, spec: Rows, fits: Fits): Seat[] {
  const { desk, pitch } = spec, unit = desk?.w ?? pitch, dd = desk?.d ?? 0;
  const blocks = slots(f.w - 2 * SIDE, unit, spec.group, spec.aisle);
  const seatD = desk ? CHAIR.d : spec.size?.d ?? 0.5, out: Seat[] = [];
  for (let vd = f.d / 2 - spec.front - dd / 2; ; vd -= spec.row) {
    const vs = desk ? vd - dd / 2 - TUCK : vd; // seat centre
    if (vs - seatD / 2 < -f.d / 2 + BACK) break;
    const row: (Seat & { u: number })[] = [];
    for (const units of blocks) {
      const desks = units.map((u) => {
        const r = desk && rect(f, u, vd, desk.w, desk.d);
        return r && fits(r) ? { model: desk!.model, r, step: desk!.w } : null;
      });
      // seats along the block at their own pitch (a counter's 0.65 m is not its segment's 1.2)
      const l = units.length * unit, n = Math.floor(l / pitch + 1e-9), mid = (units[0] + units.at(-1)!) / 2;
      for (let i = 0; i < n; i++) {
        const u = mid + (i - (n - 1) / 2) * pitch;
        const k = units.reduce((b, c, j) => (Math.abs(c - u) < Math.abs(units[b] - u) ? j : b), 0);
        if (desk && !desks[k]) continue;
        const r = desk ? rect(f, u, vs, CHAIR.w, CHAIR.d) : rect(f, u, vs, spec.size?.w ?? Math.min(pitch, 0.5), seatD, spec.seat === "seat" ? Math.PI : 0);
        if (fits(r)) row.push({ u, chair: { model: spec.seat, r, step: pitch }, desk: desks[k] ?? undefined });
      }
    }
    out.push(...row.sort((p, q) => Math.abs(p.u) - Math.abs(q.u)).map(({ chair, desk }) => ({ chair, desk })));
  }
  return out;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Props of the pieces: neighbours of one model in a line joined into runs; "seat" pieces as tiered-style seating props. */
export function piecesProps(pieces: Piece[]): Prop[] {
  const groups = new Map<string, Piece[]>();
  for (const p of pieces) {
    const k = `${p.model} ${p.step} ${p.w ?? 1} ${Math.round(Math.atan2(p.r.ux, p.r.uz) * 1000)}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  const out: Prop[] = [];
  for (const g of groups.values()) {
    const { model, step, w } = g[0];
    // along each line (local z rounded to a cm), then along local x: runs() joins neighbours in that order
    const key = ({ r }: Piece) => [Math.round((r.x * r.ux + r.z * r.uz) * 100), r.x * r.uz - r.z * r.ux];
    g.sort((p, q) => key(p)[0] - key(q)[0] || key(p)[1] - key(q)[1]);
    for (const p of runs(model, g.map((p) => p.r), step)) {
      if (p.kind !== "item") continue;
      if (model === "seat") out.push({ kind: "seating", x: p.x, z: p.z, rot: p.rot, w: r2((p.n ?? 1) * SEAT_PITCH), d: 0.8 });
      else out.push({ ...p, ...(w ? { w } : {}), ...(model === "rm_chair" ? { c: CHAIR_C } : {}) });
    }
  }
  return out;
}
