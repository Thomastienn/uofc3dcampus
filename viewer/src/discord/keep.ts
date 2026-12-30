// /api/discords in the Worker (booking/worker.ts): GET a course's Discord servers in a term, POST one, or the number of one to report it. In the D1 database of the
// reports (report/receive.ts). A row holds what Discord's public invite page says of the server and the day: nothing of who added it or who made the invite.
import { campusIso } from "../campus/facts/hours/hours.ts";
import { admit, no, type Db, type Limit } from "../report/receive.ts";
import { inviteOf, isFor, type Added, type Server } from "./text.ts";

/** state: shown; held by a check, or reported by a reader, and unseen until the owner looks; flagged: reported too, but still up (REPORTED);
 *  kept: let through by the owner; hidden by the owner; gone: its invite stopped working. */
const MAKE = "CREATE TABLE IF NOT EXISTS discords (n INTEGER PRIMARY KEY, course TEXT, term TEXT, guild TEXT, code TEXT, name TEXT, members INTEGER, day TEXT, seen INTEGER, state TEXT, UNIQUE (course, term, guild))";
const UP = "state IN ('shown', 'flagged', 'kept')";
/** Servers that reports take down before the owner has looked at any: past it a report only flags, or one script could empty every card. */
const REPORTED = 20;
/** ms an answer of Discord's is good for, and the wait after it gave none. */
const FRESH = 12 * 3600e3, RETRY = 3600e3;
/** Invites asked about again for one card. */
const AGAIN = 5;

type Row = Server & { guild: string; state: string; seen: number };
interface Invite { guild: string; name: string; says: string; members: number; ends: string | null; adult: boolean }

/** What Discord says of an invite, without an account; "gone" when there is none such, null when it did not answer. */
async function ask(code: string, fetcher: typeof fetch): Promise<Invite | "gone" | null> {
  try {
    const r = await fetcher(`https://discord.com/api/v10/invites/${code}?with_counts=true`, { headers: { "User-Agent": "campus-map-invite-reader/1.0" }, signal: AbortSignal.timeout(4e3) });
    if (r.status === 404) return "gone";
    if (!r.ok) return null;
    const d = (await r.json()) as { guild?: { id: string; name: string; description?: string | null; nsfw?: boolean }; approximate_member_count?: number; expires_at?: string | null };
    // an invite to a group chat or a friend has no server
    return d.guild ? { guild: d.guild.id, name: d.guild.name, says: `${d.guild.name} ${d.guild.description ?? ""}`, members: d.approximate_member_count ?? 0, ends: d.expires_at ?? null, adult: !!d.guild.nsfw } : "gone";
  } catch {
    return null;
  }
}

interface Uses { db?: Db; limit?: Limit; /** The course is one of ours. */ known: (course: string) => Promise<boolean>; /** The model lets a name up (notes/judge.ts). */ fine: (text: string) => Promise<boolean>; fetcher?: typeof fetch }

export async function discords(req: Request, { db, limit, known, fine, fetcher = fetch }: Uses, now = Date.now()): Promise<Response> {
  if (!db) return no("Class servers are not set up.", 503);
  const run = async <T>(sql: string, ...v: (string | number)[]) => ((await db.batch([db.prepare(MAKE).bind(), db.prepare(sql).bind(...v.map(String))])) as { results: T[] }[]).at(-1)!.results;
  const verdict = async (d: Invite, course: string) => (isFor(d.says, course) && (await fine(d.name)) ? "shown" : "held");
  try {
    if (req.method === "GET") {
      const q = new URL(req.url).searchParams, at = [q.get("course") ?? "", q.get("term") ?? ""];
      const list = () => run<Row>(`SELECT * FROM discords WHERE course = ? AND term = ? AND ${UP} ORDER BY members DESC LIMIT 20`, ...at);
      let rows = await list();
      const old = rows.filter((r) => now - r.seen > FRESH).slice(0, AGAIN);
      await Promise.all(old.map(async (r) => {
        const d = await ask(r.code, fetcher);
        if (!d) return run("UPDATE discords SET seen = ? WHERE n = ?", now - FRESH + RETRY, r.n);
        if (d === "gone" || d.guild !== r.guild) return run("UPDATE discords SET state = 'gone' WHERE n = ?", r.n);
        // renamed since: the new name is checked like a new server's
        return run("UPDATE discords SET name = ?, members = ?, seen = ?, state = ? WHERE n = ?", d.name, d.members, now, d.name === r.name ? r.state : await verdict(d, at[0]), r.n);
      }));
      if (old.length) rows = await list();
      return Response.json(rows.map(bare), { headers: { "Cache-Control": "no-cache" } });
    }
    const refused = await admit(req, db, limit, "discord ");
    if (refused instanceof Response) return refused;
    const sent = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (Number.isSafeInteger(sent?.n)) {
      // one the owner kept stays
      await run(`UPDATE discords SET state = CASE WHEN (SELECT COUNT(*) FROM discords WHERE state = 'reported') < ${REPORTED} THEN 'reported' ELSE 'flagged' END WHERE n = ? AND state IN ('shown', 'flagged')`, sent!.n as number);
      return Response.json({ ok: true });
    }
    const { course, term, link } = sent ?? {}, code = typeof link === "string" ? inviteOf(link) : null;
    if (!code) return no("Paste a Discord invite, such as discord.gg/abc123.", 400);
    if (typeof course !== "string" || typeof term !== "string" || !/^\d{4}$/.test(term) || !(await known(course))) return no("Not a course.", 400);
    const d = await ask(code, fetcher);
    if (!d) return no("Discord did not answer. Try again in a minute.", 502);
    if (d === "gone") return no("Discord does not know this invite. It may have expired.", 400);
    if (d.ends) return no("This invite expires. In Discord, edit the invite link, set it to never expire, and paste the new one.", 400);
    if (d.adult) return no("Discord marks this server as adults only.", 400);
    // a server that is there keeps the owner's or a reader's word on it, unless its invite had stopped or its name is new
    const [row] = await run<Row>(`INSERT INTO discords (course, term, guild, code, name, members, day, seen, state) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (course, term, guild) DO UPDATE SET code = excluded.code, name = excluded.name, members = excluded.members, seen = excluded.seen,
      state = CASE WHEN state = 'gone' OR (${UP} AND name <> excluded.name) THEN excluded.state ELSE state END RETURNING *`,
      course, term, d.guild, code, d.name, d.members, campusIso(new Date(now)).slice(0, 10), now, await verdict(d, course));
    return Response.json({ server: bare(row), held: !["shown", "flagged", "kept"].includes(row.state) } satisfies Added);
  } catch {
    return no("Class servers could not be reached.", 502);
  }
}

const bare = ({ n, code, name, members, day }: Row): Server => ({ n, code, name, members, day });
