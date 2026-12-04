// How often Calgary Transit's routes past the main campus run by time of day, for buses.ts. Pure (no three.js).
// Headways from the Calgary Transit 2025 System Map.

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
/** Twice real life, so buses are seen. */
export const BUSIER = 2;

/** The route number a bus shows: MAX Orange is 303. */
export const routeNumber = (ref: string) => (ref === "MO" ? "303" : ref);

/** Which HEADWAY column runs at date (local time), or -1: no service 1:00 to 5:00.
 *  shortcut: statutory holidays run as weekdays; a holiday list would give them the Sunday column */
export function period(date: Date) {
  const h = date.getHours() + date.getMinutes() / 60, day = date.getDay();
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
