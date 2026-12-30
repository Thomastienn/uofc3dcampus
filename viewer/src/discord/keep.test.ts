import assert from "node:assert/strict";
import { test } from "node:test";
import { dbHere } from "../notes/dbHere.ts";
import { discords } from "./keep.ts";
import type { Added, Server } from "./text.ts";
import { inviteOf, isFor } from "./text.ts";

const NOW = Date.UTC(2026, 11, 30, 20), DAY = 864e5, HERE = "https://map.test";
interface Fake { id: string; name: string; description?: string; nsfw?: boolean; ends?: string; members?: number }
/** Discord with these invites; down: it answers nothing. */
function world(invites: Record<string, Fake>) {
  const w = { invites, down: false, asked: 0 }, db = dbHere();
  const fetcher = (async (url: string) => {
    w.asked++;
    const g = w.invites[/invites\/([^?]+)/.exec(url)![1]];
    return w.down ? new Response("", { status: 429 }) : !g ? new Response("{}", { status: 404 }) : Response.json({ guild: { id: g.id, name: g.name, description: g.description, nsfw: g.nsfw }, expires_at: g.ends ?? null, approximate_member_count: g.members ?? 5 });
  }) as unknown as typeof fetch;
  const uses = { db, fetcher, known: async (c: string) => ["CPSC 231", "PHYS 259"].includes(c), fine: async (t: string) => !t.includes("mean") };
  const post = (body: unknown, now = NOW, origin = HERE) => discords(new Request(`${HERE}/api/discords`, { method: "POST", headers: { Origin: origin }, body: JSON.stringify(body) }), uses, now);
  return {
    w, post, uses,
    add: async (code: string, course = "CPSC 231", now = NOW) => (await (await post({ course, term: "2271", link: `https://discord.gg/${code}` }, now)).json()) as Added & { error?: string },
    names: async (course = "CPSC 231", term = "2271", now = NOW) => ((await (await discords(new Request(`${HERE}/api/discords?course=${encodeURIComponent(course)}&term=${term}`), uses, now)).json()) as Server[]).map((s) => s.name),
    owner: (n: number, state: string) => db.batch([db.prepare("UPDATE discords SET state = ? WHERE n = ?").bind(state, String(n))]),
  };
}

test("an invite is read from Discord's own links only", () => {
  for (const l of ["discord.gg/aB-1", " https://discord.gg/aB-1 ", "https://discord.com/invite/aB-1?event=2", "http://www.discordapp.com/invite/aB-1/"]) assert.equal(inviteOf(l), "aB-1", l);
  for (const l of ["", "aB-1", "https://discord.gg.evil.com/aB-1", "https://evil.com/discord.gg/aB-1", "discord.gg/a/../b", "https://discord.com/channels/1/2", "javascript:discord.gg/aB"]) assert.equal(inviteOf(l), null, l);
});

test("a server is for a course when it names it, as students write it", () => {
  for (const [s, c] of [["CPSC231 W27", "CPSC 231"], ["cpsc 231/233", "CPSC 231"], ["bio 211", "BIOL 211"], ["Stats 217", "STAT 217"], ["Physics Lounge, a hub for PHYS 223 and PHYS 259", "PHYS 259"]]) assert.ok(isFor(s, c), s);
  for (const [s, c] of [["Free Nitro", "CPSC 231"], ["ECON 201", "CHEM 201"], ["CPSC 2310", "CPSC 231"], ["CPSC", "CPSC 231"]]) assert.ok(!isFor(s, c), s);
});

test("a class's server shows at once, for its course and term, the biggest first, and only once", async () => {
  const t = world({ aa: { id: "1", name: "CPSC 231 L01" }, bb: { id: "2", name: "CPSC 231 all", members: 90 }, a2: { id: "1", name: "CPSC 231 L01" } });
  assert.deepEqual(await t.add("aa"), { server: { n: 1, code: "aa", name: "CPSC 231 L01", members: 5, day: "2026-12-30" }, held: false });
  await t.add("bb"), await t.add("a2");
  assert.deepEqual(await t.names(), ["CPSC 231 all", "CPSC 231 L01"]);
  assert.deepEqual(await t.names("CPSC 231", "2267"), []);
  assert.deepEqual(await t.names("PHYS 259"), []);
});

test("a server that does not name the course, or has a bad name, waits for the owner", async () => {
  const t = world({ aa: { id: "1", name: "Free Nitro" }, bb: { id: "2", name: "mean CPSC 231" } });
  assert.equal((await t.add("aa")).held, true);
  assert.equal((await t.add("bb")).held, true);
  assert.deepEqual(await t.names(), []);
  await t.owner(1, "kept");
  await t.post({ n: 1 });
  assert.deepEqual(await t.names(), ["Free Nitro"], "a report does not take down what the owner kept");
});

test("a reported server is gone, also when it is added again", async () => {
  const t = world({ aa: { id: "1", name: "CPSC 231" } }), { server } = await t.add("aa");
  await t.post({ n: server.n });
  assert.deepEqual(await t.names(), []);
  assert.equal((await t.add("aa")).held, true);
  assert.deepEqual(await t.names(), []);
});

test("an invite is asked about again after half a day: gone, renamed, or no answer", async () => {
  const t = world({ aa: { id: "1", name: "CPSC 231" }, bb: { id: "2", name: "CPSC 231 b" } });
  await t.add("aa"), await t.add("bb");
  const asked = t.w.asked;
  await t.names();
  assert.equal(t.w.asked, asked, "a fresh one is not asked about");
  t.w.down = true;
  assert.equal((await t.names("CPSC 231", "2271", NOW + DAY)).length, 2, "Discord being down hides nothing");
  t.w.down = false;
  t.w.invites = { bb: { id: "2", name: "mean" } };
  assert.deepEqual(await t.names("CPSC 231", "2271", NOW + 2 * DAY), []);
  t.w.invites = { new: { id: "1", name: "CPSC 231" } };
  assert.equal((await t.add("new", "CPSC 231", NOW + 3 * DAY)).held, false, "back with a new invite");
  assert.deepEqual(await t.names("CPSC 231", "2271", NOW + 3 * DAY), ["CPSC 231"]);
});

test("refused, with why: no invite, unknown, one that expires, adults only, no such course, another site, Discord down", async () => {
  const t = world({ aa: { id: "1", name: "CPSC 231" }, ends: { id: "1", name: "CPSC 231", ends: "2027-01-06T00:00:00Z" }, xx: { id: "3", name: "CPSC 231", nsfw: true } });
  assert.match((await t.add("nope")).error!, /does not know/);
  assert.match((await t.add("ends")).error!, /never expire/);
  assert.match((await t.add("xx")).error!, /adults/);
  assert.match((await t.add("aa", "CPSC 999")).error!, /course/);
  assert.equal((await t.post({ course: "CPSC 231", term: "2271", link: "https://evil.com" })).status, 400);
  assert.equal((await t.post({ course: "CPSC 231", term: "2271", link: "discord.gg/aa" }, NOW, "https://else.test")).status, 403);
  assert.equal((await t.post(null)).status, 400);
  t.w.down = true;
  assert.match((await t.add("aa")).error!, /did not answer/);
  assert.deepEqual(await t.names(), []);
});
