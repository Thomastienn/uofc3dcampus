// The library's hours as the app holds them: read from /api/hours when a card that shows them opens, again every 15 minutes
// while one is open and the tab is in view (the Worker keeps its answer that long too). A failed read keeps the last answer,
// and with none the card shows what it showed before.
import type { LibraryHours } from "./read.ts";

const REFRESH = 15 * 60e3;
let data: LibraryHours | null = null;
let timer = 0, readAt = 0;
const subs = new Set<() => void>();

async function read() {
  readAt = Date.now();
  data = (await fetch("/api/hours").then((r) => (r.ok ? (r.json() as Promise<LibraryHours>) : null)).catch(() => null)) ?? data;
  for (const f of [...subs]) f();
}
const due = () => void (document.hidden || Date.now() - readAt < REFRESH - 1e3 || read());

export const libraryHours = {
  get: () => data,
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
