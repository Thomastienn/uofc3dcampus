// Tags that follow a live feed: how full the library's areas are, the shared scooters and e-bikes near campus, and the
// City's road conditions round it.
import type { Vector3 } from "three";
import type { CampusScene } from "../../campus/scene";
import { occupancyLabels } from "../../occupancy/labels.ts";
import { scooterMarkers } from "../../scooters/markers.ts";
import type { Stage } from "../../stage";
import { roadPick } from "../../traffic/live.ts";
import { roadMarkers } from "../../traffic/markers.ts";

/** look: frame a spot, `size` m across. click: whether a map click was on one of these tags, which then opens its card. */
export function liveTags(st: Stage, campus: CampusScene, look: (at: Vector3, size: number) => void): { click(e: MouseEvent): boolean } {
  occupancyLabels(st, campus);
  const scooters = scooterMarkers(st), roads = roadMarkers(st, look);
  return {
    click(e) {
      if (!scooters.click(e)) return roads.click(e); // a miss drops the picked scooter, so only one card is open
      roadPick.set(null);
      return true;
    },
  };
}
