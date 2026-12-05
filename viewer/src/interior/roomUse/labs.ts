// Lab layouts (local/refs/rooms/lab, wet_lab, computer_lab NOTES.md): bench pairs worked from both sides, wet-lab islands
// with stools, and the pieces before them: equipment stations on the side walls, fume hoods on the back wall, the
// instructor's desk. Sizes from the model contract (local/astra/PLAN.md), spacings from the photos, nothing measured.
import { rect, type Frame } from "./front.ts";
import { onWall, type Fixture } from "./kit.ts";
import { CHAIR, slots, type Fits, type Piece, type Seat } from "./rows.ts";

const BENCH = { w: 1.8, d: 0.9 }; // rm_labbench
const ISLAND = { w: 4.0, d: 1.5 }; // rm_island, its sink at the +x end
const HOOD = { w: 1.8, d: 0.9 }; // rm_fumehood
const PC = { w: 1.5, d: 0.75 }; // rm_pcdesk
const STOOL = 0.4; // m, rm_stool footprint
const OUT = 0.3; // m, seat centre past a bench edge
const FRONT = 2.0; // m, free floor between the front wall and the first bench
const BACK = 0.6; // m, behind the last chairs
const STATIONS = 1.9; // m, side wall to the bench pairs: a 0.9 m wall station and 1.0 clear
const SIDE = 1.4; // m, side wall to an island: 0.9 walk and a stool
const HOODS = 2.1; // m, back wall to the islands: a 0.9 m hood and 1.2 clear

/** Dry lab: pairs of benches long sides touching, across the room, two chairs on each outer side facing in (ABB power lab);
 * pairs 1.2 apart end to end, 1.5 apart side to side; the front pairs first, from the middle out. */
export function benches(f: Frame, _cap: number, fits: Fits): Seat[] {
  const cols = slots(f.w - 2 * STATIONS + 1.2, BENCH.w + 1.2, 99, 0).flat().sort((a, b) => Math.abs(a) - Math.abs(b)), out: Seat[] = [];
  const reach = BENCH.d + OUT + CHAIR.d / 2; // pair centre to the back of its chairs
  for (let v = f.d / 2 - FRONT - reach; v - reach >= -f.d / 2 + BACK; v -= 2 * BENCH.d + 1.5)
    for (const u of cols)
      for (const s of [1, -1]) {
        // the pair's front bench, its sitters facing the back; then the back one, facing the front
        const turn = s > 0 ? Math.PI : 0, r = rect(f, u, v + (s * BENCH.d) / 2, BENCH.w, BENCH.d, turn);
        if (!fits(r, false)) continue; // may cross the walking line to the room's centre node, as tables.ts boardroom
        const desk: Piece = { model: "rm_labbench", r, step: BENCH.w };
        for (const o of [-0.45, 0.45]) {
          const c = rect(f, u + o, v + s * (BENCH.d + OUT), CHAIR.w, CHAIR.d, turn);
          if (fits(c)) out.push({ chair: { model: "rm_chair", r: c, step: 0.9 }, desk });
        }
      }
  return out;
}

/** Wet lab: islands along the room's depth, 1.8 apart, their sinks at the back end, four stools a side 1.0 apart facing in
 * (EEEL chem lab); island by island, the front ones first, from the middle out. */
export function islands(f: Frame, _cap: number, fits: Fits): Seat[] {
  const cols = slots(f.w - 2 * SIDE + 1.8, ISLAND.d + 1.8, 99, 0).flat().sort((a, b) => Math.abs(a) - Math.abs(b)), out: Seat[] = [];
  const half = ISLAND.w / 2;
  for (let v = f.d / 2 - FRONT - half; v - half >= -f.d / 2 + HOODS; v -= ISLAND.w + 1.2)
    for (const u of cols) {
      const r = rect(f, u, v, ISLAND.w, ISLAND.d, Math.PI / 2); // local +x (the sink) toward the back
      if (!fits(r, false)) continue; // may cross the walking lines to the room's centre node, as tables.ts boardroom
      const desk: Piece = { model: "rm_island", r, step: ISLAND.w };
      for (const s of [-1, 1])
        for (const o of [1.5, 0.5, -0.5, -1.5]) {
          const c = rect(f, u + s * (ISLAND.d / 2 + OUT), v + o, STOOL, STOOL, (-s * Math.PI) / 2);
          // like its island: a line the island already blocks gains nothing from a missing stool (BI 123's side doors)
          if (fits(c, false)) out.push({ chair: { model: "rm_stool", r: c, step: 1.0 }, desk });
        }
    }
  return out;
}

/** Equipment stations on both side walls, a bench every 2.4 m (ABB power lab). */
export const stations: Fixture = (f, _, take) => [1, 3].flatMap((k) => onWall(f, k, "rm_labbench", BENCH.w, BENCH.d, 2.4, 99, take));

/** Fume hoods side by side on the back wall, about one per 6 students, at least 2 (EEEL chem lab). */
export const hoods: Fixture = (f, cap, take) => onWall(f, 2, "rm_fumehood", HOOD.w, HOOD.d, HOOD.w, Math.max(2, Math.round(cap / 6)), take);

/** The instructor's desk at a front corner, facing the class (computer_lab/NOTES.md). */
export const instructor: Fixture = (f, _, take) => {
  for (const s of [1, -1]) {
    const pc: Piece = { model: "rm_pcdesk", r: rect(f, s * (f.w / 2 - 1.5), f.d / 2 - 1.2, PC.w, PC.d, Math.PI), step: PC.w };
    if (take(pc)) return [pc];
  }
  return [];
};
