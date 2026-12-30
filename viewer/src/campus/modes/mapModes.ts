// The map modes: ways to colour the whole map by one thing about each building (or the ground's height, or who may park in each
// car park), picked on the map (MapModePicker.tsx). Pure (no DOM): which colour each gets, and the legend that says what the colours mean.
import type { OpenState } from "../facts/hours/closed.ts";
import type { LotKind } from "../../map/places/parking/parking.ts";
import { amount, MODE_KEYS, type FoundIndex, type FoundMode, type FoundModeName } from "../../findings/found.ts";
import { facultiesOf } from "./faculty.ts";

/** The picker's sections, in reading order. */
export const GROUPS = { life: "Campus life", land: "Buildings and land" } as const;
/** A mode's name on its tile, what it shows (the legend's title and the tile's tooltip), and its section. */
export const MAP_MODES = {
  none: ["Normal", "The map as it is", null],
  open: ["Open now", "Which buildings are open", "life"],
  busy: ["How busy", "How busy each place is", "life"],
  study: ["Study spots", "Study spots listed in each building", "life"],
  food: ["Food", "Food and coffee spots listed in each building", "life"],
  seats: ["Seats", "Classroom seats in each building", "life"],
  parking: ["Parking", "Who can park in each lot", "life"],
  washrooms: ["Washrooms", "Classroom seats for each washroom", "life"],
  indoors: ["Indoor links", "Same colour: joined indoors", "land"],
  faculty: ["Faculty", "Faculty offices in each building", "land"],
  year: ["Year built", "When each building was first completed", "land"],
  height: ["Height", "How tall each building is", "land"],
  energy: ["Energy", "Energy each building uses per m²", "land"],
  ground: ["Elevation", "How high the ground is", "land"],
} as const satisfies Record<string, readonly [string, string, keyof typeof GROUPS | null]>;
export type MapMode = keyof typeof MAP_MODES;

/** Colours are sRGB hex: the zones' paint and the legend's swatches are the same. Open and closed differ in lightness as well
 *  as hue, so they read without telling red from green. */
const OPEN = "#3fc380", CLOSED = "#a8202c", UNKNOWN = "#7d838c";
/** Low to high: light to dark. */
const SCALE = ["#ffe08a", "#fba85a", "#ee6a59", "#c23b7a", "#7f2b8c", "#3c1c6e"];
/** Low to high ground, as on a paper relief map. */
export const GROUND = ["#2f7f6b", "#79b77a", "#cfd98f", "#ecc987", "#cb8f58", "#8f5238"];
/** GROUND's heights above sea level, metres: GROUND_M[0] + k * GROUND_M[1]. */
export const GROUND_M = [1096, 4] as const;
/** World y 0 above sea level, metres: a copy of data/terrain.json datumM (the test compares them). */
export const DATUM_M = 1109.3;
/** The faculties that have a building to themselves, the only ones the legend lists (the test checks it against the data). */
const FACULTIES: Record<string, string> = {
  Arts: "#e8804a", Science: "#3d7dd8", Engineering: "#b8323f", Education: "#8a4fc0", Business: "#1f9e8f", Law: "#8d6238",
  Kinesiology: "#f2c53d", "Social Work": "#e58fc0", "Veterinary Medicine": "#7cb342",
};
/** Quiet, steady, busy, as a traffic map's green, amber and red: the busy ones stand out by day and by night. The How busy? chart has them too. */
export const BUSY = [OPEN, "#f2a93b", "#d8372c"];
const SEVERAL = "#2b3247";
const LATER = "#f2b33d";
/** The groups of buildings joined indoors, the largest first: three at most today, six in a past year (1969). */
const JOINED = ["#3d7dd8", "#f2b33d", "#8a4fc0", "#1f9e8f", "#e58fc0", "#b8323f"];

export interface Row { color: string; label: string }
/** Classes by value: under each `to` (the last has none). */
type Class = Row & { to: number };
const classes = (tos: number[], label: (from: number, to: number) => string): Class[] =>
  [...tos, Infinity].map((to, i, a) => ({ to, color: SCALE[Math.round((i * (SCALE.length - 1)) / tos.length)], label: label(i ? a[i - 1] : -Infinity, to) }));
const YEARS = classes([1970, 1980, 1990, 2000, 2010], (from, to) => (from < 0 ? `Before ${to}` : to === Infinity ? `${from} and later` : `${from} to ${to - 1}`));
const HEIGHTS = classes([10, 15, 20, 30, 45], (from, to) => (from < 0 ? `Under ${to} m` : to === Infinity ? `${from} m and over` : `${from} to ${to} m`));
const say = (n: number) => `${n}`.replace(/\B(?=(\d{3})+$)/g, ","); // not toLocaleString: these are said at the start (campus/facts/hours/hours.ts campusIso)
/** "1 to 4", "5 to 9", "20 or more"; a class of one number is that number. */
const counts = (tos: number[]) => classes(tos, (from, to) => (to === Infinity ? `${say(from)} or more` : to - 1 <= Math.max(from, 1) ? say(to - 1) : `${say(Math.max(from, 1))} to ${say(to - 1)}`));
const STUDY = counts([5, 10, 15, 20]), FOOD = counts([2, 10]), SEATS = counts([100, 250, 500, 1000, 2000]);
/** A mode made from findings: six classes with about as many buildings each, at round numbers, as the spread is only known once the data is in. */
function foundClasses({ unit, values }: FoundMode): Class[] {
  const vs = Object.values(values).sort((a, b) => a - b), round = (n: number) => +n.toPrecision(2);
  const tos = [...new Set([1, 2, 3, 4, 5].map((i) => round(vs[Math.floor((i * vs.length) / 6)])))].filter((t) => t > vs[0] && t <= vs.at(-1)!);
  return tos.length ? classes(tos, (from, to) => (from < 0 ? `Under ${amount(to, unit)}` : to === Infinity ? `${amount(from, unit)} and over` : `${amount(from)} to ${amount(to, unit)}`)) : classes([], () => amount(vs[0], unit));
}
export const isFound = (m: MapMode): m is FoundModeName => m in MODE_KEYS;
const pick = (cs: Class[], v: number | null | undefined) => (v ? cs.find((c) => v < c.to)!.color : UNKNOWN);

/** The year a building was first completed, from the Facilities page's dates as printed ("Original: September 1960"), or null.
 *  The first date counts, so later extensions and renewals do not. Three exceptions: a part since demolished is left out,
 *  where the page dates lettered blocks ("Blocks F, G: March 1966") only the one naming this code's last letter counts, and
 *  where it dates parts the building's name has ("Tower: August 1968" of Education Tower) only those count. */
export function yearBuilt(code: string, dates: string[] = [], name = ""): number | null {
  const gone = dates.filter((d) => / demolition/i.test(d)).map((d) => d.split(/ demolition/i)[0]);
  const left = dates.filter((d) => !gone.some((g) => d.startsWith(g)));
  const blocks = left.flatMap((d) => { const m = /\bBlocks? ([A-Z]\b.*?):/.exec(d); return m ? [{ d, letters: m[1].match(/\b[A-Z]\b/g)! }] : []; });
  const own = blocks.length ? blocks.filter((b) => b.letters.includes(code.at(-1)!)).map((b) => b.d) : left;
  const named = own.filter((d) => d.includes(":") && name.toLowerCase().includes(d.split(":")[0].toLowerCase()));
  for (const d of named.length ? named : own) {
    const y = /\b(?:19|20)\d\d\b/.exec(d);
    if (y) return +y[0];
  }
  return null;
}

/** What the colours go by, each by building code; count: study spots, food outlets or seats, by the mode. */
export interface Facts {
  state: (b: string) => OpenState["state"]; dates: (b: string) => string[] | undefined; name: (b: string) => string | undefined; heightM: (b: string) => number | undefined;
  /** The modes made from findings, once in. */
  found?: FoundIndex["modes"] | null;
  /** The buildings joined indoors (UIState.joined). */
  joined?: string[][] | null;
  /** 0 quiet to 2 busy (UIState.busy). */
  busy?: Record<string, number>;
  inside: (b: string) => string[] | undefined; count: (m: "study" | "food" | "seats", b: string) => number | undefined;
}
/** A building's colour in mode `m`; null: it keeps its own look. */
export function colorOf(m: MapMode, b: string, f: Facts): string | null {
  if (m === "indoors") {
    const i = f.joined?.findIndex((g) => g.includes(b)) ?? -1;
    return i < 0 ? null : JOINED[i % JOINED.length];
  }
  if (m === "busy") return BUSY[f.busy?.[b] ?? -1] ?? UNKNOWN;
  if (m === "open") return { open: OPEN, closed: CLOSED, unknown: UNKNOWN }[f.state(b)];
  if (m === "year") return pick(YEARS, yearBuilt(b, f.dates(b), f.name(b)));
  if (m === "study") return pick(STUDY, f.count(m, b));
  if (m === "food") return pick(FOOD, f.count(m, b));
  if (m === "seats") return pick(SEATS, f.count(m, b));
  if (isFound(m)) {
    const d = f.found?.[m], v = d?.values[b];
    return d && v !== undefined ? foundClasses(d).find((c) => v < c.to)!.color : UNKNOWN; // 0 is a value here
  }
  if (m === "faculty") {
    const all = facultiesOf(f.inside(b));
    return all.length > 1 ? SEVERAL : (FACULTIES[all[0]] ?? UNKNOWN);
  }
  return pick(HEIGHTS, f.heightM(b));
}
/** A car park's colour: its most open kind counts, so a lot with hourly stalls beside permit ones is public. */
export function lotColor(kinds: Pick<LotKind, "public">[]): string {
  const any = (p: LotKind["public"]) => kinds.some((k) => k.public === p);
  return any("always") ? OPEN : any("later") ? LATER : any("no") ? CLOSED : UNKNOWN;
}

/** The legend's rows for mode `m`, in reading order. later: when "later" lots open to everyone, "3:30 p.m.". */
export function legend(m: MapMode, later = "3:30 p.m.", found?: FoundIndex["modes"] | null): Row[] {
  const none = { color: UNKNOWN, label: "None listed" };
  if (isFound(m)) return [...(found?.[m] ? foundClasses(found[m]).reverse() : []), { color: UNKNOWN, label: "Not known" }];
  if (m === "busy") return [...["Quiet", "Steady", "Busy"].map((label, i) => ({ color: BUSY[i], label })).reverse(), { color: UNKNOWN, label: "Not known" }];
  if (m === "open") return [{ color: OPEN, label: "Open" }, { color: CLOSED, label: "Closed" }, { color: UNKNOWN, label: "Hours not known" }];
  if (m === "year") return [...YEARS, { color: UNKNOWN, label: "Year not known" }];
  if (m === "height") return [...HEIGHTS].reverse();
  if (m === "ground") return GROUND.map((color, i) => ({ color, label: `${GROUND_M[0] + i * GROUND_M[1]} m` })).reverse();
  if (m === "study") return [...[...STUDY].reverse(), none];
  if (m === "food") return [...[...FOOD].reverse(), none];
  if (m === "seats") return [...[...SEATS].reverse(), none];
  if (m === "faculty") return [...Object.entries(FACULTIES).map(([label, color]) => ({ color, label })), { color: SEVERAL, label: "Several faculties" }, none];
  if (m === "parking") return [{ color: OPEN, label: "Public any time" }, { color: LATER, label: `Public after ${later} and weekends` }, { color: CLOSED, label: "Permit only" }, { color: UNKNOWN, label: "Not listed" }];
  return [];
}
