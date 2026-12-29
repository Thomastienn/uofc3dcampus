// The service worker (built to /sw.js by bake/offline.ts): serves this build's files from one cache, saving each the first
// time the app fetches it. A new build installs beside the old one and takes over only when the page reloads (take.ts says when), so a page
// never mixes two builds, and an offline user keeps the old build whole until the new one is fully saved.

import { cacheName, carryOver, kept, MANIFEST, pageFile, PREFIX, shell, type Manifest } from "./files";

declare const __VERSION__: string;
// typed by hand: the webworker lib clashes with the DOM lib the rest of src checks against
interface Waits extends Event { waitUntil(p: Promise<unknown>): void }
interface Fetching extends Waits { request: Request; respondWith(r: Promise<Response>): void }
const sw = self as unknown as { addEventListener(t: string, f: (e: Fetching & MessageEvent) => void): void; skipWaiting(): Promise<void>; registration: { waiting: { postMessage(m: string): void } | null }; clients: { claim(): Promise<void>; matchAll(o: { type: "window"; includeUncontrolled: true }): Promise<unknown[]> } };

const CACHE = cacheName(__VERSION__);
// "/" not "/index.html": the host redirects that, and a page cannot open from a redirected response
const fresh = (p: string) => new Request(p === "/index.html" ? "/" : p, { cache: "no-cache" });
/** Fetch paths into the cache under their own path, a few at a time; throws on any failure, so an install never half-succeeds. */
async function save(cache: Cache, paths: string[]) {
  const next = [...paths];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let p; (p = next.pop()); ) {
      const r = await fetch(fresh(p));
      if (!r.ok) throw new Error(`offline: ${p} ${r.status}`);
      await cache.put(p, r);
    }
  }));
}
let manifest: Promise<Manifest> | null = null;
const files = () => (manifest ??= caches.match(MANIFEST, { cacheName: CACHE }).then((r) => r ?? fetch(fresh(MANIFEST))).then((r) => r.json()));

sw.addEventListener("install", (e) => e.waitUntil(install()));
async function install() {
  const res = await fetch(fresh(MANIFEST));
  const m: Manifest = await res.clone().json();
  // the server moved on to a newer build: fail, and the browser installs that one on its next check
  if (m.version !== __VERSION__) throw new Error(`offline: sw ${__VERSION__}, manifest ${m.version}`);
  const cache = await caches.open(CACHE);
  for (const name of (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE)) {
    const old = await caches.open(name);
    const was = await old.match(MANIFEST);
    if (!was) continue;
    const { copy, refetch } = carryOver(await was.json(), m, (await old.keys()).map((r) => new URL(r.url).pathname));
    for (const p of copy) {
      const r = await old.match(p);
      if (r) await cache.put(p, r);
    }
    await save(cache, refetch);
  }
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  await save(cache, shell(m).filter((p) => !have.has(p)));
  await cache.put(MANIFEST, res);
}

sw.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await sw.clients.claim();
})()));

// a page asks when a reload costs it nothing (offline.ts keepNew). Every open tab reloads, and the others may be in use.
// shortcut: with two tabs open the new build waits for one of them to close; ask every tab if people keep several open
const oneTab = async () => (await sw.clients.matchAll({ type: "window", includeUncontrolled: true })).length < 2;
sw.addEventListener("message", (e) => e.waitUntil(Promise.resolve(e.data === "take" || (e.data === "skipWaiting" && oneTab())).then((may) => (may ? sw.skipWaiting() : undefined))));

sw.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const path = e.request.mode === "navigate" ? pageFile(url.pathname) : url.pathname;
  if (path !== MANIFEST && !kept(path)) return;
  e.respondWith(e.request.mode === "navigate" ? open(path, e.request) : serve(path, e.request));
});

/** A refresh keeps the old worker, so with a new build waiting it is answered by an empty page that asks again at once: the new worker answers that, and the app loads once. */
async function open(path: string, req: Request) {
  const next = sw.registration.waiting;
  if (!next || !(await oneTab())) return serve(path, req);
  next.postMessage("take"); // not asked to count tabs again: the page being left and the empty one can both be there for a moment
  // not a Refresh header: with a # in the address, as the map's is, that only jumps within the empty page
  return new Response("<script>location.reload()</script>", { headers: { "Content-Type": "text/html" } });
}

async function serve(path: string, req: Request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(path);
  if (hit) return hit;
  const res = await fetch(req.mode === "navigate" ? fresh(path) : req);
  // shortcut: a file first fetched after a newer deploy is saved under this build unchecked; hash it if that ever bites
  if (res.status === 200 && (await files()).files[path]) await cache.put(path, res.clone());
  return res;
}
