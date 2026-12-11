import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import { Readable } from "node:stream";
import { defineConfig, type Connect, type Plugin } from "vite";
import { handle } from "./src/booking/worker.ts";

// /api/* runs the deployed Worker's own handler (src/booking/worker.ts), under dev and preview alike
const api: Connect.NextHandleFunction = async (req, res, next) => {
  if (!req.url?.startsWith("/api/")) return next();
  const origin = `${"encrypted" in req.socket ? "https" : "http"}://${req.headers.host}`;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : (Readable.toWeb(req) as ReadableStream);
  const out = await handle(new Request(origin + req.url, { method: req.method, headers: req.headers as Record<string, string>, body, duplex: "half" } as RequestInit));
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
};
const worker: Plugin = { name: "booking-api", configureServer: (s) => void s.middlewares.use(api), configurePreviewServer: (s) => void s.middlewares.use(api) };

// Serve ../data (campus.json, <ID>.json, layout.json, images/) at the site root.
// --mode phone (npm run phone): self-signed https, as phones only share GPS with a secure page.
export default defineConfig(({ mode }) => ({ publicDir: "../data", plugins: [react(), worker, mode === "phone" && basicSsl()] }));
