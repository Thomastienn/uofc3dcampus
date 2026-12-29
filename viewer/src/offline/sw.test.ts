import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { beforeEach, test } from "node:test";
import type { Manifest } from "./files.ts";

// the worker's world: a server with one build on it, the browser's caches, and pages that ask
const HOST = "https://x", hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
type Site = Record<string, string>;
const manifest = (version: string, site: Site): Manifest => ({ version, files: Object.fromEntries(Object.entries(site).map(([p, s]) => [p, [hash(s), s.length, s.length]])) });
const V1: Site = { "/index.html": "page 1", "/campus.json": "campus 1", "/clubs.json": "clubs" }, V2: Site = { ...V1, "/index.html": "page 2", "/campus.json": "campus 2" };
let server: { version: string; site: Site; stalled?: string; broken?: string } | null, asked: string[], skipped: number, tabs: number;
const stores = new Map<string, Map<string, Response>>();
const pathOf = (r: Request | string) => new URL(typeof r === "string" ? r : r.url, HOST).pathname;
const cacheOf = (name: string) => {
  const m = stores.get(name) ?? stores.set(name, new Map()).get(name)!;
  return { match: async (r: Request | string) => m.get(pathOf(r))?.clone(), put: async (r: Request | string, v: Response) => void m.set(pathOf(r), v), delete: async (r: string) => m.delete(pathOf(r)), keys: async () => [...m.keys()].map((p) => ({ url: HOST + p })) };
};
const on: Record<string, (e: unknown) => void> = {};
const RealRequest = Request;
Object.assign(globalThis, {
  __VERSION__: "v1", location: new URL(HOST),
  Request: class extends RealRequest { constructor(p: string, o?: RequestInit) { super(new URL(p, HOST), o); } },
  caches: { open: async (n: string) => cacheOf(n), keys: async () => [...stores.keys()], delete: async (n: string) => stores.delete(n), match: async (r: string, o: { cacheName: string }) => cacheOf(o.cacheName).match(r) },
  fetch: async (r: Request, o?: RequestInit) => {
    const path = pathOf(r) === "/" ? "/index.html" : pathOf(r);
    asked.push(path);
    if (!server) throw new TypeError("no network");
    if (server.stalled === path) return new Promise((_, no) => o!.signal!.addEventListener("abort", () => no(o!.signal!.reason)));
    if (server.broken === path) return new Response("", { status: 500 });
    if (path === "/offline.json") return Response.json(manifest(server.version, server.site));
    return path in server.site ? new Response(server.site[path]) : new Response("", { status: 404 });
  },
  self: { addEventListener: (t: string, f: (e: unknown) => void) => (on[t] = f), skipWaiting: async () => void skipped++, clients: { claim: async () => {}, matchAll: async () => Array(tabs).fill(0) } },
});
await import("./sw.ts");

let page = 0;
const get = async (path: string, ids: { clientId?: string; resultingClientId?: string }, mode = "cors") => {
  let r: Promise<Response>;
  on.fetch({ request: { url: HOST + path, method: "GET", mode, clone: () => null }, clientId: "", resultingClientId: "", ...ids, respondWith: (p: Promise<Response>) => (r = p) });
  return (await r!).text();
};
/** A page opened now: what it shows, and what it gets for a file. */
const visit = async () => {
  const id = `page ${++page}`, shows = await get("/", { resultingClientId: id }, "navigate");
  return { id, shows, file: (path: string) => get(path, { clientId: id }) };
};
beforeEach(async () => {
  stores.clear();
  server = { version: "v1", site: V1 }; asked = []; skipped = 0; tabs = 1;
  let done: Promise<unknown>;
  on.install({ waitUntil: (p: Promise<unknown>) => (done = p) });
  await done!;
  asked = [];
});

test("with nothing newer out, the saved build opens after one question", async () => {
  const p = await visit();
  assert.deepEqual([p.shows, await p.file("/campus.json"), asked], ["page 1", "campus 1", ["/offline.json"]]);
});

test("with a newer build out, the page opens in it at once and only what changed is downloaded", async () => {
  server = { version: "v2", site: V2 };
  const p = await visit();
  assert.deepEqual([p.shows, await p.file("/campus.json"), await p.file("/clubs.json")], ["page 2", "campus 2", "clubs"]);
  assert.equal(JSON.parse(await p.file("/offline.json")).version, "v2");
  assert.deepEqual(asked, ["/offline.json", "/index.html", "/campus.json"]);
});

test("no network, a page that fails, or one that never comes: the saved build opens whole", async () => {
  for (const s of [null, { broken: "/index.html" }, { broken: "/offline.json" }, { stalled: "/index.html" }]) {
    server = s && { version: "v2", site: V2, ...s };
    const p = await visit();
    assert.deepEqual([p.shows, await p.file("/campus.json")], ["page 1", "campus 1"]);
  }
});

test("each open page keeps its own build, and so does its worker", async () => {
  const old = await visit();
  server = { version: "v2", site: V2 };
  const fresh = await visit();
  await get("/assets/unpack.js", { clientId: fresh.id, resultingClientId: "its worker" });
  server = null;
  await visit();
  server = { version: "v2", site: V2 };
  assert.deepEqual([await old.file("/campus.json"), await fresh.file("/campus.json"), await get("/campus.json", { clientId: "its worker" })], ["campus 1", "campus 2", "campus 2"]);
});

test("a file of a still newer build is not saved as this one's", async () => {
  server = { version: "v2", site: V2 };
  const p = await visit();
  server = { version: "v3", site: { ...V2, "/campus.json": "campus 3" } };
  await p.file("/campus.json");
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual([...stores.get("campus-v2")!.keys()], ["/index.html"]);
});

test("it takes over with no reload for a page already in its build, and never with two tabs open", async () => {
  const say = async (data: string | null) => { let p: Promise<unknown> | undefined; on.message({ data, waitUntil: (q: Promise<unknown>) => (p = q) }); await p; };
  await say("v0"); await say(null);
  assert.equal(skipped, 0);
  await say("v1"); await say("skipWaiting");
  assert.equal(skipped, 2);
  tabs = 2;
  await say("v1"); await say("skipWaiting");
  assert.equal(skipped, 2);
});
