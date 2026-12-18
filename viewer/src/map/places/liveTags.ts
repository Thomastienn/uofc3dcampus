// Tags that follow a live feed: how full the library's areas are, and the shared scooters and e-bikes near campus.
import type { CampusScene } from "../../campus/scene";
import { occupancyLabels } from "../../occupancy/labels.ts";
import { scooterMarkers } from "../../scooters/markers.ts";
import type { Stage } from "../../stage";

/** click: whether a map click was on one of these tags, which then opens its card. */
export function liveTags(st: Stage, campus: CampusScene): { click(e: MouseEvent): boolean } {
  occupancyLabels(st, campus);
  return scooterMarkers(st);
}
