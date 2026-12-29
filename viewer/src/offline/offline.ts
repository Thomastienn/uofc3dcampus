// The page side of offline use: registers the service worker (sw.ts), moves the page to a new build by itself (take.ts), tells
// the UI when the network drops and what is saved, and saves the whole campus on request.

import { ui, type UIState } from "../ui/store";
import { cacheName, MANIFEST, rest, stats, type Manifest } from "./files";
import { AWAY, closed, idle, mayTake } from "./take";

const set = (p: Partial<UIState["offline"]>) => ui.set({ offline: { ...ui.get().offline, ...p } });
const sw = "serviceWorker" in navigator ? navigator.serviceWorker : null;
let reg: ServiceWorkerRegistration | undefined;
/** touched: used since it last came on screen (its own search takes text before this code runs, first/boot.ts); back: it has come back on screen; left: when it went out of sight. */
let touched = !!navigator.userActivation?.hasBeenActive, back = false, left = Date.now();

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

/** ?dev: drop the worker and every saved file, then reload clean. */
export async function clearAll() {
  await reg?.unregister();
  for (const k of await caches.keys()) await caches.delete(k);
  location.reload();
}

/** Keeps the page on the newest build: looks for one when the page opens, comes or goes and every hour. It waits, and is what the next visit opens,
 *  so that nobody loads the app twice. Only a page left open out of sight reloads into it, when mayTake() says so. */
function keepNew(r: ServiceWorkerRegistration) {
  const HOUR = 3600_000;
  let looked = Date.now();
  const take = () => {
    if (!r.waiting || !sw!.controller || !mayTake({ away: document.hidden ? Date.now() - left : 0, idle: idle(history.state?.layers, ui.get()), touched, opened: !back })) return;
    if (touched || back) history.replaceState(history.state, "", closed(location.href));
    r.waiting.postMessage("skipWaiting");
  };
  const look = () => {
    if (Date.now() - looked < HOUR) return;
    looked = Date.now();
    r.update().catch(() => {}); // no network: asked again in an hour
  };
  const watch = () => r.installing?.addEventListener("statechange", take);
  watch();
  r.addEventListener("updatefound", watch);
  // a timer that is late ran in a page the phone had put to sleep, so the person is coming back to it
  const later = () => setTimeout(() => Date.now() - left < AWAY + 10_000 && take(), AWAY + 100);
  document.addEventListener("visibilitychange", () => (document.hidden && later(), look()));
  setInterval(look, HOUR);
  if (document.hidden) later();
}

/** loaded: the campus is in. A first visit's worker starts after it, as its install downloads the whole shell over the line the page is loading
 *  on. A later visit loads from the cache, so it looks for a new build at once, for the next one. */
export function startOffline(loaded: Promise<unknown>) {
  const net = () => (set({ online: navigator.onLine }), refresh());
  addEventListener("online", net);
  addEventListener("offline", net);
  set({ online: navigator.onLine });
  // the dev server serves source, not a build: nothing to cache
  if (!sw || import.meta.env.DEV) return;
  performance.setResourceTimingBufferSize(5000); // the first visit's fetches, saved once the worker takes over
  let first = !sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (!first) return location.reload(); // at once, even if just touched: the old build's files are gone, so a panel not opened yet would not open
    first = false;
    void saveLoaded();
  });
  for (const e of ["pointerdown", "keydown", "wheel"]) addEventListener(e, () => (touched = true), { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) left = Date.now(); else { touched = false; back = true; } });
  void (first ? loaded : Promise.resolve()).then(() => sw.register("/sw.js")).then((r) => {
    reg = r;
    keepNew(r);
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
