import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { page } from "../booking/worker.ts";
import { cardQuery, LISTS } from "../camera/cardLink.ts";
import type { Building } from "./building.ts";
import { panelCard, saysFile, saysFiles, start } from "./panelCards.ts";
import { dress, shareCard, shareIndex } from "./share.ts";

const at = (f: string) => new URL(`../../${f}`, import.meta.url);
const read = (f: string) => JSON.parse(readFileSync(at(`../data/${f}`), "utf8"));
const courses = read("courses.json").courses, programs = read("programs.json").programs, awards = read("student_awards.json").awards;
const files = saysFiles(courses, programs, awards);
const ms = { id: "MS", name: "Mathematical Sciences", floors: [{ level: "02", id: "MS/F02" }], rooms: { "MS/F02": ["205"] } } as unknown as Building;
const index = shareIndex([ms], {}, [], [], [], {});
/** As the Worker does it: only the file the link names. */
const app = readFileSync(at("index.html"), "utf8"), asked: string[] = [];
const assets = { fetch: async (r: Request | URL) => {
  const { pathname } = new URL(r instanceof URL ? r : r.url), file = /^\/share\/(.+)\.json$/.exec(pathname)?.[1];
  if (file) asked.push(file);
  return pathname === "/share.json" ? Response.json(index) : file ? (Object.hasOwn(files, file) ? Response.json(files[file]) : new Response("no", { status: 404 })) : new Response(app, { headers: { "Content-Type": "text/html" } });
} };
const og = async (q: string) => {
  const html = await (await page(new Request(`https://uofcmap.com/${q}`), assets)).text();
  const get = (k: string) => new RegExp(`og:${k}" content="([^"]*)"`).exec(html)![1];
  return { html, title: get("title"), say: get("description"), image: get("image") };
};
const own = /og:title" content="([^"]*)"/.exec(app)![1], esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

test("a course, however its code is typed, says its title and how its description starts", async () => {
  const c = courses.find((c: { code: string }) => c.code === "CPSC331");
  for (const q of ["?course=CPSC+331", "?course=cpsc%20331"]) {
    const card = await og(q);
    assert.equal(card.title, esc(`CPSC 331: ${c.title}`));
    assert.ok(card.say.startsWith(esc(c.description.slice(0, 40))) && card.image.endsWith("/og.jpg"), card.say);
  }
  assert.deepEqual([...new Set(asked)], ["courses/CPSC"], "no other subject's file is read");
});

test("a description is cut at a word, and at its first paragraph", () => {
  assert.equal(start("Sorting and searching.\n\nPrerequisite(s): one."), "Sorting and searching.");
  assert.equal(start("Topics in art"), "Topics in art.");
  assert.equal(start(""), "");
  const cut = start("abcd, ".repeat(60));
  assert.ok(cut.endsWith("abcd…") && cut.length <= 151, cut);
  for (const f of Object.values(files)) for (const [id, s] of Object.entries(f)) assert.ok(s.name && s.say && s.say.length <= 151 && !s.say.includes(".."), `${id}: ${s.say}`);
});

test("a degree says its kind and the plan the link has, if it is one of its own; an award its value", async () => {
  const p = programs.find((p: { plans: unknown[] }) => p.plans.length > 1), plan = p.plans[1].name, a = awards.find((a: { value: string }) => a.value === "$500");
  const degree = await og(cardQuery({ card: "degree", id: p.code, plan }));
  assert.equal(degree.title, esc(p.name));
  assert.ok(degree.say.includes(esc(`Plan: ${plan}.`)));
  assert.ok(!(await og(cardQuery({ card: "degree", id: p.code, plan: "Free money" }))).say.includes("Plan"));
  const award = await og(cardQuery({ card: "award", id: a.id }));
  assert.deepEqual([award.title, award.say.startsWith("Student award. Value: $500. ")], [esc(a.name), true]);
});

test("every list has a name and a line, and what is searched for in it is not shown", () => {
  for (const id of LISTS) {
    const card = shareCard(cardQuery({ card: "list", id, q: "Free money" }), index)!;
    assert.ok(card.name && card.say.endsWith(".") && !JSON.stringify(card).includes("Free"), id);
  }
});

test("an event, a person and a search are never named: their words are the link's", async () => {
  for (const q of ["?event=Free+money&at=1767200000000", "?person=profiles.ucalgary.ca%2Ffree-money", "?find=free+money"]) {
    const { title, say } = await og(q);
    assert.ok(title !== own && !/free|money/i.test(title + say), `${title} ${say}`);
  }
});

test("how far you can walk names the place and shows it; one we do not know shows nothing", () => {
  assert.deepEqual(shareCard("?reach=MS+205", index), { name: "How far you can walk from MS 205", say: "Everywhere you can get to within some minutes on foot.", pic: "MS", card: "MS/F02/205" });
  assert.equal(shareCard("?reach=Free+money", index), null);
});

test("an id we do not know, or one with HTML, leaves the site's own card", async () => {
  for (const q of ["?course=CPSC+9999", "?course=XXXX+1", "?course=..%2Fdegrees+1", "?course=constructor", "?degree=constructor", "?award=__proto__", "?award=%22%3E%3Cscript%3E", '?degree="><script>', "?list=nope", "?event=No+time"])
    assert.equal((await og(q)).html, app, q);
  assert.equal(saysFile({ card: "course", id: "../X 1" }), null);
  const html = dress(app, '?award=x&y="><script>alert', panelCard({ card: "award", id: "x" }, { x: { name: '"><script>alert', say: "A." } })!);
  assert.ok(!html.includes("<script>alert") && html.includes("&quot;&gt;&lt;script&gt;alert"));
});
