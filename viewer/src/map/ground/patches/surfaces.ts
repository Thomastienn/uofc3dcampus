// Walks whose surface the City aerial of Sep 2026 shows otherwise than OpenStreetMap's tag, by way id: for the drawing only, routes read the tag.
import type { OsmGround } from "../osmGround.ts";

const SURFACE: Record<string, "concrete" | "asphalt"> = {
  "way/607795688": "concrete", // from the yard to the walk east of Biological Sciences
  "way/271301223": "concrete", // the apron where the walk from 32 Avenue meets the car park
  "way/212895903": "concrete", // along 24 Avenue
  // across the car park by the fields: no walk is built there, only its asphalt
  "way/608719784": "asphalt", "way/608719788": "asphalt", "way/608719791": "asphalt",
};
export const resurfaced = (lines: OsmGround["lines"]): OsmGround["lines"] =>
  lines.map((l) => (SURFACE[l.osm ?? ""] ? { ...l, tags: { ...l.tags, surface: SURFACE[l.osm!] } } : l));
