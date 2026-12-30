import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import type { Server } from "node:http";
import { Readable } from "node:stream";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defineConfig, type Connect, type Plugin } from "vite";
import { handle } from "./src/booking/worker.ts";
import { DATES, serveDates } from "./src/dates/feed.ts";
import { receiveMissed } from "./src/report/missed.ts";
import { receive, type Db } from "./src/report/receive.ts";
import { FEEDS, refresh, serveEvents, type Store } from "./src/events/feeds.ts";
import { discords } from "./src/discord/keep.ts";
import { dbHere } from "./src/notes/dbHere.ts";
import { notes } from "./src/notes/keep.ts";
import { refreshNotices, serveNotices } from "./src/notices/feed.ts";
import { roomOf } from "./src/route/meet/room/roomHere.ts";
import { kindOf, ROOM } from "./src/route/meet/room/talk.ts";
import { campusTheme } from "./src/themes/campus/campus.js";
import { PILLS } from "./src/ui/search/topics.ts";
import { TIPS } from "./src/ui/tips.ts";
import { WebSocketServer } from "ws";

// /api/events: the Worker's timer fills its store; here the feeds are read when someone asks, at most once an hour
const kept = new Map<string, string>(), store: Store = { get: async (k) => kept.get(k) ?? null, put: async (k, v) => void kept.set(k, v) };
let filled = { at: -Infinity, done: Promise.resolve() };
const events = async () => {
  if (Date.now() - filled.at > 3600e3) filled = { at: Date.now(), done: (async () => {
    // one after another: each read writes the whole store
    for (const f of FEEDS) await refresh(store, f).catch((e) => console.warn(`events: ${e}`));
  })() };
  await filled.done;
  return serveEvents(store);
};
// /api/notices: the same, with the one file the timer copies
let copied = { at: -Infinity, done: Promise.resolve() };
const notices = async () => {
  if (Date.now() - copied.at > 3600e3) copied = { at: Date.now(), done: refreshNotices(store).catch((e) => console.warn(`notices: ${e}`)) };
  await copied.done;
  return serveNotices(store);
};

// /api/report and /api/missed: no database here, a report or a search that found nothing is printed
const printed = (what: string): Db => ({ prepare: () => ({ bind: (...v) => v }), batch: async (s) => console.log(`${what}:`, s.at(-1)) });

// /api/notes and /api/discords: kept until this server stops. Any place or course is taken, as only a build has the index of known ones (share.json). No model is here:
// a few words stand in for it, to see a note held
const left = dbHere(), fine = async (text: string) => !/\b(stupid|ugly|idiot|creep)\b/i.test(text);

// /api/* runs the deployed Worker's own handler (src/booking/worker.ts), under dev and preview alike
const api: Connect.NextHandleFunction = async (req, res, next) => {
  if (!req.url?.startsWith("/api/")) return next();
  // `vite preview` on https speaks HTTP/2: the host is in :authority, and Request takes none of such keys
  const headers = Object.entries(req.headers).filter(([k]) => !k.startsWith(":")) as [string, string][];
  const origin = `${"encrypted" in req.socket ? "https" : "http"}://${req.headers.host ?? req.headers[":authority"]}`;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : (Readable.toWeb(req) as ReadableStream);
  const path = req.url.split("?")[0];
  // no timer here: an empty history, as on the first day, and the academic dates built in
  const ask = () => new Request(origin + req.url, { method: req.method, headers, body, duplex: "half" } as RequestInit);
  const out = path === "/api/report" ? await receive(ask(), printed("report")) : path === "/api/notes" ? await notes(ask(), { db: left, known: async () => true, fine }) : path === "/api/discords" ? await discords(ask(), { db: left, known: async () => true, fine }) : path === "/api/missed" ? await receiveMissed(ask(), printed("missed")) : DATES.test(path) ? await serveDates(new URL(origin + req.url), undefined) : path === "/api/events" ? await events() : path === "/api/notices" ? await notices() : path === "/api/occupancy/history" ? Response.json({}) : await handle(ask());
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
};

// /api/meet/<id>: a meeting's room runs in this process (src/route/meet/room/roomHere.ts), as no Durable Object is here
const calls = new WebSocketServer({ noServer: true });
const meetings = (server: Server | null) =>
  server?.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url!, "http://here"), id = ROOM.exec(url.pathname)?.[1];
    if (!id) return; // vite's own
    if (new URL(req.headers.origin ?? "http://none").host !== req.headers.host) return socket.destroy();
    calls.handleUpgrade(req, socket, head, (ws) => {
      let kept: unknown = null;
      const at = roomOf(id), here = Object.assign(ws, { serializeAttachment: (v: unknown) => void (kept = v), deserializeAttachment: () => kept });
      ws.on("message", (data) => void at.room.webSocketMessage(here, String(data)));
      ws.on("close", () => void at.leave(here));
      void at.enter(here, kindOf(url.searchParams.get("new")));
    });
  });
const both = (s: { middlewares: Connect.Server; httpServer: unknown }) => (s.middlewares.use(api), void meetings(s.httpServer as Server | null));
const worker: Plugin = { name: "booking-api", configureServer: both, configurePreviewServer: both };

// The first screen (index.html) paints before any of the app's files is in. So the topics under its search field are written into the
// page, from the list the overlay draws them from, and the tips it picks one of, and the app's stylesheet goes to the page's end: in the head it holds back the first paint.
// The worker it starts is named as built (first/unpacked.ts names it for Vite to build).
const firstScreen: Plugin = { name: "first-screen", transformIndexHtml: { order: "post", handler(html, { bundle }) {
  const pills = PILLS.map((t) => `<button type="button">${renderToStaticMarkup(createElement(t.icon, { style: { color: campusTheme.tokens![`--color-icon-${t.hue}`] as string } }))}${t.label}</button>`);
  const css = /\s*<link rel="stylesheet"[^>]*>/g, unpack = Object.keys(bundle ?? {}).find((f) => /\/unpack-[^/]*\.js$/.test(f));
  if (bundle && !unpack) throw new Error("first-screen: no unpack worker in the build");
  return html.replace(/<!-- topics:.*?-->/, pills.join("")).replace(/\/\* tips:.*?\*\//, () => TIPS.map((t) => JSON.stringify(t)).join()).replace("/src/first/unpack.ts\"", `/${unpack ?? "src/first/unpack.ts"}"`).replace(css, "").replace("</body>", `${(html.match(css) ?? []).join("")}\n  $&`);
} } };

// scripts/dev-up.sh sets IDLE_MIN: a server with no page open and no request for that long stops, as agents forget theirs.
const idleExit: Plugin = { name: "idle-exit", configureServer: (s) => {
  const min = Number(process.env.IDLE_MIN);
  if (!min) return;
  let last = Date.now();
  s.middlewares.use((_req, _res, next) => { last = Date.now(); next(); });
  setInterval(() => {
    if (s.ws.clients.size) last = Date.now();
    else if (Date.now() - last > min * 60e3) { console.log(`idle for ${min} min, stopping`); process.exit(); }
  }, 5e3).unref();
} };

// Serve ../data (campus.json, <ID>.json, layout.json, images/) at the site root.
// cacheDir: node_modules may be a link to another checkout's (scripts/dev-up.sh), whose servers use the default one.
// dedupe: city/web (Ultra) has its own copy of three.
// --mode phone (npm run phone): self-signed https, as phones only share GPS with a secure page.
export default defineConfig(({ mode }) => ({ publicDir: "../data", cacheDir: ".vite", resolve: { dedupe: ["three"] }, plugins: [idleExit, react(), worker, firstScreen, mode === "phone" && basicSsl()] }));
