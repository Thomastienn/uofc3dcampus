// Seminar, conference and meeting room tables (local/refs/rooms/meeting_room/NOTES.md, gar/LAYOUTS.md "Seminar"):
// one boardroom table on the room's depth with chairs round it, or a U of training tables open toward the front wall.
import { rect, type Frame } from "./front.ts";
import { CHAIR, type Fits, type Piece, type Seat } from "./rows.ts";

const WALL = 1.0; // m, table edge to wall: room for the chairs
const BOARD = { w: 3.6, d: 1.2 }; // rm_boardtable footprint; w scales to the length
const PER = 0.7; // m, chair pitch along a boardroom table
const MODULE = 1.8; // m, shortest table: one 1.8 x 0.75 module
const OUT = 0.3; // m, chair centre past a table edge
const TABLE = { w: 1.5, d: 0.6 }; // rm_table2
const OPEN = 2.0; // m, free floor between the U and the front wall

/** One table along the room's depth, chairs both sides 0.7 m apart and one at each end; as long as cap needs and the room allows. */
export function boardroom(f: Frame, cap: number, fits: Fits): Seat[] {
  const most = Math.floor((f.d - 2 * WALL - 0.3) / PER);
  if (f.w < BOARD.d + 2 * WALL || most < 1) return [];
  const side = Math.min(most, Math.ceil(cap / 2)), l = Math.max(MODULE, side * PER + 0.3);
  if (l > f.d - 2 * WALL) return [];
  // its length along f (local x = f at a -pi/2 turn); the room's walking line ends at its centre node, so it may cross the table
  const r = rect(f, 0, 0, l, BOARD.d, -Math.PI / 2);
  if (!fits(r, false)) return [];
  const desk: Piece = { model: "rm_boardtable", r, step: l, w: Math.round((l / BOARD.w) * 1000) / 1000 };
  const u = BOARD.d / 2 + OUT, seats: Seat[] = [];
  const chair = (cu: number, cv: number, turn: number, step = PER) => {
    const c = rect(f, cu, cv, CHAIR.w, CHAIR.d, turn);
    if (fits(c)) seats.push({ chair: { model: "rm_chair", r: c, step }, desk });
  };
  for (let i = 0; i < side; i++) {
    const v = (i - (side - 1) / 2) * PER;
    chair(-u, v, Math.PI / 2);
    chair(u, v, -Math.PI / 2);
  }
  chair(0, -l / 2 - OUT, 0); // the back end, then the front end
  chair(0, l / 2 + OUT, Math.PI);
  return seats;
}

const POD = { u: 3.4, v: 2.9 }; // m, from one group of tables to the next
/** Groups of two training tables back to back, two chairs on each long side and one at each end, from the front row's middle out. */
export function pods(f: Frame, _cap: number, fits: Fits): Seat[] {
  const nu = Math.floor((f.w - 2 * WALL + POD.u - TABLE.w) / POD.u), nv = Math.floor((f.d - OPEN - WALL + POD.v - 2 * TABLE.d) / POD.v), seats: Seat[] = [];
  for (let j = 0; j < nv; j++) {
    const v = f.d / 2 - OPEN - TABLE.d - j * POD.v;
    for (const i of Array.from({ length: nu }, (_, k) => k - (nu - 1) / 2).sort((a, b) => Math.abs(a) - Math.abs(b))) {
      const mid = i * POD.u, desks = [1, -1].map((s): Piece => ({ model: "rm_table2", r: rect(f, mid, v + s * TABLE.d / 2, TABLE.w, TABLE.d, s > 0 ? Math.PI : 0), step: TABLE.w }));
      if (!desks.every((d) => fits(d.r, false))) continue;
      const chair = (cu: number, cv: number, turn: number, desk: Piece) => {
        const c = rect(f, cu, cv, CHAIR.w, CHAIR.d, turn);
        if (fits(c)) seats.push({ chair: { model: "rm_chair", r: c, step: TABLE.w / 2 }, desk });
      };
      for (const [k, s] of [1, -1].entries()) for (const du of [-0.375, 0.375]) chair(mid + du, v + s * (TABLE.d + OUT), s > 0 ? Math.PI : 0, desks[k]);
      for (const [k, s] of [1, -1].entries()) chair(mid + s * (TABLE.w / 2 + OUT), v, -s * Math.PI / 2, desks[k]);
    }
  }
  return seats;
}

/** Training tables across the back and down both sides, chairs on the outside facing in, open toward the front wall:
 * the back first from the centre out, then the sides from the back. */
export function u(f: Frame, _cap: number, fits: Fits): Seat[] {
  if (f.w - 2 * (WALL + TABLE.d) < 1.2) return [];
  const vb = -f.d / 2 + WALL + TABLE.d / 2, nb = Math.floor((f.w - 2 * WALL) / TABLE.w);
  const v0 = vb + TABLE.d / 2, ns = Math.floor((f.d / 2 - OPEN - v0) / TABLE.w);
  if (nb < 1 || ns < 1) return [];
  const back: (Seat & { k: number })[] = [], sides: (Seat & { k: number })[] = [];
  /** A table at (tu, tv) whose sitters face `turn`, with its two chairs `OUT` behind its back edge. */
  const table = (tu: number, tv: number, turn: number, to: typeof back, k: number) => {
    const r = rect(f, tu, tv, TABLE.w, TABLE.d, turn);
    if (!fits(r)) return;
    const desk: Piece = { model: "rm_table2", r, step: TABLE.w };
    const bx = -Math.sin(turn), bz = -Math.cos(turn); // toward the sitters' backs, in (u, v)
    for (const s of [-0.375, 0.375]) {
      const cu = tu + bx * (TABLE.d / 2 + OUT) + s * Math.cos(turn), cv = tv + bz * (TABLE.d / 2 + OUT) - s * Math.sin(turn);
      const c = rect(f, cu, cv, CHAIR.w, CHAIR.d, turn);
      if (fits(c)) to.push({ chair: { model: "rm_chair", r: c, step: TABLE.w / 2 }, desk, k: k + Math.abs(s) });
    }
  };
  for (let i = 0; i < nb; i++) {
    const tu = (i - (nb - 1) / 2) * TABLE.w;
    table(tu, vb, 0, back, Math.abs(tu));
  }
  const su = f.w / 2 - WALL - TABLE.d / 2;
  for (let i = 0; i < ns; i++) {
    const tv = v0 + (i + 0.5) * TABLE.w;
    table(-su, tv, Math.PI / 2, sides, i);
    table(su, tv, -Math.PI / 2, sides, i);
  }
  return [...back, ...sides].sort((p, q) => +sides.includes(p) - +sides.includes(q) || p.k - q.k).map(({ chair, desk }) => ({ chair, desk }));
}
