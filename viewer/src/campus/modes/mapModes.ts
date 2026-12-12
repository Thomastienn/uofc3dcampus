// The map modes: ways to colour the whole map by one thing about each building (or by the ground's height), picked on the map
// (MapModePicker.tsx). Pure (no DOM): which colour each building gets, and the legend that says what the colours mean.
import type { OpenState } from "../facts/closed.ts";

export const MAP_MODES = {
  none: ["Normal", "The map as it is"],
  open: ["Open now", "Which buildings are open"],
  year: ["Year built", "When each building was first completed"],
  height: ["Building height", "How tall each building is"],
  ground: ["Elevation", "How high the ground is, with contour lines"],
} as const;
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

export interface Row { color: string; label: string }
/** Classes by value: under each `to` (the last has none). */
type Class = Row & { to: number };
const classes = (tos: number[], label: (from: number, to: number) => string): Class[] =>
  [...tos, Infinity].map((to, i, a) => ({ to, color: SCALE[i], label: label(i ? a[i - 1] : -Infinity, to) }));
const YEARS = classes([1970, 1980, 1990, 2000, 2010], (from, to) => (from < 0 ? `Before ${to}` : to === Infinity ? `${from} and later` : `${from} to ${to - 1}`));
const HEIGHTS = classes([10, 15, 20, 30, 45], (from, to) => (from < 0 ? `Under ${to} m` : to === Infinity ? `${from} m and over` : `${from} to ${to} m`));
const pick = (cs: Class[], v: number | null | undefined) => (v ? cs.find((c) => v < c.to)!.color : UNKNOWN);

/** The year a building was first completed, from the Facilities page's dates as printed ("Original: September 1960"), or null.
 *  The first date counts, so later extensions and renewals do not. Two exceptions: a part since demolished is left out, and
 *  where the page dates lettered blocks ("Blocks F, G: March 1966") only the one naming this code's last letter counts. */
export function yearBuilt(code: string, dates: string[] = []): number | null {
  const gone = dates.filter((d) => / demolition/i.test(d)).map((d) => d.split(/ demolition/i)[0]);
  const left = dates.filter((d) => !gone.some((g) => d.startsWith(g)));
  const blocks = left.flatMap((d) => { const m = /\bBlocks? ([A-Z]\b.*?):/.exec(d); return m ? [{ d, letters: m[1].match(/\b[A-Z]\b/g)! }] : []; });
  const own = blocks.length ? blocks.filter((b) => b.letters.includes(code.at(-1)!)).map((b) => b.d) : left;
  for (const d of own) {
    const y = /\b(?:19|20)\d\d\b/.exec(d);
    if (y) return +y[0];
  }
  return null;
}

/** What the colours go by, each by building code. */
export interface Facts { state: (b: string) => OpenState["state"]; dates: (b: string) => string[] | undefined; heightM: (b: string) => number | undefined }
/** A building's colour in mode `m`. */
export function colorOf(m: MapMode, b: string, f: Facts): string {
  if (m === "open") return { open: OPEN, closed: CLOSED, unknown: UNKNOWN }[f.state(b)];
  if (m === "year") return pick(YEARS, yearBuilt(b, f.dates(b)));
  return pick(HEIGHTS, f.heightM(b));
}

/** The legend's rows for mode `m`, in reading order. */
export function legend(m: MapMode): Row[] {
  if (m === "open") return [{ color: OPEN, label: "Open" }, { color: CLOSED, label: "Closed" }, { color: UNKNOWN, label: "Hours not known" }];
  if (m === "year") return [...YEARS, { color: UNKNOWN, label: "Year not known" }];
  if (m === "height") return [...HEIGHTS].reverse();
  if (m === "ground") return GROUND.map((color, i) => ({ color, label: `${GROUND_M[0] + i * GROUND_M[1]} m` })).reverse();
  return [];
}
