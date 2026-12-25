// A finding over time, for its chart (SeriesChart.tsx): the unbroken runs to draw, and the same in words. Pure.
import type { Series } from "../../../../schema/findings.ts";
import { amount } from "../found.ts";

type Point = [year: number, value: number];
/** One chart per unit, as two units share no scale. */
export function charts(series: Series[], unit?: string): { unit?: string; series: Series[] }[] {
  const by = new Map<string | undefined, Series[]>();
  for (const s of series) if (s.points.length) by.set(s.unit ?? unit, [...(by.get(s.unit ?? unit) ?? []), s]);
  return [...by].map(([u, ss]) => ({ unit: u, series: ss }));
}

/** Years between two points of s: its shortest step, so a five-yearly source has no gaps. */
const step = (s: Series) => Math.min(...s.points.slice(1).map(([y], i) => y - s.points[i][0]));
/** The points joined by a line: a series is cut where its source skips a year. */
export const runs = (s: Series): Point[][] => s.points.reduce<Point[][]>((all, p, i) => {
  if (i && p[0] - s.points[i - 1][0] <= step(s)) all.at(-1)!.push(p);
  else all.push([p]);
  return all;
}, []);

/** The scale: from 0, or from just under the lowest value where all are far above 0. */
export function scale(series: Series[]) {
  const ps = series.flatMap((s) => s.points), vs = ps.map(([, v]) => v), ys = ps.map(([y]) => y);
  const low = Math.min(...vs), high = Math.max(...vs);
  return { from: Math.min(...ys), to: Math.max(...ys), low: low >= 0 && low < high / 2 ? 0 : low, high };
}

const span = (a: number, b: number) => (a === b ? String(a) : `${a} to ${b}`);
/** The chart in a line or two: its ends, the gaps, and where the way of counting changes. */
export function caption({ unit, series }: { unit?: string; series: Series[] }): string {
  const all = [...series].sort((a, b) => a.points[0][0] - b.points[0][0]), out: string[] = [];
  for (const [i, s] of all.entries()) {
    const [y0, v0] = s.points[0], [y1, v1] = s.points.at(-1)!, before = all[i - 1]?.points.at(-1)![0];
    if (before !== undefined && y0 > before) out.push(`A new line starts in ${y0}, as the two do not compare.`);
    out.push(`${s.label ? `${s.label}: ` : ""}${amount(v0, unit)} in ${y0}${y1 > y0 ? `, ${amount(v1, unit)} in ${y1}` : ""}.`);
    const gaps = runs(s).slice(1).map((r, k) => span(runs(s)[k].at(-1)![0] + 1, r[0][0] - 1));
    if (gaps.length) out.push(`No figure for ${new Intl.ListFormat("en-CA").format(gaps)}.`);
  }
  return out.join(" ");
}
