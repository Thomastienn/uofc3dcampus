import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import { cpSync } from "node:fs";
import { basename } from "node:path";
import { Readable } from "node:stream";
import { defineConfig, type Connect, type Plugin } from "vite";
import { handle } from "./src/booking/worker.ts";
import { FEEDS, refresh, serveEvents } from "./src/events/feeds.ts";

// /api/events: the Worker's timer fills its store; here the feeds are read when someone asks, at most once an hour
const kept = new Map<string, string>();
let filled = { at: -Infinity, done: Promise.resolve() };
const events = async () => {
  if (Date.now() - filled.at > 3600e3) filled = { at: Date.now(), done: (async () => {
    // one after another: each read writes the whole store
    for (const f of FEEDS) await refresh({ get: async (k) => kept.get(k) ?? null, put: async (k, v) => void kept.set(k, v) }, f).catch((e) => console.warn(`events: ${e}`));
  })() };
  await filled.done;
  return serveEvents({ get: async (k) => kept.get(k) ?? null, put: async () => {} });
};

// /api/* runs the deployed Worker's own handler (src/booking/worker.ts), under dev and preview alike
const api: Connect.NextHandleFunction = async (req, res, next) => {
  if (!req.url?.startsWith("/api/")) return next();
  const origin = `${"encrypted" in req.socket ? "https" : "http"}://${req.headers.host}`;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : (Readable.toWeb(req) as ReadableStream);
  const out = req.url.split("?")[0] === "/api/events" ? await events() : await handle(new Request(origin + req.url, { method: req.method, headers: req.headers as Record<string, string>, body, duplex: "half" } as RequestInit));
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
};
const worker: Plugin = { name: "booking-api", configureServer: (s) => void s.middlewares.use(api), configurePreviewServer: (s) => void s.middlewares.use(api) };
// the build's copy of ../data, without Ultra's city: 2 GB of unlicensed photos that only the dev server shows
const data: Plugin = { name: "data", apply: "build", writeBundle: ({ dir }) => cpSync("../data", dir!, { recursive: true, dereference: true, filter: (f) => basename(f) !== "ultra" }) };

// Serve ../data (campus.json, <ID>.json, layout.json, images/) at the site root.
// cacheDir: node_modules may be a link to another checkout's (scripts/dev-up.sh), whose servers use the default one.
// dedupe: city/web (Ultra) has its own copy of three.
// --mode phone (npm run phone): self-signed https, as phones only share GPS with a secure page.
export default defineConfig(({ mode }) => ({ publicDir: "../data", cacheDir: ".vite", resolve: { dedupe: ["three"] }, build: { copyPublicDir: false }, plugins: [react(), worker, data, mode === "phone" && basicSsl()] }));
