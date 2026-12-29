// After vite build: writes the plain pages (src/pages/), robots.txt, sitemap.xml, llms.txt and what shared links say (share.json, share/, with a file per kind of card and subject) to dist/, from the files in data/.

import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { worldToLatLon } from "../src/campus/model.ts";
import { buildingPage, buildingsPage, type Building } from "../src/pages/building.ts";
import { llms, robots, sitemap } from "../src/pages/crawl.ts";
import { datesPage } from "../src/pages/dates.ts";
import { FONTS, html } from "../src/pages/page.ts";
import { names } from "../src/pages/packs.ts";
import { parkingPage } from "../src/pages/parking.ts";
import { foodPage, studyPage } from "../src/pages/places.ts";
import { saysFiles } from "../src/pages/panelCards.ts";
import { cardsOf, pictured, shareIndex } from "../src/pages/share.ts";

const VIEWER = new URL("..", import.meta.url).pathname, DIST = VIEWER + "dist/";
const read = (f: string) => JSON.parse(readFileSync(`${VIEWER}../data/${f}`, "utf8"));

type Plan = { floors: { id: string; spaces: { kind: string; label: string | null }[] }[] };
const layout = read("layout.json").buildings;
const buildings: Building[] = read("campus.json").buildings.map((b: { id: string; names: string[]; file: string; floors: Building["floors"] }) => ({
  id: b.id, name: b.names[0] ?? b.id, floors: b.floors, at: layout[b.id]?.status === "placed" ? worldToLatLon(...(layout[b.id].center as [number, number])) : undefined,
  rooms: Object.fromEntries((read(b.file) as Plan).floors.map((f) => [f.id, f.spaces.flatMap((s) => (s.kind === "room" && s.label ? [s.label] : []))])),
}));
const facts = read("building_info.json"), places = read("places.json"), rooms = read("room_facts.json");
const parking = read("parking.json");
const pages = [
  buildingsPage(buildings, facts), foodPage(places, buildings), studyPage(places, buildings), parkingPage(parking, read("amenities.json")), datesPage(read("academic_dates.json")),
  ...buildings.map((b) => buildingPage(b, facts, rooms, places, buildings)),
];

for (const p of pages) {
  mkdirSync(DIST + p.path, { recursive: true });
  writeFileSync(`${DIST}${p.path}index.html`, html(p));
}
writeFileSync(DIST + "robots.txt", robots);
writeFileSync(DIST + "sitemap.xml", sitemap(pages));
writeFileSync(DIST + "llms.txt", llms(pages));
const index = shareIndex(buildings, rooms.rooms, places.places, parking.lots, pictured(read("campus.json").buildings, read("models.json").models), read("cards/walks.json"));
if (!process.env.CARDS) { // only some are drawn then (bake/cards.ts)
  const packs = new Map<string, Set<string>>(), pack = (f: string) => packs.get(f) ?? packs.set(f, new Set(existsSync(`${VIEWER}../data/cards/${f}.bin`) ? names(readFileSync(`${VIEWER}../data/cards/${f}.bin`)) : [])).get(f)!;
  const missing = cardsOf(index).filter((c) => !pack(c.replace(/\/[^/]*$/, "")).has(c.replace(/^.*\//, "")));
  if (missing.length) throw new Error(`${missing.length} pictures shared links name are not in data/cards: ${missing.slice(0, 5).join(", ")}`);
}
writeFileSync(DIST + "share.json", JSON.stringify(index));
cpSync(VIEWER + "share", DIST + "share", { recursive: true });
mkdirSync(DIST + "share/courses", { recursive: true });
for (const [f, says] of Object.entries(saysFiles(read("courses.json").courses, read("programs.json").programs, read("student_awards.json").awards))) writeFileSync(`${DIST}share/${f}.json`, JSON.stringify(says));
mkdirSync(DIST + "fonts", { recursive: true });
for (const [weight, f] of Object.entries(FONTS)) copyFileSync(`${VIEWER}node_modules/@astryxdesign/theme-neutral/fonts/figtree-latin-${weight}-normal.woff2`, DIST + f);
for (const f of ["og.jpg", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable.png"]) copyFileSync(VIEWER + f, DIST + f); // under names that last: vite's have a hash
console.log(`pages: ${pages.length}`);
