/**
 * Campus floorplan data format.
 *
 * One JSON file per building: `data/<BUILDING_ID>.json` -> `BuildingFile`.
 * One index file: `data/campus.json` -> `CampusIndex`.
 *
 * Source facts this format is built on (UCalgary floorplan PDFs):
 * - Exported by Esri ArcGIS Pro 2.6, fully vector (no scans, no OCR needed).
 * - One page = one floor, 792 x 612 pt (letter landscape).
 * - Every drawing/text belongs to a PDF Optional Content Group (OCG) named after the
 *   ArcGIS layer, e.g. "AFM_Building_Rooms_EditUpdates_3TM", "Lines_Stairs_3TM",
 *   "Labels", "Roads", "Sidewalks", "Parking", "Scale Bar", "North Arrow".
 * - Label halos are drawn as white filled paths (layer "... - Class 1"), not as text effects.
 * - No georeference (/VP, /Measure) in the PDF: real-world scale comes only from the scale bar.
 * - Exceptions (parser: scripts/parse_floorplans.py):
 *   - Only AB, AD, BI, CC, CCIT keep OCG layer names. The other ArcGIS PDFs have no layers,
 *     so semantics come from drawing style (each layer has a unique fill/stroke).
 *   - Illustrator PDFs (EDC, EDT, ENE, HNSC, KNA, MTH, PF, SA) have no ToUnicode; text is
 *     decoded via Gotham glyph ids learnt from the ArcGIS PDFs.
 *   - ENE, HNSC, MTH, MT, LSIH: walls are a raster image, labels are text -> no `spaces`.
 *   - HRIC, CWPH: fully raster (title OCR'd) -> only image primitives, no `spaces`, no scale.
 *
 * Two layers of data, on purpose:
 * 1. `primitives`: LOSSLESS. Every path, text span and image on the page, in paint order,
 *    with original style. Rendering only these reproduces the PDF page exactly.
 * 2. `spaces`, `features`, `annotations`: SEMANTIC. Rooms, corridors, stairs, etc.
 *    They only reference primitive ids and never copy or replace them, so nothing is lost.
 *
 * Coordinate system everywhere: PDF points, origin top-left, x right, y down
 * (same as SVG/canvas). Convert to metres with `Floor.scale.metersPerPoint`.
 */

// ---------- basics ----------

export type Point = [x: number, y: number];
/** [x0, y0, x1, y1], top-left and bottom-right. */
export type BBox = [x0: number, y0: number, x1: number, y1: number];
/** RGB in 0..1 exactly as stored in the PDF (lossless). null = none. */
export type Color = [r: number, g: number, b: number];
/** Stable id, unique within a building file, e.g. "AD/F01/p123". */
export type Id = string;

/** Raw ArcGIS layer (OCG) name, kept verbatim. "" if the primitive has no layer. */
export type LayerName = string;

// ---------- lossless layer ----------

/** SVG-like path commands. Absolute coordinates only. */
export type PathCommand =
  | ["M", x: number, y: number]
  | ["L", x: number, y: number]
  | ["C", x1: number, y1: number, x2: number, y2: number, x: number, y: number]
  | ["Z"];

interface PrimitiveBase {
  id: Id;
  /** Paint order on the page (PDF sequence number). Render in ascending order. */
  z: number;
  layer: LayerName;
  bbox: BBox;
  /** Clip region in effect when painted (references `Floor.clips`). */
  clipId?: Id;
}

export interface PathPrimitive extends PrimitiveBase {
  kind: "path";
  commands: PathCommand[];
  fill: Color | null;
  stroke: Color | null;
  fillOpacity: number;
  strokeOpacity: number;
  strokeWidth: number;
  lineCap: number; // PDF values: 0 butt, 1 round, 2 square
  lineJoin: number; // PDF values: 0 miter, 1 round, 2 bevel
  /** PDF dash pattern verbatim, e.g. "[] 0". */
  dashes: string;
  /** true = even-odd fill rule, false = nonzero. */
  evenOdd: boolean;
}

export interface TextPrimitive extends PrimitiveBase {
  kind: "text";
  text: string;
  /** Baseline start point. */
  origin: Point;
  font: string; // e.g. "GothamNarrow-Book"
  size: number; // pt
  color: Color;
  /** Writing direction unit vector; [1,0] = horizontal. */
  dir: Point;
  /** Raw font flags (bold/italic/etc.) from the PDF. */
  flags: number;
}

export interface ImagePrimitive extends PrimitiveBase {
  kind: "image";
  /** Path relative to the data dir, e.g. "images/AD_F01_logo.png". */
  src: string;
  /** Pixel size of the source image. */
  width: number;
  height: number;
  /** 6-number PDF transform [a,b,c,d,e,f] placing the image on the page. */
  transform: [number, number, number, number, number, number];
}

export type Primitive = PathPrimitive | TextPrimitive | ImagePrimitive;

export interface Clip {
  id: Id;
  commands: PathCommand[];
  evenOdd: boolean;
}

// ---------- semantic layer ----------

/**
 * What a space is used for. Derived from fill colour + label suffix, so it can be wrong:
 * check `kindSource`. The PDFs have no legend. Keep `"unknown"` rather than guess.
 */
export type SpaceKind =
  | "room"
  | "corridor"
  | "stair"
  | "elevator"
  | "washroom"
  | "service" // mechanical/electrical/janitor
  | "entrance"
  | "unknown";

/** One polygon on the "AFM_Building_Rooms..." / "AFM_Building_Floors..." layers. */
export interface Space {
  id: Id;
  /** Room number exactly as printed, e.g. "100A", "199Z". null if unlabeled. */
  label: string | null;
  kind: SpaceKind;
  /** How `kind` was decided: legend colour, label suffix, or manual edit. */
  kindSource: "color" | "suffix" | "manual" | "none";
  /** Path primitive(s) forming this space's outline. */
  shapeIds: Id[];
  /** Text primitive of its room number. */
  labelId?: Id;
  /** Halo path primitives behind the label text. */
  haloIds?: Id[];
  /** Polygon flattened from `shapeIds` for hit-testing/routing. Curves become line segments. */
  polygon: Point[];
  centroid: Point;
  areaM2?: number;
  /** A stair in the open, with rails: its outline is no wall (data/plan_manual.json). */
  open?: true;
}

/** Outdoor/context things around the building. */
export type FeatureKind =
  | "neighbour_building" // e.g. "Social Sciences"
  | "building_footprint" // this building's own outline
  | "floor_outline"
  | "road"
  | "sidewalk"
  | "parking" // e.g. "Lot 28"
  | "property_boundary"
  | "stair_lines" // tread lines on "Lines_Stairs_3TM"
  | "other";

export interface Feature {
  id: Id;
  kind: FeatureKind;
  /** Printed name if any, e.g. "Lot 28", "Professional Faculties". */
  name: string | null;
  shapeIds: Id[];
  labelId?: Id;
  /** Building id the name refers to, when it is a neighbour (e.g. "SS"). */
  refBuildingId?: string;
}

/** Map furniture (title, scale bar, north arrow, logo, copyright). */
export interface Annotations {
  /** primitiveId is null when the title was OCR'd from a raster page. */
  title: { text: string; primitiveId: Id | null }; // "Administration (AD) - Floor 01"
  /** null = not found on the page (raster / CAD-style PDFs). */
  copyright: { text: string; primitiveId: Id } | null;
  scaleBar: { meters: number; lengthPt: number; primitiveIds: Id[] } | null; // "10m"
  northArrow?: { rotationDeg: number; primitiveIds: Id[] }; // 0 = up on page
  logo?: { primitiveId: Id };
  /** The map frame rectangle that clips the map content. */
  mapFrame: { bbox: BBox; primitiveIds: Id[] } | null;
}

// ---------- floor / building ----------

export interface Floor {
  id: Id; // "AD/F01"
  /** Floor code as printed in the title: "01", "02", "B1"... kept as string. */
  level: string;
  /** Sort key for vertical order (basement < 0). */
  order: number;
  /** 1-based page number in the source PDF. */
  page: number;
  pageSize: [width: number, height: number]; // [792, 612]
  scale: { metersPerPoint: number | null }; // from scaleBar.meters / scaleBar.lengthPt; null if no scale bar
  /** Every ArcGIS layer seen on this page, in PDF order, verbatim. */
  layers: LayerName[];
  clips: Clip[];
  primitives: Primitive[]; // lossless, sorted by z
  spaces: Space[];
  features: Feature[];
  annotations: Annotations;
  /** Raster plan pages only (scripts/trace_raster.py): wall segments traced from the image, page pt. */
  walls?: [Point, Point][];
  /** What the sheet leaves out and another source draws (data/plan_manual.json), one row per source. */
  credits?: FloorCredit[];
}

/** A row of the building card's sources. date: the day it was read. */
export interface FloorCredit { what: string; kind: "fact" | "guess"; source: string; url: string; date: string; note?: string }

export interface BuildingFile {
  formatVersion: 1;
  /** Primary id from manifest, e.g. "AD". */
  id: string;
  /** All ids/names from manifest.json (some PDFs cover several buildings). */
  ids: string[];
  names: string[];
  source: {
    file: string; // "AD.pdf"
    url: string;
    bytes: number;
    creator: string; // "Esri ArcGIS Pro 2.6.2.24783"
    creationDate: string; // ISO 8601
    sha256: string; // detect PDF changes, then re-parse
  };
  floors: Floor[];
  /** Routing graph, built after parsing. Absent until generated. */
  graph?: NavGraph;
}

// ---------- navigation (derived, not in the PDF) ----------

export interface NavNode {
  id: Id;
  floorId: Id;
  point: Point;
  /** Space this node belongs to (room centre, corridor point, stair landing...). */
  spaceId?: Id;
  /** "connector", in campus.json only: where a way between two buildings bends (scripts/nav_links.py). */
  kind: "space" | "door" | "corridor" | "stair" | "elevator" | "exit" | "connector" | "outdoor";
  /** Doorways drawn in the plan only (no wall gap, 0.6-2.2 m wide, wall at both ends: scripts/nav_doors.py), not guessed ones or open floor: radians about the up axis (three.js rotation.y);
   *  local +z faces out of the room (into the corridor, or into the next room for a `room` door). */
  rot?: number;
  /** Doors with rot: width of the opening, m. */
  w?: number;
  /** Exits that only let people out, from OSM entrance=exit or emergency (scripts/build_graph.py): no way in. */
  out?: "exit" | "emergency";
  /** Exits a source shows the public goes in by (scripts/nav_entrances.py): OSM says so or calls it the main entrance, the university's maps
   *  mark it, or a photo shows it is the main one. Absent = no source says, so it may need a card. */
  public?: true;
  /** Doors and exits no source draws: the place is worked out (scripts/build_graph.py), so it may be off. */
  guess?: true;
  /** Outdoor nodes on a bridge only: world y of its deck (the terrain's datum); other outdoor nodes are on the ground. */
  y?: number;
  /** What OSM says of this spot, raw (scripts/nav_osm.py): a walkway node's kerb or crossing, an exit's door; absent = unknown. */
  osm?: OsmTags;
}

/** OpenStreetMap tags as given; a tag that is not there is unknown. */
export type OsmTags = Record<string, string>;

// ---------- interior props (derived by viewer/src/interior/planProps/props.ts, baked into data/floors/<floorId>.json) ----------

/**
 * World metres like NavNode points. Box props stand at (x, floor + y, z), turned by `rot` about the up
 * axis (three.js rotation.y: local +z = (sin rot, cos rot) in world x, z), origin at the bottom centre,
 * local x spanning `w`, local z spanning `d`.
 * - door: graph doors drawn in the plan (those with rot), at the opening's midpoint, +z out of the room. w 0.9.
 * - entrance: graph exits snapped onto the nearest space edge, +z faces out of the building.
 * - stair: one that climbs to a floor above: oriented box of the stair space, +z the way its first flight climbs. `runs`: its
 *   flights in walking order, `pads` its landings (viewer/src/interior/planProps/stairs.ts), `tiers` what is beside the flights of
 *   a wide one (planProps/tiers.ts), all world metres. `guess`: no plan
 *   draws its flights, so their shape is a guess from the outline and the doors. A stair space nothing climbs from (a top floor, a
 *   level change) has a flat `steps` per flight instead.
 * - elevator: oriented box of the car, +z faces the nearest corridor/door node, never onto another shaft.
 * - pillar: holes in space shapes, `round` if drawn with curves; w = d = side or diameter.
 * - seating: one per seat, 0.54 m apart along the seat rows of a tiered room; w = seat width, +z toward the
 *   back, y = row step.
 * - washroom: sign on the corridor side of the wall beside its corridor door (else outside its edge nearest
 *   a corridor node, else at the centroid), +z faces the corridor, no size.
 * - steps / ramp / rail (viewer/src/interior/steps.ts): stair-layer lines outside stair spaces, indoors and out, on the
 *   flat floor (the plans give no rise). steps: a set of `treads` lines, +z across them (1 and no depth: the edge of a floor level in a tiered room); ramp: between its two end
 *   lines, +z from one to the other (up or down unknown); rail: a handrail d long along +z, w its section.
 */
export interface BoxProp {
  kind: "door" | "entrance" | "stair" | "elevator" | "pillar" | "seating" | "washroom" | "steps" | "ramp" | "rail";
  x: number;
  z: number;
  rot: number;
  w?: number;
  d?: number;
  y?: number;
  /** "#rrggbb" of a row of seats, where photos show it. */
  c?: string;
  treads?: number;
  runs?: StairRun[];
  pads?: StairPad[];
  tiers?: StairTiers[];
  guess?: true;
  round?: true;
}
/** A flight of a stair, its box on the plan: centre, +z up it, w wide, d from its first tread line to its last, n of them. */
export interface StairRun { x: number; z: number; rot: number; w: number; d: number; n: number }
/** Rows to sit on, or narrower steps, beside the flight `beside` (index in runs) of a wide stair: from its foot to its head in n steps. */
export interface StairTiers extends StairRun { beside: number }
/** A landing of a stair, its box on the plan, at the top of the flight `after` (index in runs). */
export interface StairPad { x: number; z: number; rot: number; w: number; d: number; after: number }
/** Closed outline, world [x, z]: void = guard rail around a hole in a corridor, shaft = full-storey walls around an elevator or a V space the plan draws no way into. */
export interface RingProp {
  kind: "void" | "shaft";
  ring: Point[];
}
/** Fit-out of a place (data/interiors via viewer/src/interior/authored.ts, and placeProps.ts): one model, placed like a box
 *  prop; `w`, `h`, `d` scale it along its x, y, z (metres for a "paint" box), `c` is a "#rrggbb" tint multiplied into the model.
 *  `n` copies stand `step` metres apart along local x, centred on (x, z). */
export interface ItemProp {
  kind: "item";
  model: string;
  x: number;
  z: number;
  rot: number;
  y?: number;
  w?: number;
  h?: number;
  d?: number;
  c?: string;
  n?: number;
  step?: number;
}
/** A place's name board, w metres wide with its bottom at floor + y, +z toward the reader. Ground colour `c` ("#rrggbb"),
 *  else one per `place` kind. */
export interface SignProp {
  kind: "sign";
  text: string;
  place: string;
  x: number;
  z: number;
  rot: number;
  y: number;
  w: number;
  c?: string;
}
/** A painted floor line (court markings), w across by d along. */
export interface LineProp {
  kind: "line";
  x: number;
  z: number;
  rot: number;
  w: number;
  d: number;
}
export type Prop = BoxProp | RingProp | ItemProp | SignProp | LineProp;

export interface NavEdge {
  from: Id;
  to: Id;
  kind: "walk" | "stair" | "elevator" | "building_link";
  /** Walking length in metres, horizontal only (a stair/elevator shaft straight up is ~0). Facts only: the viewer
   *  prices edges per route profile (viewer/src/route/nav.ts). Outdoor = either end on floor "outdoor". */
  meters: number;
  accessible: boolean; // false for stairs, a stair's doors with a flight between them, steps in a hall, OSM steps (but those with a wheelchair ramp on them), and exit / building_link edges climbing over 0.5 m with no confirmed ramp (data/ramps.json) or door OSM calls wheelchair yes
  /** Metres up from `from` to `to`. "stair" / "elevator": layout.json floor heights; "building_link" and exit -> walkway
   *  edges: world heights (terrain.json building bases and ground, scripts/build_graph.py). */
  rise?: number;
  /** Walks through a room (room-to-room door or opening), not along a corridor. */
  room?: true;
  locked?: true; // through a door or walkway gate that needs a card or key (scripts/nav_access.py); absent = unknown, not proven open
  public?: true; // corridor along an OSM indoor=yes way or a line of the university's Indoor Routes map: the public walks through (scripts/nav_access.py); absent = unknown
  /** Edges to another building: its id, e.g. "SS" via the AD 199Z bridge. A "building_link" joins corridor nodes, the door of a room
   *  read by eye to lead over, or connectors where the way bends; a "stair" or "elevator" the one the two buildings share. */
  toBuildingId?: string;
  /** A straight walk over open floor, a hall or a plaza, in sight all the way: nothing draws it as a way (scripts/nav_geometry.py cuts). */
  cut?: true;
  /** Walkway edges: the OSM way it is a piece of, its tags in NavGraph.ways; negative: a multipolygon's id (a plaza). */
  way?: number;
  /** Outdoor walks crossing an area the university lists as closed for construction: its own note (scripts/nav_closed.py). */
  closed?: string;
}

export interface NavGraph {
  nodes: NavNode[];
  edges: NavEdge[];
  /** campus.json only: OSM way id -> its tags about walking (scripts/nav_osm.py), and the day they were fetched. */
  ways?: Record<string, OsmTags>;
  osmDay?: string;
}

// ---------- campus index ----------

export interface CampusIndex {
  formatVersion: 1;
  buildings: {
    id: string;
    ids: string[];
    names: string[];
    file: string; // "AD.json"
    floors: { id: Id; level: string; order: number }[];
  }[];
  /**
   * Colour to kind legend used when filling `Space.kind`. Kept in data, not code,
   * because it was inferred from looking at the maps (the PDFs have none).
   */
  legend: { fill: Color; layer: LayerName; kind: SpaceKind | FeatureKind; verified: boolean }[];
}
