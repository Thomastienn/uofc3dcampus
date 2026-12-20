// Procedural stair for one stair prop (planProps/props.ts): steps, nosings, landings and handrails as boxes in
// the prop's frame (origin bottom centre, +z = run, w across x, d along z). Built here, not in Blender,
// because the tread count and box vary per stair. Pure; interior/propMeshes.ts turns the pieces into geometry.

/** Box centred on (x, y, z), size w x h x d, tilted by pitch (rad) so its +z end rises. */
export interface Piece { x: number; y: number; z: number; w: number; h: number; d: number; pitch?: number; part: "step" | "nosing" | "landing" | "rail" }

const RUN = 0.28; // m, tread run (NBC minimum, REFERENCE.md 4)
const RISER = 0.18; // m, max riser: plans cut a stair at about 1.2 m, so a tread count can be short of a full flight
const WELL = 0.1; // m, gap between the two flights of a switchback
const SWITCHBACK: [number, number] = [2.2, 4.5]; // m, box widths taken as two opposed flights when the plan does not say
const RAIL_H = 0.92, RAIL = 0.05; // m, handrail height above the nosing line, rail section
const SLAB = 0.2; // m, waist under each step and landing thickness

/**
 * rise: floor to floor. treads: tread lines counted on the plan. A switchback shows both flights'
 * lines on top of each other, so that is the count per flight; each flight then has treads + 1 risers,
 * or more if that would make a riser over RISER. flights: 2 for a switchback, from the plan (planProps/props.ts).
 */
function layout(w: number, d: number, rise: number, treads?: number, flights?: 1 | 2) {
  const two = flights ? flights === 2 : w >= SWITCHBACK[0] && w <= SWITCHBACK[1];
  const per = Math.max(treads ? treads + 1 : 0, Math.ceil(rise / RISER / (two ? 2 : 1)));
  const risers = two ? 2 * per : per;
  const h = rise / risers;
  const perFlight = two ? risers / 2 : risers;
  const steps = perFlight - 1; // the last riser of a flight steps onto a landing or the upper floor
  const landing = two ? 1.0 : 0;
  const run = Math.max(0.1, Math.min(RUN, (d - 2 * landing) / Math.max(1, steps)));
  return { two, risers, h, steps, run, len: steps * run, fw: two ? (w - WELL) / 2 : w };
}

export function stairPieces(w: number, d: number, rise: number, treads?: number, flights?: 1 | 2): Piece[] {
  const out: Piece[] = [];
  const { two, risers, h, steps, run, len, fw } = layout(w, d, rise, treads, flights);

  /** One flight of `steps` steps across x0..x0+fw, from z0 going dir (+1/-1), starting at height y0. */
  const flight = (x0: number, z0: number, dir: 1 | -1, y0: number, railX: number[]) => {
    for (let i = 0; i < steps; i++) {
      const top = y0 + (i + 1) * h, za = z0 + dir * i * run, bottom = Math.max(0, top - h - SLAB);
      out.push({ part: "step", x: x0 + fw / 2, y: (top + bottom) / 2, z: za + (dir * run) / 2, w: fw, h: top - bottom, d: run });
      out.push({ part: "nosing", x: x0 + fw / 2, y: top + 0.003, z: za + dir * 0.025, w: fw, h: 0.006, d: 0.05 });
    }
    // rail parallel to the nosing line, first to last nosing, plus a post at each end
    const dy = (steps - 1) * h, dz = (steps - 1) * run, pitch = Math.atan2(dy, dz) * dir;
    for (const rx of railX) {
      out.push({ part: "rail", x: rx, y: y0 + h + dy / 2 + RAIL_H, z: z0 + (dir * dz) / 2, w: RAIL, h: RAIL, d: Math.hypot(dy, dz) + RAIL, pitch });
      for (const k of [0, steps - 1]) out.push({ part: "rail", x: rx, y: y0 + (k + 1) * h + RAIL_H / 2, z: z0 + dir * k * run, w: RAIL, h: RAIL_H, d: RAIL });
    }
  };

  if (two) {
    const z0 = -d / 2 + (d - len) / 2, z1 = z0 + len, land = (d - len) / 2; // flights centred, landings at both ends
    const inner = -WELL / 2;
    flight(-w / 2, z0, 1, 0, [inner - RAIL / 2]);
    out.push({ part: "landing", x: 0, y: risers / 2 * h - SLAB / 2, z: z1 + land / 2, w, h: SLAB, d: land });
    flight(WELL / 2, z1, -1, (risers / 2) * h, [-inner + RAIL / 2]);
    out.push({ part: "landing", x: w / 2 - fw / 2, y: rise - SLAB / 2, z: z0 - land / 2, w: fw, h: SLAB, d: land });
  } else {
    const z0 = -len / 2;
    flight(-w / 2, z0, 1, 0, [-w / 2 + RAIL, w / 2 - RAIL]);
    const rest = d / 2 - (z0 + len);
    if (rest > 0.05) out.push({ part: "landing", x: 0, y: rise - SLAB / 2, z: d / 2 - rest / 2, w, h: SLAB, d: rest });
  }
  return out;
}

/** Walking line up the stair stairPieces builds, as [x, t, z] in the prop's frame (t: share of the rise climbed): from
 *  the middle of the floor before the first flight, up its centre (and round the landing of a switchback), to the
 *  middle of the floor or landing after the last. */
export function stairWalk(w: number, d: number, rise: number, treads?: number, flights?: 1 | 2): [number, number, number][] {
  const { two, len, fw } = layout(w, d, rise, treads, flights);
  const end = (len + d) / 4; // middle of the end landings, flights centred in d
  if (!two) return [[0, 0, -end], [0, 0, -len / 2], [0, 1, len / 2], [0, 1, end]];
  const a = -w / 2 + fw / 2, b = w / 2 - fw / 2;
  return [[a, 0, -end], [a, 0, -len / 2], [a, 0.5, len / 2], [a, 0.5, end], [b, 0.5, end], [b, 0.5, len / 2], [b, 1, -len / 2], [b, 1, -end]];
}
