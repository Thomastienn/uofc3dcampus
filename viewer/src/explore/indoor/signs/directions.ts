// What the signs hung over the corridors say: at each crossing, for each way one can come to it, what lies ahead, left and right.
import type { Point } from "../../../../../schema/floorplan";
import type { Face, Part, Row } from "./panels.ts";
import type { Branch, Kind, Ways } from "./ways.ts";

/** A sign over (x, z), read by who walks along (ux, uz). */
export interface Board { x: number; z: number; ux: number; uz: number; rows: Row[] }

const ROWS = 4;
const CROSSING = 3.2; // m: forks closer than this are one crossing
const LEADS = 5; // m of corridor that make a way off a crossing worth a sign, unless there is more than a room or two along it
const LONG = 10; // m of corridor from its dead end that earn a sign there
const WORDS: Partial<Record<Kind, string>> = { stair: "Stairs", elevator: "Elevator", washroom: "Washrooms", exit: "Exit" };
const THINGS = Object.keys(WORDS) as (keyof typeof WORDS & Exclude<Kind, "room" | "link">)[];
const ORDER = [0, 7, 6, 5, 1, 2, 3]; // of the arrows on a sign: ahead, the left ones, the right ones
const { compare } = new Intl.Collator("en", { numeric: true });

/** Rooms in number order, cut into runs that lie the same way. A room that lies another way or an unknown one (null) ends a run,
 *  so nothing between the ends of a range is elsewhere. */
export function ranges(rooms: { text: string; arrow: number | null }[]) {
  const runs: { arrow: number | null; from: string; to: string; n: number }[] = [];
  for (const { text, arrow } of [...rooms].sort((a, b) => compare(a.text, b.text))) {
    const last = runs.at(-1);
    if (last?.arrow === arrow) last.to = text, last.n++;
    else runs.push({ arrow, from: text, to: text, n: 1 });
  }
  return runs;
}

/** The way of `to` seen by who walks along (ux, uz), in eighths of a turn clockwise from ahead; null behind them. */
export function arrow([x, z]: Point, [tx, tz]: Point, ux: number, uz: number) {
  const dx = tx - x, dz = tz - z;
  const eighth = Math.round(Math.atan2(dz * ux - dx * uz, dx * ux + dz * uz) / (Math.PI / 4)) & 7;
  return eighth === 4 ? null : eighth;
}

/** The rows of one sign. `back`: the way its reader came. */
export function rowsFor(at: Point, ways: Branch[], back: Branch | undefined, rooms: string[], ux: number, uz: number): Row[] {
  const lie = new Map<string, number | null>(rooms.map((r) => [r, null]));
  const things = new Map<Kind, { arrow: number; d: number }>(), links = new Map<string, { arrow: number; d: number }>();
  for (const w of ways) {
    const turn = w === back ? null : arrow(at, w.toward, ux, uz);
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

/** The signs of a storey. */
export function boards(ways: Ways): Board[] {
  const { spots, onward, branches, rooms } = ways, all: Board[] = [];
  for (const group of crossings(ways)) {
    const at = [0, 1].map((k) => group.reduce((sum, i) => sum + spots[i].at[k], 0) / group.length) as Point, off = branches(group);
    if (off.filter((w) => w.length >= LEADS || w.places.length > 2 || w.places.some((p) => p.place.kind !== "room")).length < 3) continue;
    for (const back of off) {
      if (back.length < LEADS) continue;
      const dx = at[0] - back.toward[0], dz = at[1] - back.toward[1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      const rows = rowsFor(at, off, back, rooms, ux, uz);
      if (new Set(rows.map((r) => r.arrow)).size > 1) all.push({ x: at[0] - 1.6 * ux, z: at[1] - 1.6 * uz, ux, uz, rows });
    }
  }
  // the blind end of a long corridor: what lies along it
  spots.forEach((s, i) => {
    if (!s.hall || onward(i).length !== 1) return;
    let from = -1, to = i, run = 0;
    for (let ways = onward(i); ways.length < 3 && run < LONG;) {
      const next = ways.find((j) => j !== from);
      if (next === undefined) return;
      run += Math.hypot(spots[next].at[0] - spots[to].at[0], spots[next].at[1] - spots[to].at[1]);
      from = to, to = next;
      ways = onward(to);
    }
    if (run < LONG) return;
    const dx = spots[to].at[0] - s.at[0], dz = spots[to].at[1] - s.at[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
    const ahead = branches([i]).map((w) => ({ ...w, places: w.places.filter((p) => p.d > LEADS) })); // the sign hangs past the rest
    const rows = rowsFor(s.at, ahead, undefined, rooms, ux, uz);
    if (rows.length) all.push({ x: s.at[0] + 3.5 * ux, z: s.at[1] + 3.5 * uz, ux, uz, rows });
  });
  return apart(all);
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

/** What lies beyond a door across a corridor, for who walks through it along (ux, uz): at most two rows, no arrows. */
export function beyond(at: Point, ways: Branch[], rooms: string[], ux: number, uz: number): Face | null {
  const back = ways.find((w) => arrow(at, w.toward, ux, uz) === null);
  const rows = rowsFor(at, ways, back, rooms, ux, uz).filter((r) => r.arrow === 0).slice(0, 2);
  return rows.length ? { rows: rows.map(({ parts }) => ({ parts })) } : null;
}
