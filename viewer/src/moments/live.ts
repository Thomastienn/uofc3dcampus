// What people left at places (keep.ts), for the cards, the panel and the map, and the user's own, kept on this device only.
import { campusIso } from "../campus/facts/hours/hours.ts";
import { secret } from "../route/meet/share.ts";
import { recall, remember } from "../ui/settings/labels.ts";
import type { Row, Sent, What } from "./list.ts";

const KEY = "campusfinder.moments";
/** mine: the id of each moment of the user's, by mineKey. rows: null until they are in. */
interface State { rows: Row[] | null; mine: Record<string, string>; failed: boolean }
const readMine = (): State["mine"] => { try { return JSON.parse(recall(KEY) ?? "{}") ?? {}; } catch { return {}; } };
let state: State = { rows: null, mine: readMine(), failed: false };
const subs = new Set<() => void>(), busy = new Set<string>();
const set = (s: Partial<State>) => {
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};
const mineKey = (place: string, what: What) => `${what}|${place}`;
export const today = () => campusIso(new Date()).slice(0, 10);

/** One more or one less at a place; one more is the latest. */
export function counted(rows: Row[], place: string, what: What, by: 1 | -1, day: string): Row[] {
  const was = rows.find((r) => r.place === place && r.what === what), n = (was?.n ?? 0) + by, rest = rows.filter((r) => r !== was);
  if (by > 0) return [{ place, what, n, day }, ...rest];
  return n > 0 ? rows.map((r) => (r === was ? { ...r, n } : r)) : rest;
}

const send = (method: "POST" | "DELETE", m: Sent) =>
  fetch("/api/moments", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(m), keepalive: true, signal: AbortSignal.timeout(10e3) }).then((r) => r.ok, () => false);

let asked: Promise<void> | undefined;
export const moments = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Fetched once; asked for again after it failed. */
  load: () => (asked ??= fetch("/api/moments", { signal: AbortSignal.timeout(10e3), priority: "low" })
    .then((r) => (r.ok ? (r.json() as Promise<Row[]>) : Promise.reject(new Error(String(r.status)))))
    .then((rows) => set({ rows, failed: false }), (e) => (console.warn("no moments", e), (asked = undefined), set({ failed: true })))),
  isMine: (place: string, what: What) => mineKey(place, what) in state.mine,
  /** The user's own, added or taken back: shown at once, and undone when it did not arrive. Whether it did. */
  async toggle(place: string, what: What): Promise<boolean> {
    const k = mineKey(place, what), had = state.mine[k], id = had ?? secret();
    if (!state.rows || busy.has(k)) return true;
    const put = (on: boolean) => {
      const { [k]: _, ...rest } = state.mine, mine = on ? { ...rest, [k]: id } : rest;
      remember(KEY, JSON.stringify(mine));
      set({ mine, rows: counted(state.rows!, place, what, on ? 1 : -1, today()) });
    };
    busy.add(k);
    put(!had);
    const ok = await send(had ? "DELETE" : "POST", { id, place, what });
    if (!ok) put(!!had);
    busy.delete(k);
    return ok;
  },
};
