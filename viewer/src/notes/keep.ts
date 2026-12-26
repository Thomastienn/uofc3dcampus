// /api/notes in the Worker (booking/worker.ts): GET each place's latest note, or with ?of= a card's, some at a time; POST one, DELETE one's own, PATCH to report one. In the D1 database of
// the reports (report/receive.ts), for good. A row holds the place, the words, the day and an id only the phone that sent it knows: no person, address or hour.
// Never log a note.
import { campusIso } from "../campus/facts/hours/hours.ts";
import type { ShareIndex } from "../pages/share.ts";
import type { Db, Limit } from "../report/receive.ts";
import { buildingOf, readSent, type Latest, type Note, type Page } from "./text.ts";

/** state: shown; held by the model, or reported by a reader, and unseen until the owner looks; flagged: reported too, but still up (REPORTED);
 *  kept: let through by the owner, for good; hidden by the owner. */
const MAKE = ["CREATE TABLE IF NOT EXISTS notes (n INTEGER PRIMARY KEY, id TEXT UNIQUE, place TEXT, building TEXT, text TEXT, day TEXT, state TEXT)",
  "CREATE INDEX IF NOT EXISTS notes_place ON notes (place, n)", "CREATE INDEX IF NOT EXISTS notes_building ON notes (building, n)"];
const UP = "state IN ('shown', 'flagged', 'kept')";
/** Notes that reports take down before the owner has looked at any: past it a report only flags, or one script could empty the map. */
const REPORTED = 20;
/** Each place's latest (SQLite takes the other columns from the row of MAX), for the map and the list. shortcut: reads every note, once in FRESH for each
 *  running copy of the Worker; past some 10,000 notes keep a table of the latest, as 5 million rows a day are free. */
const LATEST = `SELECT MAX(n) AS n, place, text, day, COUNT(*) AS count FROM notes WHERE ${UP} GROUP BY place ORDER BY n DESC LIMIT 300`;
const FRESH = 5 * 60_000; // ms the latest are given out again before the table is read anew: an owner's word takes this long to show on the map
const lists = new WeakMap<Db, { at: number; latest: Latest[] }>();
/** Notes in one answer for a card. */
const PAGE = 10;

/** Whether a place takes notes, by its text (text.ts placeKey): a building's id, or one of the list the build makes (takers). Else anyone could
 *  have the site keep and give out words of their own, or fill the map's list with places that are not. */
export const isKnown = (place: string, { buildings, notes }: Pick<ShareIndex, "buildings" | "notes">) => Object.hasOwn(buildings, place) || notes.includes(place);

const no = (error: string, status: number) => Response.json({ error }, { status });
interface Uses { db?: Db; limit?: Limit; /** The place is one of ours (isKnown). */ known: (place: string) => Promise<boolean>; /** The model lets it up (judge.ts). */ fine: (text: string) => Promise<boolean> }

export async function notes(req: Request, { db, limit, known, fine }: Uses, now = Date.now()): Promise<Response> {
  if (!db) return no("Notes are not set up.", 503);
  const run = async <T>(sql: string, ...v: string[]) => ((await db.batch([...MAKE.map((m) => db.prepare(m).bind()), db.prepare(sql).bind(...v)])) as { results: T[] }[]).at(-1)!.results;
  try {
    if (req.method === "GET") {
      const headers = { "Cache-Control": "no-cache" }, ask = new URL(req.url).searchParams, of = ask.get("of"), before = ask.get("before") ?? "";
      if (of !== null) {
        const older = /^\d{1,15}$/.test(before);
        const got = await run<Note>(`SELECT n, place, text, day FROM notes WHERE ${buildingOf(of) === of ? "building" : "place"} = ? AND ${UP}${older ? " AND n < ?" : ""} ORDER BY n DESC LIMIT ${PAGE + 1}`, of, ...(older ? [before] : []));
        return Response.json({ notes: got.slice(0, PAGE), more: got.length > PAGE } satisfies Page, { headers });
      }
      let list = lists.get(db);
      if (!list || now - list.at >= FRESH) lists.set(db, (list = { at: now, latest: await run<Latest>(LATEST) }));
      return Response.json(list.latest, { headers });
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
      await run("INSERT OR IGNORE INTO notes (id, place, building, text, day, state) VALUES (?, ?, ?, ?, ?, ?)", m.id, m.place, buildingOf(m.place), m.text, day, state);
      lists.delete(db);
      // sent twice, it is the first one that counts
      return Response.json((await run<Note & { state: string }>("SELECT n, place, text, day, state FROM notes WHERE id = ?", m.id))[0]);
    }
    if (req.method === "DELETE") {
      if (typeof sent?.id !== "string") return no("Not a note.", 400);
      await run("DELETE FROM notes WHERE id = ?", sent.id);
    } else {
      if (!Number.isSafeInteger(sent?.n)) return no("Not a note.", 400);
      // one the owner kept stays
      await run(`UPDATE notes SET state = CASE WHEN (SELECT COUNT(*) FROM notes WHERE state = 'reported') < ${REPORTED} THEN 'reported' ELSE 'flagged' END WHERE n = ? AND state IN ('shown', 'flagged')`, String(sent!.n));
    }
    lists.delete(db);
    return Response.json({ ok: true });
  } catch {
    return no("Notes could not be reached.", 502);
  }
}
