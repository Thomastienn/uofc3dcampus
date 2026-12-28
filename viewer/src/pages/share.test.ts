import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { cardPicture, page } from "../booking/worker.ts";
import { placeQuery } from "../camera/link.ts";
import type { Place } from "../map/places/places.ts";
import type { Building } from "./building.ts";
import { floorSvg, mapSvg, plan } from "./draw.ts";
import { pack } from "./packs.ts";
import { dress, pictured, shareCard, shareIndex } from "./share.ts";

const at = (f: string) => new URL(`../../${f}`, import.meta.url);
const read = (f: string) => JSON.parse(readFileSync(at(`../data/${f}`), "utf8"));
const campus = read("campus.json").buildings;
const buildings: Building[] = campus.map((b: { id: string; names: string[]; floors: Building["floors"] }) =>
  ({ id: b.id, name: b.names[0], floors: b.floors, rooms: b.id === "MS" ? { "MS/F02": ["205", "208"] } : b.id === "ICT" ? { "ICT/F01": ["102"] } : b.id === "MH" ? { "MH/F02": ["1"] } : b.id === "TFDL" ? { "TFDL/F01": ["1"] } : {} }));
const pics = pictured(campus, [{ code: "AU", name: "Aurora Hall" }, { code: "ART_SPIRE", name: "Spire (the Paperclip)" }, { code: "BR_ES_MS", name: "Link" }, { code: "STR_SIGNS" }]);
const index = shareIndex(buildings, { "MS 205": { type: "CLAS", cap: 40 } }, read("places.json").places, read("parking.json").lots, pics, { ICT: { MS: 2 }, Lot_10: { MS: 7 } });
const card = (q: string) => shareCard(q, index);
/** Cafés and a lot as they were in December 2026: those come and go, and rates change. */
const cafe = (name: string, floorId: string, x: number, z: number) => ({ id: floorId, name, kind: "cafe", b: floorId.split("/")[0], floorId, room: null, x, z, precision: "building" }) as Place;
const good = cafe("Good Earth Coffeehouse", "TFDL/F01", -28.1, 40.3), places = [cafe("Tim Hortons", "MH/F02", -77.1, -38.1), good, cafe(good.name, "ICT/F01", -28.6, -239.9)];
const lot = { ...read("parking.json").lots[0], name: "Lot 10", label: null, kinds: [{ id: "flat", label: "Flat rate", detail: "Flat-rate public parking", public: "always", rate: "$10.50 a day; $6.50 a day after 5 p.m. and on weekends" }] };
const then = shareIndex(buildings, {}, places, [lot], pics, {}), cardThen = (q: string) => shareCard(q, then);

test("a room says its kind, seats and place, with its building's picture", () => {
  assert.deepEqual(card("?place=MS+205"), { name: "Room MS 205", say: "Classroom with 40 seats in Mathematical Sciences, floor 2.", pic: "MS", card: "MS/F02/205" });
  assert.deepEqual(card("?place=ms%20208"), { name: "Room MS 208", say: "In Mathematical Sciences, floor 2.", pic: "MS", card: "MS/F02/208" });
});

test("a meeting says what it asks, and nothing of who is in it", () => {
  assert.equal(card("?meet=AAAAAAAAAAAAAAAAAAAAAA&from=MS")!.name, "Let’s meet in the middle");
});

test("a building, its floor as the Share button writes it, and a route", () => {
  assert.equal(card("?b=MS")!.name, "Mathematical Sciences (MS)");
  assert.equal(card("?b=MS&floor=MS%2FF02")!.name, "Mathematical Sciences (MS), floor 2");
  assert.deepEqual([card("?b=MS")!.card, card("?b=MS&floor=2")!.card], [undefined, "MS/F02/plan"]);
  assert.deepEqual([card("?b=MS&floor=3")!.card, card("?b=MS&floor=3")!.pic], [undefined, "MS"], "a floor with no plan shows its building");
  assert.equal(card("?b=ms&floor=B1")!.name, "Mathematical Sciences (MS), floor B1");
  assert.deepEqual([card("?from=MS+205&to=ICT+102")!.name, card("?from=MS+205&to=ICT+102")!.pic], ["Walk from MS 205 to ICT 102", "ICT"]);
  // either way it is the same walk; one with more stops, or inside one building, shows where it ends
  assert.deepEqual(["?from=MS+205&to=ICT+102", "?from=ICT&to=MS+208", "?from=Lot+10&to=MS", "?from=MS+205&to=MS+208", "?from=ICT&to=MS&to=MS+205", "?from=MS&to=Aurora+Hall"].map((q) => card(q)!.card),
    ["walk/ICT/MS", "walk/ICT/MS", "walk/Lot_10/MS", "MS/F02/208", "MS/F02/205", undefined]);
  assert.match(card("?from=MS+205&to=ICT+102")!.say, /^About 2 min on foot/);
  assert.equal(card("?from=MS+205&to=Spire+(the+Paperclip)&to=Aurora+Hall")!.name, "Walk from MS 205 to Aurora Hall");
  assert.equal(card("?from=MS+205&to=ICT+102&loop")!.name, "Round trip from MS 205");
});

test("a place says where it is; a name several places have says no building", () => {
  assert.deepEqual(cardThen("?place=Tim+Hortons"), { name: "Tim Hortons", say: "Café in MacEwan Hall, floor 2.", pic: "MH", card: "MH/F02/Tim_Hortons" });
  assert.deepEqual(cardThen("?place=Good+Earth+Coffeehouse"), { name: "Good Earth Coffeehouse", say: "Café on campus." });
  const link = placeQuery({ kind: "cafe", name: "Tim Hortons", sub: "", x: -40, z: 12, floorId: "MH/F02" });
  assert.deepEqual([link.includes("%40"), cardThen(link), cardThen(`?from=MS&${link.slice(1).replace("place", "to")}`)!.name], [true, cardThen("?place=Tim+Hortons"), "Walk from Mathematical Sciences (MS) to Tim Hortons"], "a link's spot and floor are no part of the name");
  assert.equal(cardThen(placeQuery({ kind: "cafe", name: good.name, sub: "", x: good.x, z: good.z, floorId: "TFDL/F01" }))!.card, "TFDL/F01/Good_Earth_Coffeehouse", "the link's floor says which of them");
  assert.equal(cardThen("?place=Lot+10")!.card, "spots/Lot_10");
  assert.match(cardThen("?place=Lot+10")!.say, /^Parking\. Flat rate: \$10\.50 a day/);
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
  for (const s of ['og:title" content="Room MS 205"', 'og:image" content="https://uofcmap.com/card/MS/F02/205.png"', 'og:url" content="https://uofcmap.com/?place=MS+205"', 'og:description" content="Classroom with 40 seats']) assert.ok(out.includes(s), s);
  assert.ok(!res.headers.has("ETag") && out.includes('rel="canonical" href="https://uofcmap.com/"'));
  assert.equal(await get("", () => Response.json(index)), html);
});

test("the Worker serves a picture out of its pack, and the site's own for one there is none of", async () => {
  const file = pack(new Map([["204", new Uint8Array([9])], ["205", new Uint8Array([1, 2, 3])]]));
  const assets = { fetch: async (r: Request | URL) => (new URL(r instanceof URL ? r : r.url).pathname === "/cards/MS/F02.bin" ? new Response(file as BodyInit) : new Response("<!doctype html>", { headers: { "Content-Type": "text/html" } })) };
  const get = (p: string) => cardPicture(new URL(`https://uofcmap.com/card/${p}`), assets);
  const res = await get("MS/F02/205.png");
  assert.deepEqual([res.headers.get("Content-Type"), ...new Uint8Array(await res.arrayBuffer())], ["image/png", 1, 2, 3]);
  for (const p of ["MS/F02/999.png", "MS/F02/constructor.png", "XX/F01/1.png", "../share.png", "%"]) assert.deepEqual([(await get(p)).status, (await get(p)).headers.get("Location")], [302, "https://uofcmap.com/og.jpg"], p);
});

test("a picture names its room or both ends of the walk, all inside the frame, and nothing is markup", () => {
  const sq = (x: number, y: number, w: number) => [[x, y], [x + w, y], [x + w, y + w], [x, y + w], [x, y]] as [number, number][];
  const p = plan({ spaces: [{ label: "1", kind: "room", polygon: sq(0, 0, 10), centroid: [5, 5] }, { label: "2", kind: "room", polygon: sq(390, 390, 10), centroid: [395, 395] }] } as unknown as Parameters<typeof plan>[0], { mpp: 1, origin: [0, 0] });
  const inFrame = (svg: string) => [...svg.matchAll(/translate\(([-\d.]+) ([-\d.]+)\)/g)].map((m) => [+m[1], +m[2]]).every(([x, y]) => x > 0 && x < 1200 && y > 0 && y < 630);
  for (const s of p.spaces) assert.ok(inFrame(floorSvg(p, "Somewhere, floor 1", { name: `X ${s.label}`, at: s.at, room: s })));
  const walk = mapSvg({ shapes: [], codes: [] }, [[0, 0], [900, 40], [900, 700]], ["A & B", "<C>"], 9);
  for (const s of ["A &amp; B", "&lt;C&gt;", "About 9 min walk", "© OpenStreetMap contributors"]) assert.ok(walk.includes(s), s);
  assert.ok(inFrame(walk) && !walk.includes("NaN"));
});
