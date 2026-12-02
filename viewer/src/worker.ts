// Cloudflare Worker: static files are served without it (wrangler.jsonc). It takes POST /api/event, the usage stats
// from analytics.ts, into D1 (migrations/), and once a day drops events older than 90 days.

/** The part of the D1 binding used here (saves a dependency on @cloudflare/workers-types). */
interface D1 { prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown> } } }
interface Env { DB: D1 }

export const EVENTS = ["open", "search", "pick", "route", "prefs", "locate", "fix"];
const MAX_BODY = 2048, MAX_DATA = 1024, KEEP_MS = 90 * 864e5;

/** A beacon body as a row, or null when it is not one of ours. */
export function parseEvent(body: string) {
  if (body.length > MAX_BODY) return null;
  let e: { name?: unknown; device?: unknown; mobile?: unknown; data?: unknown };
  try { e = JSON.parse(body); } catch { return null; }
  if (!e || typeof e.name !== "string" || !EVENTS.includes(e.name)) return null;
  if (typeof e.device !== "string" || !/^[0-9a-f-]{36}$/.test(e.device)) return null;
  const data = JSON.stringify(e.data && typeof e.data === "object" && !Array.isArray(e.data) ? e.data : {});
  return data.length > MAX_DATA ? null : { name: e.name, device: e.device, mobile: e.mobile === true ? 1 : 0, data };
}

export default {
  async fetch(req: Request, env: Env) {
    if (req.method !== "POST" || new URL(req.url).pathname !== "/api/event") return new Response(null, { status: 404 });
    if (Number(req.headers.get("content-length")) > MAX_BODY) return new Response(null, { status: 413 });
    const e = parseEvent(await req.text());
    if (!e) return new Response(null, { status: 400 });
    const country = (req as { cf?: { country?: string } }).cf?.country ?? null;
    await env.DB.prepare("INSERT INTO events (ts, device, name, data, mobile, country) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(Date.now(), e.device, e.name, e.data, e.mobile, country).run();
    return new Response(null, { status: 204 });
  },
  async scheduled(_: unknown, env: Env) {
    await env.DB.prepare("DELETE FROM events WHERE ts < ?").bind(Date.now() - KEEP_MS).run();
  },
};
