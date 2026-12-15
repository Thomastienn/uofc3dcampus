// The City's road data as the app holds it: read from /api/traffic every two minutes while the Road conditions layer is on
// and the tab is in view, and the one item picked on the map (its card is RoadPanel.tsx). A failed read keeps the last answer.
import type { Camera, Detour, Incident, Roads } from "./read.ts";

const REFRESH = 120e3;
/** data: the last answer; tried: a read has ended; failed: the last read did. */
export interface RoadState { data: Roads | null; tried: boolean; failed: boolean }
let state: RoadState = { data: null, tried: false, failed: false };
let timer = 0, readAt = 0;
const subs = new Set<() => void>();

async function read() {
  readAt = Date.now();
  const data = await fetch("/api/traffic", { signal: AbortSignal.timeout(15e3) }).then((r) => (r.ok ? (r.json() as Promise<Roads>) : null)).catch(() => null);
  state = { data: data ?? state.data, tried: true, failed: !data };
  for (const f of [...subs]) f();
}
const due = () => void (document.hidden || Date.now() - readAt < REFRESH - 1e3 || read());

export const roads = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Reads now and then while on; stops when off. */
  run(on: boolean) {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", due);
    if (!on) return;
    timer = window.setInterval(due, REFRESH);
    document.addEventListener("visibilitychange", due);
    due();
  },
};

export type Picked = { kind: "incident"; item: Incident } | { kind: "detour"; item: Detour } | { kind: "camera"; item: Camera };
let picked: Picked | null = null;
const pickSubs = new Set<() => void>();
export const roadPick = {
  get: () => picked,
  set(p: Picked | null) {
    if (p === picked) return;
    picked = p;
    for (const f of [...pickSubs]) f();
  },
  subscribe(f: () => void) {
    pickSubs.add(f);
    return () => void pickSubs.delete(f);
  },
};
