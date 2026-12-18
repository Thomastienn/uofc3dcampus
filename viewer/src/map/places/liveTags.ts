// The live readings drawn over the map, each by its own module: how full a library area is, and the City's road conditions.
import type { CampusScene } from "../../campus/scene";
import type { Stage } from "../../stage";
import { occupancyLabels } from "../../occupancy/labels.ts";
import { roadMarkers } from "../../traffic/markers.ts";

/** click: a tap on one of them picks it; whether it was on one (main.ts pick). */
export function liveTags(st: Stage, campus: CampusScene) {
  occupancyLabels(st, campus);
  return { click: roadMarkers(st).click };
}
