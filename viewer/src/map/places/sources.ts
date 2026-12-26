// What search finds besides the rooms, fetched beside the buildings: washroom notes, water and microwaves, campus places, the
// map's bus stops, stations and car parks, the walking loops, the models' names, the units in each building, what OpenStreetMap says and
// the phrases for what people need. Each file is optional.
import { loadFacts, loadOsm } from "../../campus/facts/facts.ts";
import { loadModels } from "../../campus/model.ts";
import type { Tags } from "../../campus/tags.ts";
import type { campusSearch } from "../../search.ts";
import { addCredits, type PoiRef } from "../../ui/store.ts";
import type { Marks } from "../ground/osmGround.ts";
import type { Amenities } from "./amenities.ts";
import { closedRef } from "./closedAreas.ts";
import { loopRef, type Loops } from "./loops.ts";
import { loadParking, withLots } from "./parking/parking.ts";
import { loadPlaces, placeRef, tagged } from "./places.ts";
import { searchable } from "./poi.ts";
import type { Needs } from "./query/needs.ts";

/** Resolves once every file is in or has failed: search then finds all it ever will, so the first hit of a link's place
 *  (camera/link.ts) is the one a full search gives. addPlaces: searches and tags them (campus/loadSequence.ts). */
export const loadSources = (search: ReturnType<typeof campusSearch>, tags: Tags, addPlaces: (places: PoiRef[]) => void): Promise<unknown> => Promise.all([
  // without it washrooms list with no gender, and water and microwaves are not found
  fetch("/amenities.json").then((r) => r.json()).then((a: Amenities) => (search.setAmenities(a), search.add((a.closed ?? []).map(closedRef)), tags.amenities(a), addCredits(a.credits))).catch((e) => console.warn("no amenities.json", e)),
  // without it food, shops, ATMs and services are not found
  loadPlaces().then((p) => (addPlaces(p.places.filter(tagged).map(placeRef)), search.add(p.places.filter((x) => !tagged(x)).map(placeRef)), addCredits(p.credits))).catch((e) => console.warn("no places.json", e)),
  // bake/ground.ts writes them apart from the map, which comes in long after; without it they are not found
  Promise.all([fetch("/marks.json").then((r) => r.json() as Promise<Pick<Marks, "stops" | "stations" | "lots">>), loadParking()]).then(([m, parking]) => {
    const marks = { ...m, lots: withLots(m.lots, parking) };
    search.add(searchable({ ...marks, trains: [] }, []));
    tags.marks(marks);
  }).catch((e) => console.warn("no marks.json: run npm run bake", e)),
  // the residences, public art and sports fields, by their models' names
  loadModels().then((m) =>addPlaces(searchable({ stops: [], stations: [], lots: [], trains: [] }, m.models))).catch((e) => console.warn("no models.json", e)),
  // without it the university's walking loops are not found
  fetch("/loops.json").then((r) => r.json()).then((l: Loops) => (search.add(l.loops.map(loopRef)), addCredits(l.credits))).catch((e) => console.warn("no loops.json", e)),
  loadFacts(search.setInside, addCredits),
  loadOsm(search.setOsm),
  // without it search has no guess at what someone needs when nothing here is called that: "latte"
  fetch("/needs_manual.json").then((r) => r.json()).then((f: { needs: Needs }) => search.setNeeds(f.needs)).catch((e) => console.warn("no needs_manual.json", e)),
]);
