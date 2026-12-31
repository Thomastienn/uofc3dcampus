// An OpenStreetMap element in words: what it is, from its tags alone, and a row for every tag. A tag this file does not know
// still shows, by its raw key. Pure.
import type { PoiRef } from "../ui/store.ts";
import type { OsmElement } from "./elements.ts";

type Tags = Record<string, string>;
const plain = (v: string) => v.replace(/_/g, " ").replace(/\s*;\s*/g, ", ");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The keys that say what an element is, the most telling first, and how a value reads (none: the value itself). */
const KINDS: [key: string, say?: (v: string, t: Tags) => string][] = [
  ["amenity"], ["shop", (v) => `${v} shop`], ["office", (v) => `${v} office`], ["craft"], ["healthcare"], ["leisure"], ["tourism"], ["historic"],
  ["aeroway"], ["railway", (v) => `rail: ${v}`], ["highway", (v) => `${v} road`], ["emergency"], ["man_made"], ["telecom"], ["power", (v) => `power ${v}`],
  ["waterway"], ["barrier"], ["natural"], ["entrance", (v) => `entrance: ${v}`], ["door", (v) => `${v} door`], ["building", (v) => `${v} building`],
  ["building:part", (v) => `building part: ${v}`], ["indoor", (v) => `indoor ${v}`], ["landuse", (v) => `${v} land`], ["place"],
  ["boundary", (v) => `${v} boundary`], ["traffic_calming", (v) => `traffic calming: ${v}`], ["crossing", (v) => `crossing: ${v}`],
  ["traffic_sign", (v) => `traffic sign: ${v}`], ["fitness_station", (v) => `fitness station: ${v}`], ["playground", (v) => `playground: ${v}`],
  ["type", (v, t) => (v === "route" && t.route ? `${t.route} route` : v === "restriction" && t.restriction ? `turn restriction: ${t.restriction}` : v === "public_transport" ? "group of transit stops" : v)],
];
/** Where the value, or "yes", does not read as a plain name. */
const SAY: Tags = {
  "amenity=atm": "ATM", "amenity=bbq": "Barbecue", "amenity=bicycle_parking": "Bike parking", "amenity=bicycle_repair_station": "Bike repair station",
  "amenity=fast_food": "Fast food", "amenity=grit_bin": "Grit bin", "amenity=library_dropoff": "Library book drop", "amenity=parking": "Car park",
  "amenity=parking_entrance": "Car park entrance", "amenity=toilets": "Washroom", "amenity=waste_basket": "Garbage bin",
  "shop=alcohol": "Liquor store", "shop=bakery": "Bakery", "shop=books": "Bookstore", "shop=clothes": "Clothing store", "shop=convenience": "Convenience store",
  "shop=dry_cleaning": "Dry cleaner", "shop=florist": "Florist", "shop=hairdresser": "Hairdresser", "shop=kiosk": "Kiosk", "shop=optician": "Optician",
  "shop=supermarket": "Supermarket", "shop=variety_store": "Variety store", "office=union": "Union office", "office=estate_agent": "Real estate office",
  "leisure=garden": "Garden", "leisure=pitch": "Sports field or court", "leisure=sports_centre": "Sports centre", "leisure=firepit": "Fire pit", "leisure=outdoor_seating": "Outdoor seating",
  "tourism=information": "Visitor information", "highway=footway": "Footpath", "highway=path": "Path", "highway=steps": "Stairs", "highway=cycleway": "Bike path",
  "highway=pedestrian": "Pedestrian street", "highway=crossing": "Pedestrian crossing", "highway=street_lamp": "Street light", "highway=bus_stop": "Bus stop",
  "highway=stop": "Stop sign", "highway=give_way": "Yield sign", "highway=traffic_signals": "Traffic lights", "highway=elevator": "Elevator", "highway=turning_circle": "Turning circle",
  "highway=motorway_junction": "Freeway exit", "highway=unclassified": "Minor road", "highway=residential": "Residential street", "highway=service": "Service road",
  "highway=proposed": "Proposed road", "highway=construction": "Road under construction",
  "railway=light_rail": "Light rail track", "railway=station": "Rail station", "railway=platform": "Rail platform", "railway=railway_crossing": "Track crossing",
  "emergency=phone": "Emergency phone", "emergency=emergency_ward_entrance": "Emergency department entrance", "barrier=yes": "Barrier", "barrier=entrance": "Gap in a barrier",
  "barrier=kerb": "Curb", "barrier=height_restrictor": "Height limit bar", "barrier=cycle_barrier": "Bike barrier",
  "entrance=yes": "Entrance", "entrance=main": "Main entrance", "entrance=exit": "Exit", "entrance=emergency": "Emergency exit", "entrance=service": "Service entrance",
  "entrance=staircase": "Entrance to stairs", "entrance=secondary": "Secondary entrance", "entrance=shop": "Shop entrance", "entrance=parking": "Parking entrance",
  "door=yes": "Door", "indoor=yes": "Indoor space", "building=yes": "Building", "building=house": "House", "building=detached": "Detached house", "building=garage": "Garage",
  "building=roof": "Roof", "building=shed": "Shed", "building=terrace": "Row of houses", "building=apartments": "Apartment building", "building=dormitory": "Dormitory",
  "building=bridge": "Building used as a bridge", "building=construction": "Building under construction", "building=train_station": "Rail station building", "building:part=yes": "Part of a building",
  "landuse=grass": "Grass", "landuse=forest": "Trees", "landuse=meadow": "Meadow", "landuse=construction": "Construction site", "type=multipolygon": "Area",
};
/** Values that say only yes or no to a question ("emergency=no": no emergency vehicles), not what the thing is. */
const ACCESS = new Set(["no", "designated", "private", "permissive", "destination"]);

const telling = (t: Tags) => KINDS.find(([k]) => t[k] !== undefined && (SAY[`${k}=${t[k]}`] || !(ACCESS.has(t[k]) || (k === "emergency" && t[k] === "yes"))));
/** The tag that says what an element is, "highway=footway": else its first. */
export const says = (t: Tags) => {
  const k = telling(t)?.[0] ?? Object.keys(t)[0];
  return `${k}=${t[k]}`;
};
const PLACES: [RegExp, PoiRef["kind"]][] = [
  [/=cafe$/, "cafe"], [/=(fast_food|restaurant|pub|bar|food_court)$/, "food"], [/=vending_machine$/, "vending"], [/=(atm|bank)$/, "atm"], [/=drinking_water$/, "water"],
  [/=(bench|picnic_table)$/, "bench"], [/bicycle|=cycleway$/, "bike"], [/=parking/, "lot"], [/=bus_stop$/, "stop"], [/^railway=/, "station"], [/=elevator$/, "elevator"],
  [/^shop=/, "shop"], [/=artwork$|^historic=/, "art"], [/^leisure=(pitch|track|sports_centre|fitness)/, "sport"], [/^emergency=/, "emergency"], [/^entrance=/, "entrance"], [/^door=/, "door"],
  [/^(natural|landuse|leisure|waterway)=/, "outdoor"],
];
/** The kind of the app's own map place that it is, whose icon it takes. */
export const mapPlace = (t: Tags) => PLACES.find(([is]) => is.test(says(t)))?.[1];
/** What it is, in plain words: the tags' own claim, nothing added. */
export function kind(t: Tags): string {
  const [k, say] = telling(t) ?? [], tag = says(t), v = k && t[k];
  return SAY[tag] ?? (k && v ? cap(plain(v === "yes" ? k : say ? say(v, t) : v)) : tag);
}

/** Its name, else its number, else what it is. */
export const title = (t: Tags) => t.name ?? (t.ref ? `${kind(t)} ${t.ref}` : kind(t));

/** One line to tell it from its neighbours in a list; "" where the tags have no more to say. */
export const brief = ({ tags: t }: OsmElement) =>
  [t.name && (t.ref ? `${kind(t)} ${plain(t.ref)}` : kind(t)), t.level !== undefined && `Level ${plain(t.level)}`, t.operator && !t.name && t.operator].filter(Boolean).join(" · ");

const LABELS: Tags = {
  name: "Name", old_name: "Old name", alt_name: "Other name", short_name: "Short name", official_name: "Official name", ref: "Number", "level:ref": "Floor name", level: "Level",
  layer: "Layer, over or under", description: "Description", note: "Mapper's note", fixme: "Mapper's open question", comment: "Comment", operator: "Run by", brand: "Brand", network: "Network",
  amenity: "Amenity", shop: "Shop", office: "Office", leisure: "Leisure", tourism: "Tourism", highway: "Street feature", footway: "Kind of footpath", service: "Kind of service road", building: "Building",
  "building:part": "Building part", "building:levels": "Floors above ground", "building:levels:underground": "Floors below ground", "building:material": "Building material", "building:flats": "Homes",
  barrier: "Barrier", natural: "Nature", landuse: "Land use", entrance: "Entrance", door: "Door", automatic_door: "Automatic door", indoor: "Indoor", type: "Type", route: "Route", restriction: "Restriction",
  access: "Who may use it", foot: "On foot", bicycle: "Bikes", motor_vehicle: "Motor vehicles", motorcar: "Cars", bus: "Buses", wheelchair: "Wheelchair", "ramp:wheelchair": "Wheelchair ramp",
  surface: "Surface", smoothness: "Smoothness", width: "Width", height: "Height", incline: "Slope", lit: "Lit", covered: "Covered", tunnel: "Tunnel", bridge: "Bridge", step_count: "Steps", handrail: "Handrail", ramp: "Ramp",
  oneway: "One way", lanes: "Lanes", maxspeed: "Speed limit", maxheight: "Height limit", maxweight: "Weight limit", segregated: "Bikes and walkers apart",
  kerb: "Curb", tactile_paving: "Tactile paving", crossing: "Crossing", "crossing:markings": "Crossing markings", "crossing:island": "Crossing island", "crossing:signals": "Crossing signals",
  opening_hours: "Hours", phone: "Phone", email: "Email", website: "Website", wikipedia: "Wikipedia", wikidata: "Wikidata", image: "Picture",
  "addr:housenumber": "House number", "addr:street": "Street", "addr:unit": "Unit", "addr:city": "City", "addr:province": "Province", "addr:postcode": "Postal code",
  capacity: "Capacity", fee: "Fee", parking: "Kind of parking", bicycle_parking: "Kind of bike parking", cuisine: "Cuisine", takeaway: "Takeout", delivery: "Delivery", drive_through: "Drive-through",
  indoor_seating: "Indoor seating", outdoor_seating: "Outdoor seating", internet_access: "Internet", male: "Men", female: "Women", unisex: "All genders", changing_table: "Changing table",
  bench: "Bench", shelter: "Shelter", bin: "Garbage bin", backrest: "Backrest", armrest: "Armrest", seats: "Seats", material: "Material", colour: "Colour", sport: "Sport",
  artwork_type: "Kind of artwork", artist_name: "Artist", start_date: "Started", check_date: "Last checked by a mapper", source: "Mapper's source", created_by: "Made with", attribution: "Attribution",
  leaf_type: "Leaves", leaf_cycle: "Leaves through the year", genus: "Genus", species: "Species",
};

/** A row per tag, every one, the value as OSM has it; a key with no plain label here shows raw. */
export interface TagRow { key: string; label: string; value: string; href?: string }
export const rows = (t: Tags): TagRow[] => Object.entries(t).map(([key, value]) => ({ key, label: LABELS[key] ?? key, value, ...(/^https?:\/\/\S+$/.test(value) ? { href: value } : {}) }));

const TYPE = { n: "node", w: "way", r: "relation" } as const;
export const osmUrl = (id: string) => `https://www.openstreetmap.org/${TYPE[id[0] as keyof typeof TYPE]}/${id.slice(1)}`;
