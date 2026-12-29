// The service worker (built to /sw.js by bake/offline.ts): serves this build's files from one cache, saving each the first
// time the app fetches it. A new build installs beside the old one, and an offline user keeps the old one whole until the new one
// is fully saved. A page opened meanwhile gets the new build from the old worker (open), and one left open reloads into it (take.ts says when).

import { cacheName, carryOver, kept, MANIFEST, pageFile, PREFIX, shell, type Manifest } from "./files";

declare const __VERSION__: string;
// typed by hand: the webworker lib clashes with the DOM lib the rest of src checks against
interface Waits extends Event { waitUntil(p: Promise<unknown>): void }
interface Fetching extends Waits { request: Request; respondWith(r: Promise<Response>): void }
const sw = self as unknown as { addEventListener(t: string, f: (e: Fetching & MessageEvent) => void): void; skipWaiting(): Promise<void>; clients: { claim(): Promise<void>; matchAll(o: { type: "window"; includeUncontrolled: true }): Promise<unknown[]> } };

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
// "skipWaiting": it will reload; a version: the page was opened into that build, so it goes on as it is
sw.addEventListener("message", (e) => (e.data === "skipWaiting" || e.data === __VERSION__) && e.waitUntil(oneTab().then((one) => (one ? sw.skipWaiting() : undefined))));

sw.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const path = e.request.mode === "navigate" ? pageFile(url.pathname) : url.pathname;
  if (path !== MANIFEST && !kept(path)) return;
  e.respondWith(e.request.mode === "navigate" ? open(path, e.request) : serve(path, e.request));
});

/** The newer build the page was opened into while this worker still answers for it, or null. In the cache too: a browser stops an idle worker. */
let next: Promise<Manifest | null> | null = null;
const NEXT = "/offline.next.json";
const newer = () => (next ??= caches.match(NEXT, { cacheName: CACHE }).then((r) => r?.json() ?? null));

/** Opens the page in the newest build, in one load: asks the server which one that is, and when it is not this one, serves that (serve). */
async function open(path: string, req: Request) {
  const cache = await caches.open(CACHE);
  try {
    // no network, or none worth the wait: this build, whole
    const res = await fetch(new Request(MANIFEST, { cache: "no-cache", signal: AbortSignal.timeout(3000) }));
    const m: Manifest = await res.clone().json();
    if (m.version !== __VERSION__) {
      await cache.put(NEXT, res);
      next = Promise.resolve(m);
      return await serve(path, req);
    }
  } catch { /* as with no newer build */ }
  next = Promise.resolve(null);
  await cache.delete(NEXT);
  return serve(path, req);
}

/** A file of the newer build that this one lacks or has otherwise: from that build's cache, which its worker is filling too, or the network. */
async function serveNewer(m: Manifest, path: string) {
  const cache = await caches.open(cacheName(m.version));
  const hit = await cache.match(path);
  if (hit) return hit;
  const res = await fetch(fresh(path));
  if (res.status === 200) await cache.put(path, res.clone());
  return res;
}

async function serve(path: string, req: Request) {
  const m = await newer();
  if (m && path === MANIFEST) return Response.json(m);
  if (m?.files[path] && m.files[path][0] !== (await files()).files[path]?.[0]) return serveNewer(m, path);
  const cache = await caches.open(CACHE);
  const hit = await cache.match(path);
  if (hit) return hit;
  const res = await fetch(req.mode === "navigate" ? fresh(path) : req);
  // shortcut: a file first fetched after a newer deploy is saved under this build unchecked; hash it if that ever bites
  if (res.status === 200 && (await files()).files[path]) await cache.put(path, res.clone());
  return res;
}
