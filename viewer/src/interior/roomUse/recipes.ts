// Which furniture a room gets from its use: local/astra/rooms.json (scripts/astra_rooms.py: the UCalgary Astra room type and
// capacity, plus the Classroom Search Tool's desk type, podium and board counts for the general-assignment rooms).
// Recipes from local/refs/rooms/gar/LAYOUTS.md, meeting_room/NOTES.md and the lab and studio <type>/NOTES.md (estimated
// from photos, nothing measured). Add a use: a Rows spec (rows.ts lays it out) or a layout in roomUse.ts' LAYOUTS, pieces
// before the seats in its FIXTURES, and a RECIPES entry.

import type { Look } from "./looks.ts";

/** One room of local/astra/rooms.json; the fields after cap only for Classroom Search Tool rooms. */
export interface RoomUse {
  use: string;
  /** Building id: set by the bake from the rooms.json key. */
  building?: string;
  cap: number;
  desk?: string;
  chair?: string;
  room?: string;
  tiered?: boolean;
  podium?: boolean;
  desks?: number;
  boards?: number;
  screens?: number;
  /** What photos of it show. */
  look?: Look;
}

/** Straight rows facing the front wall. Sizes in metres, models' footprints from the model contract (local/astra/PLAN.md). */
export interface Rows {
  /** Table in front of the seats, null for seats alone. */
  desk: { model: string; w: number; d: number } | null;
  /** Seat model: "rm_chair", or "seat" (a fixed tablet-arm seat, drawn by interior/propMeshes.ts as seating). */
  seat: string;
  /** Seat centres along a row. */
  pitch: number;
  /** Desks (or seats) end to end between two aisles, at most. */
  group: number;
  aisle: number;
  /** Row to row, front edge to front edge. */
  row: number;
  /** Free floor between the front wall and the first row (podium, instructor). */
  front: number;
  /** Seat footprint when there is no desk and it is not a chair (an easel). */
  size?: { w: number; d: number };
}

// training tables, 2 seats per 1.5 m; row pitch 1.35-1.5, aisles 0.9-1.2, 2-3 m clear at the front
export const TABLES: Rows = { desk: { model: "rm_table2", w: 1.5, d: 0.6 }, seat: "rm_chair", pitch: 0.75, group: 4, aisle: 1.0, row: 1.4, front: 2.5 };
// fixed counters in 1.2 m segments, seats 0.60-0.65 apart, segments of 3.6-4.5 m
export const COUNTERS: Rows = { desk: { model: "rm_counter", w: 1.2, d: 0.5 }, seat: "rm_chair", pitch: 0.65, group: 4, aisle: 1.0, row: 1.3, front: 2.5 };
// single exam tables in touching threes, row pitch about 1.2, aisles 0.8-1.0
export const EXAM: Rows = { desk: { model: "rm_exam", w: 0.75, d: 0.5 }, seat: "rm_chair", pitch: 0.75, group: 3, aisle: 0.9, row: 1.2, front: 2.0 };
// fixed tablet-arm seats 0.55-0.6 apart (0.54: propMeshes' SEAT), rows 0.85-0.95, aisles about 1.0
export const TABLET: Rows = { desk: null, seat: "seat", pitch: 0.54, group: 14, aisle: 1.0, row: 0.9, front: 2.5 };
// meeting room over 24: chairs alone, pitch 0.55, rows 0.9, centre aisle 1.2
export const CHAIRS: Rows = { desk: null, seat: "rm_chair", pitch: 0.55, group: 12, aisle: 1.2, row: 0.9, front: 2.0 };

// computer lab: 2-station desks, row pitch 1.8, centre aisle past 8 stations (computer_lab/NOTES.md)
export const PC: Rows = { desk: { model: "rm_pcdesk", w: 1.5, d: 0.75 }, seat: "rm_chair", pitch: 0.75, group: 4, aisle: 1.2, row: 1.8, front: 2.5 };
// multimedia lab: one bench segment (iMac, MIDI keyboard) a seat, row pitch about 2.0 (multimedia_lab/NOTES.md)
export const MM: Rows = { desk: { model: "rm_mmstation", w: 1.35, d: 0.9 }, seat: "rm_chair", pitch: 1.35, group: 6, aisle: 1.0, row: 2.0, front: 2.0 };
// design studio: a drafting table and stool a student, rows of 5, row pitch 1.6 (design_studio/NOTES.md, a guess)
export const DRAFTING: Rows = { desk: { model: "rm_drafting", w: 1.2, d: 0.8 }, seat: "rm_stool", pitch: 1.2, group: 5, aisle: 1.0, row: 1.6, front: 2.0 };
// painting studio: easels in loose rows, 2.5-3 m2 each, the painter behind (art_studio/NOTES.md)
export const EASELS: Rows = { desk: null, seat: "rm_easel", size: { w: 0.7, d: 0.7 }, pitch: 1.6, group: 4, aisle: 1.2, row: 1.8, front: 2.0 };

/** Layout names roomUse.ts knows, tried in order: the first that seats most of the capacity wins. */
export type LayoutName = "tables" | "counters" | "exam" | "tablet" | "chairs" | "boardroom" | "u" | "pods" | "benches" | "islands" | "pc" | "mm"
  | "practice" | "ensemble" | "choir" | "easels" | "drafting";
/** Pieces placed before the seats (roomUse.ts FIXTURES). */
export type FixtureName = "stations" | "hoods" | "instructor" | "music" | "dance" | "layout";
export interface Plan {
  layouts: LayoutName[];
  /** The one photos of the room show, taken before those. */
  seen?: LayoutName;
  fixture?: FixtureName;
  screens: number;
  boards: number;
  podium: boolean;
}

/** Front wall pieces: the room's own counts when the Classroom Search Tool has them, else these. */
const kit = (r: RoomUse, screens: number, boards: number, podium: boolean) => ({
  screens: r.desk ? Math.min(r.screens ?? 0, 2) : screens,
  boards: r.desk ? Math.min(r.boards ?? 0, 4) : boards,
  podium: r.podium ?? podium,
});

/** Desk type rows (Classroom Search Tool), else training tables. Tiered rooms: tablet rows, flat on the floor. */
const byDesk = (r: RoomUse): LayoutName =>
  r.tiered ? "tablet" : r.desk === "fixed continuous table" ? "counters" : r.desk === "examination table" ? "exam" : r.desk === "fixed tablet arm" ? "tablet" : "tables";

/** Seminar and conference rooms: one boardroom table when small, a U of training tables up to 30, else rows. */
const table = (r: RoomUse, small: number): LayoutName[] =>
  r.cap <= small ? ["boardroom", "u", byDesk(r)] : r.cap <= 30 ? ["u", "boardroom", byDesk(r)] : [byDesk(r), "u"];

const NONE = { screens: 0, boards: 0, podium: false };
// labs used for chemistry or biology get the wet-lab islands, without hoods (lab/NOTES.md)
const WET = new Set(["BI", "CCIT", "EEEL"]);
const lab = (r: RoomUse): Plan =>
  WET.has(r.building ?? "") ? { layouts: ["islands"], ...kit(r, 1, 0, false) } : { layouts: ["benches"], fixture: "stations", ...kit(r, 1, 1, false) };
// practice rooms up to 4, ensemble rooms up to 24, band and choral rooms (studio_music/NOTES.md)
const music = (r: RoomUse): Plan => ({ layouts: [r.cap <= 4 ? "practice" : r.cap <= 24 ? "ensemble" : "choir"], fixture: "music", ...NONE });

/** By Astra use. Tiered rooms whose plan gave them seating (tread lines) are skipped by roomUseProps. */
const RECIPES: Record<string, (r: RoomUse) => Plan | null> = {
  // the Classroom Search Tool's room type wins: some CLAS rooms are seminar or conference rooms (AB 617)
  CLAS: (r) => (r.room === "Seminar" ? RECIPES.SMNR(r) : r.room === "Conference" ? RECIPES.CONFERENCE(r) : { layouts: [byDesk(r)], ...kit(r, 1, 2, true) }),
  LCTR: (r) => ({ layouts: [byDesk(r)], ...kit(r, 1, 2, true) }),
  // a theatre only when the data says its floor is flat: the others are tiered, or stages
  THEATRE: (r) => (r.tiered === false ? { layouts: [byDesk(r)], ...kit(r, 1, 2, true) } : null),
  EXAM: (r) => ({ layouts: ["exam"], ...kit(r, 0, 1, false) }),
  SMNR: (r) => ({ layouts: r.desk === "fixed continuous table" ? ["boardroom"] : table(r, 12), ...kit(r, 1, 1, false) }),
  CONFERENCE: (r) => ({ layouts: r.desk === "fixed continuous table" ? ["boardroom"] : table(r, 16), ...kit(r, 1, 1, false) }),
  "MEETING ROOM": (r) => ({ layouts: r.cap <= 16 ? ["boardroom", "u"] : r.cap <= 24 ? ["u", "boardroom"] : ["chairs"], ...kit(r, 0, 1, false) }),
  BOARDROOM: (r) => ({ layouts: r.cap <= 24 ? ["boardroom", "u"] : ["u", "chairs"], ...kit(r, 1, 1, false) }),
  LAB: lab,
  "INSTRUCTIONAL LAB": lab, // no reference of its own: the LAB recipe
  "WET LAB": (r) => ({ layouts: ["islands"], fixture: "hoods", ...kit(r, 1, 0, false) }),
  "COMPUTER LAB": (r) => ({ layouts: ["pc"], fixture: "instructor", ...kit(r, 1, 0, false) }),
  "MULTIMEDIA LAB": (r) => ({ layouts: ["mm"], ...kit(r, 1, 0, false) }),
  "STUDIO - MUSIC": music,
  // plain STUDIO: Craigie Hall F's are music rooms; the drama black boxes have no reference, left empty
  STUDIO: (r) => (r.building === "CHF" ? music(r) : null),
  "STUDIO - DANCE": () => ({ layouts: [], fixture: "dance", ...NONE }),
  "ART STUDIO": () => ({ layouts: ["easels"], ...NONE }),
  "DESIGN STUDIO": () => ({ layouts: ["drafting"], fixture: "layout", ...NONE }),
};

/** The plan for a room, or null: no recipe for its use, or no seats. */
export function plan(r: RoomUse | undefined): Plan | null {
  if (!r || r.cap < 1) return null;
  const p = RECIPES[r.use]?.(r) ?? null, { layout, boards } = r.look ?? {};
  if (!p || !r.look) return p;
  const seen = layout === "rows" ? byDesk(r) : layout === "tiered" ? undefined : layout;
  return { ...p, seen, boards: boards === "none" ? 0 : p.boards };
}
