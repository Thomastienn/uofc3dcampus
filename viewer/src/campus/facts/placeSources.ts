// The sources behind a place's or room's card, for Sources.tsx: what each was read for, when, and whether it states a fact,
// we guessed from it, or it does not say. Only what the card shows gets a row. A listed car park has its own (map/places/parking/parking.ts
// lotSources). Pure.
import { itemsIn, roomAt, type Bookable } from "../../booking/bookable.ts";
import type { Credit } from "../../map/places/amenities.ts";
import type { PoiRef, RoomRef, Spot } from "../../ui/store.ts";
import { liveRow, type Live } from "../../libraryhours/place.ts";
import type { Dining } from "./hours/dining.ts";
import type { Facts } from "./facts.ts";
import { capacity, typeLabel, type RoomFacts } from "./roomFacts.ts";
import { pageRead, readOn, type FactSource } from "./sources.ts";

/** Sources no data file credits. */
export const PLANS: Credit = { what: "Floor plans", source: "University of Calgary", url: "https://ucalgary-gs.maps.arcgis.com" };
export const OSM: Credit = { what: "Buildings, roads, paths, bus stops and parking", source: "© OpenStreetMap contributors (ODbL)", url: "https://www.openstreetmap.org/copyright" };

/** What the credit of the event centre's chart is for (scripts/fetch_event_rooms.py). */
const HOLDS = "Event rooms and how many they hold";

/** The stairs whose steps no plan draws. */
export const GUESSED_STAIRS: FactSource = { what: "Shape of some stairs", kind: "guess", source: PLANS.source, url: PLANS.url, date: "read date not recorded",
  note: "The floor plans show where every stairwell is but draw no steps in some, so which way those climb was guessed from their walls and doors." };

/** The ramps Explore draws where two joined buildings' floors do not meet. */
export const GUESSED_RAMPS: FactSource = { what: "Ramps to the next buildings, inside in 3D", kind: "guess", source: PLANS.source, url: PLANS.url, date: "read date not recorded",
  note: "The floor plans say how much higher one building's floor is than the next one's, but not how you climb it. Where the ramp is, how long it is, and whether it is a ramp or stairs, was guessed." };

/** What the rows are made from. open: the hours the card shows (hours/spotHours.ts openAt). */
export interface Known {
  credits: Credit[]; facts: Facts | null; dining: Dining | null; bookable: Bookable | null; room?: RoomFacts;
  open: { state: string; building?: boolean; osm?: boolean; page?: boolean; capped?: boolean; live?: Live };
}

/** A credit as a row. */
export const row = (c: Credit, what = c.what, kind: FactSource["kind"] = "fact", note?: string): FactSource =>
  ({ what, kind, source: c.source, url: c.url, date: c.read ? pageRead({ read: c.read, changed: c.changed }) : "read date not recorded", note });

/** The building hours list, with the month it was made; undefined without it. */
export function hoursRow(facts: Facts | null): FactSource | undefined {
  const c = facts?.credits.find((x) => x.what === "Building hours"), listed = facts?.hoursUpdated?.replace("Updated ", "");
  return c && { ...row(c, "Hours"), date: `${listed ? `list updated ${listed}` : "list not dated"}, ${readOn(facts!.hoursFetched)}` };
}

/** "room type", "capacity" as "Room type, capacity"; the false ones left out. */
const list = (...xs: (string | false | undefined)[]) => xs.filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase());

/** A row, or nothing: the condition before it did not hold. */
type Maybe = FactSource | false | "" | null | undefined;

function poiRows(p: PoiRef, credit: Credit | undefined, told: Credit | undefined): Maybe[] {
  if (p.kind === "stop" || p.kind === "station" || p.kind === "lot" || p.credit === OSM.what) return [row(OSM, p.kind === "stop" ? "Name, routes and position" : "Name and position")];
  if (p.kind === "elevator") return [row(PLANS, "Position and floors"), row(PLANS, "Who may use it", "unknown", "The plans do not say, and some may need a key or a card.")];
  // the parts of where it is that its source leaves out
  const missing = p.placeId && list(!p.floorId && "floor", (p.within || p.kind === "locker" || (p.kind === "printer" && !p.room)) && "exact spot");
  const heard = p.tip?.heard ? "heard" : "fact";
  return [
    credit && row(credit, credit.what, told === credit ? heard : "fact"),
    told && told !== credit && row(told, told.what, heard),
    credit && missing && row(credit, missing, "unknown", "This source does not say."),
    credit && p.sub.includes("floor not confirmed") && row(credit, "Floor", "guess", "The source gives a point and no floor, so this is the building’s ground floor."),
  ];
}

function roomRows(r: RoomRef, credit: Credit | undefined, k: Known): Maybe[] {
  const of = (what: string) => k.credits.find((c) => c.what === what);
  const f = k.room, c = f?.classroom, astra = of("Room types and capacities"), tool = of("Classroom facts"), guide = of("All-gender washrooms");
  // as typeLabel and capacity (roomFacts.ts) pick: the tool's type before Astra's, Astra's capacity before the tool's
  const fromAstra = f && list(!c?.roomType && typeLabel(f) && "room type", !!f.cap && "capacity");
  const fromTool = c && list(c.roomType && "room type", !f!.cap && !!capacity(f!) && "capacity", "details");
  return [
    row(PLANS, "Room number and position"),
    // OSM has no room numbers (scripts/fetch_amenities.py OSM_GENDERED)
    credit && (credit.what.endsWith("OpenStreetMap") ? row(credit, undefined, "guess", "This map has no room numbers, so this is the washroom nearest its point.") : row(credit)),
    r.note?.includes("gender not listed") && guide && row(guide, "Who the washroom is for", "unknown", "Neither this guide nor the other washroom sources name this room."),
    fromAstra && astra && row(astra, fromAstra),
    fromTool && tool && { ...row(tool, fromTool), url: c.url ?? tool.url },
  ];
}

/** The booking system's rows, for a card with a Book section (BookSection.tsx). */
function bookingRows(d: Bookable | null, f?: string, label?: string): Maybe[] {
  const room = d && f && label && roomAt(d, f, label);
  if (!room) return [];
  const items = itemsIn(d, room), group = items.map((i) => d.groups[i.gid]).find((g) => g?.page);
  const library = { source: group?.site ? "Schulich School of Engineering bookings" : "University of Calgary Library bookings", url: group?.page ?? d.source };
  return [
    { what: "Free times", kind: "fact", date: "read live", ...library },
    group?.locked && { what: "Number for a locked room", kind: "fact", date: readOn(group.locked.read), ...library },
    items.some((i) => i.guess)
      && { what: "Which bookable spaces are in this room", kind: "guess", date: "read live", ...library, note: "Our floor plan does not show these spaces, so they were placed by hand." },
  ];
}

/** The pages a place's service was read from, but for the one that credits the place itself. */
const serviceRows = (s: Spot, credits: Credit[], credit?: Credit): Maybe[] => ("kind" in s && s.service ? s.service.sources : []).map((what) => { const c = credits.find((x) => x.what === what); return c && c !== credit && row(c); });

/** Each source behind a spot's card. */
export function placeSources(s: Spot, k: Known): FactSource[] {
  const credit = k.credits.find((c) => c.what === s.credit);
  const hours = k.open.state !== "unknown" && (k.open.live ? liveRow(k.open.live, k.open.building ? `The library’s “${k.open.live.name}”: the whole building’s.` : `The library’s “${k.open.live.name}” was matched to this place by name.`)
    : k.open.building || k.open.capped ? hoursRow(k.facts) : !k.open.osm /* spotRow credits those */ && !k.open.page /* a row of its service */ && k.dining
    && { what: "Hours", kind: "fact" as const, source: "University of Calgary Dining", url: k.dining.source, date: readOn(k.dining.fetched), note: "The outlet on that page was matched to this place by hand." });
  const holds = "kind" in s && s.holds && s.credit !== HOLDS && k.credits.find((c) => c.what === HOLDS); // The Den's place is another source's
  return [hours, holds && row(holds), ...("kind" in s ? poiRows(s, credit, k.credits.find((c) => c.what === s.tip?.source)) : roomRows(s, credit, k)), ...serviceRows(s, k.credits, credit), ...bookingRows(k.bookable, "kind" in s ? s.floorId : s.f, s.room)].filter((x): x is FactSource => !!x);
}
