// Cloudflare Worker for /api/booking/* (wrangler.jsonc main); the static site is served as assets before it.
// vite.config.ts runs the same handler under `npm run dev` and `vite preview`, so ?dev and phone tests see the same API.
// Never log a request: it carries names, emails and booking ids.
import { book, grid, LibraryError, type BookRequest } from "./libcal.ts";

const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:00$/, ID = /^\d{1,7}$/;
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

/** A booking request as typed by the visitor, checked; a string says what is wrong. */
export function checkBook(b: Record<string, unknown>): BookRequest | string {
  const s = (k: string) => (typeof b[k] === "string" ? (b[k] as string).trim() : "");
  const n = (k: string) => (ID.test(String(b[k])) ? Number(b[k]) : NaN);
  const r = { lid: n("lid"), gid: n("gid"), eid: n("eid"), start: s("start"), end: s("end"), fname: s("fname"), lname: s("lname"), email: s("email") };
  if ([r.lid, r.gid, r.eid].some(Number.isNaN) || !TIME.test(r.start) || !TIME.test(r.end) || r.end <= r.start) return "Pick a room and a time.";
  if (!r.fname || !r.lname || r.fname.length > 60 || r.lname.length > 60) return "Enter your first and last name.";
  if (r.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return "Enter a valid email.";
  return r;
}

async function cached(req: Request, make: () => Promise<Response>) {
  // the Cache API exists in Workers, not in node (vite): there every request goes to the library
  const cache = globalThis.caches && (await caches.open("booking"));
  const hit = await cache?.match(req);
  if (hit) return hit;
  const res = await make();
  if (res.ok) await cache?.put(req, res.clone());
  return res;
}

export async function handle(req: Request, fetcher?: typeof fetch): Promise<Response> {
  const url = new URL(req.url);
  try {
    if (url.pathname === "/api/booking/grid" && req.method === "GET") {
      const q = (k: string) => url.searchParams.get(k) ?? "";
      const [lid, gid, start, end] = ["lid", "gid", "start", "end"].map(q);
      const days = (Date.parse(end) - Date.parse(start)) / 864e5;
      if (!ID.test(lid) || !ID.test(gid) || !DATE.test(start) || !DATE.test(end) || !(days > 0 && days <= 8)) return json({ error: "bad query" }, 400);
      // a minute old at most: free/booked changes as people book
      return cached(req, async () => json({ slots: await grid(+lid, +gid, start, end, fetcher) }, 200, { "Cache-Control": "public, max-age=60" }));
    }
    if (url.pathname === "/api/booking/book" && req.method === "POST") {
      // only this site's pages may book through it
      if (req.headers.get("Origin") !== url.origin) return json({ error: "Booking only works from this site." }, 403);
      const r = checkBook(await req.json().catch(() => ({})));
      if (typeof r === "string") return json({ error: r }, 400);
      const out = await book(r, fetcher);
      return json(out, "error" in out ? 409 : 200, { "Cache-Control": "no-store" });
    }
    return json({ error: "not found" }, 404);
  } catch (e) {
    return json({ error: e instanceof LibraryError ? e.message : "The library's booking system did not answer. Try its page." }, 502);
  }
}

export default { fetch: (req: Request) => handle(req) };
