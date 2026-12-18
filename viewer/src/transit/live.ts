// Calgary Transit's live buses as the app holds them: read from /api/transit every 30 s while something shows them (the buses on
// the map, a bus stop's card) and the tab is in view, and shared by both.
import { sceneDate } from "../life/clock.ts";
import type { Transit } from "./read.ts";

const REFRESH = 30e3, TIMEOUT = 10e3;
/** s: feeds older than this no longer say where buses are. */
const STALE = 180;
let asked = "", pinned = false;

/** What an answer says at unix ms `now`: undefined while it is still asked for, null when there is none to show (no answer, too
 *  old, or ?time / ?date pin the map to another moment), so the simulated buses run. */
export function current(data: Transit | null, asking: boolean, now: number, search: string) {
  if (search !== asked) (asked = search), (pinned = +sceneDate(search, new Date(now)) !== now); // asked each frame: parse it once
  if (pinned) return null;
  if (data && now / 1000 - (data.feeds.vehicles ?? data.feeds.trips ?? 0) < STALE) return data;
  return asking ? undefined : null;
}

let data: Transit | null = null, asking = true; // asking: no read has ended since the page opened, or since it came back with stale data
let timer = 0, readAt = 0;
const subs = new Set<() => void>();

async function read() {
  readAt = Date.now();
  data = (await fetch("/api/transit", { signal: AbortSignal.timeout(TIMEOUT) }).then((r) => (r.ok ? (r.json() as Promise<Transit>) : null)).catch(() => null)) ?? data;
  asking = false;
  for (const f of [...subs]) f();
}
function due() {
  if (document.hidden || Date.now() - readAt < REFRESH - 1e3) return;
  if (Date.now() - readAt > STALE * 1e3) asking = true; // back after a while: wait for the answer, not a flash of simulated buses
  void read();
}

export const transit = {
  get: () => current(data, asking, Date.now(), location.search),
  /** Reads while anyone is subscribed. */
  subscribe(f: () => void) {
    subs.add(f);
    if (subs.size === 1) {
      timer = window.setInterval(due, REFRESH);
      document.addEventListener("visibilitychange", due);
    }
    due();
    return () => {
      subs.delete(f);
      if (subs.size) return;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", due);
    };
  },
};
