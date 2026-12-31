// The twelve months from this one as a line, and the windows of days on it that come back every year, such as those to apply in. Pure.

/** Days of any year, "10-01" to "10-31"; no from where only the last day is given. */
export interface Window { from?: string; to: string }

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const month = (word: string) => MONTHS.indexOf(word.slice(0, 3).toLowerCase()) + 1, two = (n: number) => String(n).padStart(2, "0");
/** "10-15" of "October 15" or "Oct. 15"; with no day, the month's first or last. */
export function monthDay(text: string, end: "first" | "last" = "first"): string | undefined {
  const [, word, day] = /^([A-Z][a-z]+)\.?(?: (\d+))?/.exec(text) ?? [], m = word ? month(word) : 0;
  return m ? `${two(m)}-${two(day ? +day : end === "first" ? 1 : new Date(Date.UTC(2026, m, 0)).getUTCDate())}` : undefined;
}

/** How far along the line a day starts, 0 to 1: it runs from the first of today's month, a twelfth to each month. */
export const along = (day: string, today: string) => (((+day.slice(0, 2) - +today.slice(5, 7) + 12) % 12) + (+day.slice(3) - 1) / 31) / 12;
const DAY = 1 / 31 / 12;
/** The windows as they lie on the line; one that is on over its start is cut in two. A last day alone is a point. */
export const spans = (windows: Window[], today: string): { start: number; end: number; point?: true }[] => windows.flatMap(({ from, to }) => {
  const last = along(to, today), start = from ? along(from, today) : last;
  if (!from) return [{ start, end: last + DAY, point: true }];
  if (start <= last) return [{ start, end: last + DAY }];
  // no day left out: the whole line, uncut
  return start - last < DAY * 1.5 ? [{ start: 0, end: 1 }] : [{ start: 0, end: last + DAY }, { start, end: 1 }];
});

/** Whether a day lies in a window whose start is known. */
export const isOn = ({ from, to }: Window, today: string) => {
  const day = today.slice(5);
  return !!from && (from <= to ? from <= day && day <= to : from <= day || day <= to);
};
/** The one a window that is on belongs to, else the one whose window comes next. */
export function nextOf<T extends { window: Window }>(all: T[], today: string): T | undefined {
  const day = today.slice(5), wait = ({ window: w }: T) => (isOn(w, today) ? "" : ((d) => (d < day ? `1${d}` : `0${d}`))(w.from ?? w.to));
  return [...all].sort((a, b) => wait(a).localeCompare(wait(b)))[0];
}
