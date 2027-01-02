// Campus places search lists by category: food, shops, ATMs, recreation, services, student clubs, vending, lockers, printers, study spots, theatres, emergency
// equipment and outdoor spots (data/places.json), and the residences, art and sports fields (their exterior models, poi.ts). Pure (no DOM, no three.js) so it can be tested.
import { siteOf } from "../../campus/sites.ts";
import type { PoiRef } from "../../ui/store.ts";
import type { Credit } from "./amenities.ts";

export const PLACE_LABELS = {
  food: "Food", cafe: "Café", shop: "Shop", atm: "ATM or bank", gym: "Fitness and recreation",
  service: "Student service", club: "Student club", vending: "Vending", study: "Study spot", residence: "Residence",
  microwave: "Microwave", locker: "Lockers", printer: "Student printer", venue: "Theatre", emergency: "Emergency equipment", outdoor: "Outdoor spot", art: "Public art", sport: "Sports",
} as const;
export type PlaceKind = keyof typeof PLACE_LABELS;
export const isPlace = (p: PoiRef) => p.kind in PLACE_LABELS;
/** What and where, of a place whose name is both: "Lockers (Science Theatres, basement)", "Printer (ES 254)". */
export const whatWhere = ({ kind, name }: PoiRef) => ((kind === "locker" || kind === "printer") && /^(.+?) \((.+)\)$/.exec(name)?.slice(1)) || undefined;

/** What its page says of using it (scripts/places_su.py). hours: as OpenStreetMap writes them, or as the page prints them where they could not be read; sources: their credits' `what`. */
export interface Service { hours?: string; lines: string[]; links: { label: string; url: string }[]; sources: string[] }
/** source: its credit's `what`; heard: the month a student wrote it on Reddit ("2025-09"), when that is all we have it from;
 *  only: the place is on the map for nothing else. */
export interface Tip { text: string; source: string; heard?: string; only?: true }
/** How many people a room for events takes, by how it is set up, as the event centre's chart says (scripts/fetch_event_rooms.py). made: the chart's
 *  month; fixed: its furniture stays, so "banquet" is its restaurant seating. */
export interface Holds { made: string; fixed?: true; seats: Partial<Record<keyof typeof SET_UPS, number>> }
const SET_UPS = { reception: "standing reception", theatre: "rows of chairs", banquet: "round tables",classroom: "classroom", boardroom: "boardroom", ushape: "U-shape", hollow: "hollow square" };
/** "Up to 130 people", then each set-up, most people first. */
export function holdsSay({ seats, fixed, made }: Holds): { most: string; each: string; from: string } {
  const all = (Object.entries(seats) as [keyof typeof SET_UPS, number][]).sort((a, b) => b[1] - a[1]);
  const each = all.map(([k, n]) => `${fixed && k === "banquet" ? "restaurant seating" : SET_UPS[k]} ${n}`).join(", ");
  const month = new Date(`${made}-01T12:00Z`).toLocaleDateString("en-CA", { month: "long", year: "numeric", timeZone: "UTC" });
  return { most: `Up to ${all[0][1]} people`, each: each[0].toUpperCase() + each.slice(1), from: `From the event centre’s capacity chart of ${month}.` };
}
/** Whether a page says a place is there. The plain pages (pages/) list no other: they cannot mark a student's word. */
export const stated = (p: Place) => !(p.tip?.only && p.tip.heard);
/** Whether a student's word is over 2 years old: nobody reads Reddit again for it, so the card says so. */
export function heardLongAgo(month: string, now = new Date()): boolean {
  const [y, m] = month.split("-").map(Number);
  return (now.getFullYear() - y) * 12 + now.getMonth() + 1 - m > 24;
}

/** One entry of data/places.json (scripts/fetch_places.py). x, z: world metres; precision "building": the building's centre. */
export interface Place {
  id: string; name: string; kind: Exclude<PlaceKind, "residence">; b: string | null; floorId: string | null; room: string | null;
  x: number; z: number; precision: "room" | "point" | "building";
  /** Its credit's `what` in Places.credits; missing in a file cached before it came. */
  source?: string;
  /** What it is, when its kind says too little: "Post box". Search finds a place by it. */
  type?: string;
  /** Its hours or whereabouts as its source states them, for a few listed by hand (scripts/places_list.py ABOUT). */
  note?: string;
  /** How many people it takes, for a room the event centre lets. */
  holds?: Holds;
  /** Something useful about it that most people do not know (scripts/places_tips.py). */
  tip?: Tip;
  service?: Service;
  /** Its id on OpenStreetMap, for a place only OpenStreetMap has. */
  osm?: string;
  /** A study spot named by hand (scripts/places_list.py STUDY_NAMES); the others are named by their type. */
  picked?: boolean;
  /** A study spot's whole row of the map's Study Spaces layer: CAPACITY (seats, may be null), NOTES (its type), and the rest as given. An `osm` place's: all its OSM tags. */
  attrs?: Record<string, string | number | null>;
}
/** What data/places.json calls a room the event centre lets. */
export const EVENT_ROOM = "Event room";
/** Tagged on the map: every place but the study spots not picked by hand (hallway seats and the like, 245 of them) and
 *  the rooms for events (22 in one building); those are found by search and Nearest. */
export const tagged = (p: Place) => (p.kind !== "study" || !!p.picked) && p.type !== EVENT_ROOM;
export interface Places { formatVersion: 1; credits: Credit[]; places: Place[] }
let loading: Promise<Places> | undefined;
/** data/places.json, fetched once; rejects without it. */
export const loadPlaces = () => (loading ??= fetch("/places.json").then((r) => r.json() as Promise<Places>).catch((e) => { loading = undefined; throw e; }));

/** OSM access values worth a word on the card. */
const ACCESS: Record<string, string> = { private: "Private", permit: "Permit only" };

/** A place as a map place. The subtitle names a campus other than the main one, and says when the floor or the exact
 *  spot is not known; a study spot's has its type (unless that is its name) and seats, as the source gives them. */
export function placeRef(p: Place): PoiRef {
  // "Post box" is its own type: its kind's label says the rest, but it is no student service
  const label = p.type && p.type !== p.name ? p.type : p.type && p.kind === "service" ? "Campus service" : PLACE_LABELS[p.kind];
  const access = p.osm && ACCESS[String(p.attrs?.access)];
  const level = p.floorId?.split("/")[1].slice(1); // "MSC/F02" -> "02", as campus.json names it
  const rough = p.precision === "building";
  const where = p.floorId
    ? [`${p.floorId.split("/")[0]} floor ${level}${p.room ? `, room ${p.room}` : ""}`, rough && "exact spot not known"]
    : [p.b, rough ? "floor and exact spot not known" : p.b || !p.osm ? "floor not known" : undefined]; // in no building: likely outdoors, but OSM does not say
  const a = p.kind === "study" ? p.attrs : undefined, type = String(a?.NOTES ?? "").trim(), seats = a?.CAPACITY;
  const facts = [type !== p.name && type, seats != null && `${seats} ${seats === 1 ? "seat" : "seats"}`];
  const at = [siteOf(p.b), ...where]; // a club's before its note: a row cuts the end, and its room is what is asked for
  return { kind: p.kind, name: p.name, sub: [label, access, ...facts, ...(p.kind === "club" ? [...at, p.note] : [p.note, ...at])].filter(Boolean).join(" · "), x: p.x, z: p.z, floorId: p.floorId ?? undefined, placeId: p.id, credit: p.source, ...(p.holds && { holds: p.holds }), ...(p.tip && { tip: p.tip }), ...(p.service && { service: p.service }),
    ...(rough && p.b && { within: p.b }), ...(!rough && p.room && { room: p.room }) };
}

/** Words a kind is also found by, e.g. "coffee" for a café (search.ts). */
export const WORDS: Record<string, PlaceKind[]> = {
  food: ["food", "cafe"], eat: ["food", "cafe"], lunch: ["food", "cafe"], restaurant: ["food"],
  breakfast: ["food", "cafe"], dinner: ["food", "cafe"], supper: ["food", "cafe"], meal: ["food", "cafe"], cafeteria: ["food", "cafe"], hungry: ["food", "cafe"], snack: ["food", "cafe", "vending"],
  coffee: ["cafe"], cafe: ["cafe"], atm: ["atm"], bank: ["atm"], cash: ["atm"],
  shop: ["shop"], store: ["shop"], shopping: ["shop"], gym: ["gym"], gymnasium: ["gym"], fitness: ["gym"], recreation: ["gym"], workout: ["gym"], exercise: ["gym"],
  microwave: ["microwave"], locker: ["locker"], "rent a locker": ["locker"], printer: ["printer"], printers: ["printer"], print: ["printer"], printing: ["printer"], photocopier: ["printer"], photocopy: ["printer"], copier: ["printer"], service: ["service"], club: ["club"], vending: ["vending"], "vending machine": ["vending"],
  residence: ["residence"], dorm: ["residence"], rez: ["residence"], housing: ["residence"],
  theatre: ["venue"], theater: ["venue"], concert: ["venue"], emergency: ["emergency"], "first aid": ["emergency"],
  outdoors: ["outdoor"], picnic: ["outdoor"], art: ["art"], sculpture: ["art"], statue: ["art"], sports: ["sport"], field: ["sport"],
  study: ["study"], "study spot": ["study"], "study space": ["study"], seating: ["study"],
};
/** The same for the map's own points (poi.ts). */
export const TRANSIT_WORDS = { station: ["train", "ctrain", "c train", "lrt"], stop: ["bus", "transit"], lot: ["parking", "park", "parkade", "car park"] };
/** Kinds someone goes to while they are open: their rows in search say it. */
export const OPENS = new Set<PoiRef["kind"]>(["food", "cafe", "shop", "gym"]);
/** What people call a building besides its name. Mac Hall: arts.ucalgary.ca/news/abcs-ucalgary, su.ucalgary.ca. */
export const BUILDING_NAMES: Record<string, string[]> = {
  MSC: ["Mac Hall"], MS: ["Math Sciences"],
};
/** What is in a building besides what its own page lists (data/building_info.json `inside`): the engineering blocks' school
 *  (the seven are one complex with its departments: ucalgary.ca/facilities/buildings-grounds/buildings/canadian-natural-resources-engineering-complex;
 *  its Dean's Office is in ENC: schulich.ucalgary.ca/contact; read 2026-12-22). */
export const BUILDING_UNITS: Record<string, string[]> =
  Object.fromEntries(["ENA", "ENB", "ENC", "END", "ENE", "ENF", "ENG"].map((b) => [b, ["Schulich School of Engineering"]]));
// Active Living's change rooms, for its members (active-living.ucalgary.ca/facilities/change-rooms, read 2026-12-23).
BUILDING_UNITS.KNA = ["Members' showers, change rooms, lockers"]; // whose first: a narrow row cuts the end off
/** Short names of a unit, by its name in data/building_info.json or above. CPSC: its subject code in the calendar, GSA: gsa.ucalgary.ca; SAPL: sapl.ucalgary.ca;
 *  UCVM: vet.ucalgary.ca. */
export const UNIT_NAMES: Record<string, string[]> = {
  "Department of Computer Science, main office": ["CPSC"], "Graduate Student Association": ["GSA"], "School of Architecture, Planning and Landscape": ["SAPL"],
  "Faculty of Veterinary Medicine, main office": ["UCVM"],
};
/** What someone who needs a unit types, by its name. Multi-faith rooms: ucalgary.ca/student-services/faith-spirituality; tours and
 *  recruiters: ucalgary.ca/hunter-student-commons/new-prospective-students-hub; read 2026-12-23. */
export const UNIT_WORDS: Record<string, string[]> = {
  "Faith and Spirituality Centre": ["prayer", "pray", "multifaith", "multi faith", "chapel", "mosque", "church", "religion"],
  "Prospective Students Hub": ["tour", "admissions", "recruiter", "visitor centre"],
  "School of Creative and Performing Arts, main office": ["drama", "music", "dance"],
  "Department of Geoscience, main office": ["geology"],
};
/** What people call a place besides its name, by that name. SU: su.ucalgary.ca, read 2026-12-23. Sbux: its stock ticker, en.wikipedia.org/wiki/Starbucks, read 2026-12-26. */
export const PLACE_NAMES: Record<string, string[]> = { "Tim Hortons": ["Tims", "Timmies"], Starbucks: ["Sbux"], "Students' Union Office": ["SU"], "Post box": ["Mailbox"],
  // as the Students' Union's calendar and clubs name the event centre's rooms, read 2026-12-30
  "That Empty Space": ["TES"], "SAR Lounge": ["Shirley Annastasia Robertson Lounge"], "MacEwan Ballroom": ["Mac Hall Ballroom"], "Cassio A & B": ["Cassio"], "The Black Lounge": ["Black Lounge"], // not its patio first
  "Lot 13 Closed for TFKB Construction": ["Taylor Family Kinesiology Building"] };
const CALM = ["silent", "nap"];
/** What someone who needs a service types, by the place's id. Counselling: ucalgary.ca/wellness-services/services/mental-health-services;
 *  the student card: ucalgary.ca/ancillary/unicard; what the bookstore sells: shop.ucalgary.ca/about-us/about-us; read 2026-12-23. */
export const SERVICE_WORDS: Record<string, string[]> = {
  "health-and-wellness-clinic-msc": ["doctor", "nurse", "medical", "walk in clinic", "counselling", "therapist", "mental", "sick"],
  "campus-service-centre-unicard-parking-international-house": ["id"],
  "ucalgary-bookstore-msc": ["textbook", "clothing", "hoodie", "merch"],
  "info-centre-lost-found-msc": ["information"],
  "it-support-centre-ms": ["wifi"],
  "sensory-friendly-room-msc-450-msc": CALM, "sensory-friendly-room-msc-171-msc": CALM, "sensory-friendly-room-tfdl-160g-tfdl": CALM, "sensory-friendly-room-tfdl-355d-tfdl": CALM,
  "campus-print-shop-edt": ["print", "printing", "photocopy"],
  "university-child-care-centre-cc": ["daycare", "day care", "childcare"],
  "enrolment-services-hnsc": ["registrar"],
  "students-union-office-msc": ["tutor registry", "places4students", "off campus housing", "hardship fund"],
  "good-food-box-mh": ["produce", "vegetables"],
};
/** Words that find a place only beside another of its words, as alone they ask for something else: "quiet study", "student id", "it help". */
export const BESIDE_WORDS: Record<string, string[]> = {
  "campus-service-centre-unicard-parking-international-house": ["student", "card"],
  "info-centre-lost-found-msc": ["desk", "help"], "it-support-centre-ms": ["desk", "help", "tech"], "makerspace-hq-ena": ["schulich"],
  "sensory-friendly-room-msc-450-msc": ["study"], "sensory-friendly-room-msc-171-msc": ["study"], "sensory-friendly-room-tfdl-160g-tfdl": ["study"], "sensory-friendly-room-tfdl-355d-tfdl": ["study"],
};
/** Words one place is also found by, by its id: what its page lists as drop-in (recreation/read.ts; pages read 2026-12-18). */
export const PLACE_WORDS: Record<string, string[]> = {
  "red-gym-kna": ["drop in", "open gym", "badminton", "pickleball", "soccer"],
  "gold-gym-kna": ["drop in", "open gym", "badminton", "basketball", "ball hockey", "hockey", "soccer", "volleyball"],
  "jack-simpson-gym-knb": ["drop in", "basketball"],
  "aquatic-centre-kna": ["drop in", "lane swim", "swim", "swimming", "pool"],
  "olympic-oval-oo": ["drop in", "public skating", "skate", "skating", "hockey", "stick puck rings"],
  "fitness-centre-knb": ["drop in", "running", "track"],
};
