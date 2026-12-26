// What the signs hung over the corridors say: at each crossing, for each way one can come to it, what lies ahead, left and right.
import type { Point } from "../../../../../schema/floorplan";
import type { Steps } from "../../../paced.ts";
import type { Part, Row } from "./panels.ts";
import type { Branch, Kind, Ways } from "./ways.ts";

/** A sign over (x, z), read by who walks along (ux, uz). */
export interface Board { x: number; z: number; ux: number; uz: number; rows: Row[] }

const ROWS = 4;
const CROSSING = 3.2; // m: forks closer than this are one crossing
const LEADS = 5; // m of corridor that make a way off a crossing worth a sign, unless there is more than a room or two along it
const LONG = 10; // m of corridor ahead that earn a sign between crossings
const SIGHT = 16; // m at which a sign can still be read
const DOOR = 0.16; // m from the middle of a doorway to a sign on the wall over it
const WORDS: Partial<Record<Kind, string>> = { stair: "Stairs", elevator: "Elevator", washroom: "Washrooms", exit: "Exit" };
const THINGS = Object.keys(WORDS) as (keyof typeof WORDS & Exclude<Kind, "room" | "link">)[];
const ORDER = [0, 7, 6, 5, 1, 2, 3]; // of the arrows on a sign: ahead, the left ones, the right ones
let numbers: Intl.Collator | undefined; // made for the first signs, not at the start (campus/facts/hours/hours.ts campusIso)

/** Rooms in number order, cut into runs that lie the same way. A room that lies another way or an unknown one (null) ends a run,
 *  so nothing between the ends of a range is elsewhere. */
export function ranges(rooms: { text: string; arrow: number | null }[]) {
  const runs: { arrow: number | null; from: string; to: string; n: number }[] = [], { compare } = (numbers ??= new Intl.Collator("en", { numeric: true }));
  for (const { text, arrow } of [...rooms].sort((a, b) => compare(a.text, b.text))) {
    const last = runs.at(-1);
    if (last?.arrow === arrow) last.to = text, last.n++;
    else runs.push({ arrow, from: text, to: text, n: 1 });
  }
  return runs;
}

/** The way of `to` seen by who walks along (ux, uz), in eighths of a turn clockwise from ahead; null behind them. */
function arrow([x, z]: Point, [tx, tz]: Point, ux: number, uz: number) {
  const dx = tx - x, dz = tz - z;
  const eighth = Math.round(Math.atan2(dz * ux - dx * uz, dx * ux + dz * uz) / (Math.PI / 4)) & 7;
  return eighth === 4 ? null : eighth;
}

/** The rows of one sign: what lies behind its reader is left out. `rooms`: every room of the floor. */
function rowsFor(at: Point, ways: Branch[], rooms: string[], [ux, uz]: Point): Row[] {
  const lie = new Map<string, number | null>(rooms.map((r) => [r, null]));
  const things = new Map<Kind, { arrow: number; d: number }>(), links = new Map<string, { arrow: number; d: number }>();
  for (const w of ways) {
    const turn = arrow(at, w.toward, ux, uz);
    const to = w.length < LEADS && (turn === 3 || turn === 5) ? null : turn; // a door one has just passed
    for (const { place: { kind, text }, d } of w.places) {
      if (kind === "room") {
        if (w.length) lie.set(text, to);
        else lie.delete(text); // its door is right here, with its own number
      } else if (to !== null) {
        const into = kind === "link" ? links : things, key = (text || kind) as Kind;
        if (d < (into.get(key)?.d ?? Infinity)) into.set(key, { arrow: to, d });
      }
    }
  }
  const runs = ranges([...lie].map(([text, arrow]) => ({ text, arrow })));
  const rows = ORDER.flatMap((a) => {
    const mine = runs.filter((r) => r.arrow === a), most = [...mine].sort((p, q) => q.n - p.n).slice(0, 2);
    const text = mine.filter((r) => most.includes(r)).map((r) => r.from === r.to ? r.from : `${r.from} – ${r.to}`).join(", ");
    const here = THINGS.filter((k) => things.get(k)?.arrow === a);
    const out: { row: Row; weight: number }[] = [];
    if (text) out.push({ row: { arrow: a, parts: [{ text }] }, weight: most[0].n > 2 ? 2 : 0 });
    if (here.length) out.push({ row: { arrow: a, parts: here.flatMap((icon): Part[] => here.length > 2 ? [{ icon }] : [{ icon }, { text: WORDS[icon]! }]) }, weight: 3 });
    for (const [name, l] of links) if (l.arrow === a) out.push({ row: { arrow: a, parts: [{ text: `To ${name}` }] }, weight: 4 });
    return out;
  });
  const kept = [...rows].sort((a, b) => b.weight - a.weight).slice(0, ROWS);
  return rows.filter((r) => kept.includes(r)).map((r) => r.row);
}

/** Forks a few steps apart, as groups of spots. */
function crossings({ spots, onward }: Ways) {
  const forks = new Set(spots.flatMap((s, i) => s.hall && onward(i).length > 2 ? [i] : [])), groups: number[][] = [];
  for (const seed of forks) {
    const group = [seed];
    forks.delete(seed);
    for (const i of group) for (const [j] of spots[i].next)
      if (forks.has(j) && Math.hypot(spots[j].at[0] - spots[seed].at[0], spots[j].at[1] - spots[seed].at[1]) < CROSSING) forks.delete(j), group.push(j);
    groups.push(group);
  }
  return groups;
}

const says = (b: Board) => JSON.stringify(b.rows);

function unit([x, z]: Point, [tx, tz]: Point): Point {
  const l = Math.hypot(tx - x, tz - z) || 1;
  return [(tx - x) / l, (tz - z) / l];
}

/** Metres from a blind end, by way of its one neighbour, to the first fork or the other end. */
function straight({ spots, onward }: Ways, end: number) {
  let from = end, to = onward(end)[0], run = 0;
  for (;;) {
    run += Math.hypot(spots[to].at[0] - spots[from].at[0], spots[to].at[1] - spots[from].at[1]);
    const on = onward(to).filter((j) => j !== from);
    if (on.length !== 1 || run > LONG) return run;
    [from, to] = [to, on[0]];
  }
}

/** Before each crossing, for each way one comes to it. */
function* atCrossings(ways: Ways): Steps<Board[]> {
  const { spots, branches, rooms } = ways, all: Board[] = [];
  for (const group of crossings(ways)) {
    yield;
    const at = [0, 1].map((k) => group.reduce((sum, i) => sum + spots[i].at[k], 0) / group.length) as Point, off = branches(group);
    if (off.filter((w) => w.length >= LEADS || w.places.length > 2 || w.places.some((p) => p.place.kind !== "room")).length < 3) continue;
    all.push(...off.filter((w) => w.length >= LEADS).flatMap((from) => {
      const [ux, uz] = unit(from.toward, at), rows = rowsFor(at, off, rooms, [ux, uz]);
      return new Set(rows.map((r) => r.arrow)).size > 1 ? [{ x: at[0] - 1.6 * ux, z: at[1] - 1.6 * uz, ux, uz, rows }] : [];
    }));
  }
  return all;
}

/** Over each side of a door across a corridor: what is behind it. */
function* overDoors({ spots, gates, branches, rooms }: Ways): Steps<Board[]> {
  const all: Board[] = [];
  for (const { at, a, b } of gates()) for (const [from, to] of [[a, b], [b, a]]) {
    yield;
    const [ux, uz] = unit(spots[from].at, spots[to].at);
    const rows = rowsFor(spots[from].at, branches([from]), rooms, [ux, uz]).filter((r) => r.arrow === 0).slice(0, 2);
    if (rows.length) all.push({ x: at[0] - DOOR * ux, z: at[1] - DOOR * uz, ux, uz, rows });
  }
  return all;
}

/** Between the signs already `up`: one wherever a long way has none, and at its blind ends. */
function* between(ways: Ways, up: Board[]): Steps<Board[]> {
  const { spots, onward, branches, rooms } = ways, all = [...up];
  for (const [i, s] of spots.entries()) {
    yield;
    const on = s.hall ? onward(i) : [], [x, z] = s.at;
    if (on.length !== 2 && !(on.length === 1 && straight(ways, i) > LONG)) continue;
    let off: Branch[] | undefined;
    for (const to of on) {
      const [ux, uz] = unit(spots[on.find((j) => j !== to) ?? i].at, spots[to].at);
      if (all.some((k) => {
        const dx = k.x - x, dz = k.z - z, same = k.ux * ux + k.uz * uz;
        return Math.hypot(dx, dz) < 3 && same > -0.9 || same > 0.7 && Math.abs(dx * ux + dz * uz) < SIGHT && Math.abs(dx * uz - dz * ux) < 4;
      })) continue;
      const start = on.length === 1 ? 3.5 : 0; // from a blind end the sign hangs ahead, past what is right there
      off ??= branches([i]).map((w) => ({ ...w, places: w.places.filter((p) => p.d > start) }));
      if (!off.some((w) => w.length > LONG && arrow(s.at, w.toward, ux, uz) === 0)) continue;
      const rows = rowsFor(s.at, off, rooms, [ux, uz]);
      if (rows.length) all.push({ x: x + start * ux, z: z + start * uz, ux, uz, rows });
    }
  }
  return all;
}

/** The signs of a storey. */
export function* boards(ways: Ways): Steps<Board[]> {
  return yield* between(ways, [...apart(yield* atCrossings(ways)), ...yield* overDoors(ways)]); // a door hides the signs behind it
}

/** Leave out a sign that says what the one before it said, and one that hangs right behind another. */
export function apart(all: Board[]) {
  const kept: Board[] = [];
  for (const b of [...all].sort((p, q) => q.rows.length - p.rows.length)) {
    const spare = kept.some((k) => {
      const dx = b.x - k.x, dz = b.z - k.z, far = Math.hypot(dx, dz), side = Math.abs(dx * k.uz - dz * k.ux);
      return b.ux * k.ux + b.uz * k.uz > 0.7 && (far < 9 || far < 35 && side < 3 && says(b) === says(k));
    });
    if (!spare) kept.push(b);
  }
  return kept;
}
