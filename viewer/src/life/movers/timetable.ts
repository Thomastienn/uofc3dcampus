// When Calgary Transit's buses and trains past the main campus set off, for buses.ts and train.ts: by its published timetable
// (data/transit_timetable.json, scripts/fetch_transit_timetable.py), and on days or lines that lacks by headways from the Calgary
// Transit 2025 System Map. Only what drives on the map: the app lists no departures. Pure (no three.js).
import { campusClock, campusIso, fromCampusIso } from "../../campus/facts/hours/hours.ts";
import { project } from "../../map/ground/osmGround.ts";
import { headsign } from "./lines.ts";
import { nearestArc, path } from "./path.ts";

/** One letter per day from `from`: days of one letter run alike. */
export interface Timetable { from: string; days: string; lines: TimedLine[] }
/** at: the stop [lat, lon]; times: by the letters of the days they hold for, minutes after midnight a run gets to the stop, past
 *  1440 for the night after. */
export interface TimedLine { ref: string; to: string; at: number[]; times: Record<string, number[]> }

const STOP_D = 40; // m: a stop farther than this from a drawn line is not on it
/** The timetable's line for a drawn one, and how far along that its stop is (s, m); undefined: not in it. */
export const timed = (tt: Timetable | null, ref: string, to: string, p: ReturnType<typeof path>) => tt?.lines
  .filter((l) => l.ref === ref && headsign({ name: null, to: l.to }) === to)
  .map((line) => ({ line, ...nearestArc(p, ...project(line.at)) })).filter((l) => l.d < STOP_D).sort((a, b) => a.d - b.d)[0];

/** Seconds a run (path.ts schedule) takes to get s m along. */
export function reach({ at, time }: { at: (t: number) => number; time: number }, s: number) {
  let lo = 0, hi = time;
  while (hi - lo > 0.5) {
    const t = (lo + hi) / 2;
    if (at(t) < s) lo = t;
    else hi = t;
  }
  return hi;
}

/** When runs set off (ms), after a and up to b: lead ms before each passes line's stop. Without a line, or on a day outside the
 *  timetable: every `every` ms (0: none), phase (0..1) of that later. */
export function departures(tt: Timetable | null, line: TimedLine | undefined, lead: number, every: number, phase: number, a: number, b: number) {
  const out: number[] = [];
  // Calgary's day wherever the device is
  const midnight = (day: string) => fromCampusIso(`${day}T00:00`).getTime(), today = midnight(campusIso(new Date(b)).slice(0, 10));
  const n = tt && line ? Math.round((today - midnight(tt.from)) / 864e5) : -1;
  if (tt && line && n >= 0 && n < tt.days.length) {
    // yesterday's service runs on past midnight
    for (const back of [-1, 0]) {
      const day = tt.days[n + back], times = day && Object.entries(line.times).find(([days]) => days.includes(day))?.[1];
      for (const min of times || []) {
        const t = today + back * 864e5 + min * 60e3 - lead;
        if (t > a && t <= b) out.push(t);
      }
    }
  } else if (every) for (let k = Math.floor(a / every - phase) + 1; (k + phase) * every <= b; k++) out.push((k + phase) * every);
  return out;
}

/** Minutes between buses: weekday AM peak (6:30-8:30), midday, PM peak (16:00-18:00), evening (from 18:00); Saturday day,
 *  Saturday evening; Sunday all day. By route (lines.ts BusLine ref; "MO" is MAX Orange, route 303). */
const HEADWAY: Record<string, number[]> = {
  "8": [21, 21, 21, 21, 25, 35, 25],
  "9": [10, 20, 10, 30, 31, 31, 31],
  "19": [32, 32, 32, 30, 28, 35, 28],
  "20": [14, 28, 14, 28, 28, 28, 28],
  "38": [13, 17, 14, 19, 28, 28, 28],
  "40": [35, 35, 35, 35, 35, 35, 35],
  "53": [31, 31, 31, 31, 31, 31, 31],
  "65": [21, 40, 21, 40, 40, 40, 40],
  "82": [19, 30, 30, 30, 30, 30, 30],
  "90": [25, 28, 28, 28, 32, 32, 32],
  "91": [21, 21, 21, 21, 21, 21, 21],
  "105": [30, 30, 30, 30, 40, 40, 40],
  "108": [30, 30, 30, 30, 45, 45, 45],
  MO: [7, 11, 8, 20, 20, 20, 20],
};
// shortcut: 104 and any route not listed run every 30 min all week; add the row once its timetable is known
const OTHER = [30, 30, 30, 30, 30, 30, 30];
/** Twice real life, so buses are seen (by headway only: the timetable's are the real ones). */
export const BUSIER = 2;

/** Which buses (models/_vehicles/buses.json kinds) a route runs, by share: Calgary Transit's active 40 ft fleet as seen in service
 *  in Nov 2026 (transit55.ca: about 347 Nova LFS CNG, 137 Xcelsior XD40, 122 D40LF and D40LFR, 87 Nova LFS diesel). MAX Orange
 *  runs XD60 artics and Nova CNGs; 40 sometimes a community shuttle.
 *  shortcut: one city-wide mix; garages run their own models on their own routes, so a per-route roster would be truer */
const FLEET: Record<string, [string, number][]> = {
  all: [["bus_nova_cng", 347], ["bus_xd40", 137], ["bus_d40lf", 122], ["bus_nova", 87]],
  MO: [["bus_xd60_front", 60], ["bus_nova_cng", 40]],
  "40": [["bus_nova_cng", 50], ["bus_xd40", 20], ["bus_arboc", 30]],
};

/** The bus kind ref's u-th bus is (u in 0..1, spread evenly over its buses). */
export function busKind(ref: string, u: number) {
  const mix = FLEET[ref] ?? FLEET.all, sum = mix.reduce((n, [, w]) => n + w, 0);
  let x = u * sum;
  for (const [kind, w] of mix) if ((x -= w) < 0) return kind;
  return mix[mix.length - 1][0];
}

/** Which HEADWAY column runs at date (Calgary's time), or -1: no service 1:00 to 5:00.
 *  shortcut: statutory holidays run as weekdays; a holiday list would give them the Sunday column */
export function period(date: Date) {
  const { day, min } = campusClock(date), h = min / 60;
  if (h >= 1 && h < 5) return -1;
  const evening = h >= 18 || h < 1;
  if (day === 0) return 6;
  if (day === 6) return evening ? 5 : 4;
  return evening ? 3 : h >= 6.5 && h < 8.5 ? 0 : h >= 16 ? 2 : 1;
}

/** Seconds between ref's buses at date, BUSIER times real life; 0: none run. */
export function headway(ref: string, date: Date) {
  const p = period(date);
  return p < 0 ? 0 : ((HEADWAY[ref] ?? OTHER)[p] * 60) / BUSIER;
}

/** The shortest headway (s) ref ever runs at: how many buses its line can hold at once. */
export const busiest = (ref: string) => (Math.min(...(HEADWAY[ref] ?? OTHER)) * 60) / BUSIER;
