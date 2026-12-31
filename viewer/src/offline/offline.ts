// The page side of offline use: registers the service worker (sw.ts), moves the page to a new build by itself (take.ts), tells
// the UI when the network drops and what is saved, and saves the whole campus on request.

import { ui, type UIState } from "../ui/store";
import { cacheName, MANIFEST, rest, stats, type Manifest } from "./files";
import { AWAY, closed, idle, mayReopen, mayTake, onTime } from "./take";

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
  const { buildings, bytes, all, left } = stats(a.m, a.saved);
  set({ version: a.m.version, buildings, bytes, all, left });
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

const HOUR = 3600_000;
/** The build this page runs: the worker opened it into the newest there is (sw.ts), so it can be newer than the worker. */
const version = () => fetch(MANIFEST).then((r) => r.json()).then((m: Manifest) => m.version, () => null);
let build: Promise<string | null> | undefined;

/** Keeps a page that stays open on the newest build: looks for one when it comes or goes and every hour, and reloads into it when mayTake() says so:
 *  never while it is in use, so that nobody loads the app twice. Brought back on screen, it is opened again: the server is asked at once. */
function keepNew(r: ServiceWorkerRegistration, view: () => string) {
  let looked = Date.now();
  /** Before a reload: the address without what has been closed, and the map's view for the page to come (camera/link.ts camBack). */
  const stay = () => history.replaceState({ ...history.state, cam: view() }, "", closed(location.href));
  const take = () => {
    if (!r.waiting || !sw!.controller) return;
    void build?.then((v) => r.waiting?.postMessage(v)); // the worker of the build this page runs takes over with no reload
    if (!mayTake({ away: document.hidden ? Date.now() - left : 0, idle: idle(history.state?.layers, ui.get()), touched, opened: !back })) return;
    if (touched || back) stay();
    r.waiting.postMessage("skipWaiting");
  };
  /** The page reloads, and the worker opens it in the newest build (sw.ts open), saved or not and with any number of tabs. */
  const reopen = async (away: number) => {
    const may = () => !document.hidden && mayReopen({ away, idle: idle(history.state?.layers, ui.get()), touched });
    const mine = may() && (await build);
    if (!mine) return;
    // sw.js has its build's version in it (bake/offline.ts), and the worker leaves it to the network
    const res = await fetch("/sw.js", { cache: "no-cache", signal: AbortSignal.timeout(3000) });
    if (!res.ok || (await res.text()).includes(mine) || !may()) return;
    stay();
    location.reload();
  };
  const look = () => {
    if (Date.now() - looked < HOUR) return;
    looked = Date.now();
    r.update().catch(() => {}); // no network: asked again in an hour
  };
  const watch = () => r.installing?.addEventListener("statechange", () => take());
  watch();
  r.addEventListener("updatefound", watch);
  const later = () => setTimeout(() => onTime(Date.now() - left) && take(), AWAY + 100);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) later();
    else reopen(Date.now() - left).catch(() => {}); // no network, or too slow: it stays as it is
    look();
  });
  setInterval(look, HOUR);
  if (document.hidden) later();
  take();
}

/** loaded: the campus is in. A first visit's worker starts after it, as its install downloads the whole shell over the line the page is loading
 *  on. A later visit loads from the cache, so it looks for a new build at once, for the next one. view: the map's, as a link's #cam. */
export function startOffline(loaded: Promise<unknown>, view: () => string) {
  const net = () => (set({ online: navigator.onLine }), refresh());
  addEventListener("online", net);
  addEventListener("offline", net);
  set({ online: navigator.onLine });
  // the dev server serves source, not a build: nothing to cache
  if (!sw || import.meta.env.DEV) return;
  performance.setResourceTimingBufferSize(5000); // the first visit's fetches, saved once the worker takes over
  let first = !sw.controller;
  if (!first) build = version();
  sw.addEventListener("controllerchange", async () => {
    if (!first) {
      const now = await version();
      return now && now === (await build) ? refresh() : location.reload(); // at once, even if just touched: the old build's files are gone, so a panel not opened yet would not open
    }
    first = false;
    build = version();
    void saveLoaded();
  });
  for (const e of ["pointerdown", "keydown", "wheel"]) addEventListener(e, () => (touched = true), { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) left = Date.now(); else { touched = false; back = true; } });
  void (first ? loaded : Promise.resolve()).then(() => sw.register("/sw.js")).then((r) => {
    reg = r;
    keepNew(r, view);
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
