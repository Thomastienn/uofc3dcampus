// The scooters near campus as the app holds them: read from /api/scooters each minute while the layer shows and the tab is
// in view. Only the latest answer is kept, in memory: no ids, no earlier positions, nothing stored on this device.
import { STALE_S } from "./feeds.ts";
import type { Vehicle } from "./read.ts";
import type { Answer } from "./view.ts";

const REFRESH = 60e3;
/** data: the last answer, kept when a read fails (view.ts says when it is too old); tried: a read has ended; picked: the vehicles at the spot tapped. */
let state: { data: Answer | null; tried: boolean; picked: Vehicle[] | null } = { data: null, tried: false, picked: null };
let timer = 0, readAt = 0, on = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

async function read() {
  readAt = Date.now();
  const data = await fetch("/api/scooters", { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<Omit<Answer, "got">>) : null)).catch(() => null);
  state = { ...state, data: data ? { ...data, got: Date.now() } : state.data, tried: true };
  emit();
}
const due = () => void (document.hidden || Date.now() - readAt < REFRESH - 1e3 || read());

export const scooters = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Read now and each minute while `show` is true. */
  watch(show: boolean) {
    if (show === on) return;
    on = show;
    if (show) {
      if (Date.now() - readAt > STALE_S * 1e3) state = { ...state, data: null, tried: false }; // turned on again later: reading, not "out of date"
      timer = window.setInterval(due, REFRESH);
      document.addEventListener("visibilitychange", due);
      due();
    } else {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", due);
    }
  },
  pick(picked: Vehicle[] | null) {
    if (picked === state.picked) return;
    state = { ...state, picked };
    emit();
  },
};
