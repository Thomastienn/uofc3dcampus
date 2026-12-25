import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { page } from "../booking/worker.ts";
import { placeQuery } from "../camera/link.ts";
import type { Building } from "./building.ts";
import { dress, pictured, shareCard, shareIndex } from "./share.ts";

const at = (f: string) => new URL(`../../${f}`, import.meta.url);
const read = (f: string) => JSON.parse(readFileSync(at(`../data/${f}`), "utf8"));
const campus = read("campus.json").buildings;
const buildings: Building[] = campus.map((b: { id: string; names: string[]; floors: Building["floors"] }) =>
  ({ id: b.id, name: b.names[0], floors: b.floors, rooms: b.id === "MS" ? { "MS/F02": ["205", "208"] } : b.id === "ICT" ? { "ICT/F01": ["102"] } : {} }));
const pics = pictured(campus, [{ code: "AU", name: "Aurora Hall" }, { code: "ART_SPIRE", name: "Spire (the Paperclip)" }, { code: "BR_ES_MS", name: "Link" }, { code: "STR_SIGNS" }]);
const index = shareIndex(buildings, { "MS 205": { type: "CLAS", cap: 40 } }, read("places.json").places, read("parking.json").lots, pics);
const card = (q: string) => shareCard(q, index);

test("a room says its kind, seats and place, with its building's picture", () => {
  assert.deepEqual(card("?place=MS+205"), { name: "Room MS 205", say: "Classroom with 40 seats in Mathematical Sciences, floor 2.", pic: "MS" });
  assert.deepEqual(card("?place=ms%20208"), { name: "Room MS 208", say: "In Mathematical Sciences.", pic: "MS" });
});

test("a meeting asks where the friend is, and says the place once there is one; never the link's own words", () => {
  assert.equal(card("?meet=food&id=x&from=MS")!.name, "Where are you?");
  assert.equal(card("?meet=food&from=MS&from=ICT&pick=Aurora+Hall+%4010,-5,MS%2FF01")!.name, "Meet at Aurora Hall");
  assert.equal(card("?meet=food&from=MS&pick=Send+me+money+%4010,-5")!.name, "Where are you?");
});

test("a building, its floor as the Share button writes it, and a route", () => {
  assert.equal(card("?b=MS")!.name, "Mathematical Sciences (MS)");
  assert.equal(card("?b=MS&floor=MS%2FF02")!.name, "Mathematical Sciences (MS), floor 2");
  assert.equal(card("?b=ms&floor=B1")!.name, "Mathematical Sciences (MS), floor B1");
  assert.deepEqual([card("?from=MS+205&to=ICT+102")!.name, card("?from=MS+205&to=ICT+102")!.pic], ["Walk from MS 205 to ICT 102", "ICT"]);
  assert.equal(card("?from=MS+205&to=Spire+(the+Paperclip)&to=Aurora+Hall")!.name, "Walk from MS 205 to Aurora Hall");
  assert.equal(card("?from=MS+205&to=ICT+102&loop")!.name, "Round trip from MS 205");
});

test("a place says where it is; a name several places have says no building", () => {
  assert.deepEqual(card("?place=Tim+Hortons"), { name: "Tim Hortons", say: "Café in MacEwan Hall, floor 2.", pic: "MH" });
  assert.deepEqual(card("?place=Good+Earth+Coffeehouse"), { name: "Good Earth Coffeehouse", say: "Café on campus." });
  const link = placeQuery({ kind: "cafe", name: "Tim Hortons", sub: "", x: -40, z: 12, floorId: "MH/F02" });
  assert.deepEqual([link.includes("%40"), card(link), card(`?from=MS+205&${link.slice(1).replace("place", "to")}`)!.name], [true, card("?place=Tim+Hortons"), "Walk from MS 205 to Tim Hortons"], "a link's spot and floor are no part of the name");
  assert.match(card("?place=Lot+10")!.say, /^Parking\. Flat rate: \$10\.50 a day/);
  for (const [k, t] of Object.entries(index.things)) assert.ok(t.say.length <= 200 && !t.say.includes(".."), `${k}: ${t.say}`);
});

test("words nobody here wrote never reach the card", () => {
  for (const q of ["", "?place=Free+money+at+evil.example", "?place=XX+100", "?place=MS+9999", "?b=constructor", "?place=__proto__", "?from=MS+205&to=nowhere", "?quality=low"]) assert.equal(card(q), null, q);
  const h = dress('<meta property="og:url" content="x" />', '?b=MS&x="><script>', card("?b=MS")!);
  assert.ok(!h.includes("<script>"));
});

test("every picture a card or page names is there", () => {
  for (const p of pics) assert.ok(existsSync(at(`share/${p.code}.jpg`)), `share/${p.code}.jpg: run node scripts/share-pics.ts ${p.code}`);
});

test("the Worker puts the link's card in the app's page, and serves the page as it is when it cannot", async () => {
  const html = readFileSync(at("index.html"), "utf8");
  const assets = (share: () => Response) => ({ fetch: async (r: Request | URL) => (new URL(r instanceof URL ? r : r.url).pathname === "/share.json" ? share() : new Response(html, { headers: { "Content-Type": "text/html", ETag: '"a"' } })) });
  const get = async (q: string, share: () => Response) => (await page(new Request("https://uofcmap.com/" + q), assets(share))).text();
  assert.equal(await get("?b=MS", () => new Response("no", { status: 500 })), html);
  const res = await page(new Request("https://uofcmap.com/?place=MS+205"), assets(() => Response.json(index))), out = await res.text();
  for (const s of ['og:title" content="Room MS 205"', 'og:image" content="https://uofcmap.com/share/MS.jpg"', 'og:url" content="https://uofcmap.com/?place=MS+205"', 'og:description" content="Classroom with 40 seats']) assert.ok(out.includes(s), s);
  assert.ok(!res.headers.has("ETag") && out.includes('rel="canonical" href="https://uofcmap.com/"'));
  assert.equal(await get("", () => Response.json(index)), html);
});
