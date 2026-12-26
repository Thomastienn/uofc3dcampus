// A search that nothing here matches, and no guess is sure of: the page's side (Found.tsx) and /api/missed in the Worker (booking/worker.ts). Its words go into the D1
// table `missed`, which `npm run missed` lists, with the day and a count: never who, where or at what time (../../../PRODUCT.md).
// Never log the words.
import { addDays, calgaryNow } from "../booking/slots.ts";
import { admit, no, type Db, type Limit } from "./receive.ts";

const WORDS_MAX = 60, DAYS = 90;

/** What is sent and kept of a search; null for nothing, and for what may be somebody's own data: an email, a phone or student number. */
export function missedWords(q: unknown): string | null {
  if (typeof q !== "string") return null;
  // looked at whole: the cut could take the "@" off an email
  if (q.includes("@") || (q.match(/\d/g)?.length ?? 0) >= 5) return null;
  return q.trim().toLowerCase().replace(/\s+/g, " ").slice(0, WORDS_MAX).trim() || null;
}

const table = (db: Db) => db.prepare("CREATE TABLE IF NOT EXISTS missed (q TEXT, day TEXT, n INTEGER, PRIMARY KEY (q, day))").bind();
const old = (db: Db, now: string) => db.prepare("DELETE FROM missed WHERE day < ?").bind(addDays(now.slice(0, 10), -DAYS));

/** Whether the timer's run (every 10 minutes) also deletes the old rows: once a day. */
export const oldDue = (ms: number) => Math.floor(ms / 600e3) % 144 === 0;
export const deleteOld = (db: Db, now = calgaryNow()) => db.batch([table(db), old(db, now)]);

/** now: Calgary time (slots.ts calgaryNow), for tests. */
export async function receiveMissed(req: Request, reports?: Db, limit?: Limit, now = calgaryNow()): Promise<Response> {
  // counted apart, so searches never use up what an address may report
  const db = await admit(req, reports, limit, "missed ");
  if (db instanceof Response) return db;
  const q = missedWords(((await req.json().catch(() => null)) as { q?: unknown } | null)?.q), day = now.slice(0, 10);
  if (!q) return no("Not a search to keep.", 400);
  try {
    await db.batch([
      table(db),
      old(db, now),
      db.prepare("INSERT INTO missed VALUES (?, ?, 1) ON CONFLICT (q, day) DO UPDATE SET n = n + 1").bind(q, day),
    ]);
    return Response.json({ ok: true });
  } catch {
    return no("The search could not be saved.", 502);
  }
}

const sent = new Set<string>();
/** Once per text and page visit. Nobody waits for it, so a failure says nothing. */
export function sendMissed(q: string) {
  const words = missedWords(q);
  if (!words || sent.has(words)) return;
  sent.add(words);
  fetch("/api/missed", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: words }) }).catch(() => {});
}
