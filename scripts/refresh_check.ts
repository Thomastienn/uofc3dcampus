// What scripts/refresh.ts asks of a file read again before it keeps it: that nothing went missing on the way.
import { termOrder } from "../viewer/src/courses/courses.ts";

/** FEW: a field only so many rows have, a note say, comes and goes. */
const MANY = 20, LOST = 0.3, FEW = 10;
const isMap = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
/** Numbers and coordinates are no records: a simpler outline or a timetable with fewer trips is no loss. */
const isRecord = (x: unknown) => isMap(x) || typeof x === "string";
const isFilled = (x: unknown) => x !== undefined && x !== null && x !== "" && !(Array.isArray(x) && !x.length);
const seasonNow = (today: string) => termOrder(`${["Winter", "Spring", "Summer", "Fall"][[4, 6, 8, 12].findIndex((last) => +today.slice(5, 7) <= last)]} ${today.slice(0, 4)}`);

/** Why `after` may not take the place of `before`, a file's old and new content; undefined when it may. Lists are counted over the
 *  whole file ("courses[].components"), so rows may move, and so are maps of 20 or more, by their entries. Rows of past terms that are
 *  gone altogether do not count: pages drop old terms. A field that many rows had must not go blank in them either: a fetcher that no
 *  longer finds it writes "" or null. mayShrink, mayEmpty: by the key a list or a field is under (viewer/bake/due.ts). */
export function lost(before: unknown, after: unknown, today: string, { mayShrink = [], mayEmpty = [] }: { mayShrink?: string[]; mayEmpty?: string[] } = {}): string | undefined {
  const version = (x: unknown) => (isMap(x) ? x.formatVersion : undefined);
  if (version(before) !== version(after)) return `its formatVersion went from ${version(before)} to ${version(after)}`;
  const now = seasonNow(today);

  function walk(path: string, key: string, old: unknown[], new_: unknown[]): string | undefined {
    if (mayEmpty.includes(key)) return;
    const inList = path.includes("[]"), name = path || "the file";
    // a short list deep in a file can come and go: the height signs of one car park
    const count = (was: number, is: number, due = was) =>
      was && !is && (!/[.[]/.test(path) || was >= MANY) ? `${name} is empty, it held ${was}`
      : due >= MANY && is < due * (1 - LOST) && !mayShrink.includes(key) ? `${name} fell from ${due} to ${is}` : undefined;

    const rows = old.filter(Array.isArray).flat(), rowsNow = new_.filter(Array.isArray).flat(), records = rows.filter(isRecord);
    if (records.length) {
      const term = (x: unknown) => (isMap(x) && typeof x.term === "string" ? x.term : undefined);
      const held = new Set(rowsNow.map(term));
      const due = records.filter((r) => { const t = term(r); return !t || held.has(t) || !(termOrder(t) < now); });
      const bad = count(records.length, rowsNow.filter(isRecord).length, due.length) ?? walk(`${path}[]`, key, rows, rowsNow);
      if (bad) return bad;
    }

    const maps = old.filter(isMap), mapsNow = new_.filter(isMap);
    if (/(\[\]|\.\*)$/.test(path) && maps.length >= MANY && mapsNow.length && !mayShrink.includes(key)) {
      const share = (list: Record<string, unknown>[], k: string) => list.filter((m) => isFilled(m[k])).length / list.length;
      const keys = new Set(maps.flatMap(Object.keys)), keysNow = new Set(mapsNow.flatMap(Object.keys));
      for (const k of keys) {
        const was = share(maps, k), least = was * (1 - LOST), is = share(mapsNow, k);
        if (was * maps.length < FEW || is >= least || mayShrink.includes(k) || mayEmpty.includes(k)) continue;
        // the hours list heads a column "Easter Weekend Hours", later "Holiday Hours"
        const renamed = !keysNow.has(k) && [...keysNow].some((n) => !keys.has(n) && share(mapsNow, n) >= least);
        if (!renamed) return `${name}.${k} is filled in ${Math.round(is * 100)}% of the rows, it was in ${Math.round(was * 100)}%`;
      }
    }
    if (!inList && [...maps, ...mapsNow].some((m) => Object.keys(m).length >= MANY)) {
      const size = (list: Record<string, unknown>[]) => list.reduce((n, m) => n + Object.keys(m).length, 0);
      const values = (list: Record<string, unknown>[]) => list.flatMap((m) => Object.values(m));
      return count(size(maps), size(mapsNow)) ?? walk(`${path}.*`, key, values(maps), values(mapsNow));
    }
    const of = (list: Record<string, unknown>[], k: string) => list.flatMap((m) => (m[k] === undefined ? [] : [m[k]]));
    for (const k of new Set(maps.flatMap((m) => Object.keys(m).filter((k) => typeof m[k] === "object")))) {
      const bad = walk(path ? `${path}.${k}` : k, k, of(maps, k), of(mapsNow, k));
      if (bad) return bad;
    }
  }
  return walk("", "", [before], [after]);
}
