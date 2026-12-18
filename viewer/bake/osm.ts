// Offline: data/osm_all.json (scripts/osm_all.py) -> data/osm/elements.json, what the OpenStreetMap layer shows: the elements
// on and around the grounds with every tag, in world metres (src/osm/elements.ts). Run: node bake/osm.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { campusElements, type OsmAll } from "../src/osm/elements.ts";

const DATA = new URL("../../data/", import.meta.url).pathname;
const all: OsmAll = JSON.parse(readFileSync(DATA + "osm_all.json", "utf8"));
const file = campusElements(all);
mkdirSync(DATA + "osm", { recursive: true });
writeFileSync(DATA + "osm/elements.json", JSON.stringify(file));
console.log(`osm: ${file.elements.length} of ${all.elements.length} elements on and around the grounds`);
