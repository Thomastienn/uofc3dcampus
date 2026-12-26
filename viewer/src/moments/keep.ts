// /api/moments in the Worker (booking/worker.ts): GET what people left at places, counted; POST one, DELETE it again. In the D1 database of the
// reports (report/receive.ts). A row holds the place, the phrase, the day and an id only the phone that sent it knows: no person, address or hour.
import { campusIso } from "../campus/facts/hours/hours.ts";
import type { ShareIndex } from "../pages/share.ts";
import type { Db, Limit } from "../report/receive.ts";
import { readSent, type Row } from "./list.ts";

const MAKE = "CREATE TABLE IF NOT EXISTS moments (id TEXT PRIMARY KEY, place TEXT, what TEXT, day TEXT)";
/** The latest first, by the order they came in. shortcut: reads the whole table, fine to about 100,000 moments (5 million rows a day are free); keep a table of counts past that. */
const READ = "SELECT place, what, COUNT(*) AS n, MAX(day) AS day FROM moments GROUP BY place, what ORDER BY MAX(rowid) DESC LIMIT 1000";
/** ms a list is given out again before the table is read anew. */
const FRESH = 60_000;
const lists = new WeakMap<Db, { at: number; rows: Row[] }>();

/** Whether a place's text (find.ts keyOf) is all ours: a building's id, or the name of a place or room we know, with whole metres and one of our
 *  floors. Else anyone could have the site keep and give out words of their own. */
export function isKnown(place: string, { buildings, things }: Pick<ShareIndex, "buildings" | "things">): boolean {
  if (Object.hasOwn(buildings, place)) return true;
  const spot = / @-?\d{1,5},-?\d{1,5}(?:,([^,]+))?$/.exec(place), floor = spot?.[1];
  return Object.hasOwn(things, place.slice(0, spot?.index).toLowerCase()) && (!floor || Object.values(buildings).some((b) => b.floors.some(([, id]) => id === floor)));
}

const no = (error: string, status: number) => Response.json({ error }, { status });

/** known: isKnown by the site's own index. */
export async function moments(req: Request, { db, limit, known }: { db?: Db; limit?: Limit; known: (place: string) => Promise<boolean> }, now = Date.now()): Promise<Response> {
  if (!db) return no("Moments are not set up.", 503);
  try {
    if (req.method === "GET") {
      let list = lists.get(db);
      if (!list || now - list.at >= FRESH) {
        const [, read] = (await db.batch([db.prepare(MAKE).bind(), db.prepare(READ).bind()])) as { results: Row[] }[];
        lists.set(db, (list = { at: now, rows: read.results }));
      }
      return Response.json(list.rows, { headers: { "Cache-Control": "no-cache" } });
    }
    if (req.method !== "POST" && req.method !== "DELETE") return no("not found", 404);
    if (req.headers.get("Origin") !== new URL(req.url).origin) return no("Moments only work from this site.", 403);
    // the address is only counted, never kept
    if (limit && !(await limit.limit({ key: req.headers.get("CF-Connecting-IP") ?? "" })).success) return no("Too many moments. Try again in a minute.", 429);
    const m = readSent((await req.json().catch(() => null)) as Record<string, unknown> | null), adds = req.method === "POST";
    if (!m || (adds && !(await known(m.place)))) return no("Not a moment.", 400); // one at a place renamed since can still be taken back
    await db.batch([
      db.prepare(MAKE).bind(),
      adds ? db.prepare("INSERT OR IGNORE INTO moments VALUES (?, ?, ?, ?)").bind(m.id, m.place, m.what, campusIso(new Date(now)).slice(0, 10))
        : db.prepare("DELETE FROM moments WHERE id = ?").bind(m.id),
    ]);
    lists.delete(db);
    return Response.json({ ok: true });
  } catch {
    return no("Moments could not be reached.", 502);
  }
}
