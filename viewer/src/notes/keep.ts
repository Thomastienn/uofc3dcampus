// /api/notes in the Worker (booking/worker.ts): GET the notes left at places; POST one, DELETE one's own, PATCH to report one. In the D1 database of
// the reports (report/receive.ts), for good. A row holds the place, the words, the day and an id only the phone that sent it knows: no person, address or hour.
// Never log a note.
import { campusIso } from "../campus/facts/hours/hours.ts";
import type { ShareIndex } from "../pages/share.ts";
import type { Db, Limit } from "../report/receive.ts";
import { readSent, type Note } from "./text.ts";

/** state: shown; held by the model, or reported by a reader, and unseen until the owner looks; kept: let through by the owner, for good; hidden by the owner. */
const MAKE = "CREATE TABLE IF NOT EXISTS notes (n INTEGER PRIMARY KEY, id TEXT UNIQUE, place TEXT, text TEXT, day TEXT, state TEXT)";
/** shortcut: only the newest 3000 are given out, all in one answer; past that a card must ask for its own place's, or the oldest are lost from sight. */
const READ = "SELECT n, place, text, day FROM notes WHERE state IN ('shown', 'kept') ORDER BY n DESC LIMIT 3000";
const FRESH = 60_000; // ms a list is given out again before the table is read anew: an owner's word takes this long to show
const lists = new WeakMap<Db, { at: number; notes: Note[] }>();

/** Whether a place's text (find.ts keyOf) is all ours: a building's id, or the name of a place or room we know, with whole metres and one of our
 *  floors. Else anyone could have the site keep and give out words of their own. */
export function isKnown(place: string, { buildings, things }: Pick<ShareIndex, "buildings" | "things">): boolean {
  if (Object.hasOwn(buildings, place)) return true;
  const spot = / @-?\d{1,5},-?\d{1,5}(?:,([^,]+))?$/.exec(place), floor = spot?.[1];
  return Object.hasOwn(things, place.slice(0, spot?.index).toLowerCase()) && (!floor || Object.values(buildings).some((b) => b.floors.some(([, id]) => id === floor)));
}

const no = (error: string, status: number) => Response.json({ error }, { status });
interface Uses { db?: Db; limit?: Limit; /** The place is one of ours (isKnown). */ known: (place: string) => Promise<boolean>; /** The model lets it up (judge.ts). */ fine: (text: string) => Promise<boolean> }

export async function notes(req: Request, { db, limit, known, fine }: Uses, now = Date.now()): Promise<Response> {
  if (!db) return no("Notes are not set up.", 503);
  const run = async <T>(sql: string, ...v: string[]) => ((await db.batch([db.prepare(MAKE).bind(), db.prepare(sql).bind(...v)])) as { results: T[] }[])[1].results;
  try {
    if (req.method === "GET") {
      let list = lists.get(db);
      if (!list || now - list.at >= FRESH) lists.set(db, (list = { at: now, notes: await run<Note>(READ) }));
      return Response.json(list.notes, { headers: { "Cache-Control": "no-cache" } });
    }
    if (!["POST", "DELETE", "PATCH"].includes(req.method)) return no("not found", 404);
    if (req.headers.get("Origin") !== new URL(req.url).origin) return no("Notes only work from this site.", 403);
    // the address is only counted, never kept
    if (limit && !(await limit.limit({ key: req.headers.get("CF-Connecting-IP") ?? "" })).success) return no("Too many notes. Try again in a minute.", 429);
    const sent = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (req.method === "POST") {
      const m = readSent(sent);
      if (!m || !(await known(m.place))) return no("Not a note.", 400);
      const state = (await fine(m.text)) ? "shown" : "held", day = campusIso(new Date(now)).slice(0, 10);
      await run("INSERT OR IGNORE INTO notes (id, place, text, day, state) VALUES (?, ?, ?, ?, ?)", m.id, m.place, m.text, day, state);
      lists.delete(db);
      // sent twice, it is the first one that counts
      return Response.json((await run<Note & { state: string }>("SELECT n, place, text, day, state FROM notes WHERE id = ?", m.id))[0]);
    }
    if (req.method === "DELETE") {
      if (typeof sent?.id !== "string") return no("Not a note.", 400);
      await run("DELETE FROM notes WHERE id = ?", sent.id);
    } else {
      if (!Number.isSafeInteger(sent?.n)) return no("Not a note.", 400);
      await run("UPDATE notes SET state = 'reported' WHERE n = ? AND state = 'shown'", String(sent!.n)); // one the owner kept stays
    }
    lists.delete(db);
    return Response.json({ ok: true });
  } catch {
    return no("Notes could not be reached.", 502);
  }
}
