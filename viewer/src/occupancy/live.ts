// The library's counts as the app holds them: read from /api/occupancy each minute while something shows them (the TFDL
// card, or the labels on a TFDL floor) and the tab is in view, and shared by both.
import type { Occupancy } from "./read.ts";

const REFRESH = 60e3;
/** data: the last answer, kept when a read fails (areas.ts isLive says when it is too old); tried: a read has ended. */
let state: { data: Occupancy | null; tried: boolean } = { data: null, tried: false };
let timer = 0, readAt = 0;
const subs = new Set<() => void>();

async function read() {
  readAt = Date.now();
  const data = await fetch("/api/occupancy").then((r) => (r.ok ? (r.json() as Promise<Occupancy>) : null)).catch(() => null);
  state = { data: data ?? state.data, tried: true }; // a new object each time: the shown age moves on even when the counts do not
  for (const f of [...subs]) f();
}
const due = () => void (document.hidden || Date.now() - readAt < REFRESH - 1e3 || read());

export const occupancy = {
  get: () => state,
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
