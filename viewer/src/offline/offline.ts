// The page side of offline use: registers the service worker (sw.ts), tells the UI when a new build waits, when the network
// drops and what is saved, and saves the whole campus on request.

import { ui, type UIState } from "../ui/store";
import { cacheName, MANIFEST, rest, stats, type Manifest } from "./files";

const set = (p: Partial<UIState["offline"]>) => ui.set({ offline: { ...ui.get().offline, ...p } });
const sw = "serviceWorker" in navigator ? navigator.serviceWorker : null;
let reg: ServiceWorkerRegistration | undefined;

/** The build in use: its manifest and cache, or null before the worker controls the page. */
async function active(): Promise<{ m: Manifest; cache: Cache; saved: string[] } | null> {
  if (!sw?.controller) return null;
  const m: Manifest = await (await fetch(MANIFEST)).json();
  const cache = await caches.open(cacheName(m.version));
  return { m, cache, saved: (await cache.keys()).map((r) => new URL(r.url).pathname) };
}

/** Read what is saved into the store. */
export async function refresh() {
  const a = await active().catch(() => null);
  if (!a) return;
  const { buildings, bytes, left } = stats(a.m, a.saved);
  set({ version: a.m.version, buildings, bytes, left });
}

/** Save every file this build has, a few at a time; stops on the first failure (lost network) and says so. */
export async function saveAll() {
  const a = await active();
  if (!a || ui.get().offline.progress !== null) return;  navigator.storage?.persist?.(); // ask the browser not to clear it when space runs low
  const { todo } = stats(a.m, a.saved);
  let done = 0;
  set({ progress: 0, msg: "" });
  try {
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let p; (p = todo.pop()); ) {
        const r = await fetch(p); // the worker saves it before it answers
        if (!r.ok) throw new Error(`${p} ${r.status}`);
        await r.body?.cancel();
        set({ progress: ++done / (done + todo.length) });
      }
    }));
  } catch (e) {
    console.warn("offline: download stopped", e);
    set({ msg: "Download stopped. Connect and try again: what is saved stays saved." });
  }
  await refresh();
  set({ progress: null });
}

/** Take the waiting build: every open tab reloads into it. */
export const update = () => reg?.waiting?.postMessage("skipWaiting");

/** ?dev: drop the worker and every saved file, then reload clean. */
export async function clearAll() {
  await reg?.unregister();
  for (const k of await caches.keys()) await caches.delete(k);
  location.reload();
}

/** loaded: the campus is in. The worker starts after it, as a first visit's install downloads the whole shell over the line the page is loading on. */
export function startOffline(loaded: Promise<unknown>) {
  const net = () => (set({ online: navigator.onLine }), refresh());
  addEventListener("online", net);
  addEventListener("offline", net);
  set({ online: navigator.onLine });
  // the dev server serves source, not a build: nothing to cache
  if (!sw || import.meta.env.DEV) return;
  performance.setResourceTimingBufferSize(5000); // the first visit's fetches, saved once the worker takes over
  const first = !sw.controller;
  sw.addEventListener("controllerchange", () => (first ? saveLoaded() : location.reload()));
  void loaded.then(() => sw.register("/sw.js")).then((r) => {
    reg = r;
    const waiting = () => r.waiting && sw.controller && set({ update: true });
    waiting();
    r.addEventListener("updatefound", () => r.installing?.addEventListener("statechange", waiting));
    refresh();
    setTimeout(() => void saveRest().catch(() => {}), 30_000); // after what the visitor came for; stopped, it goes on at the next visit
  }, (e) => console.warn("offline: no service worker", e));
}

/** Every building's floors, so that one never opened opens offline too: 11 MB, so one file at a time, and not over a mobile network or to one who saves data. */
async function saveRest() {
  const net = (navigator as { connection?: { saveData?: boolean; type?: string } }).connection, a = net?.saveData || net?.type === "cellular" ? null : await active();
  if (!a) return;
  const have = new Set(a.saved);
  for (const p of rest(a.m)) if (!have.has(p)) await (await fetch(p)).body?.cancel(); // the worker saves it before it answers
  refresh();
}

/** First visit: the worker took over after the page loaded, so save what the page already fetched (the HTTP cache has it). */
async function saveLoaded() {
  const a = await active();
  if (!a) return;
  const have = new Set(a.saved);
  const loaded = performance.getEntriesByType("resource").map((e) => new URL(e.name)).filter((u) => u.origin === location.origin).map((u) => u.pathname);
  for (const p of new Set(loaded)) if (a.m.files[p] && !have.has(p)) await a.cache.add(p).catch(() => {});
  refresh();
}
