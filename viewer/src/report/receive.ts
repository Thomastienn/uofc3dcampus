// /api/report in the Worker (booking/worker.ts): what users say is wrong or missing goes into the D1 table `reports`, which
// `npm run reports` lists. Not in the KV namespace: a flood of reports would use up the day's writes the events and dates need.
// Never log a report: its text may hold an email.
export type Kind = "info" | "route" | "broken" | "idea";
const KINDS: string[] = ["info", "route", "broken", "idea"] satisfies Kind[];
export const TEXT_MAX = 1000;

/** id: made by the page, so words added to a report replace it. about, link: the card it was sent from, its title and query. */
export interface Report { id: string; kind: Kind; text: string; about: string; link: string; device: string }

/** What is used of a D1 database and of a rate limit binding. */
export interface Db { batch(s: unknown[]): Promise<unknown>; prepare(sql: string): { bind(...v: string[]): unknown } }
export interface Limit { limit(o: { key: string }): Promise<{ success: boolean }> }

/** A report as posted, cut to size; null when it is not one. */
export function checkReport(o: Record<string, unknown> | null): Report | null {
  const s = (k: string, max: number) => (typeof o?.[k] === "string" ? (o[k] as string).trim().slice(0, max) : "");
  const r = { id: s("id", 36), kind: s("kind", 10) as Kind, text: s("text", TEXT_MAX), about: s("about", 200), link: s("link", 500), device: s("device", 100) };
  return /^[0-9a-f-]{36}$/.test(r.id) && KINDS.includes(r.kind) && (r.kind !== "idea" || r.text) ? r : null;
}

export const no = (error: string, status: number) => Response.json({ error }, { status });

/** The database for what a page of this site posts, or the answer that refuses it. count: what the address is counted under, before it. */
export async function admit(req: Request, db?: Db, limit?: Limit, count = ""): Promise<Db | Response> {
  if (req.method !== "POST") return no("not found", 404);
  if (req.headers.get("Origin") !== new URL(req.url).origin) return no("This only works from this site.", 403);
  if (!db) return no("There is no database to keep this in.", 503);
  // the address is only counted, never kept
  if (limit && !(await limit.limit({ key: count + (req.headers.get("CF-Connecting-IP") ?? "") })).success) return no("Too many at once. Try again in a minute.", 429);
  return db;
}

export async function receive(req: Request, reports?: Db, limit?: Limit): Promise<Response> {
  const db = await admit(req, reports, limit);
  if (db instanceof Response) return db;
  const r = checkReport(await req.json().catch(() => null) as Record<string, unknown> | null);
  if (!r) return no("Not a report.", 400);
  try {
    await db.batch([
      db.prepare("CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, at TEXT, kind TEXT, text TEXT, about TEXT, link TEXT, device TEXT, browser TEXT)").bind(),
      db.prepare("INSERT OR REPLACE INTO reports VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(r.id, new Date().toISOString(), r.kind, r.text, r.about, r.link, r.device, (req.headers.get("User-Agent") ?? "").slice(0, 300)),
    ]);
    return Response.json({ ok: true });
  } catch {
    return no("The report could not be saved.", 502);
  }
}
