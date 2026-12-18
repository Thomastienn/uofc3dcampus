// Which map place or building each library unit (read.ts) is. Only what a source supports: a place named as the unit (data/places.json
// from the library's own pages), a unit the library lists under TFDL (parent_lid) that the building's page lists as inside it. A
// unit with no place here (Nickle Galleries, Lab NEXT, Museo, Navigators, High Density Library, Military Museums,
// the online chat and Spatial and Numeric Data Services) is not matched: the map has no place for it, and none is guessed. Nor is
// Sensory Space: TFDL has two sensory-friendly rooms (160G, 355D), and the unit names neither and gives no hours (read 2026-12-18).
import type { LibraryHours, Unit } from "./read.ts";

/** data/places.json id to the unit's lid. */
export const PLACES: Record<string, number> = {
  "taylor-family-digital-library-tfdl": 2624,
  "good-earth-coffeehouse-tfdl": 7497, // "Good Earth Cafe", listed under TFDL: the only one in the library
  "student-success-centre-tfdl": 3050,
  "bennett-jones-law-library-mfh": 3038,
  "business-library-sh": 3053,
  "doucette-library-edc": 3055,
  "gallagher-library-es": 3056,
  "health-sciences-library-hsc": 2991,
  // the study spots the university's map names as these libraries
  "bennett-jones-law-library-mfh-2": 3038,
  "doucette-library-edc-2": 3055,
  "doucette-library-edc-3": 3055,
  "gallagher-library-es-2": 3056,
  "gallagher-library-es-3": 3056,
  "gallagher-library-es-4": 3056,
  "health-sciences-library-hsc-2": 2991,
};
/** A building whose card the library's own hours stand for: TFDL, the unit of the whole building ("TFDL Building Hours"). */
export const BUILDINGS: Record<string, number> = { TFDL: 2624 };
/** What TFDL's page lists inside it (data/building_info.json), by the unit's name: the library names these the same. Glenbow's
 *  unit is "Glenbow Western Research Centre (Archives & Special Collections)", its page entry the first part. */
export const INSIDE: Record<string, number> = {
  "Nickle Galleries": 3048,
  "Student Success Centre": 3050,
  "Visualization Studio": 3051,
  "Glenbow Western Research Centre": 3025,
};

export const unit = (h: LibraryHours | null, lid: number | undefined) => (lid === undefined ? undefined : h?.units.find((u) => u.lid === lid));
/** The units listed under a library ("Service Desk", "Good Earth Cafe"), in the library's order. */
export const under = (h: LibraryHours, lid: number): Unit[] => h.units.filter((u) => u.parent_lid === lid);
/** The unit's name as the library prints it, but for "0vernight", a zero where the O belongs. */
export const unitName = (u: Unit) => u.name.replace(/^0(?=[a-z])/, "O");

/** Whether a card for this place or building shows the library's hours. */
export const isLibrary = (to: { placeId?: string; building?: string }) => (to.placeId ? to.placeId in PLACES : to.building ? to.building in BUILDINGS : false);
