// The warnings in effect as the app holds them: read from /api/warnings while the map's controls show, again every 10 minutes while the
// tab is in view (the Worker keeps its answer that long too). A failed read leaves none: an old warning may have been called off.
import { useSyncExternalStore } from "react";
import { current, type Item } from "./list.ts";
import type { Answer } from "./read.ts";

/** Until the next read: after one that failed, sooner. */
const REFRESH = 10 * 60e3, RETRY = 60e3;
let data: Answer | null = null, items: Item[] = [];
let timer = 0, readAt = 0, wait = REFRESH;
const subs = new Set<() => void>();

/** Also each minute, as one starts or ends. */
function tell() {
  const now = current(data, Date.now());
  if (JSON.stringify(now) === JSON.stringify(items)) return;
  items = now;
  for (const f of [...subs]) f();
}
async function read() {
  readAt = Date.now();
  data = await fetch("/api/warnings", { priority: "low" }).then((r) => (r.ok ? (r.json() as Promise<Answer>) : null)).catch(() => null);
  wait = data ? REFRESH : RETRY;
  tell();
}
function due() {
  // a pinned ?date= has no live weather either (life/hooks.ts)
  if (document.hidden || new URLSearchParams(location.search).has("date")) return;
  tell();
  if (Date.now() - readAt >= wait - 1e3) void read();
}

function subscribe(f: () => void) {
  subs.add(f);
  if (subs.size === 1) {
    timer = window.setInterval(due, RETRY);
    document.addEventListener("visibilitychange", due);
  }
  due();
  return () => {
    subs.delete(f);
    if (subs.size) return;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", due);
  };
}
export const useWarnings = () => useSyncExternalStore(subscribe, () => items);
