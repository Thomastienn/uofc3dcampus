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
  const now = data && picked && itemsOf(data).find((p) => same(p, picked!));
  if (now) roadPick.set(now); // its card shows what the City says now; a pick it no longer lists stays as it was
  for (const f of [...subs]) f();
}
// a failed read is tried again as soon as the layer is switched on or the tab comes back
const due = () => void (document.hidden || (!state.failed && Date.now() - readAt < REFRESH - 1e3) || read());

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

/** One item of the lists; at: when the list it came from was read (ms). */
export type Picked = { at: number } & ({ kind: "incident"; item: Incident } | { kind: "detour"; item: Detour } | { kind: "camera"; item: Camera });
/** Every item, in drawing order: incidents last, over the rest. */
export const itemsOf = ({ at, cameras, detours, incidents }: Roads): Picked[] => [
  ...cameras.map((item): Picked => ({ at, kind: "camera", item })),
  ...detours.map((item): Picked => ({ at, kind: "detour", item })),
  ...incidents.map((item): Picked => ({ at, kind: "incident", item })),
];
/** The City gives incidents and detours no id: the same place, name and start is the same one, whatever else it changed. */
const idOf = (p: Picked) => (p.kind === "camera" ? p.item.id : `${p.kind} ${p.item.what} ${p.item.start} ${p.item.lat} ${p.item.lon}`);
export const same = (a: Picked, b: Picked) => idOf(a) === idOf(b);
export const isListed = (d: Roads, p: Picked) => itemsOf(d).some((x) => same(x, p));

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
