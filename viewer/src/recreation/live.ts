// The recreation pages as the app holds them: read from /api/recreation when a card or Nearest's Fitness list needs them, and
// kept 15 minutes, as the Worker keeps them. A page that did not answer is null, and what it would say is not shown.
import { useEffect, useSyncExternalStore } from "react";
import type { Recreation } from "./read.ts";
import { SOURCES } from "./rooms.ts";

const REFRESH = 15 * 60e3, DAY = 864e5;
let data: Recreation | null = null, readAt = 0;
const subs = new Set<() => void>();
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));

async function read() {
  readAt = Date.now();
  const got = await fetch("/api/recreation").then((r) => (r.ok ? (r.json() as Promise<Recreation>) : null)).catch(() => null);
  // a page that fails now keeps its last answer for a day: its card says when that was read
  const last = data, kept = (p: Recreation[keyof Recreation] | undefined) => (p && Date.now() - p.at < DAY ? p : null);
  data = Object.fromEntries(SOURCES.map((s) => [s, got?.[s] ?? kept(last?.[s])])) as Recreation;
  for (const f of [...subs]) f();
}

/** The pages, read while something shows them (`on`). null until they are in. */
export function useRecreation(on: boolean): Recreation | null {
  useEffect(() => { if (on && Date.now() - readAt >= REFRESH) void read(); }, [on]);
  return useSyncExternalStore(subscribe, () => data);
}
